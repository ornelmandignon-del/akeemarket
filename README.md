# Akeemarket — Marketplace multi-vendeurs

> **Achetez malin, vendez librement**

Marketplace complète (Next.js 14 App Router, TypeScript, Tailwind, Prisma) avec trois espaces — **client**, **vendeur**, **admin** —, authentification, panier multi-vendeurs, checkout 3 étapes, portefeuille vendeur, modération, i18n FR/EN/IT, mode sombre, PWA et données de démonstration.

---

## 1. Démarrage rapide (2 minutes)

```bash
npm install
cp .env.example .env        # puis modifiez AKEE_JWT_SECRET
npm run setup               # prisma generate + db push + seed
npm run dev                 # http://localhost:3000
```

`npm run setup` crée la base SQLite locale `prisma/akeemarket_db.db` et injecte les données de démonstration.

### Comptes de démonstration

| Espace | Email | Mot de passe |
| --- | --- | --- |
| Client | `client@akeemarket.com` | `Client123!` |
| Vendeur | `vendeur@akeemarket.com` | `Vendeur123!` |
| Admin | `admin@akeemarket.com` | `Admin123!` |

Vendeurs secondaires (mot de passe `Vendeur123!`) : `sahel.tech@akeemarket.com`, `maison.naya@akeemarket.com`, `karite.co@akeemarket.com`.

Codes promo de démo : `BIENVENUE10` (−10 % dès 30 €), `AKEE20` (−20 € dès 150 €), `FLASH15` (−15 % dès 50 €).

---

## 2. Scripts

| Commande | Rôle |
| --- | --- |
| `npm run dev` | Serveur de développement (port 3000) |
| `npm run build` | `prisma generate` + build Next.js de production |
| `npm start` | Serveur de production |
| `npm run typecheck` | Vérification TypeScript stricte |
| `npm test` | Tests unitaires (node:test + tsx) |
| `npm run db:push` | Synchronise le schéma Prisma |
| `npm run db:migrate` | Crée une migration Prisma |
| `npm run db:seed` | Réinitialise et remplit la base de démo |
| `npm run db:studio` | Interface Prisma Studio |
| `npm run orders:expire` | Annule les commandes non payées de plus de 48 h (à lancer par cron) |

---

## 3. Arborescence

```
akeemarket/
├── prisma/
│   ├── schema.prisma          # 20 modèles (User, Vendor, Product, Order, Wallet…)
│   └── seed.ts                # 24 produits, 4 boutiques, commandes, avis, coupons
├── public/                    # icône PWA, service worker, page offline
├── postman/                   # collection API
├── tests/                     # tests unitaires
├── .github/workflows/ci.yml   # CI : install → seed → typecheck → tests → build
├── docker-compose.yml         # PostgreSQL + application
├── Dockerfile
└── src/
    ├── app/
    │   ├── page.tsx                 # Accueil (bannière, catégories, vedettes, promos, avis)
    │   ├── products/                # Catalogue + fiche produit
    │   ├── categories/  vendors/    # Catégories, boutiques
    │   ├── cart/  checkout/         # Panier multi-vendeurs, checkout 3 étapes, confirmation
    │   ├── login/ register/ forgot-password/ reset-password/ verify-email/
    │   ├── account/                 # Espace client (8 pages)
    │   ├── vendor/                  # Espace vendeur (dashboard, produits, commandes, finances, avis, boutique)
    │   ├── admin/                   # Espace admin (10 modules)
    │   ├── blog/  faq/  help/  about/  contact/  legal/[slug]/
    │   ├── api/                     # /api/products, /api/health, exports RGPD & CSV
    │   ├── actions/                 # Server Actions (auth, cart, account, vendor, admin, shop)
    │   └── sitemap.ts  robots.ts  manifest.ts
    ├── components/                  # Header, Footer, cards, dashboard, charts, chatbot, formulaires
    ├── lib/                         # prisma, auth (JWT/bcrypt), cart, i18n, utils, content
    └── middleware.ts                # Protection des routes /account /vendor /admin /checkout
```

---

## 4. Fonctionnalités implémentées

### Espace client
Accueil éditorial, catalogue avec filtres (catégorie, vendeur, prix, note, stock, promos), tri, pagination, fiche produit (galerie lightbox, variantes, stock, avis, produits similaires, wishlist, message vendeur), panier **groupé par vendeur** avec frais de port par boutique et codes promo, checkout en 3 étapes (adresse → livraison → paiement), suivi de commande, facture imprimable/PDF (impression navigateur), retours, messagerie, notifications, adresses multiples, profil, points de fidélité, parrainage, export RGPD.

### Espace vendeur
Dashboard (revenus, commandes, vues, conversion, graphiques 7 jours), catalogue CRUD avec brouillon/publication, stocks faibles, commandes + statuts + numéro de suivi, portefeuille (solde, en attente, transactions, demande de retrait), avis avec réponses, KYC/boutique, export CSV produits.

### Espace admin
Dashboard GMV/commission/utilisateurs, graphiques, gestion utilisateurs (activer/suspendre/bannir), validation vendeurs & KYC, modération produits, commandes globales, catégories (arborescence), codes promo, support/tickets, journal d'audit, paramètres (commission, TVA, devise, emails), langues & devises.

