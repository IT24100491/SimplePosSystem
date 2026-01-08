package com.example.demo.controller;

import com.example.demo.Repository.SaleRepository;
import com.example.demo.model.Sale;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;

@RestController
@RequestMapping("/api/sales")
@CrossOrigin(origins = "http://localhost:3000")
public class SaleController {

    private final SaleRepository saleRepository;

    public SaleController(SaleRepository saleRepository) {
        this.saleRepository = saleRepository;
    }

    // Save a new sale
    @PostMapping
    public ResponseEntity<Sale> createSale(@RequestBody Sale sale) {
        if (sale.getSaleDate() == null) {
            sale.setSaleDate(LocalDateTime.now());
        }
        Sale saved = saleRepository.save(sale);
        return ResponseEntity.ok(saved);
    }

    // Get all sales
    @GetMapping
    public List<Sale> getAllSales() {
        return saleRepository.findAll();
    }

    // Get sales by date range
    @GetMapping("/range")
    public List<Sale> getSalesByDateRange(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        return saleRepository.findSalesByDateRange(startDate, endDate);
    }

    // Get sales for a specific date
    @GetMapping("/date")
    public List<Sale> getSalesByDate(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return saleRepository.findBySaleDate(date);
    }

    // Get sales summary (total revenue, count, etc.)
    @GetMapping("/summary")
    public ResponseEntity<SalesSummary> getSalesSummary(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        
        List<Sale> sales;
        if (startDate != null && endDate != null) {
            sales = saleRepository.findSalesByDateRange(startDate, endDate);
        } else if (startDate != null) {
            sales = saleRepository.findSalesByDateRange(startDate, LocalDate.now());
        } else {
            sales = saleRepository.findAll();
        }

        double totalRevenue = sales.stream().mapToDouble(Sale::getTotal).sum();
        long totalSales = sales.size();
        double totalTax = sales.stream().mapToDouble(Sale::getTax).sum();
        double totalSubtotal = sales.stream().mapToDouble(Sale::getSubtotal).sum();

        SalesSummary summary = new SalesSummary();
        summary.setTotalRevenue(totalRevenue);
        summary.setTotalSales(totalSales);
        summary.setTotalTax(totalTax);
        summary.setTotalSubtotal(totalSubtotal);
        summary.setSalesCount(sales.size());

        return ResponseEntity.ok(summary);
    }

    // Inner class for summary
    public static class SalesSummary {
        private double totalRevenue;
        private long totalSales;
        private double totalTax;
        private double totalSubtotal;
        private int salesCount;

        // Getters and Setters
        public double getTotalRevenue() {
            return totalRevenue;
        }

        public void setTotalRevenue(double totalRevenue) {
            this.totalRevenue = totalRevenue;
        }

        public long getTotalSales() {
            return totalSales;
        }

        public void setTotalSales(long totalSales) {
            this.totalSales = totalSales;
        }

        public double getTotalTax() {
            return totalTax;
        }

        public void setTotalTax(double totalTax) {
            this.totalTax = totalTax;
        }

        public double getTotalSubtotal() {
            return totalSubtotal;
        }

        public void setTotalSubtotal(double totalSubtotal) {
            this.totalSubtotal = totalSubtotal;
        }

        public int getSalesCount() {
            return salesCount;
        }

        public void setSalesCount(int salesCount) {
            this.salesCount = salesCount;
        }
    }
}



