# PraktikumChain

Sistem manajemen praktikum berbasis blockchain untuk pendaftaran, pembayaran, presensi, penilaian, audit, dan penerbitan sertifikat digital.

Proyek ini menggunakan arsitektur monorepo npm:

- `backend/` - REST API NestJS, Prisma, PostgreSQL, autentikasi JWT/SIWE, dan integrasi blockchain.
- `frontend/` - web app Next.js untuk pengguna dan verifikasi sertifikat.
- `contracts/` - smart contract Solidity yang dikelola dengan Hardhat.

## Teknologi

- Node.js dan npm workspaces
- NestJS 10, Prisma, PostgreSQL
- Next.js 14, React 18, Tailwind CSS
- Solidity 0.8.20 dan Hardhat
- Polygon Amoy Testnet
- Wagmi, Viem, RainbowKit
- Midtrans untuk pembayaran
- IPFS untuk metadata atau berkas yang diperlukan

## Prasyarat

- Node.js 20 atau versi LTS yang kompatibel
- npm 10 atau versi yang kompatibel
- PostgreSQL
- Wallet yang memiliki testnet MATIC jika akan deploy kontrak ke Polygon Amoy
- Akun atau kredensial layanan yang digunakan oleh fitur pembayaran dan blockchain

## Instalasi

Clone repository lalu install seluruh dependency dari root:

```bash
npm install
```

Buat file `.env` di root repository. Contoh konfigurasi minimum:

```env
DATABASE_URL="postgresql://postgres:password@localhost:5432/praktikumchain"
PORT=3000
CORS_ORIGIN="http://localhost:3001"

BLOCKCHAIN_RPC_URL="https://rpc-amoy.polygon.technology"
BLOCKCHAIN_PRIVATE_KEY="0x..."
POLYGONSCAN_API_KEY=""

NEXT_PUBLIC_RPC_URL="https://rpc-amoy.polygon.technology"
```

Jangan commit private key, password database, API key, atau secret lainnya. Lihat bagian `.gitignore` untuk file yang diabaikan.

## Database

Generate Prisma Client:

```bash
npm run prisma:generate
```

Jalankan migrasi development:

```bash
npm run prisma:migrate
```

Buka Prisma Studio jika diperlukan:

```bash
npm run prisma:studio --workspace=backend
```

## Menjalankan aplikasi

Jalankan backend pada terminal pertama:

```bash
npm run dev:backend
```

Backend tersedia di `http://localhost:3000/api`.
Dokumentasi Swagger tersedia di `http://localhost:3000/api/docs`.

Jalankan frontend pada terminal kedua:

```bash
npm run dev:frontend
```

Frontend tersedia di `http://localhost:3001`.

## Smart contract

Compile contract:

```bash
npm run compile:contracts
```

Deploy ke Polygon Amoy:

```bash
npm run deploy:contracts
```

Deploy ke node Hardhat lokal:

```bash
npm run deploy:local --workspace=contracts
```

Pastikan `BLOCKCHAIN_RPC_URL` dan `BLOCKCHAIN_PRIVATE_KEY` sudah diisi sebelum deploy ke testnet. Alamat hasil deploy perlu disimpan pada konfigurasi aplikasi sesuai kebutuhan integrasi backend dan frontend.

## Build dan test

Build backend:

```bash
npm run build:backend
```

Build frontend:

```bash
npm run build:frontend
```

Test backend:

```bash
npm test --workspace=backend
npm run test:e2e --workspace=backend
```

Test smart contract:

```bash
npm test --workspace=contracts
```

## Struktur singkat

```text
.
|-- backend/       REST API dan akses database
|-- contracts/     Smart contract dan script deployment
|-- frontend/      Web app Next.js
|-- PRD.md         Product Requirements Document
|-- package.json   Konfigurasi npm workspace
`-- .env           Konfigurasi lokal, tidak di-commit
```

## Jaringan blockchain

Konfigurasi default menggunakan Polygon Amoy Testnet:

- Chain ID: `80002`
- RPC: `https://rpc-amoy.polygon.technology`
- Explorer: `https://amoy.polygonscan.com`

