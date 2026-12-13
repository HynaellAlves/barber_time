import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';

const ACAO_POR_METODO: Record<string, string> = {
  POST: 'criar',
  GET: 'ler',
  PATCH: 'editar',
  DELETE: 'desativar',
};

@Injectable()
export class UserPermissaoGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const acao = ACAO_POR_METODO[request.method];
    const chave = `usuarios.${acao}`;

    if (!acao || !request.user?.permissoes?.includes(chave)) {
      throw new ForbiddenException('Permissão insuficiente.');
    }

    return true;
  }
}
