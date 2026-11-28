export function obtenerRolUsuario(usuarioActual) {
    if (!usuarioActual) return "";

    if (typeof usuarioActual === "string") {
        return usuarioActual.trim().toUpperCase();
    }

    const rolRaw =
        usuarioActual?.rol?.nombre_rol ??
        usuarioActual?.rol?.nombreRol ??
        usuarioActual?.rol?.nombre ??
        usuarioActual?.nombre_rol ??
        usuarioActual?.rol ??
        localStorage.getItem("rolUsuario") ??
        localStorage.getItem("userRole") ??
        "";

    return String(rolRaw).trim().toUpperCase();
}

export function obtenerPermisosUsuario(usuarioActual) {
    if (!usuarioActual || typeof usuarioActual !== "object") return [];

    const lista =
        usuarioActual?.permisos ??
        usuarioActual?.rol?.permisos ??
        [];

    if (!Array.isArray(lista)) return [];

    return lista
        .map((p) =>
            typeof p === "string"
                ? p
                : p?.nombre_permiso ?? p?.nombrePermiso ?? p?.codigo ?? p?.nombre ?? ""
        )
        .map((s) => String(s).trim().toUpperCase())
        .filter(Boolean);
}

export function puedeVerModulo(usuarioActual, modulo) {
    const rol = obtenerRolUsuario(usuarioActual);
    const permisos = obtenerPermisosUsuario(usuarioActual);

    if (rol.includes("ADMIN")) return true;

    if (rol.includes("CAJERO")) {
        const permitidosCajero = [
            "dashboard",
            "ventas",
            "historial-facturas",
            "clientes",
            "inventario",
            "productos",
            "categorias",
        ];
        return permitidosCajero.includes(modulo);
    }

    const mapaPermisos = {
        usuarios: ["GESTIONAR_USUARIOS"],
        roles: ["GESTIONAR_ROLES", "GESTIONAR_USUARIOS"],
        "auditoria-sesiones": ["GESTIONAR_USUARIOS", "VER_AUDITORIA"],
        inventario: ["VER_INVENTARIO", "GESTIONAR_INVENTARIO"],
        productos: ["VER_INVENTARIO", "GESTIONAR_INVENTARIO"],
        categorias: ["GESTIONAR_INVENTARIO", "VER_INVENTARIO"],
        ventas: ["REGISTRAR_VENTAS", "GESTIONAR_VENTAS"],
        "historial-facturas": ["VER_FACTURAS", "REGISTRAR_VENTAS", "GESTIONAR_VENTAS"],
        clientes: ["GESTIONAR_CLIENTES", "REGISTRAR_VENTAS"],
    };

    const requeridos = mapaPermisos[modulo];
    if (!requeridos) return true;
    if (permisos.length === 0) return true;

    return requeridos.some((perm) => permisos.includes(perm));
}

export function puedeEditarEnModulo(usuarioActual, modulo) {
    const rol = obtenerRolUsuario(usuarioActual);
    if (rol.includes("ADMIN")) return true;
    if (rol.includes("CAJERO")) {
        return ["ventas", "clientes"].includes(modulo);
    }
    return true;
}