# ProjetMicro — Users & Teams

Architecture microservices : **Eureka** / **Gateway** / **Users-Teams** (Spring Boot 3.3) + **Next.js 16** + **Keycloak**.

## Prérequis

| Outil | Version | Vérification |
|-------|---------|--------------|
| JDK | **17** | `java -version` |
| Node.js | **18+** | `node -v` |
| npm | **9+** | `npm -v` |

> Keycloak est **inclus** dans le dossier `keycloak/`, pas besoin de l'installer séparément.

## Ports utilisés

| Service | Port |
|---------|------|
| Keycloak | `8180` |
| Eureka Server | `8761` |
| API Gateway (**unique**, voir ci-dessous) | `8888` |
| Users-Teams API | `8082` |
| Frontend Next.js | `3000` |

**Une seule gateway** : le module `gateway-service` a été retiré de ce dossier pour éviter un doublon Eureka (`gateway-service`) et des routes incomplètes. Utiliser **`../ProjetMicro/gateway-service`** (routes `/tickets`, `/users`, `/teams` et variantes `/api/...`). Le script `start-all.ps1` ici la démarre automatiquement si `ProjetMicro` est au même niveau que `projetMicroteamuser`.

## Lancement rapide (script automatique)

Le script PowerShell `start-all.ps1` lance Eureka, Gateway, Users-Teams et le frontend dans des fenêtres séparées.

```powershell
# 1. Démarrer Keycloak d'abord (dans un terminal séparé)
.\keycloak\bin\kc.bat start-dev --http-port=8180

# 2. Lancer tous les services + le front
.\start-all.ps1 -JavaHome "C:\Program Files\Java\jdk-17"
```

Si `JAVA_HOME` est déjà configuré sur JDK 17 :

```powershell
.\start-all.ps1
```

## Lancement manuel (service par service)

### 1. Keycloak

```powershell
cd keycloak\bin
.\kc.bat start-dev --http-port=8180
```

Attendre le message `Keycloak started in ...` puis vérifier : http://localhost:8180

Console admin : http://localhost:8180/admin (créer un admin au premier démarrage).

Le realm utilisé est **JobBoardKeycloack** avec le client **gateway**.

### 2. Eureka Server (port 8761)

```powershell
cd SerEureka
.\mvnw.cmd spring-boot:run
```

Dashboard Eureka : http://localhost:8761

### 3. API Gateway (port 8888) — projet **ProjetMicro** uniquement

```powershell
cd ..\ProjetMicro\gateway-service
.\mvnw.cmd spring-boot:run
```

Une seule gateway pour tout le monorepo : elle route vers **TICKETSIT** et **USERS-TEAMS-SERVICE** (`/tickets`, `/users`, `/teams`, et `/api/tickets`, …). Ne pas lancer une deuxième gateway.

### 4. Users-Teams Service (port 8082)

```powershell
cd user_tems
.\mvnw.cmd spring-boot:run
```

- Base H2 en mémoire (pas d'installation requise)
- Console H2 : http://localhost:8082/h2-console (JDBC URL : `jdbc:h2:mem:userteamsdb`, user : `sa`, mot de passe vide)
- JWT validé via Keycloak (`issuer-uri` = `http://localhost:8180/realms/JobBoardKeycloack`)

### 5. Frontend Next.js (port 3000)

```powershell
cd user-teams-front
npm install
npm run dev
```

Ouvrir http://localhost:3000

#### Configuration Keycloak du frontend

Copier `.env.example` en `.env.local` et remplir le secret client :

```
KEYCLOAK_TOKEN_URL=http://localhost:8180/realms/JobBoardKeycloack/protocol/openid-connect/token
KEYCLOAK_CLIENT_ID=gateway
KEYCLOAK_CLIENT_SECRET=<votre_secret_client>
```

Le secret se trouve dans la console Keycloak : Realm **JobBoardKeycloack** → Clients → **gateway** → Credentials.

## Lancement avec IntelliJ IDEA

1. **Ouvrir** le dossier `projetMicroteamuser` dans IntelliJ
2. **Vérifier le JDK** : File → Project Structure → Project SDK → sélectionner **JDK 17**
3. **Importer Maven** : IntelliJ détecte les `pom.xml` (SerEureka, config-server, user_tems) — cliquer "Load Maven Project" si proposé
4. **Attendre** que l'indexation et le téléchargement des dépendances se terminent
5. **Lancer Keycloak** manuellement dans un terminal (voir ci-dessus)
6. **Lancer les services** dans le panneau Services (ou Run) dans cet ordre :
   - `SerEurekaApplication` (attendre ~15s qu'il soit UP)
   - Ouvrir aussi le projet **`ProjetMicro`** et lancer **`GatewayServiceApplication`** depuis `ProjetMicro/gateway-service` (gateway unique)
   - `UsersTeamsApplication` (`user_tems`)
7. **Lancer le frontend** dans un terminal IntelliJ : `cd user-teams-front && npm run dev`

## Ordre de démarrage

```
Keycloak (8180)  ←  doit être prêt en premier
      ↓
Eureka (8761)    ←  registre de services
      ↓
Gateway (8888)   ←  s'enregistre dans Eureka
      ↓
Users-Teams (8082) ← s'enregistre dans Eureka, valide les JWT via Keycloak
      ↓
Frontend (3000)  ←  appelle le Gateway via /users et /teams
```

## Arrêt

- **Script** : fermer les fenêtres PowerShell ouvertes par `start-all.ps1`
- **IntelliJ** : bouton Stop sur chaque service dans le panneau Services
- **Keycloak** : `Ctrl+C` dans son terminal
