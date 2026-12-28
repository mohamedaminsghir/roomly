# Politique de sécurité — Roomly

## Statut

| Contrôle | État |
| --- | --- |
| `npm audit --omit=dev` | **0 vulnérabilité** (imposé en CI) |
| Tests unitaires (Vitest) | 46/46 |
| Batterie d'intrusion black-box | 43/43 attaques bloquées |
| TypeScript strict | 0 erreur |

## Modèle de menace et contrôles en place

| Menace | Contre-mesure |
| --- | --- |
| Vol de session (XSS) | Cookies `httpOnly` + `SameSite=Lax` ; rendu React échappé ; CSP ; aucun `dangerouslySetInnerHTML` |
| Falsification de jeton | JWT HS256 vérifié (signature + expiration + algorithme épinglé) ; rejet d'`alg:none` |
| Secret partagé entre installations | `AUTH_SECRET` aléatoire généré par `install.bat` (96 hex) ; `.env` ignoré par git |
| Force brute / spray de mots de passe | Verrou 5 échecs / 10 min **par compte** + 30 / 15 min **par origine** ; bcrypt coût 10 |
| Énumération de comptes | Comparaison bcrypt à temps constant (hash de substitution) ; messages identiques |
| Élévation de rôle (IDOR) | Vérification de rôle et de propriété côté serveur dans chaque action et page |
| CSRF | Server Actions Next.js (origine vérifiée) + cookies SameSite |
| Injection SQL | Prisma — requêtes 100 % paramétrées |
| Open redirect post-connexion | `safeNextPath` : chemins internes uniquement |
| Clickjacking | `X-Frame-Options: DENY` + `frame-ancestors 'none'` |
| DoS applicatif léger | Limiteur 300 req/min/origine en middleware |
| Fuite de données en cache | `Cache-Control: no-store` sur les API sensibles |

## Pour un déploiement exposé

1. Servez derrière HTTPS et activez `COOKIE_SECURE="true"` dans `.env`.
2. Remplacez le limiteur en mémoire par Redis si vous multipliez les instances.
3. Consultez la documentation Prisma pour passer de SQLite à PostgreSQL/MySQL.

## Signaler une vulnérabilité

Merci d'ouvrir une issue confidentielle ou de contacter le mainteneur du dépôt.
Toute remise responsable est bienvenue et créditée.
