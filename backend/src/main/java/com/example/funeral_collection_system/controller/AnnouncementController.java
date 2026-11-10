package com.example.funeral_collection_system.controller;

import com.example.funeral_collection_system.model.Announcement;
import com.example.funeral_collection_system.service.AnnouncementService;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/api/announcements")
@CrossOrigin(origins = "http://localhost:5173")
public class AnnouncementController {

    private final AnnouncementService announcementService;

    public AnnouncementController(
            AnnouncementService announcementService) {

        this.announcementService = announcementService;
    }

    // GET ALL ANNOUNCEMENTS
    @GetMapping
    public List<Announcement> getAllAnnouncements() {
        return announcementService.getAllAnnouncements();
    }

    // GET ANNOUNCEMENT BY ID
    @GetMapping("/{id}")
    public Optional<Announcement> getAnnouncementById(
            @PathVariable Integer id) {

        return announcementService.getAnnouncementById(id);
    }

    // CREATE ANNOUNCEMENT
    @PostMapping
    public Announcement createAnnouncement(
            @RequestBody Announcement announcement) {

        return announcementService.saveAnnouncement(announcement);
    }

    // UPDATE ANNOUNCEMENT
    @PutMapping("/{id}")
    public Announcement updateAnnouncement(
            @PathVariable Integer id,
            @RequestBody Announcement announcement) {

        return announcementService.updateAnnouncement(id,
                announcement);
    }

    // DELETE ANNOUNCEMENT
    @DeleteMapping("/{id}")
    public String deleteAnnouncement(
            @PathVariable Integer id) {

        announcementService.deleteAnnouncement(id);

        return "Announcement deleted successfully";
    }
}
