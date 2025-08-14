import { PrismaClient, Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  // Create admin user
  const adminPassword = await bcrypt.hash('Admin123!', 10);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@example.com' },
    update: {},
    create: {
      email: 'admin@example.com',
      passwordHash: adminPassword,
      role: Role.ADMIN,
    },
  });

  console.log(`Admin user created/updated: ${admin.email}`);

  // Create sample products
  const products = [
    {
      title: 'Laptop',
      description: 'High-performance laptop for professionals',
      priceFils: 150000, // 1500.00 AED
      stock: 10,
    },
    {
      title: 'Smartphone',
      description: 'Latest smartphone with advanced features',
      priceFils: 80000, // 800.00 AED
      stock: 25,
    },
    {
      title: 'Headphones',
      description: 'Noise-cancelling wireless headphones',
      priceFils: 30000, // 300.00 AED
      stock: 50,
    },
    {
      title: 'Smart Watch',
      description: 'Fitness tracker and smartwatch',
      priceFils: 25000, // 250.00 AED
      stock: 30,
    },
    {
      title: 'Tablet',
      description: '10-inch tablet with stylus support',
      priceFils: 50000, // 500.00 AED
      stock: 15,
    },
    {
      title: 'Camera',
      description: 'Digital camera with 4K video recording',
      priceFils: 75000, // 750.00 AED
      stock: 8,
    },
    {
      title: 'Gaming Console',
      description: 'Next-gen gaming console',
      priceFils: 400000, // 4000.00 AED
      stock: 5,
    },
    {
      title: 'Bluetooth Speaker',
      description: 'Portable waterproof speaker',
      priceFils: 15000, // 150.00 AED
      stock: 40,
    },
    {
      title: 'External Hard Drive',
      description: '1TB portable hard drive',
      priceFils: 8000, // 80.00 AED
      stock: 60,
    },
    {
      title: 'Wireless Mouse',
      description: 'Ergonomic wireless mouse',
      priceFils: 5000, // 50.00 AED
      stock: 100,
    },
  ];

  for (const product of products) {
    const createdProduct = await prisma.product.upsert({
      where: { title: product.title },
      update: {},
      create: product,
    });
    console.log(`Product created/updated: ${createdProduct.title}`);
  }

  console.log('Seeding completed!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });