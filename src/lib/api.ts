// 화면에서 쓰는 계산·풀이 창구
// 서버가 있는 배포에서는 서버에 요청하고, 정적 배포(깃허브 무료 주소, 안드로이드 앱 1.0)에서는
// 같은 계산 프로그램을 휴대폰 안에서 직접 돌린다. 정적 배포에서는 생년월일이 휴대폰 밖으로 나가지 않는다.

import type { BirthInput, Chart, FreeReading } from './saju/types';
import type { DetailReport } from './saju/detail';
import { deviceId, postJson } from './client';

/** 정적 배포인지 여부 (빌드할 때 정해진다) */
export const IS_STATIC = process.env.NEXT_PUBLIC_STATIC === '1';

export interface ReadingResult {
  chart: Chart;
  reading: FreeReading;
  price: { amount: number; regular: number; promo: boolean; promoEnd: string };
  canPay: boolean;
}

/** 입력이 계산 가능한지 확인한다. 문제가 있으면 쉬운 말의 오류를 던진다. */
export async function checkInput(input: BirthInput): Promise<void> {
  if (IS_STATIC) {
    (await import('./local')).localCheck(input);
    return;
  }
  await postJson('/api/chart', input);
}

/** 사주 계산과 무료 풀이를 가져온다. */
export async function getReading(input: BirthInput): Promise<ReadingResult> {
  if (IS_STATIC) {
    const { chart, reading } = (await import('./local')).localReading(input);
    return {
      chart,
      reading,
      price: { amount: 0, regular: 0, promo: false, promoEnd: '' },
      canPay: false,
    };
  }
  return postJson<ReadingResult>('/api/reading', { ...input, device: deviceId() });
}

/**
 * 자세한 풀이(주제별 운, 시기별 운)를 가져온다.
 * - 정적 배포(깃허브 무료 주소): 휴대폰 안에서 만든다. 체험 공개 설정이 꺼져 있으면 미리보기로 줄인다.
 * - 홈페이지(서버 배포): 서버에서 미리보기만 받아 온다. 전체 풀이는 결제한 주문에서만 받을 수 있다.
 * 아래 조건은 빌드할 때 정해지므로, 홈페이지용 화면 코드에는 풀이 문장 묶음이 들어가지 않는다.
 */
export async function getDetail(input: BirthInput): Promise<{ detail: DetailReport; open: boolean }> {
  if (process.env.NEXT_PUBLIC_STATIC === '1') {
    const open = process.env.NEXT_PUBLIC_PREMIUM_OPEN === '1';
    return { detail: (await import('./local')).localDetail(input, open), open };
  }
  return postJson<{ detail: DetailReport; open: boolean }>('/api/detail', input);
}
