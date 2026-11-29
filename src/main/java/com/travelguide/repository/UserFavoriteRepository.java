package com.travelguide.repository;

import com.travelguide.entity.UserFavorite;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface UserFavoriteRepository extends JpaRepository<UserFavorite, Long> {

    List<UserFavorite> findByUserIdOrderByCreatedAtDesc(Long userId);

    Optional<UserFavorite> findByUserIdAndPoiId(Long userId, Long poiId);

    boolean existsByUserIdAndPoiId(Long userId, Long poiId);

    @Query("SELECT f.poiId FROM UserFavorite f WHERE f.userId = :userId")
    List<Long> findPoiIdsByUserId(@Param("userId") Long userId);

    void deleteByUserIdAndPoiId(Long userId, Long poiId);
}