# ticketsIT — microservice Tickets IT

Service **Spring Boot** : gestion des tickets (CRUD, statut, assignation équipe, fonctionnalités **IA**). Persistance **H2** (fichier), sécurité **JWT** (Keycloak), enregistrement **Eureka**.

## Rôle

- API REST sous le préfixe **`/tickets`** (et sous-routes, ex. **`/tickets/ai`** pour l’IA).
- Intégration possible avec le service Users/Teams pour les assignations (via la gateway).

## Configuration

| Propriété | Valeur |
|-----------|--------|
| `spring.application.name` | **`TICKETSIT`** (doit correspondre au `lb://TICKETSIT` de la gateway) |
| Port HTTP | **8081** |
| Base de données | H2 fichier `./data/ticketsdb` |
| Console H2 | `/h2-console` |
| Eureka | `http://localhost:8761/eureka/` |
| Config Server | `optional:configserver:http://localhost:8889` |
| Issuer JWT | `http://localhost:8180/realms/JobBoardKeycloack` |

Fichier : `src/main/resources/application.properties`.

## Contrôleurs (aperçu)

- `TicketController` — `/tickets` (dont mises à jour statut / équipe).
- `TicketAiController` — `/tickets/ai`.

## Prérequis

- JDK **17**
- **Eureka** (et idéalement **Config Server**) démarrés avant ou peu après ce service.

## Lancement

```powershell
cd ProjetMicro\ticketsIT
.\mvnw.cmd spring-boot:run
```

Accès direct (sans gateway) : **http://localhost:8081/tickets**

## Tests

```powershell
.\mvnw.cmd test
```

## Voir aussi

- [README racine du dépôt](../../README.md)
- Gateway : [../gateway-service/README.md](../gateway-service/README.md)
