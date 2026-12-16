package com.travelguide.service;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.travelguide.dto.AiProviderDtos.ProviderList;
import com.travelguide.dto.AiProviderDtos.ProviderRequest;
import com.travelguide.dto.AiProviderDtos.ProviderView;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.net.URI;
import java.nio.file.AtomicMoveNotSupportedException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.nio.file.attribute.PosixFilePermissions;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.locks.ReentrantReadWriteLock;

/**
 * File-backed AI provider configuration.
 *
 * <p>The file is the source of truth and is read on every use so a CMS edit
 * takes effect without a restart. Writes are atomic. This is intentionally
 * single-instance storage: see the design doc.</p>
 */
@Service
public class AiProviderFileService {

    private static final int MAX_PROVIDERS = 20;

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Provider(String id, String name, String baseUrl, String apiKey,
                           String model, double temperature, int maxTokens,
                           boolean enabled, String updatedAt) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record ConfigFile(String activeId, List<Provider> providers) {
    }

    private final ObjectMapper objectMapper;
    private final Path configPath;
    private final ReentrantReadWriteLock lock = new ReentrantReadWriteLock();

    public AiProviderFileService(
            ObjectMapper objectMapper,
            @Value("${app.ai.config-file:./config/ai-providers.json}") String configFile) {
        this.objectMapper = objectMapper;
        this.configPath = Paths.get(configFile).toAbsolutePath().normalize();
    }

    public ProviderList list() {
        lock.readLock().lock();
        try {
            ConfigFile config = read();
            String activeId = validActiveId(config);
            List<ProviderView> views = config.providers().stream()
                    .map(provider -> toView(provider, provider.id().equals(activeId)))
                    .toList();
            return new ProviderList(activeId, views);
        } finally {
            lock.readLock().unlock();
        }
    }

    public ProviderView create(ProviderRequest request) {
        lock.writeLock().lock();
        try {
            ConfigFile config = read();
            if (config.providers().size() >= MAX_PROVIDERS) {
                throw badRequest("At most " + MAX_PROVIDERS + " AI providers are supported");
            }
            Provider provider = validate(request, null);
            List<Provider> providers = new ArrayList<>(config.providers());
            providers.add(provider);
            write(new ConfigFile(config.activeId(), providers));
            return toView(provider, false);
        } finally {
            lock.writeLock().unlock();
        }
    }

    public ProviderView update(String id, ProviderRequest request) {
        lock.writeLock().lock();
        try {
            ConfigFile config = read();
            Provider existing = findIn(config, id)
                    .orElseThrow(() -> notFound(id));
            Provider updated = validate(request, existing);
            List<Provider> providers = new ArrayList<>(config.providers());
            for (int i = 0; i < providers.size(); i++) {
                if (providers.get(i).id().equals(id)) {
                    providers.set(i, updated);
                    break;
                }
            }
            String activeId = validActiveId(new ConfigFile(config.activeId(), providers));
            write(new ConfigFile(activeId, providers));
            return toView(updated, id.equals(activeId));
        } finally {
            lock.writeLock().unlock();
        }
    }

    public void delete(String id) {
        lock.writeLock().lock();
        try {
            ConfigFile config = read();
            List<Provider> providers = new ArrayList<>(config.providers());
            boolean removed = providers.removeIf(provider -> provider.id().equals(id));
            if (!removed) {
                throw notFound(id);
            }
            String activeId = id.equals(config.activeId()) ? null : config.activeId();
            write(new ConfigFile(activeId, providers));
        } finally {
            lock.writeLock().unlock();
        }
    }

    public ProviderList activate(String id) {
        lock.writeLock().lock();
        try {
            ConfigFile config = read();
            Provider provider = findIn(config, id).orElseThrow(() -> notFound(id));
            if (!provider.enabled()) {
                throw badRequest("Disabled provider cannot be activated");
            }
            write(new ConfigFile(id, config.providers()));
            return list();
        } finally {
            lock.writeLock().unlock();
        }
    }

    /**
     * Active provider for the chat flow. A corrupt/missing file propagates;
     * callers that must not fail the chat catch it and use the template fallback.
     */
    public Optional<Provider> activeProvider() {
        lock.readLock().lock();
        try {
            ConfigFile config = read();
            String activeId = validActiveId(config);
            if (activeId == null) {
                return Optional.empty();
            }
            return findIn(config, activeId).filter(Provider::enabled);
        } finally {
            lock.readLock().unlock();
        }
    }

    public Optional<Provider> find(String id) {
        lock.readLock().lock();
        try {
            return findIn(read(), id);
        } finally {
            lock.readLock().unlock();
        }
    }

