import { NextResponse } from 'next/server';
import { getAuthUser, getDb, verifyAuditChain } from '@/lib/mockDb';

export async function GET(request: Request) {
  const user = getAuthUser(request);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }
  if (!['KEPALA_LAB', 'DEKANAT', 'DOSEN'].includes(user.role)) {
    return NextResponse.json(
      { message: 'Akses log audit hanya untuk pimpinan & pengajar' },
      { status: 403 },
    );
  }
  const logs = getDb().auditLogs;
  const integrity = verifyAuditChain(logs);
  return NextResponse.json({ logs, integrity });
}
