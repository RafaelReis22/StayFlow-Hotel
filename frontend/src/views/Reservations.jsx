import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Trash2 } from 'lucide-react'
import { api } from '../api/client'
import { useHotelData } from '../hooks/useHotelData'
import { formatShort, today } from '../lib/dates'
import { STATUS, STATUS_LABEL, formatMoney, plural } from '../lib/hotel'
import { stayBadge } from '../components/ReservationDetail'
import { GuestForm, ReservationForm } from '../components/forms'
import { Avatar, ConfirmDialog, StatePanel } from '../components/ui'

const FILTERS = [
  { key: 'ALL', label: 'Todas' },
  { key: STATUS.CONFIRMADA, label: 'Confirmadas' },
  { key: STATUS.HOSPEDADA, label: 'Hospedadas' },
  { key: STATUS.FINALIZADA, label: 'Finalizadas' },
  { key: STATUS.CANCELADA, label: 'Canceladas' }
]

const normalize = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

export default function Reservations() {
  const { status, error, stays, reload, perform } = useHotelData()
  const [params, setParams] = useSearchParams()
  const [filter, setFilter] = useState('ALL')
  const [toDelete, setToDelete] = useState(null)
  const [guestFormFor, setGuestFormFor] = useState(null)
  const query = params.get('q') ?? ''
  const formOpen = params.get('nova') === '1'

  const setParam = (key, value) => {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
  }

  // A busca do topo leva para cá; ao chegar com uma busca nova, mostra todas as situações.
  useEffect(() => { if (query) setFilter('ALL') }, [query])

  const visible = useMemo(() => {
    const q = normalize(query.trim().replace(/^#/, ''))
    return stays
      .filter((s) => filter === 'ALL' || s.status === filter)
      .filter((s) => !q || String(s.id) === q || s.guests.some((g) => normalize(`${g.nome} ${g.sobrenome}`).includes(q)))
      .sort((a, b) => b.inDay - a.inDay || b.id - a.id)
  }, [stays, filter, query])

  const confirmDelete = async () => {
    const result = await perform(() => api.deleteReservation(toDelete.id), `Reserva #${toDelete.id} excluída.`)
    if (result.ok) setToDelete(null)
  }

  const counts = useMemo(() => {
    const c = { ALL: stays.length }
    for (const s of stays) c[s.status] = (c[s.status] ?? 0) + 1
    return c
  }, [stays])

  return (
    <div className="sf-page">
      <div className="sf-page__head">
        <div>
          <span className="sf-muted">{plural(stays.length, 'reserva cadastrada', 'reservas cadastradas')}</span>
          <h1>Reservas</h1>
        </div>
      </div>

      <section className="sf-card" aria-labelledby="res-title">
        <div className="sf-card__head">
          <div className="sf-card__title">
            <h2 id="res-title">{query ? `Resultados para “${query}”` : 'Todas as reservas'}</h2>
            {query && <button type="button" className="sf-btn sf-btn--text" onClick={() => setParam('q', '')}>Limpar busca</button>}
          </div>
          <div className="sf-segmented" role="group" aria-label="Filtrar por situação">
            {FILTERS.map((f) => (
              <button key={f.key} type="button" className="sf-segmented__btn" aria-pressed={filter === f.key} onClick={() => setFilter(f.key)}>
                {f.label} <span className="sf-muted">{counts[f.key] ?? 0}</span>
              </button>
            ))}
          </div>
        </div>

        {status === 'loading' && <StatePanel kind="loading" title="Carregando reservas…" />}
        {status === 'error' && !stays.length && (
          <StatePanel kind="error" title="Não foi possível carregar as reservas." action={<button type="button" className="sf-btn sf-btn--dark" onClick={reload}>Tentar de novo</button>}>{error}</StatePanel>
        )}
        {status !== 'loading' && !(status === 'error' && !stays.length) && (visible.length ? (
          <div className="sf-table-wrap">
            <table className="sf-table">
              <thead>
                <tr>
                  <th scope="col">Hóspede</th>
                  <th scope="col">Reserva</th>
                  <th scope="col">Período</th>
                  <th scope="col">Diárias</th>
                  <th scope="col">Pagamento</th>
                  <th scope="col">Situação</th>
                  <th scope="col" className="sf-num">Valor</th>
                  <th scope="col"><span className="sf-sr-only">Ações</span></th>
                </tr>
              </thead>
              <tbody>
                {visible.map((stay) => {
                  const badge = stay.status === STATUS.CONFIRMADA || stay.status === STATUS.HOSPEDADA ? stayBadge(stay, today()) : { label: STATUS_LABEL[stay.status], tone: stay.status === STATUS.FINALIZADA ? 'out' : 'neutral' }
                  return (
                    <tr key={stay.id}>
                      <td>
                        <span className="sf-rowlink sf-rowlink--static">
                          <Avatar name={stay.mainGuest} tone={badge.tone} />
                          <span className="sf-rowlink__text">
                            <span className={stay.mainGuest ? 'sf-strong' : 'sf-muted'}>{stay.mainGuest ?? 'Sem hóspede vinculado'}</span>
                            <span className="sf-muted sf-small">{stay.guests.length ? plural(stay.guests.length, 'hóspede', 'hóspedes') : 'Nenhum hóspede'}</span>
                          </span>
                        </span>
                      </td>
                      <td className="sf-strong sf-tabular">#{stay.id}</td>
                      <td className="sf-nowrap">{formatShort(stay.inDay)} até {formatShort(stay.outDay)}</td>
                      <td>{stay.nights}</td>
                      <td className="sf-muted-ink">{stay.paymentMethod}</td>
                      <td><span className={`sf-chip sf-chip--sm sf-tone--${badge.tone}`}>{badge.label}</span></td>
                      <td className="sf-num sf-strong">{formatMoney(stay.value)}</td>
                      <td className="sf-num sf-nowrap">
                        {(stay.status === STATUS.CONFIRMADA || stay.status === STATUS.HOSPEDADA) && (
                          <button type="button" className="sf-btn sf-btn--text" onClick={() => setGuestFormFor(stay)}>Adicionar hóspede</button>
                        )}
                        <button type="button" className="sf-icon-btn sf-icon-btn--danger" aria-label={`Excluir reserva #${stay.id}`} onClick={() => setToDelete(stay)}>
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : stays.length ? (
          <StatePanel kind="empty" title="Nenhuma reserva encontrada.">Tente outro filtro ou outra busca.</StatePanel>
        ) : (
          <StatePanel kind="empty" title="Nenhuma reserva ainda." action={<button type="button" className="sf-btn sf-btn--dark" onClick={() => setParam('nova', '1')}>Criar a primeira reserva</button>} />
        ))}
      </section>

      <ReservationForm open={formOpen} onClose={() => setParam('nova', '')} onCreated={(created) => setGuestFormFor({ id: created.id })} />
      <GuestForm open={Boolean(guestFormFor)} reservationId={guestFormFor?.id} onClose={() => setGuestFormFor(null)} />
      <ConfirmDialog
        open={Boolean(toDelete)}
        title={toDelete ? `Excluir a reserva #${toDelete.id}?` : ''}
        description="A reserva é apagada e os hóspedes ficam sem reserva vinculada. Isso não pode ser desfeito."
        confirmLabel="Excluir reserva"
        onConfirm={confirmDelete}
        onClose={() => setToDelete(null)}
      />
    </div>
  )
}
