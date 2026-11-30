package com.argus.hotel.domain.entities;

/**
 * Ciclo de vida de uma reserva na recepção.
 * CONFIRMADA -> HOSPEDADA (check-in) -> FINALIZADA (check-out).
 * CANCELADA pode ser aplicada enquanto o hóspede ainda não fez check-in.
 */
public enum ReservationStatus {
    CONFIRMADA,
    HOSPEDADA,
    FINALIZADA,
    CANCELADA
}
