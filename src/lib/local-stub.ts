// 홈페이지(서버 배포) 빌드에서 local.ts 대신 들어가는 빈 창구
// 홈페이지 화면은 계산을 모두 서버에 맡기므로 이 함수들은 불리지 않는다.
import type { DetailReport } from './saju/detail';
import type { BirthInput, Chart, FreeReading } from './saju/types';

function never(): never {
  throw new Error('이 배포에서는 휴대폰 안 계산을 쓰지 않습니다.');
}
export function localCheck(_input: BirthInput): void { never(); }
export function localReading(_input: BirthInput): { chart: Chart; reading: FreeReading } { return never(); }
export function localDetail(_input: BirthInput, _open: boolean): DetailReport { return never(); }
