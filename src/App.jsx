import { useEffect, useState, useCallback } from 'react'
import Swal from 'sweetalert2'
import { FiTrash2, FiLogOut, FiPackage, FiUsers, FiCreditCard, FiPause, FiPlay, FiCheckCircle, FiChevronLeft, FiPlus, FiUserPlus, FiSave, FiMail, FiPhone, FiClock, FiSettings } from 'react-icons/fi'
import { supabase, tempClient } from './supabase'

const PINK = '#db2777'
const confirmar = (text, ok = 'Sí, continuar') =>
  Swal.fire({ title: '¿Estás segura?', text, icon: 'warning', showCancelButton: true, confirmButtonColor: PINK, confirmButtonText: ok, cancelButtonText: 'Cancelar' }).then((r) => r.isConfirmed)
const aviso = (icon, title) => Swal.fire({ icon, title, timer: 1800, showConfirmButton: false })
const errorBox = (title, text) => Swal.fire({ icon: 'error', title, text, confirmButtonColor: PINK })
const totals = (list) => {
  const total = list.reduce((s, o) => s + Number(o.price), 0)
  const paid = list.reduce((s, o) => s + Number(o.deposit), 0)
  return { count: list.length, total, paid, pending: total - paid }
}

const fecha = (d) => new Date(d).toLocaleDateString('es', { day: '2-digit', month: 'short', year: 'numeric' })
const money = (n) => '$' + Number(n || 0).toFixed(2)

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
        <button className="btn w-full" disabled={busy}>{busy ? 'Entrando…' : 'Entrar'}</button>
      </form>
    </div>
  )
}

