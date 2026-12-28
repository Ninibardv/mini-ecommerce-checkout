import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client';

const products = [
  {
    id: '6f1d3c52-0c1e-4b57-9a35-1f0f4a7f0001',
    name: 'Ceramic Mug',
    description: 'Stoneware mug with a matte grey glaze, 350 ml.',
    imageUrl: '/products/ceramic-mug.jpg',
    priceCents: 1299,
    stock: 40,
  },
  {
    id: '6f1d3c52-0c1e-4b57-9a35-1f0f4a7f0002',
    name: 'Canvas Backpack',
    description: '18 litre canvas pack with leather straps.',
    imageUrl: '/products/canvas-backpack.jpg',
    priceCents: 6450,
    stock: 12,
  },
  {
    id: '6f1d3c52-0c1e-4b57-9a35-1f0f4a7f0003',
    name: 'Desk Lamp',
    description: 'Brushed metal lamp with an adjustable neck.',
    imageUrl: '/products/desk-lamp.jpg',
    priceCents: 3999,
    stock: 8,
  },
  {
    id: '6f1d3c52-0c1e-4b57-9a35-1f0f4a7f0004',
    name: 'Spiral Notebook',
    description: 'A5 notebook with 160 ruled pages and a soft blue cover.',
    imageUrl: '/products/spiral-notebook.jpg',
    priceCents: 1475,
    stock: 100,
  },
  {
    id: '6f1d3c52-0c1e-4b57-9a35-1f0f4a7f0005',
    name: 'Open-Back Headphones',
    description: 'Wired headphones with a leather headband.',
    imageUrl: '/products/headphones.jpg',
    priceCents: 12900,
    stock: 5,
  },
  {
    id: '6f1d3c52-0c1e-4b57-9a35-1f0f4a7f0006',
    name: 'Ceramic Vase',
    description: 'Hand-glazed bottle vase in pale celadon.',
    imageUrl: '/products/ceramic-vase.jpg',
    priceCents: 2450,
    stock: 25,
  },
  {
    id: '6f1d3c52-0c1e-4b57-9a35-1f0f4a7f0007',
    name: 'Wireless Keyboard',
    description: 'Slim Bluetooth keyboard with a full row of function keys.',
    imageUrl: '/products/wireless-keyboard.jpg',
    priceCents: 8999,
    stock: 1,
  },
  {
    id: '6f1d3c52-0c1e-4b57-9a35-1f0f4a7f0008',
    name: 'Knitted Blanket',
    description: 'Chunky knitted throw, 130 x 180 cm.',
    imageUrl: '/products/knitted-blanket.jpg',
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
