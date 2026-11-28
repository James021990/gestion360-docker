package com.gestion360.erp.controller;

import com.gestion360.erp.model.Facturas;
import com.gestion360.erp.security.AutorizacionHelper;
import com.gestion360.erp.service.IFacturasService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/facturas")
public class FacturasController {

    @Autowired
    private IFacturasService facturasService;

    @GetMapping
    public ResponseEntity<?> getAll(HttpServletRequest request){
        ResponseEntity<?> denegado = AutorizacionHelper.verificarPermiso(request, "VER_VENTAS");
        if (denegado != null) {
            return denegado;
        }
        List<Facturas> lista = facturasService.listarTodas();
        return ResponseEntity.ok(lista);
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getById(@PathVariable Long id, HttpServletRequest request){
        ResponseEntity<?> denegado = AutorizacionHelper.verificarPermiso(request, "VER_VENTAS");
        if (denegado != null) {
            return denegado;
        }
        return facturasService.buscarPorId(id)
                .map(factura -> ResponseEntity.ok(factura))
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<?> create(@RequestBody Facturas factura, HttpServletRequest request){
        ResponseEntity<?> denegado = AutorizacionHelper.verificarPermiso(request, "CREAR_VENTA");
        if (denegado != null) {
            return denegado;
        }
        Facturas NuevaFactura = facturasService.guardar(factura);
        return ResponseEntity.status(HttpStatus.CREATED).body(NuevaFactura);
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> update(@PathVariable Long id, @RequestBody Facturas factura, HttpServletRequest request){
        ResponseEntity<?> denegado = AutorizacionHelper.verificarPermiso(request, "CREAR_VENTA");
        if (denegado != null) {
            return denegado;
        }
        return facturasService.buscarPorId(id)
                .map(facturaExistente ->{
                    factura.setId_factura(id);
                    Facturas actualizada = facturasService.guardar(factura);
                    return ResponseEntity.ok(actualizada);
                })
                .orElseGet(()->ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(@PathVariable Long id, HttpServletRequest request){
        ResponseEntity<?> denegado = AutorizacionHelper.verificarPermiso(request, "CREAR_VENTA");
        if (denegado != null) {
            return denegado;
        }
        return facturasService.buscarPorId(id)
                .map(factura ->{
                    facturasService.borrar(id);
                    return ResponseEntity.noContent().build();
                })
                .orElseGet(() -> ResponseEntity.notFound().build());
    }
}