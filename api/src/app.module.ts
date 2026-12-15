import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { BarbeariaModule } from './barbearia/barbearia.module.js';
import { UserModule } from './user/user.module.js';
import { AuthModule } from './auth/auth.module.js';
import { PerfilModule } from './perfil/perfil.module.js';
import { AuditoriaModule } from './auditoria/auditoria.module.js';

@Module({
  imports: [PrismaModule, BarbeariaModule, UserModule, AuthModule, PerfilModule, AuditoriaModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
