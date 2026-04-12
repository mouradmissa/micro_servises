package com.tonnom.user_teams.user_teams.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import com.tonnom.user_teams.user_teams.Team;

public interface TeamRepository extends JpaRepository<Team, Long> {
}