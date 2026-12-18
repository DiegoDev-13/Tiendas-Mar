import { useEffect, useState, useCallback, useRef, createContext, useContext } from 'react'
import { ClipLoader, PuffLoader } from 'react-spinners'
import Chart from 'chart.js/auto'
import Swal from 'sweetalert2'
import { FiTrash2, FiLogOut, FiPackage, FiUsers, FiCreditCard, FiPause, FiPlay, FiCheckCircle, FiChevronLeft, FiPlus, FiUserPlus, FiSave, FiMail, FiPhone, FiClock, FiSettings, FiAward, FiCalendar, FiEdit2, FiShoppingBag, FiLayers, FiList, FiUser, FiCopy, FiTruck, FiBarChart2, FiEye, FiEyeOff, FiMapPin, FiTrendingUp } from 'react-icons/fi'
import { supabase, tempClient } from './supabase'

const PINK = '#db2777'
const esc = (t) => String(t ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
const confirmar = (text, ok = 'Sí, continuar') =>
  Swal.fire({ title: '¿Estás segura?', text, icon: 'warning', showCancelButton: true, confirmButtonColor: PINK, confirmButtonText: ok, cancelButtonText: 'Cancelar' }).then((r) => r.isConfirmed)
const aviso = (icon, title) => Swal.fire({ icon, title, timer: 1800, showConfirmButton: false })
const errorBox = (title, text) => Swal.fire({ icon: 'error', title, text, confirmButtonColor: PINK })
const totals = (list) => {
  const total = list.reduce((s, o) => s + Number(o.price), 0)
  const paid = list.reduce((s, o) => s + Number(o.deposit), 0)
  return { count: list.length, total, paid, pending: total - paid, delivered: list.filter((o) => o.delivered).length }
}

const fecha = (d) => new Date(d).toLocaleDateString('es', { day: '2-digit', month: 'short', year: 'numeric' })
const money = (n) => '$' + Number(n || 0).toFixed(2)
const moneyRaw = money
const HideCtx = createContext(false)
const useMoney = () => (useContext(HideCtx) ? () => '$ ••••' : moneyRaw)
const Spinner = ({ size = 40 }) => <div className="flex justify-center py-10"><ClipLoader color={PINK} size={size} /></div>
const TICKET = 12, GAIN = 4, PAY = 2

function useSettings() {
  const [open, setOpen] = useState(true)
  const load = useCallback(async () => {
    const { data } = await supabase.from('settings').select('orders_open').eq('id', 1).single()
    if (data) setOpen(data.orders_open)
  }, [])
  useEffect(() => { load() }, [load])
  return [open, load]
}

function Logo() {
  return <span className="font-display text-3xl font-bold tracking-tight text-pink-600">MAR</span>
}

function Stats({ t }) {
  const money = useMoney()
  const items = [['Total', t.total, 'text-rose-950'], ['Pagado', t.paid, 'text-green-600'], ['Pendiente', t.pending, 'text-amber-600']]
  return (
    <div className="grid grid-cols-3 gap-2 text-center">
      {items.map(([l, v, c]) => (
        <div key={l} className="rounded-xl bg-pink-50 p-2">
          <p className="text-xs text-rose-800/70">{l}</p>
          <p className={`text-sm font-bold ${c}`}>{money(v)}</p>
        </div>
      ))}
    </div>
  )
}

function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErr('')
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) setErr('Correo o contraseña incorrectos')
    setBusy(false)
  }
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-b from-pink-100 to-pink-50 p-5">
      <form onSubmit={submit} className="card w-full max-w-sm space-y-4 p-6">
        <div className="text-center"><Logo /><p className="text-sm text-rose-800/70">Inicia sesión para continuar</p></div>
        <input className="inp" type="email" placeholder="Correo" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <input className="inp" type="password" placeholder="Contraseña" value={password} onChange={(e) => setPassword(e.target.value)} required />
        {err && <p className="text-sm font-semibold text-red-600">{err}</p>}
        <button className="btn w-full" disabled={busy}>{busy ? <ClipLoader color="#fff" size={18} /> : 'Entrar'}</button>
      </form>
    </div>
  )
}

function Shell({ profile, tabs, tab, setTab, onProfile, wide, loading, children }) {
  return (
    <div className={`mx-auto min-h-screen pb-24 ${wide ? 'max-w-6xl' : 'max-w-3xl'}`}>
      <header className="sticky top-0 z-10 flex items-center justify-between border-b border-pink-100 bg-pink-50/95 px-4 py-3 backdrop-blur">
        <div className="flex items-baseline gap-2">
          <Logo />
          <span className="text-sm text-rose-800/70">{profile.role === 'admin' ? 'Administración' : profile.name}</span>
        </div>
        <div className="flex gap-2">
          {onProfile && <button className="btn-soft" onClick={onProfile}><FiUser className="mr-1 inline" />Perfil</button>}
          <button className="btn-soft" onClick={() => supabase.auth.signOut()}><FiLogOut className="mr-1 inline" />Salir</button>
        </div>
      </header>
      <main className="space-y-4 p-4">{loading ? <Spinner /> : children}</main>
      <nav className="fixed inset-x-0 bottom-0 border-t border-pink-100 bg-white">
        <div className={`mx-auto flex ${wide ? 'max-w-6xl' : 'max-w-3xl'}`}>
          {tabs.map(([k, label, Icon]) => (
            <button key={k} onClick={() => setTab(k)}
              className={`flex flex-1 flex-col items-center gap-0.5 py-2.5 text-xs font-bold ${tab === k ? 'border-t-2 border-pink-600 text-pink-600' : 'text-rose-900/60'}`}>
              <Icon size={20} />{label}
            </button>
          ))}
        </div>
      </nav>
    </div>
  )
}

function OrderForm({ userId, batches, onDone }) {
  const empty = { batch_id: '', employee_name: '', name: '', size: '', color: '', price: '', deposit: '', reference: '' }
  const [f, setF] = useState(empty)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const saving = useRef(false)
  const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault()
    if (saving.current) return
    saving.current = true; setBusy(true)
    try { await save() } finally { saving.current = false; setBusy(false) }
  }
  const save = async () => {
    const batch = f.batch_id || batches[0]?.id
    const price = Number(f.price), deposit = Number(f.deposit || 0)
    if (deposit > price) return errorBox('Abono inválido', 'El abonado no puede ser mayor al precio.')
    const { data: order, error } = await supabase.from('orders').insert({
      employee_id: userId, batch_id: batch, employee_name: f.employee_name.trim(), name: f.name, size: f.size, color: f.color, price, deposit: 0, paid: false,
    }).select().single()
    if (error) return errorBox('No se pudo guardar', 'Puede que los encargos estén pausados.')
    if (deposit > 0) {
      const { error: e2 } = await supabase.from('payments').insert({ order_id: order.id, employee_id: userId, reference: f.reference.trim(), amount: deposit })
      if (e2) errorBox('El pedido se guardó, pero no el pago', e2.message)
    }
    setF(empty); aviso('success', `Pedido guardado en ${batches.find((b) => b.id === batch)?.name}`); onDone()
  }
  return (
    <form onSubmit={submit} className="card space-y-3">
      <h2 className="font-display text-lg font-bold">Nuevo pedido</h2>
      <label className="block text-xs font-semibold text-rose-800/70">Este pedido pertenece al lote
        <select className="inp mt-1 font-bold text-pink-700" value={f.batch_id || batches[0]?.id || ''} onChange={set('batch_id')} required>
          {batches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
        </select>
      </label>
      <input className="inp" placeholder="Tipo de prenda" value={f.name} onChange={set('name')} required />
      <input className="inp" placeholder="Nombre de cliente" value={f.employee_name} onChange={set('employee_name')} required />
      <div className="grid grid-cols-2 gap-3">
        <input className="inp" placeholder="Talla" value={f.size} onChange={set('size')} required />
        <input className="inp" placeholder="Color" value={f.color} onChange={set('color')} required />
        <input className="inp" type="number" step="0.01" min="0" placeholder="Precio" value={f.price} onChange={set('price')} required />
        <input className="inp" type="number" step="0.01" min="0" max={f.price || undefined} placeholder="Abonado" value={f.deposit} onChange={set('deposit')} />
      </div>
      {Number(f.deposit) > 0 && (
        <input className="inp" placeholder="Número de referencia del abono" value={f.reference} onChange={set('reference')} required />
      )}
      <button className="btn w-full" disabled={busy}>{busy ? <ClipLoader color="#fff" size={18} /> : <><FiPlus className="mr-1 inline" />Guardar pedido</>}</button>
    </form>
  )
}

