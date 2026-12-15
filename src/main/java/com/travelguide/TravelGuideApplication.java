package com.travelguide;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class TravelGuideApplication {

    private static final Logger log = LoggerFactory.getLogger(TravelGuideApplication.class);

    public static void main(String[] args) {
        initParentProcessWatchdog();

        SpringApplication.run(TravelGuideApplication.class, args);
    }

    /**
     * Monitors the parent process (e.g. Maven 'mvn spring-boot:run', CMD, PowerShell, or Git Bash).
     * If Maven or the launching terminal process is killed or terminated, this child JVM process
     * will immediately terminate itself so that port 8080 is never left running in the background.
     */
    private static void initParentProcessWatchdog() {
        // Skip in cloud production environments (Docker, Render, Heroku)
        if (System.getenv("RENDER") != null || System.getenv("DYNO") != null) {
            return;
        }

        try {
            ProcessHandle current = ProcessHandle.current();
            current.parent().ifPresent(parent -> {
                long parentPid = parent.pid();
                // Ensure valid parent process (not system init / PID 1)
                if (parentPid > 1) {
                    log.info("[Watchdog] Attached to parent process (PID: {}). Spring Boot will auto-terminate when parent stops.", parentPid);
                    parent.onExit().thenRun(() -> {
                        System.err.println("\n[Watchdog] Parent process (PID " + parentPid + ") stopped/killed. Terminating Spring Boot to release port 8080...");
                        System.exit(0);
                    });
                }
            });
        } catch (Throwable t) {
            log.debug("[Watchdog] Unable to register parent exit handler: {}", t.getMessage());
        }
    }
}
