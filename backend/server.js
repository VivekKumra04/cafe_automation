require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();
const app = express();
const server = http.createServer(app);
const io = new Server(server, {
    cors: { origin: '*', methods: ['GET', 'POST', 'PATCH', 'DELETE'] }
});

app.use(cors());
app.use(express.json());

// ==================== AUTH MIDDLEWARE ====================
const authenticate = (roles = []) => (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader) return res.status(401).json({ error: 'No token provided' });

    const token = authHeader.split(' ')[1];
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        if (roles.length && !roles.includes(decoded.role)) {
            return res.status(403).json({ error: 'Access denied for your role' });
        }
        req.user = decoded;
        next();
    } catch (err) {
        res.status(401).json({ error: 'Invalid token' });
    }
};

// ==================== 1. LOGIN & ROLES ====================
app.post('/api/login', async (req, res) => {
    const { email, password } = req.body;
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !user.isActive) return res.status(401).json({ error: 'Invalid credentials' });

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) return res.status(401).json({ error: 'Invalid credentials' });

    const token = jwt.sign({ id: user.id, role: user.role, name: user.name }, process.env.JWT_SECRET, { expiresIn: '12h' });
    res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
});

// ==================== 2. TABLES, MENU & RECIPES ====================
app.get('/api/tables', async (req, res) => {
    const tables = await prisma.cafeTable.findMany({ orderBy: { tableNumber: 'asc' } });
    res.json(tables);
});

app.get('/api/menu', async (req, res) => {
    const menu = await prisma.menuItem.findMany({ include: { recipes: { include: { stockItem: true } } } });
    res.json(menu);
});

app.post('/api/menu', authenticate(['OWNER', 'MANAGER']), async (req, res) => {
    const { name, category, price } = req.body;
    const item = await prisma.menuItem.create({ data: { name, category, price: parseFloat(price) } });
    res.json(item);
});

app.post('/api/menu/:id/recipes', authenticate(['OWNER', 'MANAGER']), async (req, res) => {
    const { stockItemId, qtyRequired } = req.body;
    const recipe = await prisma.recipe.create({
        data: {
            menuItemId: parseInt(req.params.id),
            stockItemId: parseInt(stockItemId),
            qtyRequired: parseFloat(qtyRequired),
        },
        include: { stockItem: true },
    });
    res.json(recipe);
});

// ==================== 3. ORDERS -> KITCHEN SCREEN (REAL-TIME) ====================
app.get('/api/orders', async (req, res) => {
    const orders = await prisma.order.findMany({
        where: { status: { not: 'COMPLETED' } },
        include: { table: true, items: { include: { menuItem: true } } },
        orderBy: { createdAt: 'asc' }
    });
    res.json(orders);
});

app.post('/api/orders', async (req, res) => {
    const { tableId, items, notes } = req.body; // items: [{ menuItemId, quantity, priceAtOrder, notes }]
    const order = await prisma.order.create({
        data: {
            tableId: parseInt(tableId),
            notes,
            items: { create: items }
        },
        include: { table: true, items: { include: { menuItem: true } } }
    });

    await prisma.cafeTable.update({
        where: { id: parseInt(tableId) },
        data: { status: 'OCCUPIED' }
    });

    io.emit('new_order', order); // Instantly pushes to Kitchen Screen!
    res.json(order);
});

app.patch('/api/orders/:id/status', authenticate(['OWNER', 'MANAGER', 'CASHIER', 'KITCHEN']), async (req, res) => {
    const { status } = req.body; // PREPARING | READY | SERVED
    const order = await prisma.order.update({
        where: { id: parseInt(req.params.id) },
        data: { status },
        include: { table: true, items: { include: { menuItem: true } } }
    });
    io.emit('order_updated', order);
    res.json(order);
});

// ==================== 4. BILLING & AUTO-STOCK DEDUCTION ====================
app.post('/api/bills', authenticate(['OWNER', 'MANAGER', 'CASHIER']), async (req, res) => {
    const { orderId, discount = 0, paymentMode } = req.body;
    const order = await prisma.order.findUnique({
        where: { id: parseInt(orderId) },
        include: { items: { include: { menuItem: { include: { recipes: true } } } } }
    });

    if (!order) return res.status(404).json({ error: 'Order not found' });

    const subtotal = order.items.reduce((sum, item) => sum + item.priceAtOrder * item.quantity, 0);
    const taxGst = +(subtotal * 0.05).toFixed(2); // 5% GST
    const totalAmount = +(subtotal + taxGst - parseFloat(discount)).toFixed(2);

    // Transaction: Create Bill, Complete Order, Free Table & Deduct Stock
    const bill = await prisma.$transaction(async (tx) => {
        const createdBill = await tx.bill.create({
            data: { orderId: order.id, subtotal, taxGst, discount: parseFloat(discount), totalAmount, paymentMode }
        });

        await tx.order.update({ where: { id: order.id }, data: { status: 'COMPLETED' } });
        await tx.cafeTable.update({ where: { id: order.tableId }, data: { status: 'AVAILABLE' } });

        // Auto-deduct ingredients based on recipes
        for (const item of order.items) {
            for (const recipe of item.menuItem.recipes) {
                await tx.stockItem.update({
                    where: { id: recipe.stockItemId },
                    data: { currentQty: { decrement: recipe.qtyRequired * item.quantity } }
                });
            }
        }
        return createdBill;
    });

    io.emit('order_completed', { orderId: order.id, tableId: order.tableId });
    res.json(bill);
});

