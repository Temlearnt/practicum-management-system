import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { getDb, saveDb } from '@/lib/mockDb';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const address = searchParams.get('address')?.trim().toLowerCase();

  if (!address || !/^0x[a-f0-9]{40}$/.test(address)) {
    return NextResponse.json({ message: 'Alamat wallet Ethereum tidak valid' }, { status: 400 });
  }

  const db = getDb();
  const nonce = crypto.randomBytes(16).toString('hex');
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();

  db.siweNonces = db.siweNonces.filter(
    (entry) => entry.address !== address && new Date(entry.expiresAt).getTime() > Date.now(),
  );
  db.siweNonces.push({ address, nonce, expiresAt });
  saveDb(db);

  return NextResponse.json({ nonce, expiresAt });
}
