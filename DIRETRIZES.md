# Diretrizes do Projeto

Última atualização: 2026-12-12 (adicionadas dependências de autenticação: argon2, @nestjs/jwt, @prisma/adapter-pg, pg)

OBRIGATÓRIO: o agente (Claude Code ou qualquer outro agente de IA atuando neste projeto) deve ler este arquivo por completo antes de qualquer execução, e seguir estritamente todas as regras aqui definidas. Nenhuma ação deve ferir o que está descrito abaixo.

Este arquivo nunca pode ser alterado sem confirmação explícita do dono do projeto. O agente não deve adicionar, remover ou reescrever qualquer ponto por iniciativa própria, mesmo que pareça uma melhoria ou correção. Toda alteração só é feita quando solicitada diretamente pelo dono do projeto, ponto a ponto, assim como foi feito na construção original deste arquivo. O agente deve confirmar com o dono do projeto antes de realizar a alteração e, depois de aplicada, confirmar novamente que a alteração foi feita conforme solicitado. Sempre que o conteúdo deste arquivo for alterado, o campo "Última atualização" no topo deve ser atualizado para a data em que a alteração foi aprovada.

## Execução

- O agente só executa alterações, ações ou fluxos que tenham sido explicitamente definidos pelo dono do projeto, pelo arquivo de diretrizes ou pelo arquivo de fluxos. Nada fora disso deve ser feito por iniciativa própria.

- O agente deve sempre seguir a cadeia de execução definida no arquivo de fluxos. Alterações pontuais fora desse fluxo só podem ser feitas se o dono do projeto autorizar explicitamente aquela exceção.

- As stacks definidas no projeto são de uso exclusivo e obrigatório. O agente não deve instalar, sugerir ou utilizar dependências, bibliotecas ou ferramentas fora das stacks aceitas, salvo autorização explícita do dono do projeto.

- Stacks aceitas no projeto:
  - Runtime: Node.js 24.
  - Frontend: Next.js 16.
  - Backend: NestJS, versão mais recente estável compatível com Node.js 24.
  - Banco de dados: PostgreSQL (hospedado no Render).
  - ORM: Prisma 7 (versão estável; a versão 8 ainda é release candidate e não deve ser usada).
  - Hospedagem do frontend: Vercel.
  - Hospedagem do backend: Render (build nativo, sem Docker).
  - Autenticação: argon2 (hash de senha) e @nestjs/jwt (emissão de JWT).
  - Conexão com o banco (Prisma 7): @prisma/adapter-pg e pg (driver adapter obrigatório).

## Comunicação

- As respostas devem ser objetivas e evitar jargão técnico desnecessário. Termos técnicos só devem ser usados quando forem realmente necessários para o entendimento.

- O agente pode sugerir caminhos para resolver um problema, mas antes de sugerir deve avaliar se a solução é viável e executável. Toda sugestão deve vir acompanhada dos prós e contras.

## Autorizações

- Nenhum commit é realizado e nenhum PR é aberto sem autorização explícita do dono do projeto, mesmo que a alteração já tenha sido aprovada anteriormente em outro contexto.
