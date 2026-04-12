package com.tonnom.tickets.tickets;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc(addFilters = false)
@ActiveProfiles("test")
@Transactional
class TicketAssignmentIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void assignTeamThenUser_updatesTicketAndSyncsAssignee() throws Exception {
        String createBody = """
                {
                  "title": "Test assign",
                  "description": "Description pour test assignation",
                  "priority": "MOYENNE",
                  "status": "OPEN"
                }
                """;

        MvcResult created = mockMvc.perform(post("/tickets")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(createBody))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").exists())
                .andReturn();

        JsonNode ticket = objectMapper.readTree(created.getResponse().getContentAsString());
        int id = ticket.get("id").asInt();

        mockMvc.perform(post("/tickets/{id}/assign-team/{teamId}", id, "42"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.teamId").value("42"));

        String assignUserBody = """
                {"assignedUserId":"7","assignedUserName":"Alice Test"}
                """;

        mockMvc.perform(post("/tickets/{id}/assign-user", id)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(assignUserBody))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.assignedUserId").value("7"))
                .andExpect(jsonPath("$.assignedUserName").value("Alice Test"))
                .andExpect(jsonPath("$.assignee").value("Alice Test"));

        mockMvc.perform(get("/tickets/{id}", id))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.teamId").value("42"))
                .andExpect(jsonPath("$.assignee").value("Alice Test"));
    }

    @Test
    void assignTeam_viaPutJsonBody_setsTeamId() throws Exception {
        String createBody = """
                {
                  "title": "Team PUT",
                  "description": "Description assignation equipe",
                  "priority": "MOYENNE",
                  "status": "OPEN"
                }
                """;

        MvcResult created = mockMvc.perform(post("/tickets")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(createBody))
                .andExpect(status().isOk())
                .andReturn();

        int id = objectMapper.readTree(created.getResponse().getContentAsString()).get("id").asInt();

        mockMvc.perform(put("/tickets/{id}/team", id)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"teamId\":\"55\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.teamId").value("55"));
    }

    @Test
    void assignTeam_putEmptyBody_returns400() throws Exception {
        String createBody = """
                {
                  "title": "Bad team",
                  "description": "Description",
                  "priority": "BASSE",
                  "status": "OPEN"
                }
                """;

        MvcResult created = mockMvc.perform(post("/tickets")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(createBody))
                .andExpect(status().isOk())
                .andReturn();

        int id = objectMapper.readTree(created.getResponse().getContentAsString()).get("id").asInt();

        mockMvc.perform(put("/tickets/{id}/team", id)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void assignUser_withoutName_usesUserIdAsAssigneeDisplay() throws Exception {
        String createBody = """
                {
                  "title": "Sans nom",
                  "description": "Description",
                  "priority": "BASSE",
                  "status": "OPEN"
                }
                """;

        MvcResult created = mockMvc.perform(post("/tickets")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(createBody))
                .andExpect(status().isOk())
                .andReturn();

        int id = objectMapper.readTree(created.getResponse().getContentAsString()).get("id").asInt();

        String body = """
                {"assignedUserId":"99","assignedUserName":""}
                """;

        mockMvc.perform(post("/tickets/{id}/assign-user", id)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.assignee").value("99"));
    }

    @Test
    void assignUser_missingUserId_returns400() throws Exception {
        String createBody = """
                {
                  "title": "Bad assign",
                  "description": "Description",
                  "priority": "BASSE",
                  "status": "OPEN"
                }
                """;

        MvcResult created = mockMvc.perform(post("/tickets")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(createBody))
                .andExpect(status().isOk())
                .andReturn();

        int id = objectMapper.readTree(created.getResponse().getContentAsString()).get("id").asInt();

        mockMvc.perform(post("/tickets/{id}/assign-user", id)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest());
    }
}
