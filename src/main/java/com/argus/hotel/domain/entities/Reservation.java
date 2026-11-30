package com.argus.hotel.domain.entities;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "reservas")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Reservation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "data_entrada", nullable = false)
    private LocalDate checkInDate;

    @Column(name = "data_saida", nullable = false)
    private LocalDate checkOutDate;

    @Column(name = "valor", nullable = false, precision = 12, scale = 2)
    private BigDecimal value;

    @Column(name = "forma_pagamento", nullable = false, length = 50)
    private String paymentMethod;

    // Coluna anulável para que o ddl-auto=update funcione em bancos que já têm reservas;
    // linhas antigas sem status são tratadas como CONFIRMADA no getter.
    @Enumerated(EnumType.STRING)
    @Column(name = "status", length = 20)
    @Builder.Default
    private ReservationStatus status = ReservationStatus.CONFIRMADA;

    public ReservationStatus getStatus() {
        return status == null ? ReservationStatus.CONFIRMADA : status;
    }

    @PrePersist
    void applyDefaultStatus() {
        if (status == null) {
            status = ReservationStatus.CONFIRMADA;
        }
    }
}
