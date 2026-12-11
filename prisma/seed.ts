import { PrismaClient } from "@prisma/client";
import { buildProductSearchText } from "../src/lib/product-search";
import bcrypt from "bcryptjs";
import crypto from "node:crypto";

const prisma = new PrismaClient();

const img = (seed: string) => `https://picsum.photos/seed/${seed}/900/900`;

// Local studio shots used on the storefront
const shots: Record<string, string> = {
  "robe-wax-elegance": "/img/product-robe.webp",
  "ensemble-bogolan-homme": "/img/product-ensemble.webp",
  "sac-cabas-cuir-wax": "/img/product-sac.webp",
  "foulard-soie-imprime": "/img/product-foulard.webp",
  "chemise-lin-brodee": "/img/product-chemise.webp",
  "sandales-cuir-tresse": "/img/product-sandales.webp",
  "ecouteurs-sans-fil-pro": "/img/product-ecouteurs.webp",
  "enceinte-bluetooth-nomade": "/img/product-enceinte.webp",
  "montre-connectee-fit-2": "/img/product-montre.webp",
  "chargeur-solaire-portable": "/img/product-chargeur.webp",
  "support-telephone-voiture": "/img/product-support.webp",
  "clavier-mecanique-compact": "/img/product-clavier.webp",
  "lampe-rotin-tresse": "/img/product-lampe.webp",
  "coussin-bogolan": "/img/product-coussin.webp",
  "vase-terre-cuite": "/img/product-vase.webp",
  "tapis-berbere-160x230": "/img/product-tapis.webp",
  "set-4-verres-souffles": "/img/product-verres.webp",
  "tableau-abstrait-kente": "/img/product-tableau.webp",
  "beurre-karite-brut-250g": "/img/product-karite.webp",
  "savon-noir-africain": "/img/product-savon.webp",
  "huile-baobab-100ml": "/img/product-huile.webp",
  "coffret-soin-visage": "/img/product-coffret.webp",
  "panier-tresse-decoratif": "/img/product-panier.webp",
  "cafe-arabica-500g": "/img/product-cafe.webp",
};

// Extra shots for the featured products (gallery on the product page)
const gallery: Record<string, string[]> = {
  "robe-wax-elegance": ["/img/product-robe-2.webp", "/img/product-robe-3.webp"],
  "ensemble-bogolan-homme": ["/img/product-ensemble-2.webp", "/img/product-ensemble-3.webp"],
  "ecouteurs-sans-fil-pro": ["/img/product-ecouteurs-2.webp", "/img/product-ecouteurs-3.webp"],
  "montre-connectee-fit-2": ["/img/product-montre-2.webp", "/img/product-montre-3.webp"],
  "lampe-rotin-tresse": ["/img/product-lampe-2.webp", "/img/product-lampe-3.webp"],
  "tapis-berbere-160x230": ["/img/product-tapis-2.webp", "/img/product-tapis-3.webp"],
  "beurre-karite-brut-250g": ["/img/product-karite-2.webp", "/img/product-karite-3.webp"],
};

const categoryShots: Record<string, string> = {
  "mode-textiles": "/img/product-robe.webp",
  electronique: "/img/product-ecouteurs.webp",
  "maison-deco": "/img/product-lampe.webp",
  "beaute-soins": "/img/product-karite.webp",
  artisanat: "/img/product-panier.webp",
  alimentation: "/img/product-cafe.webp",
};

