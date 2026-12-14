import { useEffect, useState } from 'react';
import { api } from '../api';
import { QRCodeSVG } from 'qrcode.react';
import {
    LayoutDashboard, Package, ReceiptText, Truck, Users, BarChart3,
    LogOut, AlertTriangle, Plus, Download, Coffee, QrCode, Printer, RotateCcw
} from 'lucide-react';

export default function AdminPortal({ user, logout }) {
    const [tab, setTab] = useState('dashboard');
    const [summary, setSummary] = useState({ totalRevenue: 0, totalExpenses: 0, netProfit: 0, totalOrders: 0, activeTables: 0, lowStockItems: [], bills: [] });
    const [stock, setStock] = useState([]);
    const [menu, setMenu] = useState([]);
    const [tables, setTables] = useState([]);
    const [vendors, setVendors] = useState([]);
    const [expenses, setExpenses] = useState([]);
    const [staff, setStaff] = useState([]);
    const [attendance, setAttendance] = useState([]);

    // Form states
    const [newTable, setNewTable] = useState({ tableNumber: '', capacity: 4 });
    const [newStock, setNewStock] = useState({ name: '', unit: 'grams', currentQty: '', minThreshold: '', costPerUnit: '' });
    const [newMenu, setNewMenu] = useState({ name: '', category: 'Coffee', price: '' });
    const [newRecipe, setNewRecipe] = useState({ menuItemId: '', stockItemId: '', qtyRequired: '' });
    const [newVendor, setNewVendor] = useState({ name: '', contact: '', category: '' });
    const [newExpense, setNewExpense] = useState({ title: '', category: 'VENDOR_PURCHASE', amount: '', vendorId: '', notes: '' });
    const [newStaff, setNewStaff] = useState({ name: '', email: '', password: '', role: 'CASHIER', phone: '', salary: '' });

    const loadAll = async () => {
        try {
            const [repRes, stockRes, menuRes, tableRes, vendRes, expRes, staffRes, attRes] = await Promise.all([
                api.get('/reports/summary'),
                api.get('/stock'),
                api.get('/menu'),
                api.get('/tables'),
                api.get('/vendors'),
                api.get('/expenses'),
                api.get('/staff'),
                api.get('/attendance'),
            ]);
            setSummary(repRes.data);
            setStock(stockRes.data);
            setMenu(menuRes.data);
            setTables(tableRes.data);
            setVendors(vendRes.data);
            setExpenses(expRes.data);
            setStaff(staffRes.data);
            setAttendance(attRes.data);
        } catch (err) {
            console.error('Error loading admin data:', err);
        }
    };

    useEffect(() => {
        loadAll();
    }, []);

    const handleAddTable = async (e) => {
        e.preventDefault();
        await api.post('/tables', newTable);
        setNewTable({ tableNumber: '', capacity: 4 });
        loadAll();
    };

    const handleResetTable = async (id) => {
        await api.patch(`/tables/${id}/status`, { status: 'AVAILABLE' });
        loadAll();
    };

    const handleAddStock = async (e) => {
        e.preventDefault();
        await api.post('/stock', newStock);
        setNewStock({ name: '', unit: 'grams', currentQty: '', minThreshold: '', costPerUnit: '' });
        loadAll();
    };

    const handleRestock = async (id) => {
        const qty = prompt('Enter quantity to add:');
        if (qty && !isNaN(qty)) {
            await api.patch(`/stock/${id}/restock`, { addQty: Number(qty) });
            loadAll();
        }
    };

    const handleAddMenu = async (e) => {
        e.preventDefault();
        await api.post('/menu', newMenu);
        setNewMenu({ name: '', category: 'Coffee', price: '' });
        loadAll();
    };

    const handleToggleMenu = async (id) => {
        await api.patch(`/menu/${id}/toggle`);
        loadAll();
    };

    const handleAddRecipe = async (e) => {
        e.preventDefault();
        if (!newRecipe.menuItemId || !newRecipe.stockItemId) return;
        await api.post(`/menu/${newRecipe.menuItemId}/recipes`, {
            stockItemId: newRecipe.stockItemId,
            qtyRequired: newRecipe.qtyRequired,
        });
        setNewRecipe({ menuItemId: '', stockItemId: '', qtyRequired: '' });
        loadAll();
    };

    const handleAddVendor = async (e) => {
        e.preventDefault();
        await api.post('/vendors', newVendor);
        setNewVendor({ name: '', contact: '', category: '' });
        loadAll();
    };

    const handleAddExpense = async (e) => {
        e.preventDefault();
        await api.post('/expenses', newExpense);
        setNewExpense({ title: '', category: 'VENDOR_PURCHASE', amount: '', vendorId: '', notes: '' });
        loadAll();
    };

    const handleAddStaff = async (e) => {
        e.preventDefault();
        await api.post('/staff', newStaff);
        setNewStaff({ name: '', email: '', password: '', role: 'CASHIER', phone: '', salary: '' });
        loadAll();
    };

    const handleMarkAttendance = async (userId, status) => {
        await api.post('/attendance', { userId, status });
        loadAll();
    };

    const exportCSV = () => {
        const headers = ['Bill ID,Subtotal,GST,Discount,Total Amount,Payment Mode,Date'];
        const rows = summary.bills.map(
            (b) => `${b.id},${b.subtotal},${b.taxGst},${b.discount},${b.totalAmount},${b.paymentMode},${new Date(b.paidAt).toLocaleDateString()}`
        );
        const blob = new Blob([headers.concat(rows).join('\n')], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'cafe-sales-report.csv';
        a.click();
    };

    const navItems = [
        { id: 'dashboard', label: 'Owner Dashboard', icon: LayoutDashboard },
        { id: 'qrcodes', label: 'Tables & QR Codes', icon: QrCode },
        { id: 'stock', label: 'Stock & Recipes', icon: Package },
        { id: 'expenses', label: 'Expenses', icon: ReceiptText },
        { id: 'vendors', label: 'Vendors', icon: Truck },
        { id: 'staff', label: 'Staff & Attendance', icon: Users },
        { id: 'reports', label: 'Reports', icon: BarChart3 },
    ];

    return (
        <div className="min-h-screen bg-gray-100 flex flex-col md:flex-row">
            {/* Sidebar */}
            <aside className="w-full md:w-64 bg-slate-900 text-white p-5 flex flex-col justify-between">
                <div>
                    <div className="flex items-center gap-2.5 pb-6 border-b border-slate-700">
                        <Coffee className="text-amber-400" size={28} />
                        <div>
                            <h2 className="font-bold text-lg leading-tight">Cafe Admin</h2>
                            <span className="text-xs text-amber-400 font-semibold">{user?.role} PORTAL</span>
                        </div>
                    </div>

                    <nav className="mt-6 space-y-1.5">
                        {navItems.map(({ id, label, icon: Icon }) => (
                            <button
                                key={id}
                                onClick={() => setTab(id)}
                                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition ${tab === id ? 'bg-amber-600 text-white' : 'text-slate-300 hover:bg-slate-800'
                                    }`}
                            >
                                <Icon size={18} />
                                {label}
                            </button>
                        ))}
                    </nav>
                </div>

                <div className="pt-6 border-t border-slate-700 mt-6">
                    <p className="text-xs text-slate-400 mb-3">Signed in as {user?.name}</p>
                    <button
                        onClick={logout}
                        className="w-full flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 py-2 rounded-lg text-sm font-semibold"
                    >
                        <LogOut size={16} /> Logout
                    </button>
                </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 p-6 md:p-8 overflow-y-auto">
                {/* 1. OWNER DASHBOARD */}
                {tab === 'dashboard' && (
                    <div className="space-y-6">
                        <h1 className="text-2xl font-bold text-gray-800">Business Overview</h1>

                        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                            <div className="bg-white p-5 rounded-xl shadow-sm border">
                                <p className="text-xs text-gray-500 uppercase font-semibold">Total Revenue</p>
                                <p className="text-2xl font-extrabold text-emerald-600 mt-1">₹{summary.totalRevenue.toFixed(2)}</p>
                            </div>
                            <div className="bg-white p-5 rounded-xl shadow-sm border">
                                <p className="text-xs text-gray-500 uppercase font-semibold">Total Expenses</p>
                                <p className="text-2xl font-extrabold text-rose-600 mt-1">₹{summary.totalExpenses.toFixed(2)}</p>
                            </div>
                            <div className="bg-white p-5 rounded-xl shadow-sm border">
                                <p className="text-xs text-gray-500 uppercase font-semibold">Net Profit</p>
                                <p className={`text-2xl font-extrabold mt-1 ${summary.netProfit >= 0 ? 'text-blue-600' : 'text-red-600'}`}>
                                    ₹{summary.netProfit.toFixed(2)}
                                </p>
                            </div>
                            <div className="bg-white p-5 rounded-xl shadow-sm border">
                                <p className="text-xs text-gray-500 uppercase font-semibold">Completed Bills / Active Tables</p>
                                <p className="text-2xl font-extrabold text-gray-800 mt-1">{summary.totalOrders} / {summary.activeTables}</p>
                            </div>
                        </div>

                        <div className="bg-white p-6 rounded-xl shadow-sm border">
                            <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2 mb-4">
                                <AlertTriangle className="text-amber-500" size={20} /> Low Stock Alerts
                            </h2>
                            {summary.lowStockItems.length === 0 ? (
                                <p className="text-sm text-emerald-600 font-medium">All raw ingredients are sufficiently stocked!</p>
                            ) : (
                                <div className="space-y-2">
                                    {summary.lowStockItems.map((item) => (
                                        <div key={item.id} className="flex justify-between items-center bg-red-50 border border-red-200 p-3 rounded-lg text-sm">
                                            <span className="font-bold text-red-800">{item.name}</span>
                                            <span className="text-red-600 font-semibold">
                                                Remaining: {item.currentQty} {item.unit} (Min: {item.minThreshold})
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* TABLES & QR CODES */}
                {tab === 'qrcodes' && (
                    <div className="space-y-6">
                        <div className="flex flex-wrap justify-between items-center gap-4">
                            <div>
                                <h1 className="text-2xl font-bold text-gray-800">Tables & Printable QR Codes</h1>
                                <p className="text-sm text-gray-500">Manage dining tables and print QR codes for self-ordering.</p>
                            </div>
                            <button
                                onClick={() => window.print()}
                                className="flex items-center gap-2 bg-slate-800 hover:bg-black text-white px-4 py-2 rounded-lg text-sm font-semibold"
                            >
                                <Printer size={16} /> Print QR Cards
                            </button>
                        </div>

                        <form onSubmit={handleAddTable} className="bg-white p-4 rounded-xl shadow-sm border grid sm:grid-cols-3 gap-3 max-w-xl">
                            <input type="number" placeholder="New Table Number (e.g. 7)" value={newTable.tableNumber} onChange={(e) => setNewTable({ ...newTable, tableNumber: e.target.value })} className="border rounded px-3 py-2 text-sm" required />
                            <input type="number" placeholder="Seating Capacity (e.g. 4)" value={newTable.capacity} onChange={(e) => setNewTable({ ...newTable, capacity: e.target.value })} className="border rounded px-3 py-2 text-sm" required />
                            <button type="submit" className="bg-amber-600 text-white rounded font-semibold text-sm">+ Add Table</button>
                        </form>

                        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                            {tables.map((table) => {
                                const tableUrl = `${window.location.origin}/table-order?table=${table.tableNumber}`;
                                return (
                                    <div key={table.id} className="bg-white p-6 rounded-2xl shadow-sm border flex flex-col items-center text-center">
                                        <div className="w-full flex justify-between items-center mb-2">
                                            <span className={`text-xs px-2 py-0.5 rounded-full font-bold ${table.status === 'AVAILABLE' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'}`}>
                                                {table.status}
                                            </span>
                                            {table.status !== 'AVAILABLE' && (
                                                <button onClick={() => handleResetTable(table.id)} className="text-xs text-gray-500 hover:text-black flex items-center gap-1">
                                                    <RotateCcw size={12} /> Reset
                                                </button>
                                            )}
                                        </div>
                                        <h3 className="text-xl font-extrabold text-gray-800 mb-3">Table #{table.tableNumber}</h3>
                                        <div className="p-3 bg-white border-2 border-amber-200 rounded-xl">
                                            <QRCodeSVG value={tableUrl} size={140} />
                                        </div>
                                        <a href={tableUrl} target="_blank" rel="noreferrer" className="mt-3 text-xs text-blue-600 hover:underline break-all">
                                            {tableUrl}
                                        </a>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}

                {/* 2. STOCK, MENU & RECIPES */}
                {tab === 'stock' && (
                    <div className="space-y-8">
                        <div>
                            <h1 className="text-2xl font-bold text-gray-800 mb-4">Raw Material Stock</h1>
                            <form onSubmit={handleAddStock} className="bg-white p-4 rounded-xl shadow-sm border grid sm:grid-cols-6 gap-3 mb-4">
                                <input placeholder="Item Name" value={newStock.name} onChange={(e) => setNewStock({ ...newStock, name: e.target.value })} className="border rounded px-3 py-2 text-sm" required />
                                <input placeholder="Unit (grams/ml/pcs)" value={newStock.unit} onChange={(e) => setNewStock({ ...newStock, unit: e.target.value })} className="border rounded px-3 py-2 text-sm" required />
                                <input type="number" placeholder="Current Qty" value={newStock.currentQty} onChange={(e) => setNewStock({ ...newStock, currentQty: e.target.value })} className="border rounded px-3 py-2 text-sm" required />
                                <input type="number" placeholder="Min Alert Qty" value={newStock.minThreshold} onChange={(e) => setNewStock({ ...newStock, minThreshold: e.target.value })} className="border rounded px-3 py-2 text-sm" required />
                                <input type="number" step="0.01" placeholder="Cost/Unit (₹)" value={newStock.costPerUnit} onChange={(e) => setNewStock({ ...newStock, costPerUnit: e.target.value })} className="border rounded px-3 py-2 text-sm" required />
                                <button type="submit" className="bg-amber-600 text-white rounded font-semibold text-sm flex items-center justify-center gap-1">
                                    <Plus size={16} /> Add Stock
                                </button>
                            </form>

                            <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
                                <table className="w-full text-sm text-left">
                                    <thead className="bg-gray-50 border-b text-gray-600">
                                        <tr>
                                            <th className="p-3">Ingredient</th>
                                            <th className="p-3">Current Qty</th>
                                            <th className="p-3">Min Threshold</th>
                                            <th className="p-3">Status</th>
                                            <th className="p-3">Action</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {stock.map((s) => (
                                            <tr key={s.id} className="border-b">
                                                <td className="p-3 font-semibold">{s.name}</td>
                                                <td className="p-3">{s.currentQty} {s.unit}</td>
                                                <td className="p-3">{s.minThreshold} {s.unit}</td>
                                                <td className="p-3">
                                                    {s.currentQty <= s.minThreshold ? (
                                                        <span className="bg-red-100 text-red-700 px-2 py-0.5 rounded text-xs font-bold">LOW STOCK</span>
                                                    ) : (
                                                        <span className="bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded text-xs font-bold">OK</span>
                                                    )}
                                                </td>
                                                <td className="p-3">
                                                    <button onClick={() => handleRestock(s.id)} className="text-xs bg-blue-600 text-white px-2.5 py-1 rounded">
                                                        + Restock
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        {/* Cafe Menu & Recipe Auto-Deduction Builder */}
                        <div>
                            <h2 className="text-xl font-bold text-gray-800 mb-3">Menu Items & Auto-Deduction Recipes</h2>
                            <div className="grid lg:grid-cols-2 gap-4 mb-4">
                                <form onSubmit={handleAddMenu} className="bg-white p-4 rounded-xl shadow-sm border grid sm:grid-cols-4 gap-2">
                                    <input placeholder="New Dish Name" value={newMenu.name} onChange={(e) => setNewMenu({ ...newMenu, name: e.target.value })} className="border rounded px-2.5 py-2 text-sm" required />
                                    <input placeholder="Category" value={newMenu.category} onChange={(e) => setNewMenu({ ...newMenu, category: e.target.value })} className="border rounded px-2.5 py-2 text-sm" required />
                                    <input type="number" placeholder="Price (₹)" value={newMenu.price} onChange={(e) => setNewMenu({ ...newMenu, price: e.target.value })} className="border rounded px-2.5 py-2 text-sm" required />
                                    <button type="submit" className="bg-emerald-600 text-white rounded font-semibold text-xs">+ Add Dish</button>
                                </form>

                                <form onSubmit={handleAddRecipe} className="bg-white p-4 rounded-xl shadow-sm border grid sm:grid-cols-4 gap-2">
                                    <select value={newRecipe.menuItemId} onChange={(e) => setNewRecipe({ ...newRecipe, menuItemId: e.target.value })} className="border rounded px-2 py-2 text-xs" required>
                                        <option value="">Select Dish...</option>
                                        {menu.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                                    </select>
                                    <select value={newRecipe.stockItemId} onChange={(e) => setNewRecipe({ ...newRecipe, stockItemId: e.target.value })} className="border rounded px-2 py-2 text-xs" required>
                                        <option value="">Select Ingredient...</option>
                                        {stock.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.unit})</option>)}
                                    </select>
                                    <input type="number" step="0.1" placeholder="Qty Used" value={newRecipe.qtyRequired} onChange={(e) => setNewRecipe({ ...newRecipe, qtyRequired: e.target.value })} className="border rounded px-2.5 py-2 text-sm" required />
                                    <button type="submit" className="bg-blue-600 text-white rounded font-semibold text-xs">+ Link Recipe</button>
                                </form>
                            </div>

                            <div className="grid sm:grid-cols-3 gap-3">
                                {menu.map((m) => (
                                    <div key={m.id} className="bg-white p-4 rounded-xl border">
                                        <div className="flex justify-between items-start">
                                            <div>
                                                <p className="font-bold">{m.name}</p>
                                                <p className="text-xs text-gray-500">{m.category} • ₹{m.price}</p>
                                            </div>
                                            <button
                                                onClick={() => handleToggleMenu(m.id)}
                                                className={`text-xs px-2.5 py-1 rounded font-bold ${m.isAvailable ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-200 text-gray-600'
                                                    }`}
                                            >
                                                {m.isAvailable ? 'In Stock' : 'Sold Out'}
                                            </button>
                                        </div>
                                        {m.recipes?.length > 0 && (
                                            <div className="mt-2 pt-2 border-t text-xs text-gray-500 space-y-0.5">
                                                {m.recipes.map((r) => (
                                                    <p key={r.id}>• Deducts {r.qtyRequired} {r.stockItem?.unit} {r.stockItem?.name}</p>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}

                {/* 3. EXPENSES */}
                {tab === 'expenses' && (
                    <div className="space-y-6">
                        <h1 className="text-2xl font-bold text-gray-800">Cafe Expenses</h1>
                        <form onSubmit={handleAddExpense} className="bg-white p-4 rounded-xl shadow-sm border grid sm:grid-cols-5 gap-3">
                            <input placeholder="Expense Title (e.g. Milk Supply)" value={newExpense.title} onChange={(e) => setNewExpense({ ...newExpense, title: e.target.value })} className="border rounded px-3 py-2 text-sm" required />
                            <select value={newExpense.category} onChange={(e) => setNewExpense({ ...newExpense, category: e.target.value })} className="border rounded px-3 py-2 text-sm">
                                <option value="VENDOR_PURCHASE">Vendor Purchase</option>
                                <option value="RENT">Rent</option>
                                <option value="UTILITIES">Electricity / Water</option>
                                <option value="MAINTENANCE">Maintenance</option>
                                <option value="OTHER">Other</option>
                            </select>
                            <input type="number" placeholder="Amount (₹)" value={newExpense.amount} onChange={(e) => setNewExpense({ ...newExpense, amount: e.target.value })} className="border rounded px-3 py-2 text-sm" required />
                            <select value={newExpense.vendorId} onChange={(e) => setNewExpense({ ...newExpense, vendorId: e.target.value })} className="border rounded px-3 py-2 text-sm">
                                <option value="">-- Optional Vendor --</option>
                                {vendors.map((v) => (
                                    <option key={v.id} value={v.id}>{v.name}</option>
                                ))}
                            </select>
                            <button type="submit" className="bg-rose-600 text-white rounded font-semibold text-sm">+ Log Expense</button>
                        </form>

                        <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
                            <table className="w-full text-sm text-left">
                                <thead className="bg-gray-50 border-b">
                                    <tr>
                                        <th className="p-3">Title</th>
                                        <th className="p-3">Category</th>
                                        <th className="p-3">Vendor</th>
                                        <th className="p-3">Date</th>
                                        <th className="p-3">Amount</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {expenses.map((e) => (
                                        <tr key={e.id} className="border-b">
                                            <td className="p-3 font-semibold">{e.title}</td>
                                            <td className="p-3 text-xs">{e.category}</td>
                                            <td className="p-3">{e.vendor?.name || '-'}</td>
                                            <td className="p-3">{new Date(e.date).toLocaleDateString()}</td>
                                            <td className="p-3 font-bold text-rose-600">₹{e.amount}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {/* 4. VENDORS */}
                {tab === 'vendors' && (
                    <div className="space-y-6">
                        <h1 className="text-2xl font-bold text-gray-800">Supplier & Vendor Directory</h1>
                        <form onSubmit={handleAddVendor} className="bg-white p-4 rounded-xl shadow-sm border grid sm:grid-cols-4 gap-3">
                            <input placeholder="Vendor Name" value={newVendor.name} onChange={(e) => setNewVendor({ ...newVendor, name: e.target.value })} className="border rounded px-3 py-2 text-sm" required />
                            <input placeholder="Phone / Email" value={newVendor.contact} onChange={(e) => setNewVendor({ ...newVendor, contact: e.target.value })} className="border rounded px-3 py-2 text-sm" required />
                            <input placeholder="Supply Category (Dairy/Beans)" value={newVendor.category} onChange={(e) => setNewVendor({ ...newVendor, category: e.target.value })} className="border rounded px-3 py-2 text-sm" required />
                            <button type="submit" className="bg-amber-600 text-white rounded font-semibold text-sm">+ Add Vendor</button>
                        </form>

                        <div className="grid sm:grid-cols-3 gap-4">
                            {vendors.map((v) => (
                                <div key={v.id} className="bg-white p-5 rounded-xl shadow-sm border">
                                    <span className="text-xs font-bold uppercase text-amber-600">{v.category}</span>
                                    <h3 className="text-lg font-bold mt-1">{v.name}</h3>
                                    <p className="text-sm text-gray-600 mt-1">📞 {v.contact}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* 5. STAFF & DAILY ATTENDANCE */}
                {tab === 'staff' && (
                    <div className="space-y-6">
                        <h1 className="text-2xl font-bold text-gray-800">Staff & Daily Attendance</h1>
                        {user?.role === 'OWNER' && (
                            <form onSubmit={handleAddStaff} className="bg-white p-4 rounded-xl shadow-sm border grid sm:grid-cols-6 gap-3">
                                <input placeholder="Full Name" value={newStaff.name} onChange={(e) => setNewStaff({ ...newStaff, name: e.target.value })} className="border rounded px-3 py-2 text-sm" required />
                                <input type="email" placeholder="Login Email" value={newStaff.email} onChange={(e) => setNewStaff({ ...newStaff, email: e.target.value })} className="border rounded px-3 py-2 text-sm" required />
                                <input type="password" placeholder="Password" value={newStaff.password} onChange={(e) => setNewStaff({ ...newStaff, password: e.target.value })} className="border rounded px-3 py-2 text-sm" required />
                                <select value={newStaff.role} onChange={(e) => setNewStaff({ ...newStaff, role: e.target.value })} className="border rounded px-3 py-2 text-sm">
                                    <option value="MANAGER">MANAGER</option>
                                    <option value="CASHIER">CASHIER</option>
                                    <option value="KITCHEN">KITCHEN</option>
                                </select>
                                <input type="number" placeholder="Monthly Salary (₹)" value={newStaff.salary} onChange={(e) => setNewStaff({ ...newStaff, salary: e.target.value })} className="border rounded px-3 py-2 text-sm" />
                                <button type="submit" className="bg-emerald-600 text-white rounded font-semibold text-sm">+ Add Staff</button>
                            </form>
                        )}

                        <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
                            <table className="w-full text-sm text-left">
                                <thead className="bg-gray-50 border-b">
                                    <tr>
                                        <th className="p-3">Name</th>
                                        <th className="p-3">Email</th>
                                        <th className="p-3">Role</th>
                                        <th className="p-3">Salary</th>
                                        <th className="p-3">Today&apos;s Attendance</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {staff.map((st) => {
                                        const todayRecord = attendance.find((a) => a.userId === st.id);
                                        return (
                                            <tr key={st.id} className="border-b">
                                                <td className="p-3 font-semibold">{st.name}</td>
                                                <td className="p-3">{st.email}</td>
                                                <td className="p-3"><span className="bg-slate-100 px-2 py-0.5 rounded font-bold text-xs">{st.role}</span></td>
                                                <td className="p-3">₹{st.salary}</td>
                                                <td className="p-3 flex items-center gap-1.5">
                                                    {['PRESENT', 'HALF_DAY', 'ABSENT'].map((status) => (
                                                        <button
                                                            key={status}
                                                            onClick={() => handleMarkAttendance(st.id, status)}
                                                            className={`px-2 py-1 rounded text-xs font-bold border ${todayRecord?.status === status
                                                                    ? status === 'PRESENT'
                                                                        ? 'bg-emerald-600 text-white border-emerald-600'
                                                                        : status === 'HALF_DAY'
                                                                            ? 'bg-amber-500 text-white border-amber-500'
                                                                            : 'bg-red-600 text-white border-red-600'
                                                                    : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
                                                                }`}
                                                        >
                                                            {status.replace('_', ' ')}
                                                        </button>
                                                    ))}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {/* 6. REPORTS */}
                {tab === 'reports' && (
                    <div className="space-y-6">
                        <div className="flex justify-between items-center">
                            <h1 className="text-2xl font-bold text-gray-800">Sales & Financial Reports</h1>
                            <button onClick={exportCSV} className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg text-sm font-semibold">
                                <Download size={16} /> Export CSV
                            </button>
                        </div>

                        <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
                            <table className="w-full text-sm text-left">
                                <thead className="bg-gray-50 border-b">
                                    <tr>
                                        <th className="p-3">Bill #</th>
                                        <th className="p-3">Date & Time</th>
                                        <th className="p-3">Subtotal</th>
                                        <th className="p-3">GST (5%)</th>
                                        <th className="p-3">Discount</th>
                                        <th className="p-3">Payment Mode</th>
                                        <th className="p-3">Total Paid</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {summary.bills.map((b) => (
                                        <tr key={b.id} className="border-b">
                                            <td className="p-3 font-bold">#{b.id}</td>
                                            <td className="p-3">{new Date(b.paidAt).toLocaleString()}</td>
                                            <td className="p-3">₹{b.subtotal}</td>
                                            <td className="p-3">₹{b.taxGst}</td>
                                            <td className="p-3">-₹{b.discount}</td>
                                            <td className="p-3"><span className="bg-amber-100 text-amber-800 px-2 py-0.5 rounded text-xs font-bold">{b.paymentMode}</span></td>
                                            <td className="p-3 font-extrabold text-emerald-700">₹{b.totalAmount}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
}