const addPayment = async (o, onDone) => {
  const pending = Number(o.price) - Number(o.deposit)
  const left = pending.toFixed(2)
  const r = await Swal.fire({
    title: 'Agregar pago', showCancelButton: true, confirmButtonColor: PINK, confirmButtonText: 'Guardar pago', cancelButtonText: 'Cancelar',
    showLoaderOnConfirm: true, allowOutsideClick: () => !Swal.isLoading(),
    html: `<p style="margin:0 0 6px;font-size:14px"><b>${esc(o.name)}</b>${o.employee_name ? ' · ' + esc(o.employee_name) : ''}<br>Resta por pagar: <b>$${left}</b></p><input id="ap-amt" class="swal2-input" type="number" step="0.01" min="0.01" max="${left}" placeholder="Monto (máx. $${left})"><input id="ap-ref" class="swal2-input" placeholder="Número de referencia">`,
    preConfirm: async () => {
      const amount = Number(document.getElementById('ap-amt').value)
      const reference = document.getElementById('ap-ref').value.trim()
      if (!(amount > 0) || !reference) return Swal.showValidationMessage('Escribe el monto y la referencia')
      if (amount > pending + 0.001) return Swal.showValidationMessage(`El monto no puede superar lo pendiente ($${left})`)
      if ((o.payments || []).some((x) => x.reference.trim() === reference)) return Swal.showValidationMessage('Esa referencia ya está registrada en este pedido')
      const { error } = await supabase.from('payments').insert({ order_id: o.id, employee_id: o.employee_id, reference, amount })
      if (error) return Swal.showValidationMessage(error.message)
      return true
    },
  })
  if (r.isConfirmed) { aviso('success', 'Pago registrado'); onDone?.() }
}

