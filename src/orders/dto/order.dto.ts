import { IsUUID, IsInt, IsDate, IsEnum } from 'class-validator';
import { OrderStatus } from '@prisma/client';

export class OrderDto {
  @IsUUID()
  id: string;

  @IsEnum(OrderStatus)
  status: OrderStatus;

  @IsInt()
  totalFils: number;

  @IsDate()
  createdAt: Date;
}