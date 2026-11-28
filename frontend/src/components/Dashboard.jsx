import { useEffect, useMemo, useRef, useState } from "react";
import Chart from "chart.js/auto";
import "../styles/dashboard.css";
import logo from "../assets/logo.png";
import { apiFetch } from "../services/api";
import { puedeVerModulo } from "../utils/permisos.js";

const COLORES_CATEGORIAS = ["#2563eb", "#10b981", "#f59e0b", "#8b5cf6", "#ec4899", "#06b6d4"];
const CANTIDAD_MESES_GRAFICO = 10;

const obtenerFechaRawFactura = (factura) =>
    factura?.fecha_emision ??
    factura?.fechaEmision ??
    factura?.fecha ??
    factura?.created_at ??
    factura?.createdAt ??
    null;

const extraerAnioMesFactura = (factura, anioPorDefecto) => {
    const fechaRaw = obtenerFechaRawFactura(factura);
    if (!fechaRaw) return null;

    if (Array.isArray(fechaRaw) && fechaRaw.length >= 2) {
        const anio = Number(fechaRaw[0]) || anioPorDefecto;
        const mesIdx = Number(fechaRaw[1]) - 1;
        return mesIdx >= 0 && mesIdx < 12 ? { anio, mesIdx } : null;
    }

    const texto = String(fechaRaw).trim();
    const matchIso = texto.match(/^(\d{4})[-/](\d{2})/);
    if (matchIso) {
        const anio = Number(matchIso[1]);
        const mesIdx = Number(matchIso[2]) - 1;
        return mesIdx >= 0 && mesIdx < 12 ? { anio, mesIdx } : null;
    }

    const fechaObj = new Date(texto);
    if (!Number.isNaN(fechaObj.getTime())) {
        return { anio: fechaObj.getFullYear(), mesIdx: fechaObj.getMonth() };
    }

    return null;
};

const construirVentanaMesesActual = (cantidad = CANTIDAD_MESES_GRAFICO) => {
    const hoy = new Date();
    const meses = [];

    for (let i = cantidad - 1; i >= 0; i--) {
        const fecha = new Date(hoy.getFullYear(), hoy.getMonth() - i, 1);
        const anio = fecha.getFullYear();
        const mesIdx = fecha.getMonth();
        const etiquetaBase = fecha
            .toLocaleDateString("es-CO", { month: "short" })
            .replace(".", "");
        const etiquetaCapitalizada =
            etiquetaBase.charAt(0).toUpperCase() + etiquetaBase.slice(1);

        meses.push({
            anio,
            mesIdx,
            etiqueta:
                anio !== hoy.getFullYear()
                    ? `${etiquetaCapitalizada} ${String(anio).slice(-2)}`
                    : etiquetaCapitalizada,
            total: 0,
        });
    }

    return meses;
};

const extraerStock = (prod) => {
    const num = Number(prod?.stock ?? prod?.cantidad ?? prod?.existencias ?? 0);
    return Number.isFinite(num) ? num : 0;
};

const extraerTotalFactura = (factura) => {
    const num = Number(
        factura?.total ??
        factura?.total_a_pagar ??
        factura?.totalAPagar ??
        factura?.subtotal ??
        0
    );
    return Number.isFinite(num) ? num : 0;
};

const formatoMoneda = (valor) =>
    new Intl.NumberFormat("es-CO", {
        style: "currency",
        currency: "COP",
        minimumFractionDigits: 0,
    }).format(Number(valor) || 0);

const formatoNumero = (valor) =>
    new Intl.NumberFormat("es-CO", {
        maximumFractionDigits: 0,
    }).format(Number(valor) || 0);

