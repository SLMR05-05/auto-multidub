package com.travelguide.controller;

import com.travelguide.entity.PoiAudio;
import com.travelguide.entity.PoiImage;
import com.travelguide.service.MediaService;
import com.travelguide.service.StorageService;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;

@RestController
@RequestMapping("/api/v1/media")
public class MediaController {

    private final MediaService media;
    private final StorageService storage;

    public MediaController(MediaService media, StorageService storage) {
        this.media = media;
        this.storage = storage;
    }

    @GetMapping("/audio/{id}")
    public ResponseEntity<Resource> audio(@PathVariable Long id) {
        PoiAudio audio = media.audioEntity(id);
        Path path = resolvePath(audio.getFilePath(), "audio");
        if (!Files.exists(path)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "File missing");
        }
        String contentType = audio.getContentType();
        if (contentType == null || contentType.isBlank()) {
            contentType = "audio/mpeg";
        }
        return fileResponse(path, contentType, audio.getFileName());
    }

    @GetMapping("/images/{id}")
    public ResponseEntity<Resource> image(@PathVariable Long id) {
        PoiImage image = media.imageEntity(id);
        Path path = resolvePath(image.getFilePath(), "images");
        if (!Files.exists(path)) {
            if (image.getImageUrl() != null && image.getImageUrl().startsWith("http")) {
                return ResponseEntity.status(HttpStatus.FOUND)
                        .location(java.net.URI.create(image.getImageUrl()))
                        .build();
            }
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "File missing");
        }
        String contentType = image.getContentType();
        if (contentType == null || contentType.isBlank()) {
            contentType = "image/jpeg";
        }
        return fileResponse(path, contentType, image.getFileName());
    }

    @GetMapping("/audio/snapshot/{fileName}")
    public ResponseEntity<Resource> snapshotAudio(@PathVariable String fileName) {
        return snapshotFile(storage.audioDirectory().resolve("snapshots"), fileName, "audio/mpeg");
    }

    @GetMapping("/images/snapshot/{fileName}")
    public ResponseEntity<Resource> snapshotImage(@PathVariable String fileName) {
        return snapshotFile(storage.imageDirectory().resolve("snapshots"), fileName, "image/jpeg");
    }

    private ResponseEntity<Resource> snapshotFile(Path directory, String fileName, String fallbackType) {
        Path path = directory.resolve(fileName).normalize();
        if (!path.startsWith(directory) || !Files.exists(path)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Snapshot file missing");
        }
        String contentType;
        try {
            contentType = Files.probeContentType(path);
        } catch (java.io.IOException ex) {
            contentType = null;
        }
        return fileResponse(path, contentType == null ? fallbackType : contentType, fileName);
    }

    private Path resolvePath(String filePath, String subfolder) {
        if (filePath == null || filePath.isBlank()) {
            return Path.of("missing");
        }
        Path path = Path.of(filePath).toAbsolutePath().normalize();
        if (Files.exists(path)) return path;

        Path relProject = Path.of(filePath).normalize();
        if (Files.exists(relProject)) return relProject.toAbsolutePath();

        Path inStorage = Path.of("storage", subfolder, Path.of(filePath).getFileName().toString()).toAbsolutePath().normalize();
        if (Files.exists(inStorage)) return inStorage;

        Path inSub = Path.of(subfolder, Path.of(filePath).getFileName().toString()).toAbsolutePath().normalize();
        if (Files.exists(inSub)) return inSub;

        return path;
    }

    private ResponseEntity<Resource> fileResponse(Path path, String contentType, String fileName) {
        Resource resource = new FileSystemResource(path);
        String disposition = ContentDisposition.inline()
                .filename(fileName == null || fileName.isBlank() ? path.getFileName().toString() : fileName,
                        StandardCharsets.UTF_8)
                .build()
                .toString();
        MediaType mediaType;
        try {
            mediaType = MediaType.parseMediaType(contentType);
        } catch (Exception e) {
            mediaType = MediaType.APPLICATION_OCTET_STREAM;
        }
        return ResponseEntity.ok()
                .contentType(mediaType)
                .header(HttpHeaders.CONTENT_DISPOSITION, disposition)
                .cacheControl(CacheControl.maxAge(java.time.Duration.ofDays(1)).cachePublic())
                .body(resource);
    }
}
