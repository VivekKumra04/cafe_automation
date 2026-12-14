import { useEffect, useState } from 'react';
import { api, socket } from '../api';
import { ChefHat, Clock, CheckCircle2, Flame, LogOut } from 'lucide-react';

export default function KitchenScreen({ user, logout }) {
    const [orders, setOrders] = useState([]);

    const fetchOrders = async () => {
        const res = await api.get('/orders');
        setOrders(res.data);
    };

    useEffect(() => {
        fetchOrders();

        // Real-time listeners from Backend Socket.io
        socket.on('new_order', (newOrder) => {
            setOrders((prev) => [...prev, newOrder]);
        });

        socket.on('order_updated', (updatedOrder) => {
            setOrders((prev) => prev.map((o) => (o.id === updatedOrder.id ? updatedOrder : o)));
        });

        socket.on('order_completed', ({ orderId }) => {
            setOrders((prev) => prev.filter((o) => o.id !== orderId));
        });

        return () => {
            socket.off('new_order');
            socket.off('order_updated');
            socket.off('order_completed');
        };
    }, []);

    const changeStatus = async (orderId, status) => {
        await api.patch(`/orders/${orderId}/status`, { status });
    };

    return (
        <div className="min-h-screen bg-slate-900 text-white p-6">
            <div className="max-w-7xl mx-auto">
                <div className="flex justify-between items-center border-b border-slate-700 pb-4 mb-6">
                    <div className="flex items-center gap-3">
                        <ChefHat size={32} className="text-amber-400" />
                        <div>
                            <h1 className="text-2xl font-bold">Kitchen Display System (KDS)</h1>
                            <p className="text-xs text-slate-400">Live Orders • Logged in as {user?.name}</p>
                        </div>
                    </div>
                    <button onClick={logout} className="flex items-center gap-2 bg-red-600 hover:bg-red-700 px-4 py-2 rounded-lg text-sm font-semibold">
                        <LogOut size={16} /> Logout
                    </button>
                </div>

                {orders.length === 0 ? (
                    <div className="text-center py-20 text-slate-500">
                        <p className="text-xl font-semibold">No active orders in kitchen</p>
                        <p className="text-sm mt-1">New table orders will appear here automatically.</p>
                    </div>
                ) : (
                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
                        {orders.map((order) => (
                            <div
                                key={order.id}
                                className={`rounded-xl p-5 border-2 flex flex-col justify-between ${order.status === 'PENDING'
                                        ? 'bg-slate-800 border-amber-500'
                                        : order.status === 'PREPARING'
                                            ? 'bg-slate-800 border-blue-500'
                                            : 'bg-slate-800 border-emerald-500'
                                    }`}
                            >
                                <div>
                                    <div className="flex justify-between items-center border-b border-slate-700 pb-3 mb-3">
                                        <span className="text-lg font-extrabold text-amber-400">Table #{order.table?.tableNumber}</span>
                                        <span className="text-xs px-2.5 py-1 rounded-full font-bold bg-slate-700">
                                            {order.status}
                                        </span>
                                    </div>

                                    <ul className="space-y-2 mb-4">
                                        {order.items.map((item) => (
                                            <li key={item.id} className="flex flex-col bg-slate-700/50 p-2.5 rounded-lg">
                                                <div className="flex justify-between font-semibold">
                                                    <span>{item.menuItem?.name}</span>
                                                    <span className="text-amber-300">x{item.quantity}</span>
                                                </div>
                                                {item.notes && <span className="text-xs text-rose-300 mt-1">Note: {item.notes}</span>}
                                            </li>
                                        ))}
                                    </ul>

                                    {order.notes && (
                                        <div className="text-xs bg-amber-900/40 text-amber-200 p-2 rounded mb-4">
                                            Order Note: {order.notes}
                                        </div>
                                    )}
                                </div>

                                <div>
                                    <div className="text-xs text-slate-400 flex items-center gap-1 mb-3">
                                        <Clock size={14} /> Order #{order.id} • {new Date(order.createdAt).toLocaleTimeString()}
                                    </div>

                                    <div className="grid grid-cols-2 gap-2">
                                        {order.status === 'PENDING' && (
                                            <button
                                                onClick={() => changeStatus(order.id, 'PREPARING')}
                                                className="col-span-2 bg-blue-600 hover:bg-blue-700 py-2.5 rounded-lg font-bold text-sm flex items-center justify-center gap-1"
                                            >
                                                <Flame size={16} /> Start Preparing
                                            </button>
                                        )}
                                        {order.status === 'PREPARING' && (
                                            <button
                                                onClick={() => changeStatus(order.id, 'READY')}
                                                className="col-span-2 bg-emerald-600 hover:bg-emerald-700 py-2.5 rounded-lg font-bold text-sm flex items-center justify-center gap-1"
                                            >
                                                <CheckCircle2 size={16} /> Mark Ready
                                            </button>
                                        )}
                                        {order.status === 'READY' && (
                                            <button
                                                onClick={() => changeStatus(order.id, 'SERVED')}
                                                className="col-span-2 bg-slate-600 hover:bg-slate-500 py-2.5 rounded-lg font-bold text-sm"
                                            >
                                                Mark Served
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}