package com.example.demo.Repository;

import com.example.demo.model.Sale;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public interface SaleRepository extends JpaRepository<Sale, Long> {
    
    List<Sale> findBySaleDateBetween(LocalDateTime start, LocalDateTime end);
    
    @Query("SELECT s FROM Sale s WHERE DATE(s.saleDate) = :date")
    List<Sale> findBySaleDate(@Param("date") LocalDate date);
    
    @Query("SELECT s FROM Sale s WHERE DATE(s.saleDate) BETWEEN :startDate AND :endDate ORDER BY s.saleDate DESC")
    List<Sale> findSalesByDateRange(@Param("startDate") LocalDate startDate, @Param("endDate") LocalDate endDate);
}



