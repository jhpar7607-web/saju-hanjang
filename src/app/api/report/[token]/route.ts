// A5. 유료 리포트 조회 (전용 주소 값을 아는 사람만 볼 수 있다)
import { fail, ok, toResponse } from '@/lib/http';
import { allow, clientIp } from '@/lib/ratelimit';
import { getStore } from '@/lib/store';
import { computeChart } from '@/lib/saju/engine';
import { buildFullReport } from '@/lib/saju/detail';
import { reportExpiresAt } from '@/lib/config';

export const runtime = 'nodejs';

export async function GET(req: Request, ctx: { params: Promise<{ token: string }> }) {
  if (!allow(`report:${clientIp(req)}`, 1200, 60 * 60 * 1000)) {
    return fail('요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.', 429);
  }
  const { token } = await ctx.params;
  if (!/^[0-9a-f]{64}$/.test(token)) return fail('리포트를 찾을 수 없습니다.', 404);
  try {
    const order = await getStore().getOrderByToken(token);
    if (!order || order.status !== 'paid' || !order.report) {
      return fail('리포트를 찾을 수 없습니다.', 404);
    }
    // 열람 기간(결제일로부터 3개월)이 지났거나, 자동 삭제로 생년월일이 지워진 주문
    const expiresAt = order.paidAt ? reportExpiresAt(order.paidAt) : null;
    const erased = !order.input || typeof (order.input as { year?: unknown }).year !== 'number';
    if (erased || (expiresAt && expiresAt.getTime() < Date.now())) {
      return fail('열람 기간(결제일로부터 3개월)이 끝나 구매한 풀이를 볼 수 없습니다. 기간 안에 저장한 PDF를 확인해 주세요.', 410);
    }
    const chart = computeChart(order.input);
    // 표식만 저장된 주문은 풀이를 지금 다시 만든다. 예전 시험 주문은 저장된 글을 그대로 쓴다.
    const report = order.report.kind === 'full-ref' ? buildFullReport(chart) : order.report;
    return ok({
      chart,
      report,
      orderId: order.id,
      paidAt: order.paidAt,
      expiresAt: expiresAt ? expiresAt.toISOString() : null,
    });
  } catch (e) {
    return toResponse(e);
  }
}
