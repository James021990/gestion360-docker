package com.gestion360.erp.security;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import java.util.Map;

public class AutorizacionHelper {

    private AutorizacionHelper() {
    }

    public static String obtenerRolDesdeRequest(HttpServletRequest request) {
        if (request == null) {
            return "";
        }
        String rolHeader = request.getHeader("X-User-Role");
        return rolHeader != null ? rolHeader.trim() : "";
    }

    public static ResponseEntity<?> verificarPermiso(
            HttpServletRequest request,
            String permisoRequerido
    ) {
        String rol = obtenerRolDesdeRequest(request);
        if (PermisosPorRol.tienePermiso(rol, permisoRequerido)) {
            return null;
        }
        return ResponseEntity.status(HttpStatus.FORBIDDEN)
                .body(Map.of(
                        "error", "Acceso denegado",
                        "mensaje", "No tienes permiso para realizar esta acción (" + permisoRequerido + ")"
                ));
    }
}