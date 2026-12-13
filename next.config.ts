import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* Core configuration */
  serverExternalPackages: ["firebase", "@firebase/firestore", "@firebase/auth", "@firebase/storage"],
  env: {
    NEXT_PUBLIC_FIREBASE_API_KEY:
      process.env.API_KEY || process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "",
    NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN:
      process.env.AUTH_DOMAIN || process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || "",
    NEXT_PUBLIC_FIREBASE_PROJECT_ID:
      process.env.PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "",
    NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET:
      process.env.STORAGE_BUCKET || process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || "",
    NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID:
      process.env.MESSAGING_SENDER_ID || process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "",
    NEXT_PUBLIC_FIREBASE_APP_ID:
      process.env.APP_ID || process.env.NEXT_PUBLIC_FIREBASE_APP_ID || "",
  },
  allowedDevOrigins: [
    "localhost",
    "127.0.0.1",
    "192.168.1.7",
    "192.168.137.1",
  ],
  experimental: {
    cpus: 1,
  },
};

export default nextConfig;
