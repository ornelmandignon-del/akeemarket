export const blogPosts = [
  {
    slug: "lancer-sa-boutique-en-ligne-en-afrique",
    title: "Lancer sa boutique en ligne en Afrique : le guide 2026",
    excerpt: "Paiement mobile, logistique, confiance client : les étapes concrètes pour vendre en ligne depuis Abidjan, Dakar ou Ouagadougou.",
    category: "Vendeurs",
    date: "2026-11-18",
    author: "Équipe Akeemarket",
    readTime: 7,
    image: "https://picsum.photos/seed/blog-boutique/1200/700",
    content: `Le e-commerce africain croît de plus de 20 % par an. Pour un créateur ou un commerçant, vendre en ligne n'est plus une option : c'est un canal de croissance.

## 1. Choisir une niche claire
Une boutique spécialisée convertit mieux qu'un catalogue fourre-tout. Commencez avec 15 à 30 produits cohérents et une histoire : savoir-faire, matière, origine.

## 2. Soigner la fiche produit
Trois photos minimum, un fond neutre, une description qui répond aux objections : taille, entretien, délai de livraison. Les fiches complètes reçoivent 40 % de clics en plus.

## 3. Fixer un prix juste
Additionnez matière première, emballage, livraison, commission (10 % sur Akeemarket) et marge cible. Un prix trop bas fragilise la trésorerie.

## 4. Préparer la logistique
Annoncez un délai réaliste. Un colis expédié sous 48 h et suivi vaut mieux qu'une promesse de 24 h non tenue.

## 5. Construire la confiance
KYC validé, politique de retour affichée, réponses rapides : ce sont les trois signaux les plus regardés par les acheteurs.

## 6. Mesurer et ajuster
Suivez vues, taux de conversion et panier moyen chaque semaine. Ajustez les photos et le prix avant d'ajouter de nouveaux produits.`,
  },
  {
    slug: "5-astuces-pour-bien-choisir-un-produit-artisanal",
    title: "5 astuces pour bien choisir un produit artisanal",
    excerpt: "Matières, finitions, certifications : comment reconnaître un bel objet fait main et éviter les contrefaçons.",
    category: "Acheteurs",
    date: "2026-10-30",
    author: "Nadia B.",
    readTime: 5,
    image: "https://picsum.photos/seed/blog-artisanat/1200/700",
    content: `Un objet artisanal porte les traces de la main qui l'a fait. Voici comment acheter en confiance.

## Lire les matières
Coton, lin, laine, cuir pleine fleur, terre cuite : la matière première explique souvent le prix. Méfiez-vous des descriptions vagues.

## Regarder les finitions
Les coutures régulières, les bords poncés et les fermetures solides sont de bons indicateurs de qualité.

## Vérifier la provenance
Une fiche qui cite l'atelier, la ville et le savoir-faire inspire confiance. Sur Akeemarket, les vendeurs vérifiés ont un badge.

## Demander avant d'acheter
La messagerie intégrée permet de poser une question sur les dimensions ou les délais. Un vendeur réactif est un bon signe.

## Penser entretien
Un textile teint à la main se lave à froid. Un panier en fibres naturelles craint l'humidité. L'entretien fait durer.`,
  },
  {
    slug: "nouveaux-paiements-securises",
    title: "Paiements : comment Akeemarket protège vos transactions",
    excerpt: "Chiffrement, 3D Secure, détection de fraude et versements vendeurs : ce qui se passe derrière le bouton « Payer ».",
    category: "Produit",
    date: "2026-09-12",
    author: "Équipe technique",
    readTime: 6,
    image: "https://picsum.photos/seed/blog-paiement/1200/700",
    content: `La confiance est le cœur d'une marketplace. Voici les mécanismes qui protègent acheteurs et vendeurs.

## Côté acheteur
- Paiement par carte via Stripe avec 3D Secure.
- PayPal pour ceux qui préfèrent un compte externe.
- Paiement à la livraison pour les zones où la carte est rare.

## Côté vendeur
Le portefeuille crédite le montant net après commission. Les demandes de retrait sont vérifiées avant versement sur l'IBAN enregistré.

## Gestion des litiges
Un litige ouvre un ticket prioritaire. L'équipe support consulte l'historique de commande et les preuves de livraison.

## Bonnes pratiques
Activez la double authentification, gardez votre email à jour et ne partagez jamais vos identifiants.`,
  },
];

