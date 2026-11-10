package com.example.funeral_collection_system.dto;

import java.time.LocalDate;

public record FuneralFinancialOption(
        Integer funeralId,
        String deceasedName,
        LocalDate funeralDate,
        String status) {
}
