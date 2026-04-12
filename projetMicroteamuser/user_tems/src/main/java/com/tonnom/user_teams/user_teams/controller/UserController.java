package com.tonnom.user_teams.user_teams.controller;

import com.tonnom.user_teams.user_teams.Team;
import com.tonnom.user_teams.user_teams.User;
import com.tonnom.user_teams.user_teams.repository.TeamRepository;
import com.tonnom.user_teams.user_teams.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cloud.context.config.annotation.RefreshScope;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Optional;

@RefreshScope
@RestController
@RequestMapping("/users")
public class UserController {

    @Value("${welcome.message:Default Welcome}")
    private String welcomeMessage;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private TeamRepository teamRepository;

    @GetMapping("/welcome")
    public String welcome() {
        return welcomeMessage;
    }

    // GET /users : retourne tous les utilisateurs
    @GetMapping
    public List<User> getAllUsers() {
        return userRepository.findAll();
    }

    // POST /users : crée un utilisateur
    @PostMapping
    public User createUser(@RequestBody User user) {
        resolveTeamReference(user);
        return userRepository.save(user);
    }

    // GET /users/{id} : retourne un utilisateur par id
    @GetMapping("/{id}")
    public ResponseEntity<User> getUserById(@PathVariable Long id) {
        Optional<User> user = userRepository.findById(id);
        return user.map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    // PUT /users/{id} : modifie un utilisateur par id
    @PutMapping("/{id}")
    public ResponseEntity<User> updateUser(@PathVariable Long id, @RequestBody User userDetails) {
        Optional<User> userOptional = userRepository.findById(id);
        if (userOptional.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        User user = userOptional.get();
        user.setName(userDetails.getName());
        user.setEmail(userDetails.getEmail());
        user.setRole(userDetails.getRole());
        user.setSkills(userDetails.getSkills());
        if (userDetails.getTeam() != null && userDetails.getTeam().getId() != null) {
            Optional<Team> team = teamRepository.findById(userDetails.getTeam().getId());
            team.ifPresent(user::setTeam);
        } else {
            user.setTeam(null);
        }
        User updatedUser = userRepository.save(user);
        return ResponseEntity.ok(updatedUser);
    }

    // DELETE /users/{id} : supprime un utilisateur par id
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteUser(@PathVariable Long id) {
        if (!userRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        userRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    private void resolveTeamReference(User user) {
        if (user.getTeam() != null && user.getTeam().getId() != null) {
            teamRepository.findById(user.getTeam().getId()).ifPresent(user::setTeam);
        } else {
            user.setTeam(null);
        }
    }
}
