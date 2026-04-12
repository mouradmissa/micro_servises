# connection_mss — plateforme microservices (Tickets & Users/Teams)

Ce dépôt regroupe deux arborescences qui fonctionnent ensemble :

- **`ProjetMicro/`** — découverte de services, configuration centralisée, passerelle API, service **Tickets IT**, frontend **Next.js**.
- **`projetMicroteamuser/`** — service **Users & Teams**, Keycloak embarqué, frontend optionnel ; certaines briques (Eureka, config-server) existent aussi ici en doublon pour un usage autonome du sous-projet.

**Ordre runtime recommandé :** Eureka → Config Server → microservices (**TICKETSIT**, **USERS-TEAMS-SERVICE**) → **Gateway**. Les appels HTTP passent par la gateway (**8888**) ; l’auth **JWT** suppose **Keycloak** sur **8180** (realm `JobBoardKeycloack`).

## Versions (alignées sur la stack Java)

| Technologie | Version |
|-------------|---------|
| Spring Boot | **3.3.6** |
| Spring Cloud BOM | **2023.0.6** (tous les modules `ProjetMicro/*` et `user_tems`) |
| Java | **17** |

Le **`pom.xml` à la racine** est un agrégateur Maven multi-module (import IntelliJ / build reactor) : il ne définit pas de parent commun aux enfants, mais liste les modules de la stack intégrée.

## Architecture (simplifiée)

```mermaid
flowchart LR
  subgraph clients
    FE[Front Next.js :3000]
  end
  KC[Keycloak :8180]
  GW[Gateway :8888]
  EU[Eureka :8761]
  CS[Config :8889]
  T[TICKETSIT :8081]
  U[USERS-TEAMS :8082]
  FE --> GW
  GW --> T
  GW --> U
  T --> EU
  U --> EU
  GW --> EU
  CS --> EU
  T -.-> CS
  U -.-> CS
  GW -.-> CS
  GW -.-> KC
```

## Prérequis

| Outil | Version |
|-------|---------|
| JDK | **17** (`JAVA_HOME` / SDK projet dans l’IDE) |
| Maven | Wrapper `mvnw.cmd` dans chaque module Spring Boot |
| Node.js | **18+** (pour `ProjetMicro/Front`) |

## IntelliJ IDEA

1. **Fichier → Ouvrir** (ou **Open**) et choisir le fichier **`pom.xml`** à la racine du dossier `connection_mss` ; valider **Open as Project**.
2. Laisser **Maven** importer les **5 modules** (Eureka, config-server, tickets, user-teams, gateway-service).
3. Onglet **Exécuter** : les configurations partagées sont dans **`.run/`** (`01-SerEureka` … `05-gateway-service`). Lancer **dans cet ordre**, en attendant que chaque service soit prêt avant le suivant :
   - `01-SerEureka` → `02-config-server` → `03-ticketsIT` et `04-user-teams` (peuvent tourner en parallèle) → `05-gateway-service`.
4. Si IntelliJ signale un module introuvable pour une configuration, ouvrir **Modifier la configuration…** et choisir le module correspondant dans **« Utiliser le classpath du module »** (noms Maven habituels : `SerEureka`, `config-server`, `tickets`, `user-teams`, `gateway-service`).

Build de tout le reactor depuis la racine du dépôt (Windows, sans Maven global) :

```powershell
.\ProjetMicro\SerEureka\mvnw.cmd -f .\pom.xml clean install -DskipTests
```

Sinon : panneau **Maven** dans IntelliJ sur le projet racine, lifecycle **install**. *(Il n’y a pas de `mvnw` à la racine.)*

## Démarrage rapide (PowerShell)

Script recommandé :

```powershell
cd ProjetMicro\scripts
powershell -ExecutionPolicy Bypass -File .\start-all.ps1
```

Il ouvre des fenêtres pour **SerEureka** (8761) → **config-server** (8889) → **ticketsIT** (8081), **user_tems** (8082), **gateway-service** (8888).

Frontend :

```powershell
cd ProjetMicro\Front
npm install
npm run dev
```

Dans **`ProjetMicro/Front/.env.local`**, fixer par exemple `NEXT_PUBLIC_API_BASE_URL=http://localhost:8888` (détails : `Front/QUICKSTART.md`).

Alternative : **`projetMicroteamuser/start-all.ps1`** — voir [projetMicroteamuser/README.md](./projetMicroteamuser/README.md).

## Ports (stack principale)

| Composant | Port |
|-----------|------|
| Eureka (`SerEureka`) | 8761 |
| Config Server (`ProjetMicro/config-server`) | 8889 |
| TICKETSIT | 8081 |
| USERS-TEAMS-SERVICE (`user_tems`) | 8082 |
| API Gateway | 8888 |
| Keycloak | 8180 |
| Front Next.js | 3000 |

## Documentation par module

| Module | README |
|--------|--------|
| Eureka (stack Tickets) | [ProjetMicro/SerEureka/README.md](./ProjetMicro/SerEureka/README.md) |
| Config Server | [ProjetMicro/config-server/README.md](./ProjetMicro/config-server/README.md) |
| Gateway | [ProjetMicro/gateway-service/README.md](./ProjetMicro/gateway-service/README.md) |
| Tickets IT | [ProjetMicro/ticketsIT/README.md](./ProjetMicro/ticketsIT/README.md) |
| Users & Teams | [projetMicroteamuser/user_tems/README.md](./projetMicroteamuser/user_tems/README.md) |
| Eureka (copie `projetMicroteamuser`) | [projetMicroteamuser/SerEureka/README.md](./projetMicroteamuser/SerEureka/README.md) |
| Config Server (copie, port 8085) | [projetMicroteamuser/config-server/README.md](./projetMicroteamuser/config-server/README.md) |
| Sous-projet Users/Teams | [projetMicroteamuser/README.md](./projetMicroteamuser/README.md) |

Guides front : `ProjetMicro/Front/QUICKSTART.md`, etc.

## Remarques

- **Une seule instance d’Eureka** sur le port **8761** : ne pas lancer en parallèle `ProjetMicro/SerEureka` et `projetMicroteamuser/SerEureka`.
- Le **config-server** sous `projetMicroteamuser` écoute sur **8085** ; la stack unifiée avec `ProjetMicro/scripts/start-all.ps1` utilise le config sur **8889**.
