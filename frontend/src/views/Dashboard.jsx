import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { api } from '../api/client'
import { useHotelData } from '../hooks/useHotelData'
import { formatDayMonth, formatLong, formatShort, formatWeekday, today } from '../lib/dates'
import { STATUS, agenda, dayProgress, formatMoney, joinNames, movementForDay, nextAction, plural, staysTonight } from '../lib/hotel'
import ReservationDetail, { ACTION_LABEL } from '../components/ReservationDetail'
import { GuestForm } from '../components/forms'
import { Avatar, ConfirmDialog, StatePanel } from '../components/ui'

const TABS = [
  { key: 'in', label: 'Chegadas', empty: 'Nenhuma chegada neste dia.' },
  { key: 'stay', label: 'Hospedados', empty: 'Nenhum hóspede no meio da estadia neste dia.' },
  { key: 'out', label: 'Saídas', empty: 'Nenhuma saída neste dia.' }
]

const timeFmt = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' })

export default function Dashboard() {
  const { status, error, guestsError, stays, fetchedAt, reload, perform } = useHotelData()
  const realToday = today()
  const [day, setDay] = useState(realToday)
  const [tab, setTab] = useState('in')
  const [selectedId, setSelectedId] = useState(null)
  const [busyId, setBusyId] = useState(null)
  const [toCancel, setToCancel] = useState(null)
  const [guestFormFor, setGuestFormFor] = useState(null)

  const movement = useMemo(() => movementForDay(stays, day), [stays, day])
  const progress = useMemo(() => dayProgress(stays, day), [stays, day])
  const tonight = useMemo(() => staysTonight(stays, day), [stays, day])
  const week = useMemo(() => agenda(stays, day), [stays, day])

  if (status === 'loading') return <StatePanel kind="loading" title="Carregando o painel…" />
  if (status === 'error' && !stays.length) {
    return (
      <StatePanel kind="error" title="Não foi possível carregar as reservas." action={<button type="button" className="sf-btn sf-btn--dark" onClick={reload}>Tentar de novo</button>}>
        {error}
      </StatePanel>
    )
  }

  const isToday = day === realToday
  const rows = movement[tab]
  const currentTab = TABS.find((t) => t.key === tab)
  const selected = stays.find((s) => s.id === selectedId) ?? rows[0] ?? movement.in[0] ?? movement.stay[0] ?? movement.out[0] ?? tonight[0] ?? null
  const guestsTonight = tonight.flatMap((s) => s.guests)
  const maxOccupied = Math.max(1, ...week.map((w) => w.occupied))

  const changeDay = (next) => { setDay(next); setSelectedId(null) }

  // Em telas estreitas o detalhe fica abaixo da lista: leva o usuário até ele.
  const select = (id) => {
    setSelectedId(id)
    if (window.matchMedia('(max-width: 1180px)').matches) {
      requestAnimationFrame(() => document.getElementById('detalhe-reserva')?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }))
    }
  }

  const runAction = async (action, stay) => {
    setBusyId(stay.id)
    await perform(
      () => (action === 'check-in' ? api.checkIn(stay.id) : api.checkOut(stay.id)),
      `${action === 'check-in' ? 'Check-in' : 'Check-out'} feito na reserva #${stay.id}.`
    )
    setBusyId(null)
  }

  const confirmCancel = async () => {
    const result = await perform(() => api.cancelReservation(toCancel.id), `Reserva #${toCancel.id} cancelada.`)
    if (result.ok) setToCancel(null)
  }

  const selectFromAgenda = (stay) => {
    select(stay.id)
    const tabForDay = TABS.find((t) => movement[t.key].includes(stay))
    if (tabForDay) setTab(tabForDay.key)
  }

  return (
    <div className="sf-page sf-page--split">
      <div className="sf-page__main">
        <div className="sf-page__head">
          <div>
            <span className="sf-muted">{formatLong(day)}</span>
            <h1>Painel de operação</h1>
          </div>
          <div className="sf-daynav" role="group" aria-label="Escolher dia">
            <button type="button" className="sf-btn sf-btn--outline sf-btn--square" onClick={() => changeDay(day - 1)} aria-label="Dia anterior"><ChevronLeft size={18} /></button>
            <button type="button" className="sf-btn sf-btn--outline" onClick={() => changeDay(realToday)} disabled={isToday}>Hoje</button>
            <button type="button" className="sf-btn sf-btn--outline sf-btn--square" onClick={() => changeDay(day + 1)} aria-label="Próximo dia"><ChevronRight size={18} /></button>
          </div>
        </div>

        {guestsError && <p className="sf-banner" role="alert">Os hóspedes não carregaram ({guestsError}). Os nomes podem não aparecer.</p>}
        {!isToday && <p className="sf-banner sf-banner--info">Você está vendo {formatDayMonth(day)}. Check-in e check-out só ficam disponíveis no dia de hoje.</p>}

        <section className="sf-card" aria-labelledby="movement-title">
          <div className="sf-card__head">
            <h2 id="movement-title">{isToday ? 'Movimento de hoje' : `Movimento de ${formatDayMonth(day)}`}</h2>
            {fetchedAt && <span className="sf-muted sf-small">Atualizado às {timeFmt.format(fetchedAt)}</span>}
          </div>
          <div className="sf-movement">
            <ProgressBlock label="Check-ins" tone="in" done={progress.checkIns.done.length} pending={progress.checkIns.pending}
              emptyText="Nenhuma chegada neste dia" doneText="Todos os check-ins feitos" pendingSuffix="" />
            <ProgressBlock label="Check-outs" tone="out" done={progress.checkOuts.done.length} pending={progress.checkOuts.pending}
              emptyText="Nenhuma saída neste dia" doneText="Todos os check-outs feitos" pendingSuffix=", até 12h" />
            <div className="sf-movement__item">
              <div className="sf-movement__top">
                <span className="sf-movement__label">Na casa esta noite</span>
                <span className="sf-muted"><strong className="sf-movement__num">{guestsTonight.length}</strong> {guestsTonight.length === 1 ? 'hóspede' : 'hóspedes'}</span>
              </div>
              <div className="sf-faces" aria-hidden="true">
                {guestsTonight.slice(0, 6).map((g) => <Avatar key={g.id} name={`${g.nome} ${g.sobrenome}`} size="sm" tone="face" />)}
                {guestsTonight.length > 6 && <span className="sf-faces__more">+{guestsTonight.length - 6}</span>}
              </div>
              <span className="sf-muted sf-small">{plural(tonight.length, 'reserva ocupa', 'reservas ocupam')} a noite</span>
            </div>
          </div>
        </section>

        <section className="sf-card" aria-labelledby="list-title">
          <div className="sf-card__head">
            <div className="sf-card__title">
              <h2 id="list-title">{currentTab.label}</h2>
              <span className="sf-muted">{plural(rows.length, 'reserva', 'reservas')}</span>
            </div>
            <div className="sf-segmented" role="group" aria-label="Movimento do dia">
              {TABS.map((t) => (
                <button key={t.key} type="button" aria-pressed={tab === t.key} className="sf-segmented__btn" onClick={() => { setTab(t.key); setSelectedId(null) }}>
                  <span className={`sf-dot sf-fill--${t.key}`} aria-hidden="true" />{t.label} <span className="sf-muted">{movement[t.key].length}</span>
                </button>
              ))}
            </div>
          </div>
          {rows.length ? (
            <div className="sf-table-wrap">
              <table className="sf-table">
                <thead>
                  <tr>
                    <th scope="col">Hóspede</th>
                    <th scope="col">Reserva</th>
                    <th scope="col">Período</th>
                    <th scope="col">Diárias</th>
                    <th scope="col">Pagamento</th>
                    <th scope="col" className="sf-num">Valor</th>
                    <th scope="col"><span className="sf-sr-only">Ação</span></th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((stay) => {
                    const action = nextAction(stay, day, realToday)
                    const isSelected = selected?.id === stay.id
                    return (
                      <tr key={stay.id} className={isSelected ? 'is-selected' : undefined} data-tone={tab} onClick={() => select(stay.id)}>
                        <td>
                          <button type="button" className="sf-rowlink" aria-current={isSelected ? 'true' : undefined} onClick={(e) => { e.stopPropagation(); select(stay.id) }}>
                            <Avatar name={stay.mainGuest} tone={tab} />
                            <span className="sf-rowlink__text">
                              <span className={stay.mainGuest ? 'sf-strong' : 'sf-muted'}>{stay.mainGuest ?? 'Sem hóspede vinculado'}</span>
                              <span className="sf-muted sf-small">{guestSummary(stay)}</span>
                            </span>
                          </button>
                        </td>
                        <td className="sf-strong sf-tabular">#{stay.id}</td>
                        <td className="sf-nowrap">{formatShort(stay.inDay)} até {formatShort(stay.outDay)}</td>
                        <td>{stay.nights}</td>
                        <td className="sf-muted-ink">{stay.paymentMethod}</td>
                        <td className="sf-num sf-strong">{formatMoney(stay.value)}</td>
                        <td className="sf-num">
                          {action ? (
                            <button type="button" className={`sf-btn sf-btn--sm sf-btn--${action === 'check-in' ? 'in' : 'out'}`} disabled={busyId === stay.id}
                              onClick={(e) => { e.stopPropagation(); runAction(action, stay) }}>
                              {busyId === stay.id ? 'Aguarde…' : ACTION_LABEL[action]}
                            </button>
                          ) : (
                            <RowStatus stay={stay} tab={tab} />
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <StatePanel kind="empty" title={currentTab.empty} />
          )}
        </section>

        <section className="sf-card" aria-labelledby="agenda-title">
          <div className="sf-card__head">
            <h2 id="agenda-title">Agenda da semana</h2>
            <div className="sf-legend">
              <span><span className="sf-dot sf-fill--in" aria-hidden="true" />Entrada</span>
              <span><span className="sf-dot sf-fill--out" aria-hidden="true" />Saída</span>
            </div>
          </div>
          <div className="sf-agenda-wrap">
            <ol className="sf-agenda">
              {week.map((d) => {
                const items = [
                  ...d.departures.map((s) => ({ stay: s, kind: 'out', text: 'Saída' })),
                  ...d.arrivals.map((s) => ({ stay: s, kind: 'in', text: `Entrada, ${plural(s.nights, 'diária', 'diárias')}` }))
                ]
                return (
                  <li key={d.day} className={`sf-agenda__day${d.day === realToday ? ' is-today' : ''}`}>
                    <div className="sf-agenda__head">
                      <span className="sf-agenda__wd">
                        <strong>{d.day === realToday ? 'Hoje' : formatWeekday(d.day)}</strong>
                        <span className="sf-muted sf-small">{formatDayMonth(d.day)}</span>
                      </span>
                      <span className="sf-muted sf-small">{plural(d.occupied, 'reserva', 'reservas')}</span>
                      <span className="sf-bar sf-bar--thin" title="Reservas ocupando a noite" aria-hidden="true">
                        <span className={`sf-bar__fill ${d.day === realToday ? 'sf-fill--stay' : 'sf-fill--muted'}`} style={{ width: `${(d.occupied / maxOccupied) * 100}%` }} />
                      </span>
                    </div>
                    <div className="sf-agenda__items">
                      {items.length ? items.map(({ stay, kind, text }) => (
                        <button key={`${kind}-${stay.id}`} type="button" className={`sf-agenda__item${selected?.id === stay.id ? ' is-selected' : ''}`} onClick={() => selectFromAgenda(stay)}>
                          <span className="sf-agenda__name">{stay.mainGuest ?? `Reserva #${stay.id}`}</span>
                          <span className="sf-agenda__meta"><span className={`sf-dot sf-fill--${kind}`} aria-hidden="true" />{text}</span>
                        </button>
                      )) : <span className="sf-muted sf-small sf-agenda__empty">Sem movimento</span>}
                    </div>
                  </li>
                )
              })}
            </ol>
          </div>
        </section>
      </div>

      <aside id="detalhe-reserva" className="sf-page__aside" aria-label="Detalhes da reserva">
        {selected ? (
          <ReservationDetail
            stay={selected}
            day={day}
            realToday={realToday}
            busy={busyId === selected.id}
            onAction={runAction}
            onCancel={setToCancel}
            onAddGuest={setGuestFormFor}
          />
        ) : (
          <StatePanel kind="empty" title="Nenhuma reserva neste dia">Escolha outro dia ou crie uma nova reserva.</StatePanel>
        )}
      </aside>

      <ConfirmDialog
        open={Boolean(toCancel)}
        title={toCancel ? `Cancelar a reserva #${toCancel.id}?` : ''}
        description="A reserva fica marcada como cancelada e sai do painel. Isso não pode ser desfeito."
        confirmLabel="Cancelar reserva"
        onConfirm={confirmCancel}
        onClose={() => setToCancel(null)}
      />
      <GuestForm open={Boolean(guestFormFor)} reservationId={guestFormFor?.id} onClose={() => setGuestFormFor(null)} />
    </div>
  )
}

function guestSummary(stay) {
  if (!stay.guests.length) return plural(stay.nights, 'diária', 'diárias')
  return `${plural(stay.guests.length, 'hóspede', 'hóspedes')}, ${stay.guests[0].nacionalidade.toLowerCase()}`
}

const ROW_STATUS = {
  in: { HOSPEDADA: ['✓ Check-in feito', 'in'], FINALIZADA: ['✓ Check-in feito', 'in'], CONFIRMADA: ['Confirmada'] },
  stay: { HOSPEDADA: ['Hospedado'], CONFIRMADA: ['Check-in pendente'] },
  out: { FINALIZADA: ['✓ Check-out feito', 'out'], HOSPEDADA: ['Hospedado'], CONFIRMADA: ['Sem check-in'] }
}

function RowStatus({ stay, tab }) {
  const [label, tone] = ROW_STATUS[tab][stay.status] ?? ['']
  return <span className={tone ? `sf-done sf-ink--${tone}` : 'sf-muted sf-small'}>{label}</span>
}

function ProgressBlock({ label, tone, done, pending, emptyText, doneText, pendingSuffix }) {
  const total = done + pending.length
  return (
    <div className="sf-movement__item">
      <div className="sf-movement__top">
        <span className="sf-movement__label">{label}</span>
        <span className="sf-muted"><strong className="sf-movement__num">{done}</strong> de {total}</span>
      </div>
      <div className="sf-steps" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}>
        {total === 0 && <span className="sf-steps__seg" />}
        {total > 0 && total <= 12 && Array.from({ length: total }, (_, i) => <span key={i} className={`sf-steps__seg${i < done ? ` sf-fill--${tone}` : ''}`} />)}
        {total > 12 && <span className="sf-steps__seg"><span className={`sf-bar__fill sf-fill--${tone}`} style={{ width: `${(done / total) * 100}%` }} /></span>}
      </div>
      <span className="sf-muted sf-small">
        {total === 0 ? emptyText : pending.length === 0 ? doneText : `${pending.length === 1 ? 'Falta' : 'Faltam'} ${joinNames(pending.map((s) => s.mainGuest ?? `reserva #${s.id}`))}${pendingSuffix}`}
      </span>
    </div>
  )
}
