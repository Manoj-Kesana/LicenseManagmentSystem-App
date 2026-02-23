import React, { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { admin } from '../api'
import styles from './Page.module.css'

export default function Customers() {
  const [list, setList] = useState([])
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0 })
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [modal, setModal] = useState(null)
  const [form, setForm] = useState({ name: '', email: '', phone: '' })

  const load = (page = 1, searchTerm = search) => {
    setLoading(true)
    const params = { page, limit: 10 }
    if (searchTerm && searchTerm.trim()) params.search = searchTerm.trim()
    admin.customers(params)
      .then((res) => {
        setList(res.customers || [])
        setPagination(res.pagination || { page: 1, limit: 10, total: 0 })
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }

  // Load on mount so the table shows data immediately
  useEffect(() => {
    load(1, '')
  }, [])

  // Debounced reload when search changes
  useEffect(() => {
    const t = setTimeout(() => load(1), 300)
    return () => clearTimeout(t)
  }, [search])

  const handleCreate = (e) => {
    e.preventDefault()
    admin.createCustomer(form)
      .then(() => { setModal(null); setForm({ name: '', email: '', phone: '' }); load(1) })
      .catch((err) => setError(err.message))
  }

  const handleUpdate = (e) => {
    e.preventDefault()
    admin.updateCustomer(modal.id, { name: form.name, phone: form.phone })
      .then(() => { setModal(null); load(pagination.page) })
      .catch((err) => setError(err.message))
  }

  const handleDelete = (id) => {
    if (!confirm('Soft delete this customer?')) return
    admin.deleteCustomer(id).then(() => load(pagination.page)).catch((err) => setError(err.message))
  }

  return (
    <div>
      <h1 className={styles.title}>Customers</h1>
      {error && <div className={styles.error}>{error}</div>}
      <div className={`${styles.formRow} ${styles.animateIn}`}>
        <input
          type="search"
          placeholder="Search by name, email, phone"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <button type="button" className={`${styles.btn} ${styles.btnPrimary}`} onClick={() => setModal('new')}>
          Add Customer
        </button>
      </div>
      <div className={`${styles.tableWrap} ${styles.staggerTable}`}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>ID</th>
              <th>Name</th>
              <th>Email</th>
              <th>Phone</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={5}>Loading…</td></tr>
            ) : (
              list.map((c) => (
                <tr key={c.id}>
                  <td>{c.id}</td>
                  <td>{c.name}</td>
                  <td>{c.email}</td>
                  <td>{c.phone || '—'}</td>
                  <td>
                    <button type="button" className={`${styles.btn} ${styles.btnSecondary}`}
                      onClick={() => { setModal({ ...c }); setForm({ name: c.name, email: c.email, phone: c.phone || '' }) }}>
                      Edit
                    </button>
                    <button type="button" className={`${styles.btn} ${styles.btnDanger}`} onClick={() => handleDelete(c.id)}>Delete</button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {pagination.total > 0 && (
        <p className={styles.muted}>
          Page {pagination.page} of {Math.ceil(pagination.total / pagination.limit)} ({pagination.total} total)
        </p>
      )}

      {modal === 'new' && createPortal(
        <div className={styles.modalOverlay} onClick={() => setModal(null)} role="dialog" aria-modal="true">
          <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
            <h3>Add Customer</h3>
            <form onSubmit={handleCreate} className={styles.modalForm}>
              <div className={styles.modalField}>
                <label htmlFor="add-name">Name</label>
                <input id="add-name" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} required />
              </div>
              <div className={styles.modalField}>
                <label htmlFor="add-email">Email</label>
                <input id="add-email" type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} required />
              </div>
              <div className={styles.modalField}>
                <label htmlFor="add-phone">Phone</label>
                <input id="add-phone" value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} />
              </div>
              <div className={styles.modalActions}>
                <button type="button" className={styles.btnSecondary} onClick={() => setModal(null)}>Cancel</button>
                <button type="submit" className={`${styles.btn} ${styles.btnPrimary}`}>Create</button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {modal && modal !== 'new' && modal.id && createPortal(
        <div className={styles.modalOverlay} onClick={() => setModal(null)} role="dialog" aria-modal="true">
          <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
            <h3>Edit Customer</h3>
            <form onSubmit={handleUpdate} className={styles.modalForm}>
              <div className={styles.modalField}>
                <label htmlFor="edit-name">Name</label>
                <input id="edit-name" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} required />
              </div>
              <div className={styles.modalField}>
                <label htmlFor="edit-phone">Phone</label>
                <input id="edit-phone" value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} />
              </div>
              <div className={styles.modalActions}>
                <button type="button" className={styles.btnSecondary} onClick={() => setModal(null)}>Cancel</button>
                <button type="submit" className={`${styles.btn} ${styles.btnPrimary}`}>Save</button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}
    </div>
  )
}
