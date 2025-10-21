import {
  IsInt,
  IsOptional,
  IsString,
  Min,
  IsBooleanString,
} from 'class-validator';
import { Type } from 'class-transformer';

export class GetAllDto {
  @IsOptional()
  @IsString()
  text?: string;

  @IsOptional()
  @IsString()
  status?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  pageSize?: number = 10;

  @IsOptional()
  @IsBooleanString()
  includeDeleted?: string; // 'true' | 'false'
}
