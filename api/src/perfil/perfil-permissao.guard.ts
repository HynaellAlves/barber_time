import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';

@Injectable()
export class PerfilPermissaoGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const url: string = request.route?.path ?? request.url;

    let acao: string | undefined;
    if (request.method === 'GET') {
      acao = 'ler';
    } else if (/\/permissoes/.test(url)) {
      acao = 'editar';
    } else if (request.method === 'POST') {
      acao = 'criar';
    }

    const chave = `perfis.${acao}`;

    if (!acao || !request.user?.permissoes?.includes(chave)) {
      throw new ForbiddenException('Permissão insuficiente.');
    }

    return true;
  }
}
