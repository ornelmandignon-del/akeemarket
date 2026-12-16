import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

const MAX_BYTES = 3 * 1024 * 1024;
const ALLOWED_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/svg+xml",
  "image/x-icon",
]);

/**
 * Où la plateforme écrit les fichiers téléversés au runtime.
 * Next sert le dossier `public/`, donc ce chemin correspond à une URL
 * publique sous `/img/uploads/<dossier>/<nom>`.
 */
function publicUploadDir(folder: string): string {
  const base = join(process.cwd(), "public", "img", "uploads", folder);
  return base;
}

/**
 * Chemin web pour un fichier écrit dans `public/img/uploads/<folder>/`.
 */
function publicUrl(folder: string, name: string): string {
  return `/img/uploads/${folder}/${name}`;
}

/**
 * Téléverse une image administrative dans `public/img/uploads/<folder>/`.
 *
 * Règles :
 *  - `file` doit être un `File` non vide, de type autorisé, d'au plus 3 Mo.
 *  - Le nom de fichier est stable : hash du contenu + extension lue du type MIME.
 *  - En cas d'erreur ou de fichier absent, retourne `null` sans lever.
 *
 * `folder` détermine le sous-dossier public :
 *  - `"categories"` pour les photos de catégorie
 *  - `"brand"` pour le favicon, les images OG et autres images de marque
 */
export async function saveUploadedImage(
  file: FormDataEntryValue | null | undefined,
  folder: string,
): Promise<string | null> {
  if (!(file instanceof File) || file.size === 0) return null;
  if (file.size > MAX_BYTES) return null;
  if (!ALLOWED_TYPES.has(file.type)) return null;

  const buffer = Buffer.from(await file.arrayBuffer());
  const hash = createHash("sha256").update(buffer).digest("hex");
  const ext = file.type.replace(/^image\//, "").replace(/x-/, "");
  const name = `${hash}.${ext}`;

  const dir = publicUploadDir(folder);
  await mkdir(dir, { recursive: true });

  await writeFile(join(dir, name), buffer);

  return publicUrl(folder, name);
}
