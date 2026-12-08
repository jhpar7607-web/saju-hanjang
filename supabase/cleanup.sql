-- 사주한장 자동 삭제 예약 (수파베이스 SQL 편집기에서 한 번 실행)
-- 매일 한국 시각 새벽 3시 17분에 아래 정리를 한다.
--  1) 결제일로부터 3개월(90일)이 지난 주문: 전용 주소 값과 생년월일시·성별을 지운다.
--     주문 번호, 금액, 결제 번호, 결제일은 전자상거래법에 따라 5년 보관하므로 남긴다.
--  2) 결제가 끝나지 않은 채 7일이 지난 주문: 통째로 지운다.
--  3) 5년이 지난 주문 기록: 통째로 지운다.
--  4) 90일이 지난 이용 기록과 풀이 저장 글: 지운다.

create extension if not exists pg_cron;

-- 같은 이름의 예약이 이미 있으면 먼저 지운다 (다시 실행해도 안전)
select cron.unschedule(jobid) from cron.job where jobname = 'saju-hanjang-cleanup';

select cron.schedule(
  'saju-hanjang-cleanup',
  '17 18 * * *',  -- UTC 18:17 = 한국 시각 03:17
  $$
    update public.orders
       set input = '{}'::jsonb,
           token = 'expired-' || id,
           report = null
     where status <> 'pending'
       and coalesce(paid_at, created_at) < now() - interval '90 days'
       and token not like 'expired-%';

    delete from public.orders
     where status = 'pending' and created_at < now() - interval '7 days';

    delete from public.orders
     where coalesce(paid_at, created_at) < now() - interval '5 years';

    delete from public.events where at < now() - interval '90 days';
    delete from public.readings where created_at < now() - interval '90 days';
  $$
);

-- 등록 확인: 아래를 실행하면 saju-hanjang-cleanup 한 줄이 보여야 한다.
-- select jobname, schedule, active from cron.job;
-- 실행 기록 확인:
-- select status, start_time, return_message from cron.job_run_details order by start_time desc limit 5;
