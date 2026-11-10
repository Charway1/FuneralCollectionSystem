package com.example.funeral_collection_system.controller;

import com.example.funeral_collection_system.model.Payout;
import com.example.funeral_collection_system.dto.PayoutResponse;
import com.example.funeral_collection_system.service.PayoutService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/payouts")
@CrossOrigin(origins = "http://localhost:5173")
public class PayoutController {

    private final PayoutService payoutService;

    public PayoutController(PayoutService payoutService) {
        this.payoutService = payoutService;
    }

    @GetMapping
    public List<PayoutResponse> getAll() {
        return payoutService.getAllPayouts().stream().map(this::toResponse).toList();
    }

    @GetMapping("/{id}")
    public ResponseEntity<PayoutResponse> getById(@PathVariable Integer id) {
        return payoutService.getPayoutById(id)
                .map(payout -> ResponseEntity.ok(toResponse(payout)))
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public PayoutResponse create(@RequestBody Payout payout) {
        return toResponse(payoutService.savePayout(payout));
    }

    @PutMapping("/{id}")
    public ResponseEntity<PayoutResponse> update(@PathVariable Integer id, @RequestBody Payout payout) {
        try {
            Payout updated = payoutService.updatePayout(id, payout);
            return ResponseEntity.ok(toResponse(updated));
        } catch (RuntimeException ex) {
            return ResponseEntity.notFound().build();
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Integer id) {
        payoutService.deletePayout(id);
        return ResponseEntity.noContent().build();
    }

    private PayoutResponse toResponse(Payout payout) {
        return new PayoutResponse(payout.getPayoutId(),
                payout.getFuneral() == null ? null : payout.getFuneral().getFuneralId(),
                payout.getFuneral() == null ? null : payout.getFuneral().getDeceasedName(),
                payout.getAmount(), payout.getRecipientName(), payout.getPayoutDate());
    }
}
