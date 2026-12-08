// 가격, 주문과 결제, 저장소, 호출 제한 시험
import { beforeAll, describe, expect, it } from 'vitest';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { BirthInput } from '@/lib/saju/types';

const input: BirthInput = {
  year: 1992, month: 10, day: 24, hour: 5, minute: 30,
  calendar: 'solar', leap: false, gender: 'male', trueSolar: true, dayBoundary: 'midnight',
};

beforeAll(() => {
  // 시험마다 새 임시 폴더를 저장소로 쓴다.
  process.env.DATA_DIR = mkdtempSync(path.join(tmpdir(), 'saju-test-'));
});

describe('가격', () => {
  it('오픈 기념 기간에는 기념가, 그 밖에는 정가', async () => {
    const { currentPrice } = await import('@/lib/config');
    // 한국 시각 2026-12-14 00:30 (UTC 12-13 15:30)
    expect(currentPrice(new Date('2026-12-13T15:30:00Z')).amount).toBe(3900);
    expect(currentPrice(new Date('2026-12-13T14:30:00Z')).amount).toBe(5900);
    // 한국 시각 2027-02-09 23:30 은 기념가, 2027-02-10 00:30 은 정가
    expect(currentPrice(new Date('2027-02-09T14:30:00Z')).amount).toBe(3900);
    expect(currentPrice(new Date('2027-02-09T15:30:00Z')).amount).toBe(5900);
    expect(currentPrice(new Date('2026-11-20T03:00:00Z')).promo).toBe(false);
  });
});

describe('주문과 결제 (모의 결제)', () => {
  it('주문을 만들고 승인하면 리포트가 저장된다', async () => {
    const { createOrder, confirmOrder } = await import('@/lib/orders');
    const { getStore } = await import('@/lib/store');
    const order = await createOrder(input);
    expect(order.status).toBe('pending');
    expect(order.token).toMatch(/^[0-9a-f]{64}$/);
    expect([3900, 5900]).toContain(order.amount);

    const done = await confirmOrder(order.id, `mock_${order.id}`, order.amount);
    expect(done.token).toBe(order.token);
    const saved = await getStore().getOrderByToken(order.token);
    expect(saved?.status).toBe('paid');
    // 판매 상품은 전체 풀이 11가지다.
    // 주문에는 풀이 글 대신 작은 표식만 저장된다.
    expect(saved?.report).toEqual({ kind: 'full-ref', version: 'd1' });
    expect(JSON.stringify(saved).length).toBeLessThan(1500);
    // 구매한 풀이 주소로 열면 11가지 전체를 다시 만들어 돌려준다.
    const { GET } = await import('@/app/api/report/[token]/route');
    const res = await GET(new Request('http://x/api/report/' + saved!.token), { params: Promise.resolve({ token: saved!.token }) });
    const body = await res.json();
    expect(body.report.kind).toBe('full');
    expect(body.report.detail.items).toHaveLength(11);
    expect(body.report.detail.items.find((x: { id: string }) => x.id === 'year1')?.rows).toHaveLength(12);

    // 같은 주문을 다시 승인해도 같은 리포트 주소를 돌려준다.
    const again = await confirmOrder(order.id, `mock_${order.id}`, order.amount);
    expect(again.token).toBe(order.token);
  });

  it('금액을 바꿔 보내면 거부한다', async () => {
    const { createOrder, confirmOrder } = await import('@/lib/orders');
    const { getStore } = await import('@/lib/store');
    const order = await createOrder(input);
    await expect(confirmOrder(order.id, `mock_${order.id}`, 100)).rejects.toThrow('금액');
    expect((await getStore().getOrder(order.id))?.status).toBe('pending');
  });

  it('없는 주문은 거부한다', async () => {
    const { confirmOrder } = await import('@/lib/orders');
    await expect(confirmOrder('SJ000000-none', 'mock_x', 3900)).rejects.toThrow('찾을 수 없습니다');
  });

  it('토스 열쇠 없이 실제 결제 번호가 오면 거부한다', async () => {
    const { createOrder, confirmOrder } = await import('@/lib/orders');
    const order = await createOrder(input);
    await expect(confirmOrder(order.id, 'real_payment_key', order.amount)).rejects.toThrow('준비 중');
  });

  it('동시에 두 번 승인해도 한 번만 처리된다', async () => {
    const { createOrder, confirmOrder } = await import('@/lib/orders');
    const order = await createOrder(input);
    const [a, b] = await Promise.all([
      confirmOrder(order.id, `mock_${order.id}`, order.amount),
      confirmOrder(order.id, `mock_${order.id}`, order.amount),
    ]);
    expect(a.token).toBe(b.token);
  });
});

