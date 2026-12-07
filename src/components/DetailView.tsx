'use client';
// 자세한 풀이 한 항목을 그리는 부품
// 자세한 풀이 화면(미리보기)과 구매한 풀이 화면(전체)에서 함께 쓴다.
import Link from 'next/link';
import type { DetailItem } from '@/lib/saju/detail';
import { won } from '@/lib/client';

/** 한 항목의 미리보기인지 (서버가 첫 문단만 보낸 경우) */
export function isPreview(item: DetailItem): item is DetailItem & { preview: true; inside: string[] } {
  return (item as { preview?: boolean }).preview === true;
}

/** 항목 제목에서 괄호 설명을 뺀 짧은 이름 */
export function shortTitle(item: DetailItem): string {
  return item.title.replace(/ \(.+\)$/, '');
}

/** 항목 머리: 제목, 한 줄 요약, 2027 흐름 */
export function ItemHead({ item }: { item: DetailItem }) {
  return (
    <>
      <h1 style={{ marginTop: 18 }}>{item.title}</h1>
      <p className="yearline">{item.summary}</p>
      {item.flowLabel && (
        <p className="small" style={{ marginTop: -4 }}>
          2027년 흐름 <span className={`tag flow-${item.flow}`}>{item.flowLabel}</span>
        </p>
      )}
    </>
  );
}

/** 묶음 전환(주제별/시기별)과 항목 고르기 단추 */
export function ItemPicker({
  items, current, onPick,
}: { items: DetailItem[]; current: DetailItem; onPick: (id: string) => void }) {
  const list = items.filter((x) => x.group === current.group);
  const firstOf = (g: 'topic' | 'period') => items.find((x) => x.group === g)?.id ?? current.id;
  return (
    <>
      <div className="seg" role="group" aria-label="풀이 묶음" style={{ margin: '10px 0 12px' }}>
        <button type="button" aria-pressed={current.group === 'topic'} onClick={() => onPick(firstOf('topic'))}>주제별 운</button>
        <button type="button" aria-pressed={current.group === 'period'} onClick={() => onPick(firstOf('period'))}>시기별 운</button>
      </div>
      <div className="pick" role="group" aria-label="항목 고르기">
        {list.map((x) => (
          <button type="button" key={x.id} aria-pressed={x.id === current.id} onClick={() => onPick(x.id)}>
            {shortTitle(x)}
          </button>
        ))}
      </div>
    </>
  );
}

/** 첫 문단 (항상 무료) */
function FirstSection({ item }: { item: DetailItem }) {
  const first = item.sections[0];
  return (
    <section className="card">
      <h2>{first.title}</h2>
      <p style={{ marginBottom: 0 }}>{first.body}</p>
    </section>
  );
}

/** 첫 문단 다음의 나머지 전체 */
function RestSections({ item }: { item: DetailItem }) {
  return (
    <>
      {item.sections.slice(1).map((s) => (
        <section className="card" key={s.title}>
          <h2>{s.title}</h2>
          <p style={{ marginBottom: 0 }}>{s.body}</p>
        </section>
      ))}
      {item.rows && item.rows.length > 0 && (
        <section className="card" aria-label={item.rowsTitle}>
          <h2>{item.rowsTitle}</h2>
          {item.rows.map((r) => (
            <div className={`month${r.highlight ? ' hl' : ''}`} key={r.label}>
              <div>
                <span className="m">{r.label}</span>
                {r.tag && <span className={`tag ${r.highlight ? 'good' : r.tag === '보통' || r.tag === '잔잔함' ? 'plain' : 'care'}`}>{r.tag}</span>}
              </div>
              {r.sub && <div className="small" style={{ margin: '2px 0 4px' }}>{r.sub}</div>}
              <div>{r.body}</div>
            </div>
          ))}
        </section>
      )}
      {item.tips && item.tips.length > 0 && (
        <section className="card">
          <h2>실천 팁</h2>
          <ol className="actions">
            {item.tips.map((t) => <li key={t}>{t}</li>)}
          </ol>
        </section>
      )}
    </>
  );
}

/** 잠긴 부분 안내와 구매 단추 */
function Locked({ inside, buy }: { inside: string[]; buy: BuyInfo | null }) {
  return (
    <section className="card locked" aria-label="잠긴 풀이">
      <h2>전체 풀이에 담긴 내용</h2>
      <ul>
        {inside.map((t) => <li key={t}>{t}</li>)}
      </ul>
      {buy ? (
        <>
          <p className="small" style={{ marginTop: 0 }}>
            결제 한 번으로 주제별 운 7가지와 시기별 운 4가지를 모두 엽니다.
          </p>
          <p className="price" style={{ margin: '4px 0 10px' }}>
            {buy.promo && <s>{won(buy.regular)}</s>}
            {won(buy.amount)}
          </p>
          <Link href="/pay" className="btn accent">전체 풀이 보기</Link>
        </>
      ) : (
        <p className="notice" style={{ marginBottom: 0 }}>전체 풀이는 홈페이지에서 결제 후 볼 수 있습니다.</p>
      )}
    </section>
  );
}

export interface BuyInfo { amount: number; regular: number; promo: boolean }

/**
 * 항목 본문.
 * - 전체가 들어 있으면 전부 보여 준다 (구매한 풀이, 체험 기간).
 * - 미리보기면 첫 문단과 잠긴 내용 목록, 구매 단추를 보여 준다.
 */
export function ItemBody({ item, buy }: { item: DetailItem; buy: BuyInfo | null }) {
  return (
    <>
      <FirstSection item={item} />
      {isPreview(item) ? <Locked inside={item.inside} buy={buy} /> : <RestSections item={item} />}
    </>
  );
}
