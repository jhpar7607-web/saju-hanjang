@echo off
chcp 65001 > nul
rem 사주한장 홈페이지를 내 컴퓨터에서 열어 보는 파일 (윈도우)
rem 처음 한 번은 필요한 부품을 내려받느라 몇 분 걸립니다.
cd /d "%~dp0"
where node > nul 2>&1
if errorlevel 1 (
  echo Node.js 가 설치돼 있지 않습니다. https://nodejs.org 에서 LTS 버전을 설치한 뒤 다시 실행하세요.
  pause
  exit /b
)
if not exist node_modules (
  echo 처음 실행이라 필요한 부품을 내려받습니다. 몇 분 걸립니다...
  call npm install
)
echo 잠시 후 브라우저에서 http://localhost:3000 이 열립니다. 끝내려면 이 창을 닫으세요.
start "" cmd /c "timeout /t 8 > nul && start http://localhost:3000"
call npm run dev
