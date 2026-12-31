import { useEffect, useState } from 'react'
import { BrowserRouter, NavLink, Navigate, Route, Routes, useNavigate, useSearchParams } from 'react-router-dom'
import axios from 'axios'
import {
  BarChart3, Bell, Building2, ChevronDown, Download, Globe2, LayoutDashboard,
  Link2, Menu, Search, Settings, Upload, Users, Mail, CircleUserRound,
  Plus, Pencil, Trash2, Eye, X, RefreshCw, ExternalLink, LogOut
} from 'lucide-react'
import {
  Bar, BarChart, CartesianGrid, Legend, Line, LineChart, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis, Cell
} from 'recharts'

axios.defaults.baseURL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'
const storedToken = localStorage.getItem('token')
if (storedToken) axios.defaults.headers.common.Authorization = `Bearer ${storedToken}`

const colors = ['#2563eb', '#14b8a6', '#f59e0b', '#8b5cf6', '#ef4444', '#64748b']
const nav = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/discovery', label: 'Buyer Discovery', icon: Search },
  { to: '/buyers', label: 'Buyer Database', icon: Building2 },
  { to: '/integrations', label: 'API Integrations', icon: Link2 },
  { to: '/research', label: 'Manual Research', icon: Globe2 },
  { to: '/import-export', label: 'Import & Export', icon: Upload },
  { to: '/outreach', label: 'Outreach Management', icon: Mail },
  { to: '/analytics', label: 'Analytics & Reports', icon: BarChart3 },
  { to: '/settings', label: 'Settings', icon: Settings },
]

function ProtectedRoute({ children }) {
  return localStorage.getItem('token') ? children : <Navigate to="/login" replace />
}

function api(path, options = {}) {
  return axios.get(path, options).then(r => r.data)
}

function AppShell() {
  const [open, setOpen] = useState(false)
  const [profile, setProfile] = useState(false)
  const [notifications, setNotifications] = useState(false)
  const [globalSearch, setGlobalSearch] = useState('')
  const navigate = useNavigate()
  const logout = () => {
    localStorage.removeItem('token')
    delete axios.defaults.headers.common.Authorization
    navigate('/login')
  }
  return (
    <div className="app-shell">
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <div className="brand">
          <div className="brand-mark"><Globe2 size={20}/></div>
          <div><strong>ExportIntel</strong><span>Buyer Discovery</span></div>
        </div>
        <nav>
          {nav.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} end={to === '/'} onClick={() => setOpen(false)}>
              <Icon size={18}/><span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-user">
          <div className="avatar">DE</div>
          <div><strong>Demo Exporter</strong><span>International Sales</span></div>
        </div>
      </aside>
      {open && <button className="sidebar-overlay" aria-label="Close menu" onClick={() => setOpen(false)} />}
      <div className="main">
        <header className="topbar">
          <button className="icon-button menu-button" onClick={() => setOpen(v => !v)}><Menu size={20}/></button>
          <form className="global-search" onSubmit={e => { e.preventDefault(); navigate(`/buyers?q=${encodeURIComponent(globalSearch.trim())}`) }}>
            <Search size={17}/><input value={globalSearch} onChange={e => setGlobalSearch(e.target.value)} placeholder="Search buyers, companies, countries..." />
          </form>
          <div className="profile-wrap">
            <button className="icon-button" onClick={() => setNotifications(v => !v)} aria-label="Notifications"><Bell size={19}/><span className="notification-dot"/></button>
            {notifications && <div className="profile-menu"><button onClick={() => setNotifications(false)}>No unread alerts</button></div>}
          </div>
          <div className="profile-wrap">
            <button className="profile-button" onClick={() => setProfile(v => !v)}>
              <div className="avatar small">DE</div><span>Demo Exporter</span><ChevronDown size={15}/>
            </button>
            {profile && <div className="profile-menu">
              <button onClick={() => navigate('/settings')}><CircleUserRound size={16}/> Profile</button>
              <button onClick={logout}><LogOut size={16}/> Logout</button>
            </div>}
          </div>
        </header>
        <main className="content"><Routes>
          <Route path="/" element={<ProtectedRoute><Dashboard/></ProtectedRoute>}/>
          <Route path="/discovery" element={<ProtectedRoute><Discovery/></ProtectedRoute>}/>
          <Route path="/buyers" element={<ProtectedRoute><BuyerDatabase/></ProtectedRoute>}/>
          <Route path="/integrations" element={<ProtectedRoute><Integrations/></ProtectedRoute>}/>
          <Route path="/research" element={<ProtectedRoute><Research/></ProtectedRoute>}/>
          <Route path="/import-export" element={<ProtectedRoute><ImportExport/></ProtectedRoute>}/>
          <Route path="/outreach" element={<ProtectedRoute><Outreach/></ProtectedRoute>}/>
          <Route path="/analytics" element={<ProtectedRoute><Analytics/></ProtectedRoute>}/>
          <Route path="/settings" element={<ProtectedRoute><SettingsPage/></ProtectedRoute>}/>
          <Route path="/login" element={<Login/>}/>
          <Route path="*" element={<Navigate to="/" replace/>}/>
        </Routes></main>
      </div>
    </div>
  )
}

