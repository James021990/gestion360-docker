package com.gestion360.erp.service;

import com.gestion360.erp.model.AuditoriaSesiones;
import com.gestion360.erp.model.Usuarios;
import com.gestion360.erp.repository.AuditoriaSesionesRepository;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Service
public class AuditoriaSesionesServiceImpl implements IAuditoriaSesiones {

    @Autowired
    private AuditoriaSesionesRepository auditoriaSesionesRepository;

    @Override
    public List<AuditoriaSesiones> listarTodos() {
        return auditoriaSesionesRepository.findAll();
    }

    @Override
    public Optional<AuditoriaSesiones> buscarPorId(Long id) {
        return auditoriaSesionesRepository.findById(id);
    }

    @Override
    public AuditoriaSesiones guardar(AuditoriaSesiones auditoriaSesiones) {
        return auditoriaSesionesRepository.save(auditoriaSesiones);
    }

    @Override
    public void borrar(Long id) {
        auditoriaSesionesRepository.deleteById(id);
    }

    @Override
    public AuditoriaSesiones registrarEvento(Usuarios usuario, String accion, HttpServletRequest request) {
        if (usuario == null) {
            return null;
        }

        LocalDateTime ahora = LocalDateTime.now();
        String accionLimpia = (accion == null || accion.isBlank())
                ? "SESION_ACTIVA"
                : accion.trim();
        String ip = obtenerIpCliente(request);
        String metodo = request != null ? request.getMethod() : null;
        String uri = request != null ? request.getRequestURI() : null;
        String userAgent = request != null ? request.getHeader("User-Agent") : null;

        String estado = "CIERRE_SESION".equalsIgnoreCase(accionLimpia) ? "CERRADA" : "ACTIVA";

        AuditoriaSesiones registro = AuditoriaSesiones.builder()
                .usuario(usuario)
                .accion(accionLimpia)
                .ip_dispositivo(ip)
                .metodo_http(metodo)
                .endpoint(uri)
                .user_agent(userAgent)
                .estado(estado)
                .fecha_inicio(ahora)
                .ultima_actividad(ahora)
                .fecha_fin("CERRADA".equals(estado) ? ahora : null)
                .fecha_hora(ahora)
                .build();

        return auditoriaSesionesRepository.save(registro);
    }

    @Override
    public void registrarActividadAutomatica(
            Usuarios usuario,
            String metodoHttp,
            String uri,
            HttpServletRequest request
    ) {
        if (usuario == null) {
            return;
        }

        String accion = ((metodoHttp != null ? metodoHttp : "") + " " + (uri != null ? uri : "")).trim();
        registrarEvento(usuario, accion.isBlank() ? "PETICION_API" : accion, request);
    }

    private String obtenerIpCliente(HttpServletRequest request) {
        if (request == null) return "0.0.0.0";
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        String realIp = request.getHeader("X-Real-IP");
        if (realIp != null && !realIp.isBlank()) {
            return realIp.trim();
        }
        String remoteAddr = request.getRemoteAddr();
        return (remoteAddr != null && !remoteAddr.isBlank()) ? remoteAddr.trim() : "0.0.0.0";
    }
}