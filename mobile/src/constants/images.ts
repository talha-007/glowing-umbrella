/** Max upload size per image (1 MB) — must match Supabase bucket & DB checks */
export const MAX_IMAGE_BYTES = Number(
  process.env.EXPO_PUBLIC_MAX_IMAGE_BYTES ?? 1_048_576,
);

export const STORAGE_BUCKETS = {
  deviceImages: 'device-images',
  shopLogos: 'shop-logos',
} as const;

export const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/webp'] as const;

/** Target width before quality tuning (keeps files under 1 MB) */
export const IMAGE_MAX_WIDTH = 1280;

export const IMAGE_QUALITY_STEPS = [0.85, 0.75, 0.65, 0.55, 0.45] as const;
