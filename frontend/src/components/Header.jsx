import logo from "../assets/logo.png";
import { puedeVerModulo } from "../utils/permisos.js";

export default function Header({
                                   vistaActiva,
                                   usuarioActual,
                                   nombreUsuario,
                                   onIrDashboard,
                                   onIrUsuarios,
                                   onIrRoles,
                                   onIrInventario,
                                   onIrCategorias,
                                   onIrVentas,
                                   onIrHistorialFacturas,
                                   onIrClientes,
                                   onIrAuditoriaSesiones,
                                   onCerrarSesion,
                               }) {
    const srcLogo = typeof logo === "string" ? logo : String(logo);
    const nombreVisible =
        nombreUsuario ||
        (typeof usuarioActual === "string"
            ? usuarioActual
            : usuarioActual?.nombre_completo ||
            usuarioActual?.nombre ||
            usuarioActual?.correo ||
            "Usuario");

    return (
        <header className="app-header">
            <div className="header-container">
                <div className="logo-area">
                    <img
                        src={srcLogo}
                        alt="Gestión 360"
                        className="header-logo"
                        onClick={onIrDashboard}
                        style={{ cursor: onIrDashboard ? "pointer" : "default" }}
                    />
                </div>

                <nav className="nav-links">
                    {puedeVerModulo(usuarioActual, "dashboard") && (
                        <button
                            type="button"
                            className={`nav-item ${vistaActiva === "dashboard" ? "active" : ""}`}
                            onClick={onIrDashboard}
                        >
                            Dashboard
                        </button>
                    )}

                    {puedeVerModulo(usuarioActual, "usuarios") && (
                        <button
                            type="button"
                            className={`nav-item ${vistaActiva === "usuarios" ? "active" : ""}`}
                            onClick={onIrUsuarios}
                        >
                            Usuarios
                        </button>
                    )}

                    {puedeVerModulo(usuarioActual, "roles") && (
                        <button
                            type="button"
                            className={`nav-item ${vistaActiva === "roles" ? "active" : ""}`}
                            onClick={onIrRoles}
                        >
                            Roles
                        </button>
                    )}

                    {puedeVerModulo(usuarioActual, "inventario") && (
                        <button
                            type="button"
                            className={`nav-item ${vistaActiva === "inventario" ? "active" : ""}`}
                            onClick={onIrInventario}
                        >
                            Inventario
                        </button>
                    )}

                    {puedeVerModulo(usuarioActual, "ventas") && (
                        <button
                            type="button"
                            className={`nav-item ${vistaActiva === "ventas" ? "active" : ""}`}
                            onClick={onIrVentas}
                        >
                            Ventas
                        </button>
                    )}

                    {puedeVerModulo(usuarioActual, "auditoria-sesiones") && (
                        <button
                            type="button"
                            className={`nav-item ${vistaActiva === "auditoria-sesiones" ? "active" : ""}`}
                            onClick={onIrAuditoriaSesiones}
                        >
                            Auditoría
                        </button>
                    )}
                </nav>

                <div className="user-profile">
                    <span className="user-avatar">👤</span>
                    <span className="user-name">{nombreVisible}</span>
                    {onCerrarSesion && (
                        <button
                            type="button"
                            className="nav-item"
                            onClick={onCerrarSesion}
                        >
                            Salir
                        </button>
                    )}
                </div>
            </div>
        </header>
    );
}