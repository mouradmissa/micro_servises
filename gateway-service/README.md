# gateway-service — Spring Cloud Gateway

**API Gateway** : point d’entrée unique pour le front et les clients HTTP ; routage vers les microservices via **Eureka** (`lb://...`), CORS, sécurité **JWT** (resource server OAuth2).

## Rôle

- Router le trafic vers **TICKETSIT** et **USERS-TEAMS-SERVICE**.
- Préfixes **`/api/...`** avec **StripPrefix** pour correspondre aux contrôleurs downstream (`/tickets`, `/users`, `/teams`).

## Configuration

| Propriété | Valeur |
|-----------|--------|
| `spring.application.name` | `gateway-service` |
| Port HTTP | **8888** |
| Eureka | `http://localhost:8761/eureka/` |
| Config Server (optionnel) | `http://localhost:8889` |
| Issuer JWT | `http://localhost:8180/realms/JobBoardKeycloack` |

Fichier principal : `src/main/resources/application.properties`  
Sécurité : `.../config/SecurityConfig.java`

## Routes principales (aperçu)

| Préfixe entrant | Service cible |
|-----------------|---------------|
| `/api/tickets`, `/api/tickets/**` | `lb://TICKETSIT` (strip `/api`) |
| `/api/users`, `/api/users/**` | `lb://USERS-TEAMS-SERVICE` |
| `/api/teams`, `/api/teams/**` | `lb://USERS-TEAMS-SERVICE` |
| `/tickets`, `/tickets/**` | `lb://TICKETSIT` |
| `/users`, `/users/**` | `lb://USERS-TEAMS-SERVICE` |
| `/teams`, `/teams/**` | `lb://USERS-TEAMS-SERVICE` |

Les noms Eureka des services downstream doivent correspondre exactement à **`TICKETSIT`** et **`USERS-TEAMS-SERVICE`**.

## Prérequis

- JDK **17**
- **Eureka**, **TICKETSIT**, **USERS-TEAMS-SERVICE** démarrés (ou la gateway démarre mais les routes échouent tant que les instances ne sont pas UP).
- **Keycloak** sur **8180** si vous appelez des endpoints protégés avec un JWT.

## Lancement

```powershell
cd ProjetMicro\gateway-service
.\mvnw.cmd spring-boot:run
```

## Voir aussi

- [README racine du dépôt](../../README.md)