### Transversal
Auth email/mot de passe (bcrypt + JWT `jose` en cookie httpOnly), rate limiting sur login/inscription/mot de passe, vérification email, reset mot de passe, rôles + middleware, CSRF via cookies SameSite, validation serveur des stocks et montants, i18n FR/EN/IT, mode sombre, PWA offline, sitemap/robots, Schema.org via métadonnées, chatbot support à règles, messagerie, notifications.

---

## 5. Prisma & PostgreSQL

Le schéma `prisma/schema.prisma` utilise **SQLite par défaut** pour que le projet démarre sans serveur. Tous les types sont compatibles PostgreSQL.

**Passer en PostgreSQL :**

1. Dans `prisma/schema.prisma`, remplacez `provider = "sqlite"` par `provider = "postgresql"`.
2. Dans `.env` :
   ```env
   AKEE_DATABASE_URL="postgresql://akee:akee@localhost:5432/akeemarket_db?schema=public"
   ```
3. `npm run db:push && npm run db:seed`

Ou lancez tout avec Docker (PostgreSQL 16 + app) :

```bash
docker compose up --build
```

> Si vous changez le provider, pensez à repasser `provider` sur `postgresql` aussi avant `docker compose up`.

---

## 6. Variables d'environnement

Toutes les variables sont préfixées `AKEE_`. Voir `.env.example`.

| Variable | Obligatoire | Rôle |
| --- | --- | --- |
| `AKEE_DATABASE_URL` | oui | SQLite (`file:./akeemarket_db.db`) ou PostgreSQL |
| `AKEE_JWT_SECRET` | oui | Signature des sessions (32+ caractères) |
| `AKEE_NEXT_PUBLIC_URL` | non | URL publique (sitemap, liens) |
| `AKEE_STRIPE_SECRET` / `AKEE_PAYPAL_SECRET` | non | Paiements réels (le checkout est simulé sans clé) |
| `AKEE_RESEND_API_KEY`, `AKEE_MAIL_FROM` | non | Emails transactionnels |
| `AKEE_CLOUDINARY_*` / `AKEE_MEILISEARCH_*` | non | Médias et recherche externe (fallback SQL fourni) |
| `AKEE_DEFAULT_COMMISSION`, `AKEE_DEFAULT_CURRENCY` | non | Paramètres marketplace |

---

## 7. Sécurité

- Mots de passe **bcrypt** (coût 10), jamais exposés par l'API d'export.
- Sessions **JWT HS256** signées, cookie `httpOnly`, `sameSite=lax`, `secure` en production.
- Middleware de protection des routes privées + vérification de rôle côté serveur (`requireUser`).
- Rate limiting sur connexion, inscription, mot de passe oublié.
- Vérification serveur des prix, stocks et commissions lors du checkout.
- En-têtes de sécurité (`X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`).
- Journal d'audit des actions sensibles (validation vendeur, modération, statuts, paramètres).
- Prisma = requêtes paramétrées (protection injection SQL) ; contenu utilisateur échappé par React (XSS).

**Avant production :** remplacez `AKEE_JWT_SECRET`, activez HTTPS, branchez Stripe/PayPal, configurez un vrai envoi d'email, et utilisez PostgreSQL sauvegardé.

---

## 8. Tests & CI

```bash
npm test          # 37 tests : utilitaires, emails (mode démo), argent (paiement, double clic, coupon, annulation, remboursement, portefeuille, stock, notifications), droits vendeur et statut des commandes multi-vendeurs
npm run typecheck
npm run build
```

Les tests d'argent utilisent leur propre base `prisma/test_market.db`, recréée par `npm run pretest` (via `prisma db push`). Votre base de travail n'est pas touchée.

La CI GitHub Actions (`.github/workflows/ci.yml`) reproduit ces étapes avec une base SQLite seedée.

---

## 9. API

| Méthode | Route | Description |
| --- | --- | --- |
| GET | `/api/products?q=&category=&vendor=&min=&max=&page=&limit=` | Recherche produits (JSON, fallback SQL) |
| GET | `/api/health` | État du service + base |
| GET | `/api/account/export` | Export RGPD (session) |
| GET | `/api/vendor/products/export` | Export CSV vendeur (session) |
| GET | `/sitemap.xml`, `/robots.txt`, `/manifest.webmanifest` | SEO / PWA |

Collection Postman : `postman/Akeemarket.postman_collection.json`.

---

## 10. Notes d'implémentation

- **Paiements** : le tunnel est fonctionnel en mode démo (aucun débit). Stripe/PayPal se branchent dans `src/app/actions/cart.ts` (`checkoutAction`) avec les variables `AKEE_*`.
- **Emails** : avec `AKEE_RESEND_API_KEY` et `AKEE_MAIL_FROM`, les emails (vérification, mot de passe, commande payée, expédition, remboursement) partent via Resend. Sans clé, ils sont écrits dans le journal du serveur et les liens restent affichés à l'écran (mode démo).
- **Recherche** : fallback SQL prêt ; Meilisearch se branche dans `/api/products` et `src/app/products/page.tsx`.
- **Messagerie** : persistance en base et notifications ; le temps réel (Socket.io/Pusher) reste à brancher.
- **Factures** : page facture avec impression navigateur (« Enregistrer en PDF »).
- **OAuth** : boutons présents, à activer avec `AKEE_GOOGLE_CLIENT_ID` / `AKEE_FACEBOOK_CLIENT_ID`.

---

© 2026 Akeemarket — projet de démonstration complet, prêt à être étendu.
