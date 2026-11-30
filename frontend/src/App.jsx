import { Navigate, Route, Routes } from 'react-router-dom'
import AppHeader from './components/AppHeader'
import { Notice } from './components/ui'
import { HotelDataProvider, useHotelData } from './hooks/useHotelData'
import Dashboard from './views/Dashboard'
import Guests from './views/Guests'
import Reservations from './views/Reservations'

function Shell() {
  const { notice, dismissNotice } = useHotelData()
  return (
    <div className="sf-app">
      <a className="sf-skip" href="#conteudo">Pular para o conteúdo</a>
      <AppHeader />
      <main id="conteudo" className="sf-main">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/reservas" element={<Reservations />} />
          <Route path="/hospedes" element={<Guests />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Notice notice={notice} onDismiss={dismissNotice} />
    </div>
  )
}

export default function App() {
  return (
    <HotelDataProvider>
      <Shell />
    </HotelDataProvider>
  )
}
