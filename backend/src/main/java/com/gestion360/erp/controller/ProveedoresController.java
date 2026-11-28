package com.gestion360.erp.controller;

import com.gestion360.erp.model.Proveedores;
import com.gestion360.erp.security.AutorizacionHelper;
import com.gestion360.erp.service.IProveedoresService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/proveedores")
public class ProveedoresController {
    @Autowired
    private IProveedoresService proveedoresService;

    @GetMapping
    public ResponseEntity<?> getAll(HttpServletRequest request) {
        ResponseEntity<?> denegado = AutorizacionHelper.verificarPermiso(request, "GESTIONAR_COMPRAS");
        if (denegado != null) {
            return denegado;
        }
        List<Proveedores> lista = proveedoresService.listarTodos();
        return ResponseEntity.ok(lista);
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getById(@PathVariable Long id, HttpServletRequest request) {
        ResponseEntity<?> denegado = AutorizacionHelper.verificarPermiso(request, "GESTIONAR_COMPRAS");
        if (denegado != null) {
            return denegado;
        }
        return proveedoresService.buscarPorId(id)
                .map(proveedor -> ResponseEntity.ok(proveedor))
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<?> create(@RequestBody Proveedores proveedores, HttpServletRequest request) {
        ResponseEntity<?> denegado = AutorizacionHelper.verificarPermiso(request, "GESTIONAR_COMPRAS");
        if (denegado != null) {
            return denegado;
        }
        Proveedores nuevoProveedor = proveedoresService.guardar(proveedores);
        return ResponseEntity.status(HttpStatus.CREATED).body(nuevoProveedor);
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> update(@PathVariable Long id, @RequestBody Proveedores proveedor, HttpServletRequest request) {
        ResponseEntity<?> denegado = AutorizacionHelper.verificarPermiso(request, "GESTIONAR_COMPRAS");
        if (denegado != null) {
            return denegado;
        }
        return proveedoresService.buscarPorId(id)
                .map(proveedorExistente -> {
                    proveedor.setId_proveedores(id);
                    Proveedores actualizado = proveedoresService.guardar(proveedor);
                    return ResponseEntity.ok(actualizado);
                })
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(@PathVariable Long id, HttpServletRequest request) {
        ResponseEntity<?> denegado = AutorizacionHelper.verificarPermiso(request, "GESTIONAR_COMPRAS");
        if (denegado != null) {
            return denegado;
        }
        return proveedoresService.buscarPorId(id)
                .map(proveedor -> {
                    proveedoresService.eliminar(id);
                    return ResponseEntity.noContent().build();
                })
                .orElseGet(() -> ResponseEntity.notFound().build());
    }
}