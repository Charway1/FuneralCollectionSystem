package com.example.funeral_collection_system.model;

import jakarta.persistence.*;
import java.time.LocalDate;

@Entity
@Table(name = "announcement")
public class Announcement {

    @Id
    @Column(name = "announcement_id")
    private Integer announcementId;

    private String title;

    private String message;

    @Column(name = "created_date")
    private LocalDate createdDate;

    public Announcement() {
    }

    public Integer getAnnouncementId() {
        return announcementId;
    }

    public void setAnnouncementId(Integer announcementId) {
        this.announcementId = announcementId;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }

    public LocalDate getCreatedDate() {
        return createdDate;
    }

    public void setCreatedDate(LocalDate createdDate) {
        this.createdDate = createdDate;
    }

}