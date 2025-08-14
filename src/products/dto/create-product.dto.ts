import { IsString, IsOptional, IsInt, Min } from 'class-validator';

export class CreateProductDto {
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
}