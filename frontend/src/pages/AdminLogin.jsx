import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { auth } from '../api'
import { Logo } from '../components/Logo'
import { ThemeToggle } from '../components/ThemeToggle'
import styles from './Auth.module.css'

export default function AdminLogin() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const data = await auth.adminLogin(email, password)
      login({ ...data, role: 'admin' })
      navigate('/admin')
    } catch (err) {
      setError(err.message || 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className={styles.page}>
      <div className={styles.themeWrap}>
        <ThemeToggle variant="withLabel" />
      </div>
      <div className={styles.card}>
        <div className={styles.logoWrap}><Logo size="large" /></div>
        <h1>Admin Login</h1>
        <p className={styles.sub}>License Management System</p>
        <form onSubmit={handleSubmit} className={styles.form}>
          {error && <div className={styles.error}>{error}</div>}
          <label>Email</label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
          <label>Password</label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" />
          <button type="submit" disabled={loading}>{loading ? 'Signing in…' : 'Sign in'}</button>
        </form>
        <p className={styles.footer}>
          Customer? <Link to="/customer-login">Customer login</Link> or <Link to="/customer-signup">Sign up</Link>
        </p>
      </div>
    </div>
  )
}
