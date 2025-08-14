import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Order } from '@prisma/client';

@Injectable()
export class OrdersRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: any): Promise<Order> {
    return this.prisma.order.create({ data });
  }

  async findAll(params: { skip?: number; take?: number; where?: any }) {
    const { skip, take, where } = params;
    const [orders, total] = await Promise.all([
      this.prisma.order.findMany({
        where,
        skip,
        take,
        orderBy: {
          createdAt: 'desc',
        },
      }),
      this.prisma.order.count({ where }),
    ]);

    return {
      data: orders,
      total,
    };
  }

  async findOne(id: string): Promise<Order | null> {
    return this.prisma.order.findUnique({
      where: { id },
    });
  }

  async update(id: string, data: any): Promise<Order> {
    return this.prisma.order.update({
      where: { id },
      data,
    });
  }
}