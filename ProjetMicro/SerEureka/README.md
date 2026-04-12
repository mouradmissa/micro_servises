# SerEureka — serveur de découverte (Netflix Eureka)

Service **Spring Cloud Netflix Eureka** : registre des instances pour le load balancing et la résolution `lb://...` côté **Gateway**.

## Rôle

- Enregistrement des microservices (**TICKETSIT**, **USERS-TEAMS-SERVICE**, **config-server**, **gateway-service**, etc.).
- Tableau de bord : instances, statut UP/DOWN.

## Configuration

| Propriété | Valeur |
|-----------|--------|
| `spring.application.name` | `SerEureka` |
| Port HTTP | **8761** |
| S’enregistre lui-même dans Eureka | non (`register-with-eureka=false`) |

Fichier : `src/main/resources/application.properties`.

## Prérequis

- JDK **17**

## Lancement

```powershell
cd ProjetMicro\SerEureka
.\mvnw.cmd spring-boot:run
```

Console : **http://localhost:8761**

## Ordre de démarrage

Démarrer **avant** les clients qui s’y enregistrent (config-server, microservices, gateway). Le script `ProjetMicro/scripts/start-all.ps1` respecte cet ordre.

## Voir aussi

- [README racine du dépôt](../../README.md)
