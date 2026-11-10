package com.example.funeral_collection_system.service;

import com.example.funeral_collection_system.model.Announcement;
import com.example.funeral_collection_system.repository.AnnouncementRepository;
import org.springframework.stereotype.Service;
import org.springframework.security.access.prepost.PreAuthorize;

import java.util.List;
import java.util.Optional;

@Service
public class AnnouncementService {

    private final AnnouncementRepository announcementRepository;

    public AnnouncementService(AnnouncementRepository announcementRepository) {
        this.announcementRepository = announcementRepository;
    }

    // GET ALL
    @PreAuthorize("hasAnyRole('ADMIN', 'SECRETARY')")
    public List<Announcement> getAllAnnouncements() {
        return announcementRepository.findAll();
    }

    // GET BY ID
    @PreAuthorize("hasAnyRole('ADMIN', 'SECRETARY')")
    public Optional<Announcement> getAnnouncementById(Integer id) {
        return announcementRepository.findById(id);
    }

    // CREATE
    @PreAuthorize("hasAnyRole('ADMIN', 'SECRETARY')")
    public Announcement saveAnnouncement(Announcement announcement) {
        return announcementRepository.save(announcement);
    }

    // UPDATE
    @PreAuthorize("hasAnyRole('ADMIN', 'SECRETARY')")
    public Announcement updateAnnouncement(Integer id,
                                           Announcement announcementDetails) {

        Announcement announcement = announcementRepository.findById(id)
                .orElseThrow(() ->
                        new RuntimeException("Announcement not found"));

        announcement.setTitle(announcementDetails.getTitle());
        announcement.setMessage(announcementDetails.getMessage());
        announcement.setCreatedDate(
                announcementDetails.getCreatedDate());

        return announcementRepository.save(announcement);
    }

    // DELETE
    @PreAuthorize("hasAnyRole('ADMIN', 'SECRETARY')")
    public void deleteAnnouncement(Integer id) {
        announcementRepository.deleteById(id);
    }
}
