# Spec — Contexts com fallback e timestamp de última busca

## Ideia central

As telas que já possuem um context de dados (hoje `MeContext` e `TotaisContext`) devem priorizar a leitura desse context antes de qualquer requisição. Somente quando o context não tiver o valor é que a tela deve acionar a rota de busca, e o resultado dessa busca deve ser guardado de volta no context, para que outras telas também se beneficiem dele.

Além disso, cada context deve passar a guardar uma constante com a data/hora da última busca realizada, capturada no exato momento em que a requisição é feita. Esse timestamp também define um limite de aproveitamento do cache: 5 minutos. Se o timestamp guardado tiver mais de 5 minutos, o valor do context é considerado vencido e a tela busca novamente, atualizando o context com o novo valor e o novo timestamp.

Os contexts também passam a verificar a permissão internamente antes de buscar ou expor o dado: a checagem de permissão (ex.: `barbearias.ler`) deixa de ser responsabilidade de cada tela e passa a ser feita dentro do próprio context/hook.

**Escopo final de quais telas ganham context**: nem toda tela de dados vai ganhar um context próprio. Usuários, Perfis e Permissões lidam com dados sensíveis (contas, vínculos, permissões do sistema) e não devem ser persistidos em memória do client além do necessário para a renderização da própria tela — por isso essas três telas **não** ganham context e continuam buscando os dados direto no servidor a cada acesso, como já funciona hoje. O padrão de context com fallback, timestamp e TTL se aplica apenas ao que já existe hoje: `MeContext` (identidade/permissões) e `BarbeariasContext` (dados de barbearias).

## Objetivo

- Reduzir buscas redundantes quando a informação já está disponível e ainda válida (dentro dos 5 minutos) no context.
- Criar uma defesa contra rede ruim ou falha pontual na busca inicial (feita no layout do shell): se o fetch do layout falhar e o context ficar vazio, a própria tela tenta buscar de novo e preenche o context, em vez de a aplicação ficar sem o dado.
- Dar visibilidade de quão recente é o dado exibido, através do timestamp da última busca.

## Necessidade

Hoje `MeContext` e `TotaisContext` são preenchidos uma única vez, no layout do shell (server-side), e nunca mais atualizados nem reconsultados pelas telas — mesmo quando a busca inicial falha (ex.: rede instável), deixando a tela sem dado e sem tentativa de recuperação.

## Métodos possíveis (visão ampla)

1. Transformar os contexts de apenas-leitura (valor fixo vindo do layout) em contexts com estado próprio no client, iniciados com o valor vindo do servidor, mas com uma função de atualização exposta para as telas preencherem o context quando necessário.
2. Nas telas que consomem esses contexts, checar primeiro o valor do context e seu timestamp; se ausente/vazio OU se o timestamp tiver mais de 5 minutos, chamar a rota de proxy já existente (ex.: `/api/barbearias`), e com o resultado, atualizar o context (valor + novo timestamp).
3. Adicionar ao tipo de cada context um campo de timestamp (ex.: `atualizadoEm`), atualizado tanto na carga inicial do layout quanto em qualquer nova busca feita pelas telas, e usado como critério de expiração do cache (limite de 5 minutos).

## Pontos afetados

- `web/app/(shell)/MeContext.tsx`
- `web/app/(shell)/TotaisContext.tsx`
- `web/app/(shell)/layout.tsx` (carga inicial dos contexts)
- `web/app/(shell)/admin/PainelInicial.tsx` (consumo de `TotaisContext`)
- `web/app/(shell)/admin/barbearias/page.tsx` (consumo de `TotaisContext`)

Explicitamente fora de escopo e descartado: criar `UsuariosContext`, `PerfisContext` ou `PermissoesContext` — essas telas não vão ganhar context, por lidarem com dados sensíveis.
