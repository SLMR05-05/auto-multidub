package com.travelguide;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.travelguide.dto.AiProviderDtos.ProviderList;
import com.travelguide.dto.AiProviderDtos.ProviderRequest;
import com.travelguide.dto.AiProviderDtos.ProviderView;
import com.travelguide.service.AiProviderFileService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.nio.file.Files;
import java.nio.file.Path;

import static org.junit.jupiter.api.Assertions.*;

class AiProviderFileServiceTests {

    @TempDir
    Path tempDir;

    private AiProviderFileService service() {
        return new AiProviderFileService(new ObjectMapper(), tempDir.resolve("ai-providers.json").toString());
    }

    private ProviderRequest request(String name, String baseUrl, String apiKey, Boolean enabled) {
        return new ProviderRequest(name, baseUrl, apiKey, "gpt-4o-mini", 0.6, 700, enabled);
    }

    @Test
    void createMasksKeyAndPersistsAcrossInstances() throws Exception {
        AiProviderFileService service = service();
        ProviderView created = service.create(request("OpenAI", "https://api.openai.com/v1/", "sk-secret-1234", true));

        assertFalse(created.apiKeyMasked().contains("sk-secret-1234"));
        assertTrue(created.apiKeyMasked().endsWith("1234"));

        JsonNode file = new ObjectMapper().readTree(Files.readString(tempDir.resolve("ai-providers.json")));
        assertEquals("sk-secret-1234", file.path("providers").get(0).path("apiKey").asText());

        AiProviderFileService reloaded = service();
        ProviderList list = reloaded.list();
        assertEquals(1, list.providers().size());
        assertEquals("OpenAI", list.providers().get(0).name());
        assertNull(list.activeId());
    }

    @Test
    void updateWithBlankKeyKeepsOldKey() {
        AiProviderFileService service = service();
        ProviderView created = service.create(request("OpenAI", "https://api.openai.com/v1", "sk-secret-1234", true));

        ProviderView updated = service.update(created.id(),
                request("OpenAI", "https://api.openai.com/v1", null, true));

        assertTrue(updated.apiKeyMasked().endsWith("1234"));
        assertEquals("sk-secret-1234", service.find(created.id()).orElseThrow().apiKey());
    }

    @Test
    void activateAndDisableActiveClearsActiveId() {
        AiProviderFileService service = service();
        ProviderView created = service.create(request("OpenAI", "https://api.openai.com/v1", "sk-secret-1234", true));

        assertEquals(created.id(), service.activate(created.id()).activeId());
        assertEquals(created.id(), service.activeProvider().orElseThrow().id());

        service.update(created.id(), request("OpenAI", "https://api.openai.com/v1", null, false));

        assertNull(service.list().activeId());
        assertTrue(service.activeProvider().isEmpty());
    }

    @Test
    void deleteActiveClearsActiveId() {
        AiProviderFileService service = service();
        ProviderView created = service.create(request("OpenAI", "https://api.openai.com/v1", "sk-secret-1234", true));
        service.activate(created.id());

        service.delete(created.id());

        assertTrue(service.list().providers().isEmpty());
        assertNull(service.list().activeId());
    }

    @Test
    void rejectsNonHttpsBaseUrlAndDisabledActivation() {
        AiProviderFileService service = service();

        ResponseStatusException badUrl = assertThrows(ResponseStatusException.class,
                () -> service.create(request("Bad", "http://example.com/v1", "key-12345678", true)));
        assertEquals(HttpStatus.BAD_REQUEST, badUrl.getStatusCode());

        ProviderView created = service.create(request("Local", "http://localhost:11434/v1", "key-12345678", false));
        ResponseStatusException disabled = assertThrows(ResponseStatusException.class,
                () -> service.activate(created.id()));
        assertEquals(HttpStatus.BAD_REQUEST, disabled.getStatusCode());
    }
}
