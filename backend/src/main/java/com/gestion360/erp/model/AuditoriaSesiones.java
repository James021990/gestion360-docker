package com.gestion360.erp.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "auditoria_sesiones")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AuditoriaSesiones {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id_auditoria_sesiones;

    @NotBlank(message = "La acción es necesaria")
    private String accion;

    @NotBlank(message = "La IP del dispositivo es obligatoria")
    private String ip_dispositivo;

    private String metodo_http;

    private String endpoint;

    private String user_agent;

    private String estado;

    private LocalDateTime fecha_inicio;

    private LocalDateTime ultima_actividad;

    private LocalDateTime fecha_fin;

    private LocalDateTime fecha_hora;

    @NotNull(message = "El usuario es obligatorio")
    @ManyToOne
    @JoinColumn(name = "id_usuario")
    private Usuarios usuario;

    @PrePersist
    protected void prePersist() {
        LocalDateTime ahora = LocalDateTime.now();
        if (this.fecha_hora == null) {
            this.fecha_hora = ahora;
        }
        if (this.fecha_inicio == null) {
            this.fecha_inicio = ahora;
        }
        if (this.ultima_actividad == null) {
            this.ultima_actividad = ahora;
        }
        if (this.estado == null || this.estado.isBlank()) {
            this.estado = "ACTIVA";
        }
    }
}