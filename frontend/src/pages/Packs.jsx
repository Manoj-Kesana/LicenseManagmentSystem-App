import React, { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { admin } from '../api'
import styles from './Page.module.css'

export default function Packs() {
  const [list, setList] = useState([])
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [modal, setModal] = useState(null)
  const [form, setForm] = useState({ name: '', description: '', sku: '', price: '', validity_months: 12 })

  const load = (page = 1) => {
    setLoading(true)
    admin.packs({ page, limit: 10 })
      .then((res) => {
        setList(res.packs || [])
        setPagination(res.pagination || { page: 1, limit: 10, total: 0 })
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load(pagination.page) }, [pagination.page])

  const handleCreate = (e) => {
    e.preventDefault()
    admin.createPack({
      name: form.name,
      description: form.description || undefined,
      sku: form.sku,
      price: parseFloat(form.price),
      validity_months: parseInt(form.validity_months, 10),
    })
      .then(() => { setModal(null); setForm({ name: '', description: '', sku: '', price: '', validity_months: 12 }); load(1) })
      .catch((err) => setError(err.message))
  }

  const handleUpdate = (e) => {
    e.preventDefault()
    const body = {}
    if (form.name) body.name = form.name
    if (form.description !== undefined) body.description = form.description
    if (form.sku) body.sku = form.sku
    if (form.price !== '') body.price = parseFloat(form.price)
    if (form.validity_months !== '') body.validity_months = parseInt(form.validity_months, 10)
    admin.updatePack(modal.id, body)
      .then(() => { setModal(null); load(pagination.page) })
      .catch((err) => setError(err.message))
  }

  const handleDelete = (id) => {
    if (!confirm('Soft delete this pack?')) return
    admin.deletePack(id).then(() => load(pagination.page)).catch((err) => setError(err.message))
  }

  return (
    <div>
      <h1 className={styles.title}>Subscription Packs</h1>
      {error && <div className={styles.error}>{error}</div>}
      <div className={`${styles.formRow} ${styles.animateIn}`}>
        <button type="button" className={`${styles.btn} ${styles.btnPrimary}`} onClick={() => setModal('new')}>
          Add Pack
        </button>
      </div>
      <div className={`${styles.tableWrap} ${styles.staggerTable}`}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>ID</th>
              <th>Name</th>
              <th>SKU</th>
              <th>Price</th>
              <th>Validity (months)</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6}>Loading…</td></tr>
            ) : (
              list.map((p) => (
                <tr key={p.id}>
                  <td>{p.id}</td>
                  <td>{p.name}</td>
                  <td>{p.sku}</td>
                  <td>${Number(p.price).toFixed(2)}</td>
                  <td>{p.validity_months}</td>
                  <td>
                    <button type="button" className={`${styles.btn} ${styles.btnSecondary}`}
                      onClick={() => { setModal(p); setForm({ name: p.name, description: p.description || '', sku: p.sku, price: p.price, validity_months: p.validity_months }) }}>
                      Edit
                    </button>
                    <button type="button" className={`${styles.btn} ${styles.btnDanger}`} onClick={() => handleDelete(p.id)}>Delete</button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {modal === 'new' && createPortal(
        <div className={styles.modalOverlay} onClick={() => setModal(null)} role="dialog" aria-modal="true">
          <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
            <h3>Add Subscription Pack</h3>
            <form onSubmit={handleCreate} className={styles.modalForm}>
              <div className={styles.modalField}>
                <label htmlFor="add-pack-name">Name</label>
                <input id="add-pack-name" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} required />
              </div>
              <div className={styles.modalField}>
                <label htmlFor="add-pack-desc">Description</label>
                <input id="add-pack-desc" value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
              </div>
              <div className={styles.modalField}>
                <label htmlFor="add-pack-sku">SKU</label>
                <input id="add-pack-sku" value={form.sku} onChange={(e) => setForm((f) => ({ ...f, sku: e.target.value }))} required placeholder="e.g. premium-plan" />
              </div>
              <div className={styles.modalField}>
                <label htmlFor="add-pack-price">Price</label>
                <input id="add-pack-price" type="number" step="0.01" value={form.price} onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))} required />
              </div>
              <div className={styles.modalField}>
                <label htmlFor="add-pack-validity">Validity (months, 1-12)</label>
                <input id="add-pack-validity" type="number" min={1} max={12} value={form.validity_months} onChange={(e) => setForm((f) => ({ ...f, validity_months: e.target.value }))} required />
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
            <h3>Edit Pack</h3>
            <form onSubmit={handleUpdate} className={styles.modalForm}>
              <div className={styles.modalField}>
                <label htmlFor="edit-pack-name">Name</label>
                <input id="edit-pack-name" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} required />
              </div>
              <div className={styles.modalField}>
                <label htmlFor="edit-pack-desc">Description</label>
                <input id="edit-pack-desc" value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
              </div>
              <div className={styles.modalField}>
                <label htmlFor="edit-pack-sku">SKU</label>
                <input id="edit-pack-sku" value={form.sku} onChange={(e) => setForm((f) => ({ ...f, sku: e.target.value }))} required />
              </div>
              <div className={styles.modalField}>
                <label htmlFor="edit-pack-price">Price</label>
                <input id="edit-pack-price" type="number" step="0.01" value={form.price} onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))} required />
              </div>
              <div className={styles.modalField}>
                <label htmlFor="edit-pack-validity">Validity (months)</label>
                <input id="edit-pack-validity" type="number" min={1} max={12} value={form.validity_months} onChange={(e) => setForm((f) => ({ ...f, validity_months: e.target.value }))} required />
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
