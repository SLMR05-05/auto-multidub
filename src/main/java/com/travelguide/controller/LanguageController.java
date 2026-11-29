package com.travelguide.controller;

import com.travelguide.dto.CommonDtos.MessageResponse;
import com.travelguide.entity.Language;
import com.travelguide.service.LanguageService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/languages")
public class LanguageController {

    private final LanguageService service;

    public LanguageController(LanguageService service) {
        this.service = service;
    }

    @GetMapping
    public List<Language> publicLanguages() {
        return service.publicList();
    }

    @GetMapping("/admin")
    @PreAuthorize("hasAnyRole('ADMIN','EDITOR')")
    public List<Language> adminLanguages() {
        return service.adminList();
    }

    @PostMapping("/admin")
    @PreAuthorize("hasRole('ADMIN')")
    public Language create(@RequestBody Map<String, String> body) {
        return service.create(body.get("code"), body.get("name"),
                body.get("nativeName"), body.get("localeTts"));
    }

    @PutMapping("/admin/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public Language update(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        String name = body.get("name") == null ? null : String.valueOf(body.get("name"));
        String nativeName = body.get("nativeName") == null ? null : String.valueOf(body.get("nativeName"));
        String localeTts = body.get("localeTts") == null ? null : String.valueOf(body.get("localeTts"));
        Boolean active = body.get("active") == null ? null : Boolean.valueOf(String.valueOf(body.get("active")));
        return service.update(id, name, nativeName, localeTts, active);
    }

    @PutMapping("/admin/{id}/active")
    @PreAuthorize("hasRole('ADMIN')")
    public Language toggle(@PathVariable Long id, @RequestParam boolean active) {
        service.toggle(id, active);
        return service.adminList().stream().filter(l -> l.getId().equals(id)).findFirst().orElse(null);
    }

    @PutMapping("/admin/order")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> reorder(@RequestBody Map<String, List<Long>> body) {
        service.reorder(body.get("ids"));
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/admin/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public MessageResponse delete(@PathVariable Long id) {
        service.delete(id);
        return new MessageResponse("Language deleted");
    }
}