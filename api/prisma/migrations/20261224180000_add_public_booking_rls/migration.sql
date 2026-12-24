-- RLS para o fluxo publico de agendamento (tela /agendar).
-- Politicas permissivas de SELECT sao combinadas por OR com as ja existentes:
-- nunca removem acesso que ja existia, so abrem uma via adicional de leitura
-- sem contexto autenticado. Nenhuma delas cobre dado sensivel de cliente.

CREATE POLICY barbershop_select_public ON "Barbershop" FOR SELECT
  USING (true);

CREATE POLICY barbershop_user_select_public ON "BarbershopUser" FOR SELECT
  USING (true);

CREATE POLICY work_schedule_select_public ON "WorkSchedule" FOR SELECT
  USING (true);

CREATE POLICY service_select_public ON "Service" FOR SELECT
  USING ("deactivatedAt" IS NULL);

-- Appointment guarda dado de cliente (nome/telefone/email), entao a policy
-- publica fica atras de uma variavel de sessao setada so pelo backend
-- (withPublicBooking), nunca vinda do cliente - mesmo padrao de app.lookup_code.
CREATE POLICY appointment_select_public_booking ON "Appointment" FOR SELECT
  USING (current_setting('app.public_booking', true) = 'true');