function PageHeader({ title, description, actions }) {
  return <div className="page-header"><div><h1>{title}</h1><p>{description}</p></div>{actions}</div>
}

function EmptyState({ text = 'No records found.', icon: Icon = Users }) {
  return <div className="empty-state"><Icon size={32}/><p>{text}</p></div>
}

function Dashboard() {
  const [summary, setSummary] = useState(null)
  const [charts, setCharts] = useState(null)
  const [recent, setRecent] = useState([])
  const [error, setError] = useState('')
  useEffect(() => {
    Promise.all([api('/api/dashboard/summary'), api('/api/dashboard/charts'), api('/api/buyers?page_size=6')])
      .then(([s,c,r]) => { setSummary(s); setCharts(c); setRecent(r.items) })
      .catch(() => setError('Could not load database data. Start the backend API on port 8000.'))
  }, [])
  const kpis = summary ? [
    ['Total Buyers', summary.total_buyers, 'Users'],
    ['Verified Buyers', summary.verified_buyers, 'Verified'],
    ['Pending Verification', summary.pending_verification, 'Pending'],
    ['Countries Covered', summary.countries_covered, 'Countries'],
    ['Total Outreach', summary.total_outreach, 'Outreach'],
    ['Interested Buyers', summary.interested_buyers, 'Interested'],
  ] : []
  return <>
    <PageHeader title="Dashboard" description="International buyer discovery overview"/>
    {error && <div className="alert error">{error}</div>}
    {!summary && !error && <div className="loading">Loading dashboard...</div>}
    {summary && <>
      <div className="kpi-grid">{kpis.map(([label,value], i) =>
        <div className="kpi-card" key={label}><div className={`kpi-icon tone-${i}`}><Users size={19}/></div>
          <div><span>{label}</span><strong>{value}</strong></div></div>)}</div>
      <div className="chart-grid">
        <ChartCard title="Buyers by Country"><ChartBar data={charts.buyers_by_country}/></ChartCard>
        <ChartCard title="Buyer Discovery Sources"><ChartPie data={charts.discovery_sources}/></ChartCard>
        <ChartCard title="Buyer Growth"><ChartLine data={charts.buyer_growth}/></ChartCard>
        <ChartCard title="Buyer Status Distribution"><ChartPie data={charts.buyer_status}/></ChartCard>
      </div>
      <div className="card">
        <div className="card-title"><h2>Recent Buyers</h2><NavLink to="/buyers">View all</NavLink></div>
        <BuyerTable rows={recent} compact/>
      </div>
    </>}
  </>
}

function ChartCard({ title, children }) {
  return <div className="card chart-card"><div className="card-title"><h2>{title}</h2></div>{children}</div>
}
function ChartBar({ data }) {
  return <ResponsiveContainer width="100%" height={220}><BarChart data={data}>
    <CartesianGrid strokeDasharray="3 3" vertical={false}/><XAxis dataKey="name" tick={{fontSize:11}}/><YAxis allowDecimals={false}/>
    <Tooltip/><Bar dataKey="value" fill="#2563eb" radius={[4,4,0,0]}/>
  </BarChart></ResponsiveContainer>
}
function ChartLine({ data }) {
  return <ResponsiveContainer width="100%" height={220}><LineChart data={data}>
    <CartesianGrid strokeDasharray="3 3" vertical={false}/><XAxis dataKey="name"/><YAxis allowDecimals={false}/>
    <Tooltip/><Line type="monotone" dataKey="value" stroke="#2563eb" strokeWidth={3} dot={{r:4}}/>
  </LineChart></ResponsiveContainer>
}
function ChartPie({ data }) {
  return <ResponsiveContainer width="100%" height={220}><PieChart>
    <Pie data={data} dataKey="value" nameKey="name" innerRadius={48} outerRadius={78} paddingAngle={2}>
      {data.map((_, i) => <Cell key={i} fill={colors[i % colors.length]}/>)}
    </Pie><Tooltip/><Legend wrapperStyle={{fontSize:'12px'}}/>
  </PieChart></ResponsiveContainer>
}

