package com.tonnom.user_teams.user_teams.controller;

import com.tonnom.user_teams.user_teams.Team;
import com.tonnom.user_teams.user_teams.User;
import com.tonnom.user_teams.user_teams.repository.TeamRepository;
import com.tonnom.user_teams.user_teams.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/teams")
public class TeamController {

    @Autowired
    private TeamRepository teamRepository;

    @Autowired
    private UserRepository userRepository;

    // GET /teams : retourne toutes les équipes
    @GetMapping
    public List<Team> getAllTeams() {
        return teamRepository.findAll();
    }

    // POST /teams : crée une équipe
    @PostMapping
    public Team createTeam(@RequestBody Team team) {
        return teamRepository.save(team);
    }

    // GET /teams/{id} : retourne une équipe par id
    @GetMapping("/{id}")
    public ResponseEntity<Team> getTeamById(@PathVariable Long id) {
        Optional<Team> team = teamRepository.findById(id);
        return team.map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    // PUT /teams/{id} : modifie une équipe par id
    @PutMapping("/{id}")
    public ResponseEntity<Team> updateTeam(@PathVariable Long id, @RequestBody Team teamDetails) {
        Optional<Team> teamOptional = teamRepository.findById(id);
        if (teamOptional.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        Team team = teamOptional.get();
        team.setName(teamDetails.getName());
        team.setSkills(teamDetails.getSkills());
        team.setWorkload(teamDetails.getWorkload());
        Team updatedTeam = teamRepository.save(team);
        return ResponseEntity.ok(updatedTeam);
    }

    // DELETE /teams/{id} : supprime une équipe par id
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteTeam(@PathVariable Long id) {
        if (!teamRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        for (User user : userRepository.findByTeam_Id(id)) {
            user.setTeam(null);
            userRepository.save(user);
        }
        teamRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}
