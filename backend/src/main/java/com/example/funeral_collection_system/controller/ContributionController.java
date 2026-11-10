package com.example.funeral_collection_system.controller;

import com.example.funeral_collection_system.model.Contribution;
import com.example.funeral_collection_system.dto.ContributionResponse;
import com.example.funeral_collection_system.service.ContributionService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/api/contributions")
@CrossOrigin(origins = "http://localhost:5173")
public class ContributionController {

    private final ContributionService contributionService;

    public ContributionController(ContributionService contributionService) {
        this.contributionService = contributionService;
    }

    @GetMapping
    public List<ContributionResponse> getAllContributions() {
        return contributionService.getAllContributions();
    }

    @GetMapping("/{id}")
    public Optional<ContributionResponse> getContributionById(@PathVariable Integer id) {
        return contributionService.getContributionById(id);
    }

    @PostMapping
    public ContributionResponse createContribution(@Valid @RequestBody Contribution contribution) {
        return contributionService.saveContribution(contribution);
    }

    @PutMapping("/{id}")
    public ContributionResponse updateContribution(
            @PathVariable Integer id,
            @Valid @RequestBody Contribution contribution) {

        return contributionService.updateContribution(id, contribution);
    }

    @DeleteMapping("/{id}")
    public String deleteContribution(@PathVariable Integer id) {

        contributionService.deleteContribution(id);

        return "Contribution deleted successfully";
    }
}
