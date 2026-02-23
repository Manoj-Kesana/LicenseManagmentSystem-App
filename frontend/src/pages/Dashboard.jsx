import React, { useState, useEffect } from 'react'
import { admin } from '../api'
import styles from './Page.module.css'

export default function Dashboard() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    admin.dashboard()
      .then((res) => setData(res.data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <div className={styles.loading}>Loading dashboard…</div>
  if (error) return <div className={styles.error}>{error}</div>
  if (!data) return null

  const { total_customers, active_subscriptions, pending_requests, total_revenue, recent_activities } = data

  return (
    <div>
      <h1 className={styles.title}>Dashboard</h1>
      <div className={`${styles.grid} ${styles.staggerGrid}`}>
        <div className={styles.stat}>
          <span className={styles.statValue}>{total_customers}</span>
          <span className={styles.statLabel}>Total Customers</span>
        </div>
        <div className={styles.stat}>
          <span className={styles.statValue}>{active_subscriptions}</span>
          <span className={styles.statLabel}>Active Subscriptions</span>
        </div>
        <div className={styles.stat}>
          <span className={styles.statValue}>{pending_requests}</span>
          <span className={styles.statLabel}>Pending Requests</span>
        </div>
        <div className={styles.stat}>
          <span className={styles.statValue}>${Number(total_revenue).toFixed(2)}</span>
          <span className={styles.statLabel}>Total Revenue</span>
        </div>
      </div>
      <section className={styles.section}>
        <h2>Recent Activity</h2>
        {recent_activities?.length ? (
          <ul className={`${styles.list} ${styles.staggerList}`}>
            {recent_activities.map((a, i) => (
              <li key={i}>
                <strong>{a.type}</strong> — {a.customer} · {a.pack}
                {a.timestamp && <span className={styles.muted}> {new Date(a.timestamp).toLocaleString()}</span>}
              </li>
            ))}
          </ul>
        ) : (
          <p className={styles.muted}>No recent activity.</p>
        )}
      </section>
    </div>
  )
}
