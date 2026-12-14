# Plano — Testes unitários (front e back)

## Back (`api/`) — Vitest já configurado, só adicionar specs

### `src/user/user-permissao.guard.spec.ts`
- `GET` → `usuarios.ler`.
- `POST` em `/users` → `usuarios.criar`.
- `POST` em `/users/:id/desativar` e `/users/:id/reativar` → `usuarios.desativar`.
- `PATCH` → `usuarios.editar`.
- Sem a permissão correspondente em `request.user.permissoes` → lança `ForbiddenException`.

### `src/barbearia/barbearia-permissao.guard.spec.ts`
- `GET`→`ler`, `POST`→`criar`, `PATCH`→`editar`, `DELETE`→`excluir`.
- Permissão ausente → `ForbiddenException`.

### `src/perfil/perfil-permissao.guard.spec.ts`
- `GET`→`ler`.
- `POST` em `/perfis` (sem `/permissoes` no path) → `criar`.
- `POST`/`DELETE` em path contendo `/permissoes` → `editar`.
- Permissão ausente → `ForbiddenException`.

### `src/perfil/perfil.service.spec.ts`
- `create()`: mocka `PrismaService.perfil.create` (vi.fn), chama com `{ nome: "Gerente Regional", descricao: "..." }`, verifica que o `data` passado ao Prisma tem `role: "GERENTE_REGIONAL"`.
- Casos de normalização: espaços múltiplos, acentuação simples (não precisa remover acento nesta leva — já que não há acento previsto no fluxo atual; se vier, mantém como está, fora de escopo).

Construção dos testes de guard: instanciar a classe diretamente (sem subir o Nest todo), montando um `ExecutionContext` mínimo via mock (`{ switchToHttp: () => ({ getRequest: () => request }) } as unknown as ExecutionContext`).

## Front (`web/`) — configurar Vitest do zero

### Dependências novas (dev)
`vitest`, `@vitejs/plugin-react`, `jsdom`, `@testing-library/react`, `@testing-library/jest-dom`, `@testing-library/user-event`.

### `web/vitest.config.ts`
```ts
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./vitest.setup.ts"],
  },
  resolve: {
    alias: { "@": path.resolve(__dirname, ".") },
  },
});
```

### `web/vitest.setup.ts`
```ts
import "@testing-library/jest-dom/vitest";
```

### `web/package.json`
Adicionar script `"test": "vitest run"`.

### Testes
- `app/components/Button.test.tsx`: renderiza texto, `icon` some quando `carregando=true` (spinner no lugar), `disabled` quando `carregando`.
- `app/components/ConfirmModal.test.tsx`: clique em "Confirmar" chama `onConfirm`; clique em "Cancelar"/overlay chama `onClose`.
- `app/components/ToastProvider.test.tsx`: componente de teste consome `useToast()`, dispara toast, verifica que a mensagem aparece na tela; `useToast()` fora do provider lança erro.

## Validação (Etapa 5)
- `npm test` em `api/` (todos os specs, incluindo os novos).
- `npm test` em `web/` (novo).
- `npm run build` + `npm audit --omit=dev` em ambos.
