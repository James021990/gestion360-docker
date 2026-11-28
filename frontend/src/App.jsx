import { useState } from "react";
import Dashboard from "./components/Dashboard";
import Clientes from "./components/Clientes";
import Ventas from "./components/Ventas";
import Categorias from "./components/Categorias";
import Productos from "./components/Productos";
import Usuarios from "./components/Usuarios";
import Roles from "./components/Roles";
import HistorialFacturas from "./components/HistorialFacturas";
import AuditoriaSesiones from "./components/AuditoriaSesiones";
import Login from "./components/Login";
import { limpiarSesionUsuario } from "./services/api";

export default function App() {
  const [vistaActual, setVistaActual] = useState("login");
  const [usuarioActual, setUsuarioActual] = useState(null);

  const cerrarSesion = () => {
    limpiarSesionUsuario();
    setUsuarioActual(null);
    setVistaActual("login");
  };

  const manejarLoginExitoso = (usuarioRecibido) => {
    if (!usuarioRecibido) return;
    setUsuarioActual(usuarioRecibido);
    setVistaActual("dashboard");
  };

  const irDashboard = () => setVistaActual("dashboard");
  const irUsuarios = () => setVistaActual("usuarios");
  const irRoles = () => setVistaActual("roles");
  const irProductos = () => setVistaActual("productos");
  const irCategorias = () => setVistaActual("categorias");
  const irVentas = () => setVistaActual("ventas");
  const irHistorialFacturas = () => setVistaActual("historial-facturas");
  const irClientes = () => setVistaActual("clientes");
  const irAuditoriaSesiones = () => setVistaActual("auditoria-sesiones");

  if (vistaActual === "login" || !usuarioActual) {
    return <Login onLoginExitoso={manejarLoginExitoso} />;
  }

  const usuarioCorreo =
      typeof usuarioActual === "string"
          ? usuarioActual
          : usuarioActual?.correo || usuarioActual?.email || "";

  if (vistaActual === "usuarios") {
    return (
        <Usuarios
            usuarioActual={usuarioActual}
            onIrDashboard={irDashboard}
            onIrUsuarios={irUsuarios}
            onIrRoles={irRoles}
            onIrInventario={irProductos}
            onIrCategorias={irCategorias}
            onIrVentas={irVentas}
            onIrHistorialFacturas={irHistorialFacturas}
            onIrClientes={irClientes}
            onIrAuditoriaSesiones={irAuditoriaSesiones}
            onCerrarSesion={cerrarSesion}
        />
    );
  }

  if (vistaActual === "roles") {
    return (
        <Roles
            usuarioActual={usuarioActual}
            onIrDashboard={irDashboard}
            onIrUsuarios={irUsuarios}
            onIrRoles={irRoles}
            onIrInventario={irProductos}
            onIrCategorias={irCategorias}
            onIrVentas={irVentas}
            onIrHistorialFacturas={irHistorialFacturas}
            onIrClientes={irClientes}
            onIrAuditoriaSesiones={irAuditoriaSesiones}
            onCerrarSesion={cerrarSesion}
        />
    );
  }

  if (vistaActual === "productos" || vistaActual === "inventario") {
    return (
        <Productos
            usuarioActual={usuarioActual}
            onIrDashboard={irDashboard}
            onIrUsuarios={irUsuarios}
            onIrRoles={irRoles}
            onIrInventario={irProductos}
            onIrCategorias={irCategorias}
            onIrVentas={irVentas}
            onIrHistorialFacturas={irHistorialFacturas}
            onIrClientes={irClientes}
            onIrAuditoriaSesiones={irAuditoriaSesiones}
            onCerrarSesion={cerrarSesion}
        />
    );
  }

  if (vistaActual === "categorias") {
    return (
        <Categorias
            usuarioActual={usuarioActual}
            onIrDashboard={irDashboard}
            onIrUsuarios={irUsuarios}
            onIrRoles={irRoles}
            onIrInventario={irProductos}
            onIrCategorias={irCategorias}
            onIrNuevaVenta={irVentas}
            onIrVentas={irVentas}
            onIrHistorialFacturas={irHistorialFacturas}
            onIrClientes={irClientes}
            onIrAuditoriaSesiones={irAuditoriaSesiones}
            onCerrarSesion={cerrarSesion}
        />
    );
  }

  if (vistaActual === "ventas") {
    return (
        <Ventas
            usuarioActual={usuarioActual}
            onIrDashboard={irDashboard}
            onIrUsuarios={irUsuarios}
            onIrRoles={irRoles}
            onIrInventario={irProductos}
            onIrCategorias={irCategorias}
            onIrVentas={irVentas}
            onIrHistorialFacturas={irHistorialFacturas}
            onIrClientes={irClientes}
            onIrAuditoriaSesiones={irAuditoriaSesiones}
            onCerrarSesion={cerrarSesion}
        />
    );
  }

  if (vistaActual === "historial-facturas") {
    return (
        <HistorialFacturas
            usuarioActual={usuarioActual}
            onIrDashboard={irDashboard}
            onIrUsuarios={irUsuarios}
            onIrRoles={irRoles}
            onIrInventario={irProductos}
            onIrCategorias={irCategorias}
            onIrVentas={irVentas}
            onIrHistorialFacturas={irHistorialFacturas}
            onIrClientes={irClientes}
            onIrAuditoriaSesiones={irAuditoriaSesiones}
            onCerrarSesion={cerrarSesion}
        />
    );
  }

  if (vistaActual === "clientes") {
    return (
        <Clientes
            usuarioActual={usuarioActual}
            onIrDashboard={irDashboard}
            onIrUsuarios={irUsuarios}
            onIrRoles={irRoles}
            onIrInventario={irProductos}
            onIrCategorias={irCategorias}
            onIrVentas={irVentas}
            onIrNuevaVenta={irVentas}
            onIrHistorialFacturas={irHistorialFacturas}
            onIrClientes={irClientes}
            onIrAuditoriaSesiones={irAuditoriaSesiones}
            onCerrarSesion={cerrarSesion}
        />
    );
  }

  if (vistaActual === "auditoria-sesiones") {
    return (
        <AuditoriaSesiones
            usuarioActual={usuarioActual}
            onIrDashboard={irDashboard}
            onIrUsuarios={irUsuarios}
            onIrRoles={irRoles}
            onIrInventario={irProductos}
            onIrCategorias={irCategorias}
            onIrVentas={irVentas}
            onIrHistorialFacturas={irHistorialFacturas}
            onIrClientes={irClientes}
            onIrAuditoriaSesiones={irAuditoriaSesiones}
            onCerrarSesion={cerrarSesion}
        />
    );
  }

  return (
      <Dashboard
          usuarioActual={usuarioActual}
          usuarioCorreo={usuarioCorreo}
          onIrUsuarios={irUsuarios}
          onIrRoles={irRoles}
          onIrInventario={irProductos}
          onIrProductos={irProductos}
          onIrCategorias={irCategorias}
          onIrVentas={irVentas}
          onIrHistorialFacturas={irHistorialFacturas}
          onIrClientes={irClientes}
          onIrAuditoriaSesiones={irAuditoriaSesiones}
          onCerrarSesion={cerrarSesion}
      />
  );
}