function AdminOrderCard({ o, showEmployee, onToggle, onEdit, onDelete, onAddPayment }) {
  const money = useMoney()
  const price = Number(o.price), deposit = Number(o.deposit)
  const pct = price ? Math.min(100, Math.round((deposit / price) * 100)) : 100
  const pays = [...(o.payments || [])].sort((a, b) => a.created_at.localeCompare(b.created_at))
  const info = [
    [FiUser, 'Cliente', o.employee_name],
    showEmployee && [FiUsers, 'Vendedora', o.profiles?.name],
    [FiCalendar, 'Creado', fecha(o.created_at)],
    o.delivered && o.delivered_at && [FiTruck, 'Entregado el', fecha(o.delivered_at)],
  ].filter((x) => x && x[2])
  return (
    <div className={`overflow-hidden rounded-2xl border bg-white shadow-sm ${o.delivered ? 'border-sky-200' : 'border-pink-100'}`}>
      <div className="flex items-start justify-between gap-3 p-4 pb-2">
        <div>
          <p className="text-lg font-bold leading-tight">{o.name}</p>
          <div className="mt-2 flex flex-wrap gap-1.5 text-xs font-bold">
            <span className="rounded-full bg-pink-100 px-2.5 py-1 text-pink-700">Talla {o.size}</span>
            <span className="rounded-full bg-pink-100 px-2.5 py-1 text-pink-700">{o.color}</span>
            {o.batches?.name && <span className="rounded-full bg-rose-50 px-2.5 py-1 text-rose-700"><FiLayers className="mr-1 inline" />{o.batches.name}</span>}
          </div>
        </div>
        <p className="text-xl font-bold text-pink-600">{money(o.price)}</p>
      </div>
      <div className="flex flex-wrap gap-2 px-4 pt-1 text-xs font-bold">
        <span className={`rounded-full px-3 py-1 ${o.paid ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>{o.paid ? '✓ Pagado' : 'No pagado'}</span>
        <span className={`rounded-full px-3 py-1 ${o.delivered ? 'bg-sky-100 text-sky-700' : 'bg-rose-100 text-rose-700'}`}>{o.delivered ? '✓ Entregado' : 'No entregado'}</span>
      </div>
      <div className="mx-4 mt-3 grid grid-cols-2 gap-3 rounded-xl bg-pink-50/70 p-3">
        {info.map(([Icon, label, value]) => (
          <div key={label}>
            <p className="flex items-center gap-1 text-xs text-rose-800/60"><Icon />{label}</p>
            <p className="text-sm font-semibold">{value}</p>
          </div>
        ))}
      </div>
      <div className="mx-4 mt-3">
        <div className="mb-1 flex justify-between text-xs font-bold">
          <span className="text-green-700">Abonado {money(deposit)}</span>
          <span className="text-amber-700">Resta {money(price - deposit)}</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-amber-100"><div className="h-full rounded-full bg-green-500" style={{ width: pct + '%' }} /></div>
      </div>
      {pays.length > 0 && (
        <details className="mx-4 mt-3 rounded-xl border border-pink-100 text-sm">
          <summary className="cursor-pointer px-3 py-2 font-bold text-pink-700">Abonos ({pays.length})</summary>
          <div className="space-y-1 border-t border-pink-100 px-3 py-2">
            {pays.map((p) => (
              <div key={p.id} className="flex justify-between gap-2">
                <span className="text-rose-800/80">Ref. {p.reference} · {fecha(p.created_at)}{p.verified && <FiCheckCircle className="ml-1 inline text-green-600" />}</span>
                <b>{money(p.amount)}</b>
              </div>
            ))}
          </div>
        </details>
      )}
      <div className="mt-4 space-y-2 border-t border-pink-100 bg-pink-50/40 p-3">
        {onAddPayment && !o.paid && <button className="btn w-full !py-2 text-sm" onClick={onAddPayment}><FiCreditCard className="mr-1 inline" />Agregar pago</button>}
        <div className="flex gap-2">
        <button className="btn-soft flex-1" onClick={onToggle}><FiTruck className="mr-1 inline" />{o.delivered ? 'Volver a no entregado' : 'Marcar entregado'}</button>
        {onEdit && <button className="btn-soft" aria-label="Editar pedido" onClick={onEdit}><FiEdit2 size={16} /></button>}
        {onDelete && <button className="btn-soft" aria-label="Eliminar pedido" onClick={onDelete}><FiTrash2 size={16} /></button>}
        </div>
      </div>
    </div>
  )
}

function OrderList({ orders, showEmployee, onDelete, onChange, editable = false, batches = [], canDelete = true, lockPaused = false }) {
  const money = useMoney()
  const toggleDelivered = async (o) => {
    const { error } = await supabase.from('orders').update({ delivered: !o.delivered, delivered_at: o.delivered ? null : new Date().toISOString() }).eq('id', o.id)
    if (error) return errorBox('No se pudo actualizar', error.message)
    aviso('success', o.delivered ? 'Marcado como no entregado' : 'Marcado como entregado'); onChange?.()
  }
  const edit = async (o) => {
    const opts = batches.map((b) => `<option value="${b.id}" ${b.id === o.batch_id ? 'selected' : ''}>${esc(b.name)}</option>`).join('')
    const inp = (id, ph, v, t = 'text') => `<input id="ed-${id}" class="swal2-input" type="${t}" step="0.01" placeholder="${ph}" value="${esc(v)}">`
    const r = await Swal.fire({
      title: 'Editar pedido', showCancelButton: true, confirmButtonColor: PINK, confirmButtonText: 'Guardar', cancelButtonText: 'Cancelar',
      html: `<select id="ed-batch" class="swal2-select">${opts}</select>${inp('name', 'Tipo de prenda', o.name)}${inp('emp', 'Nombre de cliente', o.employee_name)}${inp('size', 'Talla', o.size)}${inp('color', 'Color', o.color)}${inp('price', 'Precio', o.price, 'number')}`,
      preConfirm: () => {
        const g = (id) => document.getElementById('ed-' + id).value.trim()
        return { batch_id: g('batch'), name: g('name'), employee_name: g('emp'), size: g('size'), color: g('color'), price: Number(g('price')) }
      },
    })
    if (!r.isConfirmed) return
    const v = r.value
    if (!v.name || !v.size || !v.color || !(v.price >= 0)) return errorBox('Datos inválidos', 'Completa tipo de prenda, talla, color y precio.')
    if (v.price < Number(o.deposit)) return errorBox('Precio inválido', `El precio no puede ser menor a lo abonado (${money(o.deposit)}).`)
    const { error } = await supabase.from('orders').update({ ...v, paid: Number(o.deposit) >= v.price }).eq('id', o.id)
    if (error) return errorBox('No se pudo editar', error.message)
    aviso('success', 'Pedido actualizado'); onChange?.()
  }
  if (!orders.length) return <p className="py-8 text-center text-rose-800/60">Todavía no hay pedidos.</p>
  return (
    <div className="space-y-3">
      {orders.map((o) => (
        <AdminOrderCard key={o.id} o={o} showEmployee={showEmployee} onAddPayment={() => addPayment(o, onChange)} onToggle={() => toggleDelivered(o)} onEdit={editable ? () => edit(o) : null}
          onDelete={canDelete && !(lockPaused && o.batches?.paused) ? async () => (await confirmar('Se eliminará este pedido.', 'Sí, eliminar')) && onDelete(o.id) : null} />
      ))}
    </div>
  )
}

function PaymentCard({ p, admin, onVerify, onEdit, onDelete }) {
  const money = useMoney()
  const canEdit = admin || !p.verified
  return (
    <div className={`overflow-hidden rounded-2xl border bg-white shadow-sm ${p.verified ? 'border-green-200' : 'border-pink-100'}`}>
      <div className="flex items-start justify-between gap-3 p-4 pb-2">
        <div>
          <p className="text-lg font-bold leading-tight">{p.orders?.name}</p>
          {p.orders?.employee_name && <p className="mt-1 flex items-center gap-1 text-sm font-semibold text-rose-800/80"><FiUser />Cliente: {p.orders.employee_name}</p>}
        </div>
        <p className="text-xl font-bold text-pink-600">{money(p.amount)}</p>
      </div>
      <div className="flex flex-wrap gap-1.5 px-4 text-xs font-bold">
        <span className={`rounded-full px-2.5 py-1 ${p.verified ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>{p.verified ? '✓ Verificado' : 'No verificado'}</span>
        {p.orders?.batches?.name && <span className="rounded-full bg-rose-50 px-2.5 py-1 text-rose-700"><FiLayers className="mr-1 inline" />{p.orders.batches.name}</span>}
        {admin && p.profiles?.name && <span className="rounded-full bg-pink-100 px-2.5 py-1 text-pink-700"><FiUsers className="mr-1 inline" />{p.profiles.name}</span>}
      </div>
      <div className="mx-4 mt-3 grid grid-cols-2 gap-3 rounded-xl bg-pink-50/70 p-3">
        <div><p className="text-xs text-rose-800/60">Referencia</p><p className="break-all text-sm font-semibold">{p.reference}</p></div>
        <div><p className="flex items-center gap-1 text-xs text-rose-800/60"><FiCalendar />Fecha</p><p className="text-sm font-semibold">{fecha(p.created_at)}</p></div>
      </div>
      <div className="mt-4 flex gap-2 border-t border-pink-100 bg-pink-50/40 p-3">
        {admin && !p.verified && <button className="btn flex-1 !py-2 text-sm" onClick={onVerify}><FiCheckCircle className="mr-1 inline" />Verificar</button>}
        {!(admin && !p.verified) && <span className="flex-1" />}
        {canEdit && <>
          <button className="btn-soft" aria-label="Editar pago" onClick={onEdit}><FiEdit2 size={16} /></button>
          <button className="btn-soft" aria-label="Eliminar pago" onClick={onDelete}><FiTrash2 size={16} /></button>
        </>}
      </div>
    </div>
  )
}

function Payments({ userId, admin }) {
  const [orders, setOrders] = useState([])
  const [pays, setPays] = useState([])
  const [f, setF] = useState({ order_id: '', amount: '', reference: '' })
  const [cat, setCat] = useState('no')
  const [ready, setReady] = useState(false)
  const load = useCallback(async () => {
    const o = await supabase.from('orders').select('*').order('created_at', { ascending: false })
    const p = await supabase.from('payments').select('*, orders(name, employee_name, batches(name)), profiles(name)').order('created_at', { ascending: false })
    setOrders(o.data || []); setPays(p.data || []); setReady(true)
  }, [])
  useEffect(() => { load() }, [load])
  const mine = orders.filter((o) => !o.paid && o.employee_id === userId)
  const sel = orders.find((o) => o.id === f.order_id)
  const saving = useRef(false)
  const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault()
    if (saving.current) return
    saving.current = true; setBusy(true)
    try { await save() } finally { saving.current = false; setBusy(false) }
  }
  const save = async () => {
    const order = orders.find((o) => o.id === f.order_id)
    const amount = Number(f.amount)
    const pending = Number(order.price) - Number(order.deposit)
    if (pays.some((p) => p.order_id === order.id && p.reference.trim() === f.reference.trim()))
      return errorBox('Pago repetido', 'Ya registraste esa referencia en este pedido.')
    if (amount > pending + 0.001) return errorBox('Monto mayor al pendiente', `Solo quedan ${money(pending)} por pagar en este pedido.`)
    const { error } = await supabase.from('payments').insert({ order_id: order.id, employee_id: userId, reference: f.reference.trim(), amount })
    if (error) return errorBox('No se pudo registrar el pago', error.message)
    setF({ order_id: '', amount: '', reference: '' }); aviso('success', 'Pago registrado'); load()
  }
  const verify = async (p) => {
    if (!(await confirmar(`Referencia ${p.reference} por ${money(p.amount)}.`, 'Sí, verificar'))) return
    const { error } = await supabase.from('payments').update({ verified: true }).eq('id', p.id)
    if (error) return errorBox('No se pudo verificar', error.message)
    aviso('success', 'Pago verificado'); load()
  }
  const edit = async (p) => {
    const order = orders.find((o) => o.id === p.order_id)
    const r = await Swal.fire({
      title: 'Editar pago', showCancelButton: true, confirmButtonColor: PINK, confirmButtonText: 'Guardar', cancelButtonText: 'Cancelar',
      html: `<input id="sw-ref" class="swal2-input" placeholder="Referencia" value="${esc(p.reference)}"><input id="sw-amt" class="swal2-input" type="number" step="0.01" placeholder="Monto" value="${p.amount}">`,
      preConfirm: () => ({ reference: document.getElementById('sw-ref').value.trim(), amount: Number(document.getElementById('sw-amt').value) }),
    })
    if (!r.isConfirmed) return
    const { reference, amount } = r.value
    if (!reference || !(amount > 0)) return errorBox('Datos inválidos', 'Escribe una referencia y un monto mayor a 0.')
    const delta = amount - Number(p.amount)
    if (order && Number(order.deposit) + delta > Number(order.price) + 0.001)
      return errorBox('Monto mayor al pendiente', `El máximo para este pago es ${money(Number(order.price) - Number(order.deposit) + Number(p.amount))}.`)
    const { error } = await supabase.from('payments').update({ reference, amount }).eq('id', p.id)
    if (error) return errorBox('No se pudo editar', error.message)
    aviso('success', 'Pago actualizado'); load()
  }
  const del = async (p) => {
    if (!(await confirmar(`Se eliminará el pago ${p.reference} por ${money(p.amount)}.`, 'Sí, eliminar'))) return
    const { error } = await supabase.from('payments').delete().eq('id', p.id)
    if (error) return errorBox('No se pudo eliminar', error.message)
    aviso('success', 'Pago eliminado'); load()
  }
  const shown = pays.filter((p) => !!p.verified === (cat === 'si'))
  const nVer = pays.filter((p) => p.verified).length
  return (
    <>
      {!admin && (
        <form onSubmit={submit} className="card space-y-3">
          <h2 className="font-display text-lg font-bold">Registrar pago</h2>
          <select className="inp" value={f.order_id} onChange={(e) => setF({ ...f, order_id: e.target.value })} required>
            <option value="">Elige un pedido</option>
            {mine.map((o) => <option key={o.id} value={o.id}>{`${o.employee_name ? o.employee_name + ' · ' : ''}${o.name} · ${o.size} · ${o.color} · resta ${money(o.price - o.deposit)}`}</option>)}
          </select>
          {sel && (
            <div className="space-y-1 rounded-xl bg-pink-50 p-3 text-sm">
              <p className="text-base font-bold">{sel.name}</p>
              {sel.employee_name && <p className="flex items-center gap-1"><FiUser />Cliente: <b>{sel.employee_name}</b></p>}
              <p className="text-rose-800/80">Talla {sel.size} · {sel.color}</p>
              <p>Precio <b>{money(sel.price)}</b> · Abonado <b>{money(sel.deposit)}</b> · <b className="text-amber-700">Resta {money(sel.price - sel.deposit)}</b></p>
            </div>
          )}
          <input className="inp" type="number" step="0.01" min="0.01" max={sel ? Number(sel.price) - Number(sel.deposit) : undefined} placeholder={sel ? `Monto (máx. ${money(sel.price - sel.deposit)})` : 'Monto'} value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} required />
          <input className="inp" placeholder="Número de referencia" value={f.reference} onChange={(e) => setF({ ...f, reference: e.target.value })} required />
          <button className="btn w-full" disabled={busy}>{busy ? <ClipLoader color="#fff" size={18} /> : <><FiSave className="mr-1 inline" />Guardar pago</>}</button>
        </form>
      )}
      <div className="grid grid-cols-2 gap-2 rounded-xl bg-pink-100 p-1">
        {[['no', `No verificados (${pays.length - nVer})`, FiClock], ['si', `Verificados (${nVer})`, FiCheckCircle]].map(([k, l, Icon]) => (
          <button key={k} onClick={() => setCat(k)} className={`flex items-center justify-center gap-1 rounded-lg py-2 text-sm font-bold ${cat === k ? 'bg-white text-pink-600 shadow-sm' : 'text-rose-900/60'}`}><Icon />{l}</button>
        ))}
      </div>
      {!ready ? <Spinner size={28} /> : !shown.length && <p className="py-6 text-center text-rose-800/60">No hay pagos en esta categoría.</p>}
      {admin && ready && shown.length > 0 && (
        <p className="px-1 text-sm font-semibold text-rose-800/70">
          {shown.length} pagos · {cat === 'si' ? 'Verificado' : 'Por verificar'}: <b className="text-pink-600">{money(shown.reduce((t, p) => t + Number(p.amount), 0))}</b>
        </p>
      )}
      {shown.map((p) => (
        <PaymentCard key={p.id} p={p} admin={admin} onVerify={() => verify(p)} onEdit={() => edit(p)} onDelete={() => del(p)} />
      ))}
    </>
  )
}

