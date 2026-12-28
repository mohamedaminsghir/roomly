# Politique de sécurité — Roomly

## Statut

| Contrôle | État |
| --- | --- |
| `npm audit --omit=dev` | **0 vulnérabilité** (imposé en CI) |
| Audit complet (dev inclus) | 3 alertes **dev-only** dans le runner de tests Vitest (tinypool) — sans impact sur l'application livrée ; le correctif demande Vitest 5 qui exige Node ≥ 22, alors que Roomly cible Node 20 |
| Tests unitaires (Vitest) | 65/65 |
| Batterie d'intrusion black-box | 52/52 attaques bloquées (`node scripts/security-battery.mjs`) |
| TypeScript strict | 0 erreur |

## Modèle de menace et contrôles en place

| Menace | Contre-mesure |
| --- | --- |
| Vol de session (XSS) | Cookies `httpOnly` + `SameSite=Lax` ; rendu React échappé ; CSP ; aucun `dangerouslySetInnerHTML` |
| Falsification de jeton | JWT HS256 vérifié (signature + expiration + algorithme épinglé) ; rejet d'`alg:none` |
| Session « fantôme » (CWE-613) | Chaque requête revalide l'utilisateur derrière le jeton (existant **et** actif) : compte désactivé/supprimé ou base reconstituée → déconnexion propre au lieu d'un cookie orphelin encore valide 7 jours |
| Secret partagé entre installations | `AUTH_SECRET` aléatoire généré par `install.bat` (96 hex) ; `.env` ignoré par git |
| Force brute / spray de mots de passe | Verrou 5 échecs / 10 min **par compte** + 30 / 15 min **par origine** ; bcrypt coût 10 |
| Énumération de comptes | Comparaison bcrypt à temps constant (hash de substitution) ; messages identiques |
| Élévation de rôle (IDOR) | Vérification de rôle et de propriété côté serveur dans chaque action et page |
| Spam de réservations (compte compromis) | Quota de 10 créations / heure / utilisateur (limiteur dédié, testé par la batterie) |
| Flood d'API / scraping | Limiteur 300 req/min/origine en middleware, couvrant aussi les routes `/api` |
| CSRF | Server Actions Next.js (origine vérifiée) + cookies SameSite |
| Injection SQL | Prisma — requêtes 100 % paramétrées |
| Open redirect post-connexion | `safeNextPath` : chemins internes uniquement |
| Clickjacking | `X-Frame-Options: DENY` + `frame-ancestors 'none'` |
| DoS applicatif léger | Limiteur 300 req/min/origine en middleware |
| Fuite de données en cache | `Cache-Control: no-store` sur les API sensibles |

## Reproduire les vérifications

```bash
npm run start                      # serveur de production
node scripts/security-battery.mjs  # 52 attaques black-box (redémarrer le serveur entre 2 exécutions)
node scripts/load-test.mjs          # charge HTTP (latences p50/p95/p99, débit, erreurs)
```

## Pour un déploiement exposé

1. Servez derrière HTTPS et activez `COOKIE_SECURE="true"` dans `.env`.
2. Remplacez le limiteur en mémoire par Redis si vous multipliez les instances.
3. Consultez la documentation Prisma pour passer de SQLite à PostgreSQL/MySQL.

## Signaler une vulnérabilité

Merci d'ouvrir une issue confidentielle ou de contacter le mainteneur du dépôt.
Toute remise responsable est bienvenue et créditée.
