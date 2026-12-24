# Débitos técnicos

Itens identificados durante o desenvolvimento, fora do escopo da spec em que foram encontrados, a resolver em spec própria no futuro.

## `appointment.service.ts` — checagens de existência rodando sem contexto RLS

No método `create` (rota pública de agendamento, sem login), as checagens de `barbershopId`, `barberId`/role e vínculo (`BarbershopUser`) rodam via `this.prisma` direto, sem nenhum contexto de permissão (`withAppointmentContext` ou equivalente). Como `Barbershop`, `User` e `BarbershopUser` têm RLS ativado, essas leituras hoje provavelmente sempre retornam vazio em produção, fazendo a validação de "existe" falhar sempre. Não identificado antes porque os testes mockam o Prisma diretamente.

Diferente dos casos já corrigidos em `service.service.ts`/`user.service.ts` (que viraram checagem via FK constraint do Postgres, já que eram só "esse id existe"), aqui duas das três checagens são regra de negócio, não integridade referencial pura, e não dá pra resolver só com FK:
- `barberId` existe **e** `role === 'BARBER'` — a FK garante só a existência do id, não o valor de `role`.
- vínculo `BarbershopUser` (o barbeiro pertence a essa barbershop) — não existe FK direta de `Appointment` pra `BarbershopUser`, é checagem de relacionamento entre duas tabelas.

Precisa de uma solução própria (ex.: política RLS pública específica, ou função `SECURITY DEFINER`) a desenhar com calma.

## `BarbershopUser` como tabela de relação — provavelmente deveria ser uma FK direta em `User`

Hoje um barbeiro só pode pertencer a uma barbershop por vez, por design (toda a aplicação assume isso: campo singular `barbershopId` em `create`/`update` de usuário, sem UI de múltiplos vínculos). Mas o modelo usa `BarbershopUser`, uma tabela de relação N:N (`@@unique([barbershopId, userId])`), que permitiria múltiplos vínculos por acidente — e dá mais complexidade (RLS com `EXISTS` subquery em vez de comparação direta, mais uma tabela, mais um join) sem ganhar nada, já que a regra de negócio nunca usa o lado N:N de fato.

Trocar por uma coluna direta `barbershopId String?` em `User` simplificaria bastante, mas o raio de impacto é grande: toca `appointment` (RLS de agendamento), `service` (as policies `_own` criadas na spec de catálogo de serviços), `user.service.ts` (toda lógica de criar/editar barbeiro), a policy `barbershop_user_select_own` e a extensão do `/auth/me` com `barbershopLinks` — todas já implementadas sobre o modelo atual. Migrar precisa de uma spec própria, com escopo e impacto avaliados com calma, não no meio de outra spec.

Bug relacionado, achado ao investigar isso: em `user.service.ts`, método `update()`, se um barbeiro continua BARBER mas troca de barbershop, o código só cria o vínculo novo (`upsert`) e nunca remove o vínculo antigo (o `deleteMany` só roda quando o `role` deixa de ser BARBER) — na prática pode deixar o barbeiro vinculado a duas barbershops ao mesmo tempo, por bug, não por design.
