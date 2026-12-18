-- Corrige les 5 références .gif des deux vélos BH (production).
-- Les fichiers .gif n'existent pas dans public/img/catalogue/ ; les fichiers
-- .jpg/.webp ci-dessous existent (commit c99d6b4).
-- L'import prisma/import-catalogue.ts gère maintenant les .gif absents :
-- il remplace un .gif introuvable par un .jpg/.webp du même produit
-- (commit e4e68f2). Un nouvel import ne réintroduit donc plus ces références.
-- Ce fichier sert à corriger une base existante sans réimporter le catalogue.
-- Chaque UPDATE ne modifie la ligne que si elle contient encore un .gif.
-- Valable pour SQLite et PostgreSQL (Prisma nomme la table "Product").

BEGIN;

-- Vélo Elliptique BH Crystal 2.0 : 3 .gif remplacés, doublons retirés.
UPDATE "Product"
SET "images" = '["/img/catalogue/velo-elliptique-bh-crystal-2-0-1.webp","/img/catalogue/velo-elliptique-bh-crystal-2-0-2.webp","/img/catalogue/velo-elliptique-bh-crystal-2-0-1.jpg","/img/catalogue/velo-elliptique-bh-crystal-2-0-multimedia-1.jpg"]'
WHERE "slug" = 'velo-elliptique-bh-crystal-2-0'
  AND "images" LIKE '%/img/catalogue/Velo-Elliptique-BH-Crystal-2.0-%.gif%';

-- Vélo Semi-Allongé BH Artic Comfort Program : 2 .gif remplacés, doublon retiré.
UPDATE "Product"
SET "images" = '["/img/catalogue/velo-semi-allonge-bh-artic-comfort-program-1.webp","/img/catalogue/velo-semi-allonge-bh-artic-comfort-program-2.webp","/img/catalogue/velo-semi-allonge-bh-artic-comfort-program-3.webp","/img/catalogue/velo-semi-allonge-bh-artic-comfort-program-4.webp","/img/catalogue/velo-semi-allonge-bh-artic-comfort-program-1.jpg"]'
WHERE "slug" = 'velo-semi-allonge-bh-artic-comfort-program'
  AND "images" LIKE '%/img/catalogue/Velo-Semi-Allonge-BH-Artic-Comfort-Program-%.gif%';

COMMIT;
