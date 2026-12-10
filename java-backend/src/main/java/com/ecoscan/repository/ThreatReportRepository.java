package com.ecoscan.repository;

import com.ecoscan.model.ThreatReport;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ThreatReportRepository extends JpaRepository<ThreatReport, Long> {
    List<ThreatReport> findByUserIdOrderByIdDesc(String userId);
    List<ThreatReport> findByStatusOrderByIdDesc(String status);
    List<ThreatReport> findAllByOrderByIdDesc();
}