package com.example.funeral_collection_system.service;

import com.example.funeral_collection_system.model.Payout;
import com.example.funeral_collection_system.repository.PayoutRepository;
import org.springframework.stereotype.Service;
import org.springframework.security.access.prepost.PreAuthorize;

import java.util.List;
import java.util.Optional;

@Service
public class PayoutService {

    private final PayoutRepository payoutRepository;

    public PayoutService(PayoutRepository payoutRepository) {
        this.payoutRepository = payoutRepository;
    }

    // GET ALL
    @PreAuthorize("hasAnyRole('ADMIN', 'TREASURER')")
    public List<Payout> getAllPayouts() {
        return payoutRepository.findAll();
    }

    // GET BY ID
    @PreAuthorize("hasAnyRole('ADMIN', 'TREASURER')")
    public Optional<Payout> getPayoutById(Integer id) {
        return payoutRepository.findById(id);
    }

    // CREATE
    @PreAuthorize("hasRole('ADMIN')")
    public Payout savePayout(Payout payout) {
        return payoutRepository.save(payout);
    }

    // UPDATE
    @PreAuthorize("hasRole('ADMIN')")
    public Payout updatePayout(Integer id, Payout payoutDetails) {

        Payout payout = payoutRepository.findById(id)
                .orElseThrow(() ->
                        new RuntimeException("Payout not found"));

        payout.setFuneral(payoutDetails.getFuneral());
        payout.setAmount(payoutDetails.getAmount());
        payout.setRecipientName(payoutDetails.getRecipientName());
        payout.setPayoutDate(payoutDetails.getPayoutDate());

        return payoutRepository.save(payout);
    }

    // DELETE
    @PreAuthorize("hasRole('ADMIN')")
    public void deletePayout(Integer id) {
        payoutRepository.deleteById(id);
    }
}
