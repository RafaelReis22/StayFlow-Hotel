import axios from 'axios'

const http = axios.create({ baseURL: '/api', timeout: 10_000 })

/** Mensagem legível para mostrar na tela, usando o `message` que o backend devolve. */
export function errorMessage(error, fallback = 'Algo deu errado. Tente de novo.') {
  if (error?.response?.data?.message) return error.response.data.message
  if (error?.code === 'ECONNABORTED') return 'O servidor demorou para responder. Tente de novo.'
  if (error?.request && !error.response) return 'Não foi possível falar com o servidor. Confira se o backend está rodando.'
  return fallback
}

export const api = {
  listReservations: () => http.get('/reservations').then((r) => r.data),
  listGuests: () => http.get('/guests').then((r) => r.data),
  createReservation: (body) => http.post('/reservations', body).then((r) => r.data),
  createGuest: (body) => http.post('/guests', body).then((r) => r.data),
  deleteReservation: (id) => http.delete(`/reservations/${id}`),
  deleteGuest: (id) => http.delete(`/guests/${id}`),
  checkIn: (id) => http.post(`/reservations/${id}/check-in`).then((r) => r.data),
  checkOut: (id) => http.post(`/reservations/${id}/check-out`).then((r) => r.data),
  cancelReservation: (id) => http.post(`/reservations/${id}/cancel`).then((r) => r.data)
}
