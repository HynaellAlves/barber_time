-- CreateEnum
CREATE TYPE "Weekday" AS ENUM ('DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SAB');

-- CreateTable
CREATE TABLE "WorkSchedule" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "barbershopId" TEXT NOT NULL,
    "weekday" "Weekday" NOT NULL,
    "startTime" TIME NOT NULL,
    "endTime" TIME NOT NULL,
    "closed" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WorkSchedule_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "WorkSchedule_userId_weekday_key" ON "WorkSchedule"("userId", "weekday");

-- AddForeignKey
ALTER TABLE "WorkSchedule" ADD CONSTRAINT "WorkSchedule_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkSchedule" ADD CONSTRAINT "WorkSchedule_barbershopId_fkey" FOREIGN KEY ("barbershopId") REFERENCES "Barbershop"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- RLS
ALTER TABLE "WorkSchedule" ENABLE ROW LEVEL SECURITY;

CREATE POLICY work_schedule_select_all ON "WorkSchedule" FOR SELECT
  USING (app_has_permission('schedules.readall'));

CREATE POLICY work_schedule_select_own ON "WorkSchedule" FOR SELECT
  USING (
    app_has_permission('schedules.readown')
    AND "userId" = current_setting('app.user_id', true)
  );

-- Só usada internamente pela criação/edição de usuário; nenhuma rota deste
-- módulo expõe INSERT.
CREATE POLICY work_schedule_insert ON "WorkSchedule" FOR INSERT
  WITH CHECK (
    app_has_permission('schedules.editall')
    OR app_has_permission('users.create')
    OR app_has_permission('users.edit')
  );

CREATE POLICY work_schedule_update_all ON "WorkSchedule" FOR UPDATE
  USING (app_has_permission('schedules.editall'))
  WITH CHECK (app_has_permission('schedules.editall'));

CREATE POLICY work_schedule_update_own ON "WorkSchedule" FOR UPDATE
  USING (
    app_has_permission('schedules.editown')
    AND "userId" = current_setting('app.user_id', true)
  )
  WITH CHECK (
    app_has_permission('schedules.editown')
    AND "userId" = current_setting('app.user_id', true)
  );
