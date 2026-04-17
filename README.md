# connection_mss — plateforme microservices

Dépôt principal de la stack **Tickets**, **Users/Teams**, **SLA (MS3)**, **contrats clients**, **base de connaissances (MS5)** et **Front Next.js**.  
Dépôt public : [github.com/mouradmissa/projet-micro](https://github.com/mouradmissa/projet-micro).

Les services Java, le **config-server**, **Eureka** et le **Front** sont en **dossiers à la racine** (plus sous `ProjetMicro/` pour la partie migrée). **`projetMicroteamuser/`** contient notamment **`user_tems`** (Users & Teams) jusqu’à éventuel déplacement à la racine (voir `migrate-layout.ps1`).

## Arborescence (racine du dépôt)

| Dossier | Rôle |
|---------|------|
| `SerEureka` | Eureka (**8761**) |
| `config-server` | Config Server (**8889**) |
| `ticketsIT` | Tickets IT (**8081**) |
| `gateway-service` | API Gateway (**8888**) |
| `MS-5-main` | Base de connaissances / articles (**8085**, MongoDB) |
| `MS3/MS3` | SLA & règles SLA (**8084**) |
| `contrat_client` | Clients & contrats (**8086**, MySQL) |
| `tiknotif` | Notifications (Node, **8090**, Eureka) |
| `Front` | Next.js (**3000**), proxy `/api` → gateway |
| `projetMicroteamuser/user_tems` | Users & Teams (**8082**) |
| `keycloak` | Keycloak embarqué (**8180**) — binaire à la racine du dépôt |
| `scripts` | `start-all.ps1`, `restart-all.ps1` |
| `start-stack.ps1` / `restart-stack.ps1` | Orchestrent Keycloak + script `scripts\start-all.ps1` |

## Prérequis

| Outil | Détail |
|-------|--------|
| **JDK** | **17+** (recommandé : 17 LTS ; 21 fonctionne en général) |
| **Node.js** | **18+** |
| **MongoDB** | `localhost:27017` pour MS5 |
| **MySQL** | `localhost:3306`, base **`ms4_db`** (utilisateur `root`, mot de passe vide par défaut dans `contrat_client`) — ex. **XAMPP** |
| **Keycloak** | **8180**, realm **`JobBoardKeycloack`**, client **`gateway`** (secret dans `Front/.env.local`) |

Sans MySQL, le script `scripts\start-all.ps1` **ne démarre pas** `contrat_client` et **n’attend pas** le port 8086 (les routes contrats/clients via la gateway restent indisponibles tant que le service n’est pas lancé avec une base joignable).

## Front (Next.js) — workspace npm

Un `package.json` à la **racine** du dépôt déclare le workspace `Front` et des dépendances Tailwind pour que le bundler résolve correctement `@import 'tailwindcss'`.

```powershell
cd connection_mss
npm install
npm run dev
```

Copier `Front\.env.example` vers **`Front\.env.local`** et renseigner **`KEYCLOAK_CLIENT_SECRET`**.  
`API_PROXY_TARGET` doit pointer vers la gateway, par défaut `http://localhost:8888`.

## Démarrage local (sans Docker)

1. **MySQL** (si vous utilisez contrats/clients) puis **MongoDB**.
2. **Keycloak** (depuis la racine du clone, si le dossier `keycloak` est présent) :

```powershell
.\keycloak\bin\kc.bat start-dev --http-port=8180
```

3. **Stack Java + front** (ouvre des fenêtres PowerShell par service) :

```powershell
.\restart-stack.ps1
```

ou, sans libérer les ports au préalable :

```powershell
.\start-stack.ps1
```

Le script `scripts\start-all.ps1` enchaîne **Eureka** → **config-server** → microservices + **gateway** + **tiknotif** (si présent) → **Front**. L’ordre et les ports sont décrits dans ce script.

## Build Maven (agrégateur racine)

```powershell
.\SerEureka\mvnw.cmd -f .\pom.xml clean install -DskipTests
```

Modules listés dans le `pom.xml` racine : Eureka, config-server, ticketsIT, `projetMicroteamuser/user_tems`, gateway-service, MS-5-main, contrat_client. **MS3** est lancé via `MS3\MS3\mvnw.cmd` (voir script `start-all`).

## Ports

| Service | Port |
|---------|------|
| Eureka | 8761 |
| Config Server | 8889 |
| ticketsIT | 8081 |
| USERS-TEAMS-SERVICE (user_tems) | 8082 |
| MS3 (SLA) | 8084 |
| MS5 (knowledge base) | 8085 |
| contrat_client | 8086 |
| Gateway | 8888 |
| tiknotif | 8090 |
| Front (Next.js) | 3000 |
| Keycloak | 8180 |

## Architecture (simplifiée)

```mermaid
flowchart LR
  FE[Front :3000]
  KC[Keycloak :8180]
  GW[Gateway :8888]
  EU[Eureka :8761]
  CS[Config :8889]
  T[ticketsIT :8081]
  U[user_tems :8082]
  M[MS5 :8085]
  S[MS3 SLA :8084]
  C[contrat_client :8086]
  N[tiknotif :8090]
  FE --> GW
  GW --> T
  GW --> U
  GW --> M
  GW --> S
  GW --> C
  GW --> N
  T --> EU
  U --> EU
  M --> EU
  GW --> EU
  CS --> EU
  GW -.-> KC
```

## IntelliJ

Ouvrir le **`pom.xml` racine**. Configurations partagées dans **`.run/`** (ordre type : Eureka → config → microservices → gateway).

## Documentation par module

| README |
|--------|
| `SerEureka/README.md` |
| `config-server/README.md` |
| `gateway-service/README.md` |
| `ticketsIT/README.md` |
| `projetMicroteamuser/user_tems/README.md` |

Front optionnel sous `projetMicroteamuser/user-teams-front`.

## Migration Git (`ProjetMicro/` → racine)

Si l’historique contient encore `ProjetMicro/...` :

```powershell
.\migrate-layout.ps1
```

Puis adapter le `pom.xml` racine (chemins modules) si `user_tems` a été déplacé.

## Remarques

- **Une seule** instance d’**Eureka** sur **8761**.
- Ne pas committer de secrets : `.env.local` est ignoré par Git (voir `.gitignore`).
