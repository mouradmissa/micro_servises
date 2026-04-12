package com.tonnom.user_teams.user_teams.repository;

import com.tonnom.user_teams.user_teams.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface UserRepository extends JpaRepository<User, Long> {

    List<User> findByTeam_Id(Long teamId);
}