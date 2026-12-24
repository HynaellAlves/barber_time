# Relatório: Redirecionar usuário já autenticado para fora de /login

## Entregue

- `web/app/login/page.tsx` virou server component: lê o cookie `token`,
  chama `GET {API_URL}/auth/me` e, se a sessão for válida, redireciona para
  `/admin` ou `/barber` conforme as permissões (`home.admin`/`home.barber`),
  antes de renderizar o formulário. Sem cookie, ou com sessão inválida/erro
  de rede, renderiza o formulário normalmente.
- `web/app/login/LoginForm.tsx` (novo): extrai o formulário (estado,
  handlers, `useRouter`) do antigo `page.tsx`, sem mudança de comportamento
  no fluxo de login em si.
- Os campos de email/senha passaram a usar `InputEmail`/`InputSenha` do
  design system (`web/app/components/Input.tsx`) em vez de `<input>` cru
  duplicando lógica (toggle de mostrar senha já embutido no `InputSenha`).
- Testes novos: `page.test.tsx` (6 casos cobrindo a lógica de
  `LoginGate` — sem cookie, cookie válido com cada combinação de permissão,
  401, erro de rede) e `LoginForm.test.tsx` (5 casos cobrindo submit com
  sucesso/erro/falha de rede e o toggle de senha).

## Desvio encontrado durante a execução

Ao rodar `npm run build`, a geração estática falhou com um erro de build
(não apenas o "Insight" do overlay de dev): sob Cache Components, uma rota
que lê `cookies()`/`fetch()` fora de um `<Suspense>` não pode ser
pré-renderizada, e isso bloqueia o build inteiro (`Error: Route "/login":
Next.js encountered uncached or runtime data during prerendering`).

Isso não estava previsto no plano com esse nível de severidade (o plano
antecipava que a rota "deixaria de ser estática", mas não que o build
quebraria). Correção aplicada: seguindo o mesmo padrão já usado em
`(shell)/layout.tsx` (que envolve `AuthGate` num `<Suspense>`), a lógica de
checagem de sessão foi extraída para um componente assíncrono separado
(`LoginGate`), e o `page.tsx` (agora síncrono) envolve `<LoginGate />` num
`<Suspense fallback={<LoadingOverlay />}>`. O fundo decorativo (ícones,
gradiente) permanece fora do Suspense, então é servido imediatamente; só a
decisão de sessão/formulário é streamada.

Resultado confirmado no build: `/login` passou a aparecer como `◐` (Partial
Prerender), mesmo símbolo já usado em `/admin` e demais rotas do shell —
consistente com o padrão existente no projeto, não uma solução nova.

## Validação

- `npx tsc --noEmit` em `web/`: limpo.
- `npm run lint` em `web/`: limpo.
- `npx vitest run --pool=forks` em `web/`: **80/80 passando** (74 já
  existentes + 6 novos de `LoginGate`... total líquido: +11 novos testes
  entre os dois arquivos, alguns ajustes no caminho).
- `npm run build` em `web/`: sucesso, `/login` como Partial Prerender.
- Verificação manual não realizada nesta etapa (ambiente local não foi
  subido); a lógica replica exatamente o padrão já testado e usado em
  produção por `AuthGate.tsx`/`(shell)/layout.tsx`.

## Observação sobre o teste do wrapper

Uma tentativa inicial de testar `LoginPage` (o wrapper com `<Suspense>`)
diretamente via `render(<LoginPage />)` do Testing Library falhou — RTL não
resolve de forma confiável um server component assíncrono renderizado assim
em JSX puro fora do pipeline de streaming do Next. Esse teste foi removido;
a cobertura ficou concentrada no componente `LoginGate` (exportado nomeado),
que contém toda a lógica relevante, e é a mesma abordagem já usada em
`AuthGate.test.tsx` neste projeto (testa o componente de gate diretamente,
não o layout que o envolve em Suspense).

## Pendências

- Nenhuma nova pendência/débito introduzida por esta spec — a padronização
  de inputs que seria um débito entrou no escopo e foi entregue.
