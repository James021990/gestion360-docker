package com.gestion360.erp.security;

import java.util.List;
import java.util.Map;

public class PermisosPorRol {

    private static final Map<String, List<String>> PERMISOS_POR_ROL = Map.of(
            "ADMINISTRADOR", List.of(
                    "VER_DASHBOARD",
                    "GESTIONAR_USUARIOS",
                    "GESTIONAR_ROLES",
                    "VER_AUDITORIA",
                    "VER_INVENTARIO",
                    "GESTIONAR_INVENTARIO",
                    "GESTIONAR_COMPRAS",
                    "VER_VENTAS",
                    "CREAR_VENTA",
                    "ANULAR_VENTA",
                    "VER_CLIENTES",
                    "GESTIONAR_CLIENTES",
                    "VER_REPORTES",
                    "GESTIONAR_CONFIGURACION"
            ),
            "CAJERO", List.of(
                    "VER_DASHBOARD",
                    "VER_VENTAS",
                    "CREAR_VENTA",
                    "VER_CLIENTES",
                    "GESTIONAR_CLIENTES",
                    "GESTIONAR_INVENTARIO",
                    "VER_INVENTARIO"
            )
    );

    private PermisosPorRol() {
    }

    public static String normalizarRol(String nombreRol) {
        if (nombreRol == null) {
            return "";
        }
        String limpio = nombreRol.trim().toUpperCase();
        return "ADMIN".equals(limpio) ? "ADMINISTRADOR" : limpio;
    }

    public static List<String> obtenerPermisos(String nombreRol) {
        String rolNormalizado = normalizarRol(nombreRol);
        if (rolNormalizado.isEmpty()) {
            return List.of();
        }
        return PERMISOS_POR_ROL.getOrDefault(rolNormalizado, List.of());
    }

    public static boolean tienePermiso(String nombreRol, String permiso) {
        if (permiso == null || permiso.isBlank()) {
            return true;
        }
        return obtenerPermisos(nombreRol).contains(permiso.trim().toUpperCase());
    }
}