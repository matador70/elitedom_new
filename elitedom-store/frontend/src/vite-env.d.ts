/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_STATIC_PREVIEW?: string;
  readonly VITE_SOCIAL_X_URL?: string;
  readonly VITE_SOCIAL_INSTAGRAM_URL?: string;
  readonly VITE_SOCIAL_FACEBOOK_URL?: string;
  readonly VITE_SOCIAL_YOUTUBE_URL?: string;
  readonly VITE_SOCIAL_TIKTOK_URL?: string;
  readonly VITE_API_URL?: string;
  readonly VITE_SITE_URL?: string;
  readonly VITE_MEDIA_URL?: string;
  readonly VITE_DEMO_CATALOG_FALLBACK?: string;
  readonly VITE_ELECTRONIC_PAYMENTS_ENABLED?: string;
  readonly VITE_GOOGLE_CLIENT_ID?: string;
  readonly VITE_APPLE_CLIENT_ID?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