    private Provider validate(ProviderRequest request, Provider existing) {
        if (request == null) {
            throw badRequest("Provider body is required");
        }
        String name = trim(request.name());
        if (name.isEmpty() || name.length() > 100) {
            throw badRequest("name is required (max 100 characters)");
        }
        String baseUrl = normalizeBaseUrl(request.baseUrl());
        String model = trim(request.model());
        if (model.isEmpty() || model.length() > 120) {
            throw badRequest("model is required (max 120 characters)");
        }
        String apiKey = trim(request.apiKey());
        if (apiKey.isEmpty()) {
            if (existing == null) {
                throw badRequest("apiKey is required");
            }
            apiKey = existing.apiKey();
        }
        double temperature = request.temperature() == null ? 0.6 : request.temperature();
        if (temperature < 0 || temperature > 2) {
            throw badRequest("temperature must be between 0 and 2");
        }
        int maxTokens = request.maxTokens() == null ? 700 : request.maxTokens();
        if (maxTokens < 64 || maxTokens > 4096) {
            throw badRequest("maxTokens must be between 64 and 4096");
        }
        boolean enabled = request.enabled() == null || request.enabled();
        String id = existing == null ? UUID.randomUUID().toString() : existing.id();
        String updatedAt = LocalDateTime.now().toString();

        ConfigFile config = read();
        boolean duplicate = config.providers().stream()
                .filter(provider -> !provider.id().equals(id))
                .anyMatch(provider -> provider.name().equalsIgnoreCase(name));
        if (duplicate) {
            throw badRequest("Provider name already exists");
        }
        return new Provider(id, name, baseUrl, apiKey, model, temperature, maxTokens, enabled, updatedAt);
    }

    private String normalizeBaseUrl(String raw) {
        String value = trim(raw);
        if (value.isEmpty()) {
            throw badRequest("baseUrl is required");
        }
        URI uri;
        try {
            uri = URI.create(value);
        } catch (IllegalArgumentException ex) {
            throw badRequest("baseUrl is not a valid URL");
        }
        String scheme = uri.getScheme();
        String host = uri.getHost();
        if (scheme == null || host == null || uri.getUserInfo() != null
                || uri.getQuery() != null || uri.getFragment() != null) {
            throw badRequest("baseUrl must be a plain URL without credentials, query or fragment");
        }
        boolean local = host.equalsIgnoreCase("localhost") || host.equals("127.0.0.1") || host.equals("::1");
        if (!"https".equalsIgnoreCase(scheme) && !("http".equalsIgnoreCase(scheme) && local)) {
            throw badRequest("baseUrl must use https (http is allowed only for localhost)");
        }
        while (value.endsWith("/")) {
            value = value.substring(0, value.length() - 1);
        }
        return value;
    }

    private ConfigFile read() {
        if (!Files.exists(configPath)) {
            return new ConfigFile(null, List.of());
        }
        try {
            ConfigFile config = objectMapper.readValue(configPath.toFile(), ConfigFile.class);
            if (config == null) {
                return new ConfigFile(null, List.of());
            }
            return new ConfigFile(config.activeId(),
                    config.providers() == null ? List.of() : List.copyOf(config.providers()));
        } catch (IOException ex) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,
                    "AI provider config is invalid");
        }
    }

    private void write(ConfigFile config) {
        try {
            Path parent = configPath.getParent();
            if (parent != null) {
                Files.createDirectories(parent);
            }
            Path temp = Files.createTempFile(parent, "ai-providers", ".tmp");
            objectMapper.writerWithDefaultPrettyPrinter().writeValue(temp.toFile(), config);
            try {
                Files.move(temp, configPath, StandardCopyOption.REPLACE_EXISTING,
                        StandardCopyOption.ATOMIC_MOVE);
            } catch (AtomicMoveNotSupportedException ex) {
                Files.move(temp, configPath, StandardCopyOption.REPLACE_EXISTING);
            }
            restrictPermissions();
        } catch (IOException ex) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,
                    "Cannot write AI provider config");
        }
    }

    private void restrictPermissions() {
        try {
            Files.setPosixFilePermissions(configPath,
                    PosixFilePermissions.fromString("rw-------"));
        } catch (IOException | UnsupportedOperationException ignored) {
            // Windows and non-POSIX filesystems: no-op.
        }
    }

    private String validActiveId(ConfigFile config) {
        if (config.activeId() == null || config.activeId().isBlank()) {
            return null;
        }
        return findIn(config, config.activeId())
                .filter(Provider::enabled)
                .map(Provider::id)
                .orElse(null);
    }

    private Optional<Provider> findIn(ConfigFile config, String id) {
        if (id == null || id.isBlank()) {
            return Optional.empty();
        }
        return config.providers().stream().filter(provider -> provider.id().equals(id)).findFirst();
    }

    private ProviderView toView(Provider provider, boolean active) {
        return new ProviderView(provider.id(), provider.name(), provider.baseUrl(), provider.model(),
                mask(provider.apiKey()), provider.temperature(), provider.maxTokens(),
                provider.enabled(), active, provider.updatedAt());
    }

    private String mask(String apiKey) {
        if (apiKey == null || apiKey.length() < 8) {
            return "••••";
        }
        return "••••" + apiKey.substring(apiKey.length() - 4);
    }

    private String trim(String value) {
        return value == null ? "" : value.trim();
    }

    private ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }

    private ResponseStatusException notFound(String id) {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "AI provider not found: " + id);
    }
}
