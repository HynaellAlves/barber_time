-- RLS BarbershopUser: policy adicional, permissiva, liberando qualquer
-- usuario autenticado ver os proprios vinculos (sem exigir users.read ou
-- barbershops.read). Necessaria pra /auth/me devolver barbershopLinks do
-- proprio usuario logado, independente do perfil dele.
CREATE POLICY barbershop_user_select_own ON "BarbershopUser" FOR SELECT
  USING ("userId" = current_setting('app.user_id', true));
