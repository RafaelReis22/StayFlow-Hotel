import { dayFromIso } from './dates'

// Regras de operação da recepção, calculadas só a partir dos dados reais da API.
// Mantidas puras (sem React) para serem testadas isoladamente.

export const STATUS = {
  CONFIRMADA: 'CONFIRMADA',
  HOSPEDADA: 'HOSPEDADA',
  FINALIZADA: 'FINALIZADA',
  CANCELADA: 'CANCELADA'
}

export const STATUS_LABEL = {
  CONFIRMADA: 'Confirmada',
  HOSPEDADA: 'Hospedada',
  FINALIZADA: 'Finalizada',
  CANCELADA: 'Cancelada'
}

export const fullName = (guest) => `${guest.nome} ${guest.sobrenome}`.trim()

export const initials = (name) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join('')

export const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
export const formatMoney = (value) => brl.format(Number(value ?? 0))

/** Junta reservas e hóspedes e pré-calcula os dias de entrada/saída. */
export function buildStays(reservations, guests) {
  const byReservation = new Map()
  for (const guest of guests) {
    if (guest.reservationId == null) continue
    const list = byReservation.get(guest.reservationId) ?? []
    list.push(guest)
    byReservation.set(guest.reservationId, list)
  }
  return reservations
    .map((r) => {
      const inDay = dayFromIso(r.checkInDate)
      const outDay = dayFromIso(r.checkOutDate)
      const stayGuests = (byReservation.get(r.id) ?? []).slice().sort((a, b) => a.id - b.id)
      const nights = Math.max(outDay - inDay, 1)
      return {
        ...r,
        status: r.status ?? STATUS.CONFIRMADA,
        inDay,
        outDay,
        nights,
        perNight: Number(r.value ?? 0) / nights,
        guests: stayGuests,
        mainGuest: stayGuests[0] ? fullName(stayGuests[0]) : null
      }
    })
    .sort((a, b) => a.inDay - b.inDay || a.id - b.id)
}

const active = (stay) => stay.status !== STATUS.CANCELADA

/** Separa o movimento de um dia: chegadas, hospedados (no meio da estadia) e saídas. */
export function movementForDay(stays, day) {
  const live = stays.filter(active)
  return {
    in: live.filter((s) => s.inDay === day),
    stay: live.filter((s) => s.inDay < day && s.outDay > day),
    out: live.filter((s) => s.outDay === day)
  }
}

/** Reservas que ocupam a noite do dia informado (entraram até hoje e saem depois). */
export const staysTonight = (stays, day) => stays.filter((s) => active(s) && s.inDay <= day && s.outDay > day)

export function dayProgress(stays, day) {
  const { in: arrivals, out: departures } = movementForDay(stays, day)
  const checkedIn = (s) => s.status === STATUS.HOSPEDADA || s.status === STATUS.FINALIZADA
  return {
    checkIns: { done: arrivals.filter(checkedIn), pending: arrivals.filter((s) => !checkedIn(s)) },
    checkOuts: {
      done: departures.filter((s) => s.status === STATUS.FINALIZADA),
      pending: departures.filter((s) => s.status !== STATUS.FINALIZADA)
    }
  }
}

/** Agenda de N dias a partir de `startDay`: quem chega, quem sai e quantas reservas ocupam a noite. */
export function agenda(stays, startDay, days = 7) {
  const live = stays.filter(active)
  return Array.from({ length: days }, (_, i) => {
    const day = startDay + i
    return {
      day,
      arrivals: live.filter((s) => s.inDay === day),
      departures: live.filter((s) => s.outDay === day),
      occupied: staysTonight(live, day).length
    }
  })
}

/**
 * Próxima ação da recepção para a reserva. Só existe no dia real de hoje:
 * olhando outro dia o painel é apenas consulta.
 */
export function nextAction(stay, viewedDay, realToday) {
  if (viewedDay !== realToday) return null
  if (stay.status === STATUS.CONFIRMADA && stay.inDay <= realToday && stay.outDay > realToday) return 'check-in'
  if (stay.status === STATUS.HOSPEDADA && stay.outDay <= realToday) return 'check-out'
  return null
}

/** Quantas diárias da estadia já passaram no dia informado. */
export const nightsElapsed = (stay, day) => Math.min(Math.max(day - stay.inDay, 0), stay.nights)

/** Lista "A, B e C" em português. */
export function joinNames(names) {
  if (names.length <= 1) return names.join('')
  return `${names.slice(0, -1).join(', ')} e ${names[names.length - 1]}`
}
