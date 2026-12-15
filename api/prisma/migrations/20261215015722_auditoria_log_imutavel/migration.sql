-- Garante imutabilidade dos registros de auditoria: permite INSERT e leitura, bloqueia
-- qualquer UPDATE ou DELETE direto no banco, independente de quem tente (aplicacao, console
-- SQL, outra ferramenta).
CREATE OR REPLACE FUNCTION bloquear_alteracao_auditoria()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'Registros de auditoria sao imutaveis: % nao e permitido em "AuditoriaLog".', TG_OP;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_auditoria_log_imutavel
BEFORE UPDATE OR DELETE ON "AuditoriaLog"
FOR EACH ROW EXECUTE FUNCTION bloquear_alteracao_auditoria();
