# Users, Teams & Keycloak

Ce dossier contient le microservice **USERS-TEAMS-SERVICE** (`user_tems/`), **Keycloak** embarqué (`keycloak/`), et un front optionnel **user-teams-front**.

La **découverte Eureka**, le **config-server** (**8889**) et la **gateway** sont **à la racine du dépôt** (`SerEureka`, `config-server`, `gateway-service`). Ne pas dupliquer un second Eureka / config-server ici.

## Démarrage de toute la plateforme

1. **Keycloak** (terminal séparé) :

   ```powershell
   cd keycloak\bin
   .\kc.bat start-dev --http-port=8180
   ```

2. **MongoDB** sur `27017` si vous utilisez la base articles (**MS-5-main**).

3. **Stack Java + front** depuis ce dossier (délègue vers `scripts\` à la racine) :

   ```powershell
   cd <racine-du-depot>\projetMicroteamuser
   .\start-all.ps1
   ```

   Ou directement :

   ```powershell
   cd ..\scripts
   powershell -ExecutionPolicy Bypass -File .\restart-all.ps1
   ```

Documentation complète (ports, architecture, IntelliJ) : **[README à la racine du dépôt](../README.md)**.
