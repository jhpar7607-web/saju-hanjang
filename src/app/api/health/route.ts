// A7. 상태 확인 주소
// 깃허브 예약 작업이 하루 한 번 불러, 수파베이스 무료 프로젝트가 쓰임이 적어 멈추지 않게 깨워 둔다.
// 서버가 살아 있는지, 결제와 저장소가 연결됐는지도 여기서 확인할 수 있다. 비밀 값은 돌려주지 않는다.
import { ok } from '@/lib/http';
import { getStore } from '@/lib/store';
import { config, orderStoreReady, paymentReady } from '@/lib/config';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  let db = false;
  try {
    // 가벼운 읽기 한 번 (오늘 생긴 주문 시작 기록 개수)
    await getStore().countEvents('health', new Date(Date.now() - 60_000).toISOString());
    db = true;
  } catch {
    db = false;
  }
  return ok({
    ok: true,
    store: config.supabase.url ? 'supabase' : 'file',
    db,
    payment: paymentReady() ? (config.toss.clientKey.startsWith('test_') ? 'test' : 'live') : 'off',
    selling: orderStoreReady() && paymentReady(),
    at: new Date().toISOString(),
  });
}