function BuyerTable({ rows, compact = false, onView, onEdit, onDelete }) {
  if (!rows.length) return <EmptyState text="No buyer records match this view."/>
  return <div className="table-wrap"><table><thead><tr>
    <th>Company</th><th>Country</th><th>Product</th><th>Email</th>{!compact && <th>Industry</th>}
    <th>Source</th><th>Verification</th><th>Date Added</th><th>Actions</th>
  </tr></thead><tbody>{rows.map(b => <tr key={b.id}>
    <td><strong>{b.company_name}</strong>{b.sample_data === 'yes' && <span className="sample-tag">Sample</span>}</td>
    <td>{b.country}</td><td>{b.product_interest || '—'}</td>
    <td>{b.email || '—'}</td>{!compact && <td>{b.industry || '—'}</td>}
    <td>{b.discovery_source}</td><td><Status status={b.verification_status}/></td>
    <td>{b.created_at ? new Date(b.created_at).toLocaleDateString() : '—'}</td>
    <td><div className="row-actions">
      {onView && <button title="View details" onClick={() => onView(b)}><Eye size={15}/></button>}
      {onEdit && <button title="Edit" onClick={() => onEdit(b)}><Pencil size={15}/></button>}
      {onDelete && <button title="Delete" onClick={() => onDelete(b)}><Trash2 size={15}/></button>}
    </div></td>
  </tr>)}</tbody></table></div>
}
function Status({ status }) {
  return <span className={`status ${String(status).toLowerCase().replaceAll(' ', '-')}`}>{status}</span>
}

function Discovery() {
  const [filters,setFilters] = useState({product:'',country:'',industry:'',source:''})
  const [result,setResult] = useState({items:[],total:0})
  const [searched,setSearched] = useState(false)
  const [page,setPage] = useState(1)
  const search = async () => {
    setSearched(true)
    const p = new URLSearchParams(Object.entries(filters).filter(([,v]) => v))
    p.set('page', String(page))
    const data = await api(`/api/discovery/search?${p}`)
    setResult(data)
  }
  useEffect(() => { search() }, [page])
  return <>
    <PageHeader title="Buyer Discovery" description="Search and evaluate buyer records from the connected database"/>
    <div className="card filter-card">
      <div className="form-grid four">
        <Field label="Product Name"><input value={filters.product} onChange={e=>setFilters({...filters,product:e.target.value})} placeholder="e.g. Singing Bowls"/></Field>
        <Field label="Target Country"><Select value={filters.country} onChange={v=>setFilters({...filters,country:v})} options={['USA','UK','Canada','Australia','Germany','France','UAE','Saudi Arabia','Singapore','Japan','Other']}/></Field>
        <Field label="Industry"><Select value={filters.industry} onChange={v=>setFilters({...filters,industry:v})} options={['Retail','Wholesale','Import and Export','Home Decor','Wellness','Distributors','E-commerce']}/></Field>
        <Field label="Discovery Source"><Select value={filters.source} onChange={v=>setFilters({...filters,source:v})} options={['API','Google Search','LinkedIn','Business Directories','Manual Entry']}/></Field>
      </div>
      <div className="button-row"><button className="button secondary" onClick={()=>setFilters({product:'',country:'',industry:'',source:''})}>Clear filters</button><button className="button primary" onClick={search}><Search size={16}/> Search</button></div>
    </div>
    <div className="card"><div className="card-title"><h2>{searched ? `${result.total} matching buyers` : 'Search results'}</h2></div>
      <BuyerTable rows={result.items}/>
      <div className="pagination"><span>{result.total} records</span><div><button className="button secondary" disabled={page===1} onClick={()=>setPage(p=>p-1)}>Previous</button><button className="button secondary" disabled={page*12>=result.total} onClick={()=>setPage(p=>p+1)}>Next</button></div></div>
    </div>
  </>
}

function BuyerDatabase() {
  const [data,setData] = useState({items:[],total:0})
  const [searchParams] = useSearchParams()
  const [search,setSearch] = useState(searchParams.get('q') || '')
  const [country,setCountry] = useState('')
  const [status,setStatus] = useState('')
  const [source,setSource] = useState('')
  const [sort,setSort] = useState('created_at')
  const [page,setPage] = useState(1)
  const [modal,setModal] = useState(null)
  const [detail,setDetail] = useState(null)
  const [notice,setNotice] = useState('')
  const load = () => api(`/api/buyers?search=${encodeURIComponent(search)}&country=${encodeURIComponent(country)}&status=${encodeURIComponent(status)}&source=${encodeURIComponent(source)}&sort=${encodeURIComponent(sort)}&page=${page}&page_size=10`).then(setData).catch(()=>setNotice('Unable to load buyers'))
  useEffect(() => { load() }, [])
  useEffect(() => { load() }, [country,status,source,sort,page])
  const remove = async b => {
    if (!window.confirm(`Delete ${b.company_name}?`)) return
    try { await axios.delete(`/api/buyers/${b.id}`); setNotice('Buyer deleted'); load() } catch { setNotice('Delete failed') }
  }
  const save = async form => {
    try {
      if (modal?.id) await axios.put(`/api/buyers/${modal.id}`, form)
      else await axios.post('/api/buyers', form)
      setModal(null); setNotice('Buyer saved successfully'); load()
    } catch (e) { setNotice(e.response?.data?.detail || 'Could not save buyer') }
  }
  return <>
    <PageHeader title="Buyer Database" description="Manage verified and potential international buyers"
      actions={<button className="button primary" onClick={()=>setModal({})}><Plus size={16}/> Add buyer</button>}/>
    {notice && <div className="alert">{notice}</div>}
    <div className="card">
      <div className="toolbar buyer-toolbar">
        <div className="table-search"><Search size={16}/><input value={search} onChange={e=>setSearch(e.target.value)} onKeyDown={e=>e.key==='Enter'&&load()} placeholder="Search company or email"/></div>
        <Select value={country} onChange={v=>{setCountry(v);setPage(1)}} options={['USA','UK','Canada','Australia','Germany','France','UAE','Saudi Arabia','Singapore','Japan','Other']}/>
        <Select value={status} onChange={v=>{setStatus(v);setPage(1)}} options={['New','Pending','Verified','Contacted','Interested','Not Interested']}/>
        <Select value={source} onChange={v=>{setSource(v);setPage(1)}} options={['API','Google Search','LinkedIn','Business Directories','Manual Entry']}/>
        <Select value={sort} onChange={setSort} options={['created_at','company_name','country']}/>
      </div>
      <BuyerTable rows={data.items} onView={setDetail} onEdit={setModal} onDelete={remove}/>
      <div className="pagination"><span>{data.total} records</span><div><button className="button secondary" disabled={page===1} onClick={()=>setPage(p=>p-1)}>Previous</button><button className="button secondary" disabled={page*10>=data.total} onClick={()=>setPage(p=>p+1)}>Next</button></div></div>
    </div>
    {modal && <BuyerModal buyer={modal.id ? modal : null} onClose={()=>setModal(null)} onSave={save}/>}
    {detail && <BuyerDetail buyer={detail} onClose={()=>setDetail(null)} onEdit={()=>{setModal(detail);setDetail(null)}}/>}
  </>
}

