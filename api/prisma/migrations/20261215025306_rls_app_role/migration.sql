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
