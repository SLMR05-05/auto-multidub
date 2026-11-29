package com.travelguide.service;

import com.travelguide.entity.Language;
import com.travelguide.repository.LanguageRepository;
import com.travelguide.util.LanguageCatalog;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.Comparator;
import java.util.List;
import java.util.Map;

@Service
public class LanguageService {

    private final LanguageRepository languages;
    private final AuditService audit;

    public LanguageService(LanguageRepository languages, AuditService audit) {
        this.languages = languages;
        this.audit = audit;
    }

    @Transactional
    public void seedDefaults() {
        if (languages.count() > 0) return;
        int idx = 1;
        for (LanguageCatalog.Language c : LanguageCatalog.all()) {
            Language l = new Language();
            l.setCode(c.code());
            l.setName(c.name());
            l.setNativeName(c.nativeName());
            l.setLocaleTts(c.ttsLocale());
            l.setActive(true);
            l.setDefault(c.code().equalsIgnoreCase("vi"));
            l.setOrderIndex(idx++);
            languages.save(l);
        }
    }

    @Transactional(readOnly = true)
    public List<Language> publicList() {
        List<Language> active = languages.findByActiveTrueOrderByOrderIndexAsc();
        if (active.isEmpty()) {
            // fallback to catalog constants
            return LanguageCatalog.all().stream().map(c -> {
                Language l = new Language();
                l.setCode(c.code()); l.setName(c.name()); l.setNativeName(c.nativeName());
                l.setLocaleTts(c.ttsLocale()); l.setActive(true); l.setDefault(c.code().equalsIgnoreCase("vi"));
                return l;
            }).toList();
        }
        return active;
    }

    @Transactional(readOnly = true)
    public List<Language> adminList() {
        List<Language> all = languages.findAllByOrderByOrderIndexAsc();
        if (all.isEmpty()) return publicList();
        return all;
    }

    @Transactional
    public Language create(String code, String name, String nativeName, String localeTts) {
        String c = code == null ? "" : code.trim();
        if (c.isBlank() || !c.matches("^[a-z]{2}(-[A-Z]{2})?$")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid language code");
        }
        if (languages.existsByCode(c)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Language already exists");
        }
        Language l = new Language();
        l.setCode(c);
        l.setName(name == null || name.isBlank() ? c : name.trim());
        l.setNativeName(nativeName == null || nativeName.isBlank() ? l.getName() : nativeName.trim());
        l.setLocaleTts(localeTts == null || localeTts.isBlank() ? c : localeTts.trim());
        l.setActive(true);
        l.setDefault(false);
        int max = languages.findAllByOrderByOrderIndexAsc().stream()
                .mapToInt(Language::getOrderIndex).max().orElse(0);
        l.setOrderIndex(max + 1);
        Language saved = languages.save(l);
        audit.record("CREATE", "LANGUAGE", saved.getId(), null, snapshot(saved));
        return saved;
    }

    @Transactional
    public Language update(Long id, String name, String nativeName, String localeTts, Boolean active) {
        Language l = languages.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Language not found"));
        Map<String, Object> before = snapshot(l);
        if (name != null && !name.isBlank()) l.setName(name.trim());
        if (nativeName != null && !nativeName.isBlank()) l.setNativeName(nativeName.trim());
        if (localeTts != null && !localeTts.isBlank()) l.setLocaleTts(localeTts.trim());
        if (active != null) {
            if (l.isDefault() && !active) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Default language cannot be disabled");
            }
            l.setActive(active);
        }
        Language saved = languages.save(l);
        audit.record("UPDATE", "LANGUAGE", id, before, snapshot(saved));
        return saved;
    }

    @Transactional
    public void toggle(Long id, boolean active) {
        update(id, null, null, null, active);
    }

    @Transactional
    public void reorder(List<Long> ids) {
        if (ids == null || ids.isEmpty()) return;
        int idx = 1;
        for (Long id : ids) {
            Language l = languages.findById(id)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Language not found"));
            l.setOrderIndex(idx++);
            languages.save(l);
        }
        audit.record("REORDER", "LANGUAGE", null, null, Map.of("ids", ids));
    }

    @Transactional
    public void delete(Long id) {
        Language l = languages.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Language not found"));
        if (l.isDefault()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Default language cannot be deleted");
        }
        Map<String, Object> before = snapshot(l);
        languages.delete(l);
        audit.record("DELETE", "LANGUAGE", id, before, null);
    }

    private Map<String, Object> snapshot(Language language) {
        return Map.of("code", language.getCode(), "name", language.getName(),
                "active", language.isActive(), "orderIndex", language.getOrderIndex());
    }

    @Transactional(readOnly = true)
    public boolean supports(String code) {
        if (code == null) return false;
        return languages.findByCode(code).map(Language::isActive).orElseGet(() -> LanguageCatalog.supports(code));
    }

    @Transactional(readOnly = true)
    public String normalize(String code) {
        if (code == null) return null;
        return languages.findByCode(code).map(Language::getCode)
                .orElseGet(() -> LanguageCatalog.normalize(code));
    }

    public List<String> activeCodes() {
        return publicList().stream().map(Language::getCode).toList();
    }
}