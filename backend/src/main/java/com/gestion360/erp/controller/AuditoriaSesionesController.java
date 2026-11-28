package com.gestion360.erp.controller;

import com.gestion360.erp.model.AuditoriaSesiones;
import com.gestion360.erp.security.AutorizacionHelper;
import com.gestion360.erp.service.IAuditoriaSesiones;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/auditoria_sesiones")
public class AuditoriaSesionesController {

    @Autowired
    private IAuditoriaSesiones auditoriaSesion;

    @GetMapping
    public ResponseEntity<?> getAll(HttpServletRequest request) {
        ResponseEntity<?> denegado = AutorizacionHelper.verificarPermiso(request, "GESTIONAR_USUARIOS");
        if (denegado != null) {
            return denegado;
        }
        List<AuditoriaSesiones> lista = auditoriaSesion.listarTodos();
        return ResponseEntity.ok(lista);
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getById(@PathVariable Long id, HttpServletRequest request) {
        ResponseEntity<?> denegado = AutorizacionHelper.verificarPermiso(request, "GESTIONAR_USUARIOS");
        if (denegado != null) {
            return denegado;
        }
        return auditoriaSesion.buscarPorId(id)
                .map(auditoria -> ResponseEntity.ok(auditoria))
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<?> create(@RequestBody AuditoriaSesiones auditoriaSesiones, HttpServletRequest request) {
        ResponseEntity<?> denegado = AutorizacionHelper.verificarPermiso(request, "GESTIONAR_USUARIOS");
        if (denegado != null) {
            return denegado;
        }
        AuditoriaSesiones nuevaAuditoriaSesion = auditoriaSesion.guardar(auditoriaSesiones);
        return ResponseEntity.status(HttpStatus.CREATED).body(nuevaAuditoriaSesion);
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> updade(
            @PathVariable Long id,
            @RequestBody AuditoriaSesiones auditoriaSesiones,
            HttpServletRequest request
    ) {
        ResponseEntity<?> denegado = AutorizacionHelper.verificarPermiso(request, "GESTIONAR_USUARIOS");
        if (denegado != null) {
            return denegado;
        }
        return auditoriaSesion.buscarPorId(id)
                .map(auditoriaSesionExistente -> {
                    auditoriaSesiones.setId_auditoria_sesiones(id);
                    AuditoriaSesiones actualizada = auditoriaSesion.guardar(auditoriaSesiones);
                    return ResponseEntity.ok(actualizada);
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(@PathVariable Long id, HttpServletRequest request) {
        ResponseEntity<?> denegado = AutorizacionHelper.verificarPermiso(request, "GESTIONAR_USUARIOS");
        if (denegado != null) {
            return denegado;
        }
        return auditoriaSesion.buscarPorId(id)
                .map(auditoria -> {
                    auditoriaSesion.borrar(id);
                    return ResponseEntity.noContent().build();
                })
                .orElseGet(() -> ResponseEntity.notFound().build());
    }
}
