import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* Core configuration */
  serverExternalPackages: ["firebase", "@firebase/firestore", "@firebase/auth", "@firebase/storage"],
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