function BuyerModal({ buyer, onClose, onSave }) {
  const [form,setForm] = useState({
    company_name:'', contact_person:'', email:'', phone:'', website:'', country:'USA', city:'',
    industry:'', product_interest:'Singing Bowls', discovery_source:'Manual Entry',
    verification_status:'Pending', buyer_status:'New', notes:'',
    ...buyer
  })
  const set = (k,v) => setForm(s=>({...s,[k]:v}))
  return <div className="modal-backdrop"><div className="modal">
    <div className="modal-header"><div><h2>{buyer ? 'Edit buyer' : 'Add buyer'}</h2><p>Sample records should remain clearly identified.</p></div><button onClick={onClose}><X size={18}/></button></div>
    <form onSubmit={e=>{e.preventDefault();onSave(form)}}><div className="form-grid three">
      <Field label="Company Name *"><input required value={form.company_name} onChange={e=>set('company_name',e.target.value)}/></Field>
      <Field label="Contact Person"><input value={form.contact_person||''} onChange={e=>set('contact_person',e.target.value)}/></Field>
      <Field label="Email Address"><input type="email" value={form.email||''} onChange={e=>set('email',e.target.value)}/></Field>
      <Field label="Phone"><input value={form.phone||''} onChange={e=>set('phone',e.target.value)}/></Field>
      <Field label="Website"><input value={form.website||''} onChange={e=>set('website',e.target.value)}/></Field>
      <Field label="Country *"><input required value={form.country} onChange={e=>set('country',e.target.value)}/></Field>
      <Field label="City"><input value={form.city||''} onChange={e=>set('city',e.target.value)}/></Field>
      <Field label="Industry"><input value={form.industry||''} onChange={e=>set('industry',e.target.value)}/></Field>
      <Field label="Product Interest"><input value={form.product_interest||''} onChange={e=>set('product_interest',e.target.value)}/></Field>
      <Field label="Discovery Source"><Select value={form.discovery_source} onChange={v=>set('discovery_source',v)} options={['API','Google Search','LinkedIn','Business Directories','Manual Entry']}/></Field>
      <Field label="Verification Status"><Select value={form.verification_status} onChange={v=>set('verification_status',v)} options={['Pending','Verified','Rejected']}/></Field>
      <Field label="Buyer Status"><Select value={form.buyer_status} onChange={v=>set('buyer_status',v)} options={['New','Pending','Verified','Contacted','Interested','Not Interested']}/></Field>
      <Field label="Notes" wide><textarea value={form.notes||''} onChange={e=>set('notes',e.target.value)}/></Field>
    </div><div className="modal-actions"><button type="button" className="button secondary" onClick={onClose}>Cancel</button><button className="button primary">Save buyer</button></div></form>
  </div></div>
}

