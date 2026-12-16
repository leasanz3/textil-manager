import React, { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'

const fmtUYU = (n) => '$' + (Number(n) || 0).toLocaleString('es-UY', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const fmtFecha = (f) => { if (!f) return '—'; const [y, m, d] = f.split('-'); return `${d}/${m}/${y}` }

const MESES = [
  ['2023-01','Enero 2023'],['2023-02','Febrero 2023'],['2023-03','Marzo 2023'],
  ['2023-04','Abril 2023'],['2023-05','Mayo 2023'],['2023-06','Junio 2023'],
  ['2023-07','Julio 2023'],['2023-08','Agosto 2023'],['2023-09','Setiembre 2023'],
  ['2023-10','Octubre 2023'],['2023-11','Noviembre 2023'],['2023-12','Diciembre 2023'],
  ['2024-01','Enero 2024'],['2024-02','Febrero 2024'],['2024-03','Marzo 2024'],
  ['2024-04','Abril 2024'],['2024-05','Mayo 2024'],['2024-06','Junio 2024'],
  ['2024-07','Julio 2024'],['2024-08','Agosto 2024'],['2024-09','Setiembre 2024'],
  ['2024-10','Octubre 2024'],['2024-11','Noviembre 2024'],['2024-12','Diciembre 2024'],
  ['2025-01','Enero 2025'],['2025-02','Febrero 2025'],['2025-03','Marzo 2025'],
  ['2025-04','Abril 2025'],['2025-05','Mayo 2025'],['2025-06','Junio 2025'],
  ['2025-07','Julio 2025'],['2025-08','Agosto 2025'],['2025-09','Setiembre 2025'],
  ['2025-10','Octubre 2025'],['2025-11','Noviembre 2025'],['2025-12','Diciembre 2025'],
  ['2026-01','Enero 2026'],['2026-02','Febrero 2026'],['2026-03','Marzo 2026'],
  ['2026-04','Abril 2026'],['2026-05','Mayo 2026'],['2026-06','Junio 2026'],
  ['2026-07','Julio 2026'],['2026-08','Agosto 2026'],['2026-09','Setiembre 2026'],
  ['2026-10','Octubre 2026'],['2026-11','Noviembre 2026'],['2026-12','Diciembre 2026'],
]

const emptyVenta = { fecha: '', cliente: '', total: '', subtotal: '', iva: '', numero_factura: '' }

export default function IVA({ onMenuClick }) {
  const [compras,  setCompras]  = useState([])
  const [ventas,   setVentas]   = useState([])
  const [loading,  setLoading]  = useState(true)
  const [mes,      setMes]      = useState('')
  const [desde,    setDesde]    = useState('')
  const [hasta,    setHasta]    = useState('')
  const [sortAsc,  setSortAsc]  = useState(false)
  const [buscarProv,    setBuscarProv]    = useState('')
  const [buscarCliente, setBuscarCliente] = useState('')
  const [addingVenta,      setAddingVenta]      = useState(false)
  const [fv,               setFv]               = useState(emptyVenta)
  const [savingVenta,      setSavingVenta]      = useState(false)
  const [comprasCollapsed, setComprasCollapsed] = useState(false)
  const [ventasCollapsed,  setVentasCollapsed]  = useState(false)

  useEffect(() => { fetchAll() }, [])

  async function fetchAll() {
    setLoading(true)
    const [{ data: c, error: ec }, { data: v, error: ev }] = await Promise.all([
      supabase.from('compras').select('*').order('fecha', { ascending: false }),
      supabase.from('ventas_facturadas').select('*').order('fecha', { ascending: false }),
    ])
    if (ec || ev) alert('Error al cargar: ' + (ec?.message || ev?.message))
    setCompras(c || [])
    setVentas(v || [])
    setLoading(false)
  }

  function onMesChange(val) {
    setMes(val)
    if (val) {
      const [y, m] = val.split('-')
      const lastDay = new Date(parseInt(y), parseInt(m), 0).getDate()
      setDesde(val + '-01')
      setHasta(val + '-' + String(lastDay).padStart(2, '0'))
    } else {
      setDesde(''); setHasta('')
    }
  }

  function onRangoChange(tipo, val) {
    setMes('')
    if (tipo === 'desde') setDesde(val)
    else setHasta(val)
  }

  function limpiarFiltros() {
    setMes(''); setDesde(''); setHasta(''); setBuscarProv(''); setBuscarCliente('')
  }

  function applyDateFilter(x) {
    if (!x.fecha) return false
    if (desde && x.fecha < desde) return false
    if (hasta && x.fecha > hasta) return false
    return true
  }

  const filtradas = compras
    .filter(x => applyDateFilter(x) && (!buscarProv || (x.proveedor || '').toLowerCase().includes(buscarProv.toLowerCase())))
    .sort((a, b) => sortAsc
      ? (a.fecha || '').localeCompare(b.fecha || '')
      : (b.fecha || '').localeCompare(a.fecha || ''))

  const filtVentas = ventas
    .filter(x => applyDateFilter(x) && (!buscarCliente || (x.cliente || '').toLowerCase().includes(buscarCliente.toLowerCase())))
    .sort((a, b) => sortAsc
      ? (a.fecha || '').localeCompare(b.fecha || '')
      : (b.fecha || '').localeCompare(a.fecha || ''))

  const conIVA  = filtradas.filter(x => x.acredita_iva !== false)
  const sinIVA  = filtradas.filter(x => x.acredita_iva === false)

  const totalCF      = conIVA.reduce((a, x) => a + (Number(x.iva) || 0), 0)
  const totalDB      = filtVentas.reduce((a, x) => a + (Number(x.iva) || 0), 0)
  const posicion     = totalCF - totalDB
  const totalCompras = filtradas.reduce((a, x) => a + (Number(x.total_uyu) || 0), 0)

  let periodoStr = 'Todo el historial'
  if (desde && hasta) periodoStr = `Del ${fmtFecha(desde)} al ${fmtFecha(hasta)}`
  else if (desde) periodoStr = `Desde ${fmtFecha(desde)}`
  else if (hasta) periodoStr = `Hasta ${fmtFecha(hasta)}`

  function onTotalChange(val) {
    const t = Number(val) || 0
    const sub = t > 0 ? +(t / 1.22).toFixed(4) : ''
    const iva = t > 0 ? +(t - t / 1.22).toFixed(4) : ''
    setFv(prev => ({ ...prev, total: val, subtotal: sub, iva }))
  }

  async function saveVenta() {
    const total    = Number(fv.total)
    const subtotal = Number(fv.subtotal)
    const iva      = Number(fv.iva)
    if (!fv.fecha || !fv.cliente.trim() || !(total > 0) || !(iva > 0)) return
    if (Math.abs((subtotal + iva) - total) > 0.01) {
      alert('Subtotal + IVA debe igualar el Total')
      return
    }
    setSavingVenta(true)
    const { data: { user } } = await supabase.auth.getUser()
    const { error } = await supabase.from('ventas_facturadas').insert({
      fecha:          fv.fecha,
      cliente:        fv.cliente.trim(),
      total,
      subtotal,
      iva,
      numero_factura: fv.numero_factura.trim() || null,
      user_id:        user?.id,
    })
    setSavingVenta(false)
    if (error) { alert('Error al guardar: ' + error.message); return }
    setAddingVenta(false); setFv(emptyVenta); fetchAll()
  }

  async function deleteVenta(id) {
    if (!window.confirm('¿Eliminar esta venta?')) return
    const { data: { user } } = await supabase.auth.getUser()
    const { error } = await supabase.from('ventas_facturadas').delete()
      .eq('id', id).eq('user_id', user?.id)
    if (error) { alert('Error al eliminar: ' + error.message); return }
    fetchAll()
  }

  return (
    <div>
      <div className="topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button className="mobile-menu-btn" onClick={onMenuClick}>☰</button>
          <h2>📄 IVA</h2>
        </div>
      </div>

      <div className="content">
        {/* Filtros */}
        <div className="card">
          <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
            <select value={mes} onChange={e => onMesChange(e.target.value)} style={{ width: 160 }}>
              <option value="">— Elegir mes —</option>
              {MESES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
            <span style={{ color: 'var(--text2)', fontSize: 12 }}>o rango:</span>
            <input type="date" value={desde} onChange={e => onRangoChange('desde', e.target.value)} style={{ width: 140 }} />
            <span style={{ color: 'var(--text2)', fontSize: 12 }}>hasta</span>
            <input type="date" value={hasta} onChange={e => onRangoChange('hasta', e.target.value)} style={{ width: 140 }} />
            <input
              type="text" placeholder="Buscar proveedor..." value={buscarProv}
              onChange={e => setBuscarProv(e.target.value)} style={{ width: 160 }}
            />
            <input
              type="text" placeholder="Buscar cliente..." value={buscarCliente}
              onChange={e => setBuscarCliente(e.target.value)} style={{ width: 160 }}
            />
            <button className="btn btn-secondary btn-sm" onClick={limpiarFiltros}>✕ Limpiar</button>
          </div>
          {(desde || hasta) && (
            <div style={{ marginTop: 8, fontSize: 12, color: 'var(--text2)' }}>
              Período: <strong style={{ color: 'var(--text)' }}>{periodoStr}</strong>
            </div>
          )}
        </div>

        {/* Resumen */}
        <div className="iva-grid">
          <div className="iva-card">
            <div className="value" style={{ color: 'var(--success)' }}>{fmtUYU(totalCF)}</div>
            <div className="label">IVA Compras (CF)</div>
            <div style={{ fontSize: 11, color: 'var(--text2)', marginTop: 4 }}>{conIVA.length} facturas</div>
          </div>
          <div className="iva-card">
            <div className="value" style={{ color: 'var(--danger)' }}>{fmtUYU(totalDB)}</div>
            <div className="label">IVA Ventas (DB)</div>
            <div style={{ fontSize: 11, color: 'var(--text2)', marginTop: 4 }}>{filtVentas.length} facturas</div>
          </div>
          <div className="iva-card">
            <div className="value" style={{ color: posicion >= 0 ? 'var(--success)' : 'var(--danger)' }}>
              {fmtUYU(Math.abs(posicion))}
            </div>
            <div className="label">Posición (CF − DB)</div>
            <div style={{ fontSize: 11, color: posicion >= 0 ? 'var(--success)' : 'var(--danger)', marginTop: 4 }}>
              {posicion >= 0 ? '✓ Saldo a favor' : '⚠ Saldo a pagar'}
            </div>
          </div>
          <div className="iva-card">
            <div className="value">{fmtUYU(totalCompras)}</div>
            <div className="label">Total compras (base fiscal)</div>
            <div style={{ fontSize: 11, color: 'var(--text2)', marginTop: 4 }}>{filtradas.length} facturas</div>
          </div>
        </div>

        {/* Tabla compras con IVA */}
        <div className="table-wrap" style={{ marginBottom: 16 }}>
          <div
            style={{ padding: '10px 16px', borderBottom: comprasCollapsed ? 'none' : '1px solid var(--border)', fontWeight: 600, fontSize: 13, cursor: 'pointer', userSelect: 'none', display: 'flex', alignItems: 'center', gap: 8 }}
            onClick={() => setComprasCollapsed(v => !v)}
          >
            <span style={{ fontSize: 10 }}>{comprasCollapsed ? '▶' : '▼'}</span>
            📥 IVA Compras (Crédito Fiscal)
          </div>
          {!comprasCollapsed && (loading ? (
            <div className="loading"><div className="spinner" /></div>
          ) : conIVA.length === 0 ? (
            <div className="empty-state" style={{ padding: 24 }}><p>No hay facturas con IVA en este período</p></div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table>
                <thead>
                  <tr>
                    <th>#</th><th>Proveedor</th>
                    <th style={{ cursor: 'pointer', userSelect: 'none' }}
                      onClick={() => setSortAsc(v => !v)}
                      onMouseEnter={e => { e.currentTarget.style.background = '#ffffcc' }}
                      onMouseLeave={e => { e.currentTarget.style.background = '' }}
                    >Fecha {sortAsc ? '▲' : '▼'}</th>
                    <th>Factura</th><th>Base fiscal $UY</th><th>Subtotal</th><th>IVA 22%</th><th>Moneda</th>
                  </tr>
                </thead>
                <tbody>
                  {conIVA.map(x => (
                    <tr key={x.id}>
                      <td style={{ color: 'var(--accent)', fontWeight: 700 }}>{x.id}</td>
                      <td><strong>{x.proveedor}</strong></td>
                      <td>{fmtFecha(x.fecha)}</td>
                      <td>{x.factura || '—'}</td>
                      <td><strong>{fmtUYU(x.total_uyu)}</strong></td>
                      <td>{fmtUYU(x.subtotal)}</td>
                      <td style={{ color: 'var(--success)', fontWeight: 700 }}>{fmtUYU(x.iva)}</td>
                      <td><span className="badge badge-blue">{x.moneda}</span></td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr style={{ background: 'var(--bg3)' }}>
                    <td colSpan={4} style={{ fontWeight: 700, padding: '8px 12px' }}>TOTAL ({conIVA.length} facturas)</td>
                    <td style={{ fontWeight: 700, padding: '8px 12px' }}>{fmtUYU(conIVA.reduce((a, x) => a + (Number(x.total_uyu) || 0), 0))}</td>
                    <td style={{ fontWeight: 700, padding: '8px 12px' }}>{fmtUYU(conIVA.reduce((a, x) => a + (Number(x.subtotal) || 0), 0))}</td>
                    <td style={{ color: 'var(--success)', fontWeight: 700, padding: '8px 12px' }}>{fmtUYU(totalCF)}</td>
                    <td></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          ))}
        </div>

        {/* Tabla compras sin IVA */}
        {sinIVA.length > 0 && (
          <div className="table-wrap" style={{ marginBottom: 16 }}>
            <div style={{ padding: '10px 16px', borderBottom: '1px solid var(--border)', fontWeight: 600, fontSize: 13 }}>
              📋 Compras sin IVA acreditable
            </div>
            <table>
              <thead>
                <tr>
                  <th>#</th><th>Proveedor</th>
                  <th style={{ cursor: 'pointer', userSelect: 'none' }}
                    onClick={() => setSortAsc(v => !v)}
                    onMouseEnter={e => { e.currentTarget.style.background = '#ffffcc' }}
                    onMouseLeave={e => { e.currentTarget.style.background = '' }}
                  >Fecha {sortAsc ? '▲' : '▼'}</th>
                  <th>Factura</th><th>Total</th>
                </tr>
              </thead>
              <tbody>
                {sinIVA.map(x => (
                  <tr key={x.id}>
                    <td style={{ color: 'var(--accent)' }}>{x.id}</td>
                    <td>{x.proveedor}</td>
                    <td>{fmtFecha(x.fecha)}</td>
                    <td>{x.factura || '—'}</td>
                    <td>{fmtUYU(x.total_uyu)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Tabla ventas */}
        <div className="table-wrap">
          <div
            style={{ padding: '10px 16px', borderBottom: ventasCollapsed ? 'none' : '1px solid var(--border)', fontWeight: 600, fontSize: 13, display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer', userSelect: 'none' }}
            onClick={() => setVentasCollapsed(v => !v)}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 10 }}>{ventasCollapsed ? '▶' : '▼'}</span>
              📤 IVA Ventas (Débito Fiscal)
            </span>
            <button className="btn btn-primary btn-sm" onClick={e => { e.stopPropagation(); setAddingVenta(v => !v) }}>
              {addingVenta ? '✕ Cancelar' : '+ Nueva venta'}
            </button>
          </div>

          {!ventasCollapsed && addingVenta && (
            <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)', background: 'var(--bg2)', display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'flex-end' }}>
              <div>
                <div style={{ fontSize: 11, color: 'var(--text2)', marginBottom: 2 }}>Fecha *</div>
                <input type="date" value={fv.fecha} onChange={e => setFv(p => ({ ...p, fecha: e.target.value }))} style={{ width: 140 }} />
              </div>
              <div>
                <div style={{ fontSize: 11, color: 'var(--text2)', marginBottom: 2 }}>Cliente *</div>
                <input type="text" value={fv.cliente} onChange={e => setFv(p => ({ ...p, cliente: e.target.value }))} style={{ width: 160 }} placeholder="Casa Sanz..." />
              </div>
              <div>
                <div style={{ fontSize: 11, color: 'var(--text2)', marginBottom: 2 }}>Total *</div>
                <input type="number" value={fv.total} onChange={e => onTotalChange(e.target.value)} style={{ width: 110 }} placeholder="0" />
              </div>
              <div>
                <div style={{ fontSize: 11, color: 'var(--text2)', marginBottom: 2 }}>Subtotal</div>
                <input type="number" value={fv.subtotal} onChange={e => setFv(p => ({ ...p, subtotal: e.target.value }))} style={{ width: 110 }} placeholder="auto" />
              </div>
              <div>
                <div style={{ fontSize: 11, color: 'var(--text2)', marginBottom: 2 }}>IVA *</div>
                <input type="number" value={fv.iva} onChange={e => setFv(p => ({ ...p, iva: e.target.value }))} style={{ width: 110 }} placeholder="auto" />
              </div>
              <div>
                <div style={{ fontSize: 11, color: 'var(--text2)', marginBottom: 2 }}>Nº Factura</div>
                <input type="text" value={fv.numero_factura} onChange={e => setFv(p => ({ ...p, numero_factura: e.target.value }))} style={{ width: 110 }} placeholder="opcional" />
              </div>
              <button
                className="btn btn-primary btn-sm"
                onClick={saveVenta}
                disabled={savingVenta || !fv.fecha || !fv.cliente.trim() || !(Number(fv.total) > 0) || !(Number(fv.iva) > 0)}
              >
                {savingVenta ? '...' : 'Guardar'}
              </button>
            </div>
          )}

          {!ventasCollapsed && (loading ? (
            <div className="loading"><div className="spinner" /></div>
          ) : filtVentas.length === 0 ? (
            <div className="empty-state" style={{ padding: 24 }}><p>No hay ventas en este período</p></div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table>
                <thead>
                  <tr>
                    <th>#</th><th>Cliente</th>
                    <th style={{ cursor: 'pointer', userSelect: 'none' }}
                      onClick={() => setSortAsc(v => !v)}
                      onMouseEnter={e => { e.currentTarget.style.background = '#ffffcc' }}
                      onMouseLeave={e => { e.currentTarget.style.background = '' }}
                    >Fecha {sortAsc ? '▲' : '▼'}</th>
                    <th>Nº Factura</th><th>Total</th><th>Subtotal</th><th>IVA 22%</th><th></th>
                  </tr>
                </thead>
                <tbody>
                  {filtVentas.map(x => (
                    <tr key={x.id}>
                      <td style={{ color: 'var(--accent)', fontWeight: 700 }}>{x.id}</td>
                      <td><strong>{x.cliente}</strong></td>
                      <td>{fmtFecha(x.fecha)}</td>
                      <td>{x.numero_factura || '—'}</td>
                      <td><strong>{fmtUYU(x.total)}</strong></td>
                      <td>{fmtUYU(x.subtotal)}</td>
                      <td style={{ color: 'var(--danger)', fontWeight: 700 }}>{fmtUYU(x.iva)}</td>
                      <td>
                        <button
                          className="btn btn-secondary btn-sm"
                          style={{ padding: '1px 6px', fontSize: 11 }}
                          onClick={() => deleteVenta(x.id)}
                        >✕</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr style={{ background: 'var(--bg3)' }}>
                    <td colSpan={4} style={{ fontWeight: 700, padding: '8px 12px' }}>TOTAL ({filtVentas.length} facturas)</td>
                    <td style={{ fontWeight: 700, padding: '8px 12px' }}>{fmtUYU(filtVentas.reduce((a, x) => a + (Number(x.total) || 0), 0))}</td>
                    <td style={{ fontWeight: 700, padding: '8px 12px' }}>{fmtUYU(filtVentas.reduce((a, x) => a + (Number(x.subtotal) || 0), 0))}</td>
                    <td style={{ color: 'var(--danger)', fontWeight: 700, padding: '8px 12px' }}>{fmtUYU(totalDB)}</td>
                    <td></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