const hoy = () => new Date().toLocaleDateString('en-CA')
const activeEvent = (evs) => evs.find((e) => e.start_date <= hoy() && hoy() <= e.end_date) || null
const evStatus = (e) => hoy() < e.start_date ? ['Próximo', 'bg-amber-100 text-amber-700'] : hoy() > e.end_date ? ['Finalizado', 'bg-slate-100 text-slate-600'] : ['Activo', 'bg-green-100 text-green-700']
const NoEvent = ({ children }) => <div className="card text-center text-sm font-semibold text-rose-800/70"><FiAward className="mx-auto mb-2 text-3xl text-pink-300" />{children}</div>
const rango = (e) => `${fecha(e.start_date + 'T12:00')} – ${fecha(e.end_date + 'T12:00')}`

function useEvents() {
  const [events, setEvents] = useState([])
  const load = useCallback(async () => {
    const { data } = await supabase.from('events').select('*').order('start_date', { ascending: false })
    setEvents(data || [])
  }, [])
  useEffect(() => { load() }, [load])
  return [events, load]
}

function Dashboard({ orders }) {
  const money = useMoney()
  const t = totals(orders)
  const pct = t.total ? Math.round((t.paid / t.total) * 100) : 0
  return (
    <div className="space-y-3">
      <div className="rounded-2xl bg-gradient-to-br from-pink-500 to-rose-600 p-5 text-white shadow-md">
        <p className="flex items-center gap-2 text-sm font-semibold opacity-90"><FiShoppingBag />Pedidos de todas las vendedoras</p>
        <p className="font-display text-5xl font-bold">{t.count}</p>
        <p className="mt-1 text-sm opacity-90">Total vendido: <b className="text-lg">{money(t.total)}</b></p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="card border-green-100 bg-green-50">
          <p className="flex items-center gap-1 text-sm font-semibold text-green-700"><FiCheckCircle />Pagado</p>
          <p className="text-2xl font-bold text-green-700">{money(t.paid)}</p>
        </div>
        <div className="card border-amber-100 bg-amber-50">
          <p className="flex items-center gap-1 text-sm font-semibold text-amber-700"><FiClock />Pendiente</p>
          <p className="text-2xl font-bold text-amber-700">{money(t.pending)}</p>
        </div>
      </div>
      <div className="card">
        <div className="mb-2 flex justify-between text-sm font-semibold"><span>Cobrado</span><span className="text-pink-600">{pct}%</span></div>
        <div className="h-3 overflow-hidden rounded-full bg-pink-100"><div className="h-full rounded-full bg-pink-500" style={{ width: pct + '%' }} /></div>
      </div>
    </div>
  )
}

function Ranking({ ev, myId }) {
  const [rows, setRows] = useState(null)
  useEffect(() => {
    setRows(null)
    supabase.rpc('ranking', { d1: ev?.start_date || null, d2: ev?.end_date || null }).then(({ data }) => setRows(data || []))
  }, [ev?.id])
  const colors = ['bg-yellow-400 text-yellow-900', 'bg-slate-300 text-slate-800', 'bg-orange-300 text-orange-900']
  return (
    <div className="card space-y-2">
      <h2 className="flex items-center gap-2 font-display text-lg font-bold"><FiAward className="text-pink-600" />Top 10 · {ev ? ev.title : 'Ventas generales'}</h2>
      {rows === null && <Spinner size={28} />}
      {rows?.length === 0 && <p className="text-sm text-rose-800/60">Sin vendedoras todavía.</p>}
      {rows?.map((r, i) => (
        <div key={r.employee_id} className={`flex items-center gap-3 rounded-xl p-2 ${i === 0 && r.total > 0 ? 'bg-pink-50 ring-1 ring-pink-300' : ''}`}>
          <span className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold ${colors[i] || 'bg-pink-100 text-pink-700'}`}>{i + 1}</span>
          <div className="flex-1">
            <p className="font-bold leading-tight">{r.name}{r.employee_id === myId && <span className="ml-1 text-xs text-pink-600">(tú)</span>}</p>
            {i === 0 && r.orders_count > 0 && <p className="text-xs font-bold text-pink-600">¡Va ganando!</p>}
          </div>
          <b className="text-pink-700">{r.orders_count} <span className="text-xs font-normal">pedidos</span></b>
        </div>
      ))}
    </div>
  )
}

function EventPicker({ events }) {
  return events.map((e) => (
    <div key={e.id} className="card">
      <div className="flex items-center justify-between gap-2">
        <p className="font-bold">{e.title}</p>
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${evStatus(e)[1]}`}>{evStatus(e)[0]}</span>
      </div>
      <p className="flex items-center gap-1 text-sm text-rose-800/70"><FiCalendar />{rango(e)}</p>
    </div>
  ))
}

function EmployeeEvents({ myId }) {
  const [events] = useEvents()
  const ev = activeEvent(events)
  return (
    <>
      {ev ? <Ranking ev={ev} myId={myId} /> : <NoEvent>No hay un evento activo en este momento. El top aparecerá cuando empiece el próximo evento.</NoEvent>}
      <h2 className="font-display text-lg font-bold">Eventos</h2>
      {!events.length && <p className="py-4 text-center text-rose-800/60">Aún no hay eventos.</p>}
      <EventPicker events={events} />
    </>
  )
}

function Events() {
  const [events, load] = useEvents()
  const empty = { id: null, title: '', start_date: '', end_date: '' }
  const [f, setF] = useState(empty)
  const [sel, setSel] = useState(null)
  const ev = events.find((e) => e.id === sel) || activeEvent(events)
  const save = async (e) => {
    e.preventDefault()
    if (f.end_date < f.start_date) return errorBox('Fechas inválidas', 'La fecha "hasta" no puede ser anterior a "desde".')
    const row = { title: f.title, start_date: f.start_date, end_date: f.end_date }
    const { error } = f.id ? await supabase.from('events').update(row).eq('id', f.id) : await supabase.from('events').insert(row)
    if (error) return errorBox('No se pudo guardar', error.message)
    setF(empty); aviso('success', f.id ? 'Evento actualizado' : 'Evento creado'); load()
  }
  const del = async (x) => {
    if (!(await confirmar(`Se eliminará el evento "${x.title}".`, 'Sí, eliminar'))) return
    await supabase.from('events').delete().eq('id', x.id); load()
  }
  return (
    <>
      <form onSubmit={save} className="card space-y-3">
        <h2 className="flex items-center gap-2 font-display text-lg font-bold"><FiCalendar className="text-pink-600" />{f.id ? 'Editar evento' : 'Nuevo evento'}</h2>
        <input className="inp" placeholder="Título del evento" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} required />
        <div className="grid grid-cols-2 gap-3">
          <label className="text-xs font-semibold text-rose-800/70">Desde
            <input className="inp mt-1" type="date" value={f.start_date} onChange={(e) => setF({ ...f, start_date: e.target.value })} required /></label>
          <label className="text-xs font-semibold text-rose-800/70">Hasta
            <input className="inp mt-1" type="date" min={f.start_date} value={f.end_date} onChange={(e) => setF({ ...f, end_date: e.target.value })} required /></label>
        </div>
        <div className="flex gap-2">
          <button className="btn flex-1"><FiSave className="mr-1 inline" />{f.id ? 'Guardar cambios' : 'Crear evento'}</button>
          {f.id && <button type="button" className="btn-soft" onClick={() => setF(empty)}>Cancelar</button>}
        </div>
      </form>
      <h2 className="font-display text-lg font-bold">Eventos</h2>
      {!events.length && <p className="py-4 text-center text-rose-800/60">Aún no hay eventos.</p>}
      {events.map((x) => (
        <div key={x.id} className={`card flex items-center gap-2 ${ev?.id === x.id ? 'ring-2 ring-pink-400' : ''}`}>
          <button className="flex-1 text-left" onClick={() => setSel(x.id)}>
            <p className="font-bold">{x.title}<span className={`ml-2 rounded-full px-2 py-0.5 text-xs font-bold ${evStatus(x)[1]}`}>{evStatus(x)[0]}</span></p>
            <p className="flex items-center gap-1 text-sm text-rose-800/70"><FiCalendar />{rango(x)}</p>
          </button>
          <button className="btn-soft" aria-label="Editar" onClick={() => setF({ id: x.id, title: x.title, start_date: x.start_date, end_date: x.end_date })}><FiEdit2 size={16} /></button>
          <button className="btn-soft" aria-label="Eliminar" onClick={() => del(x)}><FiTrash2 size={16} /></button>
        </div>
      ))}
      {ev ? <Ranking ev={ev} /> : <NoEvent>No hay un evento activo, por eso no se muestra el top. Toca un evento de la lista para ver sus resultados.</NoEvent>}
    </>
  )
}

