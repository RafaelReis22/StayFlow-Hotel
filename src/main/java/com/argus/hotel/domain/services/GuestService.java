package com.argus.hotel.domain.services;

import com.argus.hotel.api.dto.GuestRequest;
import com.argus.hotel.domain.entities.Guest;
import com.argus.hotel.domain.entities.Reservation;
import com.argus.hotel.domain.entities.ReservationStatus;
import com.argus.hotel.infra.repositories.GuestRepository;
import com.argus.hotel.infra.repositories.ReservationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.Period;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class GuestService {

    private final GuestRepository repository;
    private final ReservationRepository reservationRepository;

    @Transactional(readOnly = true)
    public List<Guest> findAll() {
        return repository.findAll();
    }

    @Transactional(readOnly = true)
    public Optional<Guest> findById(Long id) {
        return repository.findById(id);
    }

    @Transactional
    public Guest create(GuestRequest request) {
        Reservation reservation = null;
        if (request.reservationId() != null) {
            reservation = reservationRepository.findById(request.reservationId())
                    .orElseThrow(() -> new IllegalArgumentException("Reserva #" + request.reservationId() + " não encontrada."));
            if (reservation.getStatus() == ReservationStatus.CANCELADA) {
                throw new IllegalArgumentException("Não é possível vincular um hóspede a uma reserva cancelada.");
            }
        }
        Guest guest = Guest.builder()
                .nome(request.nome())
                .sobrenome(request.sobrenome())
                .birthDate(request.birthDate())
                .nacionalidade(request.nacionalidade())
                .telefone(request.telefone())
                .reservation(reservation)
                .build();
        return save(guest);
    }

    @Transactional
    public Guest save(Guest guest) {
        if (guest.getBirthDate() == null) {
            throw new IllegalArgumentException("Informe a data de nascimento.");
        }
        // Validação Especialista: Idade mínima de 21 anos (vinda da lógica original do projeto)
        int age = Period.between(guest.getBirthDate(), LocalDate.now()).getYears();
        if (age < 21) {
            throw new IllegalArgumentException("Hóspedes devem ter pelo menos 21 anos.");
        }
        return repository.save(guest);
    }

    @Transactional
    public void deleteById(Long id) {
        repository.deleteById(id);
    }
}
