package com.example.funeral_collection_system.service;

import com.example.funeral_collection_system.model.FundCollection;
import com.example.funeral_collection_system.repository.FundCollectionRepository;
import org.springframework.stereotype.Service;
import org.springframework.security.access.prepost.PreAuthorize;

import java.util.List;
import java.util.Optional;

@Service
public class FundCollectionService {

    private final FundCollectionRepository repository;

    public FundCollectionService(FundCollectionRepository repository) {
        this.repository = repository;
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'TREASURER')")
    public List<FundCollection> getAllFunds() {
        return repository.findAll();
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'TREASURER')")
    public Optional<FundCollection> getFundById(Integer id) {
        return repository.findById(id);
    }

    @PreAuthorize("hasRole('ADMIN')")
    public FundCollection saveFund(FundCollection fund) {
        return repository.save(fund);
    }

    @PreAuthorize("hasRole('ADMIN')")
    public FundCollection updateFund(Integer id, FundCollection details) {

        FundCollection fund = repository.findById(id)
                .orElseThrow(() -> new RuntimeException("Fund not found"));

        fund.setFuneralId(details.getFuneralId());
        fund.setTotalAmount(details.getTotalAmount());
        fund.setTargetAmount(details.getTargetAmount());
        fund.setCollectedDate(details.getCollectedDate());

        return repository.save(fund);
    }

    @PreAuthorize("hasRole('ADMIN')")
    public void deleteFund(Integer id) {
        repository.deleteById(id);
    }
}
