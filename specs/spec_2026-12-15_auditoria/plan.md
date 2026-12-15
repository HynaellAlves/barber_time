# Plano — Tabela de auditoria

## 1. Schema (`api/prisma/schema.prisma`)

```prisma
model AuditoriaLog {
  id         String   @id @default(cuid())
  entidade   String
  entidadeId String
  acao       String
  userEmail  String
  payload    Json
  createdAt  DateTime @default(now())

  @@index([entidade, entidadeId])
  @@index([userEmail])
  @@index([createdAt])
}
```

Sem relação com `User` — `userEmail` é uma string solta, sem FK (decisão tomada durante a
execução: a tabela de auditoria fica desacoplada do ciclo de vida do `User`, sem risco de erro de
leitura/join caso um usuário deixe de existir).

Migrations aplicadas: `add_auditoria_log` (schema inicial), `auditoria_log_imutavel` (trigger, ver
abaixo) e `auditoria_log_user_email` (troca de `userId`/FK para `userEmail` solta).

### Trigger de imutabilidade
Migration SQL manual (`auditoria_log_imutavel`), bloqueando `UPDATE`/`DELETE` na tabela:
```sql
CREATE OR REPLACE FUNCTION bloquear_alteracao_auditoria()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'Registros de auditoria sao imutaveis: % nao e permitido em "AuditoriaLog".', TG_OP;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_auditoria_log_imutavel
BEFORE UPDATE OR DELETE ON "AuditoriaLog"
FOR EACH ROW EXECUTE FUNCTION bloquear_alteracao_auditoria();
```
Verificado manualmente: `INSERT` funciona normalmente; `UPDATE` e `DELETE` são rejeitados com erro
`P0001` do Postgres, capturado e repassado pelo Prisma.

## 2. Seed (`api/src/seed.ts`)
Adiciona ao `CATALOGO_PERMISSOES`:
```ts
{ chave: 'auditoria.ler', descricao: 'Consultar o historico de auditoria.' },
```
O loop existente que concede todas as permissões do catálogo ao perfil ADMIN já cobre a nova
permissão automaticamente — nenhuma outra mudança no seed é necessária.

## 3. Novo módulo `api/src/auditoria/`

### `auditoria.service.ts`
Um método público **por entidade** (4, não por ação/verbo HTTP) — o mesmo controller chama sempre
a mesma função, independente de ser POST/PATCH/DELETE. A `entidade` fica fixa dentro de cada
método (decisão exclusiva do `AuditoriaService`, como já definido); a `acao` passa a ser parâmetro,
mas **tipado como união literal fechada** (`AcaoAuditoria`), exportada de um único lugar — isso
impede qualquer desvio de nomenclatura: quem chama só pode usar um dos valores já previstos, o
TypeScript recusa qualquer string fora da lista.

```ts
export type AcaoAuditoria =
  | 'CRIAR'
  | 'EDITAR'
  | 'EXCLUIR'
  | 'ATIVAR'
  | 'DESATIVAR'
  | 'ATRIBUIR_PERMISSAO'
  | 'REVOGAR_PERMISSAO';

type RegistroComId = { id: string } & Record<string, unknown>;

@Injectable()
export class AuditoriaService {
  private readonly logger = new Logger(AuditoriaService.name);
  constructor(private readonly prisma: PrismaService) {}

  registrarBarbearia(userId: string, acao: AcaoAuditoria, barbearia: RegistroComId) {
    return this.gravar('Barbearia', acao, userId, barbearia);
  }

  registrarPerfil(userId: string, acao: AcaoAuditoria, perfil: RegistroComId) {
    return this.gravar('Perfil', acao, userId, perfil);
  }

  registrarPerfilPermissao(userId: string, acao: AcaoAuditoria, vinculo: RegistroComId) {
    return this.gravar('PerfilPermissao', acao, userId, vinculo);
  }

  registrarUsuario(userId: string, acao: AcaoAuditoria, usuario: RegistroComId) {
    return this.gravar('User', acao, userId, usuario);
  }

  private async gravar(
    entidade: string,
    acao: AcaoAuditoria,
    userId: string,
    registro: RegistroComId,
  ) {
    try {
      const credencial = await this.prisma.credencial.findUnique({
        where: { userId },
        select: { email: true },
      });

      await this.prisma.auditoriaLog.create({
        data: {
          entidade,
          acao,
          userEmail: credencial?.email ?? 'desconhecido',
          entidadeId: registro.id,
          payload: registro as Prisma.InputJsonValue,
        },
      });
    } catch (err) {
      this.logger.error('Falha ao registrar auditoria', err as Error);
    }
  }

  findAll(filtros: { entidade?: string; userEmail?: string }) {
    return this.prisma.auditoriaLog.findMany({
      where: {
        ...(filtros.entidade ? { entidade: filtros.entidade } : {}),
        ...(filtros.userEmail ? { userEmail: filtros.userEmail } : {}),
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}
```
Controllers continuam passando só `userId` (igual ao plano original) — é o `gravar` (privado) quem
resolve o email via `credencial.findUnique` e grava o snapshot em `userEmail`, sem relação/FK com
`User`. Se não houver credencial (caso extremo), grava `"desconhecido"` em vez de falhar. `gravar`
nunca lança — qualquer erro (resolução do email ou gravação) é capturado e só logado
(`Logger.error`), para nunca derrubar a ação de negócio que já teve sucesso. Sem paginação na v1
(mesmo padrão dos outros `findAll` do projeto, nenhum deles pagina hoje). Como `userEmail` já vem
denormalizado, `findAll` não precisa de `include`/join nenhum.