// ==================== 5. STOCK, VENDORS & EXPENSES ====================
app.get('/api/stock', authenticate(['OWNER', 'MANAGER']), async (req, res) => {
    res.json(await prisma.stockItem.findMany());
});

app.post('/api/stock', authenticate(['OWNER', 'MANAGER']), async (req, res) => {
    const { name, unit, currentQty, minThreshold, costPerUnit } = req.body;
    const item = await prisma.stockItem.create({
        data: { name, unit, currentQty: parseFloat(currentQty), minThreshold: parseFloat(minThreshold), costPerUnit: parseFloat(costPerUnit) }
    });
    res.json(item);
});

app.patch('/api/stock/:id/restock', authenticate(['OWNER', 'MANAGER']), async (req, res) => {
    const { addQty } = req.body;
    const updated = await prisma.stockItem.update({
        where: { id: parseInt(req.params.id) },
        data: { currentQty: { increment: parseFloat(addQty) } }
    });
    res.json(updated);
});

app.get('/api/vendors', authenticate(['OWNER', 'MANAGER']), async (req, res) => {
    res.json(await prisma.vendor.findMany());
});

app.post('/api/vendors', authenticate(['OWNER', 'MANAGER']), async (req, res) => {
    res.json(await prisma.vendor.create({ data: req.body }));
});

app.get('/api/expenses', authenticate(['OWNER', 'MANAGER']), async (req, res) => {
    res.json(await prisma.expense.findMany({ include: { vendor: true }, orderBy: { date: 'desc' } }));
});

app.post('/api/expenses', authenticate(['OWNER', 'MANAGER']), async (req, res) => {
    const { title, category, amount, vendorId, notes } = req.body;
    const expense = await prisma.expense.create({
        data: { title, category, amount: parseFloat(amount), vendorId: vendorId ? parseInt(vendorId) : null, notes }
    });
    res.json(expense);
});

// ==================== 6. STAFF MANAGEMENT ====================
app.get('/api/staff', authenticate(['OWNER', 'MANAGER']), async (req, res) => {
    const staff = await prisma.user.findMany({
        select: { id: true, name: true, email: true, role: true, phone: true, salary: true, isActive: true }
    });
    res.json(staff);
});

app.post('/api/staff', authenticate(['OWNER']), async (req, res) => {
    const { name, email, password, role, phone, salary } = req.body;
    const passwordHash = await bcrypt.hash(password, 10);
    const newUser = await prisma.user.create({
        data: { name, email, passwordHash, role, phone, salary: parseFloat(salary || 0) }
    });
    res.json({ id: newUser.id, name: newUser.name, email: newUser.email, role: newUser.role });
});

// ==================== 7. OWNER DASHBOARD & REPORTS ====================
app.get('/api/reports/summary', authenticate(['OWNER', 'MANAGER']), async (req, res) => {
    const bills = await prisma.bill.findMany({ include: { order: { include: { items: { include: { menuItem: true } } } } } });
    const expenses = await prisma.expense.findMany();
    const stock = await prisma.stockItem.findMany();
    const activeTables = await prisma.cafeTable.count({ where: { status: 'OCCUPIED' } });

    const totalRevenue = bills.reduce((sum, b) => sum + b.totalAmount, 0);
    const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
    const netProfit = totalRevenue - totalExpenses;
    const lowStockItems = stock.filter((s) => s.currentQty <= s.minThreshold);

    res.json({
        totalRevenue,
        totalExpenses,
        netProfit,
        totalOrders: bills.length,
        activeTables,
        lowStockItems,
        bills
    });
});
// ==================== 8. TABLE & MENU TOGGLES + ATTENDANCE ====================
app.post('/api/tables', authenticate(['OWNER', 'MANAGER']), async (req, res) => {
    const { tableNumber, capacity } = req.body;
    const table = await prisma.cafeTable.create({
        data: { tableNumber: parseInt(tableNumber), capacity: parseInt(capacity || 4) }
    });
    res.json(table);
});

app.patch('/api/tables/:id/status', authenticate(['OWNER', 'MANAGER', 'CASHIER']), async (req, res) => {
    const { status } = req.body;
    const table = await prisma.cafeTable.update({
        where: { id: parseInt(req.params.id) },
        data: { status }
    });
    res.json(table);
});

app.patch('/api/menu/:id/toggle', authenticate(['OWNER', 'MANAGER']), async (req, res) => {
    const current = await prisma.menuItem.findUnique({ where: { id: parseInt(req.params.id) } });
    const updated = await prisma.menuItem.update({
        where: { id: parseInt(req.params.id) },
        data: { isAvailable: !current.isAvailable }
    });
    res.json(updated);
});

app.get('/api/attendance', authenticate(['OWNER', 'MANAGER']), async (req, res) => {
    const today = new Date().toISOString().split('T')[0];
    const records = await prisma.attendance.findMany({
        where: { date: today },
        include: { user: { select: { id: true, name: true, role: true } } }
    });
    res.json(records);
});

app.post('/api/attendance', authenticate(['OWNER', 'MANAGER']), async (req, res) => {
    const { userId, status } = req.body;
    const today = new Date().toISOString().split('T')[0];
    const existing = await prisma.attendance.findFirst({ where: { userId: parseInt(userId), date: today } });

    if (existing) {
        const updated = await prisma.attendance.update({ where: { id: existing.id }, data: { status } });
        return res.json(updated);
    }

    const created = await prisma.attendance.create({
        data: { userId: parseInt(userId), date: today, status }
    });
    res.json(created);
});

// ==================== START SERVER ====================
const PORT = 5000;
server.listen(PORT, () => console.log(`🚀 Cafe Automation Backend running on http://localhost:${PORT}`));
