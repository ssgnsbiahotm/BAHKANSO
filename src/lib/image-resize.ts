// src/lib/image-resize.ts
// Redimensionne une image côté client avant upload vers Supabase Storage.
// Réduit drastiquement le poids transféré et accélère le chargement pour les utilisateurs.

export interface ResizeOptions {
  maxWidth: number;
  maxHeight: number;
  quality: number; // 0 à 1
  mimeType: string;
}

/**
 * Redimensionne une image à une taille maximale tout en conservant son ratio.
 * Retourne un Blob prêt à être uploadé.
 */
export async function resizeImage(
  file: File,
  options: ResizeOptions,
): Promise<File> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const { maxWidth, maxHeight, quality, mimeType } = options;
      let width = img.width;
      let height = img.height;

      if (width > maxWidth) {
        height = (height * maxWidth) / width;
        width = maxWidth;
      }
      if (height > maxHeight) {
        width = (width * maxHeight) / height;
        height = maxHeight;
      }

      const canvas = document.createElement('canvas');
      canvas.width = Math.floor(width);
      canvas.height = Math.floor(height);
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Impossible de créer le contexte canvas'));
        return;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      canvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error('Échec du redimensionnement de l’image'));
            return;
          }
          const resizedFile = new File([blob], file.name, {
            type: mimeType,
            lastModified: Date.now(),
          });
          resolve(resizedFile);
        },
        mimeType,
        quality,
      );
    };
    img.onerror = () => reject(new Error('Impossible de charger l’image pour redimensionnement'));
    img.src = URL.createObjectURL(file);
  });
}

/**
 * Taille cible pour un logo : petit, affiché en petite taille dans l'interface.
 */
export const LOGO_RESIZE = { maxWidth: 300, maxHeight: 300, quality: 0.85, mimeType: 'image/png' };

/**
 * Taille cible pour un favicon : très petit icône de navigateur.
 */
export const FAVICON_RESIZE = { maxWidth: 64, maxHeight: 64, quality: 0.9, mimeType: 'image/png' };

/**
 * Taille cible pour l'image hero : grande bandeau mais compressée pour le web.
 */
export const HERO_RESIZE = { maxWidth: 1600, maxHeight: 600, quality: 0.8, mimeType: 'image/webp' };
