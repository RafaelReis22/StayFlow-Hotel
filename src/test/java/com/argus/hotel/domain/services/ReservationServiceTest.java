package com.argus.hotel.domain.services;

import com.argus.hotel.domain.entities.Reservation;
import com.argus.hotel.domain.entities.ReservationStatus;
import com.argus.hotel.infra.repositories.GuestRepository;
import com.argus.hotel.infra.repositories.ReservationRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.NoSuchElementException;
import java.util.Optional;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ReservationServiceTest {

    @Mock
    private ReservationRepository repository;

    @Mock
    private GuestRepository guestRepository;

    @InjectMocks
    private ReservationService service;

    private Reservation reservationWithValue;
    private Reservation reservationWithoutValue;

    @BeforeEach
    void setUp() {
        reservationWithValue = Reservation.builder()
                .id(1L)
                .checkInDate(LocalDate.of(2025, 12, 10))
                .checkOutDate(LocalDate.of(2025, 12, 15))
                .value(new BigDecimal("600.00"))
                .paymentMethod("Cartão de Crédito")
                .build();

        reservationWithoutValue = Reservation.builder()
                .checkInDate(LocalDate.of(2025, 12, 10))
                .checkOutDate(LocalDate.of(2025, 12, 15))
                .paymentMethod("PIX")
                .build();
    }

    @Test
    void saveShouldPersistReservationWithExplicitValue() {
        when(repository.save(reservationWithValue)).thenReturn(reservationWithValue);
        Reservation saved = service.save(reservationWithValue);
        assertThat(saved.getValue()).isEqualByComparingTo("600.00");
        verify(repository).save(reservationWithValue);
    }

    @Test
    void saveShouldAutoCalculateValueWhenNull() {
        when(repository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        Reservation saved = service.save(reservationWithoutValue);
        // 5 days * R$150 = R$750
        assertThat(saved.getValue()).isEqualByComparingTo("750.00");
    }

    @Test
    void findAllShouldReturnAllReservations() {
        when(repository.findAll()).thenReturn(List.of(reservationWithValue));
        assertThat(service.findAll()).hasSize(1);
    }

    @Test
    void findByIdShouldReturnReservationWhenExists() {
        when(repository.findById(1L)).thenReturn(Optional.of(reservationWithValue));
        assertThat(service.findById(1L)).isPresent();
    }

    @Test
    void findByIdShouldReturnEmptyWhenNotFound() {
        when(repository.findById(99L)).thenReturn(Optional.empty());
        assertThat(service.findById(99L)).isEmpty();
    }

    @Test
    void deleteShouldDetachGuestsBeforeDeleting() {
        service.deleteById(1L);
        var order = inOrder(guestRepository, repository);
        order.verify(guestRepository).detachFromReservation(1L);
        order.verify(repository).deleteById(1L);
    }

    @Test
    void saveShouldRejectCheckOutNotAfterCheckIn() {
        Reservation invalid = Reservation.builder()
                .checkInDate(LocalDate.of(2025, 12, 10))
                .checkOutDate(LocalDate.of(2025, 12, 10))
                .paymentMethod("Pix")
                .build();
        assertThatThrownBy(() -> service.save(invalid))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("saída");
        verify(repository, never()).save(any());
    }

    @Test
    void saveShouldForceConfirmedStatusOnNewReservation() {
        reservationWithoutValue.setStatus(ReservationStatus.FINALIZADA);
        when(repository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        assertThat(service.save(reservationWithoutValue).getStatus()).isEqualTo(ReservationStatus.CONFIRMADA);
    }

    @Test
    void checkInShouldMoveConfirmedToHospedada() {
        when(repository.findById(1L)).thenReturn(Optional.of(reservationWithValue));
        when(repository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        assertThat(service.checkIn(1L).getStatus()).isEqualTo(ReservationStatus.HOSPEDADA);
    }

    @Test
    void checkInShouldRejectReservationAlreadyCheckedIn() {
        reservationWithValue.setStatus(ReservationStatus.HOSPEDADA);
        when(repository.findById(1L)).thenReturn(Optional.of(reservationWithValue));
        assertThatThrownBy(() -> service.checkIn(1L)).isInstanceOf(IllegalStateException.class);
        verify(repository, never()).save(any());
    }

    @Test
    void checkOutShouldRequireCheckIn() {
        when(repository.findById(1L)).thenReturn(Optional.of(reservationWithValue));
        assertThatThrownBy(() -> service.checkOut(1L)).isInstanceOf(IllegalStateException.class);
    }

    @Test
    void checkOutShouldMoveHospedadaToFinalizada() {
        reservationWithValue.setStatus(ReservationStatus.HOSPEDADA);
        when(repository.findById(1L)).thenReturn(Optional.of(reservationWithValue));
        when(repository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        assertThat(service.checkOut(1L).getStatus()).isEqualTo(ReservationStatus.FINALIZADA);
    }

    @Test
    void cancelShouldOnlyApplyBeforeCheckIn() {
        when(repository.findById(1L)).thenReturn(Optional.of(reservationWithValue));
        when(repository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        assertThat(service.cancel(1L).getStatus()).isEqualTo(ReservationStatus.CANCELADA);

        reservationWithValue.setStatus(ReservationStatus.HOSPEDADA);
        assertThatThrownBy(() -> service.cancel(1L)).isInstanceOf(IllegalStateException.class);
    }

    @Test
    void transitionsShouldFailForUnknownReservation() {
        when(repository.findById(99L)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> service.checkIn(99L))
                .isInstanceOf(NoSuchElementException.class)
                .hasMessageContaining("#99");
    }

    @Test
    void legacyReservationWithoutStatusIsTreatedAsConfirmed() {
        reservationWithValue.setStatus(null);
        assertThat(reservationWithValue.getStatus()).isEqualTo(ReservationStatus.CONFIRMADA);
    }
}
