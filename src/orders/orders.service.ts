import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderDto } from './dto/update-order.dto';
import { Order, OrderStatus, Role } from '@prisma/client';
import { DEFAULT_PAGE, DEFAULT_LIMIT, MAX_LIMIT } from '../common/utils/constants';

@Injectable()
export class OrdersService {
  constructor(private readonly prisma: PrismaService) {}

  async create(createOrderDto: CreateOrderDto, user: any, idempotencyKey?: string) {
    // Check idempotency
    if (idempotencyKey) {
      const existingKey = await this.prisma.idempotencyKey.findUnique({
        where: {
          userId_key: {
            userId: user.id,
            key: idempotencyKey,
          },
        },
      });

      if (existingKey) {
        // Check if it's within 5 seconds
        const now = new Date();
        const diff = now.getTime() - existingKey.createdAt.getTime();
        if (diff < 5000) {
          throw new BadRequestException('Duplicate request');
        }
      }

      // Create or update idempotency key
      await this.prisma.idempotencyKey.upsert({
        where: {
          userId_key: {
            userId: user.id,
            key: idempotencyKey,
          },
        },
        update: {
          createdAt: new Date(),
        },
        create: {
          userId: user.id,
          key: idempotencyKey,
        },
      });
    }

    // Validate items and calculate totals
    let totalFils = 0;
    const orderItemsData = [];

    for (const item of createOrderDto.items) {
      const product = await this.prisma.product.findUnique({
        where: { id: item.productId },
      });

      if (!product || !product.isActive) {
        throw new BadRequestException(`Product ${item.productId} not found or inactive`);
      }

      if (product.stock < item.qty) {
        throw new BadRequestException(`Insufficient stock for product ${item.productId}`);
      }

      const lineTotalFils = product.priceFils * item.qty;
      totalFils += lineTotalFils;

      orderItemsData.push({
        productId: item.productId,
        qty: item.qty,
        unitPriceFils: product.priceFils,
        lineTotalFils,
      });
    }

    // Create order and update stock in a transaction
    const order = await this.prisma.$transaction(async (prisma) => {
      // Create order
      const order = await prisma.order.create({
        data: {
          userId: user.id,
          status: OrderStatus.PENDING,
          totalFils,
          items: {
            create: orderItemsData,
          },
        },
      });

      // Update product stock
      for (const item of createOrderDto.items) {
        await prisma.product.update({
          where: { id: item.productId },
          data: {
            stock: {
              decrement: item.qty,
            },
          },
        });
      }

      return order;
    });

    return order;
  }

  async findAll(params: { page?: number; limit?: number; status?: OrderStatus; user: any }) {
    const { page = DEFAULT_PAGE, limit = DEFAULT_LIMIT, status, user } = params;
    const take = Math.min(limit, MAX_LIMIT);
    const skip = (page - 1) * take;

    const where: any = {};

    // Admins can see all orders, customers only see their own
    if (user.role !== Role.ADMIN) {
      where.userId = user.id;
    }

    if (status) {
      where.status = status;
    }

    const [orders, total] = await Promise.all([
      this.prisma.order.findMany({
        where,
        skip,
        take,
        orderBy: {
          createdAt: 'desc',
        },
        include: {
          items: {
            include: {
              product: true,
            },
          },
        },
      }),
      this.prisma.order.count({ where }),
    ]);

    return {
      data: orders,
      meta: {
        page,
        limit: take,
        total,
        totalPages: Math.ceil(total / take),
      },
    };
  }

  async findOne(id: string, user: any): Promise<Order | null> {
    const order = await this.prisma.order.findUnique({
      where: { id },
      include: {
        items: {
          include: {
            product: true,
          },
        },
      },
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    // Check if user is authorized to view this order
    if (user.role !== Role.ADMIN && order.userId !== user.id) {
      throw new ForbiddenException('You are not authorized to view this order');
    }

    return order;
  }

  async updateStatus(id: string, updateOrderDto: UpdateOrderDto): Promise<Order> {
    const order = await this.prisma.order.findUnique({
      where: { id },
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    return this.prisma.order.update({
      where: { id },
      data: {
        status: updateOrderDto.status,
      },
    });
  }
}