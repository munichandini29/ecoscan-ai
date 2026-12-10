package com.ecoscan.controller;

import com.ecoscan.model.ThreatReport;
import com.ecoscan.repository.ThreatReportRepository;
import com.ecoscan.service.MunicipalGovernanceService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "*")
public class ThreatReportController {

    private final ThreatReportRepository repository;
    private final MunicipalGovernanceService governanceService;

    public ThreatReportController(ThreatReportRepository repository,
                                  MunicipalGovernanceService governanceService) {
        this.repository = repository;
        this.governanceService = governanceService;
    }

    @GetMapping("/health")
    public Map<String, Object> healthCheck() {
        Map<String, Object> health = new LinkedHashMap<>();
        health.put("status", "healthy");
        health.put("service", "EcoScan AI Java Spring Boot Governance Service");
        health.put("database", "postgresql");
        health.put("sla_target_hours", MunicipalGovernanceService.SLA_TARGET_HOURS);
        return health;
    }

    @GetMapping("/reports")
    public List<Map<String, Object>> getReports(
            @RequestParam(name = "user_id", required = false) String userId,
            @RequestParam(name = "status", required = false) String status) {

        List<ThreatReport> reports;
        if (userId != null && !userId.isBlank()) {
            reports = repository.findByUserIdOrderByIdDesc(userId.trim());
        } else if (status != null && !status.isBlank()) {
            reports = repository.findByStatusOrderByIdDesc(status.trim());
        } else {
            reports = repository.findAllByOrderByIdDesc();
        }

        List<Map<String, Object>> response = new ArrayList<>();
        for (ThreatReport r : reports) {
            Map<String, String> sla = governanceService.computeSlaMetrics(r);
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("id", r.getId());
            item.put("user_id", r.getUserId());
            item.put("submitted_by", r.getSubmittedBy());
            item.put("category", r.getCategory());
            item.put("issue_type", r.getIssueType());
            item.put("location", r.getLocation());
            item.put("severity", r.getSeverity());
            item.put("confidence", r.getConfidence());
            item.put("impact", r.getImpact());
            item.put("image_data", r.getImageData());
            item.put("after_image_data", r.getAfterImageData());
            item.put("verification_note", r.getVerificationNote());
            item.put("status", r.getStatus());
            item.put("assigned_ngo", r.getAssignedNgo());
            item.put("elapsed_text", sla.get("elapsed_text"));
            item.put("sla_status", sla.get("sla_status"));
            response.add(item);
        }
        return response;
    }

    @PostMapping("/reports")
    public ResponseEntity<ThreatReport> createReport(@RequestBody ThreatReport incoming) {
        Optional<double[]> newCoords = governanceService.extractLatLng(incoming.getLocation());
        if (newCoords.isPresent()) {
            for (ThreatReport existing : repository.findAllByOrderByIdDesc()) {
                if ("Pending".equalsIgnoreCase(existing.getStatus())
                        || "In Progress".equalsIgnoreCase(existing.getStatus())) {
                    Optional<double[]> existingCoords = governanceService.extractLatLng(existing.getLocation());
                    if (existingCoords.isPresent()
                            && existing.getCategory().equalsIgnoreCase(incoming.getCategory())) {
                        double dist = governanceService.haversineMeters(
                                newCoords.get()[0], newCoords.get()[1],
                                existingCoords.get()[0], existingCoords.get()[1]);
                        if (dist <= MunicipalGovernanceService.DUPLICATE_GEO_RADIUS_METERS) {
                            throw new ResponseStatusException(
                                    HttpStatus.CONFLICT,
                                    "Duplicate Spot Blocked (#ECO-" + (100 + existing.getId()) + ", " + (int) dist + "m away)."
                            );
                        }
                    }
                }
            }
        }
        incoming.setStatus("Pending");
        incoming.setCreatedAt(LocalDateTime.now());
        return ResponseEntity.status(HttpStatus.CREATED).body(repository.save(incoming));
    }

    @PatchMapping("/reports/{id}")
    public ThreatReport updateReportStatus(@PathVariable Long id, @RequestBody Map<String, String> payload) {
        ThreatReport report = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Report not found"));

        String newStatus = payload.get("status");
        if (newStatus != null) {
            report.setStatus(newStatus);
        }
        if (payload.containsKey("assigned_ngo")) {
            report.setAssignedNgo(payload.get("assigned_ngo"));
        }
        if ("Pending".equalsIgnoreCase(newStatus)) {
            report.setAfterImageData(null);
            report.setResolvedAt(null);
            report.setVerificationNote(payload.getOrDefault(
                    "admin_note", "Re-opened by Municipal Admin for mandatory re-inspection."));
        } else if ("Rejected".equalsIgnoreCase(newStatus)) {
            report.setResolvedAt(LocalDateTime.now());
            report.setVerificationNote(payload.getOrDefault(
                    "admin_note", "Dismissed by Municipal Admin."));
        }
        return repository.save(report);
    }

    @DeleteMapping("/reports/{id}")
    public Map<String, Object> deleteReport(@PathVariable Long id) {
        ThreatReport report = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Report not found"));
        if (!"Pending".equalsIgnoreCase(report.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Only Pending reports can be withdrawn.");
        }
        repository.delete(report);
        return Map.of("deleted", true, "id", id);
    }
}
