import { Body, Controller, Get, Param, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { UserService } from './user.service.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { AuditService } from '../audit/audit.service.js';
import { UserPermissionGuard } from './user-permission.guard.js';

interface CreateUserBody {
  name: string;
  role: string;
  email: string;
  password: string;
  barbershopId?: string;
}

interface UpdateUserBody {
  name?: string;
  email?: string;
  role?: string;
  barbershopId?: string;
}

type RequestWithUser = { user: { userId: string; permissions: string[] } };

@Controller('users')
@UseGuards(JwtAuthGuard, UserPermissionGuard)
export class UserController {
  constructor(
    private readonly userService: UserService,
    private readonly auditService: AuditService,
  ) {}

  @Post()
  async create(@Body() body: CreateUserBody, @Req() req: RequestWithUser) {
    const result = await this.userService.create(body, req.user.permissions);
    await this.auditService.recordUser(
      req.user.userId,
      'CREATE',
      result,
      req.user.permissions,
    );
    return result;
  }

  @Get()
  findAll() {
    return this.userService.findAll();
  }

  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Body() body: UpdateUserBody,
    @Req() req: RequestWithUser,
  ) {
    const result = await this.userService.update(id, body, req.user.permissions);
    await this.auditService.recordUser(
      req.user.userId,
      'EDIT',
      result,
      req.user.permissions,
    );
    return result;
  }

  @Post(':id/deactivate')
  async deactivate(@Param('id') id: string, @Req() req: RequestWithUser) {
    const result = await this.userService.deactivate(id);
    await this.auditService.recordUser(
      req.user.userId,
      'DEACTIVATE',
      result,
      req.user.permissions,
    );
    return result;
  }

  @Post(':id/reactivate')
  async reactivate(@Param('id') id: string, @Req() req: RequestWithUser) {
    const result = await this.userService.reactivate(id);
    await this.auditService.recordUser(
      req.user.userId,
      'REACTIVATE',
      result,
      req.user.permissions,
    );
    return result;
  }
}
