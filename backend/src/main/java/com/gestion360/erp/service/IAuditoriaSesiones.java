package com.gestion360.erp.service;

import com.gestion360.erp.model.AuditoriaSesiones;
import com.gestion360.erp.model.Usuarios;
import jakarta.servlet.http.HttpServletRequest;

import java.util.List;
import java.util.Optional;

public interface IAuditoriaSesiones {
    List<AuditoriaSesiones> listarTodos();
    Optional<AuditoriaSesiones> buscarPorId(Long id);
    AuditoriaSesiones guardar(AuditoriaSesiones auditoriaSesiones);
    void borrar(Long id);

    AuditoriaSesiones registrarEvento(Usuarios usuario, String accion, HttpServletRequest request);
    void registrarActividadAutomatica(Usuarios usuario, String metodoHttp, String uri, HttpServletRequest request);
}