describe('저장소와 이용 기록', () => {
  it('풀이 글을 저장하고 다시 읽는다', async () => {
    const { getStore } = await import('@/lib/store');
    const store = getStore();
    expect(await store.getReading('없는열쇠')).toBeNull();
    await store.putReading('열쇠1', { kind: 'free', text: '글' }, 'model');
    expect(await store.getReading('열쇠1')).toEqual({ kind: 'free', text: '글' });
  });

  it('이용 기록을 종류별로 센다', async () => {
    const { getStore } = await import('@/lib/store');
    const store = getStore();
    const since = new Date(Date.now() - 1000).toISOString();
    await Promise.all([
      store.addEvent({ type: 'share', device: 'd1', meta: {}, at: new Date().toISOString() }),
      store.addEvent({ type: 'share', device: 'd2', meta: {}, at: new Date().toISOString() }),
      store.addEvent({ type: 'visit', device: 'd1', meta: {}, at: new Date().toISOString() }),
    ]);
    expect(await store.countEvents('share', since)).toBe(2);
    expect(await store.countEvents('visit', since)).toBe(1);
  });
});

describe('호출 제한', () => {
  it('정해진 횟수를 넘으면 막고, 시간이 지나면 다시 연다', async () => {
    const { allow } = await import('@/lib/ratelimit');
    const t = 1_000_000;
    for (let i = 0; i < 5; i += 1) expect(allow('k', 5, 1000, t)).toBe(true);
    expect(allow('k', 5, 1000, t + 10)).toBe(false);
    expect(allow('k', 5, 1000, t + 1001)).toBe(true);
    expect(allow('다른열쇠', 5, 1000, t)).toBe(true);
  });
});

describe('무료 풀이 서비스', () => {
  it('AI 열쇠가 없으면 규칙 기반 풀이를 돌려준다', async () => {
    const { getFreeReading } = await import('@/lib/service');
    const { computeChart } = await import('@/lib/saju/engine');
    const r = await getFreeReading(computeChart(input));
    expect(r.source).toBe('rule');
    expect(r.keywords).toHaveLength(3);
  });
});

