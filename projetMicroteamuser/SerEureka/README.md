# SerEureka (projetMicroteamuser) — copie autonome

Même rôle que **`ProjetMicro/SerEureka`** : serveur **Netflix Eureka** pour la découverte de services.

## Attention

- Le port est **8761**, identique à l’instance sous **`ProjetMicro/SerEureka`**.
- Pour la **stack complète Tickets + Users/Teams**, utilisez **une seule** instance Eureka (en pratique celle démarrée par **`ProjetMicro/scripts/start-all.ps1`**).
- Ce module sert surtout à travailler sur le sous-dossier **`projetMicroteamuser`** de façon isolée, avec le script **`projetMicroteamuser/start-all.ps1`**, sans dupliquer Eureka sur la même machine.

## Lancement

```powershell
cd projetMicroteamuser\SerEureka
.\mvnw.cmd spring-boot:run
```

Console : **http://localhost:8761**

## Voir aussi

- [README projetMicroteamuser](../README.md)
- [README racine du dépôt](../../README.md)
