'use client';
// 결과 화면 아래의 "더 자세한 풀이" 메뉴: 주제별 운 7가지, 시기별 운 4가지
import Link from 'next/link';
import type { DetailItem, DetailReport } from '@/lib/saju/detail';

function MenuCard({ item }: { item: DetailItem }) {
  return (
    <Link href={`/detail?item=${item.id}`} className="menu-card">
      <span className="menu-title">
        {item.title}
        {item.flowLabel && <span className={`tag flow-${item.flow}`}>2027 {item.flowLabel}</span>}
      </span>
      <span className="menu-sum">{item.summary}</span>
    </Link>
  );
}

export default function DetailMenu({ detail, open, selling }: { detail: DetailReport; open: boolean; selling: boolean }) {
  const topics = detail.items.filter((x) => x.group === 'topic');
  const periods = detail.items.filter((x) => x.group === 'period');
  return (
    <section className="card" aria-labelledby="h-more">
      <h2 id="h-more">더 자세한 풀이</h2>
      <p className="small" style={{ marginTop: 0 }}>
        {open
          ? '지금은 체험 기간이라 모든 풀이를 무료로 볼 수 있습니다.'
          : selling
            ? '항목마다 한 줄 요약과 첫 풀이는 무료입니다. 결제 한 번으로 11가지 전체 풀이를 볼 수 있습니다.'
            : '항목마다 한 줄 요약과 첫 풀이는 무료입니다. 전체 풀이는 홈페이지에서 결제 후 볼 수 있습니다.'}
      </p>
      <h3 className="menu-head">주제별 운</h3>
      <div className="menu">
        {topics.map((it) => <MenuCard key={it.id} item={it} />)}
      </div>
      <h3 className="menu-head">시기별 운</h3>
      <div className="menu">
        {periods.map((it) => <MenuCard key={it.id} item={it} />)}
      </div>
    </section>
  );
}
