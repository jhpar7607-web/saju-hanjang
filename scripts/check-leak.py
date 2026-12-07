# 홈페이지 화면 코드에 유료 풀이 문장이 들어갔는지 검사한다.
# 사용법: npx next build 다음에 python3 scripts/check-leak.py  (누출이 있으면 실패로 끝난다)
import glob, os, re, sys

detail = open('src/lib/saju/detail-texts.ts', encoding='utf8').read()
texts = open('src/lib/saju/texts.ts', encoding='utf8').read()
# 유료 문장 묶음에서 15자 이상 문장을 모두 뽑아 표본으로 쓴다.
samples = set()
for src in (detail, texts):
    for m in re.finditer(r"'([^'\n]{15,})'", src):
        samples.add(m.group(1)[:15])
# 무료로 보여 주는 문장(texts.ts 의 일간 성향, 2027 총운 한 줄 등)도 섞여 있으므로,
# 무료 화면 파일(public-texts.ts)에 있는 문장은 뺀다.
public = open('src/lib/saju/public-texts.ts', encoding='utf8').read()
samples = {s for s in samples if s not in public}

files = glob.glob('.next/static/**/*.js', recursive=True)
if not files:
    print('화면 코드가 없습니다. 먼저 npx next build 를 실행하세요.')
    sys.exit(2)
blob = '\n'.join(open(f, encoding='utf8', errors='ignore').read() for f in files)
leaks = sorted(s for s in samples if s in blob)
print(f'화면 코드 파일 {len(files)}개, 검사 문장 {len(samples)}개, 누출 {len(leaks)}개')
for s in leaks[:20]:
    print('  누출:', s)
sys.exit(1 if leaks else 0)
