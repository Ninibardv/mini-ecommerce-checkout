import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client';

const products = [
  {
    id: '6f1d3c52-0c1e-4b57-9a35-1f0f4a7f0001',
    name: 'Mechanical Keyboard',
    description:
      'Compact aluminium keyboard with tactile switches and a volume knob.',
    imageUrl: '/products/mechanical-keyboard.jpg',
    priceCents: 14900,
    stock: 12,
  },
  {
    id: '6f1d3c52-0c1e-4b57-9a35-1f0f4a7f0002',
    name: 'Wireless Mouse',
    description: 'Quiet, low-profile mouse that connects over Bluetooth.',
    imageUrl: '/products/wireless-mouse.jpg',
    priceCents: 6900,
    stock: 40,
  },
  {
    id: '6f1d3c52-0c1e-4b57-9a35-1f0f4a7f0003',
    name: 'Laptop Stand',
    description: 'Folded aluminium stand that lifts the screen to eye level.',
    imageUrl: '/products/laptop-stand.jpg',
    priceCents: 7900,
    stock: 25,
  },
  {
    id: '6f1d3c52-0c1e-4b57-9a35-1f0f4a7f0004',
    name: 'Desk Mat',
    description: 'Soft felt mat that covers a full keyboard and mouse area.',
    imageUrl: '/products/desk-mat.jpg',
    priceCents: 4500,
    stock: 60,
  },
  {
    id: '6f1d3c52-0c1e-4b57-9a35-1f0f4a7f0005',
    name: 'Wireless Headphones',
    description:
      'Over-ear headphones with noise cancelling and 30 hours of battery life.',
    imageUrl: '/products/wireless-headphones.jpg',
    priceCents: 24900,
    stock: 5,
  },
  {
    id: '6f1d3c52-0c1e-4b57-9a35-1f0f4a7f0006',
    name: 'USB-C Hub',
    description: 'Two USB-A ports, HDMI and two USB-C ports from one cable.',
    imageUrl: '/products/usb-c-hub.jpg',
    priceCents: 5950,
    stock: 0,
  },
  {
    id: '6f1d3c52-0c1e-4b57-9a35-1f0f4a7f0007',
    name: 'Desk Lamp',
    description: 'Dimmable lamp with a turning arm and warm, even light.',
    imageUrl: '/products/desk-lamp.jpg',
    priceCents: 12900,
    stock: 18,
  },
  {
    id: '6f1d3c52-0c1e-4b57-9a35-1f0f4a7f0008',
    name: 'Wireless Charger',
    description: 'Magnetic charging stand for phones, with a braided cable.',
    imageUrl: '/products/wireless-charger.jpg',
    priceCents: 4999,
    stock: 1,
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
