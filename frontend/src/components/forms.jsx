import { useEffect, useId, useState } from 'react'
import { api, errorMessage } from '../api/client'
import { useHotelData } from '../hooks/useHotelData'
import { dayFromIso, formatShort, isoFromDay, today } from '../lib/dates'
import { STATUS, formatMoney, plural } from '../lib/hotel'
import { Dialog } from './ui'

export const PAYMENT_METHODS = ['Pix', 'Cartão de Crédito', 'Cartão de Débito', 'Dinheiro']

function Field({ label, hint, children }) {
  const id = useId()
  return (
    <div className="sf-field">
      <label htmlFor={id}>{label}</label>
      {children(id)}
      {hint && <span className="sf-field__hint">{hint}</span>}
    </div>
  )
}

function useSubmit(onDone) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const submit = async (request) => {
    setBusy(true)
    setError(null)
    try {
      const result = await request()
      onDone(result)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }
  return { busy, error, setError, submit }
}

const emptyReservation = () => ({ checkInDate: isoFromDay(today()), checkOutDate: isoFromDay(today() + 1), value: '', paymentMethod: 'Pix' })

export function ReservationForm({ open, onClose, onCreated }) {
  const { reload, showNotice } = useHotelData()
  const [form, setForm] = useState(emptyReservation)
  const { busy, error, setError, submit } = useSubmit(async (created) => {
    await reload()
    showNotice('success', `Reserva #${created.id} criada.`)
    onClose()
    onCreated?.(created)
  })

  useEffect(() => { if (open) { setForm(emptyReservation()); setError(null) } }, [open, setError])

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))
  const nights = form.checkInDate && form.checkOutDate ? dayFromIso(form.checkOutDate) - dayFromIso(form.checkInDate) : 0

  const onSubmit = (e) => {
    e.preventDefault()
    if (nights < 1) {
      setError('A data de saída deve ser depois da data de entrada.')
      return
    }
    submit(() => api.createReservation({ ...form, value: form.value === '' ? null : Number(form.value) }))
  }

  return (
    <Dialog open={open} title="Nova reserva" onClose={onClose} size="md">
      <form className="sf-form" onSubmit={onSubmit} noValidate>
        <div className="sf-form__row">
          <Field label="Entrada">{(id) => <input id={id} type="date" required value={form.checkInDate} onChange={set('checkInDate')} />}</Field>
          <Field label="Saída" hint={nights > 0 ? plural(nights, 'diária', 'diárias') : null}>
            {(id) => <input id={id} type="date" required min={form.checkInDate} value={form.checkOutDate} onChange={set('checkOutDate')} />}
          </Field>
        </div>
        <div className="sf-form__row">
          <Field label="Valor total (R$)" hint="Em branco, o sistema calcula pela diária padrão.">
            {(id) => <input id={id} type="number" min="0" step="0.01" inputMode="decimal" placeholder="0,00" value={form.value} onChange={set('value')} />}
          </Field>
          <Field label="Forma de pagamento">
            {(id) => (
              <select id={id} value={form.paymentMethod} onChange={set('paymentMethod')}>
                {PAYMENT_METHODS.map((m) => <option key={m}>{m}</option>)}
              </select>
            )}
          </Field>
        </div>
        {error && <p className="sf-form__error" role="alert">{error}</p>}
        <div className="sf-dialog__actions">
          <button type="button" className="sf-btn sf-btn--ghost" onClick={onClose} disabled={busy}>Cancelar</button>
          <button type="submit" className="sf-btn sf-btn--primary" disabled={busy}>{busy ? 'Salvando…' : 'Criar reserva'}</button>
        </div>
      </form>
    </Dialog>
  )
}

const emptyGuest = (reservationId) => ({ nome: '', sobrenome: '', birthDate: '', nacionalidade: '', telefone: '', reservationId: reservationId ?? '' })

export function GuestForm({ open, onClose, reservationId }) {
  const { stays, reload, showNotice } = useHotelData()
  const [form, setForm] = useState(() => emptyGuest(reservationId))
  const { busy, error, setError, submit } = useSubmit(async (created) => {
    await reload()
    showNotice('success', `${created.nome} ${created.sobrenome} cadastrado${created.reservationId ? ` na reserva #${created.reservationId}` : ''}.`)
    onClose()
  })

  useEffect(() => { if (open) { setForm(emptyGuest(reservationId)); setError(null) } }, [open, reservationId, setError])

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))
  const linkable = stays.filter((s) => s.status === STATUS.CONFIRMADA || s.status === STATUS.HOSPEDADA)

  const onSubmit = (e) => {
    e.preventDefault()
    const missing = ['nome', 'sobrenome', 'birthDate', 'nacionalidade', 'telefone'].filter((k) => !String(form[k]).trim())
    if (missing.length) {
      setError('Preencha todos os campos obrigatórios.')
      return
    }
    submit(() => api.createGuest({ ...form, reservationId: form.reservationId === '' ? null : Number(form.reservationId) }))
  }

  return (
    <Dialog open={open} title="Novo hóspede" description="Hóspedes precisam ter pelo menos 21 anos." onClose={onClose} size="md">
      <form className="sf-form" onSubmit={onSubmit} noValidate>
        <div className="sf-form__row">
          <Field label="Nome">{(id) => <input id={id} required maxLength={25} autoComplete="given-name" value={form.nome} onChange={set('nome')} />}</Field>
          <Field label="Sobrenome">{(id) => <input id={id} required maxLength={50} autoComplete="family-name" value={form.sobrenome} onChange={set('sobrenome')} />}</Field>
        </div>
        <div className="sf-form__row">
          <Field label="Data de nascimento">{(id) => <input id={id} type="date" required value={form.birthDate} onChange={set('birthDate')} />}</Field>
          <Field label="Nacionalidade">{(id) => <input id={id} required maxLength={25} value={form.nacionalidade} onChange={set('nacionalidade')} />}</Field>
        </div>
        <div className="sf-form__row">
          <Field label="Telefone">{(id) => <input id={id} type="tel" required maxLength={25} autoComplete="tel" value={form.telefone} onChange={set('telefone')} />}</Field>
          <Field label="Reserva">
            {(id) => (
              <select id={id} value={form.reservationId} onChange={set('reservationId')}>
                <option value="">Sem reserva</option>
                {linkable.map((s) => (
                  <option key={s.id} value={s.id}>
                    #{s.id}, {formatShort(s.inDay)} até {formatShort(s.outDay)}{s.mainGuest ? `, ${s.mainGuest}` : ''}, {formatMoney(s.value)}
                  </option>
                ))}
              </select>
            )}
          </Field>
        </div>
        {error && <p className="sf-form__error" role="alert">{error}</p>}
        <div className="sf-dialog__actions">
          <button type="button" className="sf-btn sf-btn--ghost" onClick={onClose} disabled={busy}>Cancelar</button>
          <button type="submit" className="sf-btn sf-btn--primary" disabled={busy}>{busy ? 'Salvando…' : 'Cadastrar hóspede'}</button>
        </div>
      </form>
    </Dialog>
  )
}
