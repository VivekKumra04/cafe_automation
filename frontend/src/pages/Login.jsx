import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { Coffee, Lock, Mail } from 'lucide-react';

export default function Login({ setUser }) {
    const [email, setEmail] = useState('owner@cafe.com');
    const [password, setPassword] = useState('123456');
    const [error, setError] = useState('');
    const navigate = useNavigate();

    const handleLogin = async (e) => {
        e.preventDefault();
        setError('');
        try {
            const res = await api.post('/login', { email, password });
            localStorage.setItem('token', res.data.token);
            localStorage.setItem('user', JSON.stringify(res.data.user));
            setUser(res.data.user);

            // Redirect based on role
            const role = res.data.user.role;
            if (role === 'OWNER') navigate('/owner');
            else if (role === 'MANAGER') navigate('/manager');
            else if (role === 'CASHIER') navigate('/cashier');
            else if (role === 'KITCHEN') navigate('/kitchen');
        } catch (err) {
            setError(err.response?.data?.error || 'Login failed. Check if backend is running.');
        }
    };

    const fillDemo = (roleEmail) => {
        setEmail(roleEmail);
        setPassword('123456');
    };

    return (
        <div className="min-h-screen bg-amber-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-8 border border-amber-100">
                <div className="flex flex-col items-center mb-6">
                    <div className="bg-amber-600 text-white p-3 rounded-full mb-3">
                        <Coffee size={32} />
                    </div>
                    <h1 className="text-2xl font-bold text-gray-800">Cafe Automation System</h1>
                    <p className="text-sm text-gray-500">Sign in to your role portal</p>
                </div>

                {error && (
                    <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm mb-4 border border-red-200">
                        {error}
                    </div>
                )}

                <form onSubmit={handleLogin} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                        <div className="relative">
                            <Mail className="absolute left-3 top-2.5 text-gray-400" size={18} />
                            <input
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="w-full pl-10 pr-3 py-2 border rounded-lg focus:ring-2 focus:ring-amber-500 outline-none"
                                required
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                        <div className="relative">
                            <Lock className="absolute left-3 top-2.5 text-gray-400" size={18} />
                            <input
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full pl-10 pr-3 py-2 border rounded-lg focus:ring-2 focus:ring-amber-500 outline-none"
                                required
                            />
                        </div>
                    </div>

                    <button
                        type="submit"
                        className="w-full bg-amber-600 hover:bg-amber-700 text-white font-semibold py-2.5 rounded-lg transition"
                    >
                        Sign In
                    </button>
                </form>

                {/* Quick-Fill Demo Buttons for Testing All 4 Roles */}
                <div className="mt-6 pt-5 border-t">
                    <p className="text-xs text-gray-500 text-center mb-2">Quick Fill Test Logins (Password: 123456)</p>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                        <button onClick={() => fillDemo('owner@cafe.com')} className="p-2 bg-gray-100 hover:bg-amber-100 rounded font-medium">
                            👑 Owner
                        </button>
                        <button onClick={() => fillDemo('manager@cafe.com')} className="p-2 bg-gray-100 hover:bg-amber-100 rounded font-medium">
                            📋 Manager
                        </button>
                        <button onClick={() => fillDemo('cashier@cafe.com')} className="p-2 bg-gray-100 hover:bg-amber-100 rounded font-medium">
                            💳 Cashier
                        </button>
                        <button onClick={() => fillDemo('kitchen@cafe.com')} className="p-2 bg-gray-100 hover:bg-amber-100 rounded font-medium">
                            👨‍🍳 Kitchen
                        </button>
                    </div>
                    <button
                        onClick={() => navigate('/table-order')}
                        className="w-full mt-3 p-2 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-lg text-xs font-semibold border border-emerald-200"
                    >
                        📱 Open Customer Table Ordering Screen (No Login)
                    </button>
                </div>
            </div>
        </div>
    );
}