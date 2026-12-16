package com.travelguide.dto;

import java.util.List;

public class AiProviderDtos {

    public record ProviderRequest(String name, String baseUrl, String apiKey, String model,
                                  Double temperature, Integer maxTokens, Boolean enabled) {
    }

    public record ProviderView(String id, String name, String baseUrl, String model,
                               String apiKeyMasked, double temperature, int maxTokens,
                               boolean enabled, boolean active, String updatedAt) {
    }

    public record ProviderList(String activeId, List<ProviderView> providers) {
    }

    public record TestResult(boolean ok, long latencyMs, String message) {
    }
}
