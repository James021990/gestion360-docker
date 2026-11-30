const RAW_ORIGIN = (
    import.meta.env.VITE_API_URL || "http://localhost:8080"
)
    .toString()
    .trim()
    .replace(/\/+$/, "");

const API_BASE_URL = RAW_ORIGIN.endsWith("/api")
    ? RAW_ORIGIN
    : `${RAW_ORIGIN}/api`;

export function guardarSesionUsuario(usuario) {
    if (typeof window === "undefined" || !usuario) return;

    const rolNormalizado = (
        usuario.rol ||
        usuario.nombre_rol ||
        usuario.role ||
        ""
    )
        .toString()
        .trim();

    const usuarioConRol = {
        ...usuario,
        rol: rolNormalizado,
    };

    localStorage.setItem("usuario", JSON.stringify(usuarioConRol));

    if (rolNormalizado) {
        localStorage.setItem("userRole", rolNormalizado);
    } else {
        localStorage.removeItem("userRole");
    }
}

export function limpiarSesionUsuario() {
    if (typeof window === "undefined") return;
    localStorage.removeItem("userRole");
    localStorage.removeItem("usuario");
}

export function obtenerRolActual() {
    if (typeof window === "undefined") return "";

    const rolDirecto = localStorage.getItem("userRole");
    if (rolDirecto && rolDirecto.trim()) {
        return rolDirecto.trim();
    }

    try {
        const raw = localStorage.getItem("usuario");
        if (!raw) return "";
        const usuario = JSON.parse(raw);
        return (usuario?.rol || usuario?.nombre_rol || usuario?.role || "")
            .toString()
            .trim();
    } catch {
        return "";
    }
}

export function obtenerUsuarioActual() {
    if (typeof window === "undefined") return null;
    try {
        const raw = localStorage.getItem("usuario");
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
}

export function construirHeaders(headersExtra = {}) {
    const rol = obtenerRolActual();
    const usuario = obtenerUsuarioActual();
    const esFormData =
        typeof FormData !== "undefined" && headersExtra instanceof FormData;

    const headers = {
        ...(esFormData ? {} : { "Content-Type": "application/json" }),
        ...headersExtra,
    };

    if (rol) {
        headers["X-User-Role"] = rol;
    }

    const idUsuario = usuario?.id_usuario ?? usuario?.idUsuario ?? usuario?.id;
    if (idUsuario !== undefined && idUsuario !== null && String(idUsuario).trim() !== "") {
        headers["X-Usuario-Id"] = String(idUsuario).trim();
    }

    const correoUsuario = usuario?.correo ?? usuario?.email;
    if (correoUsuario && String(correoUsuario).trim() !== "") {
        headers["X-Usuario"] = String(correoUsuario).trim();
    }

    return headers;
}

export async function apiFetch(endpoint, options = {}) {
    const url = endpoint.startsWith("http")
        ? endpoint
        : `${API_BASE_URL}${endpoint.startsWith("/") ? endpoint : `/${endpoint}`}`;

    const { headers: headersOpciones, ...restoOpciones } = options;

    return fetch(url, {
        ...restoOpciones,
        headers: construirHeaders(headersOpciones || {}),
    });
}

export async function leerRespuestaSegura(respuesta) {
    const texto = await respuesta.text();
    if (!texto) return null;
    try {
        return JSON.parse(texto);
    } catch {
        return { mensaje: texto };
    }
}