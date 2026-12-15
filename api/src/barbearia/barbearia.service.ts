import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { comPermissoes } from '../prisma/com-permissoes.js';

@Injectable()
export class BarbeariaService {
  constructor(private readonly prisma: PrismaService) {}

  create(data: { nome: string }, permissoes: string[]) {
    return comPermissoes(this.prisma, permissoes, (tx) => tx.barbearia.create({ data }));
  }

  findAll(permissoes: string[]) {
    return comPermissoes(this.prisma, permissoes, (tx) => tx.barbearia.findMany());
  }

  update(id: string, data: { nome: string }, permissoes: string[]) {
    return comPermissoes(this.prisma, permissoes, (tx) => tx.barbearia.update({ where: { id }, data }));
  }

  remove(id: string, permissoes: string[]) {
    return comPermissoes(this.prisma, permissoes, (tx) => tx.barbearia.delete({ where: { id } }));
  }
}