function Employee({ profile, onRefresh }) {
  const editProfile = async () => {
    const r = await Swal.fire({
      title: 'Mi perfil', showCancelButton: true, confirmButtonColor: PINK, confirmButtonText: 'Guardar', cancelButtonText: 'Cancelar',
      html: `<input id="pf-name" class="swal2-input" placeholder="Nombre" value="${esc(profile.name)}"><input id="pf-mail" class="swal2-input" type="email" placeholder="Correo" value="${esc(profile.email)}"><input id="pf-pass" class="swal2-input" type="password" placeholder="Nueva contraseña (opcional)">`,
      preConfirm: () => ({ name: document.getElementById('pf-name').value.trim(), email: document.getElementById('pf-mail').value.trim(), password: document.getElementById('pf-pass').value }),
    })
    if (!r.isConfirmed) return
    const { name, email, password } = r.value
    if (!name || !email) return errorBox('Faltan datos', 'Escribe tu nombre y tu correo.')
    if (password && password.length < 6) return errorBox('Contraseña muy corta', 'Debe tener mínimo 6 caracteres.')
    const attrs = {}
    if (email !== profile.email) attrs.email = email
    if (password) attrs.password = password
    if (Object.keys(attrs).length) {
      const { error } = await supabase.auth.updateUser(attrs)
      if (error) return errorBox('No se pudo actualizar', error.message)
    }
    const { error } = await supabase.rpc('update_my_profile', { new_name: name, new_email: email })
    if (error) return errorBox('No se pudo actualizar', error.message)
    aviso('success', 'Perfil actualizado'); onRefresh()
  }
  const [tab, setTab] = useState('orders')
  const [orders, setOrders] = useState([])
  const [open, reloadSettings] = useSettings()
  const [batches, setBatches] = useState([])
  const [canOrder, setCanOrder] = useState(true)
  const [loaded, setLoaded] = useState(false)
  const [selBatch, setSelBatch] = useState(null)
  const load = useCallback(async () => {
    const { data } = await supabase.from('orders').select('*, batches(name, paused), payments(*)').eq('employee_id', profile.id).order('created_at', { ascending: false })
    const b = await supabase.from('batches').select('*').order('created_at', { ascending: false })
    const me = await supabase.from('profiles').select('can_order').eq('id', profile.id).single()
    setOrders(data || []); setBatches(b.data || []); setCanOrder(me.data?.can_order !== false); reloadSettings(); setLoaded(true)
  }, [profile.id, reloadSettings])
  useEffect(() => { load() }, [load, tab])
  const active = batches.filter((b) => !b.paused)
  const block = !open ? 'Encargos pausados: no puedes subir ni eliminar pedidos por ahora.'
    : !canOrder ? 'La administradora pausó tu opción de subir pedidos.'
    : !active.length ? 'No hay lotes activos por ahora.' : null
  const del = async (id) => {
    const { error } = await supabase.from('orders').delete().eq('id', id)
    if (error) errorBox('No se pudo eliminar', 'Los encargos o este lote están pausados.')
    load()
  }
  return (
    <Shell profile={profile} tabs={[['orders', 'Pedidos', FiPackage], ['pays', 'Pagos', FiCreditCard], ['events', 'Eventos', FiAward]]} tab={tab} setTab={setTab} onProfile={editProfile} loading={!loaded}>
      {tab === 'orders' ? (
        <>
          {selBatch ? null : !block ? <OrderForm userId={profile.id} batches={active} onDone={load} /> : (
            <div className="card border-amber-200 bg-amber-50 text-center font-semibold text-amber-800">
              <FiPause className="mr-1 inline" />{block}
            </div>
          )}
          <HomeLotes orders={orders} batches={batches} onDelete={del} onChange={load} sel={selBatch} setSel={setSelBatch} admin={false} canDelete={open} lockPaused />
        </>
      ) : tab === 'pays' ? <Payments userId={profile.id} /> : <EmployeeEvents myId={profile.id} />}
    </Shell>
  )
}

function Employees({ orders, batches, reload }) {
  const [list, setList] = useState([])
  const [sel, setSel] = useState(null)
  const [selB, setSelB] = useState(null)
  const [f, setF] = useState({ name: '', email: '', phone: '', address: '', password: '' })
  const load = useCallback(async () => {
    const { data } = await supabase.from('profiles').select('*').eq('role', 'employee').order('name')
    setList(data || [])
  }, [])
  useEffect(() => { load() }, [load])
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const add = async (e) => {
    e.preventDefault()
    const { data, error } = await tempClient().auth.signUp({ email: f.email, password: f.password })
    if (error || !data.user) return errorBox('No se pudo crear el usuario', error?.message)
    const { error: e2 } = await supabase.from('profiles').insert({ id: data.user.id, name: f.name, email: f.email, phone: f.phone, address: f.address.trim(), role: 'employee' })
    if (e2) return errorBox('Falló el perfil', e2.message)
    setF({ name: '', email: '', phone: '', address: '', password: '' }); aviso('success', 'Empleada registrada'); load()
  }
  const remove = async (p) => {
    if (!(await confirmar(`Se eliminará a ${p.name} y todos sus pedidos.`, 'Sí, eliminar'))) return
    const { error } = await supabase.rpc('delete_employee', { uid: p.id })
    if (error) return errorBox('No se pudo eliminar', error.message)
    setSel(null); aviso('success', 'Empleada eliminada'); load(); reload()
  }
  const editSeller = async (p) => {
    const r = await Swal.fire({
      title: 'Editar vendedora', showCancelButton: true, confirmButtonColor: PINK, confirmButtonText: 'Guardar', cancelButtonText: 'Cancelar',
      html: `<input id="es-name" class="swal2-input" placeholder="Nombre" value="${esc(p.name)}"><input id="es-phone" class="swal2-input" placeholder="Teléfono" value="${esc(p.phone)}"><input id="es-addr" class="swal2-input" placeholder="Dirección" value="${esc(p.address)}"><input id="es-pass" class="swal2-input" type="password" placeholder="Nueva contraseña (opcional)">`,
      preConfirm: () => ({ name: document.getElementById('es-name').value.trim(), phone: document.getElementById('es-phone').value.trim(), address: document.getElementById('es-addr').value.trim(), password: document.getElementById('es-pass').value }),
    })
    if (!r.isConfirmed) return
    const { password, ...data } = r.value
    if (!data.name) return errorBox('Falta el nombre', 'Escribe el nombre de la vendedora.')
    if (password && password.length < 6) return errorBox('Contraseña muy corta', 'Debe tener mínimo 6 caracteres.')
    const { error } = await supabase.from('profiles').update(data).eq('id', p.id)
    if (error) return errorBox('No se pudo editar', error.message)
    if (password) {
      const { error: e2 } = await supabase.rpc('admin_set_password', { uid: p.id, new_password: password })
      if (e2) return errorBox('Se guardaron los datos, pero no la contraseña', e2.message)
    }
    aviso('success', password ? 'Vendedora y contraseña actualizadas' : 'Vendedora actualizada'); load()
  }
  const delOrder = async (id) => { await supabase.from('orders').delete().eq('id', id); reload() }

  const p = list.find((x) => x.id === sel)
  if (p) {
    const mine = orders.filter((o) => o.employee_id === p.id)
    return (
      <>
        <button className="btn-soft" onClick={() => { setSel(null); setSelB(null) }}><FiChevronLeft className="mr-1 inline" />Volver</button>
        <div className="card space-y-3">
          <h2 className="font-display text-xl font-bold">{p.name}</h2>
          <p className="flex items-center gap-2 text-sm"><FiMail />{p.email}</p>
          <p className="flex items-center gap-2 text-sm"><FiPhone />{p.phone || 'Sin teléfono'}</p>
          <p className="flex items-center gap-2 text-sm"><FiMapPin />{p.address || 'Sin dirección'}</p>
          <Stats t={totals(mine)} />
          <div className="flex gap-2">
            <button className="btn-soft" onClick={() => editSeller(p)}><FiEdit2 className="mr-1 inline" />Editar vendedora</button>
            <button className="btn-soft" onClick={() => remove(p)}><FiTrash2 className="mr-1 inline" />Eliminar</button>
          </div>
        </div>
        <HomeLotes orders={mine} batches={batches} onDelete={delOrder} onChange={reload} sel={selB} setSel={setSelB} hideSeller back="Volver a los lotes" />
      </>
    )
  }
  return (
    <>
      <form onSubmit={add} className="card space-y-3">
        <h2 className="font-display text-lg font-bold">Registrar empleada</h2>
        <input className="inp" placeholder="Nombre" value={f.name} onChange={set('name')} required />
        <input className="inp" type="email" placeholder="Correo" value={f.email} onChange={set('email')} required />
        <input className="inp" type="tel" placeholder="Teléfono" value={f.phone} onChange={set('phone')} />
        <input className="inp" placeholder="Dirección" value={f.address} onChange={set('address')} />
        <input className="inp" type="text" minLength={6} placeholder="Contraseña (mín. 6)" value={f.password} onChange={set('password')} required />
        <button className="btn w-full"><FiUserPlus className="mr-1 inline" />Registrar</button>
      </form>
      <h2 className="font-display text-lg font-bold">Empleadas ({list.length})</h2>
      {list.map((x) => {
        const t = totals(orders.filter((o) => o.employee_id === x.id))
        return (
          <button key={x.id} className="w-full overflow-hidden rounded-2xl border border-pink-100 bg-white text-left shadow-sm active:scale-[.99]" onClick={() => setSel(x.id)}>
            <div className="flex items-center justify-between bg-gradient-to-r from-pink-500 to-rose-500 px-4 py-3 text-white">
              <span className="flex items-center gap-2 font-bold"><FiLayers />{x.name}{x.paused && <span className="rounded-full bg-white/90 px-2 py-0.5 text-xs font-bold text-amber-700">Pausado</span>}</span>
              <span className="rounded-full bg-white/25 px-3 py-1 text-sm font-bold">{t.count} pedidos</span>
            </div>
            <div className="space-y-3 p-4">
              <Stats t={t} />
              {x.delivery_date && <p className="flex items-center gap-1 text-sm font-semibold text-pink-700"><FiCalendar />Entrega estimada: {fecha(x.delivery_date + 'T12:00')}</p>}
              <p className="flex items-center justify-between text-xs font-semibold text-rose-800/70">
                <span><FiTruck className="mr-1 inline" />{t.delivered} entregados · {t.count - t.delivered} sin entregar</span>
                <span className="text-pink-600">Ver pedidos ›</span>
              </p>
            </div>
          </button>
        )
      })}
    </>
  )
}

