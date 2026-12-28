# 논문 교정실

원본과 수정본을 넣으면 주석과 주석 번호, 표의 숫자와 별표, 그림 속 숫자, 제목, 초록, 빠진 내용, 본문 글자가 다른 곳을 찾아 나란히 보여 주는 웹사이트입니다.
서버 프로그램이 필요 없는 정적 웹사이트라서 이 폴더를 그대로 올리면 어느 컴퓨터에서나 주소로 열 수 있습니다. 논문은 여는 사람의 브라우저 안에서만 읽습니다.

## 웹서비스 배포 (GitHub Pages)
빌드 과정이 없습니다. main 브랜치의 최상위 폴더가 그대로 사이트입니다.
저장소의 Settings, Pages에서 Source를 'Deploy from a branch', Branch를 main과 /(root)로 정하면 켜집니다. 그 뒤로는 main에 올릴 때마다 사이트가 바뀝니다.
논문이 밖으로 나가지 못하게 막는 설정은 index.html 머리의 Content-Security-Policy에 있습니다. _headers는 Netlify에 올릴 때만 쓰입니다.

## 내 컴퓨터에서 켜 보기
`python3 -m http.server 8000` 실행 뒤 http://localhost:8000 을 엽니다. index.html을 두 번 눌러 여는 방식은 PDF 읽기가 막힐 수 있습니다.

## 파일
- js/parse.js 한글(HWP, HWPX), 워드, PDF 읽기. 자동 번호, 주석, 표, 그림 지문 포함
- js/key.js 핵심 대조(주석, 표, 그림, 제목, 초록, 누락, 본문)
- js/calc.js 대조 계산을 화면과 따로 돌리는 일꾼(웹 워커). 느린 컴퓨터에서도 화면이 멈추지 않게 한다
- js/easy.js 쉬운 화면
- about.html 사용 방법. 쉬운 화면의 '사용 방법'도 이 파일을 읽어 보여 준다. img/는 거기 쓰는 화면 사진
- js/diff.js, js/rules.js, js/app.js 전체 글 대조와 맞춤법 화면
- js/export.js 고칠 곳 목록, 교정 대장, 변경추적 워드, HWPX 저장
- vendor/ JSZip, pako, cfb, pdf.js

파일을 고치면 index.html과 about.html의 ?v= 숫자를 올려야 이용자 브라우저가 새 파일을 받습니다.
