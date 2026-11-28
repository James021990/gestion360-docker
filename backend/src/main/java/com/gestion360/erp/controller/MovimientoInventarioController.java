package com.gestion360.erp.controller;

import com.gestion360.erp.model.MovimientoInventario;
import com.gestion360.erp.security.AutorizacionHelper;
import com.gestion360.erp.service.IMovimientoInventarioService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/movimiento_inventario")
public class MovimientoInventarioController {

    @Autowired
    private IMovimientoInventarioService movimientoInventarioService;

    @GetMapping
    public ResponseEntity<?> getAll(HttpServletRequest request) {
        ResponseEntity<?> denegado = AutorizacionHelper.verificarPermiso(request, "VER_INVENTARIO");
        if (denegado != null) {
            return denegado;
        }
        List<MovimientoInventario> lista = movimientoInventarioService.listarTodos();
        return ResponseEntity.ok().body(lista);
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getById(@PathVariable Long id, HttpServletRequest request) {
        ResponseEntity<?> denegado = AutorizacionHelper.verificarPermiso(request, "VER_INVENTARIO");
        if (denegado != null) {
            return denegado;
        }
        return movimientoInventarioService.buscarPorId(id)
                .map(movimientoIventario -> ResponseEntity.ok(movimientoIventario))
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<?> create(@RequestBody MovimientoInventario movimientoInventario, HttpServletRequest request) {
        ResponseEntity<?> denegado = AutorizacionHelper.verificarPermiso(request, "GESTIONAR_INVENTARIO");
        if (denegado != null) {
            return denegado;
        }
        MovimientoInventario nuevoMovimientoInventario = movimientoInventarioService.guardar(movimientoInventario);
        return ResponseEntity.status(HttpStatus.CREATED).body(nuevoMovimientoInventario);
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> update(@PathVariable Long id, @RequestBody MovimientoInventario movimientoInventario, HttpServletRequest request) {
        ResponseEntity<?> denegado = AutorizacionHelper.verificarPermiso(request, "GESTIONAR_INVENTARIO");
        if (denegado != null) {
            return denegado;
        }
        return movimientoInventarioService.buscarPorId(id)
                .map(movimientoInventarioExistente ->{
                    movimientoInventario.setId_movimiento_inventario(id);
                    MovimientoInventario actualizada = movimientoInventarioService.guardar(movimientoInventario);
                    return ResponseEntity.ok(actualizada);
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(@PathVariable Long id, HttpServletRequest request) {
        ResponseEntity<?> denegado = AutorizacionHelper.verificarPermiso(request, "GESTIONAR_INVENTARIO");
        if (denegado != null) {
            return denegado;
        }
        return movimientoInventarioService.buscarPorId(id)
                .map(movimientoInventario ->{
                    movimientoInventarioService.borrar(id);
                    return ResponseEntity.noContent().build();
                })
                .orElseGet(() -> ResponseEntity.notFound().build());
    }
}