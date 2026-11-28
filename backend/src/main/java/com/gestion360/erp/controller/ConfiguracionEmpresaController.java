package com.gestion360.erp.controller;

import com.gestion360.erp.model.ConfiguracionEmpresa;
import com.gestion360.erp.security.AutorizacionHelper;
import com.gestion360.erp.service.IConfiguracionEmpresa;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/configuracion_empresa")
public class ConfiguracionEmpresaController {

    @Autowired
    private IConfiguracionEmpresa configuracionEmpresas;

    @GetMapping
    public ResponseEntity<?> getAll(HttpServletRequest request){
        ResponseEntity<?> denegado = AutorizacionHelper.verificarPermiso(request, "GESTIONAR_CONFIGURACION");
        if (denegado != null) {
            return denegado;
        }
        List<ConfiguracionEmpresa> lista= configuracionEmpresas.listarTodos();
        return ResponseEntity.ok(lista);
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getById(@PathVariable Long id, HttpServletRequest request){
        ResponseEntity<?> denegado = AutorizacionHelper.verificarPermiso(request, "GESTIONAR_CONFIGURACION");
        if (denegado != null) {
            return denegado;
        }
        return configuracionEmpresas.buscarPorId(id)
                .map(configuracionEmpresa-> ResponseEntity.ok(configuracionEmpresa))
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<?> create(@RequestBody ConfiguracionEmpresa configuracionEmpresa, HttpServletRequest request){
        ResponseEntity<?> denegado = AutorizacionHelper.verificarPermiso(request, "GESTIONAR_CONFIGURACION");
        if (denegado != null) {
            return denegado;
        }
        ConfiguracionEmpresa nuevaConfiguracionEmpresa = configuracionEmpresas.guardar(configuracionEmpresa);
        return ResponseEntity.status(HttpStatus.CREATED).body(nuevaConfiguracionEmpresa);
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> update(@PathVariable Long id, @RequestBody ConfiguracionEmpresa configuracionEmpresa, HttpServletRequest request){
        ResponseEntity<?> denegado = AutorizacionHelper.verificarPermiso(request, "GESTIONAR_CONFIGURACION");
        if (denegado != null) {
            return denegado;
        }
        return configuracionEmpresas.buscarPorId(id)
                .map(configuracionEmpresaExistente ->{
                    configuracionEmpresa.setId_configuracion_empresa(id);
                    ConfiguracionEmpresa actualizada =  configuracionEmpresas.guardar(configuracionEmpresa);
                    return ResponseEntity.ok(actualizada);
                })
                .orElseGet(()->ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(@PathVariable Long id, HttpServletRequest request){
        ResponseEntity<?> denegado = AutorizacionHelper.verificarPermiso(request, "GESTIONAR_CONFIGURACION");
        if (denegado != null) {
            return denegado;
        }
        return configuracionEmpresas.buscarPorId(id)
                .map(configuracionEmpresa -> {
                    configuracionEmpresas.borrar(id);
                    return ResponseEntity.noContent().build();
                })
                .orElseGet(()->ResponseEntity.notFound().build());
    }

}