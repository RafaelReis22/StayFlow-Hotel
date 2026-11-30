package com.argus.hotel.infra.repositories;

import com.argus.hotel.domain.entities.Guest;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface GuestRepository extends JpaRepository<Guest, Long> {

    /** Remove o vínculo dos hóspedes com a reserva, para a reserva poder ser excluída sem violar a FK. */
    @Modifying
    @Query("update Guest g set g.reservation = null where g.reservation.id = :reservationId")
    int detachFromReservation(@Param("reservationId") Long reservationId);
}
