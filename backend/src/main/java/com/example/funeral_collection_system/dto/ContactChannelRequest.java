package com.example.funeral_collection_system.dto;

import com.example.funeral_collection_system.model.AuthChallengeChannel;
import jakarta.validation.constraints.NotNull;

public record ContactChannelRequest(@NotNull AuthChallengeChannel channel) { }
