// A6. 자세한 풀이 미리보기
// 한 줄 요약과 첫 문단만 돌려준다. 전체 풀이는 결제한 주문의 전용 주소에서만 볼 수 있다.
// 체험 기간(NEXT_PUBLIC_PREMIUM_OPEN=1)에는 전체를 돌려준다.
import { validateInput, computeChart } from '@/lib/saju/engine';
import { buildDetail, previewDetail } from '@/lib/saju/detail';
import { fail, ok, readJson, toResponse } from '@/lib/http';
import { allow, clientIp } from '@/lib/ratelimit';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  if (!allow(`detail:${clientIp(req)}`, 600, 60 * 60 * 1000)) {
    return fail('요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.', 429);
  }
  const body = await readJson(req);
  if (!body) return fail('입력값을 읽지 못했습니다.');
  try {
    const chart = computeChart(validateInput(body));
    const detail = buildDetail(chart);
    const open = process.env.NEXT_PUBLIC_PREMIUM_OPEN === '1';
    return ok({ detail: open ? detail : previewDetail(detail), open });
  } catch (e) {
    return toResponse(e);
  }
}
