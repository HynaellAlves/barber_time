CREATE OR REPLACE FUNCTION app_tem_permissao(permissao text) RETURNS boolean AS $$
  SELECT COALESCE(
    (',' || current_setting('app.permissoes', true) || ',') LIKE ('%,' || permissao || ',%'),
    false
  );
$$ LANGUAGE sql STABLE;

-- Barbearia
ALTER TABLE "Barbearia" ENABLE ROW LEVEL SECURITY;
CREATE POLICY barbearia_select ON "Barbearia" FOR SELECT
  USING (app_tem_permissao('barbearias.ler') OR app_tem_permissao('usuarios.criar') OR app_tem_permissao('usuarios.editar'));
CREATE POLICY barbearia_insert ON "Barbearia" FOR INSERT
  WITH CHECK (app_tem_permissao('barbearias.criar'));
CREATE POLICY barbearia_update ON "Barbearia" FOR UPDATE
  USING (app_tem_permissao('barbearias.editar')) WITH CHECK (app_tem_permissao('barbearias.editar'));
CREATE POLICY barbearia_delete ON "Barbearia" FOR DELETE
  USING (app_tem_permissao('barbearias.excluir'));

-- BarbeariaUsuario
ALTER TABLE "BarbeariaUsuario" ENABLE ROW LEVEL SECURITY;
CREATE POLICY barbearia_usuario_select ON "BarbeariaUsuario" FOR SELECT
  USING (app_tem_permissao('usuarios.ler') OR app_tem_permissao('barbearias.ler'));
CREATE POLICY barbearia_usuario_insert ON "BarbeariaUsuario" FOR INSERT
  WITH CHECK (app_tem_permissao('usuarios.criar'));
CREATE POLICY barbearia_usuario_update ON "BarbeariaUsuario" FOR UPDATE
  USING (app_tem_permissao('usuarios.editar')) WITH CHECK (app_tem_permissao('usuarios.editar'));

-- Permissao
ALTER TABLE "Permissao" ENABLE ROW LEVEL SECURITY;
CREATE POLICY permissao_select ON "Permissao" FOR SELECT
  USING (app_tem_permissao('perfis.ler'));

-- AuditoriaLog
CREATE OR REPLACE FUNCTION app_permissao_para_auditoria(entidade text, acao text) RETURNS text AS $$
  SELECT CASE entidade || ':' || acao
    WHEN 'Barbearia:CRIAR' THEN 'barbearias.criar'
    WHEN 'Barbearia:EDITAR' THEN 'barbearias.editar'
    WHEN 'Barbearia:EXCLUIR' THEN 'barbearias.excluir'
    WHEN 'Perfil:CRIAR' THEN 'perfis.criar'
    WHEN 'PerfilPermissao:ATRIBUIR_PERMISSAO' THEN 'perfis.editar'
    WHEN 'PerfilPermissao:REVOGAR_PERMISSAO' THEN 'perfis.editar'
    WHEN 'User:CRIAR' THEN 'usuarios.criar'
    WHEN 'User:EDITAR' THEN 'usuarios.editar'
    WHEN 'User:DESATIVAR' THEN 'usuarios.desativar'
    WHEN 'User:ATIVAR' THEN 'usuarios.desativar'
    ELSE NULL
  END;
$$ LANGUAGE sql IMMUTABLE;

ALTER TABLE "AuditoriaLog" ENABLE ROW LEVEL SECURITY;
CREATE POLICY auditoria_select ON "AuditoriaLog" FOR SELECT
  USING (app_tem_permissao('auditoria.ler'));
CREATE POLICY auditoria_insert ON "AuditoriaLog" FOR INSERT
  WITH CHECK (app_tem_permissao(app_permissao_para_auditoria(entidade, acao)));
