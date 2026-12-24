# Plano: Redirecionar usuário já autenticado para fora de /login

## Arquivos afetados

1. `web/app/login/LoginForm.tsx` (novo)
2. `web/app/login/page.tsx` (reescrito, vira server component)
3. `web/app/login/LoginForm.test.tsx` (novo)
4. `web/app/login/page.test.tsx` (novo)
5. `DEBITOS.md` (sem débito novo nesta spec — a padronização de inputs que
   seria um débito entrou no escopo; nenhuma entrada a registrar)

## 1. `LoginForm.tsx` (client component)

Recebe todo o conteúdo client-only que hoje está em `page.tsx`:
`"use client"`, imports de `useState`/`useRouter`/`Scissors`/`LogIn`/`Button`,
`handleSubmit`, e o JSX do card (ícone + título + texto + `<form>`).

Diferença em relação ao código atual:
- Os dois campos passam a usar `InputEmail` e `InputSenha` de
  `@/app/components/Input` em vez de `<input>` cru:
  ```tsx
  <InputEmail
    label="Email"
    value={email}
    onChange={setEmail}
    placeholder="voce@email.com"
    required
  />
  <InputSenha
    label="Senha"
    value={password}
    onChange={setPassword}
    placeholder="Sua senha"
    required
  />
  ```
  Isso remove: os imports `Eye`/`EyeOff` (o toggle já vem embutido no
  `InputSenha`), o estado `showPassword` (fica interno ao `InputSenha`), e os
  blocos de `<input>`/`<label>` manuais.
- `onChange` do `Input.tsx` já entrega `value: string` direto (não o evento),
  então os handlers viram `setEmail`/`setPassword` passados diretamente, sem
  wrapper.
- Nenhuma outra mudança de comportamento: mesmo fluxo de `handleSubmit`
  (POST `/api/auth/login` → GET `/api/auth/me` → decide `/admin` ou
  `/barber` pelas permissões → `router.replace`), mesmas mensagens de erro.
- `Input.tsx` usa `useSomenteLeitura()` (`readOnlyModalContext.ts`), cujo
  `createContext(false)` tem default `false` — confirmado que os campos
  funcionam normalmente sem nenhum provider ao redor do formulário.

Recebe o restante do JSX externo ao card igual está hoje: nada — fundo
decorativo e wrapper ficam no `page.tsx`. `LoginForm` renderiza só o card
(`<div className="relative w-full max-w-md ...">...</div>`).

## 2. `page.tsx` (server component)

```tsx
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Bricolage_Grotesque } from "next/font/google";
import { Scissors, Calendar, ... } from "lucide-react"; // mesma lista atual
import LoginForm from "./LoginForm";

const bricolage = Bricolage_Grotesque({ ... }); // igual hoje
const BACKGROUND_ICONS = [ ... ] as const; // igual hoje, sem mudança

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export default async function LoginPage() {
  const token = (await cookies()).get("token")?.value;

  if (token) {
    try {
      const resMe = await fetch(`${API_URL}/auth/me`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      if (resMe.ok) {
        const me = await resMe.json();
        const permissions: string[] = me?.permissions ?? [];
        if (permissions.includes("home.admin")) redirect("/admin");
        if (permissions.includes("home.barber")) redirect("/barber");
        redirect("/admin");
      }
    } catch {
      // segue para o formulário de login
    }
  }

  return (
    <div className={`${bricolage.className} relative ...`}>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        {BACKGROUND_ICONS.map(...)}
      </div>
      <LoginForm />
    </div>
  );
}
```

Pontos de atenção:
- `redirect()` do Next lança internamente (`NEXT_REDIRECT`) — por isso não
  precisa de `return` depois; mas o `try/catch` ao redor do `fetch` não deve
  engolir esse throw. Como o `redirect()` só é chamado **depois** do
  `try/catch` (fora dele, já com o `me` em mãos), não há esse risco — o catch
  cobre só o `fetch`/`await resMe.json()`. Importante implementar exatamente
  nessa ordem (ver `AuthGate.tsx` como referência: lá o `redirect` de erro de
  rede é um caso válido to capturar; aqui o caso de "sem sessão válida" that
  cai no catch é para renderizar o formulário, não redirecionar).
- Erro de rede ao chamar `/auth/me`, JSON inválido, ou resposta não-200: cai
  no catch/bloco externo e segue para renderizar o formulário — nunca quebra
  a página (igual ao comportamento combinado na spec).
- Sem cookie: pula direto para renderizar o formulário, sem chamar fetch
  (mesma otimização que `AuthGate.tsx` já faz).

## 3. Testes

### `page.test.tsx`
Seguindo o padrão de `AuthGate.test.tsx` (mock de `next/headers`,
`next/navigation`, `vi.stubGlobal("fetch", ...)`):
- Sem cookie → renderiza `LoginForm` (mock), sem chamar fetch.
- Cookie + `/auth/me` 200 com `home.admin` → `redirect("/admin")`.
- Cookie + `/auth/me` 200 com `home.barber` (sem `home.admin`) →
  `redirect("/barber")`.
- Cookie + `/auth/me` 200 sem nenhuma das duas permissões → `redirect("/admin")`.
- Cookie + `/auth/me` 401 → renderiza `LoginForm`, sem redirect.
- Cookie + erro de rede no fetch → renderiza `LoginForm`, sem redirect, sem
  quebrar.

`LoginForm` será mockado (`vi.mock("./LoginForm", ...)`) para isolar o teste
do server component da lógica do formulário.

### `LoginForm.test.tsx`
Mantém a cobertura que hoje não existe para o login (não havia teste antes).
Cobre o que já é comportamento existente, sem mudança:
- Submit com sucesso + permissão `home.admin` → `router.replace("/admin")`.
- Submit com sucesso + permissão `home.barber` → `router.replace("/barber")`.
- Submit com erro da API → mostra mensagem de erro, não navega.
- Submit com falha de rede → mostra mensagem de erro genérica.
- Toggle de mostrar/ocultar senha ainda funciona (via `InputSenha`).

## Validação (Etapa 5)

- `npx tsc --noEmit` e `npm run lint` em `web/`.
- `npx vitest run --pool=forks` em `web/` — confirmar todos os testes novos e
  existentes passando.
- `npm run build` em `web/` — confirmar que `/login` compila (deixa de ser
  estático se antes era, já que agora depende de cookies/fetch — isso é
  esperado e correto, não é regressão).
- Checagem manual: usuário logado como admin acessando `/login` diretamente
  pela URL → vai direto para `/admin` sem ver o formulário; mesmo teste para
  barbeiro → `/barber`; usuário deslogado → vê o formulário normalmente e
  consegue logar.