describe('홈페이지 판매 (1.2)', () => {
  it('미리보기에는 첫 문단 말고는 유료 문장이 하나도 없다', async () => {
    const { computeChart } = await import('@/lib/saju/engine');
    const { buildDetail, previewDetail } = await import('@/lib/saju/detail');
    const full = buildDetail(computeChart(input));
    const prev = previewDetail(full);
    const text = JSON.stringify(prev);
    for (const it of full.items) {
      // 무료로 보이는 부분(한 줄 요약, 첫 문단)과 같은 문장은 빼고 본다.
      const free = it.summary + it.sections[0].body;
      const paid = [
        ...it.sections.slice(1).map((x) => x.body),
        ...(it.rows ?? []).map((r) => r.body),
        ...(it.tips ?? []),
      ].filter((t) => !free.includes(t));
      for (const t of paid) expect(text).not.toContain(t);
    }
    expect(prev.items).toHaveLength(11);
    expect(prev.items.every((x) => x.sections.length === 1 && x.inside.length > 0)).toBe(true);
  });

  it('미리보기 주소: 잠금이면 미리보기, 체험 기간이면 전체', async () => {
    const { POST } = await import('@/app/api/detail/route');
    const call = () => POST(new Request('http://x/api/detail', {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(input),
    }));
    delete process.env.NEXT_PUBLIC_PREMIUM_OPEN;
    const locked = await (await call()).json();
    expect(locked.open).toBe(false);
    expect(locked.detail.items[0].preview).toBe(true);
    expect(locked.detail.items[0].rows).toBeUndefined();
    process.env.NEXT_PUBLIC_PREMIUM_OPEN = '1';
    const open = await (await call()).json();
    expect(open.open).toBe(true);
    expect(open.detail.items[7].rows).toHaveLength(12);
    delete process.env.NEXT_PUBLIC_PREMIUM_OPEN;
  });

  it('운영 환경에서 주문 저장소가 없으면 주문을 받지 않는다', async () => {
    const { orderStoreReady } = await import('@/lib/config');
    const env = process.env as Record<string, string | undefined>;
    const before = env.NODE_ENV;
    env.NODE_ENV = 'production';
    try {
      expect(orderStoreReady()).toBe(false);
    } finally {
      env.NODE_ENV = before;
    }
    expect(orderStoreReady()).toBe(true);
  });

  it('상태 확인 주소는 비밀 값 없이 상태만 돌려준다', async () => {
    const { GET } = await import('@/app/api/health/route');
    const d = await (await GET()).json();
    expect(d.ok).toBe(true);
    expect(d.db).toBe(true);
    expect(d.store).toBe('file');
    expect(JSON.stringify(d)).not.toMatch(/sk_|secret|key/i);
  });
});

describe('토스 결제 승인 (토스 서버를 흉내 내어 시험)', () => {
  it('승인 요청은 서버가 정한 금액과 비밀 열쇠로 보내고, 승인되면 전체 풀이를 저장한다', async () => {
    const { vi } = await import('vitest');
    process.env.NEXT_PUBLIC_TOSS_CLIENT_KEY = 'test_ck_x';
    process.env.TOSS_SECRET_KEY = 'test_sk_secret';
    vi.resetModules();
    const calls: { url: string; auth: string; body: Record<string, unknown> }[] = [];
    const realFetch = globalThis.fetch;
    globalThis.fetch = (async (url: string, init: RequestInit) => {
      calls.push({
        url: String(url),
        auth: String((init.headers as Record<string, string>).Authorization),
        body: JSON.parse(String(init.body)),
      });
      return new Response(JSON.stringify({ status: 'DONE' }), { status: 200 });
    }) as typeof fetch;
    try {
      const { createOrder, confirmOrder } = await import('@/lib/orders');
      const { getStore } = await import('@/lib/store');
      const order = await createOrder(input);
      const done = await confirmOrder(order.id, 'tpay_real_key_1', order.amount);
      expect(calls).toHaveLength(1);
      expect(calls[0].url).toBe('https://api.tosspayments.com/v1/payments/confirm');
      expect(calls[0].auth).toBe('Basic ' + Buffer.from('test_sk_secret:').toString('base64'));
      expect(calls[0].body).toEqual({ paymentKey: 'tpay_real_key_1', orderId: order.id, amount: order.amount });
      const saved = await getStore().getOrderByToken(done.token);
      expect(saved?.status).toBe('paid');
      expect(saved?.paymentKey).toBe('tpay_real_key_1');
      expect((saved?.report as { kind: string }).kind).toBe('full-ref');
    } finally {
      globalThis.fetch = realFetch;
    }
  });

  it('토스가 거절하면 결제 완료로 바꾸지 않고 토스의 안내 문구를 그대로 보여 준다', async () => {
    const realFetch = globalThis.fetch;
    globalThis.fetch = (async () => new Response(
      JSON.stringify({ code: 'REJECT_CARD_COMPANY', message: '카드사에서 승인을 거절했습니다.' }), { status: 400 },
    )) as typeof fetch;
    try {
      const { createOrder, confirmOrder } = await import('@/lib/orders');
      const { getStore } = await import('@/lib/store');
      const order = await createOrder(input);
      await expect(confirmOrder(order.id, 'tpay_real_key_2', order.amount)).rejects.toThrow('카드사에서 승인을 거절했습니다.');
      expect((await getStore().getOrder(order.id))?.status).toBe('pending');
    } finally {
      globalThis.fetch = realFetch;
      delete process.env.NEXT_PUBLIC_TOSS_CLIENT_KEY;
      delete process.env.TOSS_SECRET_KEY;
    }
  });
});

