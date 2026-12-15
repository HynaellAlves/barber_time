-- Permissao e tocada pelo proprio JwtAuthGuard (join via Perfil -> PerfilPermissao ->
-- Permissao, pra montar a lista de permissoes da sessao) antes de haver qualquer
-- contexto de app.permissoes definido. RLS aqui quebrava TODO request autenticado:
-- o join vinha com `permissao: null`, e o guard lancava um erro generico ao tentar
-- ler `permissao.chave`, mascarado como "token invalido". Permissao passa a ficar
-- fora do RLS, junto com as demais tabelas do pipeline de identidade.
DROP POLICY IF EXISTS permissao_select ON "Permissao";
ALTER TABLE "Permissao" DISABLE ROW LEVEL SECURITY;
