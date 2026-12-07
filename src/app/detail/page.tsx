'use client';
// S4. 자세한 풀이 화면: 주제별 운 7가지, 시기별 운 4가지
// 홈페이지에서는 한 줄 요약과 첫 문단을 무료로 보여 주고, 나머지는 결제 후 구매한 풀이 화면에서 연다.
// 주소의 ?item= 으로 항목을 고른다. 뒤로 가기를 누르면 이전 항목으로 돌아간다.
import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import type { DetailReport } from '@/lib/saju/detail';
import { isAppShell, loadInput, logEvent } from '@/lib/client';
import { getDetail, IS_STATIC } from '@/lib/api';
import { DETAIL_ORDER } from '@/lib/premium';
import { DISCLAIMER } from '@/lib/saju/public-texts';
import { ItemBody, ItemHead, ItemPicker, isPreview, shortTitle, type BuyInfo } from '@/components/DetailView';

function pickItem(id: string | null): string {
  return id && (DETAIL_ORDER as readonly string[]).includes(id) ? id : 'money';
}

function Loading() {
  return (
    <div className="loading" role="status">
      <div className="spinner" />
      자세한 풀이를 만드는 중입니다
    </div>
  );
}

export default function DetailPage() {
  return (
    <Suspense fallback={<Loading />}>
      <DetailInner />
    </Suspense>
  );
}

function DetailInner() {
  const router = useRouter();
  const params = useSearchParams();
  const itemId = pickItem(params.get('item'));
  const [detail, setDetail] = useState<DetailReport | null>(null);
  const [open, setOpen] = useState(false);
  const [buy, setBuy] = useState<BuyInfo | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const input = loadInput();
    if (!input) {
      router.replace('/input');
      return;
    }
    getDetail(input)
      .then((r) => {
        setDetail(r.detail);
        setOpen(r.open);
      })
      .catch((e) => setError(e instanceof Error ? e.message : '풀이를 불러오지 못했습니다.'));
    // 홈페이지에서만 가격을 받아 구매 단추를 보여 준다. 앱 안과 정적 배포에는 결제가 없다.
    if (!IS_STATIC && !isAppShell()) {
      fetch('/api/orders')
        .then((r) => r.json())
        .then((d: { price: BuyInfo; canPay: boolean }) => setBuy(d.canPay ? d.price : null))
        .catch(() => setBuy(null));
    }
  }, [router]);

  useEffect(() => {
    if (detail) logEvent('detail_view', { item: itemId, open });
  }, [detail, itemId, open]);

  const go = (id: string) => {
    router.push(`/detail?item=${id}`, { scroll: true });
  };

  if (error) {
    return (
      <>
        <p className="error" role="alert">{error}</p>
        <Link href="/input" className="btn">다시 입력하기</Link>
      </>
    );
  }
  if (!detail) return <Loading />;

  const item = detail.items.find((x) => x.id === itemId) ?? detail.items[0];
  const idx = DETAIL_ORDER.indexOf(item.id as (typeof DETAIL_ORDER)[number]);
  const prev = idx > 0 ? detail.items.find((x) => x.id === DETAIL_ORDER[idx - 1]) : null;
  const next = idx < DETAIL_ORDER.length - 1 ? detail.items.find((x) => x.id === DETAIL_ORDER[idx + 1]) : null;

  return (
    <>
      <p className="eyebrow">자세한 풀이{open ? ' · 체험 기간 무료 공개' : isPreview(item) ? ' · 미리보기' : ''}</p>
      <ItemPicker items={detail.items} current={item} onPick={go} />
      <ItemHead item={item} />
      <ItemBody item={item} buy={buy} />

      <div className="btnrow" style={{ margin: '4px 0 16px' }}>
        {prev ? <button type="button" className="btn ghost" onClick={() => go(prev.id)}>이전: {shortTitle(prev)}</button> : <span />}
        {next ? <button type="button" className="btn ghost" onClick={() => go(next.id)}>다음: {shortTitle(next)}</button> : <span />}
      </div>

      <p className="small">{detail.note}</p>
      <p className="small">{DISCLAIMER}</p>
      <p className="small">이 풀이는 정해진 풀이 규칙으로 작성했습니다.</p>
      <Link href="/result" className="btn light">내 사주 한 장으로 돌아가기</Link>
    </>
  );
}
