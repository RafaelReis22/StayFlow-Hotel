import { describe, expect, it } from 'vitest'
import { dayFromIso } from './dates'
import { agenda, buildStays, dayProgress, joinNames, movementForDay, nextAction, nightsElapsed, staysTonight } from './hotel'

const TODAY = dayFromIso('2026-11-30')
const r = (id, checkInDate, checkOutDate, status = 'CONFIRMADA') => ({ id, checkInDate, checkOutDate, value: 900, paymentMethod: 'Pix', status })

const reservations = [
  r(24, '2026-11-27', '2026-11-30', 'FINALIZADA'),
  r(27, '2026-11-29', '2026-11-30', 'HOSPEDADA'),
  r(26, '2026-11-25', '2026-12-02', 'HOSPEDADA'),
  r(31, '2026-11-30', '2026-12-02', 'HOSPEDADA'),
  r(32, '2026-11-30', '2026-12-05'),
  r(40, '2026-11-30', '2026-12-03', 'CANCELADA'),
  r(34, '2026-12-01', '2026-12-03')
]
const guests = [
  { id: 2, nome: 'Pedro', sobrenome: 'Costa', reservationId: 31 },
  { id: 1, nome: 'Mariana', sobrenome: 'Costa', reservationId: 31 },
  { id: 3, nome: 'Sem', sobrenome: 'Reserva', reservationId: null }
]
const stays = buildStays(reservations, guests)

describe('buildStays', () => {
  it('vincula hóspedes pela reserva e usa o primeiro cadastrado como principal', () => {
    const stay = stays.find((s) => s.id === 31)
    expect(stay.guests.map((g) => g.nome)).toEqual(['Mariana', 'Pedro'])
    expect(stay.mainGuest).toBe('Mariana Costa')
    expect(stay.nights).toBe(2)
    expect(stay.perNight).toBe(450)
  })

  it('trata reservas antigas sem status como confirmadas', () => {
    const [legacy] = buildStays([{ ...r(1, '2026-11-30', '2026-12-01'), status: undefined }], [])
    expect(legacy.status).toBe('CONFIRMADA')
  })
})

describe('movimento do dia', () => {
  it('separa chegadas, hospedados e saídas ignorando canceladas', () => {
    const m = movementForDay(stays, TODAY)
    expect(m.in.map((s) => s.id)).toEqual([31, 32])
    expect(m.stay.map((s) => s.id)).toEqual([26])
    expect(m.out.map((s) => s.id).sort()).toEqual([24, 27])
  })

  it('conta check-ins e check-outs feitos e pendentes', () => {
    const p = dayProgress(stays, TODAY)
    expect(p.checkIns.done.map((s) => s.id)).toEqual([31])
    expect(p.checkIns.pending.map((s) => s.id)).toEqual([32])
    expect(p.checkOuts.done.map((s) => s.id)).toEqual([24])
    expect(p.checkOuts.pending.map((s) => s.id)).toEqual([27])
  })

  it('conta quem ocupa a noite: chegou até hoje e sai depois', () => {
    expect(staysTonight(stays, TODAY).map((s) => s.id).sort()).toEqual([26, 31, 32])
  })
})

describe('agenda', () => {
  it('monta 7 dias com chegadas, saídas e ocupação', () => {
    const week = agenda(stays, TODAY)
    expect(week).toHaveLength(7)
    expect(week[1].arrivals.map((s) => s.id)).toEqual([34])
    expect(week[2].departures.map((s) => s.id).sort()).toEqual([26, 31])
    expect(week[0].occupied).toBe(3)
  })
})

describe('nextAction', () => {
  const byId = (id) => stays.find((s) => s.id === id)

  it('oferece check-in para chegada confirmada e check-out para hospedado que sai hoje', () => {
    expect(nextAction(byId(32), TODAY, TODAY)).toBe('check-in')
    expect(nextAction(byId(27), TODAY, TODAY)).toBe('check-out')
  })

  it('não oferece ação para quem já fez check-in e ainda não sai', () => {
    expect(nextAction(byId(31), TODAY, TODAY)).toBeNull()
  })

  it('não oferece ações olhando outro dia', () => {
    expect(nextAction(byId(34), TODAY + 1, TODAY)).toBeNull()
  })
})

describe('auxiliares', () => {
  it('calcula diárias passadas sem sair do intervalo', () => {
    const stay = stays.find((s) => s.id === 26)
    expect(nightsElapsed(stay, TODAY)).toBe(5)
    expect(nightsElapsed(stay, TODAY + 30)).toBe(7)
    expect(nightsElapsed(stay, TODAY - 30)).toBe(0)
  })

  it('junta nomes em português', () => {
    expect(joinNames(['A'])).toBe('A')
    expect(joinNames(['A', 'B', 'C'])).toBe('A, B e C')
  })
})