function Batches({ orders, reload }) {
  const [batches, setBatches] = useState([])
  const [team, setTeam] = useState([])
  const [name, setName] = useState('')
  const [date, setDate] = useState('')
  const load = useCallback(async () => {
    const b = await supabase.from('batches').select('*').order('created_at', { ascending: false })
    const t = await supabase.from('profiles').select('id, name, can_order').eq('role', 'employee').order('name')
    setBatches(b.data || []); setTeam(t.data || [])
  }, [])
  useEffect(() => { load() }, [load])
  const create = async (e) => {
    e.preventDefault()
    const { error } = await supabase.from('batches').insert({ name: name.trim(), delivery_date: date || null })
    if (error) return errorBox('No se pudo crear el lote', error.message)
    setName(''); setDate(''); aviso('success', 'Lote creado'); load()
  }
  const toggleBatch = async (b) => {
    const text = b.paused ? 'Las vendedoras podrán subir pedidos a este lote.' : 'Las vendedoras no podrán subir ni eliminar pedidos de este lote.'
    if (!(await confirmar(text, b.paused ? 'Sí, reanudar' : 'Sí, pausar'))) return
    await supabase.from('batches').update({ paused: !b.paused }).eq('id', b.id)
    aviso('success', b.paused ? 'Lote reanudado' : 'Lote pausado'); load()
  }
  const delBatch = async (b, count) => {
    const text = count
      ? `Se eliminará "${b.name}" y sus ${count} pedidos (con sus pagos). Esta acción no se puede deshacer.`
      : `Se eliminará "${b.name}".`
    if (!(await confirmar(text, 'Sí, eliminar'))) return
    const { error } = await supabase.from('batches').delete().eq('id', b.id)
    if (error) return errorBox('No se pudo eliminar el lote', error.message)
    aviso('success', 'Lote eliminado'); load(); reload()
  }
  const editBatch = async (b) => {
    const r = await Swal.fire({
      title: 'Editar lote', showCancelButton: true, confirmButtonColor: PINK, confirmButtonText: 'Guardar', cancelButtonText: 'Cancelar',
      html: `<input id="eb-name" class="swal2-input" placeholder="Nombre" value="${esc(b.name)}"><label style="font-size:13px">Fecha de entrega estimada</label><input id="eb-date" class="swal2-input" type="date" value="${b.delivery_date || ''}">`,
      preConfirm: () => ({ name: document.getElementById('eb-name').value.trim(), delivery_date: document.getElementById('eb-date').value || null }),
    })
    if (!r.isConfirmed) return
    if (!r.value.name) return errorBox('Falta el nombre', 'Escribe el nombre del lote.')
    const { error } = await supabase.from('batches').update(r.value).eq('id', b.id)
    if (error) return errorBox('No se pudo editar', error.message)
    aviso('success', 'Lote actualizado'); load(); reload()
  }
  const toggleSeller = async (p) => {
    const text = p.can_order ? `${p.name} no podrá subir pedidos nuevos.` : `${p.name} podrá subir pedidos de nuevo.`
    if (!(await confirmar(text, p.can_order ? 'Sí, pausar' : 'Sí, reanudar'))) return
    await supabase.from('profiles').update({ can_order: !p.can_order }).eq('id', p.id)
    aviso('success', p.can_order ? 'Vendedora pausada' : 'Vendedora reanudada'); load()
  }
  return (
    <>
      <form onSubmit={create} className="card space-y-3">
        <h2 className="flex items-center gap-2 font-display text-lg font-bold"><FiLayers className="text-pink-600" />Nuevo lote</h2>
        <input className="inp" placeholder="Nombre del lote (ej. Lote 4)" value={name} onChange={(e) => setName(e.target.value)} required />
        <label className="block text-xs font-semibold text-rose-800/70">Fecha de entrega estimada
          <input className="inp mt-1" type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label>
        <button className="btn w-full"><FiPlus className="mr-1 inline" />Crear lote</button>
      </form>
      <h2 className="font-display text-lg font-bold">Lotes</h2>
      {!batches.length && <p className="py-4 text-center text-rose-800/60">Aún no hay lotes.</p>}
      {batches.map((b) => {
        const t = totals(orders.filter((o) => o.batch_id === b.id))
        return (
          <div key={b.id} className="card space-y-3">
            <div className="flex items-center justify-between">
              <p className="font-bold">{b.name}</p>
              <span className={`rounded-full px-3 py-1 text-xs font-bold ${b.paused ? 'bg-amber-100 text-amber-700' : 'bg-green-100 text-green-700'}`}>{b.paused ? 'Pausado' : 'Activo'}</span>
            </div>
            <p className="text-sm text-rose-800/80"><b>{t.count}</b> pedidos · Total <b>{money(t.total)}</b></p>
            {b.delivery_date && <p className="flex items-center gap-1 text-sm font-semibold text-pink-700"><FiCalendar />Entrega estimada: {fecha(b.delivery_date + 'T12:00')}</p>}
            <div className="flex gap-2">
              <button className="btn-soft" onClick={() => toggleBatch(b)}>
                {b.paused ? <FiPlay className="mr-1 inline" /> : <FiPause className="mr-1 inline" />}{b.paused ? 'Reanudar lote' : 'Pausar lote'}
              </button>
              <button className="btn-soft" aria-label="Editar lote" onClick={() => editBatch(b)}><FiEdit2 size={16} /></button>
              <button className="btn-soft" aria-label="Eliminar lote" onClick={() => delBatch(b, t.count)}><FiTrash2 size={16} /></button>
            </div>
          </div>
        )
      })}
      <h2 className="font-display text-lg font-bold">Subir pedidos por vendedora</h2>
      {team.map((p) => (
        <div key={p.id} className="card flex items-center justify-between gap-2">
          <div>
            <p className="font-bold">{p.name}</p>
            <p className={`text-xs font-bold ${p.can_order ? 'text-green-600' : 'text-amber-600'}`}>{p.can_order ? 'Puede subir pedidos' : 'Pausada'}</p>
          </div>
          <button className="btn-soft" onClick={() => toggleSeller(p)}>
            {p.can_order ? <FiPause className="mr-1 inline" /> : <FiPlay className="mr-1 inline" />}{p.can_order ? 'Pausar' : 'Reanudar'}
          </button>
        </div>
      ))}
    </>
  )
}