const MENUS_DESPLEGABLES = [
    {
        id: "usuarios",
        icono: "👥",
        titulo: "Gestión Usuarios",
        enlaces: [
            { texto: "Lista de Usuarios", href: "#usuarios", vista: "usuarios" },
            { texto: "Roles y Permisos", href: "#roles", vista: "roles" },
            { texto: "Auditoría de Sesiones", href: "#auditoria-sesiones", vista: "auditoria-sesiones" },
        ],
    },
    {
        id: "inventario",
        icono: "📦",
        titulo: "Inventario",
        enlaces: [
            { texto: "Catálogo Productos", href: "#catalogo", vista: "inventario" },
            { texto: "Entradas / Salidas", href: "#movimientos", vista: "inventario" },
            { texto: "Alertas de Stock", href: "#alertas", vista: "inventario" },
            { texto: "Categorías", href: "#categorias", vista: "categorias" },
        ],
    },
    {
        id: "ventas",
        icono: "💳",
        titulo: "Ventas",
        enlaces: [
            { texto: "Nueva Venta (POS)", href: "#pos", vista: "ventas" },
            { texto: "Historial Facturas", href: "#facturas", vista: "historial-facturas" },
            { texto: "Clientes", href: "#clientes", vista: "clientes" },
        ],
    },
    {
        id: "reportes",
        icono: "📈",
        titulo: "Reportes",
        enlaces: [
            { texto: "Ventas Mensuales", href: "#ventas-mensuales", vista: "historial-facturas" },
            { texto: "Rotación de Inventario", href: "#rotacion", vista: "inventario" },
            { texto: "Exportar a Excel/PDF", href: "#exportar", vista: "historial-facturas" },
        ],
    },
];