export const faqItems = [
  { q: "Comment suivre ma commande ?", a: "Depuis Mon compte › Mes commandes, cliquez sur la commande pour voir le statut et le numéro de suivi. Un email est envoyé à chaque étape." },
  { q: "Quels sont les délais de livraison ?", a: "3 à 5 jours ouvrés en standard, 24 à 48 h en express. Chaque vendeur expédie ses produits ; la livraison est offerte dès 80 € par vendeur." },
  { q: "Comment retourner un article ?", a: "Vous avez 14 jours. Ouvrez la commande dans votre espace client et cliquez sur « Demander un retour ». Le remboursement est traité sous 5 jours après réception." },
  { q: "Quels moyens de paiement acceptez-vous ?", a: "Carte bancaire (Stripe), PayPal, virement et paiement à la livraison. Toutes les transactions sont chiffrées." },
  { q: "Comment devenir vendeur ?", a: "Créez un compte vendeur, complétez le KYC (identité, entreprise, IBAN) et attendez la validation (24 à 48 h). Aucun abonnement n'est obligatoire." },
  { q: "Quelle commission prélevez-vous ?", a: "10 % par défaut sur le prix hors livraison. La commission peut être ajustée par catégorie ou par vendeur par l'administration." },
  { q: "Quand suis-je payé en tant que vendeur ?", a: "Les ventes sont créditées sur votre portefeuille dès le paiement. Les retraits sont versés sous 7 jours ouvrés." },
  { q: "Mes données sont-elles protégées ?", a: "Oui. Nous appliquons le RGPD : consentement cookies, export et suppression des données sur demande depuis votre compte." },
];

export const legalPages: Record<string, { title: string; updated: string; body: string }> = {
  cgu: {
    title: "Conditions générales d'utilisation",
    updated: "1er novembre 2026",
    body: `## 1. Objet
Akeemarket met en relation des vendeurs professionnels et des acheteurs. L'utilisation du site implique l'acceptation des présentes CGU.

## 2. Compte utilisateur
Vous êtes responsable de la confidentialité de vos identifiants. Toute activité depuis votre compte vous est imputable. La vérification d'email est obligatoire pour commander.

## 3. Contenus
Les vendeurs garantissent détenir les droits sur les textes et images publiés. Akeemarket peut retirer tout contenu illicite ou trompeur.

## 4. Comportement
Sont interdits : faux avis, contournement du paiement, usurpation d'identité, revente de données personnelles.

## 5. Suspension
Un compte peut être suspendu en cas de fraude, de litiges répétés ou de violation des présentes conditions.

## 6. Droit applicable
Les présentes CGU sont soumises au droit français. Les consommateurs bénéficient des protections légales de leur pays de résidence.`,
  },
  cgv: {
    title: "Conditions générales de vente",
    updated: "1er novembre 2026",
    body: `## 1. Prix
Les prix sont indiqués en euros, toutes taxes comprises, hors frais de livraison. Akeemarket affiche les frais avant validation de la commande.

## 2. Commande
La commande est confirmée après paiement (ou validation du paiement à la livraison). Un email récapitulatif est envoyé.

## 3. Livraison
Chaque vendeur expédie séparément. Les délais indicatifs sont de 3 à 5 jours ouvrés. Livraison offerte dès 80 € d'achat chez un même vendeur.

## 4. Droit de rétractation
14 jours à compter de la réception pour les produits non personnalisés. Le retour se fait dans son emballage d'origine.

## 5. Remboursement
Effectué sous 5 jours ouvrés après réception du retour, sur le moyen de paiement initial.

## 6. Garanties
Les produits bénéficient de la garantie légale de conformité. Les produits électroniques disposent d'une garantie commerciale de 24 mois.`,
  },
  confidentialite: {
    title: "Politique de confidentialité",
    updated: "1er novembre 2026",
    body: `## Données collectées
Identité, email, adresse de livraison, historique de commandes, données de paiement traitées par nos prestataires (Stripe, PayPal). Nous ne stockons jamais votre numéro de carte.

## Finalités
Exécution des commandes, service client, prévention de la fraude, amélioration du service, communications marketing avec votre accord.

## Conservation
Comptes actifs : pendant la durée d'utilisation. Factures : 10 ans (obligation légale). Cookies marketing : 13 mois maximum.

## Vos droits
Accès, rectification, suppression, portabilité et opposition. Écrivez à privacy@akeemarket.com ou utilisez l'export depuis votre compte. Réponse sous 30 jours.

## Sous-traitants
Hébergement (Vercel), base de données (Neon/Supabase), paiement (Stripe, PayPal), email (Resend). Tous situés dans l'UE ou couverts par des garanties appropriées.`,
  },
  mentions: {
    title: "Mentions légales",
    updated: "1er novembre 2026",
    body: `## Éditeur
Akeemarket SAS — capital social 50 000 € — 12 rue de la Paix, 75002 Paris, France. RCS Paris 000 000 000. TVA intracommunautaire FR00000000000.

## Directeur de publication
Aminata Diallo, présidente.

## Hébergement
Vercel Inc., 340 S Lemon Ave #4133, Walnut, CA 91789, USA.

## Contact
support@akeemarket.com — +33 1 84 80 00 00.

## Propriété intellectuelle
La marque Akeemarket, le logo et l'interface sont protégés. Toute reproduction sans autorisation est interdite.`,
  },
};
