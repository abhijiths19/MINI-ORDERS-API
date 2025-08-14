import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../../src/app.module';
import { PrismaService } from '../../src/prisma/prisma.service';
import { Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';

describe('OrdersController (e2e)', () => {
  let app: INestApplication;
  let prismaService: PrismaService;
  let adminToken: string;
  let customerToken: string;
  let productId: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    prismaService = moduleFixture.get(PrismaService);

    // Create admin user
    const adminPassword = await bcrypt.hash('admin123', 10);
    const admin = await prismaService.user.create({
      data: {
        email: 'admin@test.com',
        passwordHash: adminPassword,
        role: Role.ADMIN,
      },
    });

    // Create customer user
    const customerPassword = await bcrypt.hash('customer123', 10);
    const customer = await prismaService.user.create({
      data: {
        email: 'customer@test.com',
        passwordHash: customerPassword,
        role: Role.CUSTOMER,
      },
    });

    // Create a product
    const product = await prismaService.product.create({
      data: {
        title: 'Test Product',
        priceFils: 1000,
        stock: 10,
      },
    });
    productId = product.id;

    // Login as admin
    const adminLoginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: 'admin@test.com',
        password: 'admin123',
      })
      .expect(200);

    adminToken = adminLoginResponse.body.accessToken;

    // Login as customer
    const customerLoginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: 'customer@test.com',
        password: 'customer123',
      })
      .expect(200);

    customerToken = customerLoginResponse.body.accessToken;
  });

  afterAll(async () => {
    // Clean up test data
    await prismaService.user.deleteMany({
      where: {
        email: {
          in: ['admin@test.com', 'customer@test.com'],
        },
      },
    });

    await prismaService.product.deleteMany({
      where: {
        title: 'Test Product',
      },
    });

    await prismaService.order.deleteMany({});

    await app.close();
  });

  it('should create an order', async () => {
    return request(app.getHttpServer())
      .post('/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        items: [
          {
            productId,
            qty: 2,
          },
        ],
      })
      .expect(201)
      .expect((res) => {
        expect(res.body).toHaveProperty('id');
        expect(res.body).toHaveProperty('totalFils', 2000);
        expect(res.body).toHaveProperty('status', 'PENDING');
      });
  });

  it('should reject order with insufficient stock', async () => {
    return request(app.getHttpServer())
      .post('/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        items: [
          {
            productId,
            qty: 100, // More than available stock
          },
        ],
      })
      .expect(400);
  });

  it('should get own orders (customer)', async () => {
    // Create an order first
    await request(app.getHttpServer())
      .post('/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        items: [
          {
            productId,
            qty: 1,
          },
        ],
      })
      .expect(201);

    return request(app.getHttpServer())
      .get('/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .expect(200)
      .expect((res) => {
        expect(res.body.data).toHaveLength(2); // Should have 2 orders now
      });
  });

  it('should update order status (admin only)', async () => {
    // Create an order first
    const orderResponse = await request(app.getHttpServer())
      .post('/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        items: [
          {
            productId,
            qty: 1,
          },
        ],
      })
      .expect(201);

    const orderId = orderResponse.body.id;

    // Update order status as admin
    return request(app.getHttpServer())
      .patch(`/orders/${orderId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        status: 'PAID',
      })
      .expect(200)
      .expect((res) => {
        expect(res.body.status).toBe('PAID');
      });
  });
});