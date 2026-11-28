package com.gestion360.erp.controller;

import com.gestion360.erp.model.DetalleFactura;
import com.gestion360.erp.security.AutorizacionHelper;
import com.gestion360.erp.service.IDetalleFacturaService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/detalle_factura")
public class DetalleFacturaController {

    @Autowired
    private IDetalleFacturaService detalleFacturaService;

    @GetMapping
    public ResponseEntity<?> getAll(HttpServletRequest request) {
        ResponseEntity<?> denegado = AutorizacionHelper.verificarPermiso(request, "VER_VENTAS");
        if (denegado != null) {
            return denegado;
        }
        List<DetalleFactura> lista = detalleFacturaService.listarTodas();
        return ResponseEntity.ok().body(lista);
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getById(@PathVariable Long id, HttpServletRequest request) {
        ResponseEntity<?> denegado = AutorizacionHelper.verificarPermiso(request, "VER_VENTAS");
        if (denegado != null) {
            return denegado;
        }
        return detalleFacturaService.buscarPorId(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<?> create(@RequestBody DetalleFactura detalleFactura, HttpServletRequest request) {
        ResponseEntity<?> denegado = AutorizacionHelper.verificarPermiso(request, "CREAR_VENTA");
        if (denegado != null) {
            return denegado;
        }
        DetalleFactura nuevaDetalleFactura = detalleFacturaService.guardar(detalleFactura);
        return ResponseEntity.status(HttpStatus.CREATED).body(nuevaDetalleFactura);
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> update(
            @PathVariable Long id,
            @RequestBody DetalleFactura datosActualizados,
            HttpServletRequest request
    ) {
        ResponseEntity<?> denegado = AutorizacionHelper.verificarPermiso(request, "CREAR_VENTA");
        if (denegado != null) {
            return denegado;
        }
        return detalleFacturaService.buscarPorId(id)
                .map(detalleFacturaExistente -> {
                    if (datosActualizados.getCantidad() != null) {
                        detalleFacturaExistente.setCantidad(datosActualizados.getCantidad());
                    }
                    if (datosActualizados.getPrecio() != null) {
                        detalleFacturaExistente.setPrecio(datosActualizados.getPrecio());
                    }
                    if (datosActualizados.getSubtotal_lineal() != null) {
                        detalleFacturaExistente.setSubtotal_lineal(datosActualizados.getSubtotal_lineal());
                    }
                    if (datosActualizados.getFactura() != null) {
                        detalleFacturaExistente.setFactura(datosActualizados.getFactura());
                    }
                    if (datosActualizados.getProducto() != null) {
                        detalleFacturaExistente.setProducto(datosActualizados.getProducto());
                    }

                    detalleFacturaExistente.setId_detalle_factura(id);
                    DetalleFactura actualizada = detalleFacturaService.guardar(detalleFacturaExistente);
                    return ResponseEntity.ok(actualizada);
                })
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(@PathVariable Long id, HttpServletRequest request) {
        ResponseEntity<?> denegado = AutorizacionHelper.verificarPermiso(request, "CREAR_VENTA");
        if (denegado != null) {
            return denegado;
        }
        return detalleFacturaService.buscarPorId(id)
                .map(detalleFactura -> {
                    detalleFacturaService.borrar(id);
                    return ResponseEntity.noContent().build();
                })
                .orElseGet(() -> ResponseEntity.notFound().build());
    }
}