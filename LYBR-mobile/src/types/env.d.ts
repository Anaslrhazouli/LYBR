/// <reference types="nativewind/types" />

declare module '*.png' {
  const value: any;
  export default value;
}

declare module '*.jpg' {
  const value: any;
  export default value;
}

declare namespace NodeJS {
  interface ProcessEnv {
    EXPO_PUBLIC_API_URL: string;
    EXPO_PUBLIC_SUPABASE_URL: string;
    EXPO_PUBLIC_SUPABASE_KEY: string;
    EXPO_PUBLIC_SUPABASE_ANON_KEY: string;
    EXPO_PUBLIC_SUPABASE_AVATARS_BUCKET: string;
    EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY: string;
    EXPO_PUBLIC_PROJECT_ID: string;
    EXPO_PUBLIC_ENV: 'development' | 'staging' | 'production';
  }
}
