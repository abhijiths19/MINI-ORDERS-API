import { IsString, IsOptional, IsInt, Min, IsUUID, IsDate } from 'class-validator';

export class ProductDto {
  @IsUUID()
  id: string;

  @IsString()
  title: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsInt()
  @Min(0)
  priceFils: number;

  @IsInt()
  @Min(0)
  stock: number;

  @IsDate()
  createdAt: Date;
}