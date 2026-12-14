import { useEffect, useState } from 'react';
import { api, socket } from '../api';
import { Receipt, CreditCard, Banknote, Smartphone, Printer, LogOut, CheckCircle } from 'lucide-react';

export default function CashierBilling({ user, logout }) {
    const [orders, setOrders] = useState([]);
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [discount, setDiscount] = useState(0);
    const [paymentMode, setPaymentMode] = useState('UPI');
    const [receipt, setReceipt] = useState(null);

    const fetchOrders = async () => {
        const res = await api.get('/orders');
        setOrders(res.data);
    };

    useEffect(() => {
        fetchOrders();
        socket.on('new_order', fetchOrders);
        socket.on('order_updated', fetchOrders);
        socket.on('order_completed', fetchOrders);

        return () => {
            socket.off('new_order', fetchOrders);
            socket.off('order_updated', fetchOrders);
            socket.off('order_completed', fetchOrders);
        };
    }, []);

    const subtotal = selectedOrder
        ? selectedOrder.items.reduce((sum, item) => sum + item.priceAtOrder * item.quantity, 0)
        : 0;
    const taxGst = +(subtotal * 0.05).toFixed(2);
    const totalAmount = Math.max(0, +(subtotal + taxGst - Number(discount || 0)).toFixed(2));

    const handleSettleBill = async () => {
        if (!selectedOrder) return;
        const res = await api.post('/bills', {
            orderId: selectedOrder.id,
            discount: Number(discount || 0),
            paymentMode,
        });

        setReceipt({
            ...res.data,
            tableNumber: selectedOrder.table?.tableNumber,
            items: selectedOrder.items,
        });
        setSelectedOrder(null);
        setDiscount(0);
        fetchOrders();
    };

    return (
        <div className="min-h-screen bg-gray-100 p-6">
            <div className="max-w-7xl mx-auto">
                {/* Header */}
                <div className="flex justify-between items-center bg-white p-4 rounded-xl shadow-sm mb-6">
                    <div className="flex items-center gap-3">
                        <div className="bg-amber-600 text-white p-2.5 rounded-lg">
                            <Receipt size={24} />
                        </div>
                        <div>
                            <h1 className="text-xl font-bold text-gray-800">Cashier & Billing Desk</h1>
                            <p className="text-xs text-gray-500">Logged in as {user?.name} ({user?.role})</p>
                        </div>
                    </div>
                    <button onClick={logout} className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg text-sm font-semibold">
                        <LogOut size={16} /> Logout
                    </button>
                </div>

                <div className="grid lg:grid-cols-3 gap-6">
                    {/* Left: Active Unpaid Table Orders */}
                    <div className="lg:col-span-2 space-y-4">
                        <h2 className="text-lg font-bold text-gray-700">Active Table Orders ({orders.length})</h2>
                        {orders.length === 0 ? (
                            <div className="bg-white p-12 rounded-xl text-center text-gray-400 border">
                                No active unpaid orders right now.
                            </div>
                        ) : (
                            <div className="grid sm:grid-cols-2 gap-4">
                                {orders.map((order) => {
                                    const orderTotal = order.items.reduce((s, i) => s + i.priceAtOrder * i.quantity, 0);
                                    const isSelected = selectedOrder?.id === order.id;

                                    return (
                                        <div
                                            key={order.id}
                                            onClick={() => {
                                                setSelectedOrder(order);
                                                setReceipt(null);
                                            }}
                                            className={`cursor-pointer bg-white p-5 rounded-xl border-2 transition ${isSelected ? 'border-amber-600 shadow-md' : 'border-transparent hover:border-amber-300 shadow-sm'
                                                }`}
                                        >
                                            <div className="flex justify-between items-center mb-3">
                                                <span className="text-lg font-extrabold text-gray-800">
                                                    Table #{order.table?.tableNumber}
                                                </span>
                                                <span
                                                    className={`text-xs px-2.5 py-1 rounded-full font-bold ${order.status === 'READY'
                                                            ? 'bg-emerald-100 text-emerald-700'
                                                            : 'bg-amber-100 text-amber-700'
                                                        }`}
                                                >
                                                    {order.status}
                                                </span>
                                            </div>

                                            <ul className="text-sm text-gray-600 space-y-1 border-t border-b py-2 my-2">
                                                {order.items.map((item) => (
                                                    <li key={item.id} className="flex justify-between">
                                                        <span>{item.menuItem?.name} x{item.quantity}</span>
                                                        <span>₹{item.priceAtOrder * item.quantity}</span>
                                                    </li>
                                                ))}
                                            </ul>

                                            <div className="flex justify-between items-center pt-1">
                                                <span className="text-xs text-gray-400">Order #{order.id}</span>
                                                <span className="font-bold text-gray-800">Subtotal: ₹{orderTotal}</span>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    {/* Right: Billing Calculator & Receipt */}
                    <div className="bg-white p-6 rounded-xl shadow-md h-fit border">
                        {receipt ? (
                            <div className="space-y-4">
                                <div className="flex items-center gap-2 text-emerald-600 font-bold border-b pb-3">
                                    <CheckCircle size={22} /> Bill Settled & Stock Updated!
                                </div>
                                <div id="printable-receipt" className="text-sm space-y-2 border p-4 rounded-lg bg-gray-50 font-mono">
                                    <div className="text-center border-b pb-2">
                                        <h3 className="font-bold text-base">CAFE AUTOMATION</h3>
                                        <p className="text-xs text-gray-500">Bill #{receipt.id} • Table #{receipt.tableNumber}</p>
                                        <p className="text-xs text-gray-500">{new Date(receipt.paidAt).toLocaleString()}</p>
                                    </div>
                                    <div className="space-y-1 py-2 border-b">
                                        {receipt.items.map((i) => (
                                            <div key={i.id} className="flex justify-between text-xs">
                                                <span>{i.menuItem?.name} x{i.quantity}</span>
                                                <span>₹{i.priceAtOrder * i.quantity}</span>
                                            </div>
                                        ))}
                                    </div>
                                    <div className="text-xs space-y-1">
                                        <div className="flex justify-between"><span>Subtotal:</span><span>₹{receipt.subtotal}</span></div>
                                        <div className="flex justify-between"><span>GST (5%):</span><span>₹{receipt.taxGst}</span></div>
                                        <div className="flex justify-between"><span>Discount:</span><span>-₹{receipt.discount}</span></div>
                                        <div className="flex justify-between font-bold text-sm border-t pt-1">
                                            <span>TOTAL PAID ({receipt.paymentMode}):</span>
                                            <span>₹{receipt.totalAmount}</span>
                                        </div>
                                    </div>
                                </div>
                                <button
                                    onClick={() => window.print()}
                                    className="w-full bg-gray-800 hover:bg-black text-white py-2.5 rounded-lg font-semibold flex items-center justify-center gap-2"
                                >
                                    <Printer size={18} /> Print Receipt
                                </button>
                            </div>
                        ) : selectedOrder ? (
                            <div className="space-y-4">
                                <h2 className="text-lg font-bold border-b pb-3">
                                    Checkout — Table #{selectedOrder.table?.tableNumber}
                                </h2>

                                <div className="space-y-2 text-sm">
                                    {selectedOrder.items.map((item) => (
                                        <div key={item.id} className="flex justify-between">
                                            <span>{item.menuItem?.name} x{item.quantity}</span>
                                            <span className="font-medium">₹{item.priceAtOrder * item.quantity}</span>
                                        </div>
                                    ))}
                                </div>

                                <div className="border-t pt-3 space-y-2 text-sm">
                                    <div className="flex justify-between text-gray-600">
                                        <span>Subtotal</span>
                                        <span>₹{subtotal.toFixed(2)}</span>
                                    </div>
                                    <div className="flex justify-between text-gray-600">
                                        <span>GST (5%)</span>
                                        <span>₹{taxGst.toFixed(2)}</span>
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <span className="text-gray-600">Discount (₹)</span>
                                        <input
                                            type="number"
                                            min="0"
                                            value={discount}
                                            onChange={(e) => setDiscount(e.target.value)}
                                            className="w-24 border rounded px-2 py-1 text-right"
                                        />
                                    </div>
                                    <div className="flex justify-between text-lg font-extrabold text-gray-900 border-t pt-2">
                                        <span>Grand Total</span>
                                        <span>₹{totalAmount.toFixed(2)}</span>
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-gray-500 uppercase mb-2">Payment Mode</label>
                                    <div className="grid grid-cols-3 gap-2">
                                        {[
                                            { mode: 'UPI', icon: Smartphone },
                                            { mode: 'CASH', icon: Banknote },
                                            { mode: 'CARD', icon: CreditCard },
                                        ].map(({ mode, icon: Icon }) => (
                                            <button
                                                key={mode}
                                                onClick={() => setPaymentMode(mode)}
                                                className={`py-2 px-3 rounded-lg border text-xs font-bold flex flex-col items-center gap-1 ${paymentMode === mode ? 'bg-amber-600 text-white border-amber-600' : 'bg-gray-50 text-gray-700'
                                                    }`}
                                            >
                                                <Icon size={16} />
                                                {mode}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <button
                                    onClick={handleSettleBill}
                                    className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 rounded-xl transition"
                                >
                                    Generate Bill & Settle (₹{totalAmount})
                                </button>
                            </div>
                        ) : (
                            <div className="text-center py-16 text-gray-400">
                                <Receipt size={40} className="mx-auto mb-2 opacity-40" />
                                <p className="text-sm">Click an active table order on the left to generate its bill.</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}