CREATE POLICY barbearia_usuario_delete ON "BarbeariaUsuario" FOR DELETE
  USING (app_tem_permissao('usuarios.editar'));
