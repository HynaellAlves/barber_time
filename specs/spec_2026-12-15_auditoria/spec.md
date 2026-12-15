# Spec — Tabela de auditoria

## Objetivo
Toda escrita de domínio no sistema passa a gerar um registro de auditoria, contendo: a entidade
afetada, quem realizou a ação, quando, e o payload dos dados. Um service central
(`AuditoriaService`) concentra a gravação; cada controller chama esse service explicitamente logo
após a escrita ter sucesso. Uma tela dedicada no `web` lista os eventos registrados.

## Decisões já confirmadas com o dono do projeto
- **Sessão (login/logout) fica fora do escopo.** É infraestrutura de autenticação, não uma ação
  administrativa de domínio.
- **Mecanismo: registro manual e centralizado.** Sem interceptação automática via Prisma. Cada
  controller, após a escrita ter sucesso, chama `AuditoriaService.registrar(...)` explicitamente.

## Escopo — pontos de escrita a instrumentar

| Controller | Ação | Entidade | Ação de auditoria |
|---|---|---|---|
| `BarbeariaController.create` | `POST /barbearias` | Barbearia | `CRIAR` |
| `BarbeariaController.update` | `PATCH /barbearias/:id` | Barbearia | `EDITAR` |
| `BarbeariaController.remove` | `DELETE /barbearias/:id` | Barbearia | `EXCLUIR` |
| `PerfilController.create` | `POST /perfis` | Perfil | `CRIAR` |
| `PerfilController.atribuir` | `POST /perfis/:id/permissoes` | PerfilPermissao | `ATRIBUIR_PERMISSAO` |
| `PerfilController.revogar` | `DELETE /perfis/:id/permissoes/:permissaoId` | PerfilPermissao | `REVOGAR_PERMISSAO` |
| `UserController.create` | `POST /users` | User | `CRIAR` |
| `UserController.update` | `PATCH /users/:id` | User | `EDITAR` |
| `UserController.desativar` | `POST /users/:id/desativar` | User | `DESATIVAR` |
| `UserController.reativar` | `POST /users/:id/reativar` | User | `ATIVAR` |

10 pontos de escrita, em 3 controllers.

## O que cada registro de auditoria guarda
- **Entidade**: nome do model afetado (ex.: `Barbearia`) e o id do registro afetado.
- **Ação**: uma das 7 ações de negócio da tabela acima (não é só o verbo HTTP cru).
- **Quem realizou**: o **email** do usuário autenticado, gravado como snapshot (`userEmail`,
  string solta, sem FK para `User`). O controller continua passando só o `userId` (de
  `request.user`, populado pelo `JwtAuthGuard`); é o `AuditoriaService` quem resolve o email
  correspondente e grava o snapshot — a tabela de auditoria fica desacoplada do ciclo de vida do
  `User`, sem risco de erro de leitura/join se um usuário deixar de existir.
- **Quando**: timestamp de criação do próprio registro de auditoria (`createdAt`).
- **Payload**: o registro resultante da operação (o que o controller já retorna ao cliente) — ou
  seja, o estado final persistido, não o corpo bruto da requisição. Para `EXCLUIR`, é o registro tal
  como estava antes de ser apagado (retornado pelo `delete` do Prisma).

## Imutabilidade (decisão adicional)
A tabela `AuditoriaLog` é protegida por um trigger no próprio banco de dados que bloqueia qualquer
`UPDATE` ou `DELETE` nela, de onde quer que a tentativa venha (aplicação, console SQL, outra
ferramenta) — só `INSERT` e leitura são permitidos. Isso é independente do mecanismo de escrita
(continua manual/centralizado); é uma trava extra de defesa em profundidade, garantindo que o
histórico não possa ser alterado nem apagado mesmo por um bug de aplicação.

## Tela dedicada (web)
Nova rota `/admin/auditoria`, listando os eventos (mais recentes primeiro), com os campos acima.
Entra no menu lateral e nos cards da visão geral, atrás de uma nova permissão `auditoria.ler`.

## Fora de escopo
- Qualquer escrita em `Sessao` (login, logout, desativação de sessão ao desativar usuário).
- Edição/exclusão de registros de auditoria (a tabela é só de leitura por natureza).
- Diff campo-a-campo entre o estado anterior e o novo (o payload é o estado resultante, não um
  "antes/depois").
- Falha na gravação da auditoria **não** deve impedir a escrita de negócio de ter sucesso — se o
  registro de auditoria falhar, a operação principal já foi concluída e sua resposta já seria
  enviada ao cliente; o erro de auditoria é logado no servidor (não propagado), para não derrubar
  uma ação legítima do usuário por um problema secundário.

## Critério de pronto
- Migration criando a tabela `AuditoriaLog`, relacionada a `User`.
- Nova permissão `auditoria.ler`, concedida automaticamente ao perfil ADMIN via seed (que já
  concede todas as permissões do catálogo ao ADMIN).
- `AuditoriaService` (registrar + listar com filtros) e `AuditoriaController` (`GET /auditoria`),
  protegidos por um guard que exige `auditoria.ler`.
- Os 10 pontos de escrita listados chamando `AuditoriaService.registrar(...)` após o sucesso.
- Tela `/admin/auditoria` no `web`, com tabela listando os eventos, atrás da mesma permissão.
- Testes cobrindo `AuditoriaService` e os pontos de integração mais relevantes.
