package com.example.funeral_collection_system.controller;

import com.example.funeral_collection_system.model.FundCollection;
import com.example.funeral_collection_system.service.FundCollectionService;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/api/funds")
@CrossOrigin(origins = "http://localhost:5173")
public class FundCollectionController {

    private final FundCollectionService service;

    public FundCollectionController(FundCollectionService service) {
        this.service = service;
    }

    @GetMapping
    public List<FundCollection> getAllFunds() {
        return service.getAllFunds();
    }

    @GetMapping("/{id}")
    public Optional<FundCollection> getFundById(@PathVariable Integer id) {
        return service.getFundById(id);
    }

    @PostMapping
    public FundCollection createFund(@RequestBody FundCollection fund) {
        return service.saveFund(fund);
    }

    @PutMapping("/{id}")
    public FundCollection updateFund(
            @PathVariable Integer id,
            @RequestBody FundCollection fund) {

        return service.updateFund(id, fund);
    }

    @DeleteMapping("/{id}")
    public String deleteFund(@PathVariable Integer id) {

        service.deleteFund(id);

        return "Fund deleted successfully";
    }
}
