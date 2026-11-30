package com.argus.hotel.api.dto;

import java.time.LocalDate;

/**
 * Corpo do cadastro de hóspede. {@code reservationId} é opcional e vincula o hóspede a uma reserva.
 */
public record GuestRequest(
        String nome,
        String sobrenome,
        LocalDate birthDate,
        String nacionalidade,
        String telefone,
        Long reservationId
) {
}
