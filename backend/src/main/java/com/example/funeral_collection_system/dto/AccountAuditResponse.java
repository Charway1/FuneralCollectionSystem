package com.example.funeral_collection_system.dto;

import java.time.Instant;

public record AccountAuditResponse(String actorUsername, Integer subjectUserId, String subjectUsername,
                                   String action, Instant happenedAt) { }
