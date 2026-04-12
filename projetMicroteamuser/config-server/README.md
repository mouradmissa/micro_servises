# config-server (projetMicroteamuser) — variante locale

**Spring Cloud Config** en profil **native**, comme sous `ProjetMicro/config-server`, mais avec un **port différent** pour éviter les conflits si les deux copies coexistent.

## Configuration

| Propriété | Valeur |
|-----------|--------|
| Port HTTP | **8085** (à ne pas confondre avec **8889** du config dans `ProjetMicro`) |
| Fichiers de config | `classpath:/config` dans ce module |

Les clients de la stack **intégrée** (`start-all.ps1` dans **ProjetMicro**) pointent vers **`http://localhost:8889`**. Ce serveur **8085** n’est utilisé que si vous configurez explicitement vos applications vers ce port.

## Lancement

```powershell
cd projetMicroteamuser\config-server
.\mvnw.cmd spring-boot:run
```

## Voir aussi

- [README projetMicroteamuser](../README.md)
- Config principal de la stack : [../../ProjetMicro/config-server/README.md](../../ProjetMicro/config-server/README.md)
- [README racine du dépôt](../../README.md)
