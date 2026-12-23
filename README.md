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

`npm run setup` synchronise le schéma PostgreSQL défini par `AKEE_DATABASE_URL` et injecte les données de démonstration. Pour une base locale, `.env.example` correspond au service PostgreSQL de `docker-compose.yml` (`docker compose up -d db`).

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
| `npm run db:seed` | Réinitialise et remplit la base de démo (bloqué si un catalogue a été importé) |
| `npm run db:studio` | Interface Prisma Studio |
| `npm run catalogue:import` | Importe le catalogue depuis `abt-export/products.csv` (remplace le catalogue actuel) |
| `npm run categories:prune` | Simplifie l'arbre des catégories (garde les racines et les sous-catégories de 2 produits ou plus) |
| `npm run catalogue:unpriced` | Liste les fiches sans prix, ou enregistre un prix pour une fiche |
| `npm run orders:expire` | Annule les commandes non payées de plus de 48 h (à lancer par cron) |

### Catalogue importé et seed

**Import du catalogue**

```bash
npm run catalogue:import
```

Le script lit `../abt-export/products.csv` et copie les images de `../abt-export/images` vers `public/img/catalogue`.

Ce qu'il fait :
- supprime les produits, catégories, avis, favoris et commandes existants ;
- crée ou réutilise la boutique « Akeemarket Store » ;
- crée les catégories puis les produits ;
- élague les catégories trop fines ;
- crée les fiches sans prix en `DRAFT` ;
- écrit le réglage `catalogueImported`, qui bloque le seed.

**Élagage des catégories**

```bash
npm run categories:prune
```

Garde les catégories racines et les sous-catégories qui portent au moins 2 produits. Les produits des sous-catégories supprimées remontent au parent.

L'import lance cet élagage automatiquement. La commande séparée sert à le relancer seul.

**Fiches sans prix**

Une fiche dont la source n'affiche pas de prix est créée en `DRAFT`, avec un prix à 0. Pour les voir :

```bash
npm run catalogue:unpriced
```

Pour enregistrer un prix et publier la fiche :

```bash
npm run catalogue:unpriced -- --slug=garmin-tactix-8-solar-elite --price=1299 --compare=1499
```

`--price` est en euros. `--compare` est facultatif : c'est le prix barré, gardé seulement s'il est plus haut que le prix.

`npm run db:seed` efface les produits, les catégories et les commandes. Pour protéger un catalogue importé, deux garde-fous existent :

- `prisma/import-catalogue.ts` écrit le réglage `catalogueImported` dans la base après l'import.
- `prisma/seed.ts` lit ce réglage. S'il existe, le seed s'arrête avec un message et ne touche à rien.

Pour revenir volontairement aux données de démo, forcez le seed :

```bash
AKEE_SEED_FORCE=1 npm run db:seed
```

Un environnement neuf n'a pas ce réglage : le seed s'exécute normalement.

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

Le schéma `prisma/schema.prisma` utilise **PostgreSQL** (`provider = "postgresql"`).

**Base locale :**

1. Lancez le service PostgreSQL de `docker-compose.yml` :
   ```bash
   docker compose up -d db
   ```
2. Dans `.env`, reprenez l'exemple de `.env.example` :
   ```env
   AKEE_DATABASE_URL="postgresql://akee:akee@localhost:5432/akeemarket_db?schema=public"
   ```
3. `npm run db:push && npm run db:seed`

Ou lancez tout avec Docker (PostgreSQL 16 + app) :

```bash
docker compose up --build
```

Pour Vercel ou un autre hébergement, utilisez une base PostgreSQL hébergée (par exemple Neon) avec `?sslmode=require` dans `AKEE_DATABASE_URL`.

---

## 6. Variables d'environnement

Toutes les variables sont préfixées `AKEE_`. Voir `.env.example`.

| Variable | Obligatoire | Rôle |
| --- | --- | --- |
| `AKEE_DATABASE_URL` | oui | URL PostgreSQL (locale ou hébergée) |
| `AKEE_TEST_DATABASE_URL` | non | URL PostgreSQL dédiée aux tests (défaut : `postgresql://akee:akee@localhost:5432/akeemarket_test?schema=public`) |
| `AKEE_JWT_SECRET` | oui | Signature des sessions (32+ caractères) |
| `AKEE_NEXT_PUBLIC_URL` | non | URL publique (sitemap, liens) |
| `AKEE_STRIPE_SECRET` / `AKEE_PAYPAL_SECRET` | non | Paiements réels (le checkout est simulé sans clé) |
| `AKEE_RESEND_API_KEY`, `AKEE_MAIL_FROM` | non | Emails transactionnels (repli si rien n'est saisi dans Admin › Paramètres) |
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
npm test          # 43 tests : utilitaires, emails (mode démo), argent (paiement, double clic, coupon, annulation, remboursement, portefeuille, stock, notifications), droits vendeur et statut des commandes multi-vendeurs
npm run typecheck
npm run build
```

Les tests qui touchent la base utilisent leur propre base PostgreSQL `akeemarket_test` (`AKEE_TEST_DATABASE_URL`), recréée par `npm run pretest` (via `prisma db push --force-reset`). Ne pointez jamais `AKEE_TEST_DATABASE_URL` vers votre base de travail ou de production.

La CI GitHub Actions (`.github/workflows/ci.yml`) lance un service PostgreSQL 16, crée la base `akeemarket_test`, seed la base `akeemarket_db` et exécute typecheck, tests et build.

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
- **Emails** : la clé Resend et l'expéditeur se saisissent dans Admin › Paramètres › Emails d'envoi (stockés en base, clé jamais réaffichée). `AKEE_RESEND_API_KEY` et `AKEE_MAIL_FROM` servent de repli. Sans clé, les emails (vérification, mot de passe, commande payée, expédition, remboursement, confirmation de virement) sont écrits dans le journal du serveur (mode démo).
- **Recherche** : fallback SQL prêt ; Meilisearch se branche dans `/api/products` et `src/app/products/page.tsx`.
- **Messagerie** : persistance en base et notifications ; le temps réel (Socket.io/Pusher) reste à brancher.
- **Factures** : page facture avec impression navigateur (« Enregistrer en PDF »).
- **OAuth** : boutons présents, à activer avec `AKEE_GOOGLE_CLIENT_ID` / `AKEE_FACEBOOK_CLIENT_ID`.

---

© 2026 Akeemarket — projet de démonstration complet, prêt à être étendu.
