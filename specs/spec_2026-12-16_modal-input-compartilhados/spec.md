# Spec — Sistema compartilhado de Modal e Input

Data: 2026-12-16

## Objetivo

Criar um sistema de Modal e de Input compartilhados e reutilizáveis para padronizar as telas de criação, edição e visualização de registros na aplicação web (Barbearias, Usuários, Perfis, e futuras telas), reduzindo a duplicação de markup/estilo que existe hoje.

## Necessidade

Hoje cada tela resolve seu próprio modal de criação do zero (`NovaBarbeariaModal`, `NovoPerfilModal`, `NovoUsuarioModal`), repetindo o mesmo shell visual (overlay, cartão, cabeçalho com título e botão de fechar) e os mesmos campos de formulário com classes Tailwind coladas em cada `<input>`/`<select>`. O `DetailModal` cobre visualização/edição via composição ad-hoc (props `campos`/`acoes`/`edicao`), mas não compartilha nada com os modais de criação. Resultado: qualquer ajuste visual ou de comportamento (ex.: o fix de foco, uma nova mensagem de erro padrão) precisa ser replicado manualmente em vários arquivos.

## Escopo desta demanda

- Construir o componente de **Modal compartilhado**, com suporte às 3 variantes necessárias hoje: **criação**, **edição** e **visualização**.
- O Modal terá 4 divisões internas padronizadas: **cabeçalho**, **corpo**, **rodapé** e uma área de **avisos internos**, que cobre tanto mensagens de erro de submissão (ex.: falha de validação vinda do backend) quanto alertas informativos contextuais (ex.: "este usuário está desativado"), com distinção visual entre os dois.
- Construir os **componentes de Input compartilhados**, com variantes de formatação para: **texto**, **email**, **senha**, **select**, **telefone**, **número comum**, **moeda** e **CPF**.
- **Fora de escopo nesta demanda**: migrar as telas já existentes (Barbearias, Usuários, Perfis) para os novos componentes. Esta demanda entrega o sistema pronto para uso; a migração de cada tela fica para demandas futuras, uma a uma.
- **Fora de escopo**: o `ConfirmModal` (confirmação de ações como exclusão/desativação) permanece como está, separado, fora das 3 variantes do novo sistema.

## Pontos afetados

- Novos componentes em `web/app/components/` (Modal e suas variantes; Input e suas variantes de formatação).
- Nenhuma tela existente é alterada nesta demanda — `DetailModal`, `NovaBarbeariaModal`, `NovoPerfilModal`, `NovoUsuarioModal` e `ConfirmModal` continuam funcionando exatamente como hoje.

## Métodos levantados (amplo, sem detalhe técnico)

- Modal como componente de **composição**, não de configuração: o sistema compartilhado expõe a casca (overlay + cartão) e os 4 subcomponentes (Cabeçalho, Corpo, Rodapé, Avisos) prontos para uso, mas é responsabilidade de cada tela montá-los na ordem e com o conteúdo que fizer sentido para ela. Não há um componente único que recebe uma lista de "campos" e decide por conta própria a ordem/estrutura interna.
- O Modal (casca + 4 áreas + 3 variantes) vive num único componente/arquivo — as áreas e as variantes não são divididas em arquivos separados.
- O Modal expõe, através de contexto, não a variante inteira (criação/edição/visualização), mas um booleano simples derivado dela — algo como "somente leitura". O próprio Modal traduz sua variante internamente para esse booleano antes de expor; o Input nunca compara contra as 3 variantes, só lê esse booleano.
- Essa leitura é opcional e tem padrão sensato: se o Input não estiver dentro de nenhum Modal (ou o Modal não prover o contexto), o padrão é "editável" — afinal, por natureza, um input existe para ser editado.
- Quando "somente leitura", o Input se exibe como **texto estático** (label + valor formatado), sem renderizar nenhum elemento de formulário — igual ao que o `DetailModal` já faz hoje.
- Inputs como componentes de campo totalmente independentes do Modal — arquivos/componentes próprios, sem nenhuma dependência do sistema de Modal —, cada um encapsulando sua própria formatação/validação (ex.: máscara de CPF, formatação de moeda), reutilizáveis tanto dentro do Modal quanto fora dele (ex.: em qualquer formulário de página). A tela não precisa decidir manualmente nem duplicar JSX por variante — cada Input resolve sozinho sua própria exibição.

## Decisões já confirmadas com o dono do projeto

- `ConfirmModal` fica separado, fora do sistema de 3 variantes.
- A área de avisos cobre tanto erros de submissão quanto alertas informativos.
- Esta demanda constrói só o sistema; a migração das telas existentes é posterior.
- Variantes de input necessárias: texto, email, senha, select, telefone, número comum, moeda, CPF.
- O Modal compartilhado é montado por composição: cada tela decide a ordem e o conteúdo de seus subcomponentes (Cabeçalho, Corpo, Rodapé, Avisos), sem um componente central que imponha a estrutura interna. Isso permite reordenar campos ou adicionar campos específicos em uma tela sem afetar as demais.
- O ícone do cabeçalho é fixo por variante, decidido automaticamente pelo próprio Modal (não customizável pela tela): criação = `Plus`, edição = `Pencil`, visualização = sem ícone.
- A área de Avisos distingue erro de submissão de alerta informativo por cor: vermelho para erro, amarelo/âmbar para informativo — cada um com fundo semi-transparente (ex.: `bg-red-500/15`/`bg-amber-500/15`) e texto na cor sólida correspondente, mesma convenção já usada em badges e botões do sistema (ex.: variante `danger`). O fundo esmaecido fica restrito à área do próprio aviso, não ao modal inteiro.
