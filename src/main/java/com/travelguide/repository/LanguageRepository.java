package com.travelguide.repository;

import com.travelguide.entity.Language;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface LanguageRepository extends JpaRepository<Language, Long> {

    List<Language> findByActiveTrueOrderByOrderIndexAsc();

    List<Language> findAllByOrderByOrderIndexAsc();

    Optional<Language> findByCode(String code);

    boolean existsByCode(String code);
}