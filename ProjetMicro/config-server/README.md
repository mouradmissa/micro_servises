# config-server — Spring Cloud Config (profil native)

Serveur de configuration centralisée : expose des fichiers **`.properties`** stockés sous `classpath:/config` pour les applications qui importent le config server.

## Rôle

- Centraliser une partie de la configuration (routes gateway, paramètres partagés, etc.).
- S’enregistrer dans **Eureka** pour être découvrable si besoin.

## Configuration

| Propriété | Valeur |
|-----------|--------|
| `spring.application.name` | `config-server` |
| Port HTTP | **8889** |
| Backend | `native` — fichiers dans `src/main/resources/config/` |

Fichiers exemples dans `config/` :

- `gateway-service.properties`
- `ticketsIT.properties`
- `discovery-service.properties`

## Prérequis

- JDK **17**
- **Eureka** joignable sur **http://localhost:8761** (pour l’enregistrement client Eureka de ce module)

## Lancement

```powershell
cd ProjetMicro\config-server
.\mvnw.cmd spring-boot:run
```

## Côté clients

Les services importent en général la config avec :

`spring.config.import=optional:configserver:http://localhost:8889`

(voir `ticketsIT`, `gateway-service`, `user_tems`).

## Voir aussi

- [README racine du dépôt](../../README.md)
