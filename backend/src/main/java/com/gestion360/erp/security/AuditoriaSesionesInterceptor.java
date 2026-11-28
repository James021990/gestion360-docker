package com.gestion360.erp.security;

import com.gestion360.erp.model.Usuarios;
import com.gestion360.erp.service.IAuditoriaSesiones;
import com.gestion360.erp.service.IUsuariosService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;
import org.springframework.web.util.ContentCachingRequestWrapper;
import org.springframework.web.util.ContentCachingResponseWrapper;
import org.springframework.web.util.WebUtils;

import java.nio.charset.StandardCharsets;
import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Component
public class AuditoriaSesionesInterceptor implements HandlerInterceptor {

    private static final Pattern RUTA_CON_ID = Pattern.compile("^/api/([a-zA-Z0-9_-]+)/(\\d+)$");
    private static final Pattern RUTA_COLECCION = Pattern.compile("^/api/([a-zA-Z0-9_-]+)$");

    @Autowired
    private IAuditoriaSesiones auditoriaSesionesService;

    @Autowired
    private IUsuariosService usuariosService;

    @Override
    public void afterCompletion(
            HttpServletRequest request,
            HttpServletResponse response,
            Object handler,
            Exception ex
    ) {
        String metodo = request.getMethod();
        String uri = request.getRequestURI();

        if ("OPTIONS".equalsIgnoreCase(metodo) || uri.startsWith("/api/auth/") || "GET".equalsIgnoreCase(metodo)) {
            return;
        }

        if (response.getStatus() < 200 || response.getStatus() >= 300) {
            return;
        }

        resolverUsuario(request).ifPresent(usuario -> {
            try {
                Object accionManual = request.getAttribute("accionAuditoria");
                String accion = (accionManual != null && !String.valueOf(accionManual).isBlank())
                        ? String.valueOf(accionManual).trim()
                        : construirDescripcionDetallada(metodo, uri, request, response);

                auditoriaSesionesService.registrarEvento(usuario, accion, request);
            } catch (Exception e) {
                System.err.println("Error registrando auditoria de sesion: " + e.getMessage());
            }
        });
    }

    private String construirDescripcionDetallada(
            String metodo,
            String uri,
            HttpServletRequest request,
            HttpServletResponse response
    ) {
        String verbo = metodo != null ? metodo.toUpperCase() : "";
        String ruta = uri != null ? uri.trim() : "";

        String reqBody = leerCuerpoRequest(request);
        String resBody = leerCuerpoResponse(response);

        Matcher conId = RUTA_CON_ID.matcher(ruta);
        if (conId.matches()) {
            String recurso = conId.group(1).toLowerCase();
            String id = conId.group(2);

            if ("usuarios".equals(recurso) && ("PUT".equals(verbo) || "PATCH".equals(verbo))) {
                String estado = extraerValorCampo(reqBody, "estado");
                if (estado == null) estado = extraerValorCampo(resBody, "estado");
                if ("INACTIVO".equalsIgnoreCase(estado)) {
                    return "Desactivó al usuario #" + id;
                }
                if ("ACTIVO".equalsIgnoreCase(estado)) {
                    return "Activó al usuario #" + id;
                }
                return "Actualizó al usuario #" + id;
            }

            if ("productos".equals(recurso)) {
                String nombreProd = extraerValorCampo(reqBody, "nombre", "nombre_producto");
                if (nombreProd == null) nombreProd = extraerValorCampo(resBody, "nombre", "nombre_producto");
                String etiqueta = (nombreProd != null) ? nombreProd + " (#" + id + ")" : "producto #" + id;
                return switch (verbo) {
                    case "PUT", "PATCH" -> "Actualizó el producto " + etiqueta;
                    case "DELETE" -> "Eliminó el producto " + etiqueta;
                    default -> verbo + " producto " + etiqueta;
                };
            }

            String singular = normalizarSingular(recurso);
            return switch (verbo) {
                case "PUT", "PATCH" -> "Actualizó " + singular + " #" + id;
                case "DELETE" -> "Eliminó " + singular + " #" + id;
                default -> verbo + " " + singular + " #" + id;
            };
        }

        Matcher coleccion = RUTA_COLECCION.matcher(ruta);
        if (coleccion.matches() && "POST".equals(verbo)) {
            String recurso = coleccion.group(1).toLowerCase();

            if ("productos".equals(recurso)) {
                String nombreProd = extraerValorCampo(reqBody, "nombre", "nombre_producto");
                if (nombreProd == null) nombreProd = extraerValorCampo(resBody, "nombre", "nombre_producto");
                String idCreado = extraerValorCampo(resBody, "id_producto", "idProducto", "id");
                if (nombreProd != null && idCreado != null) {
                    return "Creó el producto " + nombreProd + " (#" + idCreado + ")";
                }
                if (nombreProd != null) {
                    return "Creó el producto " + nombreProd;
                }
                return "Creó un producto";
            }

            if ("usuarios".equals(recurso)) {
                String nombreUsr = extraerValorCampo(reqBody, "nombre_completo", "correo");
                if (nombreUsr != null) {
                    return "Creó el usuario " + nombreUsr;
                }
                return "Creó un usuario";
            }

            String singular = normalizarSingular(recurso);
            String idCreado = extraerValorCampo(resBody, "id", "id_factura", "id_cliente", "id_proveedor");
            return idCreado != null
                    ? "Registró " + singular + " #" + idCreado
                    : "Registró " + singular;
        }

        return verbo + " " + ruta;
    }