function BuyerDetail({ buyer, onClose, onEdit }) {
  const fields = [
    ['Company', buyer.company_name], ['Contact', buyer.contact_person], ['Email', buyer.email],
    ['Phone', buyer.phone], ['Website', buyer.website], ['Country', buyer.country],
    ['City', buyer.city], ['Industry', buyer.industry], ['Product', buyer.product_interest],
    ['Discovery source', buyer.discovery_source], ['Verification', buyer.verification_status],
    ['Buyer status', buyer.buyer_status], ['Notes', buyer.notes],
  ]
  return <div className="modal-backdrop"><div className="modal">
    <div className="modal-header"><div><h2>Buyer details</h2><p>Sample records are explicitly marked below when applicable.</p></div><button onClick={onClose}><X size={18}/></button></div>
    <div className="detail-grid">{fields.map(([label,value]) => <div key={label}><span>{label}</span><strong>{value || '—'}</strong></div>)}</div>
    <div className="modal-actions"><button className="button secondary" onClick={onClose}>Close</button><button className="button primary" onClick={onEdit}><Pencil size={15}/> Edit buyer</button></div>
  </div></div>
}

function Integrations() {
  const [rows,setRows] = useState([])
  const [logs,setLogs] = useState([])
  const [notice,setNotice] = useState('')
  const [modal,setModal] = useState(false)
  const load=()=>{Promise.all([api('/api/integrations'),api('/api/integrations/logs')]).then(([r,l])=>{setRows(r);setLogs(l)}).catch(()=>setNotice('Unable to load integrations'))}
  useEffect(load,[])
  const sync=async id=>{try{const r=await axios.post(`/api/integrations/${id}/sync`);setNotice(r.data.simulated?'Demo synchronization completed. No external API was contacted.': 'Synchronization completed');load()}catch(e){setNotice(e.response?.data?.detail||'Synchronization failed')}}
  const save=async form=>{
    try{await axios.post('/api/integrations',form);setModal(false);setNotice('Integration configuration saved');load()}
    catch(e){setNotice(e.response?.data?.detail||'Could not save integration')}
  }
  return <>
    <PageHeader title="API Integrations" description="Manage provider adapters and synchronization status"
      actions={<button className="button primary" onClick={()=>setModal(true)}>Configure integration</button>}/>
    {notice&&<div className="alert">{notice}</div>}
    <div className="integration-grid">{rows.map(r=><div className="card integration-card" key={r.id}>
      <div className="integration-head"><div className="integration-logo"><Link2 size={20}/></div><div><h2>{r.name}</h2><p>{r.provider}</p></div><Status status={r.status}/></div>
      <div className="integration-meta"><div><span>Last synchronization</span><strong>{r.last_sync ? new Date(r.last_sync).toLocaleString() : 'Never'}</strong></div><div><span>Records retrieved</span><strong>{r.total_records||0}</strong></div></div>
      <button className="button secondary full" onClick={()=>sync(r.id)}><RefreshCw size={15}/> Synchronize</button>
    </div>)}</div>
    <div className="card"><div className="card-title"><h2>Synchronization logs</h2></div>{logs.length?<div className="table-wrap"><table><thead><tr><th>Status</th><th>Records</th><th>Message</th><th>Date</th></tr></thead><tbody>{logs.map(l=><tr key={l.id}><td><Status status={l.status}/></td><td>{l.records_retrieved}</td><td>{l.message}</td><td>{new Date(l.created_at).toLocaleString()}</td></tr>)}</tbody></table></div>:<EmptyState text="No synchronization logs yet."/>}</div>
    {modal && <IntegrationModal onClose={()=>setModal(false)} onSave={save}/>}
  </>
}

function IntegrationModal({onClose,onSave}) {
  const [form,setForm]=useState({name:'',provider:'',base_url:'',status:'Not Configured'})
  return <div className="modal-backdrop"><div className="modal">
    <div className="modal-header"><div><h2>Configure integration</h2><p>Use only authorized providers and server-side credentials.</p></div><button onClick={onClose}><X size={18}/></button></div>
    <form onSubmit={e=>{e.preventDefault();onSave(form)}}><div className="form-grid three">
      <Field label="Integration Name *"><input required value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></Field>
      <Field label="Provider *"><input required value={form.provider} onChange={e=>setForm({...form,provider:e.target.value})}/></Field>
      <Field label="Base URL"><input type="url" value={form.base_url} onChange={e=>setForm({...form,base_url:e.target.value})}/></Field>
    </div><div className="modal-actions"><button type="button" className="button secondary" onClick={onClose}>Cancel</button><button className="button primary">Save integration</button></div></form>
  </div></div>
}

