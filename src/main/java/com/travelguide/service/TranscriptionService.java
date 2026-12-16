package com.travelguide.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@Service
public class TranscriptionService {

    @Value("${app.stt.provider:none}")
    private String provider;

    @Value("${app.stt.api-key:}")
    private String apiKey;

    @Value("${app.stt.base-url:https://api.openai.com/v1}")
    private String baseUrl;

    @Value("${app.stt.python-command:python}")
    private String pythonCommand;

    @Value("${app.stt.model:base}")
    private String sttModel;

    @Value("${app.stt.script:./scripts/stt_transcribe.py}")
    private String sttScript;

    public String transcribe(MultipartFile file, String languageCode) {
        if (file == null || file.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "audio file is required");
        }
        if (provider == null || provider.isBlank() || "none".equalsIgnoreCase(provider)) {
            throw new ResponseStatusException(HttpStatus.NOT_IMPLEMENTED,
                    "STT provider is not configured (app.stt.provider)");
        }
        if ("openai".equalsIgnoreCase(provider)) {
            return transcribeOpenAi(file, languageCode);
        }
        if ("local".equalsIgnoreCase(provider)) {
            return transcribeLocal(file, languageCode);
        }
        throw new ResponseStatusException(HttpStatus.NOT_IMPLEMENTED,
                "STT provider '" + provider + "' is not implemented yet");
    }

    private String transcribeLocal(MultipartFile file, String languageCode) {
        java.nio.file.Path temp = null;
        try {
            String original = file.getOriginalFilename() == null ? "audio.webm" : file.getOriginalFilename();
            String suffix = original.contains(".") ? original.substring(original.lastIndexOf('.')) : ".webm";
            temp = java.nio.file.Files.createTempFile("stt-", suffix);
            file.transferTo(temp);
            String lang = languageCode == null || languageCode.isBlank() ? "auto" : languageCode.split("-")[0];
            java.util.List<String> command = new java.util.ArrayList<>();
            for (String part : pythonCommand.trim().split("\\s+")) {
                if (!part.isBlank()) command.add(part);
            }
            command.add(java.nio.file.Paths.get(System.getProperty("user.dir"), sttScript).toString());
            command.add(temp.toString());
            command.add(lang);
            command.add(sttModel);
            ProcessBuilder builder = new ProcessBuilder(command);
            java.nio.file.Path outFile = java.nio.file.Files.createTempFile("stt-out-", ".txt");
            java.nio.file.Path errFile = java.nio.file.Files.createTempFile("stt-err-", ".txt");
            builder.redirectOutput(outFile.toFile());
            builder.redirectError(errFile.toFile());
            Process process = builder.start();
            boolean finished = process.waitFor(180, java.util.concurrent.TimeUnit.SECONDS);
            if (!finished) {
                process.destroyForcibly();
                throw new ResponseStatusException(HttpStatus.GATEWAY_TIMEOUT, "Local STT timed out");
            }
            String output = java.nio.file.Files.readString(outFile, java.nio.charset.StandardCharsets.UTF_8);
            if (process.exitValue() != 0) {
                String errText = java.nio.file.Files.readString(errFile, java.nio.charset.StandardCharsets.UTF_8);
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                        "Local STT failed: " + errText.strip().lines().reduce("", (a, b) -> a + b + ";"));
            }
            return output.strip();
        } catch (ResponseStatusException e) {
            throw e;
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Local STT failed: " + e.getMessage());
        } finally {
            if (temp != null) {
                try { java.nio.file.Files.deleteIfExists(temp); } catch (Exception ignored) { /* temp cleanup */ }
            }
        }
    }

    private String transcribeOpenAi(MultipartFile file, String languageCode) {
        if (apiKey == null || apiKey.isBlank()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "STT API key is not configured");
        }
        try {
            String boundary = "----TravelGuideBoundary" + System.currentTimeMillis();
            java.io.ByteArrayOutputStream baos = new java.io.ByteArrayOutputStream();
            java.io.PrintWriter writer = new java.io.PrintWriter(new java.io.OutputStreamWriter(baos, java.nio.charset.StandardCharsets.UTF_8), true);

            // file part
            writer.append("--").append(boundary).append("\\r\\n");
            writer.append("Content-Disposition: form-data; name=\"file\"; filename=\"").append(file.getOriginalFilename() == null ? "audio.webm" : file.getOriginalFilename()).append("\"\\r\\n");
            writer.append("Content-Type: ").append(file.getContentType() == null ? "audio/webm" : file.getContentType()).append("\\r\\n\\r\\n");
            writer.flush();
            baos.write(file.getBytes());
            baos.write("\\r\\n".getBytes(java.nio.charset.StandardCharsets.UTF_8));

            // model part
            writer.append("--").append(boundary).append("\\r\\n");
            writer.append("Content-Disposition: form-data; name=\"model\"\\r\\n\\r\\n");
            writer.append("whisper-1\\r\\n");
            if (languageCode != null && !languageCode.isBlank() && !"auto".equalsIgnoreCase(languageCode)) {
                writer.append("--").append(boundary).append("\\r\\n");
                writer.append("Content-Disposition: form-data; name=\"language\"\\r\\n\\r\\n");
                writer.append(languageCode.split("-")[0]).append("\\r\\n");
            }
            writer.append("--").append(boundary).append("--\\r\\n");
            writer.flush();

            byte[] body = baos.toByteArray();
            java.net.http.HttpClient client = java.net.http.HttpClient.newHttpClient();
            java.net.http.HttpRequest req = java.net.http.HttpRequest.newBuilder()
                    .uri(java.net.URI.create(baseUrl + "/audio/transcriptions"))
                    .header("Authorization", "Bearer " + apiKey)
                    .header("Content-Type", "multipart/form-data; boundary=" + boundary)
                    .POST(java.net.http.HttpRequest.BodyPublishers.ofByteArray(body))
                    .build();
            java.net.http.HttpResponse<String> resp = client.send(req, java.net.http.HttpResponse.BodyHandlers.ofString());
            if (resp.statusCode() != 200) {
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "STT provider error: " + resp.body());
            }
            com.fasterxml.jackson.databind.JsonNode node = new com.fasterxml.jackson.databind.ObjectMapper().readTree(resp.body());
            return node.path("text").asText("");
        } catch (ResponseStatusException e) {
            throw e;
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "STT failed: " + e.getMessage());
        }
    }
}