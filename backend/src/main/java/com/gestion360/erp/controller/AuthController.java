package com.gestion360.erp.controller;

import com.gestion360.erp.dto.LoginRequestDTO;
import com.gestion360.erp.model.Usuarios;
import com.gestion360.erp.security.PermisosPorRol;
import com.gestion360.erp.service.IAuditoriaSesiones;
import com.gestion360.erp.service.IUsuariosService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    @Autowired
    private IUsuariosService usuariosService;

    @Autowired
    private IAuditoriaSesiones auditoriaSesionesService;

    @PostMapping("/login")
    public ResponseEntity<?> login(
            @RequestBody LoginRequestDTO loginRequest,
            HttpServletRequest request
    ) {
        if (loginRequest == null || loginRequest.getCorreo() == null || loginRequest.getPassword() == null) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("mensaje", "Debe enviar correo y contraseña"));
        }

        String correoLimpio = loginRequest.getCorreo().trim();
        Optional<Usuarios> usuarioOpt = usuariosService.buscarPorCorreo(correoLimpio);

        if (usuarioOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("mensaje", "Correo o contraseña incorrectos"));
        }

        Usuarios usuario = usuarioOpt.get();

        if (usuario.getPassword_hash() == null || !usuario.getPassword_hash().equals(loginRequest.getPassword())) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("mensaje", "Correo o contraseña incorrectos"));
        }

        if (usuario.getEstado() != null && !usuario.getEstado().equalsIgnoreCase("ACTIVO")) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("mensaje", "El usuario no se encuentra activo"));
        }

        try {
            auditoriaSesionesService.registrarEvento(usuario, "INICIO_SESION", request);
        } catch (Exception ignored) {
            // No bloquear el inicio de sesión si falla el registro de auditoría
        }

        String nombreRol = usuario.getRol() != null ? usuario.getRol().getNombre_rol() : null;
        List<String> permisos = PermisosPorRol.obtenerPermisos(nombreRol);

        Map<String, Object> respuesta = new HashMap<>();
        respuesta.put("id_usuario", usuario.getId_usuario());
        respuesta.put("nombre_completo", usuario.getNombre_completo());
        respuesta.put("correo", usuario.getCorreo());
        respuesta.put("estado", usuario.getEstado());
        respuesta.put("rol", nombreRol);
        respuesta.put("permisos", permisos);

        return ResponseEntity.ok(respuesta);
    }

    @PostMapping("/logout")
    public ResponseEntity<?> logout(
            @RequestBody(required = false) Map<String, Object> body,
            @RequestParam(required = false) String correo,
            @RequestParam(required = false) Long idUsuario,
            HttpServletRequest request
    ) {
        Optional<Usuarios> usuarioOpt = Optional.empty();

        Long idResolver = idUsuario;
        if (idResolver == null && body != null) {
            Object rawId = body.get("id_usuario");
            if (rawId == null) rawId = body.get("idUsuario");
            if (rawId != null) {
                try {
                    idResolver = Long.valueOf(String.valueOf(rawId));
                } catch (NumberFormatException ignored) {
                }
            }
        }
        if (idResolver == null) {
            String headerId = request.getHeader("X-Usuario-Id");
            if (headerId != null && !headerId.isBlank()) {
                try {
                    idResolver = Long.valueOf(headerId.trim());
                } catch (NumberFormatException ignored) {
                }
            }
        }

        String correoResolver = correo;
        if ((correoResolver == null || correoResolver.isBlank()) && body != null) {
            Object rawCorreo = body.get("correo");
            if (rawCorreo == null) rawCorreo = body.get("email");
            if (rawCorreo != null) {
                correoResolver = String.valueOf(rawCorreo).trim();
            }
        }
        if ((correoResolver == null || correoResolver.isBlank())) {
            String headerCorreo = request.getHeader("X-Usuario");
            if (headerCorreo != null && !headerCorreo.isBlank()) {
                correoResolver = headerCorreo.trim();
            }
        }

        if (idResolver != null) {
            usuarioOpt = usuariosService.buscarPorId(idResolver);
        }
        if (usuarioOpt.isEmpty() && correoResolver != null && !correoResolver.isBlank()) {
            usuarioOpt = usuariosService.buscarPorCorreo(correoResolver);
        }

        usuarioOpt.ifPresent(usuario -> {
            try {
                auditoriaSesionesService.registrarEvento(usuario, "CIERRE_SESION", request);
            } catch (Exception ignored) {
            }
        });

        return ResponseEntity.ok(Map.of("mensaje", "Sesión cerrada"));
    }
}