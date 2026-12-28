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

Conçu selon les standards 2026 : architecture App Router, types stricts de bout en bout,
validation systématique des entrées, tests automatisés et pipeline CI.

| Invité de marque | Formulaire de réservation | File d'approbation |
| :---: | :---: | :---: |
| ![Connexion](docs/screenshots/01-login.png) | ![Réservation](docs/screenshots/05-booking-form.png) | ![Approbations](docs/screenshots/06-approvals.png) |

| Tableau de bord (FR) | Tableau de bord (AR — RTL) | Mode sombre |
| :---: | :---: | :---: |
| ![Dashboard FR](docs/screenshots/02-dashboard-fr.png) | ![Dashboard AR](docs/screenshots/03-dashboard-ar.png) | ![Dark](docs/screenshots/04-dashboard-dark.png) |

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

- **Réservations** — titre, motif, participants inscrits, contrôle de disponibilité en direct, re-validation du conflin côté serveur à l'approbation, délai d'annulation 24 h, motif de refus.
- **File d'approbation** — la secrétaire assignée statue sur ses salles ; l'admin statue sur tout ; le conflit est revérifié au moment d'approuver.
- **Calendrier mensuel** — filtre par salle, panneau de détail journalier, codes couleur par statut.
- **Notifications intégrées** — cloche + badge non-lus (API de polling), alertes d'approbation/refus/annulation aux demandeurs et participants.
- **Évaluations post-réunion** — verrou 24 h après la fin de la réunion, étoiles + commentaire, **modération par l'admin** avant publication.
- **Analytics** — cartes KPI, réservations par salle, utilisateurs par département, tendance 8 semaines (SVG pur).
- **Gestion des utilisateurs** — création avec identifiant/mot de passe générés (affichés une fois), activation/désactivation, réinitialisation, protection dernier-admin.
- **Bilingue complet FR/AR** — bascule de langue à chaud, RTL intégral, chiffres isolés en contexte RTL.
- **Mode sombre** — bascule persistée en cookie, rendue côté serveur (zéro flash).

## 🔒 Sécurité

Mesures éprouvées par une **batterie de 43 tests d'intrusion black-box** (falsification de jetons,
`alg:none`, élévation de rôle falsifiée, CSRF inter-origine, injection SQL, énumération de comptes,
open-redirect, force brute, rafales DoS…) — **43/43 bloquées** :

- **Sessions** — JWT HS256 (`jose`) en cookies `httpOnly` + `SameSite=Lax`, expiration 7 jours, rejet des algorithmes alternatifs.
- **Secret par installation** — `install.bat` génère un `AUTH_SECRET` aléatoire unique (aucune distribution ne partage un secret).
- **Connexion à temps constant** — comparaison bcrypt même pour un compte inexistant (anti-énumération), verrou 5 essais / 10 min par compte **et** par origine (30 / 15 min).
- **RBAC serveur** — chaque action et page vérifie rôle/propriété côté serveur ; les données jamais requêtées avant l'autorisation.
- **CSRF** — Server Actions Next.js (vérification d'origine intégrée) + `SameSite` ; requêtes inter-origine rejetées.
- **Zod partout** — chaque entrée (actions, API) validée et bornée (anti-DoS mémoire).
- **Prisma paramétré** — requêtes 100 % préparées, zéro concaténation SQL.
- **En-têtes** — `Content-Security-Policy`, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, COOP/CORP, `X-Powered-By` supprimé.
- **Limitation de débit** — 300 req/min/origine (middleware) ; bascule Redis documentée pour le multi-instance.
- **Anti open-redirect** — redirection post-connexion restreinte aux chemins internes (`safeNextPath`).
- **Dépendances** — `npm audit --omit=dev` = **0 vulnérabilité** (surcos postcss/zod corrigés via overrides), CI en échec si une régression.
- **XSS** — rendu React échappé par construction, aucun `dangerouslySetInnerHTML`, aucun secret en code.

Détail des contrôles : [`SECURITY.md`](SECURITY.md) · Tests d'intrusion exécutables : batterie black-box dans le dossier `tests/`.

## 🗂️ Structure du projet

```
roomly/
├─ prisma/               # schema.prisma (7 modèles) + seed.ts (comptes & démo)
├─ src/
│  ├─ actions/           # Server Actions (auth, bookings, users, admin, notifications)
│  ├─ app/
│  │  ├─ (auth)/login/   # page publique
│  │  ├─ (app)/          # 13 pages protégées (dashboard, bookings, approvals, admin…)
│  │  └─ api/            # availability (conflit en direct) + notifications (polling)
│  ├─ components/        # UI partagée, layout, bookings, charts (SVG), users…
│  ├─ lib/               # auth (session/guard/password/rate-limit), services, i18n, schémas Zod
│  └─ middleware.ts     # session + limitation de débit
├─ tests/unit/           # 46 tests Vitest (règles métier, jetons, validation, sécurité)
└─ .github/workflows/    # CI : npm ci, audit, typecheck, tests, build
```

## 🧪 Qualité & scripts

| Commande | Rôle |
| --- | --- |
| `npm run dev` | Serveur de développement |
| `npm run build` / `start` | Build + serveur de production |
| `npm run seed` / `db:push` | Données de démo / création de base |
| `npm test` | 46 tests unitaires Vitest |
| `npm run typecheck` | TypeScript strict — zéro erreur |
| `npm run audit:prod` | Audit des vulnérabilités de prod (0) |

## 🌍 English summary

Roomly is a production-grade meeting room booking platform (Next.js 15, React 19, TypeScript,
Prisma/SQLite, Tailwind) featuring a full approval workflow, real-time conflict detection,
in-app notifications, moderated room ratings, dark mode and a complete **French/Arabic RTL**
bilingual UI. Security-first: JWT httpOnly sessions with per-installation secrets, bcrypt
constant-time login, IP + account rate limiting, Zod-validated inputs, server-side RBAC on every
route, CSP and hardening headers, 0 production dependency vulnerabilities, 46 unit tests and a
43-check black-box attack battery — all in CI.

## 📄 Licence

Distribué sous licence [MIT](LICENSE) — © 2026 Roomly Project contributors.
