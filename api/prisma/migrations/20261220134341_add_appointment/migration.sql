-- CreateTable
CREATE TABLE "Appointment" (
    "id" TEXT NOT NULL,
    "barbershopId" TEXT NOT NULL,
    "barberId" TEXT NOT NULL,
    "startAt" TIMESTAMP(3) NOT NULL,
    "endAt" TIMESTAMP(3) NOT NULL,
    "clientName" TEXT NOT NULL,
    "clientPhone" TEXT NOT NULL,
    "clientEmail" TEXT NOT NULL,
    "lookupCode" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Appointment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Appointment_lookupCode_key" ON "Appointment"("lookupCode");

-- AddForeignKey
ALTER TABLE "Appointment" ADD CONSTRAINT "Appointment_barbershopId_fkey" FOREIGN KEY ("barbershopId") REFERENCES "Barbershop"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Appointment" ADD CONSTRAINT "Appointment_barberId_fkey" FOREIGN KEY ("barberId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- RLS Appointment
-- Agendamento e um fluxo publico (cliente sem login marcando horario), por isso
-- o INSERT e livre; a validacao de conflito de horario fica por conta da rota.
-- O SELECT tem 3 policies permissivas independentes (Postgres junta com OR):
--   - por codigo de localizacao (app.lookup_code), para o cliente sem login;
--   - por schedule.read + ser o proprio barbeiro (app.user_id), para a agenda do barbeiro;
--   - por appointments.read, sem filtro, para visao administrativa geral.
-- Sem policy de UPDATE/DELETE ainda: nao ha fluxo de cancelamento/edicao nesta etapa.
ALTER TABLE "Appointment" ENABLE ROW LEVEL SECURITY;

CREATE POLICY appointment_insert ON "Appointment" FOR INSERT
  WITH CHECK (true);

CREATE POLICY appointment_select_by_code ON "Appointment" FOR SELECT
  USING ("lookupCode" = current_setting('app.lookup_code', true));

CREATE POLICY appointment_select_own ON "Appointment" FOR SELECT
  USING (app_has_permission('schedule.read') AND "barberId" = current_setting('app.user_id', true));

CREATE POLICY appointment_select_all ON "Appointment" FOR SELECT
  USING (app_has_permission('appointments.read'));
