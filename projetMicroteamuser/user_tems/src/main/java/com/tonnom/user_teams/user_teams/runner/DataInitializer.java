package com.tonnom.user_teams.user_teams.runner;

import com.tonnom.user_teams.user_teams.User;
import com.tonnom.user_teams.user_teams.Team;
import com.tonnom.user_teams.user_teams.repository.UserRepository;
import com.tonnom.user_teams.user_teams.repository.TeamRepository;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;
import org.springframework.beans.factory.annotation.Autowired;

import java.util.Arrays;

@Component
public class DataInitializer implements ApplicationRunner {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private TeamRepository teamRepository;

    @Override
    public void run(ApplicationArguments args) {

        // Création des Teams
        Team t1 = new Team();
        t1.setName("Network Team");
        t1.setSkills(Arrays.asList("NETWORK", "SECURITY"));
        t1.setWorkload(2);

        Team t2 = new Team();
        t2.setName("Support Team");
        t2.setSkills(Arrays.asList("SUPPORT", "HELPDESK"));
        t2.setWorkload(3);

        teamRepository.save(t1);
        teamRepository.save(t2);

        // Création des Users
        User u1 = new User();
        u1.setName("Alice");
        u1.setEmail("alice@email.com");
        u1.setRole("AGENT");
        u1.setSkills(Arrays.asList("NETWORK"));
        u1.setTeam(t1); // <-- on assigne l'objet Team directement

        User u2 = new User();
        u2.setName("Bob");
        u2.setEmail("bob@email.com");
        u2.setRole("MANAGER");
        u2.setSkills(Arrays.asList("NETWORK", "SECURITY"));
        u2.setTeam(t1); // <-- pareil ici

        User u3 = new User();
        u3.setName("Carol");
        u3.setEmail("carol@email.com");
        u3.setRole("AGENT");
        u3.setSkills(Arrays.asList("SUPPORT"));
        u3.setTeam(t2); // <-- et ici

        userRepository.save(u1);
        userRepository.save(u2);
        userRepository.save(u3);

        System.out.println("Teams insérées : " + teamRepository.count());
        System.out.println("Users insérés : " + userRepository.count());
    }
}