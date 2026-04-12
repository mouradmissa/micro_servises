# user_tems (USERS-TEAMS-SERVICE) — microservice Utilisateurs & Équipes

Service **Spring Boot** : API **utilisateurs**, **équipes** et opérations liées aux tickets côté équipes. Base **H2** en mémoire, **JWT** (Keycloak), **Eureka**, **Config Server**.

## Rôle

- Exposer les ressources sous **`/users`**, **`/teams`**, **`/teams/ops`** (ex. mise à jour de statut ticket côté ops).
- Nom d’application Eureka : **`USERS-TEAMS-SERVICE`** — doit correspondre au `lb://USERS-TEAMS-SERVICE` de la **gateway** dans `ProjetMicro`.

## Configuration

| Propriété | Valeur |
|-----------|--------|
| `spring.application.name` | **`USERS-TEAMS-SERVICE`** |
| Port HTTP | **8082** |
| Base de données | H2 en mémoire (`userteamsdb`) — voir commentaires dans `application.properties` pour une variante fichier |
| Console H2 | `/h2-console` |
| Eureka | `http://localhost:8761/eureka/` |
| Config Server | `optional:configserver:http://localhost:8889` (aligné sur **ProjetMicro/config-server**) |
| Issuer JWT | `http://localhost:8180/realms/JobBoardKeycloack` |

Fichier : `src/main/resources/application.properties`.

## Contrôleurs (aperçu)

- `UserController` — `/users`
- `TeamController` — `/teams`
- `TicketAssignmentController` — `/teams/ops`

## Prérequis

- JDK **17**
- **Eureka** sur **8761** ; **Config Server** sur **8889** si vous utilisez l’import config (mode optionnel).
- **Keycloak** sur **8180** pour les endpoints sécurisés.

## Lancement

```powershell
cd projetMicroteamuser\user_tems
.\mvnw.cmd spring-boot:run
```

Accès direct : **http://localhost:8082/users**, **http://localhost:8082/teams**

Via la gateway (`ProjetMicro`) : **http://localhost:8888/api/users**, **http://localhost:8888/api/teams**, etc.

## Voir aussi

- [README du dossier projetMicroteamuser](../README.md)
- [README racine du dépôt](../../README.md)
