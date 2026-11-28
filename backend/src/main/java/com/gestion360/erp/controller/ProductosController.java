package com.gestion360.erp.controller;

import com.gestion360.erp.model.Productos;
import com.gestion360.erp.security.AutorizacionHelper;
import com.gestion360.erp.service.IProductosService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/productos")
public class ProductosController {
    @Autowired
    private IProductosService productosService;

    @GetMapping
    public ResponseEntity<?> getAll(HttpServletRequest request){
        ResponseEntity<?> denegado = AutorizacionHelper.verificarPermiso(request, "VER_INVENTARIO");
        if (denegado != null) {
            return denegado;
        }
        List<Productos> lista = productosService.listarTodos();
        return ResponseEntity.ok(lista);
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getById(@PathVariable Long id, HttpServletRequest request){
        ResponseEntity<?> denegado = AutorizacionHelper.verificarPermiso(request, "VER_INVENTARIO");
        if (denegado != null) {
            return denegado;
        }
        return productosService.buscarPorId(id)
                .map(producto -> ResponseEntity.ok(producto))
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<?> create(@RequestBody Productos productos, HttpServletRequest request){
        ResponseEntity<?> denegado = AutorizacionHelper.verificarPermiso(request, "GESTIONAR_INVENTARIO");
        if (denegado != null) {
            return denegado;
        }
        Productos nuevoProducto = productosService.guardar(productos);
        return ResponseEntity.status(HttpStatus.CREATED).body(nuevoProducto);
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> update(@PathVariable Long id, @RequestBody Productos producto, HttpServletRequest request){
        ResponseEntity<?> denegado = AutorizacionHelper.verificarPermiso(request, "GESTIONAR_INVENTARIO");
        if (denegado != null) {
            return denegado;
        }
        return productosService.buscarPorId(id)
                .map(productoExistente ->{
                    producto.setId_productos(id);
                    Productos actualizado = productosService.guardar(producto);
                    return ResponseEntity.ok(actualizado);
                })
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(@PathVariable Long id, HttpServletRequest request){
        ResponseEntity<?> denegado = AutorizacionHelper.verificarPermiso(request, "GESTIONAR_INVENTARIO");
        if (denegado != null) {
            return denegado;
        }
        return productosService.buscarPorId(id)
                .map(producto ->{
                    productosService.eliminar(id);
                    return ResponseEntity.noContent().build();
                })
                .orElseGet(() -> ResponseEntity.notFound().build());
    }
}