import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load root monorepo .env file
dotenv.config({ path: path.resolve(__dirname, '../.env') });

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  reactStrictMode: true,
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  experimental: {
    serverComponentsExternalPackages: ['@noble/post-quantum', 'qrcode', 'siwe'],
    cpus: 1,
    workerThreads: false,
  },
  env: {
    // Explicitly make these variables available if needed
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL || '/api',
    NEXT_PUBLIC_CHAIN_ID: process.env.NEXT_PUBLIC_CHAIN_ID || '80002',
    NEXT_PUBLIC_RPC_URL: process.env.NEXT_PUBLIC_RPC_URL || 'https://rpc-amoy.polygon.technology',
    NEXT_PUBLIC_APP_NAME: process.env.NEXT_PUBLIC_APP_NAME || 'PraktikumChain',
    NEXT_PUBLIC_IPFS_GATEWAY: process.env.NEXT_PUBLIC_IPFS_GATEWAY || 'https://gateway.pinata.cloud/ipfs',
    NEXT_PUBLIC_MIDTRANS_CLIENT_KEY: process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY || '',
    NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID: process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID || '',
    NEXT_PUBLIC_CONTRACT_PRACTICUM_MANAGER: process.env.NEXT_PUBLIC_CONTRACT_PRACTICUM_MANAGER || '',
    NEXT_PUBLIC_CONTRACT_REGISTRATION_MANAGER: process.env.NEXT_PUBLIC_CONTRACT_REGISTRATION_MANAGER || '',
    NEXT_PUBLIC_CONTRACT_GRADE_REGISTRY: process.env.NEXT_PUBLIC_CONTRACT_GRADE_REGISTRY || '',
    NEXT_PUBLIC_CONTRACT_CERTIFICATE_SBT: process.env.NEXT_PUBLIC_CONTRACT_CERTIFICATE_SBT || '',
    NEXT_PUBLIC_CONTRACT_CAMPUS_TOKEN: process.env.NEXT_PUBLIC_CONTRACT_CAMPUS_TOKEN || '',
  },
  webpack: (config) => {
    config.resolve.fallback = { fs: false, net: false, tls: false };
    // MetaMask SDK's React Native storage adapter is optional in browser builds.
    config.resolve.alias = {
      ...config.resolve.alias,
      '@react-native-async-storage/async-storage': false,
    };
    config.externals.push('pino-pretty', 'lokijs', 'encoding');
    return config;
  },
};

export default nextConfig;
