package com.example.funeral_collection_system.controller;

import com.example.funeral_collection_system.model.Funeral;
import com.example.funeral_collection_system.dto.FuneralFinancialOption;
import com.example.funeral_collection_system.service.FuneralService;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/api/funerals")
@CrossOrigin(origins = "http://localhost:5173")
public class FuneralController {

    private final FuneralService funeralService;

    public FuneralController(FuneralService funeralService) {
        this.funeralService = funeralService;
    }

    @GetMapping
    public List<Funeral> getAllFunerals() {
        return funeralService.getAllFunerals();
    }

    @GetMapping("/financial-options")
    public List<FuneralFinancialOption> getFinancialOptions() {
        return funeralService.getFinancialOptions();
    }

    @GetMapping("/{id}")
    public Optional<Funeral> getFuneralById(@PathVariable Integer id) {
        return funeralService.getFuneralById(id);
    }

    @PostMapping
    public Funeral createFuneral(@RequestBody Funeral funeral) {
        return funeralService.saveFuneral(funeral);
    }

    @PutMapping("/{id}")
    public Funeral updateFuneral(
            @PathVariable Integer id,
            @RequestBody Funeral funeral) {

        return funeralService.updateFuneral(id, funeral);
    }

    @DeleteMapping("/{id}")
    public String deleteFuneral(@PathVariable Integer id) {

        funeralService.deleteFuneral(id);

        return "Funeral deleted successfully";
    }
}
