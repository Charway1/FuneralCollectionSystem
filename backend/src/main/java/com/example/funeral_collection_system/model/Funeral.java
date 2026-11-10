package com.example.funeral_collection_system.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;

@Entity
@Table(name = "funeral")
public class Funeral {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "funeral_id")
    private Integer funeralId;

    @NotBlank(message = "Deceased name is required")
    @Column(name = "deceased_name")
    private String deceasedName;

    @NotBlank(message = "Family contact is required")
    @Column(name = "family_contact")
    private String familyContact;

    @NotBlank(message = "Location is required")
    @Column(name = "location")
    private String location;

    @Column(name = "announcement_date")
    private LocalDate announcementDate;

    @NotNull(message = "Funeral date is required")
    @Column(name = "funeral_date")
    private LocalDate funeralDate;

    @Column(name = "status")
    private String status;

    public Funeral() {
    }

    public Integer getFuneralId() {
        return funeralId;
    }

    public void setFuneralId(Integer funeralId) {
        this.funeralId = funeralId;
    }

    public String getDeceasedName() {
        return deceasedName;
    }

    public void setDeceasedName(String deceasedName) {
        this.deceasedName = deceasedName;
    }

    public String getFamilyContact() {
        return familyContact;
    }

    public void setFamilyContact(String familyContact) {
        this.familyContact = familyContact;
    }

    public String getLocation() {
        return location;
    }

    public void setLocation(String location) {
        this.location = location;
    }

    public LocalDate getAnnouncementDate() {
        return announcementDate;
    }

    public void setAnnouncementDate(LocalDate announcementDate) {
        this.announcementDate = announcementDate;
    }

    public LocalDate getFuneralDate() {
        return funeralDate;
    }

    public void setFuneralDate(LocalDate funeralDate) {
        this.funeralDate = funeralDate;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

}