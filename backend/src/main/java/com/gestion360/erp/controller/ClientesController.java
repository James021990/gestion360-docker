package com.gestion360.erp.controller;

import com.gestion360.erp.model.Clientes;
import com.gestion360.erp.security.AutorizacionHelper;
import com.gestion360.erp.service.IClientesService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/clientes")
public class ClientesController {

    @Autowired
    private IClientesService clientesService;

    @GetMapping
    public ResponseEntity<?> getAll(HttpServletRequest request){
        ResponseEntity<?> denegado = AutorizacionHelper.verificarPermiso(request, "VER_CLIENTES");
        if (denegado != null) {
            return denegado;
        }
        List<Clientes> lista = clientesService.listarTodos();
        return ResponseEntity.ok(lista);
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getById(@PathVariable Long id, HttpServletRequest request){
        ResponseEntity<?> denegado = AutorizacionHelper.verificarPermiso(request, "VER_CLIENTES");
        if (denegado != null) {
            return denegado;
        }
        return clientesService.buscarPorId(id)
                .map(cliente -> ResponseEntity.ok(cliente))
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<?> create(@RequestBody Clientes clientes, HttpServletRequest request){
        ResponseEntity<?> denegado = AutorizacionHelper.verificarPermiso(request, "GESTIONAR_CLIENTES");
        if (denegado != null) {
            return denegado;
        }
        Clientes nuevoCliente = clientesService.guardar(clientes);
        return ResponseEntity.status(HttpStatus.CREATED).body(nuevoCliente);
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> update(@PathVariable Long id, @RequestBody Clientes cliente, HttpServletRequest request){
        ResponseEntity<?> denegado = AutorizacionHelper.verificarPermiso(request, "GESTIONAR_CLIENTES");
        if (denegado != null) {
            return denegado;
        }
        return clientesService.buscarPorId(id)
                .map(clienteExistente->{
                    cliente.setId_clientes(id);
                    Clientes actualizado = clientesService.guardar(cliente);
                    return ResponseEntity.ok(actualizado);
                })
                .orElseGet(()-> ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(@PathVariable Long id, HttpServletRequest request){
        ResponseEntity<?> denegado = AutorizacionHelper.verificarPermiso(request, "GESTIONAR_CLIENTES");
        if (denegado != null) {
            return denegado;
        }
        return clientesService.buscarPorId(id)
                .map(cliente ->{
                    clientesService.borrar(id);
                    return ResponseEntity.noContent().build();
                })
                .orElseGet(()-> ResponseEntity.notFound().build());
    }
}