Por que 4 métodos e não 3 (um por controller): `PerfilController` mexe em duas entidades
diferentes (`Perfil` na criação, `PerfilPermissao` em atribuir/revogar) — fundir as duas num só
método perderia a distinção de entidade, que é a decisão anterior já confirmada (a auditoria, não
o controller, decide o nome da entidade). `BarbeariaController` e `UserController` têm uma única
entidade cada, então já ficam com 1 método cobrindo todas as suas ações HTTP.

### `auditoria-permissao.guard.ts`
Mesmo padrão de `barbearia-permissao.guard.ts`, mas só existe `GET`:
```ts
@Injectable()
export class AuditoriaPermissaoGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    if (!request.user?.permissoes?.includes('auditoria.ler')) {
      throw new ForbiddenException('Permissão insuficiente.');
    }
    return true;
  }
}
```

### `auditoria.controller.ts`
```ts
@Controller('auditoria')
@UseGuards(JwtAuthGuard, AuditoriaPermissaoGuard)
export class AuditoriaController {
  constructor(private readonly auditoriaService: AuditoriaService) {}

  @Get()
  findAll(@Query('entidade') entidade?: string, @Query('userEmail') userEmail?: string) {
    return this.auditoriaService.findAll({ entidade, userEmail });
  }
}
```

### `auditoria.module.ts`
Exporta `AuditoriaService` (não `@Global()`, consistente com o restante do projeto, que não usa
módulos globais).

## 4. Instrumentação dos 10 pontos de escrita existentes

Cada controller passa a injetar `AuditoriaService` e recebe `@Req() req` nas ações de escrita. Após
a chamada ao service existente ter sucesso, chama o método da sua entidade passando a `acao`
(`AcaoAuditoria`) correspondente, e só então retorna o resultado. O controller não escolhe nome de
entidade (isso é interno ao método chamado); escolhe apenas qual valor de `AcaoAuditoria` usar,
dentro do conjunto fechado já definido.
Tipo do request reaproveitado (mesmo shape já usado em `AuthController.me`):
```ts
type RequestComUsuario = { user: { userId: string; permissoes: string[] } };
```

### `BarbeariaController`
```ts
@Post()
async create(@Body() body: { nome: string }, @Req() req: RequestComUsuario) {
  const resultado = await this.barbeariaService.create(body);
  await this.auditoriaService.registrarBarbearia(req.user.userId, 'CRIAR', resultado);
  return resultado;
}

@Patch(':id')
async update(@Param('id') id: string, @Body() body: { nome: string }, @Req() req: RequestComUsuario) {
  const resultado = await this.barbeariaService.update(id, body);
  await this.auditoriaService.registrarBarbearia(req.user.userId, 'EDITAR', resultado);
  return resultado;
}

@Delete(':id')
async remove(@Param('id') id: string, @Req() req: RequestComUsuario) {
  const resultado = await this.barbeariaService.remove(id);
  await this.auditoriaService.registrarBarbearia(req.user.userId, 'EXCLUIR', resultado);
  return resultado;
}
```

