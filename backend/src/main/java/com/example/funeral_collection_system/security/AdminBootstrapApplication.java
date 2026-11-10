package com.example.funeral_collection_system.security;

import com.example.funeral_collection_system.FuneralCollectionSystemApp;
import org.springframework.boot.WebApplicationType;
import org.springframework.boot.builder.SpringApplicationBuilder;

/** Runs the guarded first-admin bootstrap without starting an HTTP server. */
public final class AdminBootstrapApplication {

    private AdminBootstrapApplication() {
    }

    public static void main(String[] args) {
        new SpringApplicationBuilder(FuneralCollectionSystemApp.class)
                .profiles("bootstrap-admin")
                .web(WebApplicationType.NONE)
                .run(args)
                .close();
    }
}
