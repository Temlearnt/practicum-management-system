import { NextResponse } from 'next/server';
import { getAuthUser, getJwtSecretSource } from '@/lib/mockDb';
import { getMidtransPublicConfig } from '@/lib/midtrans';
import { getPqcPublicBundle } from '@/lib/pqc';
import { getWeb3IntegrationStatus } from '@/lib/web3Anchor';

export async function GET(request: Request) {
  const user = getAuthUser(request);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  const midtrans = getMidtransPublicConfig();
  const web3 = getWeb3IntegrationStatus();
  const pqc = getPqcPublicBundle();

  return NextResponse.json({
    storage: {
      mode: 'LOCAL_FILE_STORAGE',
      ready: true,
    },
    auth: {
      jwtSecretSource: getJwtSecretSource(),
    },
    pqc: {
      ready: true,
      signatureAlgorithm: pqc.signatureAlgorithm,
      kemAlgorithm: pqc.kemAlgorithm,
      keySource: pqc.keySource,
    },
    midtrans: {
      configured: midtrans.configured,
      isProduction: midtrans.isProduction,
    },
    web3: {
      ipfsConfigured: web3.ipfsConfigured,
      polygonConfigured: web3.polygonConfigured,
      polygonChainId: web3.polygonChainId,
      sbtContractAddress: web3.sbtContractAddress,
    },
  });
}