function HomeLotes({ orders, batches, onDelete, onChange, sel, setSel, admin = true, hideSeller = false, back = 'Volver', canDelete = true, lockPaused = false }) {
  const money = useMoney()
  const b = batches.find((x) => x.id === sel)
  if (b) {
    const list = orders.filter((o) => o.batch_id === b.id)
    const groups = {}
    list.forEach((o) => {
      const k = [o.name, o.size, o.color].map((v) => v.trim().toLowerCase()).join('|')
      ;(groups[k] ||= { o, qty: 0 }).qty++
    })
    const rows = Object.values(groups).sort((a, c) => c.qty - a.qty)
    const copy = async () => {
      await navigator.clipboard.writeText(`${b.name}\n` + rows.map((r) => `${r.qty} x ${r.o.name} - Talla ${r.o.size} - ${r.o.color}`).join('\n'))
      aviso('success', 'Resumen copiado')
    }
    return (
      <>
        <button className="btn-soft" onClick={() => setSel(null)}><FiChevronLeft className="mr-1 inline" />{back}</button>
        <div className="card space-y-3">
          <h2 className="font-display text-xl font-bold">{b.name}</h2>
          {b.delivery_date && <p className="flex items-center gap-1 text-sm font-semibold text-pink-700"><FiCalendar />Entrega estimada: {fecha(b.delivery_date + 'T12:00')}</p>}
          <Stats t={totals(list)} />
        </div>
        {admin && !hideSeller && <div className="card space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold"><FiList className="text-pink-600" />Resumen para pedir</h2>
            {rows.length > 0 && <button className="btn-soft" onClick={copy}><FiCopy className="mr-1 inline" />Copiar</button>}
          </div>
          {!rows.length && <p className="text-sm text-rose-800/60">Este lote no tiene pedidos.</p>}
          {rows.map((r) => (
            <div key={r.o.id} className="flex items-center gap-3 rounded-xl bg-pink-50 p-2">
              <span className="min-w-12 rounded-lg bg-pink-600 px-2 py-1 text-center text-sm font-bold text-white">{r.qty}×</span>
              <span className="text-sm font-semibold">{r.o.name} · Talla {r.o.size} · {r.o.color}</span>
            </div>
          ))}
        </div>}
        <h2 className="font-display text-lg font-bold">Todos los pedidos ({list.length})</h2>
        <OrderList orders={list} showEmployee={admin && !hideSeller} onDelete={onDelete} onChange={onChange} canDelete={canDelete} lockPaused={lockPaused} editable={admin} batches={batches} />
      </>
    )
  }
  return (
    <>
      <h2 className="font-display text-lg font-bold">Pedidos por lote</h2>
      {!batches.length && <p className="py-4 text-center text-rose-800/60">Aún no hay lotes.</p>}
      {batches.map((x) => {
        const t = totals(orders.filter((o) => o.batch_id === x.id))
        return (
          <button key={x.id} className="card w-full space-y-3 text-left" onClick={() => setSel(x.id)}>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 font-bold"><FiLayers className="text-pink-600" />{x.name}{x.paused && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-700">Pausado</span>}</span>
              <span className="rounded-full bg-pink-100 px-3 py-1 text-sm font-bold text-pink-700">{t.count} pedidos</span>
            </div>
            <Stats t={t} />
            {x.delivery_date && <p className="flex items-center gap-1 text-sm font-semibold text-pink-700"><FiCalendar />Entrega estimada: {fecha(x.delivery_date + 'T12:00')}</p>}
            <p className="text-xs font-semibold text-rose-800/70"><FiTruck className="mr-1 inline" />{t.delivered} entregados · {t.count - t.delivered} sin entregar</p>
          </button>
        )
      })}
    </>
  )
}

function useDesktop() {
  const q = '(min-width: 1024px)'
  const [d, setD] = useState(() => window.matchMedia(q).matches)
  useEffect(() => {
    const m = window.matchMedia(q), f = () => setD(m.matches)
    m.addEventListener('change', f)
    return () => m.removeEventListener('change', f)
  }, [])
  return d
}

Chart.defaults.font.family = 'Nunito, system-ui, sans-serif'

function ChartCanvas({ type, data, options }) {
  const ref = useRef(null)
  useEffect(() => {
    const c = new Chart(ref.current, { type, data, options: { responsive: true, maintainAspectRatio: false, ...options } })
    return () => c.destroy()
  }, [type, JSON.stringify(data)])
  return <div className="relative h-72"><canvas ref={ref} /></div>
}

const keyOf = (d, g) => {
  if (g === 'month') return d.toLocaleDateString('en-CA').slice(0, 7)
  const x = new Date(d)
  if (g === 'week') x.setDate(x.getDate() - ((x.getDay() + 6) % 7))
  return x.toLocaleDateString('en-CA')
}

function SellerSales({ orders }) {
  const today = hoy()
  const first = today.slice(0, 8) + '01'
  const [from, setFrom] = useState(first)
  const [to, setTo] = useState(today)
  const lastDays = (d) => { const x = new Date(); x.setDate(x.getDate() - d); setFrom(x.toLocaleDateString('en-CA')); setTo(today) }
  const list = orders.filter((o) => { const d = keyOf(new Date(o.created_at), 'day'); return (!from || d >= from) && (!to || d <= to) })
  const by = {}
  list.forEach((o) => {
    const r = (by[o.employee_id] ||= { name: o.profiles?.name || '—', count: 0, total: 0, paid: 0, delivered: 0 })
    r.count++; r.total += Number(o.price); r.paid += Number(o.deposit); if (o.delivered) r.delivered++
  })
  const rows = Object.values(by).sort((a, b) => b.total - a.total || b.count - a.count)
  const sum = rows.reduce((s, r) => ({ count: s.count + r.count, total: s.total + r.total, paid: s.paid + r.paid, delivered: s.delivered + r.delivered }), { count: 0, total: 0, paid: 0, delivered: 0 })
  const quick = [['Hoy', () => lastDays(0)], ['7 días', () => lastDays(6)], ['Este mes', () => { setFrom(first); setTo(today) }], ['Todo', () => { setFrom(''); setTo('') }]]
  return (
    <div className="card space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h3 className="flex items-center gap-2 font-display text-xl font-bold"><FiUsers className="text-pink-600" />Ventas por vendedora</h3>
        <div className="flex flex-wrap items-end gap-2">
          <label className="text-xs font-semibold text-rose-800/70">Desde<input className="inp mt-1 !py-1.5" type="date" max={to || undefined} value={from} onChange={(e) => setFrom(e.target.value)} /></label>
          <label className="text-xs font-semibold text-rose-800/70">Hasta<input className="inp mt-1 !py-1.5" type="date" min={from || undefined} value={to} onChange={(e) => setTo(e.target.value)} /></label>
          {quick.map(([l, fn]) => <button key={l} className="btn-soft" onClick={fn}>{l}</button>)}
        </div>
      </div>
      {!rows.length ? <p className="py-8 text-center text-rose-800/60">No hay ventas en este rango de fechas.</p> : (
        <div className="grid grid-cols-2 gap-6">
          <ChartCanvas type="bar" data={{ labels: rows.map((r) => r.name), datasets: [{ label: 'Vendido ($)', data: rows.map((r) => r.total), backgroundColor: '#f472b6', borderRadius: 6 }] }}
            options={{ indexAxis: 'y', plugins: { legend: { display: false } }, scales: { x: { beginAtZero: true, ticks: { callback: (v) => '$' + v } } } }} />
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="border-b border-pink-100 text-left text-xs text-rose-800/70">
                {['Vendedora', 'Pedidos', 'Vendido', 'Cobrado', 'Pendiente', 'Entregados', 'Pago est.'].map((h, i) => <th key={h} className={`py-2 ${i ? 'text-right' : ''}`}>{h}</th>)}
              </tr></thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={r.name + i} className="border-b border-pink-50">
                    <td className="py-2 font-bold">{i + 1}. {r.name}</td>
                    <td className="text-right">{r.count}</td>
                    <td className="text-right font-bold text-pink-600">{money(r.total)}</td>
                    <td className="text-right text-green-700">{money(r.paid)}</td>
                    <td className="text-right text-amber-700">{money(r.total - r.paid)}</td>
                    <td className="text-right">{r.delivered}/{r.count}</td>
                    <td className="text-right">{money(r.total * (PAY / TICKET))}</td>
                  </tr>
                ))}
                <tr className="font-bold">
                  <td className="py-2">Total</td><td className="text-right">{sum.count}</td>
                  <td className="text-right text-pink-600">{money(sum.total)}</td><td className="text-right text-green-700">{money(sum.paid)}</td>
                  <td className="text-right text-amber-700">{money(sum.total - sum.paid)}</td><td className="text-right">{sum.delivered}/{sum.count}</td>
                  <td className="text-right">{money(sum.total * (PAY / TICKET))}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}

