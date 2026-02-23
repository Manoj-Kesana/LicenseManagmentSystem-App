import React from 'react'
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Logo } from '../components/Logo'
import { ThemeToggle } from '../components/ThemeToggle'
import styles from './Layout.module.css'

export default function AdminLayout() {
  const { logout, user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const handleLogout = () => {
    logout()
    navigate('/')
  }

  return (
    <div className={styles.wrapper}>
      <aside className={styles.sidebar}>
        <div className={styles.logo}><Logo size="medium" /></div>
        <nav className={styles.nav}>
          <NavLink end to="/admin" className={({ isActive }) => isActive ? styles.active : ''}>Dashboard</NavLink>
          <NavLink to="/admin/customers">Customers</NavLink>
          <NavLink to="/admin/packs">Subscription Packs</NavLink>
          <NavLink to="/admin/subscriptions">Subscriptions</NavLink>
        </nav>
        <div className={styles.user}>
          <ThemeToggle />
          <span>{user?.name || 'Admin'}</span>
          <button type="button" onClick={handleLogout} className={styles.logout}>Logout</button>
        </div>
      </aside>
      <main className={styles.main}>
        <div key={location.pathname} className={styles.pageTransition}>
          <Outlet />
        </div>
      </main>
    </div>
  )
}
