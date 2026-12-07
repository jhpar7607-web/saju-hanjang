#!/bin/sh
# 사주한장 홈페이지를 내 컴퓨터에서 열어 보는 파일 (맥)
cd "$(dirname "$0")"
if ! command -v node > /dev/null; then
  echo "Node.js 가 설치돼 있지 않습니다. https://nodejs.org 에서 LTS 버전을 설치한 뒤 다시 실행하세요."
  read -r _
  exit 1
fi
[ -d node_modules ] || npm install
(sleep 8 && open http://localhost:3000) &
npm run dev
