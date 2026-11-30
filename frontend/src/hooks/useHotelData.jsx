import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { api, errorMessage } from '../api/client'
import { buildStays } from '../lib/hotel'

const HotelDataContext = createContext(null)

/**
 * Carrega reservas e hóspedes uma vez para o app inteiro e expõe:
 * - status de carregamento/erro por recurso (hóspedes podem falhar sem derrubar o painel);
 * - `perform` para executar uma ação, recarregar os dados e mostrar o resultado num aviso.
 */
export function HotelDataProvider({ children }) {
  const [state, setState] = useState({ status: 'loading', reservations: [], guests: [], error: null, guestsError: null, fetchedAt: null })
  const [notice, setNotice] = useState(null)
  const noticeTimer = useRef(null)

  const reload = useCallback(async () => {
    const [reservations, guests] = await Promise.allSettled([api.listReservations(), api.listGuests()])
    setState((prev) => ({
      status: reservations.status === 'fulfilled' ? 'ready' : 'error',
      reservations: reservations.status === 'fulfilled' ? reservations.value : prev.reservations,
      guests: guests.status === 'fulfilled' ? guests.value : prev.guests,
      error: reservations.status === 'rejected' ? errorMessage(reservations.reason) : null,
      guestsError: guests.status === 'rejected' ? errorMessage(guests.reason) : null,
      fetchedAt: new Date()
    }))
  }, [])

  useEffect(() => { reload() }, [reload])
  useEffect(() => () => clearTimeout(noticeTimer.current), [])

  const showNotice = useCallback((type, text) => {
    clearTimeout(noticeTimer.current)
    setNotice({ type, text })
    noticeTimer.current = setTimeout(() => setNotice(null), 6000)
  }, [])

  const perform = useCallback(async (action, successText) => {
    try {
      const result = await action()
      await reload()
      if (successText) showNotice('success', successText)
      return { ok: true, result }
    } catch (error) {
      const text = errorMessage(error)
      showNotice('error', text)
      return { ok: false, error: text }
    }
  }, [reload, showNotice])

  const stays = useMemo(() => buildStays(state.reservations, state.guests), [state.reservations, state.guests])

  const value = useMemo(
    () => ({ ...state, stays, reload, perform, showNotice, notice, dismissNotice: () => setNotice(null) }),
    [state, stays, reload, perform, showNotice, notice]
  )

  return <HotelDataContext.Provider value={value}>{children}</HotelDataContext.Provider>
}

export function useHotelData() {
  const ctx = useContext(HotelDataContext)
  if (!ctx) throw new Error('useHotelData precisa estar dentro de <HotelDataProvider>.')
  return ctx
}
