package com.example.funeral_collection_system.repository;

import com.example.funeral_collection_system.model.Announcement;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AnnouncementRepository
        extends JpaRepository<Announcement, Integer> {
}