-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deactivatedAt" TIMESTAMP(3),

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Credential" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Credential_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Barbershop" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Barbershop_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BarbershopUser" (
    "id" TEXT NOT NULL,
    "barbershopId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BarbershopUser_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Permission" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Permission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Profile" (
    "id" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deactivatedAt" TIMESTAMP(3),

    CONSTRAINT "Profile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProfilePermission" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "permissionId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "ProfilePermission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Session" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "Session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL,
    "entity" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "userEmail" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Credential_email_key" ON "Credential"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Credential_userId_key" ON "Credential"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "BarbershopUser_barbershopId_userId_key" ON "BarbershopUser"("barbershopId", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "Permission_key_key" ON "Permission"("key");

-- CreateIndex
CREATE UNIQUE INDEX "Profile_role_key" ON "Profile"("role");

-- CreateIndex
CREATE UNIQUE INDEX "ProfilePermission_profileId_permissionId_key" ON "ProfilePermission"("profileId", "permissionId");

-- CreateIndex
CREATE UNIQUE INDEX "Session_token_key" ON "Session"("token");

-- CreateIndex
CREATE INDEX "AuditLog_entity_entityId_idx" ON "AuditLog"("entity", "entityId");

-- CreateIndex
CREATE INDEX "AuditLog_userEmail_idx" ON "AuditLog"("userEmail");

-- CreateIndex
CREATE INDEX "AuditLog_createdAt_idx" ON "AuditLog"("createdAt");

-- AddForeignKey
ALTER TABLE "Credential" ADD CONSTRAINT "Credential_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BarbershopUser" ADD CONSTRAINT "BarbershopUser_barbershopId_fkey" FOREIGN KEY ("barbershopId") REFERENCES "Barbershop"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BarbershopUser" ADD CONSTRAINT "BarbershopUser_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProfilePermission" ADD CONSTRAINT "ProfilePermission_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "Profile"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProfilePermission" ADD CONSTRAINT "ProfilePermission_permissionId_fkey" FOREIGN KEY ("permissionId") REFERENCES "Permission"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Session" ADD CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- RLS app role
-- Cria a role dependente usada pela API em runtime (sem ownership das tabelas).
-- A senha NAO e definida aqui: e setada manualmente apos a migration, fora do
-- controle de versao, e referenciada via a env var DATABASE_URL_APP.
DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'barber_time_app') THEN
    CREATE ROLE barber_time_app LOGIN;
  END IF;
END $$;

GRANT USAGE ON SCHEMA public TO barber_time_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO barber_time_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO barber_time_app;

-- RLS policies
CREATE OR REPLACE FUNCTION app_has_permission(permission text) RETURNS boolean AS $$
  SELECT COALESCE(
    (',' || current_setting('app.permissions', true) || ',') LIKE ('%,' || permission || ',%'),
    false
  );
$$ LANGUAGE sql STABLE;

-- Barbershop
ALTER TABLE "Barbershop" ENABLE ROW LEVEL SECURITY;
CREATE POLICY barbershop_select ON "Barbershop" FOR SELECT
  USING (app_has_permission('barbershops.read') OR app_has_permission('users.create') OR app_has_permission('users.edit'));
CREATE POLICY barbershop_insert ON "Barbershop" FOR INSERT
  WITH CHECK (app_has_permission('barbershops.create'));
CREATE POLICY barbershop_update ON "Barbershop" FOR UPDATE
  USING (app_has_permission('barbershops.edit')) WITH CHECK (app_has_permission('barbershops.edit'));
CREATE POLICY barbershop_delete ON "Barbershop" FOR DELETE
  USING (app_has_permission('barbershops.delete'));

-- BarbershopUser
ALTER TABLE "BarbershopUser" ENABLE ROW LEVEL SECURITY;
CREATE POLICY barbershop_user_select ON "BarbershopUser" FOR SELECT
  USING (app_has_permission('users.read') OR app_has_permission('barbershops.read'));
CREATE POLICY barbershop_user_insert ON "BarbershopUser" FOR INSERT
  WITH CHECK (app_has_permission('users.create'));
CREATE POLICY barbershop_user_update ON "BarbershopUser" FOR UPDATE
  USING (app_has_permission('users.edit')) WITH CHECK (app_has_permission('users.edit'));
CREATE POLICY barbershop_user_delete ON "BarbershopUser" FOR DELETE
  USING (app_has_permission('users.edit'));

-- Permission e tocada pelo proprio JwtAuthGuard (join via Profile -> ProfilePermission ->
-- Permission, pra montar a lista de permissoes da sessao) antes de haver qualquer
-- contexto de app.permissions definido. RLS aqui quebraria TODO request autenticado,
-- entao Permission fica fora do RLS, junto com as demais tabelas do pipeline de identidade.

-- AuditLog
CREATE OR REPLACE FUNCTION app_permission_for_audit(entity text, action text) RETURNS text AS $$
  SELECT CASE entity || ':' || action
    WHEN 'Barbershop:CREATE' THEN 'barbershops.create'
    WHEN 'Barbershop:EDIT' THEN 'barbershops.edit'
    WHEN 'Barbershop:DELETE' THEN 'barbershops.delete'
    WHEN 'Profile:CREATE' THEN 'profiles.create'
    WHEN 'ProfilePermission:ASSIGN_PERMISSION' THEN 'profiles.edit'
    WHEN 'ProfilePermission:REVOKE_PERMISSION' THEN 'profiles.edit'
    WHEN 'User:CREATE' THEN 'users.create'
    WHEN 'User:EDIT' THEN 'users.edit'
    WHEN 'User:DEACTIVATE' THEN 'users.deactivate'
    WHEN 'User:REACTIVATE' THEN 'users.deactivate'
    ELSE NULL
  END;
$$ LANGUAGE sql IMMUTABLE;

ALTER TABLE "AuditLog" ENABLE ROW LEVEL SECURITY;
CREATE POLICY audit_log_select ON "AuditLog" FOR SELECT
  USING (app_has_permission('audit.read'));
CREATE POLICY audit_log_insert ON "AuditLog" FOR INSERT
  WITH CHECK (app_has_permission(app_permission_for_audit(entity, action)));