    private String leerCuerpoRequest(HttpServletRequest request) {
        ContentCachingRequestWrapper wrapper = WebUtils.getNativeRequest(request, ContentCachingRequestWrapper.class);
        if (wrapper == null) return "";
        byte[] buf = wrapper.getContentAsByteArray();
        return buf.length > 0 ? new String(buf, StandardCharsets.UTF_8) : "";
    }

    private String leerCuerpoResponse(HttpServletResponse response) {
        ContentCachingResponseWrapper wrapper = WebUtils.getNativeResponse(response, ContentCachingResponseWrapper.class);
        if (wrapper == null) return "";
        byte[] buf = wrapper.getContentAsByteArray();
        return buf.length > 0 ? new String(buf, StandardCharsets.UTF_8) : "";
    }

    private String extraerValorCampo(String json, String... campos) {
        if (json == null || json.isBlank()) return null;
        for (String campo : campos) {
            // Busca "campo": "valor" o "campo": 123
            Pattern patron = Pattern.compile("\"" + Pattern.quote(campo) + "\"\\s*:\\s*(?:\"([^\"]*)\"|([0-9]+))");
            Matcher m = patron.matcher(json);
            if (m.find()) {
                String val = m.group(1) != null ? m.group(1) : m.group(2);
                if (val != null && !val.isBlank()) {
                    return val.trim();
                }
            }
        }
        return null;
    }

    private String normalizarSingular(String segmento) {
        return switch (segmento) {
            case "usuarios" -> "usuario";
            case "productos" -> "producto";
            case "facturas" -> "factura";
            case "clientes" -> "cliente";
            case "proveedores" -> "proveedor";
            case "compras" -> "compra";
            case "inventario" -> "inventario";
            case "roles" -> "rol";
            default -> segmento;
        };
    }

    private Optional<Usuarios> resolverUsuario(HttpServletRequest request) {
        Object attrUsuario = request.getAttribute("usuarioAutenticado");
        if (attrUsuario instanceof Usuarios usuario) {
            return Optional.of(usuario);
        }

        String headerId = request.getHeader("X-Usuario-Id");
        if (headerId != null && !headerId.isBlank()) {
            try {
                Long id = Long.valueOf(headerId.trim());
                Optional<Usuarios> porId = usuariosService.buscarPorId(id);
                if (porId.isPresent()) {
                    return porId;
                }
            } catch (NumberFormatException ignored) {
            }
        }

        String headerCorreo = request.getHeader("X-Usuario");
        if (headerCorreo != null && !headerCorreo.isBlank()) {
            return usuariosService.buscarPorCorreo(headerCorreo.trim());
        }

        return Optional.empty();
    }
}