function Research() {
  const [rows,setRows]=useState([])
  const [modal,setModal]=useState(null)
  const [notice,setNotice]=useState('')
  const [search,setSearch]=useState('')
  const load=()=>api(`/api/research?search=${encodeURIComponent(search)}`).then(d=>setRows(d.items)).catch(()=>setNotice('Unable to load research'))
  useEffect(() => { load() }, [])
  const save=async form=>{try{modal?.id?await axios.put(`/api/research/${modal.id}`,form):await axios.post('/api/research',form);setModal(null);setNotice('Research record saved');load()}catch(e){setNotice(e.response?.data?.detail||'Save failed')}}
  const remove=async r=>{if(window.confirm(`Delete ${r.company_name}?`)){await axios.delete(`/api/research/${r.id}`);setNotice('Record deleted');load()}}
  const saveBuyer=async r=>{try{await axios.post(`/api/research/${r.id}/save`);setNotice('Saved to buyer database')}catch(e){setNotice(e.response?.data?.detail||'Could not save buyer')}}
  return <>
    <PageHeader title="Manual Research" description="Track legitimate public-business research without automated scraping"
      actions={<button className="button primary" onClick={()=>setModal({})}><Plus size={16}/> Add research</button>}/>
    {notice&&<div className="alert">{notice}</div>}
    <div className="card"><div className="toolbar"><div className="table-search"><Search size={16}/><input value={search} onChange={e=>setSearch(e.target.value)} onKeyDown={e=>e.key==='Enter'&&load()} placeholder="Search company"/></div></div></div>
    <div className="card">{rows.length?<div className="table-wrap"><table><thead><tr><th>Company</th><th>Country</th><th>Website</th><th>Industry</th><th>Source</th><th>Actions</th></tr></thead><tbody>{rows.map(r=><tr key={r.id}><td><strong>{r.company_name}</strong></td><td>{r.country}</td><td>{r.website?<a href={r.website} target="_blank" rel="noreferrer">Visit <ExternalLink size={12}/></a>: '—'}</td><td>{r.industry||'—'}</td><td>{r.research_source}</td><td><div className="row-actions"><button title="Save to buyers" onClick={()=>saveBuyer(r)}><Plus size={15}/></button><button title="Edit" onClick={()=>setModal(r)}><Pencil size={15}/></button><button title="Delete" onClick={()=>remove(r)}><Trash2 size={15}/></button></div></td></tr>)}</tbody></table></div>:<EmptyState text="No manual research records yet."/>}</div>
    {modal&&<ResearchModal record={modal.id?modal:null} onClose={()=>setModal(null)} onSave={save}/>}
  </>
}
function ResearchModal({record,onClose,onSave}) {
  const [f,setF]=useState({company_name:'',country:'',website:'',contact_person:'',business_email:'',phone:'',product_category:'',industry:'',research_source:'Google Search',notes:'',...record})
  const set=(k,v)=>setF(s=>({...s,[k]:v}))
  return <div className="modal-backdrop"><div className="modal"><div className="modal-header"><div><h2>{record?'Edit research record':'Add research record'}</h2><p>Document only legitimate public business research.</p></div><button onClick={onClose}><X size={18}/></button></div>
    <form onSubmit={e=>{e.preventDefault();onSave(f)}}><div className="form-grid three">
      <Field label="Company Name *"><input required value={f.company_name} onChange={e=>set('company_name',e.target.value)}/></Field>
      <Field label="Country *"><input required value={f.country} onChange={e=>set('country',e.target.value)}/></Field>
      <Field label="Website"><input value={f.website||''} onChange={e=>set('website',e.target.value)}/></Field>
      <Field label="Contact Person"><input value={f.contact_person||''} onChange={e=>set('contact_person',e.target.value)}/></Field>
      <Field label="Business Email"><input type="email" value={f.business_email||''} onChange={e=>set('business_email',e.target.value)}/></Field>
      <Field label="Phone"><input value={f.phone||''} onChange={e=>set('phone',e.target.value)}/></Field>
      <Field label="Product Category"><input value={f.product_category||''} onChange={e=>set('product_category',e.target.value)}/></Field>
      <Field label="Industry"><input value={f.industry||''} onChange={e=>set('industry',e.target.value)}/></Field>
      <Field label="Research Source"><Select value={f.research_source} onChange={v=>set('research_source',v)} options={['Google Search','LinkedIn','Company Website','Business Directory','Trade Directory','Other']}/></Field>
      <Field label="Notes" wide><textarea value={f.notes||''} onChange={e=>set('notes',e.target.value)}/></Field>
    </div><div className="modal-actions"><button type="button" className="button secondary" onClick={onClose}>Cancel</button><button className="button primary">Save record</button></div></form></div></div>
}

