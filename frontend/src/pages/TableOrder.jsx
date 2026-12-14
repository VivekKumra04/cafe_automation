import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { ShoppingBag, Plus, Minus, ArrowLeft, CheckCircle } from 'lucide-react';

export default function TableOrder() {
    const [tables, setTables] = useState([]);
    const [menu, setMenu] = useState([]);
    const [selectedTable, setSelectedTable] = useState('');
    const [cart, setCart] = useState([]);
    const [orderNotes, setOrderNotes] = useState('');
    const [submitted, setSubmitted] = useState(false);
    const navigate = useNavigate();

    useEffect(() => {
        api.get('/tables').then((res) => {
            setTables(res.data);
            if (res.data.length > 0) setSelectedTable(res.data[0].id);
        });
        api.get('/menu').then((res) => setMenu(res.data.filter((item) => item.isAvailable)));
    }, []);

    const addToCart = (item) => {
        setCart((prev) => {
            const existing = prev.find((i) => i.menuItemId === item.id);
            if (existing) {
                return prev.map((i) => (i.menuItemId === item.id ? { ...i, quantity: i.quantity + 1 } : i));
            }
            return [...prev, { menuItemId: item.id, name: item.name, priceAtOrder: item.price, quantity: 1, notes: '' }];
        });
    };

    const updateQty = (menuItemId, delta) => {
        setCart((prev) =>
            prev
                .map((i) => (i.menuItemId === menuItemId ? { ...i, quantity: i.quantity + delta } : i))
                .filter((i) => i.quantity > 0)
        );
    };

    const updateItemNote = (menuItemId, notes) => {
        setCart((prev) => prev.map((i) => (i.menuItemId === menuItemId ? { ...i, notes } : i)));
    };

    const total = cart.reduce((sum, item) => sum + item.priceAtOrder * item.quantity, 0);

    const placeOrder = async () => {
        if (!selectedTable || cart.length === 0) return;
        const payload = {
            tableId: selectedTable,
            notes: orderNotes,
            items: cart.map(({ menuItemId, quantity, priceAtOrder, notes }) => ({
                menuItemId,
                quantity,
                priceAtOrder,
                notes,
            })),
        };
        await api.post('/orders', payload);
        setCart([]);
        setOrderNotes('');
        setSubmitted(true);
        setTimeout(() => setSubmitted(false), 3500);
    };

    return (
        <div className="min-h-screen bg-amber-50 p-4 md:p-8">
            <div className="max-w-5xl mx-auto">
                <div className="flex items-center justify-between mb-6">
                    <button onClick={() => navigate('/')} className="flex items-center gap-2 text-sm text-gray-600 hover:text-black">
                        <ArrowLeft size={16} /> Back to Login
                    </button>
                    <h1 className="text-2xl font-bold text-amber-900">☕ Table Menu & Ordering</h1>
                    <div className="flex items-center gap-2">
                        <span className="text-sm font-medium">Table:</span>
                        <select
                            value={selectedTable}
                            onChange={(e) => setSelectedTable(e.target.value)}
                            className="border border-amber-300 bg-white rounded-lg px-3 py-1.5 font-semibold"
                        >
                            {tables.map((t) => (
                                <option key={t.id} value={t.id}>
                                    Table #{t.tableNumber} ({t.status})
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                {submitted && (
                    <div className="bg-emerald-600 text-white p-4 rounded-xl mb-6 flex items-center gap-3 shadow">
                        <CheckCircle size={22} />
                        <span className="font-semibold">Order sent directly to the Kitchen Screen!</span>
                    </div>
                )}

                <div className="grid md:grid-cols-3 gap-6">
                    {/* Menu Items */}
                    <div className="md:col-span-2 grid sm:grid-cols-2 gap-4">
                        {menu.map((item) => (
                            <div key={item.id} className="bg-white p-4 rounded-xl shadow-sm border border-amber-100 flex flex-col justify-between">
                                <div>
                                    <span className="text-xs uppercase tracking-wider text-amber-600 font-semibold">{item.category}</span>
                                    <h3 className="text-lg font-bold text-gray-800">{item.name}</h3>
                                    <p className="text-gray-600 font-medium mt-1">₹{item.price}</p>
                                </div>
                                <button
                                    onClick={() => addToCart(item)}
                                    className="mt-4 w-full bg-amber-600 hover:bg-amber-700 text-white py-2 rounded-lg text-sm font-semibold flex items-center justify-center gap-1"
                                >
                                    <Plus size={16} /> Add to Order
                                </button>
                            </div>
                        ))}
                    </div>

                    {/* Cart / Order Summary */}
                    <div className="bg-white p-5 rounded-xl shadow-md border border-amber-100 h-fit">
                        <h2 className="text-lg font-bold flex items-center gap-2 border-b pb-3 mb-4">
                            <ShoppingBag size={20} className="text-amber-600" /> Current Order
                        </h2>

                        {cart.length === 0 ? (
                            <p className="text-sm text-gray-400 text-center py-8">No items added yet.</p>
                        ) : (
                            <div className="space-y-4">
                                {cart.map((item) => (
                                    <div key={item.menuItemId} className="border-b pb-3">
                                        <div className="flex justify-between items-center">
                                            <span className="font-semibold text-sm">{item.name}</span>
                                            <span className="text-sm font-bold">₹{item.priceAtOrder * item.quantity}</span>
                                        </div>
                                        <div className="flex items-center gap-2 mt-2">
                                            <button onClick={() => updateQty(item.menuItemId, -1)} className="p-1 bg-gray-100 rounded">
                                                <Minus size={14} />
                                            </button>
                                            <span className="text-sm font-bold px-2">{item.quantity}</span>
                                            <button onClick={() => updateQty(item.menuItemId, 1)} className="p-1 bg-gray-100 rounded">
                                                <Plus size={14} />
                                            </button>
                                            <input
                                                type="text"
                                                placeholder="Note (e.g. less sugar)"
                                                value={item.notes}
                                                onChange={(e) => updateItemNote(item.menuItemId, e.target.value)}
                                                className="ml-2 text-xs border rounded px-2 py-1 w-full"
                                            />
                                        </div>
                                    </div>
                                ))}

                                <input
                                    type="text"
                                    placeholder="General kitchen note..."
                                    value={orderNotes}
                                    onChange={(e) => setOrderNotes(e.target.value)}
                                    className="w-full text-sm border rounded-lg p-2"
                                />

                                <div className="flex justify-between font-bold text-lg pt-2">
                                    <span>Subtotal</span>
                                    <span>₹{total}</span>
                                </div>

                                <button
                                    onClick={placeOrder}
                                    className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 rounded-xl transition"
                                >
                                    Send to Kitchen
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}