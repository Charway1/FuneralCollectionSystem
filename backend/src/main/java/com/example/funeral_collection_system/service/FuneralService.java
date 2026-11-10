package com.example.funeral_collection_system.service;

import com.example.funeral_collection_system.model.Funeral;
import com.example.funeral_collection_system.dto.FuneralFinancialOption;
import com.example.funeral_collection_system.repository.FuneralRepository;
import org.springframework.stereotype.Service;
import org.springframework.security.access.prepost.PreAuthorize;

import java.util.List;
import java.util.Optional;

@Service
public class FuneralService {

    private final FuneralRepository funeralRepository;

    public FuneralService(FuneralRepository funeralRepository) {
        this.funeralRepository = funeralRepository;
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'SECRETARY')")
    public List<Funeral> getAllFunerals() {
        return funeralRepository.findAll();
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'SECRETARY')")
    public Optional<Funeral> getFuneralById(Integer id) {
        return funeralRepository.findById(id);
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'TREASURER')")
    public List<FuneralFinancialOption> getFinancialOptions() {
        return funeralRepository.findAll().stream()
                .map(funeral -> new FuneralFinancialOption(funeral.getFuneralId(), funeral.getDeceasedName(),
                        funeral.getFuneralDate(), funeral.getStatus()))
                .toList();
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'SECRETARY')")
    public Funeral saveFuneral(Funeral funeral) {
        return funeralRepository.save(funeral);
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'SECRETARY')")
    public Funeral updateFuneral(Integer id, Funeral funeralDetails) {

        Funeral funeral = funeralRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Funeral not found"));

        funeral.setDeceasedName(funeralDetails.getDeceasedName());
        funeral.setFamilyContact(funeralDetails.getFamilyContact());
        funeral.setLocation(funeralDetails.getLocation());
        funeral.setAnnouncementDate(funeralDetails.getAnnouncementDate());
        funeral.setFuneralDate(funeralDetails.getFuneralDate());
        funeral.setStatus(funeralDetails.getStatus());

        return funeralRepository.save(funeral);
    }

    @PreAuthorize("hasRole('ADMIN')")
    public void deleteFuneral(Integer id) {
        funeralRepository.deleteById(id);
    }
}
