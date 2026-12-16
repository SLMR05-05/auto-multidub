package com.travelguide.controller;

import com.travelguide.dto.AiProviderDtos.ProviderList;
import com.travelguide.dto.AiProviderDtos.ProviderRequest;
import com.travelguide.dto.AiProviderDtos.ProviderView;
import com.travelguide.dto.AiProviderDtos.TestResult;
import com.travelguide.service.AiProviderFileService;
import com.travelguide.service.AiProviderFileService.Provider;
import com.travelguide.service.AuditService;
import com.travelguide.service.ChatCompletionsClient;
import com.travelguide.service.ChatCompletionsClient.ChatMessage;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/admin/ai-providers")
@PreAuthorize("hasRole('ADMIN')")
public class AdminAiProviderController {

    private final AiProviderFileService providers;
    private final ChatCompletionsClient chatClient;
    private final AuditService audit;

    public AdminAiProviderController(AiProviderFileService providers,
                                     ChatCompletionsClient chatClient,
                                     AuditService audit) {
        this.providers = providers;
        this.chatClient = chatClient;
        this.audit = audit;
    }

    @GetMapping
    public ProviderList list() {
        return providers.list();
    }

    @PostMapping
    public ProviderView create(@RequestBody ProviderRequest request) {
        ProviderView created = providers.create(request);
        audit.record("AI_PROVIDER_CREATE", "AiProvider", created.id(), null, metadata(created));
        return created;
    }

    @PutMapping("/{id}")
    public ProviderView update(@PathVariable String id, @RequestBody ProviderRequest request) {
        ProviderView updated = providers.update(id, request);
        audit.record("AI_PROVIDER_UPDATE", "AiProvider", id, null, metadata(updated));
        return updated;
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable String id) {
        Provider existing = providers.find(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "AI provider not found: " + id));
        providers.delete(id);
        audit.record("AI_PROVIDER_DELETE", "AiProvider", id, metadata(existing), null);
    }

    @PostMapping("/{id}/activate")
    public ProviderList activate(@PathVariable String id) {
        ProviderList list = providers.activate(id);
        audit.record("AI_PROVIDER_ACTIVATE", "AiProvider", id, null, Map.of("activeId", id));
        return list;
    }

    @PostMapping("/{id}/test")
    public TestResult test(@PathVariable String id) {
        Provider provider = providers.find(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "AI provider not found: " + id));
        long start = System.currentTimeMillis();
        try {
            chatClient.complete(provider, List.of(new ChatMessage("user", "ping")), 15);
            return new TestResult(true, System.currentTimeMillis() - start, "OK");
        } catch (RuntimeException ex) {
            return new TestResult(false, System.currentTimeMillis() - start,
                    ex.getMessage() == null ? "AI provider test failed" : ex.getMessage());
        }
    }

    private Map<String, Object> metadata(ProviderView provider) {
        Map<String, Object> metadata = new LinkedHashMap<>();
        metadata.put("name", provider.name());
        metadata.put("baseUrl", provider.baseUrl());
        metadata.put("model", provider.model());
        metadata.put("enabled", provider.enabled());
        metadata.put("active", provider.active());
        return metadata;
    }

    private Map<String, Object> metadata(Provider provider) {
        Map<String, Object> metadata = new LinkedHashMap<>();
        metadata.put("name", provider.name());
        metadata.put("baseUrl", provider.baseUrl());
        metadata.put("model", provider.model());
        metadata.put("enabled", provider.enabled());
        return metadata;
    }
}
