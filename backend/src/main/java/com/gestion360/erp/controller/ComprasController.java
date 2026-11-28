package com.gestion360.erp.controller;

import com.gestion360.erp.model.Compras;
import com.gestion360.erp.security.AutorizacionHelper;
import com.gestion360.erp.service.IComprasService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/compras")
public class ComprasController {

    @Autowired
    private IComprasService comprasService;

    @GetMapping
    public ResponseEntity<?> getAll(HttpServletRequest request) {
        ResponseEntity<?> denegado = AutorizacionHelper.verificarPermiso(request, "GESTIONAR_COMPRAS");
        if (denegado != null) {
            return denegado;
        }
        List<Compras> lista = comprasService.listarTodas();
        return ResponseEntity.ok(lista);
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getById(@PathVariable Long id, HttpServletRequest request) {
        ResponseEntity<?> denegado = AutorizacionHelper.verificarPermiso(request, "GESTIONAR_COMPRAS");
        if (denegado != null) {
            return denegado;
        }
        return comprasService.buscarPorId(id)
                .map(compra -> ResponseEntity.ok(compra))
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<?> create(@RequestBody Compras compras, HttpServletRequest request) {
        ResponseEntity<?> denegado = AutorizacionHelper.verificarPermiso(request, "GESTIONAR_COMPRAS");
        if (denegado != null) {
            return denegado;
        }
        Compras nuevaCompra = comprasService.guardar(compras);
        return ResponseEntity.status(HttpStatus.CREATED).body(nuevaCompra);
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> update(@PathVariable Long id, @RequestBody Compras compra, HttpServletRequest request) {
        ResponseEntity<?> denegado = AutorizacionHelper.verificarPermiso(request, "GESTIONAR_COMPRAS");
        if (denegado != null) {
            return denegado;
        }
        return comprasService.buscarPorId(id)
                .map(compraExistente ->{
                    compra.setId_compra(id);
                    Compras actualizada = comprasService.guardar(compra);
                    return ResponseEntity.ok(actualizada);
                })
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(@PathVariable Long id, HttpServletRequest request) {
        ResponseEntity<?> denegado = AutorizacionHelper.verificarPermiso(request, "GESTIONAR_COMPRAS");
        if (denegado != null) {
            return denegado;
        }
        return comprasService.buscarPorId(id)
                .map(compra ->{
                    comprasService.borrar(id);
                    return ResponseEntity.noContent().build();
                })
                .orElseGet(() -> ResponseEntity.notFound().build());
    }
}