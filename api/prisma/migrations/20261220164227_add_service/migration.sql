-- CreateTable
CREATE TABLE "Service" (
    "id" TEXT NOT NULL,
    "barbershopId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "durationMinutes" INTEGER NOT NULL,
    "price" DECIMAL(10,2) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deactivatedAt" TIMESTAMP(3),

    CONSTRAINT "Service_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "Service" ADD CONSTRAINT "Service_barbershopId_fkey" FOREIGN KEY ("barbershopId") REFERENCES "Barbershop"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- RLS Service
-- Sem exclusao definitiva: desativacao e logica (deactivatedAt), por isso nao
-- ha policy de DELETE. Cada comando (SELECT/INSERT/UPDATE) tem duas policies
-- permissivas independentes (Postgres junta com OR): uma pra admin, sem
-- filtro (services.*all); outra pro barbeiro, restrita as barbershops as
-- quais ele esta vinculado via BarbershopUser (services.*own).
ALTER TABLE "Service" ENABLE ROW LEVEL SECURITY;

CREATE POLICY service_select_all ON "Service" FOR SELECT
  USING (app_has_permission('services.readall'));

CREATE POLICY service_select_own ON "Service" FOR SELECT
  USING (
    app_has_permission('services.readown')
    AND EXISTS (
      SELECT 1 FROM "BarbershopUser" bu
      WHERE bu."barbershopId" = "Service"."barbershopId"
        AND bu."userId" = current_setting('app.user_id', true)
    )
  );

CREATE POLICY service_insert_all ON "Service" FOR INSERT
  WITH CHECK (app_has_permission('services.createall'));

CREATE POLICY service_insert_own ON "Service" FOR INSERT
  WITH CHECK (
    app_has_permission('services.createown')
    AND EXISTS (
      SELECT 1 FROM "BarbershopUser" bu
      WHERE bu."barbershopId" = "Service"."barbershopId"
        AND bu."userId" = current_setting('app.user_id', true)
    )
  );

CREATE POLICY service_update_all ON "Service" FOR UPDATE
  USING (app_has_permission('services.editall'))
  WITH CHECK (app_has_permission('services.editall'));

CREATE POLICY service_update_own ON "Service" FOR UPDATE
  USING (
    app_has_permission('services.editown')
    AND EXISTS (
      SELECT 1 FROM "BarbershopUser" bu
      WHERE bu."barbershopId" = "Service"."barbershopId"
        AND bu."userId" = current_setting('app.user_id', true)
    )
  )
  WITH CHECK (
    app_has_permission('services.editown')
    AND EXISTS (
      SELECT 1 FROM "BarbershopUser" bu
      WHERE bu."barbershopId" = "Service"."barbershopId"
        AND bu."userId" = current_setting('app.user_id', true)
    )
  );
