import { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import TableOrder from './pages/TableOrder';
import KitchenScreen from './pages/KitchenScreen';
import CashierBilling from './pages/CashierBilling';
import AdminPortal from './pages/AdminPortal';

export default function App() {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('user');
    return saved ? JSON.parse(saved) : null;
  });

  const logout = () => {
    localStorage.clear();
    setUser(null);
  };

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login setUser={setUser} />} />
        <Route path="/table-order" element={<TableOrder />} />
        <Route path="/kitchen" element={user ? <KitchenScreen user={user} logout={logout} /> : <Navigate to="/" />} />
        <Route path="/cashier" element={user ? <CashierBilling user={user} logout={logout} /> : <Navigate to="/" />} />
        <Route path="/manager" element={user ? <AdminPortal user={user} logout={logout} /> : <Navigate to="/" />} />
        <Route path="/owner" element={user ? <AdminPortal user={user} logout={logout} /> : <Navigate to="/" />} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </BrowserRouter>
  );
}