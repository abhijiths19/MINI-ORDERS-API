import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../../src/app.module';
import { PrismaService } from '../../src/prisma/prisma.service';
import { Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';

describe('ProductsController (e2e)', () => {
  let app: INestApplication;
  let prismaService: PrismaService;
  let adminToken: string;
  let customerToken: string;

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
        title: {
          startsWith: 'Test Product',
        },
      },
    });

    await app.close();
  });

  it('should create a product (admin only)', async () => {
    return request(app.getHttpServer())
      .post('/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Test Product',
        priceFils: 1000,
        stock: 10,
      })
      .expect(201);
  });

  it('should reject product creation by customer', async () => {
    return request(app.getHttpServer())
      .post('/products')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        title: 'Test Product 2',
        priceFils: 1000,
        stock: 10,
      })
      .expect(403);
  });

  it('should list products with pagination', async () => {
    // Create a few products
    for (let i = 1; i <= 5; i++) {
      await prismaService.product.create({
        data: {
          title: `Test Product ${i}`,
          priceFils: 1000 * i,
          stock: 10 * i,
        },
      });
    }

    return request(app.getHttpServer())
      .get('/products?page=1&limit=3')
      .expect(200)
      .expect((res) => {
        expect(res.body.data).toHaveLength(3);
        expect(res.body.meta).toHaveProperty('total');
        expect(res.body.meta).toHaveProperty('page', 1);
        expect(res.body.meta).toHaveProperty('limit', 3);
      });
  });

  it('should search products', async () => {
    // Create a product with a specific name
    await prismaService.product.create({
      data: {
        title: 'Special Test Product',
        priceFils: 1500,
        stock: 5,
      },
    });

    return request(app.getHttpServer())
      .get('/products?search=Special')
      .expect(200)
      .expect((res) => {
        expect(res.body.data).toHaveLength(1);
        expect(res.body.data[0].title).toContain('Special');
      });
  });
});