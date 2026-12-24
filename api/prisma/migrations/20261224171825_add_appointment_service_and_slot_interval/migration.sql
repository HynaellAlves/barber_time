-- AlterTable
ALTER TABLE "BarbershopUser" ADD COLUMN     "slotIntervalMinutes" INTEGER NOT NULL DEFAULT 30;

-- CreateTable
CREATE TABLE "AppointmentService" (
    "id" TEXT NOT NULL,
    "appointmentId" TEXT NOT NULL,
    "serviceId" TEXT NOT NULL,
    "price" DECIMAL(10,2) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AppointmentService_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "AppointmentService_appointmentId_serviceId_key" ON "AppointmentService"("appointmentId", "serviceId");

-- AddForeignKey
ALTER TABLE "AppointmentService" ADD CONSTRAINT "AppointmentService_appointmentId_fkey" FOREIGN KEY ("appointmentId") REFERENCES "Appointment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AppointmentService" ADD CONSTRAINT "AppointmentService_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "Service"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- RLS AppointmentService
-- Mesma confianca do fluxo publico de Appointment: inserir/ler uma linha de
-- AppointmentService so e permitido dentro da mesma transacao que ja setou
-- app.lookup_code com o codigo do Appointment relacionado (nao e uma policy
-- livre tipo WITH CHECK (true); confia no codigo do agendamento, nao em
-- "qualquer um pode inserir").
ALTER TABLE "AppointmentService" ENABLE ROW LEVEL SECURITY;

CREATE POLICY appointment_service_insert ON "AppointmentService" FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM "Appointment" a
      WHERE a.id = "appointmentId"
        AND a."lookupCode" = current_setting('app.lookup_code', true)
    )
  );

CREATE POLICY appointment_service_select_by_code ON "AppointmentService" FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM "Appointment" a
      WHERE a.id = "appointmentId"
        AND a."lookupCode" = current_setting('app.lookup_code', true)
    )
  );
