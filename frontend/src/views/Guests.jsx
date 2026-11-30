import { useMemo, useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { api } from '../api/client'
import { useHotelData } from '../hooks/useHotelData'
import { formatIsoDate, formatShort } from '../lib/dates'
import { fullName, plural } from '../lib/hotel'
import { GuestForm } from '../components/forms'
import { Avatar, ConfirmDialog, StatePanel } from '../components/ui'

export default function Guests() {
  const { status, guests, guestsError, stays, reload, perform } = useHotelData()
  const [formOpen, setFormOpen] = useState(false)
  const [toDelete, setToDelete] = useState(null)

  const stayById = useMemo(() => new Map(stays.map((s) => [s.id, s])), [stays])
  const sorted = useMemo(() => guests.slice().sort((a, b) => fullName(a).localeCompare(fullName(b), 'pt-BR')), [guests])

  const confirmDelete = async () => {
    const result = await perform(() => api.deleteGuest(toDelete.id), `${fullName(toDelete)} removido.`)
    if (result.ok) setToDelete(null)
  }

  const failed = guestsError && !guests.length

  return (
    <div className="sf-page">
      <div className="sf-page__head">
        <div>
          <span className="sf-muted">{plural(guests.length, 'hóspede cadastrado', 'hóspedes cadastrados')}</span>
          <h1>Hóspedes</h1>
        </div>
        <button type="button" className="sf-btn sf-btn--dark" onClick={() => setFormOpen(true)}><Plus size={16} aria-hidden="true" /> Novo hóspede</button>
      </div>

      <section className="sf-card" aria-labelledby="guests-title">
        <div className="sf-card__head">
          <h2 id="guests-title">Todos os hóspedes</h2>
        </div>

        {status === 'loading' && <StatePanel kind="loading" title="Carregando hóspedes…" />}
        {status !== 'loading' && failed && (
          <StatePanel kind="error" title="Não foi possível carregar os hóspedes." action={<button type="button" className="sf-btn sf-btn--dark" onClick={reload}>Tentar de novo</button>}>{guestsError}</StatePanel>
        )}
        {status !== 'loading' && !failed && (sorted.length ? (
          <div className="sf-table-wrap">
            <table className="sf-table">
              <thead>
                <tr>
                  <th scope="col">Nome</th>
                  <th scope="col">Nacionalidade</th>
                  <th scope="col">Telefone</th>
                  <th scope="col">Nascimento</th>
                  <th scope="col">Reserva</th>
                  <th scope="col"><span className="sf-sr-only">Ações</span></th>
                </tr>
              </thead>
              <tbody>
                {sorted.map((guest) => {
                  const stay = guest.reservationId != null ? stayById.get(guest.reservationId) : null
                  return (
                    <tr key={guest.id}>
                      <td>
                        <span className="sf-rowlink sf-rowlink--static">
                          <Avatar name={fullName(guest)} tone="face" />
                          <span className="sf-strong">{fullName(guest)}</span>
                        </span>
                      </td>
                      <td>{guest.nacionalidade}</td>
                      <td className="sf-nowrap">{guest.telefone}</td>
                      <td className="sf-nowrap">{formatIsoDate(guest.birthDate)}</td>
                      <td className="sf-nowrap">
                        {stay ? <span><span className="sf-strong">#{stay.id}</span> <span className="sf-muted">{formatShort(stay.inDay)} até {formatShort(stay.outDay)}</span></span> : <span className="sf-muted">Sem reserva</span>}
                      </td>
                      <td className="sf-num">
                        <button type="button" className="sf-icon-btn sf-icon-btn--danger" aria-label={`Remover ${fullName(guest)}`} onClick={() => setToDelete(guest)}>
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <StatePanel kind="empty" title="Nenhum hóspede cadastrado." action={<button type="button" className="sf-btn sf-btn--dark" onClick={() => setFormOpen(true)}>Cadastrar o primeiro hóspede</button>} />
        ))}
      </section>

      <GuestForm open={formOpen} onClose={() => setFormOpen(false)} />
      <ConfirmDialog
        open={Boolean(toDelete)}
        title={toDelete ? `Remover ${fullName(toDelete)}?` : ''}
        description="O cadastro do hóspede é apagado. Isso não pode ser desfeito."
        confirmLabel="Remover hóspede"
        onConfirm={confirmDelete}
        onClose={() => setToDelete(null)}
      />
    </div>
  )
}
