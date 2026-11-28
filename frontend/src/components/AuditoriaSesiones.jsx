import { useEffect, useState } from "react";
import Header from "./Header";
import "../styles/auditoria-sesiones.css";
import { apiFetch, leerRespuestaSegura } from "../services/api";

export default function AuditoriaSesiones({
                                              usuarioActual,
                                              onIrDashboard,
                                              onIrUsuarios,
                                              onIrRoles,
                                              onIrInventario,
                                              onIrCategorias,
                                              onIrVentas,
                                              onIrHistorialFacturas,
                                              onIrClientes,
                                              onCerrarSesion,
                                          }) {
    const [registros, setRegistros] = useState([]);
    const [usuarios, setUsuarios] = useState([]);
    const [busqueda, setBusqueda] = useState("");
    const [cargando, setCargando] = useState(true);
    const [eliminandoId, setEliminandoId] = useState(null);
    const [mensaje, setMensaje] = useState("");
    const [esError, setEsError] = useState(false);

    // Estado para modal opcional de registro manual de sesión
    const [modalAbierto, setModalAbierto] = useState(false);
    const [accion, setAccion] = useState("INICIO_SESION");
    const [ipDispositivo, setIpDispositivo] = useState("");
    const [usuarioId, setUsuarioId] = useState("");
    const [guardando, setGuardando] = useState(false);

    const obtenerId = (item) => item?.id_auditoria_sesiones ?? item?.id;
    const obtenerIdUsuario = (user) => user?.id_usuario ?? user?.id;

    const obtenerNombreUsuario = (item) => {
        const user = item?.usuario;
        if (!user) return "—";
        if (typeof user === "string") return user;
        return (
            user.nombre_completo ||
            user.nombre ||
            user.correo ||
            (user.id_usuario ? `Usuario #${user.id_usuario}` : "—")
        );
    };

    const obtenerCorreoUsuario = (item) =>
        item?.usuario?.correo || item?.usuario?.email || "";

    const formatearFechaHora = (valor) => {
        if (!valor) return "—";
        const fecha = new Date(valor);
        if (Number.isNaN(fecha.getTime())) return String(valor);
        return fecha.toLocaleString("es-CO", {
            dateStyle: "short",
            timeStyle: "medium",
        });
    };

    const cargarRegistros = async (esMontado = () => true) => {
        try {
            const respuesta = await apiFetch("/auditoria_sesiones");
            const data = await leerRespuestaSegura(respuesta);
            if (!esMontado()) return;

            if (!respuesta.ok) {
                setEsError(true);
                setMensaje(
                    data?.mensaje ||
                    data?.error ||
                    `No se pudo cargar la auditoría de sesiones (${respuesta.status}).`
                );
                return;
            }

            setRegistros(Array.isArray(data) ? data : []);
        } catch {
            if (esMontado()) {
                setEsError(true);
                setMensaje("Error de conexión con el servidor al cargar la auditoría de sesiones.");
            }
        } finally {
            if (esMontado()) {
                setCargando(false);
            }
        }
    };

    const cargarUsuariosParaSelect = async () => {
        try {
            const resUsuarios = await apiFetch("/usuarios");
            if (resUsuarios.ok) {
                const dataUsuarios = await leerRespuestaSegura(resUsuarios);
                const lista = Array.isArray(dataUsuarios) ? dataUsuarios : [];
                setUsuarios(lista);
                if (lista.length > 0) {
                    const idActual = obtenerIdUsuario(usuarioActual);
                    const encontrado = lista.find(
                        (u) => String(obtenerIdUsuario(u)) === String(idActual)
                    );
                    const inicial = encontrado ?? lista[0];
                    setUsuarioId(String(obtenerIdUsuario(inicial) ?? ""));
                }
            }
        } catch {
            // Si no se pueden listar usuarios, el formulario igual permite ingresar un ID manual
        }
    };

    useEffect(() => {
        let montado = true;
        setCargando(true);
        setMensaje("");
        setEsError(false);

        void cargarRegistros(() => montado);
        void cargarUsuariosParaSelect();

        return () => {
            montado = false;
        };
    }, []);

    const manejarRecargar = async () => {
        setCargando(true);
        setMensaje("");
        setEsError(false);
        await cargarRegistros();
    };

    const abrirModalCrear = () => {
        setAccion("INICIO_SESION");
        setIpDispositivo("127.0.0.1");
        const idActual = obtenerIdUsuario(usuarioActual);
        if (idActual) {
            setUsuarioId(String(idActual));
        } else if (usuarios.length > 0) {
            setUsuarioId(String(obtenerIdUsuario(usuarios[0]) ?? ""));
        } else {
            setUsuarioId("");
        }
        setModalAbierto(true);
    };

    const cerrarModal = () => {
        setModalAbierto(false);
    };

    const manejarCrearRegistro = async (e) => {
        e.preventDefault();
        if (!usuarioId) {
            setEsError(true);
            setMensaje("Debes seleccionar o indicar un usuario.");
            return;
        }

        setGuardando(true);
        setMensaje("");
        setEsError(false);

        // fecha_hora se genera en @PrePersist del backend
        const payload = {
            accion: accion.trim(),
            ip_dispositivo: ipDispositivo.trim(),
            usuario: {
                id_usuario: Number(usuarioId),
            },
        };

        try {
            const respuesta = await apiFetch("/auditoria_sesiones", {
                method: "POST",
                body: JSON.stringify(payload),
            });
            const data = await leerRespuestaSegura(respuesta);

            if (!respuesta.ok) {
                setEsError(true);
                setMensaje(
                    data?.mensaje ||
                    data?.error ||
                    `No se pudo registrar el evento de sesión (${respuesta.status}).`
                );
                return;
            }

            setModalAbierto(false);
            setEsError(false);
            setMensaje("Registro de sesión guardado exitosamente.");
            setCargando(true);
            await cargarRegistros();
        } catch {
            setEsError(true);
            setMensaje("Error de conexión con el servidor al guardar el registro.");
        } finally {
            setGuardando(false);
        }
    };

    const manejarEliminar = async (item) => {
        const id = obtenerId(item);
        if (!id) {
            setEsError(true);
            setMensaje("No se encontró el identificador del registro de auditoría.");
            return;
        }

        const confirmar = window.confirm(
            `¿Seguro que deseas eliminar el registro de sesión #${id}?`
        );
        if (!confirmar) return;

        setEliminandoId(id);
        setMensaje("");
        setEsError(false);

        try {
            const respuesta = await apiFetch(`/auditoria_sesiones/${id}`, {
                method: "DELETE",
            });
            const data = await leerRespuestaSegura(respuesta);

            if (!respuesta.ok) {
                setEsError(true);
                setMensaje(
                    data?.mensaje ||
                    data?.error ||
                    `No se pudo eliminar el registro (${respuesta.status}).`
                );
                return;
            }

            setEsError(false);
            setMensaje("Registro de sesión eliminado exitosamente.");
            setRegistros((prev) => prev.filter((r) => obtenerId(r) !== id));
        } catch {
            setEsError(true);
            setMensaje("Error de conexión con el servidor al eliminar el registro.");
        } finally {
            setEliminandoId(null);
        }
    };

    const registrosFiltrados = registros.filter((item) => {
        const texto = busqueda.trim().toLowerCase();
        if (!texto) return true;
        const usuarioStr = obtenerNombreUsuario(item).toLowerCase();
        const correoStr = obtenerCorreoUsuario(item).toLowerCase();
        const ipStr = String(item?.ip_dispositivo || "").toLowerCase();
        const accionStr = String(item?.accion || "").toLowerCase();
        return (
            usuarioStr.includes(texto) ||
            correoStr.includes(texto) ||
            ipStr.includes(texto) ||
            accionStr.includes(texto)
        );
    });

    const nombreVisible =
        typeof usuarioActual === "string"
            ? usuarioActual
            : usuarioActual?.nombre_completo ||
            usuarioActual?.nombre ||
            usuarioActual?.correo ||
            "Administrador";

    return (
        <div className="usuarios-page">
            <Header
                vistaActiva="auditoria-sesiones"
                nombreUsuario={nombreVisible}
                onIrDashboard={onIrDashboard}
                onIrUsuarios={onIrUsuarios}
                onIrRoles={onIrRoles}
                onIrInventario={onIrInventario}
                onIrCategorias={onIrCategorias}
                onIrVentas={onIrVentas}
                onIrHistorialFacturas={onIrHistorialFacturas}
                onIrClientes={onIrClientes}
                onCerrarSesion={onCerrarSesion}
            />

            <main className="container">
                <div className="page-header">
                    <div>
                        <h1>Auditoría de Sesiones</h1>
                        <p className="subtitle">
                            Registro y trazabilidad de accesos y sesiones de usuarios en el ERP
                        </p>
                    </div>
                    <div style={{ display: "flex", gap: "10px" }}>
                        <button
                            type="button"
                            className="btn-secondary"
                            onClick={manejarRecargar}
                            disabled={cargando}
                        >
                            {cargando ? "Actualizando..." : "↻ Actualizar"}
                        </button>
                        <button
                            type="button"
                            className="btn-primary"
                            onClick={abrirModalCrear}
                        >
                            + Registrar Evento
                        </button>
                    </div>
                </div>

                {mensaje && (
                    <div className={`feedback-banner ${esError ? "error" : "exito"}`}>
                        {mensaje}
                    </div>
                )}

                <section className="card">
                    <div className="table-toolbar">
                        <input
                            type="text"
                            placeholder="🔍 Buscar por usuario, correo, IP o acción..."
                            value={busqueda}
                            onChange={(e) => setBusqueda(e.target.value)}
                        />
                    </div>

                    <table className="data-table">
                        <thead>
                        <tr>
                            <th>ID</th>
                            <th>Usuario</th>
                            <th>Acción</th>
                            <th>IP Dispositivo</th>
                            <th>Fecha y Hora</th>
                            <th>Acciones</th>
                        </tr>
                        </thead>
                        <tbody>
                        {cargando ? (
                            <tr>
                                <td colSpan="6">Cargando registros de auditoría...</td>
                            </tr>
                        ) : registrosFiltrados.length === 0 ? (
                            <tr>
                                <td colSpan="6">
                                    No hay registros de sesiones disponibles o que coincidan con la búsqueda.
                                </td>
                            </tr>
                        ) : (
                            registrosFiltrados.map((item, index) => {
                                const id = obtenerId(item);
                                const correo = obtenerCorreoUsuario(item);
                                const estaEliminando = eliminandoId === id;

                                return (
                                    <tr key={id ?? index}>
                                        <td>#{id ?? index + 1}</td>
                                        <td>
                                            <div>
                                                <strong>{obtenerNombreUsuario(item)}</strong>
                                                {correo && (
                                                    <div style={{ fontSize: "12px", opacity: 0.75 }}>
                                                        {correo}
                                                    </div>
                                                )}
                                            </div>
                                        </td>
                                        <td>
                                            <span className="badge badge-user">
                                                {item?.accion || "—"}
                                            </span>
                                        </td>
                                        <td>{item?.ip_dispositivo || "—"}</td>
                                        <td>{formatearFechaHora(item?.fecha_hora)}</td>
                                        <td className="action-links">
                                            <button
                                                type="button"
                                                className="btn-delete"
                                                onClick={() => manejarEliminar(item)}
                                                disabled={estaEliminando}
                                            >
                                                {estaEliminando ? "Eliminando..." : "Eliminar"}
                                            </button>
                                        </td>
                                    </tr>
                                );
                            })
                        )}
                        </tbody>
                    </table>
                </section>
            </main>

            {modalAbierto && (
                <div
                    className="modal-overlay"
                    onClick={(e) => {
                        if (e.target.classList.contains("modal-overlay")) {
                            cerrarModal();
                        }
                    }}
                >
                    <div className="modal-card">
                        <header className="modal-header">
                            <h2>Registrar Evento de Sesión</h2>
                            <button
                                type="button"
                                className="btn-close"
                                onClick={cerrarModal}
                                aria-label="Cerrar modal"
                            >
                                &times;
                            </button>
                        </header>

                        <form onSubmit={manejarCrearRegistro} className="modal-body">
                            <div className="form-group">
                                <label htmlFor="accion">Acción</label>
                                <input
                                    type="text"
                                    id="accion"
                                    name="accion"
                                    placeholder="Ej: INICIO_SESION o CIERRE_SESION"
                                    value={accion}
                                    onChange={(e) => setAccion(e.target.value)}
                                    required
                                />
                            </div>

                            <div className="form-group">
                                <label htmlFor="ip_dispositivo">IP del Dispositivo</label>
                                <input
                                    type="text"
                                    id="ip_dispositivo"
                                    name="ip_dispositivo"
                                    placeholder="Ej: 192.168.1.10"
                                    value={ipDispositivo}
                                    onChange={(e) => setIpDispositivo(e.target.value)}
                                    required
                                />
                            </div>

                            <div className="form-group">
                                <label htmlFor="usuario_id">Usuario</label>
                                {usuarios.length > 0 ? (
                                    <select
                                        id="usuario_id"
                                        name="usuario_id"
                                        value={usuarioId}
                                        onChange={(e) => setUsuarioId(e.target.value)}
                                        required
                                    >
                                        <option value="" disabled>
                                            Selecciona un usuario
                                        </option>
                                        {usuarios.map((u) => {
                                            const idU = obtenerIdUsuario(u);
                                            return (
                                                <option key={idU} value={idU}>
                                                    {u.nombre_completo || u.correo} ({u.correo})
                                                </option>
                                            );
                                        })}
                                    </select>
                                ) : (
                                    <input
                                        type="number"
                                        id="usuario_id"
                                        name="usuario_id"
                                        min="1"
                                        placeholder="ID del usuario"
                                        value={usuarioId}
                                        onChange={(e) => setUsuarioId(e.target.value)}
                                        required
                                    />
                                )}
                            </div>

                            <footer className="modal-footer">
                                <button
                                    type="button"
                                    className="btn-secondary"
                                    onClick={cerrarModal}
                                    disabled={guardando}
                                >
                                    Cancelar
                                </button>
                                <button type="submit" className="btn-submit" disabled={guardando}>
                                    {guardando ? "Guardando..." : "Guardar Registro"}
                                </button>
                            </footer>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}