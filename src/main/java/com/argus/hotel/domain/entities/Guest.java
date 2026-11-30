package com.argus.hotel.domain.entities;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;

@Entity
@Table(name = "hospedes")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Guest {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 25)
    private String nome;

    @Column(nullable = false, length = 50)
    private String sobrenome;

    @Column(name = "data_nasc", nullable = false)
    private LocalDate birthDate;

    @Column(nullable = false, length = 25)
    private String nacionalidade;

    @Column(nullable = false, length = 25)
    private String telefone;

    // A reserva não é serializada (é LAZY e geraria um proxy do Hibernate no JSON);
    // a API expõe apenas o id dela em reservationId.
    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "id_reserva")
    private Reservation reservation;

    @JsonProperty(value = "reservationId", access = JsonProperty.Access.READ_ONLY)
    public Long getReservationId() {
        return reservation == null ? null : reservation.getId();
    }
}
