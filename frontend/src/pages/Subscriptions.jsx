import React, { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { admin, api } from '../api'
import styles from './Page.module.css'

export default function Subscriptions() {
  const [list, setList] = useState([])
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0 })
  const [statusFilter, setStatusFilter] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [assignModal, setAssignModal] = useState(false)
  const [customers, setCustomers] = useState([])
  const [packs, setPacks] = useState([])
  const [assignForm, setAssignForm] = useState({ customer_id: '', pack_id: '' })

  const load = (page = 1) => {
    setLoading(true)
    const params = { page, limit: 10 }
    if (statusFilter) params.status = statusFilter
    admin.subscriptions(params)
      .then((res) => {
        setList(res.subscriptions || [])
        setPagination(res.pagination || { page: 1, limit: 10, total: 0 })
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load(pagination.page) }, [pagination.page, statusFilter])

  const handleApprove = (id) => {
    admin.approveSubscription(id).then(() => load(pagination.page)).catch((err) => setError(err.message))
  }

  const handleActivate = (id) => {
    api(`/api/v1/admin/subscriptions/${id}/activate`, { method: 'POST' })
      .then(() => load(pagination.page))
      .catch((err) => setError(err.message))
  }

  const openAssign = () => {
    Promise.all([admin.customers({ limit: 500 }), admin.packs({ limit: 500 })])
      .then(([cRes, pRes]) => {
        setCustomers(cRes.customers || [])
        setPacks(pRes.packs || [])
        setAssignModal(true)
        setAssignForm({ customer_id: '', pack_id: '' })
      })
      .catch((err) => setError(err.message))
  }

  const handleAssign = (e) => {
    e.preventDefault()
    if (!assignForm.customer_id || !assignForm.pack_id) return
    admin.assignSubscription(Number(assignForm.customer_id), Number(assignForm.pack_id))
      .then(() => { setAssignModal(false); load(1) })
      .catch((err) => setError(err.message))
  }

  const handleUnassign = (customerId, subscriptionId) => {
    if (!confirm('Unassign this subscription?')) return
    admin.unassignSubscription(customerId, subscriptionId).then(() => load(pagination.page)).catch((err) => setError(err.message))
  }

  const badgeClass = (s) => {
    const m = { requested: styles.badgeRequested, approved: styles.badgeApproved, active: styles.badgeActive, inactive: styles.badgeInactive, expired: styles.badgeExpired }
    return m[s] || styles.badgeInactive
  }

  return (
    <div>
      <h1 className={styles.title}>Subscriptions</h1>
      {error && <div className={styles.error}>{error}</div>}
      <div className={`${styles.formRow} ${styles.animateIn}`}>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All statuses</option>
          <option value="requested">Requested</option>
          <option value="approved">Approved</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
          <option value="expired">Expired</option>
        </select>
        <button type="button" className={`${styles.btn} ${styles.btnPrimary}`} onClick={openAssign}>
          Direct Assign (customer + pack)
        </button>
      </div>
      <div className={`${styles.tableWrap} ${styles.staggerTable}`}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>ID</th>
              <th>Customer ID</th>
              <th>Pack</th>
              <th>Status</th>
              <th>Requested</th>
              <th>Expires</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7}>Loading…</td></tr>
            ) : (
              list.map((s) => (
                <tr key={s.id}>
                  <td>{s.id}</td>
                  <td>{s.customer_id}</td>
                  <td>{s.pack_name} ({s.pack_sku})</td>
                  <td><span className={badgeClass(s.status)}>{s.status}</span></td>
                  <td>{s.requested_at ? new Date(s.requested_at).toLocaleDateString() : '—'}</td>
                  <td>{s.expires_at ? new Date(s.expires_at).toLocaleDateString() : '—'}</td>
                  <td>
                    {s.status === 'requested' && (
                      <button type="button" className={`${styles.btn} ${styles.btnPrimary}`} onClick={() => handleApprove(s.id)}>Approve</button>
                    )}
                    {s.status === 'approved' && (
                      <button type="button" className={`${styles.btn} ${styles.btnPrimary}`} onClick={() => handleActivate(s.id)}>Activate</button>
                    )}
                    {s.status === 'active' && (
                      <button type="button" className={`${styles.btn} ${styles.btnDanger}`} onClick={() => handleUnassign(s.customer_id, s.id)}>Unassign</button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {pagination.total > 0 && (
        <p className={styles.muted}>Page {pagination.page} of {Math.ceil(pagination.total / pagination.limit)} ({pagination.total} total)</p>
      )}

      {assignModal && createPortal(
        <div className={styles.modalOverlay} onClick={() => setAssignModal(false)} role="dialog" aria-modal="true">
          <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
            <h3>Assign subscription to customer</h3>
            <form onSubmit={handleAssign} className={styles.modalForm}>
              <div className={styles.modalField}>
                <label htmlFor="assign-customer">Customer</label>
                <select id="assign-customer" value={assignForm.customer_id} onChange={(e) => setAssignForm((f) => ({ ...f, customer_id: e.target.value }))} required>
                  <option value="">Select customer</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>{c.name} ({c.email})</option>
                  ))}
                </select>
              </div>
              <div className={styles.modalField}>
                <label htmlFor="assign-pack">Pack</label>
                <select id="assign-pack" value={assignForm.pack_id} onChange={(e) => setAssignForm((f) => ({ ...f, pack_id: e.target.value }))} required>
                  <option value="">Select pack</option>
                  {packs.map((p) => (
                    <option key={p.id} value={p.id}>{p.name} — ${p.price}</option>
                  ))}
                </select>
              </div>
              <div className={styles.modalActions}>
                <button type="button" className={styles.btnSecondary} onClick={() => setAssignModal(false)}>Cancel</button>
                <button type="submit" className={`${styles.btn} ${styles.btnPrimary}`}>Assign</button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}
    </div>
  )
}
