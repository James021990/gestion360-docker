package com.gestion360.erp.repository;

import com.gestion360.erp.model.AuditoriaSesiones;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AuditoriaSesionesRepository extends JpaRepository<AuditoriaSesiones, Long> {

    @Query("SELECT a FROM AuditoriaSesiones a ORDER BY a.fecha_hora DESC, a.id_auditoria_sesiones DESC")
    List<AuditoriaSesiones> listarOrdenadas();

    @Query("SELECT a FROM AuditoriaSesiones a WHERE a.usuario.id_usuario = :idUsuario ORDER BY a.fecha_hora DESC, a.id_auditoria_sesiones DESC")
    List<AuditoriaSesiones> buscarPorUsuarioId(@Param("idUsuario") Long idUsuario);
}