export default function Dashboard({
                                      usuarioActual,
                                      usuarioCorreo,
                                      onIrUsuarios,
                                      onIrRoles,
                                      onIrInventario,
                                      onIrProductos,
                                      onIrCategorias,
                                      onIrVentas,
                                      onIrHistorialFacturas,
                                      onIrClientes,
                                      onIrAuditoriaSesiones,
                                      onCerrarSesion,
                                  }) {
    const [menuAbierto, setMenuAbierto] = useState(null);
    const [busqueda, setBusqueda] = useState("");
    const [facturas, setFacturas] = useState([]);
    const [detalles, setDetalles] = useState([]);
    const [productos, setProductos] = useState([]);
    const [categorias, setCategorias] = useState([]);
    const [clientes, setClientes] = useState([]);

    const salesCanvasRef = useRef(null);
    const categoriesCanvasRef = useRef(null);
    const salesChartInstance = useRef(null);
    const categoriesChartInstance = useRef(null);

    const esObjetoUsuario = typeof usuarioActual === "object" && usuarioActual !== null;

    const idUsuarioReal = esObjetoUsuario
        ? usuarioActual?.id_usuario ?? usuarioActual?.id ?? null
        : null;

    const nombreUsuarioReal =
        typeof usuarioActual === "string"
            ? usuarioActual
            : usuarioActual?.nombre_completo ||
            usuarioActual?.nombre ||
            usuarioActual?.correo ||
            usuarioActual?.email ||
            usuarioCorreo ||
            "Usuario";

    const correoUsuarioReal =
        typeof usuarioActual === "string"
            ? usuarioActual
            : usuarioActual?.correo || usuarioActual?.email || usuarioCorreo || "";

    const rolUsuarioReal = esObjetoUsuario
        ? usuarioActual?.rol?.nombre_rol || usuarioActual?.rol || ""
        : "";

    const menusVisibles = useMemo(() => {
        return MENUS_DESPLEGABLES.map((menu) => ({
            ...menu,
            enlaces: menu.enlaces.filter((enlace) => {
                if (!enlace.vista) return false;
                return puedeVerModulo(usuarioActual, enlace.vista);
            }),
        })).filter((menu) => menu.enlaces.length > 0);
    }, [usuarioActual]);

    const alternarMenu = (nombreMenu) => {
        setMenuAbierto((prev) => (prev === nombreMenu ? null : nombreMenu));
    };

    const manejarCerrarSesion = (e) => {
        e.preventDefault();
        setMenuAbierto(null);
        onCerrarSesion?.();
    };

    const manejarClicEnlace = (e, enlace) => {
        if (!enlace?.vista) return;
        e.preventDefault();
        setMenuAbierto(null);

        const accionesPorVista = {
            usuarios: onIrUsuarios,
            roles: onIrRoles,
            categorias: onIrCategorias,
            ventas: onIrVentas,
            "historial-facturas": onIrHistorialFacturas,
            clientes: onIrClientes,
            "auditoria-sesiones": onIrAuditoriaSesiones,
        };

        if (enlace.vista === "inventario" || enlace.vista === "productos") {
            if (typeof onIrProductos === "function") onIrProductos();
            else onIrInventario?.();
            return;
        }

        accionesPorVista[enlace.vista]?.();
    };

    const manejarVerTodasVentas = (e) => {
        if (typeof onIrHistorialFacturas === "function") {
            e.preventDefault();
            onIrHistorialFacturas();
        } else if (typeof onIrVentas === "function") {
            e.preventDefault();
            onIrVentas();
        }
    };

    useEffect(() => {
        let activo = true;

        const cargarDatosDashboard = async () => {
            try {
                const endpoints = [
                    "/facturas",
                    "/detalle_factura",
                    "/productos",
                    "/categorias",
                    "/clientes",
                ];

                const respuestas = await Promise.all(
                    endpoints.map((endpoint) => apiFetch(endpoint).catch(() => null))
                );

                const datos = await Promise.all(
                    respuestas.map((res) => (res && res.ok ? res.json() : Promise.resolve([])))
                );

                if (!activo) return;

                const [dataFact, dataDet, dataProd, dataCat, dataCli] = datos.map((item) =>
                    Array.isArray(item) ? item : []
                );

                setFacturas(dataFact);
                setDetalles(dataDet);
                setProductos(dataProd);
                setCategorias(dataCat);
                setClientes(dataCli);
            } catch {
                // Mantiene el estado actual si falla la petición
            }
        };

        void cargarDatosDashboard();
        return () => {
            activo = false;
        };
    }, []);

    const productosConStock = useMemo(
        () => productos.filter((p) => extraerStock(p) > 0),
        [productos]
    );

    const kpisReales = useMemo(() => {
        const ahora = new Date();
        const mesActual = ahora.getMonth();
        const anioActual = ahora.getFullYear();
        const mesAnterior = mesActual > 0 ? mesActual - 1 : 11;
        const anioMesAnterior = mesActual > 0 ? anioActual : anioActual - 1;

        let ventasMesActual = 0;
        let ventasMesAnterior = 0;

        facturas.forEach((f) => {
            const totalFac = extraerTotalFactura(f);
            const infoFecha = extraerAnioMesFactura(f, anioActual);
            if (!infoFecha) return;

            if (infoFecha.mesIdx === mesActual && infoFecha.anio === anioActual) {
                ventasMesActual += totalFac;
            } else if (infoFecha.mesIdx === mesAnterior && infoFecha.anio === anioMesAnterior) {
                ventasMesAnterior += totalFac;
            }
        });

        const totalVentasMostradas =
            ventasMesActual > 0
                ? ventasMesActual
                : facturas.reduce((acc, f) => acc + extraerTotalFactura(f), 0);

        const variacionTexto =
            facturas.length === 0
                ? "● Sin facturas en BD"
                : ventasMesAnterior > 0
                    ? `${ventasMesActual >= ventasMesAnterior ? "▲ +" : "▼ "}${Math.round(
                        ((ventasMesActual - ventasMesAnterior) / ventasMesAnterior) * 100
                    )}% vs mes anterior`
                    : `● ${facturas.length} facturas en BD`;

        const totalStockUnidades = productosConStock.reduce(
            (acc, p) => acc + extraerStock(p),
            0
        );

        const totalCategorias =
            categorias.length > 0
                ? categorias.length
                : new Set(
                    productosConStock
                        .map(
                            (p) =>
                                p?.categoria?.nombre_categoria ??
                                p?.categoria?.nombreCategoria ??
                                p?.categoria?.nombre ??
                                ""
                        )
                        .filter(Boolean)
                ).size;

        const alertasStock = productos.filter((p) => {
            const s = extraerStock(p);
            return s > 0 && s <= 10;
        }).length;

        const clientesActivos = clientes.filter((c) => {
            const estado = String(c?.estado ?? "Activo").toLowerCase();
            return estado !== "inactivo" && estado !== "suspendido";
        }).length;

        return {
            ventasMesTexto: formatoMoneda(totalVentasMostradas),
            variacionTexto,
            variacionNegativa:
                facturas.length > 0 && ventasMesAnterior > 0 && ventasMesActual < ventasMesAnterior,
            stockTexto: `${formatoNumero(totalStockUnidades)} items`,
            categoriasTexto: `● ${totalCategorias} categorías`,
            alertasTexto: `${formatoNumero(alertasStock)} productos`,
            clientesTexto: formatoNumero(clientesActivos),
            clientesSubTexto: `● ${clientes.length} registrados en BD`,
        };
    }, [facturas, productos, productosConStock, categorias, clientes]);

    const datosVentasMensuales = useMemo(() => {
        const anioActual = new Date().getFullYear();
        const ventana = construirVentanaMesesActual(CANTIDAD_MESES_GRAFICO);

        facturas.forEach((f) => {
            const infoFecha = extraerAnioMesFactura(f, anioActual);
            if (!infoFecha) return;

            const puntoMes = ventana.find(
                (m) => m.anio === infoFecha.anio && m.mesIdx === infoFecha.mesIdx
            );
            if (puntoMes) {
                puntoMes.total += extraerTotalFactura(f);
            }
        });

        return {
            labels: ventana.map((m) => m.etiqueta),
            data: ventana.map((m) => m.total),
        };
    }, [facturas]);

    const datosCategorias = useMemo(() => {
        const mapaCat = new Map();

        const mapaProd = new Map();
        productos.forEach((p) => {
            const idP = p?.id_productos ?? p?.id_producto ?? p?.idProducto ?? p?.id;
            if (idP !== undefined && idP !== null) {
                mapaProd.set(String(idP), p);
            }
        });

        const mapaNomCat = new Map();
        categorias.forEach((c) => {
            const idC = c?.id_categoria ?? c?.idCategoria ?? c?.id;
            const nomC = c?.nombre_categoria ?? c?.nombreCategoria ?? c?.nombre;
            if (idC !== undefined && idC !== null && nomC) {
                mapaNomCat.set(String(idC), nomC);
            }
        });

        const obtenerNombreCategoriaProd = (prod) => {
            if (!prod) return "Sin categoría";
            const cat = prod?.categoria;
            if (cat) {
                if (typeof cat === "string") return cat;
                const nom = cat?.nombre_categoria ?? cat?.nombreCategoria ?? cat?.nombre;
                if (nom) return nom;
                const idC = cat?.id_categoria ?? cat?.idCategoria ?? cat?.id;
                if (idC !== undefined && idC !== null && mapaNomCat.has(String(idC))) {
                    return mapaNomCat.get(String(idC));
                }
            }
            return prod?.nombre_categoria || prod?.categoria_nombre || "Sin categoría";
        };

        detalles.forEach((det) => {
            const prodDet = det?.producto;
            const idP =
                prodDet?.id_productos ??
                prodDet?.id_producto ??
                prodDet?.idProducto ??
                prodDet?.id ??
                det?.id_productos ??
                det?.id_producto ??
                det?.idProducto;

            const prodFull =
                (idP !== undefined && idP !== null && mapaProd.get(String(idP))) ||
                prodDet ||
                null;
            const catNombre = obtenerNombreCategoriaProd(prodFull);
            const cant = Number(det?.cantidad ?? 1) || 1;
            const monto =
                Number(det?.subtotal_lineal ?? det?.subtotalLineal ?? det?.subtotal ?? 0) ||
                cant * Number(det?.precio ?? det?.precio_unitario ?? prodFull?.precio ?? 0);

            const prev = mapaCat.get(catNombre) || 0;
            mapaCat.set(catNombre, prev + (monto > 0 ? monto : cant));
        });

        if (mapaCat.size === 0) {
            return {
                labels: ["Sin ventas"],
                data: [0],
            };
        }

        const entradas = Array.from(mapaCat.entries()).sort((a, b) => b[1] - a[1]);
        return {
            labels: entradas.map(([nombre]) => nombre),
            data: entradas.map(([, valor]) => valor),
        };
    }, [detalles, productos, categorias]);

    const ultimasVentasReporte = useMemo(() => {
        const q = busqueda.trim().toLowerCase();
        return [...facturas]
            .reverse()
            .filter((f) => {
                if (!q) return true;
                const num = String(
                    f?.numero_factura ?? f?.numeroFactura ?? f?.id_factura ?? ""
                ).toLowerCase();
                const cli = String(
                    f?.cliente?.nombre_o_razon_social ?? f?.cliente?.nombre ?? ""
                ).toLowerCase();
                const est = String(f?.estado_factura ?? f?.estado ?? "").toLowerCase();
                return num.includes(q) || cli.includes(q) || est.includes(q);
            })
            .slice(0, 5)
            .map((f, idx) => {
                const idFac = f?.id_factura ?? f?.idFactura ?? f?.id ?? idx;
                const estado = f?.estado_factura ?? f?.estado ?? "Completada";
                const estadoLower = String(estado).toLowerCase();
                const esPagada =
                    estadoLower.includes("complet") || estadoLower.includes("pagad");
                return {
                    id: f?.numero_factura ?? f?.numeroFactura ?? `#FAC-${idFac}`,
                    cliente: f?.cliente?.nombre_o_razon_social ?? f?.cliente?.nombre ?? "Cliente",
                    fecha: String(obtenerFechaRawFactura(f) ?? "—"),
                    total: formatoMoneda(extraerTotalFactura(f)),
                    estado,
                    esPagada,
                };
            });
    }, [facturas, busqueda]);

    useEffect(() => {
        if (salesCanvasRef.current) {
            salesChartInstance.current?.destroy();
            salesChartInstance.current = new Chart(salesCanvasRef.current.getContext("2d"), {
                type: "line",
                data: {
                    labels: datosVentasMensuales.labels,
                    datasets: [
                        {
                            label: "Ventas ($ COP)",
                            data: datosVentasMensuales.data,
                            borderColor: "#2563eb",
                            backgroundColor: "rgba(37, 99, 235, 0.1)",
                            fill: true,
                            tension: 0.4,
                        },
                    ],
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                },
            });
        }

        if (categoriesCanvasRef.current) {
            categoriesChartInstance.current?.destroy();
            categoriesChartInstance.current = new Chart(
                categoriesCanvasRef.current.getContext("2d"),
                {
                    type: "doughnut",
                    data: {
                        labels: datosCategorias.labels,
                        datasets: [
                            {
                                data: datosCategorias.data,
                                backgroundColor: datosCategorias.labels.map(
                                    (_, idx) => COLORES_CATEGORIAS[idx % COLORES_CATEGORIAS.length]
                                ),
                            },
                        ],
                    },
                    options: {
                        responsive: true,
                        maintainAspectRatio: false,
                    },
                }
            );
        }

        return () => {
            salesChartInstance.current?.destroy();
            categoriesChartInstance.current?.destroy();
        };
    }, [datosVentasMensuales, datosCategorias]);

    const tituloGraficoVentas = `Comportamiento de Ventas (${new Date().getFullYear()})`;
    const detalleUsuario =
        [
            rolUsuarioReal,
            correoUsuarioReal,
            idUsuarioReal ? `ID #${idUsuarioReal}` : null,
        ]
            .filter(Boolean)
            .join(" · ") || "Sesión activa";

    return (
        <div className="dashboard-layout">
            <aside className="sidebar">
                <div className="sidebar-header">
                    <img src={logo} alt="Gestión 360" className="sidebar-logo" />
                </div>

                <nav className="sidebar-nav">
                    <a href="#dashboard" className="nav-item active">
                        <span className="icon">📊</span>
                        <span className="text">Dashboard</span>
                    </a>

                    {menusVisibles.map((menu) => {
                        const estaAbierto = menuAbierto === menu.id;
                        return (
                            <div className="nav-dropdown" key={menu.id}>
                                <button
                                    type="button"
                                    className="dropdown-btn"
                                    onClick={() => alternarMenu(menu.id)}
                                    aria-expanded={estaAbierto}
                                >
                                    <span className="icon">{menu.icono}</span>
                                    <span className="text">{menu.titulo}</span>
                                    <span
                                        className="arrow"
                                        style={{
                                            transform: estaAbierto ? "rotate(90deg)" : "rotate(0deg)",
                                        }}
                                    >
                                        ▸
                                    </span>
                                </button>

                                {estaAbierto && (
                                    <div className="dropdown-container open">
                                        {menu.enlaces.map((enlace) => (
                                            <a
                                                key={enlace.texto}
                                                href={enlace.href}
                                                onClick={(e) => manejarClicEnlace(e, enlace)}
                                            >
                                                {enlace.texto}
                                            </a>
                                        ))}
                                    </div>
                                )}
                            </div>
                        );
                    })}

                    {puedeVerModulo(usuarioActual, "configuracion") && (
                        <a href="#configuracion" className="nav-item">
                            <span className="icon">⚙️</span>
                            <span className="text">Configuración</span>
                        </a>
                    )}
                </nav>

                <div className="sidebar-footer">
                    <a href="#logout" className="logout-btn" onClick={manejarCerrarSesion}>
                        <span className="icon">🚪</span>
                        <span className="text">Cerrar Sesión</span>
                    </a>
                </div>
            </aside>

            <div className="main-content">
                <header className="top-header">
                    <div className="search-bar">
                        <input
                            type="text"
                            placeholder="🔍 Buscar facturas, productos, usuarios..."
                            value={busqueda}
                            onChange={(e) => setBusqueda(e.target.value)}
                        />
                    </div>

                    <div className="user-menu">
                        <button type="button" className="icon-btn" title="Notificaciones">
                            🔔<span className="notification-badge">3</span>
                        </button>
                        <div className="user-profile">
                            <span className="avatar">👤</span>
                            <div className="user-info">
                                <span className="user-name">{nombreUsuarioReal}</span>
                                <span className="user-role">{detalleUsuario}</span>
                            </div>
                        </div>
                    </div>
                </header>

                <main className="content-body">
                    <div className="page-title">
                        <h1>Panel de Control Principal</h1>
                        <p>Resumen general del estado del sistema e indicadores clave</p>
                    </div>

                    <section className="kpi-grid">
                        <div className="kpi-card">
                            <div className="kpi-icon blue">💰</div>
                            <div className="kpi-details">
                                <h3>Ventas del Mes</h3>
                                <p className="value">{kpisReales.ventasMesTexto}</p>
                                <span
                                    className={`trend ${
                                        kpisReales.variacionNegativa ? "negative" : "positive"
                                    }`}
                                >
                                    {kpisReales.variacionTexto}
                                </span>
                            </div>
                        </div>

                        <div className="kpi-card">
                            <div className="kpi-icon green">📦</div>
                            <div className="kpi-details">
                                <h3>Productos en Stock</h3>
                                <p className="value">{kpisReales.stockTexto}</p>
                                <span className="trend neutral">{kpisReales.categoriasTexto}</span>
                            </div>
                        </div>

                        <div className="kpi-card">
                            <div className="kpi-icon orange">⚠️</div>
                            <div className="kpi-details">
                                <h3>Alertas de Stock</h3>
                                <p className="value">{kpisReales.alertasTexto}</p>
                                <span className="trend negative">▼ Requiere reabastecimiento</span>
                            </div>
                        </div>

                        <div className="kpi-card">
                            <div className="kpi-icon purple">👥</div>
                            <div className="kpi-details">
                                <h3>Clientes Activos</h3>
                                <p className="value">{kpisReales.clientesTexto}</p>
                                <span className="trend positive">{kpisReales.clientesSubTexto}</span>
                            </div>
                        </div>
                    </section>

                    <section className="charts-grid">
                        <div className="chart-card">
                            <div className="card-header">
                                <h2>{tituloGraficoVentas}</h2>
                            </div>
                            <div className="chart-container">
                                <canvas ref={salesCanvasRef} id="salesChart"></canvas>
                            </div>
                        </div>

                        <div className="chart-card">
                            <div className="card-header">
                                <h2>Top Categorías Más Vendidas</h2>
                            </div>
                            <div className="chart-container">
                                <canvas ref={categoriesCanvasRef} id="categoriesChart"></canvas>
                            </div>
                        </div>
                    </section>

                    <section className="table-card">
                        <div className="card-header">
                            <h2>Últimas Ventas Registradas</h2>
                            <a href="#ventas" className="view-all" onClick={manejarVerTodasVentas}>
                                Ver todas →
                            </a>
                        </div>
                        <table className="data-table">
                            <thead>
                            <tr>
                                <th># Factura</th>
                                <th>Cliente</th>
                                <th>Fecha y Hora</th>
                                <th>Total</th>
                                <th>Estado</th>
                            </tr>
                            </thead>
                            <tbody>
                            {ultimasVentasReporte.length === 0 ? (
                                <tr>
                                    <td colSpan={5}>
                                        No hay facturas registradas en la base de datos.
                                    </td>
                                </tr>
                            ) : (
                                ultimasVentasReporte.map((fila, idx) => (
                                    <tr key={`${fila.id}-${idx}`}>
                                        <td>
                                            <strong>{fila.id}</strong>
                                        </td>
                                        <td>{fila.cliente}</td>
                                        <td>{fila.fecha}</td>
                                        <td>{fila.total}</td>
                                        <td>
                                            <span
                                                className={`status ${
                                                    fila.esPagada ? "paid" : "pending"
                                                }`}
                                            >
                                                {fila.estado}
                                            </span>
                                        </td>
                                    </tr>
                                ))
                            )}
                            </tbody>
                        </table>
                    </section>
                </main>
            </div>
        </div>
    );
}