### `PerfilController`
- `create` → `auditoriaService.registrarPerfil(req.user.userId, 'CRIAR', resultado)`.
- `atribuir` → `auditoriaService.registrarPerfilPermissao(req.user.userId, 'ATRIBUIR_PERMISSAO', resultado)`.
- `revogar` → `auditoriaService.registrarPerfilPermissao(req.user.userId, 'REVOGAR_PERMISSAO', resultado)`.

### `UserController`
- `create` → `auditoriaService.registrarUsuario(req.user.userId, 'CRIAR', resultado)`.
- `update` → `auditoriaService.registrarUsuario(req.user.userId, 'EDITAR', resultado)`.
- `desativar` → `auditoriaService.registrarUsuario(req.user.userId, 'DESATIVAR', resultado)`.
- `reativar` → `auditoriaService.registrarUsuario(req.user.userId, 'ATIVAR', resultado)`.

## 5. Wiring de módulos
`AuditoriaModule` importado em `BarbeariaModule`, `PerfilModule` e `UserModule` (import explícito
nos 3 módulos, não global).

## 6. Web

### `web/app/api/auditoria/route.ts` (novo, proxy)
`GET`, mesmo padrão dos demais proxies, repassando a query string recebida para
`${API_URL}/auditoria`.

### `web/app/(shell)/admin/auditoria/page.tsx` (novo)
Server component, fetch direto à API via `cookies()` (mesmo padrão de `usuarios/page.tsx`), **sem**
context — dado sensível/log, mesma decisão já tomada para Usuários/Perfis/Permissões. `PageHeader`
(`eyebrow="REGISTROS"`, `titulo="Auditoria"`, `descricao="Historico de acoes realizadas no sistema."`),
envolto em `Suspense`.

### `web/app/(shell)/admin/auditoria/AuditoriaTabela.tsx` (novo)
Tabela só leitura: colunas Data/Hora, Usuário, Entidade, Ação. Clique na linha abre um
`DetailModal` (sem `acoes`/`edicao`, só os `campos`) mostrando o payload formatado como JSON.

### `web/app/navItems.ts`
Novo item: `{ href: "/admin/auditoria", label: "Auditoria", descricao: "Historico de acoes realizadas no sistema.", icon: ScrollText, permissao: "auditoria.ler" }`.

Sem `StatCard`/totalizador nessa tela — só a tabela, para não expandir o escopo além do pedido
("tela dedicada que lista os eventos").

## 7. Testes novos
- `api/src/auditoria/auditoria.service.spec.ts`: para cada um dos 4 métodos públicos
  (`registrarBarbearia`, `registrarPerfil`, `registrarPerfilPermissao`, `registrarUsuario`),
  confirma que `credencial.findUnique` é chamado com o `userId` recebido e que
  `prisma.auditoriaLog.create` é chamado com a `entidade` certa (fixa por método), o `userEmail`
  resolvido e `acao`/`entidadeId`/`payload` vindos dos argumentos recebidos; confirma o fallback
  `"desconhecido"` quando não há credencial; confirma que uma falha na resolução do email ou na
  gravação não propaga (loga e resolve normalmente, sem chamar `auditoriaLog.create` no primeiro
  caso); `findAll` aplica os filtros de `entidade`/`userEmail` no `where`.
- `api/src/auditoria/auditoria-permissao.guard.spec.ts`: permite com `auditoria.ler`, bloqueia sem.

Sem testes de controller para os 10 pontos de escrita — nenhum controller do projeto tem teste de
controller hoje (só guard + service), mantendo o padrão já estabelecido.

## Critério de pronto
- Migration aplicada, seed atualizado.
- Módulo `auditoria` completo (service com 4 métodos + tipo `AcaoAuditoria`, guard, controller,
  module) + 2 arquivos de teste novos.
- 10 pontos de escrita instrumentados, cada um chamando o método da sua entidade com a `acao`
  certa.
- Tela `/admin/auditoria` funcional, atrás da permissão `auditoria.ler`.
- `npm run build` + `npm test` limpos em `api` e `web`; CI verde.
