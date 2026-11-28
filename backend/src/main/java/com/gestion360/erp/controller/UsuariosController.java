package com.gestion360.erp.controller;

import com.gestion360.erp.model.Usuarios;
import com.gestion360.erp.security.AutorizacionHelper;
import com.gestion360.erp.service.IUsuariosService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/usuarios")
public class UsuariosController {
    @Autowired
    private IUsuariosService usuariosService;

    @GetMapping
    public ResponseEntity<?> getAll(HttpServletRequest request) {
        ResponseEntity<?> denegado = AutorizacionHelper.verificarPermiso(request, "GESTIONAR_USUARIOS");
        if (denegado != null) {
            return denegado;
        }
        List<Usuarios> lista = usuariosService.listarTodos();
        return ResponseEntity.ok(lista);
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getById(@PathVariable Long id, HttpServletRequest request) {
        ResponseEntity<?> denegado = AutorizacionHelper.verificarPermiso(request, "GESTIONAR_USUARIOS");
        if (denegado != null) {
            return denegado;
        }
        return usuariosService.buscarPorId(id)
                .map(usuario -> ResponseEntity.ok(usuario))
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<?> create(@RequestBody Usuarios usuarios, HttpServletRequest request) {
        ResponseEntity<?> denegado = AutorizacionHelper.verificarPermiso(request, "GESTIONAR_USUARIOS");
        if (denegado != null) {
            return denegado;
        }
        Usuarios nuevoUsuario = usuariosService.guardar(usuarios);
        return ResponseEntity.status(HttpStatus.CREATED).body(nuevoUsuario);
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> update(@PathVariable Long id, @RequestBody Usuarios usuario, HttpServletRequest request) {
        ResponseEntity<?> denegado = AutorizacionHelper.verificarPermiso(request, "GESTIONAR_USUARIOS");
        if (denegado != null) {
            return denegado;
        }
        return usuariosService.buscarPorId(id)
                .map(usuarioExistente -> {
                    usuario.setId_usuario(id);
                    if (usuario.getPassword_hash() == null || usuario.getPassword_hash().isBlank()) {
                        usuario.setPassword_hash(usuarioExistente.getPassword_hash());
                    }
                    Usuarios actualizado = usuariosService.guardar(usuario);
                    return ResponseEntity.ok(actualizado);
                })
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(@PathVariable Long id, HttpServletRequest request) {
        ResponseEntity<?> denegado = AutorizacionHelper.verificarPermiso(request, "GESTIONAR_USUARIOS");
        if (denegado != null) {
            return denegado;
        }
        return usuariosService.buscarPorId(id)
                .map(usuario -> {
                    usuariosService.eliminar(id);
                    return ResponseEntity.noContent().build();
                })
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

}