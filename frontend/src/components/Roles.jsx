import { useEffect, useState } from "react";
import Header from "./Header";
import "../styles/roles.css";
import { apiFetch, leerRespuestaSegura } from "../services/api";

export default function Roles({
                                  usuarioActual,
                                  onIrDashboard,
                                  onIrUsuarios,
                                  onIrInventario,
                                  onIrVentas,
                              }) {
    const [roles, setRoles] = useState([]);
    const [busqueda, setBusqueda] = useState("");
    const [modalAbierto, setModalAbierto] = useState(false);

    // null = crear nuevo rol | objeto = editar rol existente
    const [rolEditando, setRolEditando] = useState(null);

    const [nombreRol, setNombreRol] = useState("");
    const [descripcion, setDescripcion] = useState("");

    const [cargando, setCargando] = useState(false);
    const [mensaje, setMensaje] = useState("");
    const [esError, setEsError] = useState(false);

    const obtenerIdRol = (rol) => rol?.id_rol ?? rol?.id;

    const cargarRoles = async () => {
        try {
            const respuesta = await apiFetch("/roles");
            const data = await leerRespuestaSegura(respuesta);
            if (!respuesta.ok) {
                setEsError(true);
                setMensaje(
                    data?.mensaje || data?.error || `Error al cargar roles (${respuesta.status}).`
                );
                return;
            }
            setRoles(Array.isArray(data) ? data : []);
        } catch {
            setEsError(true);
            setMensaje("No se pudieron cargar los roles desde el backend.");
        }
    };

    useEffect(() => {
        let montado = true;

        const inicializar = async () => {
            try {
                const respuesta = await apiFetch("/roles");
                const data = await leerRespuestaSegura(respuesta);
                if (!montado) return;

                if (!respuesta.ok) {
                    setEsError(true);
                    setMensaje(
                        data?.mensaje || data?.error || `Error al cargar roles (${respuesta.status}).`
                    );
                    return;
                }

                setRoles(Array.isArray(data) ? data : []);
            } catch {
                if (montado) {
                    setEsError(true);
                    setMensaje("No se pudieron cargar los roles desde el backend.");
                }
            }
        };

        void inicializar();

        return () => {
            montado = false;
        };
    }, []);

    const abrirModalCrear = () => {
        setRolEditando(null);
        setNombreRol("");
        setDescripcion("");
        setModalAbierto(true);
    };

    const abrirModalEditar = (rol) => {
        setRolEditando(rol);
        setNombreRol(rol.nombre_rol || "");
        setDescripcion(rol.descripcion || "");
        setModalAbierto(true);
    };

    const cerrarModal = () => {
        setModalAbierto(false);
        setRolEditando(null);
    };

    const manejarGuardarRol = async (e) => {
        e.preventDefault();
        setCargando(true);
        setEsError(false);
        setMensaje("");

        const esEdicion = Boolean(rolEditando);
        const idObjetivo = obtenerIdRol(rolEditando);

        const payload = {
            nombre_rol: nombreRol.trim(),
            descripcion: descripcion.trim(),
        };

        const endpoint = esEdicion ? `/roles/${idObjetivo}` : "/roles";
        const metodo = esEdicion ? "PUT" : "POST";

        try {
            const respuesta = await apiFetch(endpoint, {
                method: metodo,
                body: JSON.stringify(payload),
            });
            const errorData = await leerRespuestaSegura(respuesta);

            if (!respuesta.ok) {
                setCargando(false);
                setEsError(true);
                setMensaje(
                    errorData?.mensaje ||
                    errorData?.error ||
                    (esEdicion
                        ? "No se pudo actualizar el rol."
                        : "No se pudo registrar el rol.")
                );
                return;
            }

            setCargando(false);
            setModalAbierto(false);
            setRolEditando(null);
            setEsError(false);
            setMensaje(
                esEdicion ? "Rol actualizado exitosamente." : "Rol creado exitosamente."
            );
            await cargarRoles();
        } catch {
            setCargando(false);
            setEsError(true);
            setMensaje("Error de conexión con el servidor al guardar el rol.");
        }
    };

    const manejarEliminarRol = async (rol) => {
        const idObjetivo = obtenerIdRol(rol);
        if (!idObjetivo) {
            setEsError(true);
            setMensaje("No se encontró el identificador del rol.");
            return;
        }

        const confirmar = window.confirm(
            `¿Seguro que deseas eliminar el rol "${rol.nombre_rol}"?`
        );
        if (!confirmar) return;

        setCargando(true);
        setEsError(false);
        setMensaje("");

        try {
            const respuesta = await apiFetch(`/roles/${idObjetivo}`, {
                method: "DELETE",
            });
            const errorData = await leerRespuestaSegura(respuesta);

            if (!respuesta.ok) {
                setCargando(false);
                setEsError(true);
                setMensaje(
                    errorData?.mensaje ||
                    errorData?.error ||
                    "No se pudo eliminar el rol. Verifica que no esté asignado a usuarios."
                );
                return;
            }

            setCargando(false);
            setEsError(false);
            setMensaje("Rol eliminado exitosamente.");
            await cargarRoles();
        } catch {
            setCargando(false);
            setEsError(true);
            setMensaje("Error de conexión con el servidor al eliminar el rol.");
        }
    };

    const rolesFiltrados = roles.filter((r) => {
        const texto = busqueda.toLowerCase();
        const nombre = (r.nombre_rol || "").toLowerCase();
        const desc = (r.descripcion || "").toLowerCase();
        return nombre.includes(texto) || desc.includes(texto);
    });

    const nombreVisible =
        typeof usuarioActual === "string"
            ? usuarioActual
            : usuarioActual?.nombre_completo || usuarioActual?.nombre || "Administrador";

    const esModoEdicion = Boolean(rolEditando);

    return (
        <div className="usuarios-page">
            <Header
                vistaActiva="roles"
                nombreUsuario={nombreVisible}
                onIrDashboard={onIrDashboard}
                onIrUsuarios={onIrUsuarios}
                onIrRoles={() => {}}
                onIrInventario={onIrInventario}
                onIrVentas={onIrVentas}
            />

            <main className="container">
                <div className="page-header">
                    <div>
                        <h1>Gestión de Roles</h1>
                        <p className="subtitle">
                            Administra los roles y permisos del sistema ERP
                        </p>
                    </div>
                    <button
                        type="button"
                        className="btn-primary"
                        onClick={abrirModalCrear}
                    >
                        + Crear Nuevo Rol
                    </button>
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
                            placeholder="🔍 Buscar por nombre o descripción..."
                            value={busqueda}
                            onChange={(e) => setBusqueda(e.target.value)}
                        />
                    </div>

                    <table className="data-table">
                        <thead>
                        <tr>
                            <th>ID</th>
                            <th>Nombre del Rol</th>
                            <th>Descripción</th>
                            <th>Acciones</th>
                        </tr>
                        </thead>
                        <tbody>
                        {rolesFiltrados.length === 0 ? (
                            <tr>
                                <td colSpan="4">
                                    No hay roles registrados o que coincidan con la búsqueda.
                                </td>
                            </tr>
                        ) : (
                            rolesFiltrados.map((rol, index) => {
                                const idRol = obtenerIdRol(rol);
                                const nombre = rol.nombre_rol || "Sin nombre";
                                const esAdmin = nombre.toUpperCase().includes("ADMIN");

                                return (
                                    <tr key={idRol ?? index}>
                                        <td>#{idRol ?? index + 1}</td>
                                        <td>
                                            <span
                                                className={`badge ${esAdmin ? "badge-admin" : "badge-user"}`}
                                            >
                                                {nombre}
                                            </span>
                                        </td>
                                        <td>{rol.descripcion}</td>
                                        <td className="action-links">
                                            <button
                                                type="button"
                                                className="btn-edit"
                                                onClick={() => abrirModalEditar(rol)}
                                                disabled={cargando}
                                            >
                                                Editar
                                            </button>
                                            <button
                                                type="button"
                                                className="btn-delete"
                                                onClick={() => manejarEliminarRol(rol)}
                                                disabled={cargando}
                                            >
                                                Eliminar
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
                            <h2>{esModoEdicion ? "Editar Rol" : "Registrar Nuevo Rol"}</h2>
                            <button
                                type="button"
                                className="btn-close"
                                onClick={cerrarModal}
                                aria-label="Cerrar modal"
                            >
                                &times;
                            </button>
                        </header>

                        <form onSubmit={manejarGuardarRol} className="modal-body">
                            <div className="form-group">
                                <label htmlFor="nombre_rol">Nombre del Rol</label>
                                <input
                                    type="text"
                                    id="nombre_rol"
                                    name="nombre_rol"
                                    placeholder="Ej: ADMINISTRADOR, VENDEDOR"
                                    value={nombreRol}
                                    onChange={(e) => setNombreRol(e.target.value)}
                                    required
                                />
                            </div>

                            <div className="form-group">
                                <label htmlFor="descripcion">Descripción</label>
                                <input
                                    type="text"
                                    id="descripcion"
                                    name="descripcion"
                                    placeholder="Describe las funciones o alcance del rol"
                                    value={descripcion}
                                    onChange={(e) => setDescripcion(e.target.value)}
                                    required
                                />
                            </div>

                            <footer className="modal-footer">
                                <button
                                    type="button"
                                    className="btn-secondary"
                                    onClick={cerrarModal}
                                    disabled={cargando}
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    className="btn-submit"
                                    disabled={cargando}
                                >
                                    {cargando
                                        ? "Guardando..."
                                        : esModoEdicion
                                            ? "Actualizar Rol"
                                            : "Guardar Rol"}
                                </button>
                            </footer>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}