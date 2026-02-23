# LYBR — Plateforme de Reservation de Studios

> _Documentation refresh: 2026-02-23_

> Une plateforme de reservation ou les artistes decouvrent des studios d'enregistrement/creation, reservent des sessions et gerent la collaboration avec les proprietaires.

![Status](https://img.shields.io/badge/Status-Late%20MVP-green)
![Stack](https://img.shields.io/badge/Stack-NestJS%20%7C%20React%20%7C%20Expo%20%7C%20PostgreSQL-blue)

---

## Vision

LYBR connecte les **artistes** a la recherche d'espaces creatifs avec les **hosts** qui possedent des studios d'enregistrement, salles de repetition et installations de production. Pensez Airbnb, mais pour les studios de musique.

**Strategie marche** : lancement en **France uniquement** pour les 2 premieres annees, puis expansion internationale.

### Acteurs Principaux
- **Artiste** — Decouvrir des studios, reserver des sessions, laisser des avis
- **Host** — Lister ses studios, gerer les disponibilites, accepter les reservations, suivre ses gains
- **Admin** — Moderation de la plateforme & analytics (Phase 3)

---

## Structure du Projet

```
LYBR/
├── LYBR-api/          # Backend — NestJS + Prisma + PostgreSQL
├── LYBR-web/          # Frontend — React + Vite + TailwindCSS
├── LYBR-mobile/       # App Mobile — React Native + Expo
├── LYBR-infra/        # Infrastructure — Docker Compose
├── AGENTS.md          # Guide de collaboration AI/Dev
├── PROJECT_REFERENCE.md  # Documentation technique detaillee
├── MOBILE_APP.md      # Documentation complete app mobile
└── PROJECT_ANALYSIS.md   # Analyse et etat du projet
```

---

## Fonctionnalites Actuelles

### Pour les Artistes
- Decouvrir des studios avec recherche et filtres (ville, prix en euros/h, equipements)
- Explorer les studios sur carte interactive (web + mobile)
- Reserver des creneaux avec selection flexible debut/fin
- Payer la reservation via Stripe (booking cree apres confirmation paiement)
- Consulter le detail complet d'une reservation (session, paiement, contact studio)
- Laisser des avis apres les sessions terminees
- Demander un remboursement (politique a paliers : 90%/75%/50% selon le delai)
- Suivre ses reservations en vue Kanban ou Calendrier
- Interface Francais/Anglais avec detection automatique de la langue

### Pour les Hosts
- Creer et gerer ses studios avec liste d'equipements par categorie
- Definir les creneaux de disponibilite (calendrier + time pickers)
- Accepter ou refuser les demandes de reservation (depuis la liste ou la page detail)
- Consulter le detail d'une reservation avec ventilation des paiements (montant total, commission 15%, gains 85%)
- Annuler une reservation confirmee avec remboursement integral (100%)
- Consulter les gains et demander des payouts (IBAN, traitement admin SEPA)
- Voir les avis laisses par les artistes sur ses studios

### Web (React + Vite)
- Page de detail de reservation complete pour hosts et artistes (hero studio, contact, paiement, actions)
- Tableau de bord des reservations en vue Kanban avec cartes cliquables
- Vue calendrier mensuelle avec indicateurs de reservation
- Carte interactive avec marqueurs et popups de studios
- Filtres de recherche en temps reel (ville, prix en euros/h, equipements)
- Upload d'images (avatar + galerie studio) via Supabase Storage

### Mobile (Expo)
- Experience artiste complete : Discover, Map, Bookings, Notifications, Profile
- Experience host complete : My Studios, Add Slots, Bookings (approve/decline), Notifications, Profile
- Systeme de couleurs unifie via tokens de theme centralises
- Etats de chargement skeleton sur les ecrans principaux
- Cartes de remboursement redesignees avec fonds teintes et messages contextuels
- Resilience auth : une coupure reseau temporaire ne force plus la deconnexion

---

## Demarrage Rapide

### Prerequis
- Node.js 18+
- Docker & Docker Compose
- Git

### 1. Cloner le repo
```bash
git clone https://github.com/YOUR_USERNAME/lybr.git
cd lybr
```

### 2. Demarrer l'infrastructure
```bash
cd LYBR-infra
docker-compose up -d
```

### 3. Configurer le Backend
```bash
cd ../LYBR-api
cp .env.example .env
npm install
npm run prisma:migrate
npm run prisma:generate
npm run start:dev
```

### 4. Configurer le Frontend
```bash
cd ../LYBR-web
npm install
npm run dev
```

### 5. Configurer le Mobile
```bash
cd ../LYBR-mobile
npm install
npm start
```

### 6. Acceder a l'app
- **Frontend** : http://localhost:5174
- **API Backend** : http://localhost:3000 (local) ou https://lybr-production.up.railway.app (production)
- **Prisma Studio** : `npm run prisma:studio` (dans LYBR-api)

---

## Design System

| Element | Valeur |
|---------|--------|
| Couleur Primaire | `#FB350E` (Rouge) |
| Couleur Sombre | `#29235C` (Violet) |
| Couleur Claire | `#F2F4F5` |
| Police Body | Satoshi (Regular, Medium, Bold) |
| Police Display | Kaushan Script |
| Icones | Font Awesome (centralisees dans `components/icons/`) |

---

## Roadmap

### Phase 1 — MVP (Complete)
- Cycle complet de reservation avec paiement Stripe
- CRUD Studios avec equipements et creneaux
- Systeme d'avis avec notation par etoiles
- i18n (FR/EN) avec detection automatique
- Vues Kanban et Calendrier pour les reservations
- Carte interactive pour l'exploration de studios
- Systeme de remboursement (artiste : paliers, host : integral)
- Payouts host (IBAN, commission 15%, gains 85%, SEPA admin)

### Phase 1.5 — Detail & Polish (Complete)
- Page detail de reservation web (deux colonnes, contact, paiement, actions)
- Systeme de couleurs unifie sur mobile
- Etats de chargement skeleton
- Cartes de remboursement redesignees

### Phase 2 — Messagerie & Temps Reel
- Chat in-app artistes <-> hosts (WebSocket)
- Notifications temps reel (upgrade du polling vers WebSocket)
- Push notifications mobile (Expo Push)
- Tests e2e et durcissement QA

### Phase 3 — Scaling & Polish
- Dashboard admin avec analytics
- OAuth (Google, Apple Sign-In)
- Stripe SDK natif mobile (upgrade du flow WebBrowser)
- Pipeline CI/CD
- Expansion internationale

---

## Documentation

- **[PROJECT_REFERENCE.md](./PROJECT_REFERENCE.md)** — Documentation technique complete
- **[AGENTS.md](./AGENTS.md)** — Guide pour le developpement assiste par IA
- **[MOBILE_APP.md](./MOBILE_APP.md)** — Documentation complete de l'app mobile
- **[PROJECT_ANALYSIS.md](./PROJECT_ANALYSIS.md)** — Analyse et etat du projet
- **[IMPLEMENTATION_GUIDE.md](./IMPLEMENTATION_GUIDE.md)** — Guide d'implementation Phase 1+
- **[PAYMENT_CODE_REVIEW.md](./PAYMENT_CODE_REVIEW.md)** — Revue de code du systeme de paiement
- **[SUPABASE_STORAGE_SETUP.md](./SUPABASE_STORAGE_SETUP.md)** — Configuration du stockage Supabase

---

## Contribuer

1. Creer une branche feature : `git checkout -b feature/super-feature`
2. Commiter les changements : `git commit -m 'Ajout super feature'`
3. Pusher la branche : `git push origin feature/super-feature`
4. Ouvrir une Pull Request

---
