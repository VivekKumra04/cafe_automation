const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
    const password = await bcrypt.hash('123456', 10);

    const users = [
        { name: 'Cafe Owner', email: 'owner@cafe.com', passwordHash: password, role: 'OWNER', salary: 0 },
        { name: 'Store Manager', email: 'manager@cafe.com', passwordHash: password, role: 'MANAGER', salary: 35000 },
        { name: 'Front Cashier', email: 'cashier@cafe.com', passwordHash: password, role: 'CASHIER', salary: 20000 },
        { name: 'Head Barista', email: 'kitchen@cafe.com', passwordHash: password, role: 'KITCHEN', salary: 22000 },
    ];

    for (const u of users) {
        await prisma.user.upsert({
            where: { email: u.email },
            update: {},
            create: u,
        });
    }

    for (let i = 1; i <= 6; i++) {
        await prisma.cafeTable.upsert({
            where: { tableNumber: i },
            update: {},
            create: { tableNumber: i, capacity: i % 2 === 0 ? 4 : 2 },
        });
    }

    const beans = await prisma.stockItem.upsert({
        where: { name: 'Arabica Coffee Beans' },
        update: {},
        create: { name: 'Arabica Coffee Beans', unit: 'grams', currentQty: 5000, minThreshold: 1000, costPerUnit: 1.2 },
    });

    const milk = await prisma.stockItem.upsert({
        where: { name: 'Full Cream Milk' },
        update: {},
        create: { name: 'Full Cream Milk', unit: 'ml', currentQty: 10000, minThreshold: 2000, costPerUnit: 0.06 },
    });

    const existingCappuccino = await prisma.menuItem.findFirst({ where: { name: 'Cappuccino' } });
    if (!existingCappuccino) {
        await prisma.menuItem.create({
            data: {
                name: 'Cappuccino',
                category: 'Coffee',
                price: 160,
                recipes: {
                    create: [
                        { stockItemId: beans.id, qtyRequired: 18 },
                        { stockItemId: milk.id, qtyRequired: 150 },
                    ],
                },
            },
        });
    }

    const existingCroissant = await prisma.menuItem.findFirst({ where: { name: 'Butter Croissant' } });
    if (!existingCroissant) {
        await prisma.menuItem.create({
            data: { name: 'Butter Croissant', category: 'Bakery', price: 120 },
        });
    }

    console.log('✅ Database seeded successfully!');
}

main()
    .catch((e) => console.error(e))
    .finally(() => prisma.$disconnect());