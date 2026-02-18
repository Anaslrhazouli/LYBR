# 🎵 LYBR — Plateforme de Réservation de Studios

> _Documentation refresh: 2026-02-18_

## 🔄 Recent Pushes (2026-02-18)

- `bb348f8` — feat: enhance Discover and Map screens (mobile map UX, tab bar visibility controls, detail → map preselection, spacing/icon updates).
- `07f17ed` — enhance authentication error handling and user state management.
- Mobile auth bootstrap now preserves session on offline/network failures and logs out only on real auth errors (`401/403`).
- Quick diagnostics review on key touched mobile files reports no TypeScript errors.

> Une plateforme de réservation où les artistes découvrent des studios d'enregistrement/création, réservent des sessions et gèrent la collaboration avec les propriétaires.

![Status](https://img.shields.io/badge/Status-MVP%20Phase%201-green)
![Stack](https://img.shields.io/badge/Stack-NestJS%20%7C%20React%20%7C%20PostgreSQL-blue)

---

## 🎯 Vision

LYBR connecte les **artistes** à la recherche d'espaces créatifs avec les **hosts** qui possèdent des studios d'enregistrement, salles de répétition et installations de production. Pensez Airbnb, mais pour les studios de musique.

### Acteurs Principaux
- **Artiste** — Découvrir des studios, réserver des sessions, laisser des avis
- **Host** — Lister ses studios, gérer les disponibilités, accepter les réservations
- **Admin** — Modération de la plateforme & analytics (Phase 3)

---

## 🏗️ Structure du Projet

```
LYBR/
├── LYBR-api/          # Backend — NestJS + Prisma + PostgreSQL
├── LYBR-web/          # Frontend — React + Vite + TailwindCSS
├── LYBR-mobile/       # App Mobile — React Native + Expo (actif)
├── LYBR-infra/        # Infrastructure — Docker Compose
├── AGENTS.md          # Guide de collaboration AI/Dev
└── PROJECT_REFERENCE.md  # Documentation technique détaillée
```

---

## ✅ Fonctionnalités Actuelles (MVP Phase 1)

### Pour les Artistes
- 🔍 Découvrir des studios avec recherche & filtres (ville, prix, équipements)
- 🗺️ Explorer les studios sur carte interactive (web + mobile)
- 📅 Réserver des créneaux avec sélection flexible début/fin
- 💳 Payer la réservation via Stripe (booking créé après confirmation paiement)
- ⭐ Laisser des avis après les sessions terminées
- 📊 Suivre ses réservations (en attente, confirmées, annulées)
- 🗓️ Vue calendrier pour gérer ses réservations
- 🌍 Interface Français/Anglais

### Pour les Hosts
- 🏠 Créer et gérer ses studios avec liste d'équipements
- ⏰ Définir les créneaux de disponibilité
- ✅ Accepter ou refuser les demandes de réservation
- 📈 Voir toutes les réservations en vue Kanban ou Calendrier
- 💶 Consulter les gains et demander des payouts (IBAN, traitement admin)

### Mobile (Expo)
- 📱 App mobile artiste en production MVP (Discover, Booking, Notifications, Profile)
- 🗺️ Expérience map améliorée: comportement tab bar, sélection studio depuis la page détail
- 🔐 Résilience auth: une coupure réseau temporaire ne force plus la déconnexion
- 🖼️ Upload avatar + images studio avec validation stockage

---

## 🚀 Démarrage Rapide

### Prérequis
- Node.js 18+
- Docker & Docker Compose
- Git

### 1. Cloner le repo
```bash
git clone https://github.com/YOUR_USERNAME/lybr.git
cd lybr
```

### 2. Démarrer l'infrastructure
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

### 5. Accéder à l'app
- **Frontend** : http://localhost:5173
- **API Backend** : http://localhost:3000
- **Prisma Studio** : `npm run prisma:studio` (dans LYBR-api)

---

## 🎨 Design System

| Élément | Valeur |
|---------|--------|
| Couleur Primaire | `#FB350E` (Rouge) |
| Couleur Sombre | `#29235C` (Violet) |
| Couleur Claire | `#F2F4F5` |
| Police Body | Satoshi |
| Police Display | Kaushan Script |

---

## 🛣️ Roadmap

### ✅ Phase 1 — MVP (Actuel)
- Cycle complet de réservation
- CRUD Studios avec équipements
- Système d'avis
- i18n (FR/EN)
- Vue calendrier

### 🔜 Phase 2 — Paiements & Messagerie
- Messagerie in-app artistes ↔ hosts
- Chat in-app entre artistes & hosts
- Notifications temps réel (WebSocket)
- Durcissement QA (tests e2e + monitoring)

### 📊 Phase 3 — Scaling & Polish
- Dashboard admin avec analytics
- Expansion mobile (features hôte + optimisation perf)
- Pipeline CI/CD
- Recherche avancée (vue carte)

---

## 📚 Documentation

- **[PROJECT_REFERENCE.md](./PROJECT_REFERENCE.md)** — Documentation technique complète
- **[AGENTS.md](./AGENTS.md)** — Guide pour le développement assisté par IA

---

## 🤝 Contribuer

1. Créer une branche feature : `git checkout -b feature/super-feature`
2. Commiter les changements : `git commit -m 'Ajout super feature'`
3. Pusher la branche : `git push origin feature/super-feature`
4. Ouvrir une Pull Request

---

