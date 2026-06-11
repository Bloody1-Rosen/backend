import bcrypt from 'bcryptjs';
import prisma from './prisma.js';

const LOCATIONS = [
  { name: 'Steakz Downtown',      address: '10 Commerce Square, Downtown' },
  { name: 'Steakz Riverside',     address: '33 River Walk, Riverside' },
  { name: 'Steakz Parklands',     address: '57 Park Avenue, Parklands' },
  { name: 'Steakz Harbour View',  address: '8 Harbour Road, Harbour View' },
  { name: 'Steakz Crossroads',    address: '120 Junction Blvd, Crossroads' },
  { name: 'Steakz Airport Strip', address: '4 Terminal Drive, Airport Strip' },
  { name: 'Steakz Hilltop',       address: '91 Summit Road, Hilltop' },
];

const MENU_ITEMS = [
  { name: 'Classic Ribeye Steak', description: 'Juicy 12oz ribeye with garlic butter.', price: 24.99, category: 'Steaks' },
  { name: 'Truffle Fries',        description: 'Crispy fries tossed in truffle oil.', price: 9.50, category: 'Sides' },
  { name: 'Caesar Salad',         description: 'Romaine lettuce with parmesan and house dressing.', price: 10.50, category: 'Salads' },
];

const TABLES = [
  { tableNumber: 1, capacity: 2 },
  { tableNumber: 2, capacity: 4 },
  { tableNumber: 3, capacity: 4 },
  { tableNumber: 4, capacity: 6 },
];

export async function seed() {
  const email    = process.env['ADMIN_EMAIL']    ?? 'admin@steakz.com';
  const password = process.env['ADMIN_PASSWORD'] ?? 'admin123';

  const existing = await prisma.account.findUnique({ where: { email } });

  if (!existing) {
    const hashed = await bcrypt.hash(password, 10);
    await prisma.account.create({
      data: { name: 'System Admin', email, password: hashed, role: 'ADMIN' },
    });
    console.log(`[Seeder] Admin created: ${email}`);
  } else {
    console.log('[Seeder] Admin already exists — skipping.');
  }

  for (const loc of LOCATIONS) {
    const exists = await prisma.location.findUnique({ where: { name: loc.name } });
    if (!exists) {
      await prisma.location.create({ data: loc });
      console.log(`[Seeder] Location created: ${loc.name}`);
    }
  }

  const allLocations = await prisma.location.findMany({ where: { isActive: true } });
  for (const location of allLocations) {
    const menuCount = await prisma.menuItem.count({ where: { locationId: location.id } });
    if (menuCount === 0) {
      for (const item of MENU_ITEMS) {
        await prisma.menuItem.create({ data: { ...item, locationId: location.id } });
      }
      console.log(`[Seeder] Sample menu items created for: ${location.name}`);
    }

    const tableCount = await prisma.table.count({ where: { locationId: location.id } });
    if (tableCount === 0) {
      for (const table of TABLES) {
        await prisma.table.create({ data: { ...table, locationId: location.id } });
      }
      console.log(`[Seeder] Table layout seeded for: ${location.name}`);
    }
  }
}
