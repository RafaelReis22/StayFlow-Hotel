import { useEffect, useState } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { Plus, Search } from 'lucide-react'

const NAV = [
  { to: '/', label: 'Painel', end: true },
  { to: '/reservas', label: 'Reservas' },
  { to: '/hospedes', label: 'Hóspedes' }
]

export default function AppHeader() {
  const navigate = useNavigate()
  const location = useLocation()
  const [query, setQuery] = useState('')

  // Mantém o campo igual à busca da página de reservas (ex.: depois de "Limpar busca").
  useEffect(() => {
    setQuery(location.pathname === '/reservas' ? new URLSearchParams(location.search).get('q') ?? '' : '')
  }, [location.pathname, location.search])

  const onSearch = (e) => {
    e.preventDefault()
    const q = query.trim()
    navigate(q ? `/reservas?q=${encodeURIComponent(q)}` : '/reservas')
  }

  return (
    <header className="sf-header">
      <a className="sf-brand" href="/" onClick={(e) => { e.preventDefault(); navigate('/') }}>
        <span className="sf-brand__mark" aria-hidden="true">S</span>
        <span className="sf-brand__name">StayFlow</span>
      </a>
      <nav className="sf-nav" aria-label="Navegação principal">
        {NAV.map((item) => (
          <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => `sf-nav__link${isActive ? ' is-active' : ''}`}>
            {item.label}
          </NavLink>
        ))}
      </nav>
      <div className="sf-header__tools">
        <form className="sf-search" role="search" onSubmit={onSearch}>
          <Search size={16} aria-hidden="true" />
          <label htmlFor="sf-search" className="sf-sr-only">Buscar hóspede ou reserva</label>
          <input id="sf-search" type="search" placeholder="Buscar hóspede ou reserva" value={query} onChange={(e) => setQuery(e.target.value)} />
        </form>
        <button type="button" className="sf-btn sf-btn--dark" onClick={() => navigate('/reservas?nova=1')}>
          <Plus size={16} aria-hidden="true" /> Nova reserva
        </button>
      </div>
    </header>
  )
}
