package com.gestion360.erp.controller;

import com.gestion360.erp.model.Categorias;
import com.gestion360.erp.security.AutorizacionHelper;
import com.gestion360.erp.service.ICategoriasService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/categorias")
public class CategoriasController {

    @Autowired
    private ICategoriasService categoriasService;

    @GetMapping
    public ResponseEntity<?> getAll(HttpServletRequest request) {
        ResponseEntity<?> denegado = AutorizacionHelper.verificarPermiso(request, "VER_INVENTARIO");
        if (denegado != null) {
            return denegado;
        }
        List<Categorias> lista = categoriasService.listarTodas();
        return ResponseEntity.ok(lista);
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getById(@PathVariable Long id, HttpServletRequest request) {
        ResponseEntity<?> denegado = AutorizacionHelper.verificarPermiso(request, "VER_INVENTARIO");
        if (denegado != null) {
            return denegado;
        }
        return categoriasService.buscarPorId(id)
                .map(categoria -> ResponseEntity.ok(categoria))
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<?> create(@RequestBody Categorias categoria, HttpServletRequest request) {
        ResponseEntity<?> denegado = AutorizacionHelper.verificarPermiso(request, "GESTIONAR_INVENTARIO");
        if (denegado != null) {
            return denegado;
        }
        Categorias nuevaCategoria = categoriasService.guardar(categoria);
        return ResponseEntity.status(HttpStatus.CREATED).body(nuevaCategoria);
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> update(@PathVariable Long id, @RequestBody Categorias categorias, HttpServletRequest request) {
        ResponseEntity<?> denegado = AutorizacionHelper.verificarPermiso(request, "GESTIONAR_INVENTARIO");
        if (denegado != null) {
            return denegado;
        }
        return categoriasService.buscarPorId(id)
                .map(categoriaExistente -> {
                    categorias.setId_categoria(id);
                    Categorias actualizada = categoriasService.guardar(categorias);
                    return ResponseEntity.ok(actualizada);
                })
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(@PathVariable Long id, HttpServletRequest request) {
        ResponseEntity<?> denegado = AutorizacionHelper.verificarPermiso(request, "GESTIONAR_INVENTARIO");
        if (denegado != null) {
            return denegado;
        }
        return categoriasService.buscarPorId(id)
                .map(categorias -> {
                    categoriasService.borrar(id);
                    return ResponseEntity.noContent().build();
                })
                .orElseGet(() -> ResponseEntity.notFound().build());
    }
}