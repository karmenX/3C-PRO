package com.threecpro.backend.developer;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

import java.time.LocalDateTime;
import java.time.ZoneOffset;

@Entity
@Table(name = "DEVELOPER")
public class Developer {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "user_id")
    private Integer userId;

    @Column(name = "user_expertise_level", nullable = false, length = 20)
    private String userExpertiseLevel;

    @Column(name = "extension_version", length = 20)
    private String extensionVersion;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    public Developer() {
    }

    public Developer(String userExpertiseLevel, String extensionVersion) {
        this.userExpertiseLevel = userExpertiseLevel;
        this.extensionVersion = extensionVersion;
    }

    @PrePersist
    void prePersist() {
        if (this.createdAt == null) {
            this.createdAt = LocalDateTime.now(ZoneOffset.UTC);
        }
    }

    public Integer getUserId() {
        return userId;
    }

    public String getUserExpertiseLevel() {
        return userExpertiseLevel;
    }

    public void setUserExpertiseLevel(String userExpertiseLevel) {
        this.userExpertiseLevel = userExpertiseLevel;
    }

    public String getExtensionVersion() {
        return extensionVersion;
    }

    public void setExtensionVersion(String extensionVersion) {
        this.extensionVersion = extensionVersion;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
}