async function main() {
  // Garde : ne pas écraser un catalogue importé (voir prisma/import-catalogue.ts).
  // Un environnement neuf n'a pas ce réglage : le seed reste le comportement par défaut.
  const imported = await prisma.setting.findUnique({ where: { key: "catalogueImported" } });
  if (imported && process.env.AKEE_SEED_FORCE !== "1") {
    console.error("Seed annulé : un catalogue a été importé le " + imported.value + ".");
    console.error("Ce seed effacerait tous les produits, catégories et commandes.");
    console.error("Pour effacer ce catalogue et revenir aux données de démo :");
    console.error("  AKEE_SEED_FORCE=1 npm run db:seed");
    process.exit(1);
  }

  console.log("🌱  Seed Akeemarket…");

  // Clean (order matters)
  await prisma.transaction.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.review.deleteMany();
  await prisma.wishlist.deleteMany();
  await prisma.variant.deleteMany();
  await prisma.product.deleteMany();
  await prisma.coupon.deleteMany();
  await prisma.message.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.ticket.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.passwordReset.deleteMany();
  await prisma.address.deleteMany();
  await prisma.wallet.deleteMany();
  await prisma.vendorMember.deleteMany();
  await prisma.vendor.deleteMany();
  await prisma.category.deleteMany();
  await prisma.user.deleteMany();
  await prisma.setting.deleteMany();

  const pwd = (p: string) => bcrypt.hashSync(p, 10);
  const ref = () => crypto.randomBytes(4).toString("hex").toUpperCase();

  const admin = await prisma.user.create({
    data: {
      email: "admin@akeemarket.com",
      password: pwd("Admin123!"),
      name: "Aminata Diallo",
      role: "ADMIN",
      verified: true,
      referralCode: ref(),
      avatar: img("admin-akee"),
    },
  });

  const client = await prisma.user.create({
    data: {
      email: "client@akeemarket.com",
      password: pwd("Client123!"),
      name: "Koffi Mensah",
      role: "CLIENT",
      verified: true,
      loyaltyPoints: 320,
      referralCode: ref(),
      avatar: img("client-akee"),
      addresses: {
        create: [
          {
            label: "Domicile",
            fullName: "Koffi Mensah",
            phone: "+33 6 12 34 56 78",
            line1: "12 rue de la Paix",
            city: "Paris",
            postalCode: "75002",
            country: "France",
            isDefault: true,
          },
          {
            label: "Bureau",
            fullName: "Koffi Mensah",
            phone: "+33 6 12 34 56 78",
            line1: "8 avenue des Arts",
            city: "Lyon",
            postalCode: "69001",
            country: "France",
          },
        ],
      },
    },
  });

  const vendorUser = await prisma.user.create({
    data: {
      email: "vendeur@akeemarket.com",
      password: pwd("Vendeur123!"),
      name: "Awa Traoré",
      role: "VENDEUR",
      verified: true,
      referralCode: ref(),
      avatar: img("vendor-awa"),
    },
  });

  const catData = [
    { name: "Mode & Textiles", slug: "mode-textiles", icon: "Shirt" },
    { name: "Électronique", slug: "electronique", icon: "Smartphone" },
    { name: "Maison & Déco", slug: "maison-deco", icon: "Home" },
    { name: "Beauté & Soins", slug: "beaute-soins", icon: "Sparkles" },
    { name: "Artisanat", slug: "artisanat", icon: "Palette" },
    { name: "Alimentation", slug: "alimentation", icon: "ShoppingBasket" },
  ];

  const categories: Record<string, { id: string }> = {};
  for (const [i, c] of catData.entries()) {
    categories[c.slug] = await prisma.category.create({
      data: { ...c, image: categoryShots[c.slug] ?? img(`cat-${c.slug}`), position: i, description: `Découvrez notre sélection ${c.name.toLowerCase()} venue d'Afrique et d'ailleurs.` },
    });
  }
  // sub-categories
  const sub = [
    { name: "Robes & Ensembles", slug: "robes-ensembles", parent: "mode-textiles" },
    { name: "Sacs & Accessoires", slug: "sacs-accessoires", parent: "mode-textiles" },
    { name: "Téléphones", slug: "telephones", parent: "electronique" },
    { name: "Audio", slug: "audio", parent: "electronique" },
    { name: "Décoration", slug: "decoration", parent: "maison-deco" },
    { name: "Cosmétiques naturels", slug: "cosmetiques-naturels", parent: "beaute-soins" },
  ];
  for (const s of sub) {
    categories[s.slug] = await prisma.category.create({
      data: { name: s.name, slug: s.slug, parentId: categories[s.parent].id, image: img(`cat-${s.slug}`) },
    });
  }

  const vendorsSpec = [
    {
      shopName: "Awa Créations",
      slug: "awa-creations",
      description: "Prêt-à-porter africain contemporain, cousu main à Abidjan. Wax, bogolan et lin naturel.",
      city: "Abidjan",
      country: "Côte d'Ivoire",
      rating: 4.8,
      reviewCount: 126,
      commission: 10,
      logo: img("awa-logo"),
      banner: img("awa-banner"),
      commissionOwner: false,
    },
    {
      shopName: "Sahel Tech",
      slug: "sahel-tech",
      description: "Accessoires électroniques certifiés, garantie 24 mois, livraison rapide.",
      city: "Dakar",
      country: "Sénégal",
      rating: 4.5,
      reviewCount: 89,
      commission: 12,
      logo: img("sahel-logo"),
      banner: img("sahel-banner"),
      commissionOwner: false,
    },
    {
      shopName: "Maison Naya",
      slug: "maison-naya",
      description: "Décoration et artisanat pour une maison chaleureuse.",
      city: "Casablanca",
      country: "Maroc",
      rating: 4.9,
      reviewCount: 54,
      commission: 10,
      logo: img("naya-logo"),
      banner: img("naya-banner"),
      commissionOwner: false,
    },
    {
      shopName: "Karité & Co",
      slug: "karite-co",
      description: "Cosmétiques naturels au karité, sans parabène, fabriqués localement.",
      city: "Ouagadougou",
      country: "Burkina Faso",
      rating: 4.7,
      reviewCount: 71,
      commission: 10,
      logo: img("karite-logo"),
      banner: img("karite-banner"),
      commissionOwner: false,
    },
  ];

  const vendors: { id: string; userId: string; commission: number }[] = [];
  for (const [i, v] of vendorsSpec.entries()) {
    let userId = vendorUser.id;
    if (i > 0) {
      const u = await prisma.user.create({
        data: {
          email: `${v.slug.replace("-", ".")}@akeemarket.com`,
          password: pwd("Vendeur123!"),
          name: v.shopName,
          role: "VENDEUR",
          verified: true,
          referralCode: ref(),
          avatar: v.logo,
        },
      });
      userId = u.id;
    }
    const created = await prisma.vendor.create({
      data: {
        userId,
        shopName: v.shopName,
        slug: v.slug,
        description: v.description,
        city: v.city,
        country: v.country,
        rating: v.rating,
        reviewCount: v.reviewCount,
        commission: v.commission,
        logo: v.logo,
        banner: v.banner,
        status: "APPROVED",
        kycStatus: "VERIFIED",
        plan: i === 0 ? "PRO" : "FREE",
        iban: "FR76 3000 4000 0300 0000 0000 123",
        returnPolicy: "Retour accepté sous 14 jours, produit non porté et emballage d'origine.",
        createdAt: new Date(Date.now() - (30 - i * 5) * 86400000),
      },
    });
    await prisma.wallet.create({ data: { vendorId: created.id, balance: 0, currency: "EUR" } });
    await prisma.vendorMember.create({
      data: { vendorId: created.id, email: `manager.${v.slug}@akeemarket.com`, name: "Manager Boutique", role: "MANAGER" },
    });
    vendors.push({ id: created.id, userId, commission: v.commission });
  }

  const productsSpec: {
    name: string; slug: string; cat: string; price: number; compare?: number; stock: number;
    brand: string; v: number; featured?: boolean; sold?: number; rating?: number; reviews?: number;
    desc: string; variants?: [string, string, number][];
  }[] = [
    { name: "Robe Wax Élégance", slug: "robe-wax-elegance", cat: "mode-textiles", price: 89.9, compare: 119, stock: 24, brand: "Awa Créations", v: 0, featured: true, sold: 142, rating: 4.8, reviews: 3, desc: "Robe longue en wax véritable, coupe cintrée et finitions soignées. Tissu respirant, idéale pour les cérémonies comme le quotidien.", variants: [["Taille", "S", 0], ["Taille", "M", 0], ["Taille", "L", 0], ["Taille", "XL", 5]] },
    { name: "Ensemble Bogolan Homme", slug: "ensemble-bogolan-homme", cat: "mode-textiles", price: 129, stock: 15, brand: "Awa Créations", v: 0, featured: true, sold: 87, rating: 4.6, reviews: 2, desc: "Ensemble chemise et pantalon en bogolan authentique, teinté à la main au Mali." },
    { name: "Sac Cabas Cuir & Wax", slug: "sac-cabas-cuir-wax", cat: "sacs-accessoires", price: 74.5, compare: 95, stock: 31, brand: "Awa Créations", v: 0, sold: 65, rating: 4.7, reviews: 2, desc: "Cabas spacieux alliant cuir pleine fleur et panneaux de wax colorés. Doublure coton." },
    { name: "Foulard Soie Imprimé", slug: "foulard-soie-imprime", cat: "sacs-accessoires", price: 39, stock: 50, brand: "Awa Créations", v: 0, sold: 40, rating: 4.5, desc: "Foulard 100% soie, 90x90 cm, motifs géométriques inspirés des tissus kentés." },
    { name: "Chemise Lin Brodée", slug: "chemise-lin-brodee", cat: "mode-textiles", price: 65, stock: 18, brand: "Awa Créations", v: 0, desc: "Chemise en lin lavé avec broderie main sur le col. Unisexe.", variants: [["Taille", "S", 0], ["Taille", "M", 0], ["Taille", "L", 0]] },
    { name: "Sandales Cuir Tressé", slug: "sandales-cuir-tresse", cat: "sacs-accessoires", price: 54.9, stock: 22, brand: "Awa Créations", v: 0, desc: "Sandales en cuir tressé main, semelle confort. Fabriquées à Marrakech." },
    { name: "Écouteurs Sans Fil Pro", slug: "ecouteurs-sans-fil-pro", cat: "audio", price: 79.9, compare: 99, stock: 64, brand: "Sahel Tech", v: 1, featured: true, sold: 233, rating: 4.4, reviews: 2, desc: "Réduction de bruit active, 30 h d'autonomie, Bluetooth 5.3, étui de charge USB-C." },
    { name: "Enceinte Bluetooth Nomade", slug: "enceinte-bluetooth-nomade", cat: "audio", price: 59, stock: 41, brand: "Sahel Tech", v: 1, sold: 118, rating: 4.3, desc: "Enceinte étanche IPX7, 20 h d'autonomie, basses renforcées. Parfaite pour l'extérieur." },
    { name: "Montre Connectée Fit 2", slug: "montre-connectee-fit-2", cat: "telephones", price: 119, compare: 149, stock: 27, brand: "Sahel Tech", v: 1, featured: true, sold: 190, rating: 4.5, reviews: 2, desc: "Suivi cardio, GPS, 14 jours d'autonomie, écran AMOLED. Compatible iOS et Android." },
    { name: "Chargeur Solaire Portable", slug: "chargeur-solaire-portable", cat: "telephones", price: 34.9, stock: 80, brand: "Sahel Tech", v: 1, sold: 96, rating: 4.2, desc: "Batterie 20 000 mAh avec panneau solaire, deux ports USB. Idéal en déplacement." },
    { name: "Support Téléphone Voiture", slug: "support-telephone-voiture", cat: "telephones", price: 19.9, stock: 120, brand: "Sahel Tech", v: 1, desc: "Support magnétique rotatif 360°, fixation solide sur grille d'aération." },
    { name: "Clavier Mécanique Compact", slug: "clavier-mecanique-compact", cat: "electronique", price: 89, stock: 12, brand: "Sahel Tech", v: 1, sold: 34, rating: 4.6, desc: "Clavier 75% sans fil, switchs rouges, rétroéclairage RGB." },
    { name: "Lampe Rotin Tressé", slug: "lampe-rotin-tresse", cat: "decoration", price: 49.9, stock: 26, brand: "Maison Naya", v: 2, featured: true, sold: 78, rating: 4.9, reviews: 2, desc: "Suspension en rotin tressé main, diamètre 40 cm, douille E27. Ambiance chaleureuse." },
    { name: "Coussin Bogolan", slug: "coussin-bogolan", cat: "decoration", price: 29.9, stock: 55, brand: "Maison Naya", v: 2, sold: 64, rating: 4.7, desc: "Housse de coussin 45x45 cm en bogolan, fermeture zip, garnissage inclus." },
    { name: "Vase Terre Cuite", slug: "vase-terre-cuite", cat: "maison-deco", price: 44, stock: 19, brand: "Maison Naya", v: 2, sold: 42, rating: 4.6, desc: "Vase artisanal en terre cuite émaillée, façonné à la main, 35 cm." },
    { name: "Tapis Berbère 160x230", slug: "tapis-berbere-160x230", cat: "maison-deco", price: 189, compare: 240, stock: 7, brand: "Maison Naya", v: 2, featured: true, sold: 29, rating: 4.9, desc: "Tapis berbère noué main, laine vierge, motifs traditionnels du Moyen Atlas." },
    { name: "Set 4 Verres Soufflés", slug: "set-4-verres-souffles", cat: "decoration", price: 36, stock: 33, brand: "Maison Naya", v: 2, sold: 51, desc: "Quatre verres en verre soufflé à la bouche, légères variations de teinte." },
    { name: "Tableau Abstrait Kente", slug: "tableau-abstrait-kente", cat: "artisanat", price: 129, stock: 9, brand: "Maison Naya", v: 2, sold: 18, rating: 4.8, desc: "Peinture acrylique sur toile 60x80 cm, inspirée des motifs kentés." },
    { name: "Beurre de Karité Brut 250g", slug: "beurre-karite-brut-250g", cat: "beaute-soins", price: 14.9, stock: 140, brand: "Karité & Co", v: 3, featured: true, sold: 312, rating: 4.9, reviews: 3, desc: "Beurre de karité non raffiné, pressé à froid au Burkina Faso. Sans additif." },
    { name: "Savon Noir Africain", slug: "savon-noir-africain", cat: "cosmetiques-naturels", price: 9.5, stock: 210, brand: "Karité & Co", v: 3, sold: 187, rating: 4.7, desc: "Savon noir traditionnel à base de cendres de cabosse et huile de palmiste." },
    { name: "Huile de Baobab 100ml", slug: "huile-baobab-100ml", cat: "cosmetiques-naturels", price: 18.9, stock: 88, brand: "Karité & Co", v: 3, sold: 121, rating: 4.8, desc: "Huile pressée à froid, nourrissante pour cheveux et peau." },
    { name: "Coffret Soin Visage", slug: "coffret-soin-visage", cat: "beaute-soins", price: 49.9, compare: 64, stock: 24, brand: "Karité & Co", v: 3, sold: 57, rating: 4.6, desc: "Coffret 3 pièces : savon doux, sérum baobab et baume karité." },
    { name: "Panier Tressé Décoratif", slug: "panier-tresse-decoratif", cat: "artisanat", price: 32, stock: 40, brand: "Karité & Co", v: 3, sold: 44, desc: "Panier en fibres naturelles tressées main, 30 cm." },
    { name: "Café Arabica 500g", slug: "cafe-arabica-500g", cat: "alimentation", price: 16.5, stock: 75, brand: "Karité & Co", v: 3, sold: 132, rating: 4.7, desc: "Grains d'arabica torréfiés artisanalement, notes fruitées et cacao." },
  ];

  const createdProducts: { id: string; vendorId: string; price: number; name: string }[] = [];
  for (const [i, p] of productsSpec.entries()) {
    const vendor = vendors[p.v];
    const product = await prisma.product.create({
      data: {
        vendorId: vendor.id,
        categoryId: categories[p.cat].id,
        name: p.name,
        slug: p.slug,
        description: p.desc,
        shortDescription: p.desc.slice(0, 90) + "…",
        price: Math.round(p.price * 100),
        comparePrice: p.compare ? Math.round(p.compare * 100) : null,
        stock: p.stock,
        images: JSON.stringify([shots[p.slug] ?? img(p.slug), ...(gallery[p.slug] ?? [])]),
        brand: p.brand,
        status: "ACTIVE",
        featured: !!p.featured,
        sold: p.sold ?? 0,
        rating: p.rating ?? 0,
        reviewCount: p.reviews ?? 0,
        views: (p.sold ?? 10) * 12,
        seoTitle: `${p.name} — ${p.brand} | Akeemarket`,
        seoDescription: p.desc.slice(0, 150),
        searchText: buildProductSearchText({ name: p.name, shortDescription: p.desc.slice(0, 90) + "…", description: p.desc, brand: p.brand, category: p.cat }),
        createdAt: new Date(Date.now() - (i % 20) * 86400000),
        variants: p.variants
          ? { create: p.variants.map(([name, value, delta], idx) => ({ name, value, price: Math.round((p.price + delta) * 100), stock: 6, sku: `${p.slug}-${idx}` })) }
          : undefined,
      },
    });
    createdProducts.push({ id: product.id, vendorId: vendor.id, price: Math.round(p.price * 100), name: p.name });
  }

  // Reviews (helpful demo content)
  const reviewTexts = [
    "Excellent produit, conforme à la description. Livraison rapide.",
    "Très belle finition, je recommande vivement cette boutique.",
    "Qualité au rendez-vous. Je commande à nouveau sans hésiter.",
    "Bon rapport qualité/prix, emballage soigné.",
  ];
  for (let i = 0; i < 14; i++) {
    const p = createdProducts[i % createdProducts.length];
    await prisma.review.create({
      data: {
        userId: client.id,
        productId: p.id,
        rating: 5 - (i % 2),
        comment: reviewTexts[i % reviewTexts.length],
        verified: true,
        reply: i % 3 === 0 ? "Merci pour votre confiance ! Awa Créations" : null,
        createdAt: new Date(Date.now() - i * 3 * 86400000),
      },
    });
  }
  await prisma.wishlist.createMany({
    data: [createdProducts[0].id, createdProducts[6].id, createdProducts[18].id].map((productId) => ({ userId: client.id, productId })),
  });

  // Orders for the demo client
  const orderSpecs = [
    { status: "DELIVERED", paymentStatus: "PAID", days: 26, tracking: "AKEE-FR-100241", carrier: "DHL" },
    { status: "SHIPPED", paymentStatus: "PAID", days: 6, tracking: "AKEE-FR-100378", carrier: "Colissimo" },
    { status: "PENDING", paymentStatus: "PENDING", days: 1, tracking: null, carrier: null },
  ];
  for (const [i, o] of orderSpecs.entries()) {
    const picks = [createdProducts[i * 3 % 22], createdProducts[(i * 3 + 7) % 22]];
    const subtotal = picks.reduce((s, p, idx) => s + p.price * (idx + 1), 0);
    const shipping = 490;
    // Prices are TTC: the tax is included in the goods amount, not added on top.
    const tax = Math.round((subtotal * 0.2) / 1.2);
    const order = await prisma.order.create({
      data: {
        number: `AK-2026-${1000 + i}`,
        userId: client.id,
        status: o.status,
        subtotal,
        shipping,
        tax,
        total: subtotal + shipping,
        shippingAddress: JSON.stringify({ fullName: "Koffi Mensah", line1: "12 rue de la Paix", city: "Paris", postalCode: "75002", country: "France", phone: "+33 6 12 34 56 78" }),
        paymentMethod: i === 2 ? "COD" : "CARD",
        paymentStatus: o.paymentStatus,
        trackingNumber: o.tracking,
        carrier: o.carrier,
        createdAt: new Date(Date.now() - o.days * 86400000),
        items: {
          create: picks.map((p, idx) => {
            const vendor = vendors.find((v) => v.id === p.vendorId)!;
            return {
              productId: p.id,
              vendorId: p.vendorId,
              productName: p.name,
              productImage: img(p.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")),
              qty: idx + 1,
              price: p.price,
              commission: Math.round(p.price * (idx + 1) * vendor.commission / 100),
              status: o.status === "DELIVERED" ? "DELIVERED" : o.status,
            };
          }),
        },
      },
    });

    if (o.paymentStatus === "PAID") {
      for (const v of vendors) {
        const items = await prisma.orderItem.findMany({ where: { orderId: order.id, vendorId: v.id } });
        if (!items.length) continue;
        const gross = items.reduce((s, it) => s + it.price * it.qty, 0);
        const commission = items.reduce((s, it) => s + it.commission, 0);
        const wallet = await prisma.wallet.findUnique({ where: { vendorId: v.id } });
        if (!wallet) continue;
        await prisma.transaction.create({
          data: { walletId: wallet.id, orderId: order.id, type: "SALE", amount: gross - commission, label: `Vente ${order.number} (net commission)` },
        });
        await prisma.wallet.update({ where: { id: wallet.id }, data: { balance: { increment: gross - commission } } });
      }
    }
  }
  // Make demo vendor wallet look healthy
  const mainWallet = await prisma.wallet.findUnique({ where: { vendorId: vendors[0].id } });
  if (mainWallet) {
    await prisma.wallet.update({ where: { id: mainWallet.id }, data: { balance: 248050, pending: 32000 } });
    await prisma.transaction.create({
      data: { walletId: mainWallet.id, type: "SALE", amount: 184000, label: "Ventes octobre — historique importé" },
    });
  }

  await prisma.coupon.createMany({
    data: [
      { code: "BIENVENUE10", type: "PERCENT", value: 10, minAmount: 3000, usageLimit: 500, usedCount: 42 },
      { code: "AKEE20", type: "FIXED", value: 2000, minAmount: 15000, usageLimit: 100, usedCount: 12 },
      { code: "FLASH15", type: "PERCENT", value: 15, minAmount: 5000, usageLimit: 200, usedCount: 7, expiresAt: new Date(Date.now() + 5 * 86400000) },
    ],
  });

  await prisma.message.createMany({
    data: [
      { senderId: client.id, receiverId: vendorUser.id, content: "Bonjour, la robe est-elle disponible en taille M ?", read: true, createdAt: new Date(Date.now() - 86400000) },
      { senderId: vendorUser.id, receiverId: client.id, content: "Bonjour Koffi ! Oui, elle est en stock. Livraison sous 48 h.", read: false, createdAt: new Date(Date.now() - 3600000) },
    ],
  });

  await prisma.notification.createMany({
    data: [
      { userId: client.id, type: "ORDER", title: "Commande expédiée", content: "Votre commande AK-2026-1001 est en route.", link: "/account/orders" },
      { userId: client.id, type: "PROMO", title: "-15% cette semaine", content: "Code FLASH15 sur tout le catalogue.", link: "/products" },
      { userId: vendorUser.id, type: "ORDER", title: "Nouvelle commande", content: "Une commande attend votre confirmation.", link: "/vendor/orders" },
    ],
  });

  await prisma.ticket.create({
    data: { userId: client.id, subject: "Question sur ma facture", content: "Puis-je obtenir la facture au nom de ma société ?", status: "OPEN", priority: "NORMAL" },
  });

  await prisma.setting.createMany({
    data: [
      { key: "siteName", value: "Akeemarket" },
      { key: "tagline", value: "Achetez malin, vendez librement" },
      { key: "defaultCommission", value: "10" },
      { key: "defaultCurrency", value: "EUR" },
      { key: "taxRate", value: "20" },
      { key: "supportEmail", value: "support@akeemarket.com" },
    ],
  });

  await prisma.auditLog.createMany({
    data: [
      { userId: admin.id, action: "VENDOR_APPROVED", entity: "Vendor", entityId: vendors[0].id, metadata: "KYC vérifié", ip: "127.0.0.1" },
      { userId: admin.id, action: "SETTINGS_UPDATED", entity: "Setting", entityId: "defaultCommission", metadata: "10%", ip: "127.0.0.1" },
      { userId: vendorUser.id, action: "PRODUCT_PUBLISHED", entity: "Product", entityId: createdProducts[0].id, ip: "127.0.0.1" },
    ],
  });

  console.log("✅  Seed finished");
  console.log("   client@akeemarket.com  / Client123!");
  console.log("   vendeur@akeemarket.com / Vendeur123!");
  console.log("   admin@akeemarket.com   / Admin123!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
