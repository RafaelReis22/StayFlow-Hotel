// Datas da API chegam como LocalDate ("2026-11-30"). Trabalhamos com o número do dia
// (dias desde 1970-01-01 em UTC) para comparar e somar sem erros de fuso horário.
const MS_PER_DAY = 86_400_000

export function dayFromIso(iso) {
  const [y, m, d] = iso.split('-').map(Number)
  return Math.round(Date.UTC(y, m - 1, d) / MS_PER_DAY)
}

export function isoFromDay(day) {
  return new Date(day * MS_PER_DAY).toISOString().slice(0, 10)
}

export function today() {
  const now = new Date()
  return Math.round(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / MS_PER_DAY)
}

const utc = (day) => new Date(day * MS_PER_DAY)

const fmt = (options) => new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC', ...options })
const longDate = fmt({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
const shortDate = fmt({ day: '2-digit', month: '2-digit' })
const dayMonth = fmt({ day: 'numeric', month: 'short' })
const weekdayShort = fmt({ weekday: 'short' })
const fullDate = fmt({ day: '2-digit', month: '2-digit', year: 'numeric' })

const capitalize = (s) => s.charAt(0).toUpperCase() + s.slice(1)
const clean = (s) => s.replace('.', '')

/** "Segunda-feira, 30 de novembro de 2026" */
export const formatLong = (day) => capitalize(longDate.format(utc(day)))
/** "30/11" */
export const formatShort = (day) => shortDate.format(utc(day))
/** "30 nov" */
export const formatDayMonth = (day) => clean(dayMonth.format(utc(day))).replace(' de ', ' ')
/** "Seg" */
export const formatWeekday = (day) => capitalize(clean(weekdayShort.format(utc(day))))
/** "14/03/1990" a partir de "1990-03-14" */
export const formatIsoDate = (iso) => (iso ? fullDate.format(utc(dayFromIso(iso))) : '')
