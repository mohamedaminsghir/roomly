<div align="center">

# Roomly

**Plateforme professionnelle de réservation de salles de réunion**

*Next.js 15 · React 19 · TypeScript · Prisma · SQLite · Tailwind CSS*

[![CI](https://img.shields.io/badge/CI-GitHub_Actions-2088FF?logo=githubactions&logoColor=white)](.github/workflows/ci.yml)
[![Tests](https://img.shields.io/badge/tests-vitest-6E9F13?logo=vitest&logoColor=white)](tests/unit)
[![Security](https://img.shields.io/badge/audit-0_vuln%C3%A9rabilit%C3%A9_prod-2EAB63)](package.json)
[![Licence](https://img.shields.io/badge/licence-MIT-3DA5A5)](LICENSE)
[![i18n](https://img.shields.io/badge/i18n-FR_%2F_AR_RTL-teal)](src/lib/i18n)

</div>

---

## 📋 Vue d'ensemble

Roomly digitalise le cycle de vie complet d'une réservation de salle : les **employés** soumettent
des demandes, les **secrétaires** les approuvent ou les refusent, les **administrateurs** gèrent
utilisateurs, sites, salles et paramètres — avec détection de conflits en temps réel,
notifications intégrées, évaluations post-réunion et interface bilingue **français / arabe (RTL complet)**.

> Ce projet est une **plateforme de démonstration construite selon des standards professionnels**
> (architecture App Router, types stricts de bout en bout, validation systématique des entrées,
> tests automatisés et pipeline CI). Il n'est pas déployé en production — périmètre assumé détaillé
> dans la Feuille de route ci-dessous.

| Invité de marque | Formulaire de réservation | File d'approbation |
| :---: | :---: | :---: |
| ![Connexion](docs/screenshots/01-login.png) | ![Réservation](docs/screenshots/05-booking-form.png) | ![Approbations](docs/screenshots/06-approvals.png) |

| Tableau de bord (FR) | Tableau de bord (AR — RTL) | Mode sombre |
| :---: | :---: | :---: |
| ![Dashboard FR](docs/screenshots/02-dashboard-fr.png) | ![Dashboard AR](docs/screenshots/03-dashboard-ar.png) | ![Dark](docs/screenshots/04-dashboard-dark.png) |

| Planning journalier (grille horaire) | Salles | Utilisateurs |
| :---: | :---: | :---: |
| ![Calendrier du jour](docs/screenshots/10-calendar-day.png) | ![Salles](docs/screenshots/07-rooms.png) | ![Utilisateurs](docs/screenshots/09-users.png) |

## 🧱 Stack technique

| Couche | Technologie |
| --- | --- |
| Framework | **Next.js 15 (App Router)** — React 19, Server Actions, TypeScript strict |
| Base de données | **SQLite via Prisma ORM** (zéro installation) — portable vers MySQL/PostgreSQL en changeant une variable |
| Authentification | Sessions **JWT (jose, HS256)** en cookies httpOnly + hachage **bcrypt** + RBAC serveur |
| Validation | Schémas **Zod v4** sur chaque action serveur et chaque entrée API |
| Style | **Tailwind CSS** — design system teale entreprise, mode sombre, propriétés logiques RTL |
| i18n | Dictionnaires FR/AR rendus côté serveur (zéro coût client), `dir="rtl"` natif |
| Graphiques | SVG construits à la main — aucune dépendance de graphique |
| Qualité | **Vitest** (tests unitaires), `tsc --noEmit`, GitHub Actions CI, `npm audit` prod = 0 |

## 🚀 Démarrage rapide

```bash
npm install        # dépendances
npx prisma db push # crée la base SQLite (prisma/roomly.db)
npm run seed       # comptes par défaut + données de démonstration
npm run build      # build de production
npm run start      # → http://localhost:3000
```

**Windows :** double-cliquez `install.bat` une fois, puis `start.bat`. C'est tout.
`start.bat` recrée automatiquement la base et un secret de session unique s'ils manquent.

### Comptes de démonstration

| Rôle | E-mail | Mot de passe | Périmètre |
| --- | --- | --- | --- |
| Administrateur | `admin@roomly.local` | `Admin@2026` | Tout : utilisateurs, sites, salles, paramètres, modération |
| Secrétariat | `secretary@roomly.local` | `Secret@2026` | File d'approbation des salles assignées |
| Employé | `karim@roomly.local` | `Karim@2026` | Demandes de réservation, notifications, évaluations |

> ⚠️ Changez ces mots de passe depuis la page Profil avant toute utilisation réelle.

## ✨ Fonctionnalités

- **Réservations** — titre, motif, participants inscrits, contrôle de disponibilité en direct, re-validation du conflit côté serveur à l'approbation, délai d'annulation 24 h, motif de refus, confirmation de soumission affichée à côté du bouton d'envoi.
- **File d'approbation** — la secrétaire assignée statue sur ses salles ; l'admin statue sur tout ; le conflit est revérifié au moment d'approuver.
- **Calendrier mensuel + planning journalier** — filtre par salle ; un clic sur un jour ouvre une **grille horaire professionnelle** : toutes les salles ligne par ligne (08:00 → 20:00), créneaux qui se chevauchent empilés en couloirs, codes couleur par statut, repère « maintenant » en temps réel.
- **Notifications intégrées** — cloche + badge non-lus (API de polling), alertes d'approbation/refus/annulation aux demandeurs et participants.
- **Évaluations post-réunion** — verrou 24 h après la fin de la réunion, étoiles + commentaire, **modération par l'admin** avant publication.
- **Analytics** — cartes KPI, réservations par salle, utilisateurs par département, tendance 8 semaines (SVG pur).
- **Gestion des utilisateurs** — création avec identifiant/mot de passe générés (affichés une fois), activation/désactivation, réinitialisation, protection dernier-admin.
- **Bilingue complet FR/AR** — bascule de langue à chaud, RTL intégral, chiffres isolés en contexte RTL.
- **Mode sombre** — bascule instantanée côté client + persistance cookie, rendu côté serveur (zéro flash).

## 🔒 Sécurité

Mesures éprouvées par une **batterie de 52 tests d'intrusion black-box** (`node scripts/security-battery.mjs`) :
falsification de jetons, `alg:none`, élévation de rôle falsifiée, CSRF inter-origine, injection SQL,
XSS stocké, énumération de comptes, open-redirect, force brute, spam de réservations par compte
compromis, IDOR trans-utilisateur, rafales DoS… — **52/52 bloquées** :

- **Sessions** — JWT HS256 (`jose`) en cookies `httpOnly` + `SameSite=Lax`, expiration 7 jours, rejet des algorithmes alternatifs.
- **Sessions rafraîchies à chaque requête** — le jeton signé est revérifié contre la base (l'utilisateur existe **et** est actif) ; un compte désactivé ou supprimé — ou une base reconstituée — déconnecte proprement au lieu de laisser errer un cookie « fantôme » (CWE-613).
- **Secret par installation** — `install.bat` génère un `AUTH_SECRET` aléatoire unique (aucune distribution ne partage un secret).
- **Connexion à temps constant** — comparaison bcrypt même pour un compte inexistant (anti-énumération), verrou 5 essais / 10 min par compte **et** par origine (30 / 15 min).
- **RBAC serveur** — chaque action et page vérifie rôle/propriété côté serveur ; les données jamais requêtées avant l'autorisation.
- **CSRF** — Server Actions Next.js (vérification d'origine intégrée) + `SameSite` ; requêtes inter-origine rejetées.
- **Zod partout** — chaque entrée (actions, API) validée et bornée (anti-DoS mémoire).
- **Prisma paramétré** — requêtes 100 % préparées, zéro concaténation SQL.
- **En-têtes** — `Content-Security-Policy`, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, COOP/CORP, `X-Powered-By` supprimé.
- **Limitation de débit** — 300 req/min/origine (middleware, pages **et** API) ; **quota de 10 réservations/heure par utilisateur** (anti-spam d'un compte compromis) ; bascule Redis documentée pour le multi-instance.
- **Anti open-redirect** — redirection post-connexion restreinte aux chemins internes (`safeNextPath`).
- **Dépendances** — `npm audit --omit=dev` = **0 vulnérabilité** (surcos postcss corrigés via overrides), CI en échec si une régression. 3 alertes **dev-only** (runner de tests Vitest) restent : le correctif exige Vitest 5 / Node ≥ 22, alors que Roomly cible Node 20 — décision documentée dans `SECURITY.md`.
- **XSS** — rendu React échappé par construction, aucun `dangerouslySetInnerHTML`, aucun secret en code (payload `<script>` stocké puis rendu échappé partout — vérifié par la batterie).

Détail des contrôles : [`SECURITY.md`](SECURITY.md) · Batterie d'intrusion exécutable : `scripts/security-battery.mjs` (52 attaques).

## 🗂️ Structure du projet

```
roomly/
├─ prisma/               # schema.prisma (7 modèles) + seed.ts (comptes & démo)
├─ scripts/               # generate-env-secret, security-battery (52 attaques), load-test
├─ src/
│  ├─ actions/           # Server Actions (auth, bookings, users, admin, notifications)
│  ├─ app/
│  │  ├─ (auth)/login/   # page publique
│  │  ├─ (app)/          # 13 pages protégées (dashboard, bookings, approvals, admin…)
│  │  └─ api/            # availability (conflit en direct) + notifications (polling)
│  ├─ components/        # UI partagée, layout, bookings, charts (SVG), users…
│  ├─ lib/               # auth (session/guard/password/rate-limit), services, i18n, schémas Zod
│  └─ middleware.ts     # session + limitation de débit (pages & API)
├─ tests/unit/           # 65 tests Vitest (règles métier, jetons, validation, sécurité, i18n)
└─ .github/workflows/    # CI : npm ci, audit, typecheck, tests, build
```

## 🧪 Qualité & scripts

| Commande | Rôle |
| --- | --- |
| `npm run dev` | Serveur de développement |
| `npm run build` / `start` | Build + serveur de production |
| `npm run seed` / `db:push` | Données de démo / création de base |
| `npm test` | 65 tests unitaires Vitest |
| `npm run typecheck` | TypeScript strict — zéro erreur |
| `npm run audit:prod` | Audit des vulnérabilités de prod (0) |
| `node scripts/security-battery.mjs` | 52 attaques black-box contre le serveur local |
| `node scripts/load-test.mjs` | Test de charge (latences p50/p95/p99, débit) |

## ⚡ Performance mesurée

Serveur de production (`next start`), SQLite en mode **WAL** (lectures et écritures débloquées
mutuellement, `synchronous = NORMAL`, `busy_timeout = 5 s`), un seul process Node —
mêmes repères que `node scripts/load-test.mjs` :

| Scénario | Débit (20 concurrents) | p50 | p95 | p99 | Erreurs 5xx |
| --- | --- | --- | --- | --- | --- |
| Page publique (SSR) | ~118 req/s | 152 ms | 289 ms | 402 ms | 0 |
| Page authentifiée (lectures DB) | ~189 req/s | 38 ms | 431 ms | 455 ms | 0 |
| API JSON authentifiée | ~695 req/s | 26 ms | 45 ms | 45 ms | 0 |
| API disponibilité (requête de conflit) | ~781 req/s | 23 ms | 36 ms | 38 ms | 0 |

Pour un déploiement plus large : PostgreSQL/MySQL via une variable d'environnement,
limitation de débit centralisée (Redis) et CDN devant les pages statiques.

## 🗺️ Feuille de route

Fonctionnalités volontairement hors périmètre de la v2.2 (décisions assumées, pas des oublis) :

- **Notifications e-mail / SMTP** — les notifications in-app + cloche couvrent déjà le besoin ;
  l'e-mail exige un serveur SMTP et des secrets par installation. Sera ajouté en option derrière
  un paramètre, jamais par défaut.
- **Circuit d'équipement dédié** — l'équipement est aujourd'hui une fiche par salle + le motif
  libre de la réservation ; un rôle logistique complet alourdirait le workflow sans bénéfice
  mesurable à l'échelle d'une PME.
- **Import d'utilisateurs en masse** (CSV) et **export iCal** des réservations.

## 🌍 English summary

Roomly is a full-featured meeting room booking platform (Next.js 15, React 19, TypeScript,
Prisma/SQLite, Tailwind) featuring a complete approval workflow, real-time conflict detection,
a professional day-timeline calendar, in-app notifications, moderated room ratings, dark mode
and a complete **French/Arabic RTL** bilingual UI. Security-first: JWT httpOnly sessions with
per-installation secrets, bcrypt constant-time login, IP + account rate limiting,
per-user booking quotas, Zod-validated inputs, server-side RBAC on every route, CSP and
hardening headers, 0 production dependency vulnerabilities, 65 unit tests and a
52-check black-box attack battery — all in CI.

## 📄 Licence

Distribué sous licence [MIT](LICENSE) — © 2026 Roomly Project contributors.
