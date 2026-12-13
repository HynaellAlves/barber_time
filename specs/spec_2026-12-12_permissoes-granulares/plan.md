# Plano técnico — Permissões granulares por rota

Data: 2026-12-13

## 1. Schema (`api/prisma/schema.prisma`)

```prisma
model Permissao {
  id        String   @id @default(cuid())
  chave     String   @unique
  descricao String
  createdAt DateTime @default(now())

  usuarios UsuarioPermissao[]
}

model UsuarioPermissao {
  id          String   @id @default(cuid())
  userId      String
  permissaoId String
  createdAt   DateTime @default(now())

  user      User      @relation(fields: [userId], references: [id])
  permissao Permissao @relation(fields: [permissaoId], references: [id])

  @@unique([userId, permissaoId])
}
```

- `User` ganha `desactiveAt DateTime?` e a relação reversa `permissoes UsuarioPermissao[]`.
- Gerar migration via `npx prisma migrate dev` (dev local) — em produção a migration roda no deploy, conforme já é o padrão do projeto (Render/Prisma).

## 2. Seed (`api/src/seed.ts`)

Reescrever para ser idempotente em dois níveis (catálogo e admin), ao invés do único early-return atual:

1. Upsert do catálogo de permissões (`usuarios.criar`, `usuarios.ler`, `usuarios.editar`, `usuarios.desativar`, `barbearias.criar`, `barbearias.ler`), um `upsert` por chave.
2. Localiza ou cria o usuário admin (`credencial.email = SEED_ADMIN_EMAIL`).
3. Independente de ter sido criado agora ou já existir, garante que o admin tenha **todas** as permissões do catálogo (upsert em `UsuarioPermissao` por par `userId`/`permissaoId`, ignorando as que já existem).

## 3. `JwtAuthGuard` (`api/src/auth/jwt-auth.guard.ts`)

Na mesma consulta que já valida a `Sessao`, buscar as permissões do usuário e anexar ao `request.user`:

```ts
const sessao = await this.prisma.sessao.findUnique({ where: { token } });
if (!sessao || sessao.deletedAt) { ... }

const permissoes = await this.prisma.usuarioPermissao.findMany({
  where: { userId: payload.userId },
  select: { permissao: { select: { chave: true } } },
});

request.user = { ...payload, permissoes: permissoes.map((p) => p.permissao.chave) };
```

(Duas queries por request — sessão e permissões — mantendo o guard simples; não há necessidade de um `join` manual para o escopo atual.)

## 4. Guards de permissão por recurso (novos arquivos)

`api/src/user/user-permissao.guard.ts` e `api/src/barbearia/barbearia-permissao.guard.ts`, cada um:

```ts
@Injectable()
export class UserPermissaoGuard implements CanActivate {
  private static readonly ACAO_POR_METODO: Record<string, string> = {
    POST: 'criar',
    GET: 'ler',
    PATCH: 'editar',
    DELETE: 'desativar',
  };

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const acao = UserPermissaoGuard.ACAO_POR_METODO[request.method];
    const chave = `usuarios.${acao}`;

    if (!request.user?.permissoes?.includes(chave)) {
      throw new ForbiddenException('Permissão insuficiente.');
    }
    return true;
  }
}
```

(`BarbeariaPermissaoGuard` idêntico, trocando o prefixo para `barbearias` e sem mapear `PATCH`/`DELETE`, já que essas rotas não existem para barbearias no momento — se o método não estiver no mapa, nega por padrão.)

Aplicados via `@UseGuards(JwtAuthGuard, UserPermissaoGuard)` / `@UseGuards(JwtAuthGuard, BarbeariaPermissaoGuard)` no controller inteiro (ordem importa: `JwtAuthGuard` primeiro, para popular `request.user.permissoes` antes do guard de permissão rodar).

## 5. `UserController` / `UserService` (`api/src/user`)

- `@UseGuards(JwtAuthGuard, UserPermissaoGuard)` no controller.
- Nova rota `PATCH /users/:id`: atualiza `nome`, `email` (via `credencial`), e `barbeariaId` (revincula se `BARBEIRO`). Não altera senha nem role nesta demanda (fora do escopo levantado — se desejar, trato à parte).
- Nova rota `DELETE /users/:id`: soft delete, seta `desactiveAt = new Date()`. Não remove `Sessao`/`Credencial` fisicamente; usuários desativados continuam aparecendo na listagem (com indicação visual) — a menos que você prefira já filtrar da listagem por padrão. **Pergunta**: usuário desativado deve sumir da listagem (`GET /users`) ou aparecer com uma marcação de "desativado"?
- `findAll` passa a também expor `desactiveAt` no `select`, para a UI saber o estado.

## 6. `BarbeariaController` (`api/src/barbearia`)

- `@UseGuards(JwtAuthGuard, BarbeariaPermissaoGuard)` no controller. Sem mudança de rotas (só passam a exigir `barbearias.criar`/`barbearias.ler`).

## 7. `AuthController` / `AuthService` (`api/src/auth`)

- `me()` passa a retornar também `permissoes: string[]`, lidas da mesma forma que no guard (ou reaproveitando `request.user.permissoes` já populado pelo `JwtAuthGuard`, evitando uma terceira consulta).

## 8. Frontend (`web/`)

- `MeContext.tsx`: tipo `Me` ganha `permissoes: string[]`.
- `layout.tsx` (`MeLoader`): nenhuma mudança estrutural, só repassa o `permissoes` que já vem de `/auth/me`.
- `usuarios/page.tsx`: cada linha da tabela ganha botões de editar/desativar, visíveis apenas se `useMe()?.permissoes` contiver `usuarios.editar` / `usuarios.desativar`.
- Novo `EditarUsuarioModal.tsx` (mesmo padrão do `NovoUsuarioModal`), chamando `PATCH /api/users/[id]`.
- Botão de desativar chama `DELETE /api/users/[id]` com confirmação simples (`window.confirm` ou modal leve).
- Nova rota proxy `web/app/api/users/[id]/route.ts` com handlers `PATCH` e `DELETE`, seguindo o mesmo padrão de autenticação via cookie dos proxies existentes.

## 9. Fora do escopo desta execução

- Alterar senha ou role de um usuário existente via `PATCH` (a menos que você confirme que quer incluir).
- Tela de atribuição de permissões (continua manual, direto no banco).

## Decisão confirmada

Usuário desativado (`desactiveAt` preenchido) continua aparecendo na listagem `GET /users`, com uma marcação visual de "desativado" na UI (ex.: badge/estilo esmaecido na linha da tabela).
