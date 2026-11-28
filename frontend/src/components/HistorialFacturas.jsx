import { useEffect, useState } from "react";
import Header from "./Header";
import "../styles/factura.css";
import { apiFetch, leerRespuestaSegura } from "../services/api";
import { puedeEditarEnModulo } from "../utils/permisos";

const FORMULARIO_EDICION_VACIO = {
    forma_pago: "Efectivo",
    estado_factura: "Completada",
    subtotal: "",
    iva: "",
    total: "",
};

const obtenerIdFactura = (fac) =>
    fac?.id_factura ?? fac?.idFactura ?? fac?.id ?? null;

const obtenerIdFacturaDesdeDetalle = (det) =>
    det?.factura?.id_factura ??
    det?.factura?.idFactura ??
    det?.factura?.id ??
    det?.id_factura ??
    det?.idFactura ??
    det?.facturaId ??
    det?.idFacturaFk ??
    null;

const obtenerNumeroFactura = (fac) =>
    fac?.numero_factura ?? fac?.numeroFactura ?? fac?.numero ?? "";

const obtenerFormaPago = (fac) =>
    fac?.forma_pago ?? fac?.formaPago ?? "Efectivo";

const obtenerEstadoFactura = (fac) =>
    fac?.estado_factura ?? fac?.estadoFactura ?? fac?.estado ?? "Completada";

const obtenerNombreProductoDetalle = (det) => {
    const prod = det?.producto;
    if (prod) {
        const nombre = prod?.nombre ?? prod?.nombre_producto ?? prod?.nombreProducto;
        if (nombre) return nombre;
        const idProd = prod?.id_productos ?? prod?.id_producto ?? prod?.idProducto ?? prod?.id;
        if (idProd !== undefined && idProd !== null) return `Producto #${idProd}`;
    }
    return det?.nombre_producto ?? det?.nombreProducto ?? det?.producto_nombre ?? "Producto";
};

