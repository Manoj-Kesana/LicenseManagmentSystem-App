import React, { useState, useEffect } from 'react'
import { customer } from '../api'
import styles from './Page.module.css'

export default function MySubscription() {
  const [sub, setSub] = useState(null)
  const [history, setHistory] = useState([])
  const [packs, setPacks] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [requestSku, setRequestSku] = useState('')
  const [requesting, setRequesting] = useState(false)

  useEffect(() => {
    const token = localStorage.getItem('token')
    const role = localStorage.getItem('role')
    const loadCustomer = () => {
      customer.getSubscription()
        .then((res) => setSub(res.subscription))
        .catch(() => setSub(null))
        .finally(() => setLoading(false))
    }
    const loadHistory = () => {
      customer.subscriptionHistory({ limit: 20 }).then((res) => setHistory(res.history || [])).catch(() => setHistory([]))
    }
    if (token && role === 'customer') {
      loadCustomer()
      loadHistory()
    } else {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    customer.getPacks().then((res) => setPacks(res.packs || [])).catch(() => setPacks([]))
  }, [])

  const handleRequest = (e) => {
    e.preventDefault()
    if (!requestSku) return
    setRequesting(true)
    customer.requestSubscription(requestSku)
      .then(() => {
        setRequestSku('')
        customer.getSubscription().then((res) => setSub(res.subscription)).catch(() => setSub(null))
        customer.subscriptionHistory({ limit: 20 }).then((res) => setHistory(res.history || []))
      })
      .catch((err) => setError(err.message))
      .finally(() => setRequesting(false))
  }

  const handleDeactivate = () => {
    if (!confirm('Deactivate your current subscription?')) return
    customer.deactivateSubscription()
      .then(() => {
        setSub(null)
        customer.subscriptionHistory({ limit: 20 }).then((res) => setHistory(res.history || []))
      })
      .catch((err) => setError(err.message))
  }

  if (loading) return <div className={styles.loading}>Loading…</div>

  return (
    <div>
      <h1 className={styles.title}>My Subscription</h1>
      {error && <div className={styles.error}>{error}</div>}

      {sub ? (
        <div className={styles.section}>
          <div className={styles.card} style={{ maxWidth: 420 }}>
            <h2>{sub.pack?.name}</h2>
            <p className={styles.muted}>SKU: {sub.pack?.sku} · ${sub.pack?.price} / {sub.pack?.validity_months} months</p>
            <p><span className={sub.is_valid ? styles.badgeActive : styles.badgeInactive}>{sub.status}</span> {sub.is_valid ? 'Valid' : 'Not valid'}</p>
            {sub.assigned_at && <p>Assigned: {new Date(sub.assigned_at).toLocaleString()}</p>}
            {sub.expires_at && <p>Expires: {new Date(sub.expires_at).toLocaleString()}</p>}
            {sub.status === 'active' && sub.is_valid && (
              <button type="button" className={`${styles.btn} ${styles.btnDanger}`} onClick={handleDeactivate} style={{ marginTop: '1rem' }}>
                Deactivate subscription
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className={styles.section}>
          <p className={styles.muted}>You don’t have an active subscription.</p>
          <form onSubmit={handleRequest} className={styles.formRow} style={{ alignItems: 'flex-end' }}>
            <div>
              <label style={{ display: 'block', marginBottom: 0.25, fontSize: '0.9rem', color: 'var(--text-muted)' }}>Request by pack SKU</label>
              <select value={requestSku} onChange={(e) => setRequestSku(e.target.value)} required style={{ padding: '0.5rem 0.75rem', minWidth: 200 }}>
                <option value="">Select pack</option>
                {packs.map((p) => (
                  <option key={p.id} value={p.sku}>{p.name} — {p.sku}</option>
                ))}
              </select>
            </div>
            <button type="submit" className={`${styles.btn} ${styles.btnPrimary}`} disabled={requesting}>
              {requesting ? 'Submitting…' : 'Request subscription'}
            </button>
          </form>
          <p className={styles.muted} style={{ marginTop: '0.5rem' }}>Requests require admin approval.</p>
        </div>
      )}

      <section className={styles.section} style={{ marginTop: '2rem' }}>
        <h2>Subscription history</h2>
        {history.length ? (
          <ul className={`${styles.list} ${styles.staggerList}`}>
            {history.map((h) => (
              <li key={h.id}>
                {h.pack_name} — <span className={styles.badgeInactive}>{h.status}</span>
                {h.assigned_at && ` from ${new Date(h.assigned_at).toLocaleDateString()}`}
                {h.expires_at && ` to ${new Date(h.expires_at).toLocaleDateString()}`}
              </li>
            ))}
          </ul>
        ) : (
          <p className={styles.muted}>No history.</p>
        )}
      </section>
    </div>
  )
}
