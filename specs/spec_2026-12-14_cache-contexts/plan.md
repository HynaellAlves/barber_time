# Plano — Contexts com fallback, timestamp e TTL de 5min

## Resumo técnico

A lógica de "consumir o context primeiro, buscar e gravar se faltar ou estiver vencido" fica concentrada dentro dos próprios hooks `useMe()` e `useBarbearias()`, via `useEffect`. Assim, nenhuma das telas/componentes que já consomem esses hooks precisa de alteração — ganham o comportamento novo automaticamente, mantendo a mesma assinatura de retorno que já usam hoje.

## Arquivos novos

### `web/app/lib/cache.ts`
Constante e helper compartilhados pelos dois contexts:
```ts
export const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutos

export function estaExpirado(atualizadoEm: string | null): boolean {
  if (!atualizadoEm) return true;
  return Date.now() - new Date(atualizadoEm).getTime() > CACHE_TTL_MS;
}
```

### `web/app/api/auth/me/route.ts`
Novo proxy `GET`, nos moldes dos já existentes (`/api/barbearias` POST), lendo o cookie `token` no servidor e repassando para `${API_URL}/auth/me`. Necessário porque hoje só o layout (server component) busca `/auth/me` direto na API; o fallback do client precisa de uma rota same-origin para reaproveitar o cookie httpOnly.

## Arquivos alterados

### `web/app/api/barbearias/route.ts`
Adicionar `export async function GET()`, mesmo padrão do `POST` já existente, proxy para `${API_URL}/barbearias`.

### `web/app/(shell)/MeContext.tsx`
- Passa a guardar estado interno (`useState`) para `me` e `atualizadoEm`, inicializados pelos valores vindos do layout.
- `setMe(novo)` atualiza os dois de uma vez, carimbando `atualizadoEm` com `new Date().toISOString()` no momento da chamada.
- `useMe()` continua retornando só `Me | null` (compatibilidade com os 6 consumidores atuais), mas por trás roda um `useEffect` que:
  - Verifica `estaExpirado(atualizadoEm)`.
  - Se vencido (ou nunca buscado), chama `GET /api/auth/me`; se vier ok, grava no context via `setMe`.
  - Se já estiver dentro do TTL, não faz nada (reaproveita o context).

### `web/app/(shell)/BarbeariasContext.tsx` (renomeado de `TotaisContext.tsx`)
Mesmo tratamento, com uma checagem de permissão a mais:
- Estado interno para `barbeariasDados` (`{ totalBarbearias, barbearias }`) e `atualizadoEm`.
- `setBarbeariasDados(novo)` atualiza valor + timestamp.
- `useBarbearias()` passa a chamar `useMe()` internamente para checar `permissoes.includes("barbearias.ler")`.
  - Sem essa permissão: não dispara nenhuma busca e sempre retorna `barbeariasDados: null`, mesmo que o context já tenha dado guardado (ex.: usuário perdeu a permissão em outra aba/sessão).
  - Com a permissão: funciona como antes — verifica `estaExpirado(atualizadoEm)`, busca `GET /api/barbearias` quando vencido/ausente, grava via `setBarbeariasDados`.
- Continua retornando `{ barbeariasDados, atualizadoEm, setBarbeariasDados }` (shape já usado por `PainelInicial` e pela tela de Barbearias).

Consequência: a checagem manual `me?.permissoes.includes("barbearias.ler")` que hoje existe em `PainelInicial.tsx` (para decidir se mostra o `StatCard`) deixa de ser necessária ali — passa a bastar checar se `barbeariasDados` veio `null` ou não, já que o próprio hook aplica a regra.

### `web/app/(shell)/layout.tsx`
**Ajustado durante a execução, por decisão explícita do dono do projeto**: o layout deixa de montar o payload de `me`/`barbearias` por completo. Sua única responsabilidade passa a ser o gate de autenticação:
- Sem cookie `token` → redireciona para `/login`.
- Com `token`, chama `/auth/me` só para checar o status (401 → token inválido/expirado → redireciona para `/login`).
- Não busca mais `/barbearias` nem constrói `me`/`barbeariasDados` — passa `me={null}` e `barbeariasDados={null}` (com `atualizadoEm: null`) para os providers, deixando o preenchimento 100% a cargo dos hooks `useMe()`/`useBarbearias()` no client, que buscam assim que montam (`atualizadoEm: null` já conta como vencido).

Alternativa descartada: remover também a checagem de token/401 do layout (deixar tudo 100% client-side). Rejeitada porque isso tiraria o redirecionamento automático para `/login` em caso de token inválido/expirado do lado do servidor — uma proteção que não deve depender só do client.

## Pontos não alterados (ganham o comportamento de graça)

`ShellChrome.tsx`, `admin/barbearias/page.tsx`, `UsuarioAcoes.tsx`, `PerfisTabela.tsx`, `BarbeariaAcoes.tsx` — todos continuam chamando `useMe()`/`useBarbearias()` do jeito que já chamam hoje.

`PainelInicial.tsx` tem uma única simplificação pontual: troca a condição `me?.permissoes.includes("barbearias.ler") && <StatCard .../>` por `barbeariasDados && <StatCard .../>`, já que a permissão passa a ser aplicada dentro do próprio `useBarbearias()`.

## Escopo final: nenhum context novo para Usuários, Perfis e Permissões

Essas três telas continuam exatamente como estão hoje — busca server-side a cada acesso (`cookies()` + `fetch` direto no layout da própria página), sem context, sem cache e sem TTL. Não há `UsuariosContext`, `PerfisContext` nem `PermissoesContext` neste nem em nenhum plano futuro implícito; qualquer context para esses dados exigiria pedido explícito e nova decisão, dado que são dados sensíveis.

## Riscos e observações

- Se mais de um componente montar ao mesmo tempo com o context vencido, cada um dispara sua própria chamada de fallback (sem deduplicação) — aceitável para o tamanho atual do app; otimização de dedupe fica fora de escopo, a não ser que seja pedida.
- A checagem de expiração acontece quando o hook é montado/reavaliado (`useEffect` com dependência em `atualizadoEm`), não por um timer contínuo — ou seja, uma tela aberta e parada por mais de 5 minutos sem remontar não vai revalidar sozinha; a revalidação ocorre na próxima vez que o hook rodar (nova montagem/navegação). Se o dono do projeto quiser revalidação por timer enquanto a tela fica aberta, isso é um adicional fora deste plano.
- Nenhum dado sensível novo é exposto ao client: as rotas `GET` continuam lendo o cookie `token` httpOnly no servidor, igual ao padrão já usado nas rotas `POST` existentes.
