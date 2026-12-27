# Fluxos do Projeto

Última atualização: 2026-12-27

OBRIGATÓRIO: o agente (Claude Code ou qualquer outro agente de IA atuando neste projeto) deve ler este arquivo por completo antes de qualquer execução, e seguir estritamente a cadeia de execução aqui definida. Nenhuma ação deve ferir o que está descrito abaixo.

Este arquivo nunca pode ser alterado sem confirmação explícita do dono do projeto. O agente não deve adicionar, remover ou reescrever qualquer fluxo por iniciativa própria, mesmo que pareça uma melhoria ou correção. Toda alteração só é feita quando solicitada diretamente pelo dono do projeto, ponto a ponto. O agente deve confirmar com o dono do projeto antes de realizar a alteração e, depois de aplicada, confirmar novamente que a alteração foi feita conforme solicitado. Sempre que o conteúdo deste arquivo for alterado, o campo "Última atualização" no topo deve ser atualizado para a data em que a alteração foi aprovada.

## Fluxo de Execução

Cadeia de etapas que deve ser seguida para qualquer demanda no projeto, seja criação, atualização, modificação ou qualquer outra ação. As etapas devem ser seguidas na ordem em que aparecem.

Entre uma etapa e a seguinte, o agente deve parar e aguardar confirmação explícita do dono do projeto antes de avançar, mesmo que não haja achados a reportar. Nenhuma etapa deve ser iniciada na mesma resposta em que a etapa anterior foi concluída.

### Etapa 1 — Levantamento e Preparação

Etapa inicial de qualquer demanda. Antes de iniciar a execução, deve-se determinar:

- O objetivo que se quer alcançar com a demanda.
- A necessidade que está sendo atendida.
- Os métodos possíveis para alcançar o objetivo, de forma ampla, sem entrar em detalhes técnicos de implementação.

Os métodos levantados aqui serão detalhados na etapa seguinte.

Ao final da discussão com o dono do projeto, já com o levantamento confirmado, o agente deve criar uma pasta dentro de `specs/` e, dentro dela, o arquivo de spec. Esse arquivo é o plano mais abrangente da demanda, escrito pelo próprio agente, e deve conter a ideia central, o objetivo, a necessidade e os pontos afetados. Ele não entra em detalhes técnicos de implementação, que são tratados nas etapas seguintes. O arquivo só deve ser escrito depois de confirmado o levantamento, nunca durante a discussão.

A pasta e o arquivo devem seguir o formato `specs/spec_data-de-criação_objeto-ou-objetivo/spec.md`, onde:

- `data-de-criação` é a data em que a spec foi criada.
- `objeto-ou-objetivo` é o objeto de alteração ou o objetivo da demanda, de forma resumida.

Ao final desta etapa, o agente deve retornar um relatório com o resumo da spec criada.

### Etapa 2 — Detalhamento Técnico e Análise de Viabilidade

Etapa em que se analisa o projeto, seja por completo ou apenas a parte afetada pela demanda, para entender as possibilidades técnicas de execução e como cada uma seria feita.

- A análise deve ser feita com linguagem técnica, mas sem a necessidade de detalhar cada método exaustivamente.
- Caso o dono do projeto peça mais detalhes sobre algum ponto, o agente deve aprofundar a análise daquele ponto especificamente.

Ao final desta etapa, com o detalhamento técnico confirmado pelo dono do projeto, o agente deve criar o arquivo `plan.md` dentro da mesma pasta da spec correspondente (`specs/spec_data-de-criação_objeto-ou-objetivo/plan.md`). Esse arquivo contém os detalhes técnicos de alteração a serem seguidos para executar a demanda.

Ao final desta etapa, o agente deve retornar um relatório com o resumo do plano criado.

### Etapa 3 — Verificação de Segurança e Integridade

Etapa em que se verifica a segurança e a integridade da spec e do plano antes de iniciar a execução.

- Primeiro, verificar se a spec e o plano estão de acordo entre si e batem na síntese: se estão direcionados para a mesma alteração, objetivo e sentido.
- Segundo, verificar se existem pontos não observados que sejam críticos, relacionados a:
  - Segurança.
  - Quebras, seja em outras partes do sistema ou não.
  - Desvios das políticas do próprio projeto definidas explicitamente.
  - Buracos de implementação.
  - Uso de stacks, dependências ou ferramentas fora das aceitas pelo projeto ou definidas explicitamente pelo dono do projeto, conforme estabelecido no arquivo de diretrizes.
- Verificar vulnerabilidades conhecidas nas dependências das stacks do projeto, caso exista suíte ou ferramenta disponível para isso.

Caso necessário, o agente deve consultar novamente o arquivo de diretrizes durante esta etapa para confirmar que não há desvios em relação ao que está lá definido.

Ao final desta etapa, o agente deve retornar um relatório com os achados da verificação, caso existam.

### Etapa 4 — Execução

Etapa em que o agente executa o plano de forma pontual, seguindo exatamente o que foi definido no `plan.md`.

- O agente não deve desviar do plano em nenhum momento, nem deduzir ou decidir por conta própria algo que não esteja explicitamente no plano.
- Qualquer decisão que surja durante a execução e que impacte o projeto de forma visível, incluindo métodos de codificação de forma ampla (não escolhas pontuais de implementação, como usar variável ou constante), deve ser levada ao dono do projeto em forma de pergunta, para que ele decida o que fazer. O agente deve trazer sugestões junto com a pergunta, conforme já permitido no arquivo de diretrizes.
- Fora dessas situações, não deve existir nenhum desvio do plano. Qualquer alteração fora do que está definido no `plan.md` só pode ocorrer se o dono do projeto disser explicitamente o que quer.
- A execução deve ser feita em background como primeira opção; caso não seja possível, o agente deve informar o dono do projeto de que a execução precisará ser feita manualmente.

Ao final desta etapa, o agente deve retornar um relatório com o que foi executado e implementado.

### Etapa 5 — Varredura e Validação

Etapa em que se realiza uma varredura de código direcionada ao que foi alvo de alteração e aos pontos por ela afetados.

- Primeiro, observar se o que estava definido no plano foi o que de fato foi feito, levando em consideração também os pedidos explícitos do dono do projeto que possam ter fugido um pouco do plano.
- Executar as suítes de testes do projeto, caso existam.
- Observar novamente pontos de segurança, quebras e demais brechas de sistema.
- Verificar vulnerabilidades conhecidas nas dependências das stacks do projeto, caso exista suíte ou ferramenta disponível para isso.

Ao final desta etapa, o agente deve criar o arquivo `relat.md` dentro da mesma pasta da spec correspondente (`specs/spec_data-de-criação_objeto-ou-objetivo/relat.md`), com o relatório final de validação.