function ImportExport() {
  const [preview,setPreview]=useState(null)
  const [notice,setNotice]=useState('')
  const upload=async e=>{
    const file=e.target.files?.[0]; if(!file)return
    const form=new FormData(); form.append('file',file)
    const endpoint=file.name.toLowerCase().endsWith('.xlsx')?'/api/import/excel':'/api/import/csv'
    try{setNotice('Processing file...');const r=await axios.post(endpoint,form,{headers:{'Content-Type':'multipart/form-data'}});setPreview(r.data);setNotice('Import processed and valid records saved')}
    catch(err){setNotice(err.response?.data?.detail||'Import failed')}
  }
  const download=async type=>{
    const r=await axios.get(`/api/export/${type}`,{responseType:'blob'})
    const url=URL.createObjectURL(r.data);const a=document.createElement('a')
    a.href=url;a.download=`buyers.${type==='excel'?'xlsx':'csv'}`;a.click();URL.revokeObjectURL(url)
  }
  return <>
    <PageHeader title="Import & Export" description="Move buyer records in and out using CSV or Excel"/>
    {notice&&<div className="alert">{notice}</div>}
    <div className="import-grid">
      <div className="card"><div className="upload-zone"><Upload size={34}/><h2>Import buyer records</h2><p>Upload a CSV or XLSX file. Required columns: company_name and country.</p><label className="button primary">Choose file<input type="file" accept=".csv,.xlsx" onChange={upload}/></label></div></div>
      <div className="card"><div className="card-title"><h2>Export buyers</h2></div><p className="muted">Download the current PostgreSQL/SQLAlchemy buyer records.</p><div className="button-row"><button className="button secondary" onClick={()=>download('csv')}><Download size={16}/> Export CSV</button><button className="button primary" onClick={()=>download('excel')}><Download size={16}/> Export Excel</button></div></div>
    </div>
    {preview&&<div className="card"><div className="card-title"><h2>Import summary</h2></div><div className="validation-cards">
      <div><span>Valid records</span><strong>{preview.summary.valid}</strong></div><div><span>Invalid rows</span><strong>{preview.summary.invalid}</strong></div><div><span>Duplicate rows</span><strong>{preview.summary.duplicates}</strong></div>
    </div>{preview.preview.length?<div className="table-wrap"><table><thead><tr><th>Company</th><th>Country</th><th>Email</th><th>Product</th></tr></thead><tbody>{preview.preview.slice(0,20).map((r,i)=><tr key={i}><td>{r.company_name}</td><td>{r.country}</td><td>{r.email||'Missing email'}</td><td>{r.product_interest||'—'}</td></tr>)}</tbody></table></div>:<EmptyState/>}</div>}
  </>
}

function Outreach() {
  const [rows,setRows]=useState([])
  const [buyers,setBuyers]=useState([])
  const [modal,setModal]=useState(null)
  const [notice,setNotice]=useState('')
  const load=()=>Promise.all([api('/api/outreach'),api('/api/buyers?page_size=100')]).then(([o,b])=>{setRows(o.items);setBuyers(b.items)}).catch(()=>setNotice('Unable to load outreach'))
  useEffect(() => { load() }, [])
  const save=async f=>{const payload={...f,outreach_date:f.outreach_date||null,follow_up_date:f.follow_up_date||null,contact_email:f.contact_email||null};try{modal?.id?await axios.put(`/api/outreach/${modal.id}`,payload):await axios.post('/api/outreach',payload);setModal(null);setNotice('Outreach record saved');load()}catch(e){setNotice(e.response?.data?.detail||'Save failed')}}
  const remove=async r=>{if(window.confirm('Delete this outreach record?')){await axios.delete(`/api/outreach/${r.id}`);setNotice('Outreach record deleted');load()}}
  return <>
    <PageHeader title="Outreach Management" description="Track communications and follow-ups"
      actions={<button className="button primary" onClick={()=>setModal({})}><Plus size={16}/> Add outreach</button>}/>
    {notice&&<div className="alert">{notice}</div>}
    <div className="card">{rows.length?<div className="table-wrap"><table><thead><tr><th>Buyer</th><th>Subject</th><th>Method</th><th>Outreach Date</th><th>Follow-up</th><th>Status</th><th>Actions</th></tr></thead><tbody>{rows.map(r=><tr key={r.id}><td>{buyers.find(b=>b.id===r.buyer_id)?.company_name||`Buyer #${r.buyer_id}`}</td><td>{r.subject||'—'}</td><td>{r.outreach_method||'—'}</td><td>{r.outreach_date||'—'}</td><td>{r.follow_up_date||'—'}</td><td><Status status={r.outreach_status}/></td><td><div className="row-actions"><button onClick={()=>setModal(r)}><Pencil size={15}/></button><button onClick={()=>remove(r)}><Trash2 size={15}/></button></div></td></tr>)}</tbody></table></div>:<EmptyState text="No outreach activity yet."/>}</div>
    {modal&&<OutreachModal record={modal.id?modal:null} buyers={buyers} onClose={()=>setModal(null)} onSave={save}/>}
  </>
}
function OutreachModal({record,buyers,onClose,onSave}) {
  const [f,setF]=useState({buyer_id:buyers[0]?.id||'',contact_email:'',subject:'',outreach_date:'',outreach_method:'Email',outreach_status:'Not Contacted',follow_up_date:'',notes:'',...record})
  const set=(k,v)=>setF(s=>({...s,[k]:v}))
  return <div className="modal-backdrop"><div className="modal"><div className="modal-header"><div><h2>{record?'Edit outreach':'Add outreach'}</h2><p>Real emails are sent only through a configured provider.</p></div><button onClick={onClose}><X size={18}/></button></div>
    <form onSubmit={e=>{e.preventDefault();onSave({...f,buyer_id:Number(f.buyer_id)})}}><div className="form-grid three">
      <Field label="Buyer *"><select required value={f.buyer_id} onChange={e=>set('buyer_id',e.target.value)}><option value="">Select buyer</option>{buyers.map(b=><option key={b.id} value={b.id}>{b.company_name}</option>)}</select></Field>
      <Field label="Contact Email"><input type="email" value={f.contact_email||''} onChange={e=>set('contact_email',e.target.value)}/></Field>
      <Field label="Subject"><input value={f.subject||''} onChange={e=>set('subject',e.target.value)}/></Field>
      <Field label="Outreach Date"><input type="date" value={f.outreach_date||''} onChange={e=>set('outreach_date',e.target.value)}/></Field>
      <Field label="Outreach Method"><Select value={f.outreach_method} onChange={v=>set('outreach_method',v)} options={['Email','Phone','LinkedIn','Trade Show','Meeting','Other']}/></Field>
      <Field label="Outreach Status"><Select value={f.outreach_status} onChange={v=>set('outreach_status',v)} options={['Not Contacted','Draft','Sent','Replied','Interested','Not Interested','Follow-up Required']}/></Field>
      <Field label="Follow-up Date"><input type="date" value={f.follow_up_date||''} onChange={e=>set('follow_up_date',e.target.value)}/></Field>
      <Field label="Notes" wide><textarea value={f.notes||''} onChange={e=>set('notes',e.target.value)}/></Field>
    </div><div className="modal-actions"><button type="button" className="button secondary" onClick={onClose}>Cancel</button><button className="button primary">Save activity</button></div></form></div></div>
}

