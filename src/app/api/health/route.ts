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
  let dbError: string | undefined;
  try {
    // 가벼운 읽기 한 번 (최근 1분 동안의 상태 확인 기록 개수)
    await getStore().countEvents('health', new Date(Date.now() - 60_000).toISOString());
    db = true;
  } catch (e) {
    db = false;
    // 원인을 알 수 있게 오류 내용을 짧게 돌려준다. 열쇠 모양의 글자는 가린다.
    dbError = (e instanceof Error ? e.message : String(e))
      .replace(/(sb_secret_|sb_publishable_|eyJ)[A-Za-z0-9._-]+/g, '[가림]')
      .slice(0, 300);
  }
  return ok({
    ok: true,
    store: config.supabase.url ? 'supabase' : 'file',
    db,
    ...(dbError ? { dbError } : {}),
    payment: paymentReady() ? (config.toss.clientKey.startsWith('test_') ? 'test' : 'live') : 'off',
    selling: orderStoreReady() && paymentReady(),
    at: new Date().toISOString(),
  });
}
