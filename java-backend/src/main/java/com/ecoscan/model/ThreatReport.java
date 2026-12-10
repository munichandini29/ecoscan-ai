package com.ecoscan.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.LocalDateTime;

@Entity
@Table(name = "threat_reports")
public class ThreatReport {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private String userId = "CIT-101";

    @Column(name = "submitted_by", nullable = false)
    private String submittedBy = "Citizen User";

    @Column(nullable = false)
    private String category;

    @Column(name = "issue_type", nullable = false)
    private String issueType;

    @Column(nullable = false)
    private String location;

    @Column(nullable = false)
    private String severity;

    @Column(nullable = false)
    private Double confidence;

    @Column(columnDefinition = "TEXT", nullable = false)
    private String impact;

    @Column(name = "action_steps", columnDefinition = "TEXT", nullable = false)
    private String actionSteps;

    @Column(name = "image_data", columnDefinition = "TEXT")
    private String imageData;

    @Column(name = "after_image_data", columnDefinition = "TEXT")
    private String afterImageData;

    @Column(name = "verification_note", columnDefinition = "TEXT")
    private String verificationNote;

    @Column(nullable = false)
    private String status = "Pending";

    @Column(name = "assigned_ngo")
    private String assignedNgo = "Unassigned";

    @Column(name = "created_at")
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(name = "resolved_at")
    private LocalDateTime resolvedAt;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getUserId() { return userId; }
    public void setUserId(String userId) { this.userId = userId; }

    public String getSubmittedBy() { return submittedBy; }
    public void setSubmittedBy(String submittedBy) { this.submittedBy = submittedBy; }

    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }

    public String getIssueType() { return issueType; }
    public void setIssueType(String issueType) { this.issueType = issueType; }

    public String getLocation() { return location; }
    public void setLocation(String location) { this.location = location; }

    public String getSeverity() { return severity; }
    public void setSeverity(String severity) { this.severity = severity; }

    public Double getConfidence() { return confidence; }
    public void setConfidence(Double confidence) { this.confidence = confidence; }

    public String getImpact() { return impact; }
    public void setImpact(String impact) { this.impact = impact; }

    public String getActionSteps() { return actionSteps; }
    public void setActionSteps(String actionSteps) { this.actionSteps = actionSteps; }

    public String getImageData() { return imageData; }
    public void setImageData(String imageData) { this.imageData = imageData; }

    public String getAfterImageData() { return afterImageData; }
    public void setAfterImageData(String afterImageData) { this.afterImageData = afterImageData; }

    public String getVerificationNote() { return verificationNote; }
    public void setVerificationNote(String verificationNote) { this.verificationNote = verificationNote; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getAssignedNgo() { return assignedNgo; }
    public void setAssignedNgo(String assignedNgo) { this.assignedNgo = assignedNgo; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public LocalDateTime getResolvedAt() { return resolvedAt; }
    public void setResolvedAt(LocalDateTime resolvedAt) { this.resolvedAt = resolvedAt; }
}