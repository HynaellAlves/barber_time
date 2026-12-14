# Plano — Criar perfis de acesso (rota de API)

## 1. Schema (`api/prisma/schema.prisma`)
- Remover `enum Role { ADMIN BARBEIRO }`.
- `User.role`: `Role` → `String`.
- `Perfil.role`: `Role @unique` → `String @unique`.
- Migration: `npx prisma migrate dev --name role_texto_livre`.

## 2. API

### `src/user/user.controller.ts`, `src/user/user.service.ts`
- Remover `import { Role } from '../generated/prisma/enums.js'`.
- Trocar `role: Role` por `role: string` nos tipos locais.
- Regras de negócio existentes continuam comparando valores literais (`data.role === 'BARBEIRO'`, `data.role === 'ADMIN'`) — sem mudança de comportamento, só de tipo.

### `src/perfil/perfil.service.ts`
```ts
create(data: { role: string; descricao: string }) {
  return this.prisma.perfil.create({ data });
}
```

### `src/perfil/perfil.controller.ts`
```ts
@Post()
create(@Body() body: { role: string; descricao: string }) {
  return this.perfilService.create(body);
}
```

### `src/perfil/perfil-permissao.guard.ts`
Hoje todo POST/DELETE cai em `editar`. Precisa diferenciar "criar perfil" (`POST /perfis`) de "atribuir/revogar permissão" (`POST|DELETE /perfis/:id/permissoes...`):
```ts
canActivate(context: ExecutionContext): boolean {
  const request = context.switchToHttp().getRequest();
  const url: string = request.route?.path ?? request.url;

  let acao: string | undefined;
  if (request.method === 'GET') acao = 'ler';
  else if (/\/permissoes/.test(url)) acao = 'editar';
  else if (request.method === 'POST') acao = 'criar';

  const chave = `perfis.${acao}`;
  if (!acao || !request.user?.permissoes?.includes(chave)) {
    throw new ForbiddenException('Permissão insuficiente.');
  }
  return true;
}
```

### `src/seed.ts`
Adicionar `{ chave: 'perfis.criar', descricao: 'Criar perfis de acesso.' }` ao catálogo.

## 3. Frontend

### Tipos (`role: "ADMIN" | "BARBEIRO"` → `role: string`)
Arquivos: `UsuarioAcoes.tsx`, `UsuariosTabela.tsx`, `usuarios/page.tsx`, `perfis/page.tsx`, `PerfisTabela.tsx`, `EditarPermissoesCampos.tsx`, `NovoUsuarioModal.tsx`.
Comparações `=== "BARBEIRO"` / `=== "ADMIN"` continuam como string literal, sem mudança de comportamento.

### `NovoUsuarioModal.tsx`
- Select de cargo deixa de ter as duas `<option>` fixas; passa a receber `perfis: { role: string; descricao: string }[]` via prop e mapear dinamicamente.
- `usuarios/page.tsx`: buscar perfis ativos (`GET /perfis`, filtrando `!desactiveAt`) e passar para `NovoUsuarioModal`.

### Nova rota de API (proxy)
- `web/app/api/perfis/route.ts`: adicionar `export async function POST(request)` repassando `{ role, descricao }` para `POST ${API_URL}/perfis`.

### Novo componente `NovoPerfilModal.tsx` (`app/(shell)/admin/perfis/`)
Modelado em `NovaBarbeariaModal.tsx`: campos "Nome do perfil (role)" e "Descrição", `Button icon={Plus}` abre, `Button type="submit" icon={Check}` cria. Gated por `me?.permissoes.includes("perfis.criar")`.
- `perfis/page.tsx`: renderizar `<NovoPerfilModal />` ao lado do `PageHeader`, mesmo padrão de usuários/barbearias.

## 4. Validação (Etapa 5)
- `npm run build` (api e web), `npm test` (api), `npm audit --omit=dev` (ambos).
- Teste manual: criar perfil novo, aparece no select de cargo ao criar usuário; criar usuário com esse perfil não exige nem bloqueia barbearia; permissão ausente → 403.
