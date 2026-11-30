import { UserPlus } from 'lucide-react'
import { formatDayMonth, formatIsoDate } from '../lib/dates'
import { STATUS, fullName, formatMoney, nextAction, nightsElapsed, plural } from '../lib/hotel'
import { Avatar } from './ui'

/** Situação da reserva no dia visto: texto do selo e tom de cor (in/stay/out/neutral). */
export function stayBadge(stay, day) {
  switch (stay.status) {
    case STATUS.CANCELADA:
      return { label: 'Cancelada', tone: 'neutral' }
    case STATUS.FINALIZADA:
      return { label: 'Check-out feito', tone: 'out' }
    case STATUS.HOSPEDADA:
      return stay.outDay <= day ? { label: 'Sai hoje', tone: 'out' } : { label: 'Hospedado', tone: 'stay' }
    default:
      if (stay.inDay === day) return { label: 'Chega hoje', tone: 'in' }
      if (stay.inDay > day) return { label: `Chega em ${formatDayMonth(stay.inDay)}`, tone: 'neutral' }
      return { label: 'Check-in pendente', tone: 'in' }
  }
}

export const ACTION_LABEL = { 'check-in': 'Fazer check-in', 'check-out': 'Fazer check-out' }

export default function ReservationDetail({ stay, day, realToday, busy, onAction, onCancel, onAddGuest }) {
  const badge = stayBadge(stay, day)
  const action = nextAction(stay, day, realToday)
  const elapsed = nightsElapsed(stay, day)
  // Hospedado: a diária em andamento conta; finalizada: estadia completa.
  const shown = stay.status === STATUS.FINALIZADA ? stay.nights : stay.status === STATUS.HOSPEDADA ? Math.min(elapsed + 1, stay.nights) : elapsed
  const progressText = stay.status === STATUS.FINALIZADA
    ? 'Estadia encerrada'
    : stay.status === STATUS.HOSPEDADA
      ? `Diária ${shown} de ${stay.nights}`
      : elapsed === 0 ? 'Estadia ainda não começou' : 'Check-in ainda não feito'

  const title = stay.mainGuest ?? 'Sem hóspede vinculado'

  return (
    <div className="sf-detail">
      <div className="sf-detail__head">
        <div className="sf-detail__who">
          <Avatar name={stay.mainGuest} tone={badge.tone} size="lg" />
          <div>
            <span className="sf-muted">Reserva #{stay.id}</span>
            <h2 className="sf-detail__name">{title}</h2>
          </div>
        </div>
        <span className={`sf-chip sf-tone--${badge.tone}`}>{badge.label}</span>
        <div className="sf-detail__actions">
          {action && (
            <button type="button" className={`sf-btn sf-btn--${action === 'check-in' ? 'in' : 'out'}`} disabled={busy} onClick={() => onAction(action, stay)}>
              {busy ? 'Aguarde…' : ACTION_LABEL[action]}
            </button>
          )}
          {stay.status === STATUS.CONFIRMADA && (
            <button type="button" className="sf-btn sf-btn--link-danger" disabled={busy} onClick={() => onCancel(stay)}>Cancelar reserva</button>
          )}
        </div>
      </div>

      <div className="sf-detail__body">
        <section aria-labelledby="detail-stay">
          <h3 id="detail-stay" className="sf-detail__label">Estadia</h3>
          <div className="sf-box">
            <dl className="sf-trio">
              <div><dt>Entrada</dt><dd>{formatDayMonth(stay.inDay)}</dd></div>
              <div><dt>Saída</dt><dd>{formatDayMonth(stay.outDay)}</dd></div>
              <div><dt>Diárias</dt><dd>{stay.nights}</dd></div>
            </dl>
            {stay.status !== STATUS.CANCELADA && (
              <div className="sf-stay-progress">
                <div className="sf-bar" role="progressbar" aria-label="Andamento da estadia" aria-valuemin={0} aria-valuemax={stay.nights} aria-valuenow={shown}>
                  <span className={`sf-bar__fill sf-fill--${badge.tone === 'neutral' ? 'stay' : badge.tone}`} style={{ width: `${(shown / stay.nights) * 100}%` }} />
                </div>
                <span className="sf-muted sf-small">{progressText}</span>
              </div>
            )}
          </div>
        </section>

        <section aria-labelledby="detail-guests">
          <div className="sf-detail__label-row">
            <h3 id="detail-guests" className="sf-detail__label">Hóspedes na reserva</h3>
            {stay.status !== STATUS.CANCELADA && stay.status !== STATUS.FINALIZADA && (
              <button type="button" className="sf-btn sf-btn--text" onClick={() => onAddGuest(stay)}><UserPlus size={15} aria-hidden="true" /> Adicionar</button>
            )}
          </div>
          {stay.guests.length ? (
            <ul className="sf-box sf-guest-list">
              {stay.guests.map((g) => (
                <li key={g.id}>
                  <span className="sf-strong">{fullName(g)}</span>
                  <span className="sf-guest-list__meta">
                    <span>{g.nacionalidade}</span><span>{g.telefone}</span><span>Nasc. {formatIsoDate(g.birthDate)}</span>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="sf-box sf-muted">Nenhum hóspede vinculado a esta reserva.</p>
          )}
        </section>

        <section aria-labelledby="detail-pay">
          <h3 id="detail-pay" className="sf-detail__label">Pagamento</h3>
          <dl className="sf-box sf-pay">
            <dt>Forma</dt><dd>{stay.paymentMethod}</dd>
            <dt>Valor por diária</dt><dd>{formatMoney(stay.perNight)}</dd>
            <dt className="sf-pay__total">Total ({plural(stay.nights, 'diária', 'diárias')})</dt><dd className="sf-pay__total">{formatMoney(stay.value)}</dd>
          </dl>
        </section>
      </div>
    </div>
  )
}
