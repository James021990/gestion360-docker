package com.gestion360.erp.controller;

import com.gestion360.erp.model.Roles;
import com.gestion360.erp.security.AutorizacionHelper;
import com.gestion360.erp.service.IRolesService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;


@RestController
@RequestMapping("/api/roles")
public class RolesController {

    @Autowired
    private IRolesService rolesService;

    @GetMapping
    public ResponseEntity<?> getAll(HttpServletRequest request) {
        ResponseEntity<?> denegado = AutorizacionHelper.verificarPermiso(request, "GESTIONAR_ROLES");
        if (denegado != null) {
            return denegado;
        }
        List<Roles> lista = rolesService.listarTodos();
        return ResponseEntity.ok(lista);
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getById(@PathVariable Long id, HttpServletRequest request) {
        ResponseEntity<?> denegado = AutorizacionHelper.verificarPermiso(request, "GESTIONAR_ROLES");
        if (denegado != null) {
            return denegado;
        }
        return rolesService.buscarPorId(id)
                .map(rol -> ResponseEntity.ok(rol))
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<?> create(@RequestBody Roles rol, HttpServletRequest request) {
        ResponseEntity<?> denegado = AutorizacionHelper.verificarPermiso(request, "GESTIONAR_ROLES");
        if (denegado != null) {
            return denegado;
        }
        Roles nuevoRol = rolesService.guardar(rol);
        return ResponseEntity.status(HttpStatus.CREATED).body(nuevoRol);
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> update(@PathVariable Long id, @RequestBody Roles rol, HttpServletRequest request) {
        ResponseEntity<?> denegado = AutorizacionHelper.verificarPermiso(request, "GESTIONAR_ROLES");
        if (denegado != null) {
            return denegado;
        }
        return rolesService.buscarPorId(id)
                .map(rolExistente -> {
                    rol.setId_rol(id);
                    Roles actualizado = rolesService.guardar(rol);
                    return ResponseEntity.ok(actualizado);
                })
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(@PathVariable Long id, HttpServletRequest request) {
        ResponseEntity<?> denegado = AutorizacionHelper.verificarPermiso(request, "GESTIONAR_ROLES");
        if (denegado != null) {
            return denegado;
        }
        return rolesService.buscarPorId(id)
                .map(rol -> {
                    rolesService.eliminar(id);
                    return ResponseEntity.noContent().build();
                })
                .orElseGet(() -> ResponseEntity.notFound().build());
    }
}