function Statistics({ orders }) {
  const [g, setG] = useState('day')
  const now = new Date()
  const buckets = []
  if (g === 'day') for (let i = 29; i >= 0; i--) { const d = new Date(now); d.setDate(now.getDate() - i); buckets.push(keyOf(d, 'day')) }
  if (g === 'week') for (let i = 11; i >= 0; i--) { const d = new Date(now); d.setDate(now.getDate() - i * 7); buckets.push(keyOf(d, 'week')) }
  if (g === 'month') for (let i = 11; i >= 0; i--) buckets.push(keyOf(new Date(now.getFullYear(), now.getMonth() - i, 1), 'month'))
  const label = (k) => g === 'month'
    ? new Date(k + '-01T12:00').toLocaleDateString('es', { month: 'short', year: '2-digit' })
    : (g === 'week' ? 'Sem ' : '') + new Date(k + 'T12:00').toLocaleDateString('es', { day: '2-digit', month: 'short' })

  const set = new Set(buckets)
  const list = orders.filter((o) => set.has(keyOf(new Date(o.created_at), g)))
  const sales = Object.fromEntries(buckets.map((k) => [k, { total: 0, count: 0 }]))
  list.forEach((o) => { const b = sales[keyOf(new Date(o.created_at), g)]; b.total += Number(o.price); b.count++ })

  const t = totals(list)
  const kpis = [['Total vendido', money(t.total), FiShoppingBag], ['Pedidos', t.count, FiPackage], ['Ticket promedio', money(t.count ? t.total / t.count : 0), FiList], ['Cobrado', money(t.paid), FiCheckCircle]]

  const prod = {}
  list.forEach((o) => {
    const k = o.name.trim().toLowerCase()
    ;(prod[k] ||= { name: o.name.trim(), qty: 0, total: 0 }).qty++
    prod[k].total += Number(o.price)
  })
  const top = Object.values(prod).sort((a, b) => b.qty - a.qty || b.total - a.total).slice(0, 10)

  const gain = t.total * (GAIN / TICKET), pay = t.total * (PAY / TICKET)
  const profit = [
    ['Mis ganancias estimadas', gain, FiTrendingUp, 'text-green-600'],
    ['Pago estimado a vendedoras', pay, FiUsers, 'text-amber-600'],
  ]
  const periods = [['day', 'Día', 'Últimos 30 días'], ['week', 'Semana', 'Últimas 12 semanas'], ['month', 'Mes', 'Últimos 12 meses']]
  return (
    <>
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-display text-2xl font-bold"><FiBarChart2 className="text-pink-600" />Estadísticas de ventas</h2>
        <div className="flex gap-1 rounded-xl bg-pink-100 p-1">
          {periods.map(([k, l]) => (
            <button key={k} onClick={() => setG(k)} className={`rounded-lg px-4 py-2 text-sm font-bold ${g === k ? 'bg-white text-pink-600 shadow-sm' : 'text-rose-900/60'}`}>{l}</button>
          ))}
        </div>
      </div>
      <p className="text-sm text-rose-800/70">{periods.find((p) => p[0] === g)[2]}</p>
      <div className="grid grid-cols-4 gap-4">
        {kpis.map(([l, v, Icon]) => (
          <div key={l} className="card">
            <p className="flex items-center gap-1 text-sm font-semibold text-rose-800/70"><Icon />{l}</p>
            <p className="text-2xl font-bold text-pink-600">{v}</p>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-4">
        {profit.map(([l, v, Icon, c]) => (
          <div key={l} className="card border-pink-200 bg-pink-50">
            <p className="flex items-center gap-1 text-sm font-semibold text-rose-800/70"><Icon />{l}</p>
            <p className={`text-3xl font-bold ${c}`}>{money(v)}</p>
            <p className="text-xs text-rose-800/60">≈ {money(t.count ? v / t.count : 0)} por pedido</p>
          </div>
        ))}
      </div>
      <p className="text-xs text-rose-800/60">Estimación: por cada ${TICKET} de ticket promedio, ${GAIN} son tus ganancias y ${PAY} es lo que le pagarías a las vendedoras. Se calcula sobre el total vendido del período.</p>
      <div className="card">
        <h3 className="mb-2 font-display text-lg font-bold">Ventas por {g === 'day' ? 'día' : g === 'week' ? 'semana' : 'mes'}</h3>
        <ChartCanvas type="bar" data={{
          labels: buckets.map(label),
          datasets: [
            { type: 'bar', label: 'Ventas ($)', data: buckets.map((k) => sales[k].total), backgroundColor: '#f472b6', borderRadius: 6, yAxisID: 'y' },
            { type: 'line', label: 'Pedidos', data: buckets.map((k) => sales[k].count), borderColor: '#9d174d', backgroundColor: '#9d174d', tension: 0.3, yAxisID: 'y1' },
          ],
        }} options={{
          scales: { y: { beginAtZero: true, ticks: { callback: (v) => '$' + v } }, y1: { beginAtZero: true, position: 'right', grid: { drawOnChartArea: false }, ticks: { precision: 0 } } },
        }} />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="card">
          <h3 className="mb-2 font-display text-lg font-bold">Productos más vendidos</h3>
          {top.length ? (
            <ChartCanvas type="bar" data={{ labels: top.map((p) => p.name), datasets: [{ label: 'Unidades', data: top.map((p) => p.qty), backgroundColor: '#ec4899', borderRadius: 6 }] }}
              options={{ indexAxis: 'y', plugins: { legend: { display: false } }, scales: { x: { beginAtZero: true, ticks: { precision: 0 } } } }} />
          ) : <p className="py-10 text-center text-rose-800/60">Sin ventas en este período.</p>}
        </div>
        <div className="card">
          <h3 className="mb-2 font-display text-lg font-bold">Ranking de productos</h3>
          {top.map((p, i) => (
            <div key={p.name} className="flex items-center gap-3 border-b border-pink-50 py-2 last:border-0">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-pink-100 text-sm font-bold text-pink-700">{i + 1}</span>
              <span className="flex-1 font-semibold">{p.name}</span>
              <span className="text-sm text-rose-800/70">{p.qty} uds</span>
              <b className="w-24 text-right">{money(p.total)}</b>
            </div>
          ))}
        </div>
      </div>
      <SellerSales orders={orders} />
    </>
  )
}

function Admin({ profile }) {
  const [tab, setTab] = useState('orders')
  const [batches, setBatches] = useState([])
  const [selBatch, setSelBatch] = useState(null)
  const desktop = useDesktop()
  const [loaded, setLoaded] = useState(false)
  const [hide, setHide] = useState(() => { try { return localStorage.getItem('mar-hide') === '1' } catch { return false } })
  const toggleHide = () => { setHide(!hide); try { localStorage.setItem('mar-hide', hide ? '0' : '1') } catch {} }
  const [orders, setOrders] = useState([])
  const [open, reloadSettings] = useSettings()
  const load = useCallback(async () => {
    const { data } = await supabase.from('orders').select('*, profiles(name), batches(name, paused), payments(*)').order('created_at', { ascending: false })
    const b = await supabase.from('batches').select('*').order('created_at', { ascending: false })
    setOrders(data || []); setBatches(b.data || []); setLoaded(true)
  }, [])
  useEffect(() => { load() }, [load, tab])
  const del = async (id) => { await supabase.from('orders').delete().eq('id', id); load() }
  const toggle = async () => {
    if (!(await confirmar(open ? 'Las vendedoras no podrán subir ni eliminar pedidos.' : 'Las vendedoras podrán subir pedidos de nuevo.', open ? 'Sí, pausar' : 'Sí, reanudar'))) return
    await supabase.from('settings').update({ orders_open: !open }).eq('id', 1)
    reloadSettings(); aviso('success', open ? 'Encargos pausados' : 'Encargos reanudados')
  }
  const base = [['orders', 'Pedidos', FiPackage], ['team', 'Vendedoras', FiUsers], ['batches', 'Lotes', FiLayers], ['pays', 'Pagos', FiCreditCard], ['cfg', 'Encargos', FiSettings]]
  const tabs = desktop ? [...base, ['stats', 'Estadísticas', FiBarChart2]] : base
  useEffect(() => { if (!desktop && tab === 'stats') setTab('orders') }, [desktop, tab])
  return (
    <Shell profile={profile} tabs={tabs} tab={tab} setTab={setTab} wide={tab === 'stats' && desktop} loading={!loaded}>
      {tab === 'orders' && <HideCtx.Provider value={hide}>
          <div className="flex justify-end">
            <button className="btn-soft" onClick={toggleHide}>{hide ? <FiEye className="mr-1 inline" /> : <FiEyeOff className="mr-1 inline" />}{hide ? 'Mostrar dinero' : 'Ocultar dinero'}</button>
          </div>
          {!selBatch && <Dashboard orders={orders} />}
          <HomeLotes orders={orders} batches={batches} onDelete={del} onChange={load} sel={selBatch} setSel={setSelBatch} />
        </HideCtx.Provider>}
      {tab === 'team' && <Employees orders={orders} batches={batches} reload={load} />}
      {tab === 'batches' && <Batches orders={orders} reload={load} />}
      {tab === 'pays' && <Payments userId={profile.id} admin />}
      {tab === 'stats' && desktop && <Statistics orders={orders} />}
      {tab === 'cfg' && (
        <>
        <div className="card space-y-3 text-center">
          <h2 className="font-display text-lg font-bold">Encargos {open ? 'abiertos' : 'pausados'}</h2>
          <p className="text-sm text-rose-800/70">
            {open ? 'Las vendedoras pueden subir y eliminar pedidos.' : 'Las vendedoras no pueden subir ni eliminar pedidos.'}
          </p>
          <button className="btn w-full" onClick={toggle}>
            {open ? <FiPause className="mr-1 inline" /> : <FiPlay className="mr-1 inline" />}{open ? 'Pausar encargos' : 'Reanudar encargos'}
          </button>
        </div>
        <Events />
        </>
      )}
    </Shell>
  )
}

export default function App() {
  const [session, setSession] = useState(undefined)
  const [profile, setProfile] = useState(undefined)
  const [tick, setTick] = useState(0)
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])
  useEffect(() => {
    if (!session) return setProfile(null)
    supabase.from('profiles').select('*').eq('id', session.user.id).single().then(({ data }) => setProfile(data || false))
  }, [session, tick])

  if (session === undefined || (session && profile === undefined)) return <div className="flex min-h-screen items-center justify-center"><PuffLoader color={PINK} size={70} /></div>
  if (!session) return <Login />
  if (!profile) return (
    <div className="p-10 text-center">
      <p className="mb-4 font-semibold">Tu cuenta no tiene acceso. Habla con la administradora.</p>
      <button className="btn" onClick={() => supabase.auth.signOut()}>Salir</button>
    </div>
  )
  return profile.role === 'admin' ? <Admin profile={profile} /> : <Employee profile={profile} onRefresh={() => setTick((t) => t + 1)} />
}
