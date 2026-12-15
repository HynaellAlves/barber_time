import { Injectable, Logger } from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

export type AcaoAuditoria =
  | 'CRIAR'
  | 'EDITAR'
  | 'EXCLUIR'
  | 'ATIVAR'
  | 'DESATIVAR'
  | 'ATRIBUIR_PERMISSAO'
  | 'REVOGAR_PERMISSAO';

type RegistroComId = { id: string } & Record<string, unknown>;

@Injectable()
export class AuditoriaService {
  private readonly logger = new Logger(AuditoriaService.name);

  constructor(private readonly prisma: PrismaService) {}

  registrarBarbearia(userId: string, acao: AcaoAuditoria, barbearia: RegistroComId) {
    return this.gravar('Barbearia', acao, userId, barbearia);
  }

  registrarPerfil(userId: string, acao: AcaoAuditoria, perfil: RegistroComId) {
    return this.gravar('Perfil', acao, userId, perfil);
  }

  registrarPerfilPermissao(userId: string, acao: AcaoAuditoria, vinculo: RegistroComId) {
    return this.gravar('PerfilPermissao', acao, userId, vinculo);
  }

  registrarUsuario(userId: string, acao: AcaoAuditoria, usuario: RegistroComId) {
    return this.gravar('User', acao, userId, usuario);
  }

  private async gravar(
    entidade: string,
    acao: AcaoAuditoria,
    userId: string,
    registro: RegistroComId,
  ) {
    try {
      const credencial = await this.prisma.credencial.findUnique({
        where: { userId },
        select: { email: true },
      });

      await this.prisma.auditoriaLog.create({
        data: {
          entidade,
          acao,
          userEmail: credencial?.email ?? 'desconhecido',
          entidadeId: registro.id,
          payload: registro as Prisma.InputJsonValue,
        },
      });
    } catch (err) {
      this.logger.error('Falha ao registrar auditoria', err as Error);
    }
  }

  findAll(filtros: { entidade?: string; userEmail?: string }) {
    return this.prisma.auditoriaLog.findMany({
      where: {
        ...(filtros.entidade ? { entidade: filtros.entidade } : {}),
        ...(filtros.userEmail ? { userEmail: filtros.userEmail } : {}),
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}
