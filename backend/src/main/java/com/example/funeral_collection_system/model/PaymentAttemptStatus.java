package com.example.funeral_collection_system.model;

/** Provider-neutral lifecycle for one attempt to collect a contribution. */
public enum PaymentAttemptStatus {
    INITIATED,
    PENDING,
    UNKNOWN,
    SUCCESSFUL,
    FAILED,
    CANCELLED
}
