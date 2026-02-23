import React from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './context/AuthContext'

import AdminLogin from './pages/AdminLogin'
import CustomerLogin from './pages/CustomerLogin'
import CustomerSignup from './pages/CustomerSignup'
import AdminLayout from './layouts/AdminLayout'
import CustomerLayout from './layouts/CustomerLayout'
import Dashboard from './pages/Dashboard'
import Customers from './pages/Customers'
import Packs from './pages/Packs'
import Subscriptions from './pages/Subscriptions'
import MySubscription from './pages/MySubscription'

function Protected({ children, adminOnly }) {
  const { user, loading, isAdmin } = useAuth()
  if (loading) return <div className="loading">Loading...</div>
  if (!user) return <Navigate to="/" replace />
  if (adminOnly && !isAdmin) return <Navigate to="/customer" replace />
  return children
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<AdminLogin />} />
      <Route path="/customer-login" element={<CustomerLogin />} />
      <Route path="/customer-signup" element={<CustomerSignup />} />
      <Route path="/admin" element={<Protected adminOnly><AdminLayout /></Protected>}>
        <Route index element={<Dashboard />} />
        <Route path="customers" element={<Customers />} />
        <Route path="packs" element={<Packs />} />
        <Route path="subscriptions" element={<Subscriptions />} />
      </Route>
      <Route path="/customer" element={<Protected><CustomerLayout /></Protected>}>
        <Route index element={<MySubscription />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