describe('화면용 공개 문장', () => {
  it('일간 제목은 풀이 문장 묶음의 제목과 같다', async () => {
    const { DAY_TITLE } = await import('@/lib/saju/public-texts');
    const { DAY_MASTER } = await import('@/lib/saju/texts');
    for (const [k, v] of Object.entries(DAY_MASTER)) expect(DAY_TITLE[k]).toBe(v.title);
    expect(Object.keys(DAY_TITLE)).toHaveLength(10);
  });
});

describe('구매한 풀이 열람 기간 (3개월)', () => {
  it('결제일로부터 90일이 지나면 열리지 않는다', async () => {
    // 앞 시험에서 넣은 토스 열쇠 설정이 남지 않게 모듈을 새로 읽는다 (모의 결제 사용).
    const { vi } = await import('vitest');
    delete process.env.NEXT_PUBLIC_TOSS_CLIENT_KEY;
    delete process.env.TOSS_SECRET_KEY;
    vi.resetModules();
    const { createOrder, confirmOrder } = await import('@/lib/orders');
    const { getStore } = await import('@/lib/store');
    const { GET } = await import('@/app/api/report/[token]/route');
    const order = await createOrder(input);
    const { token } = await confirmOrder(order.id, `mock_${order.id}`, order.amount);
    const open = (t: string) => GET(new Request('http://x/api/report/' + t), { params: Promise.resolve({ token: t }) });

    const ok = await open(token);
    expect(ok.status).toBe(200);
    const body = await ok.json();
    const days = (new Date(body.expiresAt).getTime() - new Date(body.paidAt).getTime()) / 86400000;
    expect(days).toBe(90);

    // 결제일을 91일 전으로 옮기면 열람 기간 종료
    await getStore().updateOrder(order.id, { paidAt: new Date(Date.now() - 91 * 86400000).toISOString() });
    const gone = await open(token);
    expect(gone.status).toBe(410);
    expect((await gone.json()).error).toContain('3개월');
  });

  it('자동 삭제로 생년월일이 지워진 주문도 열리지 않는다', async () => {
    // 앞 시험에서 넣은 토스 열쇠 설정이 남지 않게 모듈을 새로 읽는다 (모의 결제 사용).
    const { vi } = await import('vitest');
    delete process.env.NEXT_PUBLIC_TOSS_CLIENT_KEY;
    delete process.env.TOSS_SECRET_KEY;
    vi.resetModules();
    const { createOrder, confirmOrder } = await import('@/lib/orders');
    const { getStore } = await import('@/lib/store');
    const { GET } = await import('@/app/api/report/[token]/route');
    const order = await createOrder(input);
    const { token } = await confirmOrder(order.id, `mock_${order.id}`, order.amount);
    const all = getStore() as unknown as { updateOrder: (id: string, p: Record<string, unknown>) => Promise<void> };
    await all.updateOrder(order.id, { input: {} });
    const res = await GET(new Request('http://x/api/report/' + token), { params: Promise.resolve({ token }) });
    expect(res.status).toBe(410);
  });
});