function Shell({ profile, tabs, tab, setTab, children }) {
  return (
    <div className="mx-auto min-h-screen max-w-3xl pb-24">
      <header className="sticky top-0 z-10 flex items-center justify-between border-b border-pink-100 bg-pink-50/95 px-4 py-3 backdrop-blur">
        <div className="flex items-baseline gap-2">
          <Logo />
          <span className="text-sm text-rose-800/70">{profile.role === 'admin' ? 'Administración' : profile.name}</span>
        </div>
        <button className="btn-soft" onClick={() => supabase.auth.signOut()}><FiLogOut className="mr-1 inline" />Salir</button>
      </header>
      <main className="space-y-4 p-4">{children}</main>
      <nav className="fixed inset-x-0 bottom-0 border-t border-pink-100 bg-white">
        <div className="mx-auto flex max-w-3xl">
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

function OrderForm({ userId, onDone }) {
  const empty = { name: '', size: '', color: '', price: '', deposit: '', reference: '' }
  const [f, setF] = useState(empty)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const submit = async (e) => {
    e.preventDefault()
    const price = Number(f.price), deposit = Number(f.deposit || 0)
    if (deposit > price) return errorBox('Abono inválido', 'El abonado no puede ser mayor al precio.')
    const { data: order, error } = await supabase.from('orders').insert({
      employee_id: userId, name: f.name, size: f.size, color: f.color, price, deposit, paid: deposit >= price,
    }).select().single()
    if (error) return errorBox('No se pudo guardar', 'Puede que los encargos estén pausados.')
    if (deposit > 0) {
      const { error: e2 } = await supabase.from('payments').insert({ order_id: order.id, employee_id: userId, reference: f.reference.trim(), amount: deposit })
      if (e2) errorBox('El pedido se guardó, pero no el pago', e2.message)
    }
    setF(empty); aviso('success', 'Pedido guardado'); onDone()
  }
  return (
    <form onSubmit={submit} className="card space-y-3">
      <h2 className="font-display text-lg font-bold">Nuevo pedido</h2>
      <input className="inp" placeholder="Nombre" value={f.name} onChange={set('name')} required />
      <div className="grid grid-cols-2 gap-3">
        <input className="inp" placeholder="Talla" value={f.size} onChange={set('size')} required />
        <input className="inp" placeholder="Color" value={f.color} onChange={set('color')} required />
        <input className="inp" type="number" step="0.01" min="0" placeholder="Precio" value={f.price} onChange={set('price')} required />
        <input className="inp" type="number" step="0.01" min="0" max={f.price || undefined} placeholder="Abonado" value={f.deposit} onChange={set('deposit')} />
      </div>
      {Number(f.deposit) > 0 && (
        <input className="inp" placeholder="Número de referencia del abono" value={f.reference} onChange={set('reference')} required />
      )}
      <button className="btn w-full"><FiPlus className="mr-1 inline" />Guardar pedido</button>
    </form>
  )
}

function OrderList({ orders, showEmployee, onDelete, canDelete = true }) {
  if (!orders.length) return <p className="py-8 text-center text-rose-800/60">Todavía no hay pedidos.</p>
  return (
    <div className="space-y-3">
      {orders.map((o) => (
        <div key={o.id} className="card">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-bold">{o.name}</p>
              <p className="text-sm text-rose-800/70">Talla {o.size} · {o.color}</p>
              {showEmployee && <p className="text-sm text-pink-600">Vendedora: {o.profiles?.name}</p>}
            </div>
            <span className={`rounded-full px-3 py-1 text-xs font-bold ${o.paid ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
              {o.paid ? 'Pagado' : 'No pagado'}
            </span>
          </div>
          <div className="mt-3 flex items-end justify-between">
            <p className="text-sm">Precio <b>{money(o.price)}</b> · Abonado <b>{money(o.deposit)}</b> · Resta <b>{money(o.price - o.deposit)}</b></p>
            {canDelete && (
              <button className="btn-soft" aria-label="Eliminar pedido" onClick={async () => (await confirmar('Se eliminará este pedido.', 'Sí, eliminar')) && onDelete(o.id)}>
                <FiTrash2 size={16} />
              </button>
            )}
          </div>
          {o.payments?.length > 0 && (
            <div className="mt-3 space-y-1 border-t border-pink-100 pt-3 text-sm">
              <p className="font-bold text-pink-700">Abonos</p>
              {[...o.payments].sort((a, b) => a.created_at.localeCompare(b.created_at)).map((p) => (
                <div key={p.id} className="flex justify-between gap-2">
                  <span className="text-rose-800/80">Ref. {p.reference} · {fecha(p.created_at)}</span>
                  <b>{money(p.amount)}</b>
                </div>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  )
}

function Payments({ userId, admin }) {
  const [orders, setOrders] = useState([])
  const [pays, setPays] = useState([])
  const [f, setF] = useState({ order_id: '', amount: '', reference: '' })
  const load = useCallback(async () => {
    const o = await supabase.from('orders').select('*').order('created_at', { ascending: false })
    const p = await supabase.from('payments').select('*, orders(name), profiles(name)').order('created_at', { ascending: false })
    setOrders(o.data || []); setPays(p.data || [])
  }, [])
  useEffect(() => { load() }, [load])
  const mine = orders.filter((o) => !o.paid && o.employee_id === userId)
  const sel = orders.find((o) => o.id === f.order_id)
  const submit = async (e) => {
    e.preventDefault()
    const order = orders.find((o) => o.id === f.order_id)
    const amount = Number(f.amount)
    const pending = Number(order.price) - Number(order.deposit)
    if (amount > pending + 0.001) return errorBox('Monto mayor al pendiente', `Solo quedan ${money(pending)} por pagar en este pedido.`)
    const { error } = await supabase.from('payments').insert({ order_id: order.id, employee_id: userId, reference: f.reference, amount })
    if (error) return errorBox('No se pudo registrar el pago', error.message)
    const deposit = Number(order.deposit) + amount
    await supabase.from('orders').update({ deposit, paid: deposit >= Number(order.price) }).eq('id', order.id)
    setF({ order_id: '', amount: '', reference: '' }); aviso('success', 'Pago registrado'); load()
  }
  const verify = async (p) => {
    if (!(await confirmar(`Referencia ${p.reference} por ${money(p.amount)}.`, 'Sí, verificar'))) return
    const { error } = await supabase.from('payments').update({ verified: true }).eq('id', p.id)
    if (error) return errorBox('No se pudo verificar', error.message)
    aviso('success', 'Pago verificado'); load()
  }
  return (
    <>
      {!admin && (
        <form onSubmit={submit} className="card space-y-3">
          <h2 className="font-display text-lg font-bold">Registrar pago</h2>
          <select className="inp" value={f.order_id} onChange={(e) => setF({ ...f, order_id: e.target.value })} required>
            <option value="">Elige un pedido</option>
            {mine.map((o) => <option key={o.id} value={o.id}>{o.name} · resta {money(o.price - o.deposit)}</option>)}
          </select>
          <input className="inp" type="number" step="0.01" min="0.01" max={sel ? Number(sel.price) - Number(sel.deposit) : undefined} placeholder={sel ? `Monto (máx. ${money(sel.price - sel.deposit)})` : 'Monto'} value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} required />
          <input className="inp" placeholder="Número de referencia" value={f.reference} onChange={(e) => setF({ ...f, reference: e.target.value })} required />
          <button className="btn w-full"><FiSave className="mr-1 inline" />Guardar pago</button>
        </form>
      )}
      <h2 className="font-display text-lg font-bold">Pagos registrados</h2>
      {!pays.length && <p className="py-6 text-center text-rose-800/60">Aún no hay pagos.</p>}
      {pays.map((p) => (
        <div key={p.id} className="card space-y-2 text-sm">
          <div className="flex justify-between">
            <div>
              <p className="font-bold">{p.orders?.name}</p>
              <p className="text-rose-800/70">Ref. {p.reference}{admin && ` · ${p.profiles?.name}`}</p>
            </div>
            <b>{money(p.amount)}</b>
          </div>
          <div className="flex items-center justify-between">
            <span className={`flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${p.verified ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
              {p.verified ? <FiCheckCircle /> : <FiClock />}{p.verified ? 'Verificado' : 'No verificado'}
            </span>
            {admin && !p.verified && <button className="btn-soft" onClick={() => verify(p)}><FiCheckCircle className="mr-1 inline" />Verificar</button>}
          </div>
        </div>
      ))}
    </>
  )
}

function Employee({ profile }) {
  const [tab, setTab] = useState('orders')
  const [orders, setOrders] = useState([])
  const [open, reloadSettings] = useSettings()
  const load = useCallback(async () => {
    const { data } = await supabase.from('orders').select('*, payments(*)').eq('employee_id', profile.id).order('created_at', { ascending: false })
    setOrders(data || []); reloadSettings()
  }, [profile.id, reloadSettings])
  useEffect(() => { load() }, [load, tab])
  const del = async (id) => {
    const { error } = await supabase.from('orders').delete().eq('id', id)
    if (error) errorBox('No se pudo eliminar', 'Los encargos están pausados.')
    load()
  }
  return (
    <Shell profile={profile} tabs={[['orders', 'Pedidos', FiPackage], ['pays', 'Pagos', FiCreditCard]]} tab={tab} setTab={setTab}>
      {tab === 'orders' ? (
        <>
          {open ? <OrderForm userId={profile.id} onDone={load} /> : (
            <div className="card border-amber-200 bg-amber-50 text-center font-semibold text-amber-800">
              <FiPause className="mr-1 inline" />Encargos pausados: no puedes subir ni eliminar pedidos por ahora.
            </div>
          )}
          <OrderList orders={orders} onDelete={del} canDelete={open} />
        </>
      ) : <Payments userId={profile.id} />}
    </Shell>
  )
}

function Employees({ orders, reload }) {
  const [list, setList] = useState([])
  const [sel, setSel] = useState(null)
  const [f, setF] = useState({ name: '', email: '', phone: '', password: '' })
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
    const { error: e2 } = await supabase.from('profiles').insert({ id: data.user.id, name: f.name, email: f.email, phone: f.phone, role: 'employee' })
    if (e2) return errorBox('Falló el perfil', e2.message)
    setF({ name: '', email: '', phone: '', password: '' }); aviso('success', 'Empleada registrada'); load()
  }
  const remove = async (p) => {
    if (!(await confirmar(`Se eliminará a ${p.name} y todos sus pedidos.`, 'Sí, eliminar'))) return
    const { error } = await supabase.rpc('delete_employee', { uid: p.id })
    if (error) return errorBox('No se pudo eliminar', error.message)
    setSel(null); aviso('success', 'Empleada eliminada'); load(); reload()
  }
  const delOrder = async (id) => { await supabase.from('orders').delete().eq('id', id); reload() }

  const p = list.find((x) => x.id === sel)
  if (p) {
    const mine = orders.filter((o) => o.employee_id === p.id)
    return (
      <>
        <button className="btn-soft" onClick={() => setSel(null)}><FiChevronLeft className="mr-1 inline" />Volver</button>
        <div className="card space-y-3">
          <h2 className="font-display text-xl font-bold">{p.name}</h2>
          <p className="flex items-center gap-2 text-sm"><FiMail />{p.email}</p>
          <p className="flex items-center gap-2 text-sm"><FiPhone />{p.phone || 'Sin teléfono'}</p>
          <Stats t={totals(mine)} />
          <button className="btn-soft" onClick={() => remove(p)}><FiTrash2 className="mr-1 inline" />Eliminar empleada</button>
        </div>
        <OrderList orders={mine} onDelete={delOrder} />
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
        <input className="inp" type="text" minLength={6} placeholder="Contraseña (mín. 6)" value={f.password} onChange={set('password')} required />
        <button className="btn w-full"><FiUserPlus className="mr-1 inline" />Registrar</button>
      </form>
      <h2 className="font-display text-lg font-bold">Empleadas ({list.length})</h2>
      {list.map((x) => {
        const t = totals(orders.filter((o) => o.employee_id === x.id))
        return (
          <button key={x.id} className="card w-full space-y-3 text-left" onClick={() => setSel(x.id)}>
            <div className="flex items-center justify-between">
              <span className="font-bold">{x.name}</span>
              <span className="rounded-full bg-pink-100 px-3 py-1 text-sm font-bold text-pink-700">{t.count} pedidos</span>
            </div>
            <Stats t={t} />
          </button>
        )
      })}
    </>
  )
}

function Admin({ profile }) {
  const [tab, setTab] = useState('orders')
  const [orders, setOrders] = useState([])
  const [open, reloadSettings] = useSettings()
  const load = useCallback(async () => {
    const { data } = await supabase.from('orders').select('*, profiles(name), payments(*)').order('created_at', { ascending: false })
    setOrders(data || [])
  }, [])
  useEffect(() => { load() }, [load, tab])
  const del = async (id) => { await supabase.from('orders').delete().eq('id', id); load() }
  const toggle = async () => {
    if (!(await confirmar(open ? 'Las vendedoras no podrán subir ni eliminar pedidos.' : 'Las vendedoras podrán subir pedidos de nuevo.', open ? 'Sí, pausar' : 'Sí, reanudar'))) return
    await supabase.from('settings').update({ orders_open: !open }).eq('id', 1)
    reloadSettings(); aviso('success', open ? 'Encargos pausados' : 'Encargos reanudados')
  }
  const tabs = [['orders', 'Pedidos', FiPackage], ['team', 'Vendedoras', FiUsers], ['pays', 'Pagos', FiCreditCard], ['cfg', 'Encargos', FiSettings]]
  return (
    <Shell profile={profile} tabs={tabs} tab={tab} setTab={setTab}>
      {tab === 'orders' && <><Stats t={totals(orders)} /><OrderList orders={orders} showEmployee onDelete={del} /></>}
      {tab === 'team' && <Employees orders={orders} reload={load} />}
      {tab === 'pays' && <Payments userId={profile.id} admin />}
      {tab === 'cfg' && (
        <div className="card space-y-3 text-center">
          <h2 className="font-display text-lg font-bold">Encargos {open ? 'abiertos' : 'pausados'}</h2>
          <p className="text-sm text-rose-800/70">
            {open ? 'Las vendedoras pueden subir y eliminar pedidos.' : 'Las vendedoras no pueden subir ni eliminar pedidos.'}
          </p>
          <button className="btn w-full" onClick={toggle}>
            {open ? <FiPause className="mr-1 inline" /> : <FiPlay className="mr-1 inline" />}{open ? 'Pausar encargos' : 'Reanudar encargos'}
          </button>
        </div>
      )}
    </Shell>
  )
}

export default function App() {
  const [session, setSession] = useState(undefined)
  const [profile, setProfile] = useState(undefined)
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])
  useEffect(() => {
    if (!session) return setProfile(null)
    supabase.from('profiles').select('*').eq('id', session.user.id).single().then(({ data }) => setProfile(data || false))
  }, [session])

  if (session === undefined || (session && profile === undefined)) return <p className="p-10 text-center text-pink-600">Cargando…</p>
  if (!session) return <Login />
  if (!profile) return (
    <div className="p-10 text-center">
      <p className="mb-4 font-semibold">Tu cuenta no tiene acceso. Habla con la administradora.</p>
      <button className="btn" onClick={() => supabase.auth.signOut()}>Salir</button>
    </div>
  )
  return profile.role === 'admin' ? <Admin profile={profile} /> : <Employee profile={profile} />
}
