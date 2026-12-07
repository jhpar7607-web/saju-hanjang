// 휴대폰 안에서 계산하는 창구 (정적 배포 전용: 깃허브 무료 주소, 안드로이드 앱)
// 홈페이지(서버 배포) 빌드에서는 next.config.mjs 설정으로 이 파일 대신 local-stub.ts 가 들어간다.
// 그래서 홈페이지 화면 코드에는 풀이 문장 묶음이 실리지 않는다.
import { computeChart, validateInput } from './saju/engine';
import { buildFreeReading } from './saju/reading';
import { buildDetail, previewDetail, type DetailReport } from './saju/detail';
import type { BirthInput, Chart, FreeReading } from './saju/types';

export function localCheck(input: BirthInput): void {
  computeChart(validateInput(input));
}

export function localReading(input: BirthInput): { chart: Chart; reading: FreeReading } {
  const chart = computeChart(validateInput(input));
  return { chart, reading: buildFreeReading(chart) };
}

export function localDetail(input: BirthInput, open: boolean): DetailReport {
  const full = buildDetail(computeChart(validateInput(input)));
  return open ? full : previewDetail(full);
}
