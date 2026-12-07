'use client';
// S6. 구매한 풀이 화면: 사주한장 전체 풀이 11가지
// 결제가 확인된 주문의 전용 주소에서만 열린다. 이전 판(2027 상세 리포트) 주문도 그대로 보여 준다.
import { use, useEffect, useState } from 'react';
import Link from 'next/link';
import type { Chart, PaidReport } from '@/lib/saju/types';
import type { FullReport } from '@/lib/saju/detail';
import { logEvent } from '@/lib/client';
import { ChartTable, ElementBars, LuckRow, Standards } from '@/components/ChartView';
import FlagButton from '@/components/FlagButton';
import { ItemBody, ItemHead, ItemPicker } from '@/components/DetailView';
import { DAY_TITLE, DISCLAIMER } from '@/lib/saju/public-texts';

interface Data {
  chart: Chart;
  report: FullReport | PaidReport;
  orderId: string;
}

/** 이전 판 주문(2027 상세 리포트) 화면 */
function LegacyReport({ report }: { report: PaidReport }) {
  return (
    <>
      {report.sections.map((s) => (
        <section className="card" key={s.id}>
          <h2>{s.title}</h2>
          <p>{s.body}</p>
          {s.id === 'months' && report.months.map((m) => (
            <div className="month" key={m.month}>
              <span className="m">{m.month}월</span> <span className="small">{m.pillar}월</span>
              <p style={{ margin: '6px 0 0' }}>{m.body}</p>
            </div>
          ))}
        </section>
      ))}
    </>
  );
}

export default function ReportPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [itemId, setItemId] = useState('money');

  useEffect(() => {
    fetch(`/api/report/${token}`)
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || '구매한 풀이를 찾을 수 없습니다.');
        setData(d as Data);
        logEvent('report_view');
      })
      .catch((e) => setError(e instanceof Error ? e.message : '구매한 풀이를 불러오지 못했습니다.'));
  }, [token]);

  if (error) {
    return (
      <>
        <p className="error" role="alert">{error}</p>
        <Link href="/" className="btn">첫 화면으로</Link>
      </>
    );
  }
  if (!data) {
    return <div className="loading" role="status"><div className="spinner" />구매한 풀이를 여는 중입니다</div>;
  }

  const { chart, report } = data;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };
  const pick = (id: string) => {
    setItemId(id);
    document.getElementById('item-top')?.scrollIntoView({ behavior: 'smooth' });
  };

  const full = report.kind === 'full' ? report : null;
  const item = full ? full.detail.items.find((x) => x.id === itemId) ?? full.detail.items[0] : null;

  return (
    <>
      <p className="eyebrow">{full ? '사주한장 전체 풀이' : '2027 정미년 신년운세 상세 리포트'}</p>
      <h1>{DAY_TITLE[chart.dayMaster] ?? '나의 사주'}</h1>

      <div className="notice">
        이 주소를 저장해 두면 언제든 다시 볼 수 있습니다. 주소를 아는 사람은 누구나 볼 수 있으니 공유에 주의하세요.
        <div style={{ marginTop: 8 }}>
          <button type="button" className="btn light" onClick={copy}>{copied ? '주소를 복사했습니다' : '구매한 풀이 주소 복사'}</button>
        </div>
      </div>

      <section className="card">
        <h2>사주 여덟 글자</h2>
        <ChartTable chart={chart} />
        <div style={{ marginTop: 14 }}><ElementBars chart={chart} /></div>
      </section>

      {full && item ? (
        <>
          <div id="item-top" />
          <ItemPicker items={full.detail.items} current={item} onPick={pick} />
          <ItemHead item={item} />
          <ItemBody item={item} buy={null} />
          <p className="small">{full.detail.note}</p>
        </>
      ) : (
        <LegacyReport report={report as PaidReport} />
      )}

      <details className="more">
        <summary>대운과 계산 기준</summary>
        <div style={{ marginTop: 12 }}><LuckRow chart={chart} /></div>
        <div style={{ marginTop: 12 }}><Standards chart={chart} /></div>
      </details>

      <p className="small">{DISCLAIMER}</p>
      <p className="small">이 풀이는 정해진 풀이 규칙으로 작성했습니다. 주문 번호: {data.orderId}</p>
      <FlagButton where="paid" chartKey={chart.key} />
    </>
  );
}
