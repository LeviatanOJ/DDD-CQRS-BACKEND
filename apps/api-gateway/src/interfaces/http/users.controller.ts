import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { UsersService } from '../../users/application/users.service';
import { CreateUserDto } from '../../users/application/dtos/create-user.dto';
import { UpdateUserDto } from '../../users/application/dtos/update-user.dto';
import { GetAllDto } from '../../users/application/dtos/get-all.dto';
import { IdParamDto } from '../../users/application/dtos/id-param.dto';
import { mapUserToApi } from '../../users/infrastructure/mappers/user.mapper';

@Controller('users')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Post()
  @HttpCode(HttpStatus.ACCEPTED)
  async create(@Body() dto: CreateUserDto) {
    return this.users.createUser(dto);
  }

  @Patch(':id')
  @HttpCode(HttpStatus.ACCEPTED)
  async update(@Param() { id }: IdParamDto, @Body() dto: UpdateUserDto) {
    return this.users.updateUser(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.ACCEPTED)
  async delete(@Param() { id }: IdParamDto) {
    return this.users.deleteUser(id);
  }

  @Get(':id')
  async getById(@Param() { id }: IdParamDto) {
    const res = await this.users.getById(id);

    if (!res || (res as any).notFound) {
      return { statusCode: 404, message: 'User not found' };
    }
    return mapUserToApi(res);
  }

  @Get()
  async getAll(@Query() q: GetAllDto) {
    const list = await this.users.getAll(q);
    return (list ?? []).map(mapUserToApi);
  }
}