function Analytics() {
  const [data,setData]=useState(null)
  const [error,setError]=useState('')
  useEffect(() => { api('/api/analytics/overview').then(setData).catch(()=>setError('Unable to load analytics')) }, [])
  return <>
    <PageHeader title="Analytics & Reports" description="Database-backed discovery and outreach reporting"
      actions={<div className="button-row"><button className="button secondary" onClick={()=>window.open(`${axios.defaults.baseURL}/api/export/csv`,'_blank')}><Download size={16}/> CSV report</button><button className="button primary" onClick={()=>window.open(`${axios.defaults.baseURL}/api/export/excel`,'_blank')}><Download size={16}/> Excel report</button></div>}/>
    {error&&<div className="alert error">{error}</div>}
    {data&&<div className="chart-grid">
      <ChartCard title="Buyers by Country"><ChartBar data={data.by_country}/></ChartCard>
      <ChartCard title="Buyers by Industry"><ChartPie data={data.by_industry}/></ChartCard>
      <ChartCard title="By Product Category"><ChartBar data={data.by_product}/></ChartCard>
      <ChartCard title="Discovery Source Comparison"><ChartPie data={data.by_source}/></ChartCard>
      <ChartCard title="Verification Statistics"><ChartPie data={data.verification}/></ChartCard>
      <ChartCard title="Outreach Performance"><ChartBar data={data.outreach}/></ChartCard>
    </div>}
  </>
}

function SettingsPage() {
  return <>
    <PageHeader title="Settings" description="Application and environment configuration"/>
    <div className="settings-grid">
      <div className="card"><div className="card-title"><h2>Demo account</h2></div><div className="settings-row"><span>Account</span><strong>demo@export.demo</strong></div><div className="settings-row"><span>Authentication</span><strong>JWT session</strong></div></div>
      <div className="card"><div className="card-title"><h2>Environment</h2></div><p className="muted">Configure <code>VITE_API_URL</code> for the frontend and database/JWT secrets in the backend environment. PostgreSQL is supported through <code>DATABASE_URL</code>.</p></div>
    </div>
  </>
}

function Login() {
  const [form,setForm]=useState({email:'demo@export.demo',password:'Demo@123'})
  const [error,setError]=useState('')
  const navigate=useNavigate()
  const submit=async e=>{e.preventDefault();try{const r=await axios.post('/api/auth/login',form);localStorage.setItem('token',r.data.access_token);axios.defaults.headers.common.Authorization=`Bearer ${r.data.access_token}`;navigate('/')}catch(err){setError(err.response?.data?.detail||'Login failed')}}
  return <div className="login-page"><form className="login-card" onSubmit={submit}><div className="brand centered"><div className="brand-mark"><Globe2 size={20}/></div><div><strong>ExportIntel</strong><span>Buyer Discovery</span></div></div><h1>Welcome back</h1><p>Sign in to manage international buyers.</p>{error&&<div className="alert error">{error}</div>}<Field label="Email"><input type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})}/></Field><Field label="Password"><input type="password" value={form.password} onChange={e=>setForm({...form,password:e.target.value})}/></Field><button className="button primary full">Sign in</button></form></div>
}

function Field({label,children,wide=false}) {
  return <label className={`field ${wide?'wide':''}`}><span>{label}</span>{children}</label>
}
function Select({value,onChange,options=[]}) {
  return <select value={value||''} onChange={e=>onChange(e.target.value)}><option value="">All / Not set</option>{options.map(o=><option key={o} value={o}>{o}</option>)}</select>
}

export default function App() {
  return <BrowserRouter><AppShell/></BrowserRouter>
}
