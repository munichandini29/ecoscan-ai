package com.ecoscan.service;

import com.ecoscan.model.ThreatReport;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
public class MunicipalGovernanceService {

    public static final double MAX_GEO_DISTANCE_METERS = 100.0;
    public static final double DUPLICATE_GEO_RADIUS_METERS = 30.0;
    public static final long SLA_TARGET_HOURS = 24L;

    private static final Pattern COORD_PATTERN =
            Pattern.compile("(-?\\d{1,2}\\.\\d+)\\s*,\\s*(-?\\d{1,3}\\.\\d+)");

    public Optional<double[]> extractLatLng(String locationStr) {
        if (locationStr == null || locationStr.isBlank()) {
            return Optional.empty();
        }
        Matcher matcher = COORD_PATTERN.matcher(locationStr);
        if (!matcher.find()) {
            return Optional.empty();
        }
        double lat = Double.parseDouble(matcher.group(1));
        double lng = Double.parseDouble(matcher.group(2));
        if (lat >= -90.0 && lat <= 90.0 && lng >= -180.0 && lng <= 180.0) {
            return Optional.of(new double[]{lat, lng});
        }
        return Optional.empty();
    }

    public double haversineMeters(double lat1, double lon1, double lat2, double lon2) {
        final double earthRadiusMeters = 6371000.0;
        double dLat = Math.toRadians(lat2 - lat1);
        double dLon = Math.toRadians(lon2 - lon1);
        double a = Math.pow(Math.sin(dLat / 2), 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.pow(Math.sin(dLon / 2), 2);
        return 2 * earthRadiusMeters * Math.asin(Math.sqrt(a));
    }

    public Map<String, String> computeSlaMetrics(ThreatReport report) {
        Map<String, String> metrics = new HashMap<>();
        if (report.getCreatedAt() == null) {
            metrics.put("elapsed_text", "N/A");
            metrics.put("sla_status", "Unknown");
            return metrics;
        }

        LocalDateTime endTime = ("Resolved".equalsIgnoreCase(report.getStatus()) && report.getResolvedAt() != null)
                ? report.getResolvedAt()
                : LocalDateTime.now();

        Duration delta = Duration.between(report.getCreatedAt(), endTime);
        if (delta.isNegative()) {
            delta = Duration.ZERO;
        }

        long totalMinutes = delta.toMinutes();
        long hours = totalMinutes / 60;
        long mins = totalMinutes % 60;

        String elapsedText = (totalMinutes < 1)
                ? "< 1 min"
                : (hours == 0 ? mins + "m" : hours + "h " + mins + "m");

        boolean breached = delta.toHours() >= SLA_TARGET_HOURS;
        String slaStatus;
        if ("Resolved".equalsIgnoreCase(report.getStatus())) {
            slaStatus = breached ? "SLA Breached" : "Met 24h SLA";
        } else {
            slaStatus = breached ? "Overdue (>24h)" : "Within 24h SLA";
        }

        metrics.put("elapsed_text", elapsedText);
        metrics.put("sla_status", slaStatus);
        return metrics;
    }
}