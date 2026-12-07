'use client';
// 깃허브 무료 주소(정적 배포)에서 새 홈페이지로 안내하는 부품
// 배포 설정 NEXT_PUBLIC_MOVED_TO 에 새 주소가 있으면, 같은 화면의 새 주소로 바로 옮겨 준다.
import { useEffect } from 'react';

const MOVED_TO = (process.env.NEXT_PUBLIC_MOVED_TO || '').replace(/\/$/, '');
const BASE = process.env.NEXT_PUBLIC_BASE_PATH || '';

export default function MovedNotice() {
  useEffect(() => {
    if (!MOVED_TO) return;
    const path = window.location.pathname.startsWith(BASE)
      ? window.location.pathname.slice(BASE.length) || '/'
      : window.location.pathname;
    window.location.replace(MOVED_TO + path + window.location.search);
  }, []);
  if (!MOVED_TO) return null;
  return (
    <p className="moved" role="status">
      사주한장이 새 주소로 옮겼습니다. 잠시 후 <a href={MOVED_TO}>{MOVED_TO}</a> 로 이동합니다.
    </p>
  );
}
