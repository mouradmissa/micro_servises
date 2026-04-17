package com.tonnom.user_teams.user_teams.dto;

import com.fasterxml.jackson.annotation.JsonProperty;

/**
 * Corps attendu par {@code POST /notify/ticket-assigned} sur TIKNOTIF-SERVICE.
 */
public class TicketAssignedNotificationRequest {

    @JsonProperty("toEmail")
    private String toEmail;

    @JsonProperty("ticketId")
    private Integer ticketId;

    @JsonProperty("titre")
    private String titre;

    @JsonProperty("description")
    private String description;

    public TicketAssignedNotificationRequest() {}

    public TicketAssignedNotificationRequest(String toEmail, Integer ticketId, String titre, String description) {
        this.toEmail = toEmail;
        this.ticketId = ticketId;
        this.titre = titre;
        this.description = description;
    }

    public String getToEmail() {
        return toEmail;
    }

    public void setToEmail(String toEmail) {
        this.toEmail = toEmail;
    }

    public Integer getTicketId() {
        return ticketId;
    }

    public void setTicketId(Integer ticketId) {
        this.ticketId = ticketId;
    }

    public String getTitre() {
        return titre;
    }

    public void setTitre(String titre) {
        this.titre = titre;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }
}