export default function HistorialFacturas({
                                              usuarioActual,
                                              onIrDashboard,
                                              onIrUsuarios,
                                              onIrInventario,
                                              onIrNuevaVenta,
                                          }) {
    const puedeModificar = puedeEditarEnModulo(usuarioActual, "historial-facturas");

    const [facturas, setFacturas] = useState([]);
    const [detalles, setDetalles] = useState([]);
    const [detallesDirectosFactura, setDetallesDirectosFactura] = useState([]);
    const [busqueda, setBusqueda] = useState("");
    const [facturaConsultada, setFacturaConsultada] = useState(null);
    const [cargando, setCargando] = useState(true);
    const [cargandoDetalle, setCargandoDetalle] = useState(false);

    // Estados para modificar / eliminar factura (ADMIN)
    const [facturaEditando, setFacturaEditando] = useState(null);
    const [formEdicion, setFormEdicion] = useState(FORMULARIO_EDICION_VACIO);
    const [guardandoEdicion, setGuardandoEdicion] = useState(false);
    const [eliminandoId, setEliminandoId] = useState(null);

    const [mensaje, setMensaje] = useState("");
    const [esError, setEsError] = useState(false);

    const formatearMoneda = (valor) => {
        return new Intl.NumberFormat("es-CO", {
            style: "currency",
            currency: "COP",
            minimumFractionDigits: 0,
        }).format(Number(valor) || 0);
    };

    const cargarHistorial = async () => {
        setCargando(true);
        setMensaje("");
        setEsError(false);
        try {
            const [resFacturas, resDetalles] = await Promise.all([
                apiFetch("/facturas"),
                apiFetch("/detalle_factura").catch(() => null),
            ]);

            if (!resFacturas.ok) {
                throw new Error(`Error al cargar facturas (${resFacturas.status})`);
            }

            const dataFacturas = await resFacturas.json();
            const listaFacturas = Array.isArray(dataFacturas) ? dataFacturas : [];
            setFacturas(listaFacturas);

            if (resDetalles && resDetalles.ok) {
                const dataDetalles = await resDetalles.json();
                setDetalles(Array.isArray(dataDetalles) ? dataDetalles : []);
            } else {
                setDetalles([]);
            }

            setFacturaConsultada((prev) => {
                if (!prev) return null;
                const idPrev = obtenerIdFactura(prev);
                const numPrev = obtenerNumeroFactura(prev);
                return (
                    listaFacturas.find((f) => {
                        const idF = obtenerIdFactura(f);
                        if (idPrev !== null && idPrev !== undefined && idF !== null && idF !== undefined) {
                            return String(idF) === String(idPrev);
                        }
                        return numPrev && obtenerNumeroFactura(f) === numPrev;
                    }) || null
                );
            });
        } catch (err) {
            setEsError(true);
            setMensaje(err.message || "No se pudo cargar el historial de facturas.");
        } finally {
            setCargando(false);
        }
    };

    useEffect(() => {
        void cargarHistorial();
    }, []);

    const abrirDetalleFactura = async (fac) => {
        setFacturaConsultada(fac);
        setDetallesDirectosFactura([]);

        const anidados =
            fac?.detalles ??
            fac?.detalleFacturas ??
            fac?.detalle_facturas ??
            fac?.items ??
            [];

        if (Array.isArray(anidados) && anidados.length > 0) {
            setDetallesDirectosFactura(anidados);
            return;
        }

        const idFac = obtenerIdFactura(fac);
        if (idFac === null || idFac === undefined) return;

        setCargandoDetalle(true);
        try {
            const res = await apiFetch(`/facturas/${idFac}/detalles`);
            if (res.ok) {
                const data = await res.json();
                if (Array.isArray(data) && data.length > 0) {
                    const filtradosDirectos = data.filter((det) => {
                        const idDet = obtenerIdFacturaDesdeDetalle(det);
                        return idDet === null || idDet === undefined || String(idDet) === String(idFac);
                    });
                    setDetallesDirectosFactura(filtradosDirectos);
                }
            }
        } catch {
            // Si el endpoint anidado no existe, se usará el arreglo global de detalles
        } finally {
            setCargandoDetalle(false);
        }
    };

    const abrirModalEditarFactura = (fac) => {
        if (!puedeModificar) return;
        setMensaje("");
        setEsError(false);
        setFacturaEditando(fac);
        setFormEdicion({
            forma_pago: obtenerFormaPago(fac),
            estado_factura: obtenerEstadoFactura(fac),
            subtotal: String(Number(fac?.subtotal ?? 0) || 0),
            iva: String(Number(fac?.iva ?? 0) || 0),
            total: String(Number(fac?.total ?? 0) || 0),
        });
    };

    const cerrarModalEditarFactura = () => {
        setFacturaEditando(null);
        setFormEdicion(FORMULARIO_EDICION_VACIO);
    };

    const manejarCambioEdicion = (e) => {
        const { name, value } = e.target;
        setFormEdicion((prev) => {
            const actualizado = { ...prev, [name]: value };
            if (name === "subtotal" || name === "iva") {
                const subNum = Number(name === "subtotal" ? value : prev.subtotal) || 0;
                const ivaNum = Number(name === "iva" ? value : prev.iva) || 0;
                actualizado.total = String(Math.max(0, subNum + ivaNum));
            }
            return actualizado;
        });
    };

    const guardarCambiosFactura = async (e) => {
        e.preventDefault();
        if (!puedeModificar || !facturaEditando) return;

        const idFac = obtenerIdFactura(facturaEditando);
        if (idFac === null || idFac === undefined) {
            setEsError(true);
            setMensaje("No se encontró el ID de la factura para actualizar.");
            return;
        }

        const subtotalNum = Number(formEdicion.subtotal);
        const ivaNum = Number(formEdicion.iva);
        const totalNum = Number(formEdicion.total);

        if (
            Number.isNaN(subtotalNum) || subtotalNum < 0 ||
            Number.isNaN(ivaNum) || ivaNum < 0 ||
            Number.isNaN(totalNum) || totalNum < 0
        ) {
            setEsError(true);
            setMensaje("Verifica que subtotal, IVA y total sean valores numéricos válidos.");
            return;
        }

        setGuardandoEdicion(true);
        setMensaje("");
        setEsError(false);

        const payload = {
            ...facturaEditando,
            id_factura: idFac,
            forma_pago: formEdicion.forma_pago,
            formaPago: formEdicion.forma_pago,
            estado_factura: formEdicion.estado_factura,
            estadoFactura: formEdicion.estado_factura,
            subtotal: subtotalNum,
            iva: ivaNum,
            total: totalNum,
        };

        try {
            const res = await apiFetch(`/facturas/${idFac}`, {
                method: "PUT",
                body: JSON.stringify(payload),
            });

            const data = await leerRespuestaSegura(res);
            if (!res.ok) {
                throw new Error(
                    data?.mensaje || data?.error || `Error al actualizar factura (${res.status})`
                );
            }

            const facturaActualizada =
                data && typeof data === "object" && !Array.isArray(data)
                    ? { ...facturaEditando, ...data }
                    : payload;

            setFacturas((prev) =>
                prev.map((f) =>
                    String(obtenerIdFactura(f)) === String(idFac) ? facturaActualizada : f
                )
            );

            if (
                facturaConsultada &&
                String(obtenerIdFactura(facturaConsultada)) === String(idFac)
            ) {
                setFacturaConsultada(facturaActualizada);
            }

            setEsError(false);
            setMensaje(
                `Factura ${obtenerNumeroFactura(facturaActualizada) || `#${idFac}`} actualizada correctamente.`
            );
            cerrarModalEditarFactura();
        } catch (err) {
            setEsError(true);
            setMensaje(`No se pudo modificar la factura: ${err.message}`);
        } finally {
            setGuardandoEdicion(false);
        }
    };

    const eliminarFactura = async (fac) => {
        if (!puedeModificar) return;
        const idFac = obtenerIdFactura(fac);
        if (idFac === null || idFac === undefined) return;

        const codigo = obtenerNumeroFactura(fac) || `#${idFac}`;
        const confirmar = window.confirm(
            `¿Estás seguro de eliminar permanentemente la factura ${codigo}? Esta acción no se puede deshacer.`
        );
        if (!confirmar) return;

        setEliminandoId(idFac);
        setMensaje("");
        setEsError(false);

        try {
            const res = await apiFetch(`/facturas/${idFac}`, {
                method: "DELETE",
            });

            if (!res.ok) {
                const data = await leerRespuestaSegura(res);
                throw new Error(
                    data?.mensaje || data?.error || `Error al eliminar factura (${res.status})`
                );
            }

            setFacturas((prev) =>
                prev.filter((f) => String(obtenerIdFactura(f)) !== String(idFac))
            );
            setDetalles((prev) =>
                prev.filter((d) => String(obtenerIdFacturaDesdeDetalle(d)) !== String(idFac))
            );

            if (
                facturaConsultada &&
                String(obtenerIdFactura(facturaConsultada)) === String(idFac)
            ) {
                setFacturaConsultada(null);
                setDetallesDirectosFactura([]);
            }

            if (
                facturaEditando &&
                String(obtenerIdFactura(facturaEditando)) === String(idFac)
            ) {
                cerrarModalEditarFactura();
            }

            setEsError(false);
            setMensaje(`Factura ${codigo} eliminada correctamente.`);
        } catch (err) {
            setEsError(true);
            setMensaje(`No se pudo eliminar la factura: ${err.message}`);
        } finally {
            setEliminandoId(null);
        }
    };

    const facturasFiltradas = facturas.filter((fac) => {
        const texto = busqueda.toLowerCase();
        const numero = obtenerNumeroFactura(fac).toLowerCase();
        const pago = obtenerFormaPago(fac).toLowerCase();
        const estado = obtenerEstadoFactura(fac).toLowerCase();
        return numero.includes(texto) || pago.includes(texto) || estado.includes(texto);
    });

    const detallesFacturaConsultada = (() => {
        if (!facturaConsultada) return [];
        if (detallesDirectosFactura.length > 0) {
            return detallesDirectosFactura;
        }

        const idObjetivo = obtenerIdFactura(facturaConsultada);
        const numeroObjetivo = String(obtenerNumeroFactura(facturaConsultada) || "").trim();

        return detalles.filter((det) => {
            const idDet = obtenerIdFacturaDesdeDetalle(det);
            if (idObjetivo !== null && idObjetivo !== undefined) {
                if (idDet !== null && idDet !== undefined) {
                    return String(idDet) === String(idObjetivo);
                }
            }

            const numDet = String(
                det?.factura?.numero_factura ??
                det?.factura?.numeroFactura ??
                det?.numero_factura ??
                det?.numeroFactura ??
                ""
            ).trim();

            return Boolean(numeroObjetivo && numDet && numDet === numeroObjetivo);
        });
    })();

    const nombreUsuarioMostrar =
        typeof usuarioActual === "string"
            ? usuarioActual
            : usuarioActual?.nombre || usuarioActual?.correo || usuarioActual?.email || "Usuario";

    const manejarClickNuevaVenta = () => {
        if (onIrNuevaVenta) {
            onIrNuevaVenta();
            return;
        }
        window.location.hash = "#/ventas";
    };

    return (
        <div className="ventas-page">
            <Header
                vistaActiva="ventas"
                usuarioActual={usuarioActual}
                nombreUsuario={nombreUsuarioMostrar}
                onIrDashboard={onIrDashboard}
                onIrUsuarios={onIrUsuarios}
                onIrInventario={onIrInventario}
            />

            <main className="container">
                <div className="page-header">
                    <div>
                        <h1>Historial de Facturas</h1>
                        <p className="subtitle">
                            {puedeModificar
                                ? "Consulta, modifica o elimina facturas registradas y revisa el detalle de ítems"
                                : "Consulta de facturas registradas y detalle de ítems vendidos"}
                        </p>
                    </div>
                    <div
                        style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "10px",
                            flexWrap: "wrap",
                        }}
                    >
                        <button
                            type="button"
                            className="btn-secondary"
                            onClick={manejarClickNuevaVenta}
                        >
                            ⚡ Nueva Venta
                        </button>
                        <span
                            style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "6px",
                                padding: "8px 14px",
                                borderRadius: "8px",
                                backgroundColor: "#ffffff",
                                border: "1px solid #e2e8f0",
                                fontWeight: 600,
                                color: "#334155",
                            }}
                        >
                            Total:{" "}
                            <strong style={{ color: "#2563eb" }}>
                                {facturasFiltradas.length}
                            </strong>
                        </span>
                        <button
                            type="button"
                            className="btn-secondary"
                            onClick={cargarHistorial}
                            disabled={cargando}
                        >
                            🔄 Actualizar
                        </button>
                    </div>
                </div>

                {mensaje && (
                    <div className={`feedback-banner ${esError ? "error" : "exito"}`}>
                        {mensaje}
                    </div>
                )}

                <section className="card">
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", marginBottom: "16px", flexWrap: "wrap" }}>
                        <h2 className="card-title" style={{ margin: 0 }}>📄 Facturas Registradas</h2>
                        <input
                            type="text"
                            placeholder="Buscar por número, pago o estado..."
                            value={busqueda}
                            onChange={(e) => setBusqueda(e.target.value)}
                            style={{ minWidth: "260px", padding: "8px 12px", borderRadius: "6px", border: "1px solid #cbd5e1" }}
                        />
                    </div>

                    <div className="table-responsive">
                        <table className="cart-table">
                            <thead>
                            <tr>
                                <th>N° Factura</th>
                                <th>Forma de Pago</th>
                                <th>Estado</th>
                                <th>Total</th>
                                <th>Acciones</th>
                            </tr>
                            </thead>
                            <tbody>
                            {cargando ? (
                                <tr>
                                    <td colSpan="5" style={{ textAlign: "center", color: "#64748b", padding: "20px" }}>
                                        Cargando facturas...
                                    </td>
                                </tr>
                            ) : facturasFiltradas.length === 0 ? (
                                <tr>
                                    <td colSpan="5" style={{ textAlign: "center", color: "#94a3b8", padding: "20px" }}>
                                        No hay facturas que coincidan con la búsqueda.
                                    </td>
                                </tr>
                            ) : (
                                facturasFiltradas.map((fac, idx) => {
                                    const idFac = obtenerIdFactura(fac);
                                    const claveFila = idFac ?? obtenerNumeroFactura(fac) ?? idx;
                                    const estaEliminando = idFac !== null && eliminandoId === idFac;

                                    return (
                                        <tr key={claveFila}>
                                            <td><strong>{obtenerNumeroFactura(fac)}</strong></td>
                                            <td>{obtenerFormaPago(fac)}</td>
                                            <td>{obtenerEstadoFactura(fac)}</td>
                                            <td><strong>{formatearMoneda(fac.total)}</strong></td>
                                            <td>
                                                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                                                    <button
                                                        type="button"
                                                        className="btn-secondary"
                                                        onClick={() => void abrirDetalleFactura(fac)}
                                                    >
                                                        Ver detalle
                                                    </button>

                                                    {puedeModificar && (
                                                        <>
                                                            <button
                                                                type="button"
                                                                className="btn-secondary"
                                                                onClick={() => abrirModalEditarFactura(fac)}
                                                            >
                                                                ✏️ Editar
                                                            </button>
                                                            <button
                                                                type="button"
                                                                className="btn-delete"
                                                                onClick={() => void eliminarFactura(fac)}
                                                                disabled={estaEliminando}
                                                            >
                                                                {estaEliminando ? "Eliminando..." : "🗑️ Eliminar"}
                                                            </button>
                                                        </>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                            </tbody>
                        </table>
                    </div>

                    {facturaConsultada && (
                        <div style={{ marginTop: "24px", paddingTop: "18px", borderTop: "1px solid #e2e8f0" }}>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
                                <h3>Detalle de Factura: {obtenerNumeroFactura(facturaConsultada)}</h3>
                                <button
                                    type="button"
                                    className="btn-secondary"
                                    onClick={() => {
                                        setFacturaConsultada(null);
                                        setDetallesDirectosFactura([]);
                                    }}
                                >
                                    Cerrar detalle
                                </button>
                            </div>

                            <p style={{ fontSize: "14px", marginBottom: "14px" }}>
                                <strong>Subtotal:</strong> {formatearMoneda(facturaConsultada.subtotal)} |{" "}
                                <strong>IVA:</strong> {formatearMoneda(facturaConsultada.iva)} |{" "}
                                <strong>Total:</strong> {formatearMoneda(facturaConsultada.total)}
                            </p>

                            <div className="table-responsive">
                                <table className="cart-table">
                                    <thead>
                                    <tr>
                                        <th>Producto</th>
                                        <th>Cantidad</th>
                                        <th>Precio Unitario</th>
                                        <th>Subtotal Línea</th>
                                    </tr>
                                    </thead>
                                    <tbody>
                                    {cargandoDetalle ? (
                                        <tr>
                                            <td colSpan="4" style={{ textAlign: "center", color: "#64748b", padding: "14px" }}>
                                                Cargando ítems de la factura...
                                            </td>
                                        </tr>
                                    ) : detallesFacturaConsultada.length === 0 ? (
                                        <tr>
                                            <td colSpan="4" style={{ textAlign: "center", color: "#94a3b8", padding: "14px" }}>
                                                No se encontraron ítems asociados a esta factura.
                                            </td>
                                        </tr>
                                    ) : (
                                        detallesFacturaConsultada.map((det, idx) => {
                                            const cantidad = Number(det?.cantidad ?? 1) || 1;
                                            const precio = Number(det?.precio ?? det?.precio_unitario ?? 0) || 0;
                                            const subtotalLinea =
                                                det?.subtotal_lineal ?? det?.subtotalLineal ?? cantidad * precio;
                                            return (
                                                <tr key={det?.id_detalle_factura ?? det?.idDetalleFactura ?? det?.id ?? idx}>
                                                    <td>{obtenerNombreProductoDetalle(det)}</td>
                                                    <td>{cantidad}</td>
                                                    <td>{formatearMoneda(precio)}</td>
                                                    <td><strong>{formatearMoneda(subtotalLinea)}</strong></td>
                                                </tr>
                                            );
                                        })
                                    )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}
                </section>
            </main>

            {puedeModificar && facturaEditando && (
                <div
                    className="modal-overlay"
                    onClick={cerrarModalEditarFactura}
                    style={{
                        position: "fixed",
                        inset: 0,
                        backgroundColor: "rgba(15, 23, 42, 0.55)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        zIndex: 1000,
                        padding: "16px",
                    }}
                >
                    <div
                        className="modal-card"
                        onClick={(e) => e.stopPropagation()}
                        style={{
                            background: "#ffffff",
                            borderRadius: "10px",
                            padding: "24px",
                            width: "100%",
                            maxWidth: "460px",
                            boxShadow: "0 20px 25px -5px rgba(0,0,0,0.2)",
                        }}
                    >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
                            <h2 style={{ margin: 0, fontSize: "1.15rem" }}>
                                Modificar Factura {obtenerNumeroFactura(facturaEditando) || `#${obtenerIdFactura(facturaEditando)}`}
                            </h2>
                            <button
                                type="button"
                                className="btn-secondary"
                                onClick={cerrarModalEditarFactura}
                                disabled={guardandoEdicion}
                            >
                                ×
                            </button>
                        </div>

                        <form onSubmit={(e) => void guardarCambiosFactura(e)}>
                            <div style={{ marginBottom: "12px" }}>
                                <label htmlFor="forma_pago" style={{ display: "block", marginBottom: "4px", fontWeight: 600 }}>
                                    Forma de Pago
                                </label>
                                <select
                                    id="forma_pago"
                                    name="forma_pago"
                                    value={formEdicion.forma_pago}
                                    onChange={manejarCambioEdicion}
                                    style={{ width: "100%", padding: "8px 10px", borderRadius: "6px", border: "1px solid #cbd5e1" }}
                                >
                                    <option value="Efectivo">Efectivo</option>
                                    <option value="Tarjeta">Tarjeta</option>
                                    <option value="Transferencia">Transferencia</option>
                                    <option value="Nequi">Nequi</option>
                                    <option value="Daviplata">Daviplata</option>
                                </select>
                            </div>

                            <div style={{ marginBottom: "12px" }}>
                                <label htmlFor="estado_factura" style={{ display: "block", marginBottom: "4px", fontWeight: 600 }}>
                                    Estado de Factura
                                </label>
                                <select
                                    id="estado_factura"
                                    name="estado_factura"
                                    value={formEdicion.estado_factura}
                                    onChange={manejarCambioEdicion}
                                    style={{ width: "100%", padding: "8px 10px", borderRadius: "6px", border: "1px solid #cbd5e1" }}
                                >
                                    <option value="Completada">Completada</option>
                                    <option value="Pendiente">Pendiente</option>
                                    <option value="Anulada">Anulada</option>
                                </select>
                            </div>

                            <div style={{ marginBottom: "12px" }}>
                                <label htmlFor="subtotal" style={{ display: "block", marginBottom: "4px", fontWeight: 600 }}>
                                    Subtotal ($ COP)
                                </label>
                                <input
                                    id="subtotal"
                                    name="subtotal"
                                    type="number"
                                    min="0"
                                    step="1"
                                    value={formEdicion.subtotal}
                                    onChange={manejarCambioEdicion}
                                    style={{ width: "100%", padding: "8px 10px", borderRadius: "6px", border: "1px solid #cbd5e1" }}
                                    required
                                />
                            </div>

                            <div style={{ marginBottom: "12px" }}>
                                <label htmlFor="iva" style={{ display: "block", marginBottom: "4px", fontWeight: 600 }}>
                                    IVA ($ COP)
                                </label>
                                <input
                                    id="iva"
                                    name="iva"
                                    type="number"
                                    min="0"
                                    step="1"
                                    value={formEdicion.iva}
                                    onChange={manejarCambioEdicion}
                                    style={{ width: "100%", padding: "8px 10px", borderRadius: "6px", border: "1px solid #cbd5e1" }}
                                    required
                                />
                            </div>

                            <div style={{ marginBottom: "18px" }}>
                                <label htmlFor="total" style={{ display: "block", marginBottom: "4px", fontWeight: 600 }}>
                                    Total ($ COP)
                                </label>
                                <input
                                    id="total"
                                    name="total"
                                    type="number"
                                    min="0"
                                    step="1"
                                    value={formEdicion.total}
                                    onChange={manejarCambioEdicion}
                                    style={{ width: "100%", padding: "8px 10px", borderRadius: "6px", border: "1px solid #cbd5e1" }}
                                    required
                                />
                            </div>

                            <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
                                <button
                                    type="button"
                                    className="btn-secondary"
                                    onClick={cerrarModalEditarFactura}
                                    disabled={guardandoEdicion}
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    className="btn-primary"
                                    disabled={guardandoEdicion}
                                >
                                    {guardandoEdicion ? "Guardando..." : "Guardar cambios"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}