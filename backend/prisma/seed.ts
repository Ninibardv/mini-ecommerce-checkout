import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client';

const products = [
  {
    id: '6f1d3c52-0c1e-4b57-9a35-1f0f4a7f0001',
    name: 'Ceramic Mug',
    description: 'Stoneware mug, 350 ml, dishwasher safe.',
    imageUrl: '/products/ceramic-mug.svg',
    priceCents: 1299,
    stock: 40,
  },
  {
    id: '6f1d3c52-0c1e-4b57-9a35-1f0f4a7f0002',
    name: 'Canvas Backpack',
    description: '18 litre backpack with a padded laptop sleeve.',
    imageUrl: '/products/canvas-backpack.svg',
    priceCents: 6450,
    stock: 12,
  },
  {
    id: '6f1d3c52-0c1e-4b57-9a35-1f0f4a7f0003',
    name: 'Desk Lamp',
    description: 'Adjustable LED lamp with three brightness levels.',
    imageUrl: '/products/desk-lamp.svg',
    priceCents: 3999,
    stock: 8,
  },
  {
    id: '6f1d3c52-0c1e-4b57-9a35-1f0f4a7f0004',
    name: 'Dotted Notebook',
    description: 'A5 hardcover notebook, 192 dotted pages.',
    imageUrl: '/products/dotted-notebook.svg',
    priceCents: 1475,
    stock: 100,
  },
  {
    id: '6f1d3c52-0c1e-4b57-9a35-1f0f4a7f0005',
    name: 'Wireless Headphones',
    description: 'Over-ear headphones with 30 hours of battery life.',
    imageUrl: '/products/wireless-headphones.svg',
    priceCents: 12900,
    stock: 5,
  },
  {
    id: '6f1d3c52-0c1e-4b57-9a35-1f0f4a7f0006',
    name: 'Steel Water Bottle',
    description: 'Insulated bottle, 750 ml, keeps drinks cold for 24 hours.',
    imageUrl: '/products/steel-water-bottle.svg',
    priceCents: 2450,
    stock: 25,
  },
  {
    id: '6f1d3c52-0c1e-4b57-9a35-1f0f4a7f0007',
    name: 'Mechanical Keyboard',
    description: 'Compact 75% keyboard with tactile switches.',
    imageUrl: '/products/mechanical-keyboard.svg',
    priceCents: 8999,
    stock: 1,
  },
  {
    id: '6f1d3c52-0c1e-4b57-9a35-1f0f4a7f0008',
    name: 'Wool Blanket',
    description: 'Soft merino throw, 130 x 180 cm.',
    imageUrl: '/products/wool-blanket.svg',
    priceCents: 7800,
    stock: 0,
  },
];

async function seed(): Promise<void> {
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
  });

  try {
    // Existing products are skipped so that a repeated seed does not reset stock.
    const { count } = await prisma.product.createMany({
      data: products,
      skipDuplicates: true,
    });
    console.log(`Seeded ${count} new products`);
  } finally {
    await prisma.$disconnect();
  }
}

seed().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
