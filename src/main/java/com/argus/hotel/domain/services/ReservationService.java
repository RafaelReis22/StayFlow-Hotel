package com.argus.hotel.domain.services;

import com.argus.hotel.domain.entities.Reservation;
import com.argus.hotel.domain.entities.ReservationStatus;
import com.argus.hotel.infra.repositories.GuestRepository;
import com.argus.hotel.infra.repositories.ReservationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.NoSuchElementException;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class ReservationService {

    private final ReservationRepository repository;
    private final GuestRepository guestRepository;

    @Transactional(readOnly = true)
    public List<Reservation> findAll() {
        return repository.findAll();
    }

    @Transactional(readOnly = true)
    public Optional<Reservation> findById(Long id) {
        return repository.findById(id);
    }

    @Transactional
    public Reservation save(Reservation reservation) {
        if (reservation.getCheckInDate() == null || reservation.getCheckOutDate() == null) {
            throw new IllegalArgumentException("Informe as datas de entrada e saída.");
        }
        if (!reservation.getCheckOutDate().isAfter(reservation.getCheckInDate())) {
            throw new IllegalArgumentException("A data de saída deve ser depois da data de entrada.");
        }
        // Toda reserva nova começa confirmada; o status só muda pelo check-in, check-out ou cancelamento.
        if (reservation.getId() == null) {
            reservation.setStatus(ReservationStatus.CONFIRMADA);
        }
        // Lógica de Negócio: Auto-calcula o valor se não for fornecido (baseado em uma taxa padrão para demonstração)
        if (reservation.getValue() == null) {
            long days = ChronoUnit.DAYS.between(reservation.getCheckInDate(), reservation.getCheckOutDate());
            BigDecimal rate = new BigDecimal("150.00"); // Taxa padrão Especialista
            reservation.setValue(rate.multiply(new BigDecimal(days)));
        }
        return repository.save(reservation);
    }

    @Transactional
    public Reservation checkIn(Long id) {
        return transition(id, ReservationStatus.CONFIRMADA, ReservationStatus.HOSPEDADA,
                "Só é possível fazer check-in de uma reserva confirmada.");
    }

    @Transactional
    public Reservation checkOut(Long id) {
        return transition(id, ReservationStatus.HOSPEDADA, ReservationStatus.FINALIZADA,
                "Só é possível fazer check-out de uma reserva com check-in feito.");
    }

    @Transactional
    public Reservation cancel(Long id) {
        return transition(id, ReservationStatus.CONFIRMADA, ReservationStatus.CANCELADA,
                "Só é possível cancelar uma reserva que ainda não teve check-in.");
    }

    @Transactional
    public void deleteById(Long id) {
        guestRepository.detachFromReservation(id);
        repository.deleteById(id);
    }

    private Reservation transition(Long id, ReservationStatus from, ReservationStatus to, String invalidMessage) {
        Reservation reservation = repository.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Reserva #" + id + " não encontrada."));
        if (reservation.getStatus() != from) {
            throw new IllegalStateException(invalidMessage);
        }
        reservation.setStatus(to);
        return repository.save(reservation);
    }
}
