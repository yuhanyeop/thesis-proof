# 시험 도구

지어낸 논문에 오류를 심어, 사이트가 제대로 찾는지 봅니다. 실제 논문은 들어 있지 않습니다. Node와 Playwright(크롬)가 있어야 합니다.

`tests/run.sh` 하나로 전체를 돌립니다. 뒤에 숫자를 붙이면 그 번호로 논문을 새로 만듭니다.

- gen2.js 무작위 논문과 오류 37가지, docx2.js 같은 논문을 워드로, gen.js 정해진 논문
- fuzz.js 오류를 심고 찾은 수와 헛지적을 센다. `node fuzz.js 시작번호 편수 오류수 [그림축소]` 오류수 0은 오류를 하나씩
- cross.js 형식을 섞는다. `node cross.js 시작번호 편수 오류수 hwpx pdf` PDF는 LibreOffice가 있어야 한다
- mut.js, num2.js, cap.js 정해진 사고, 주석 번호, 표 제목 / figfuzz.js 그림 / typed.js 손으로 단 주석 / acc.js 맞춤법
- real.js 한글 파일이 든 폴더를 주면 그 파일로 시험한다
- ui.js 화면 시험. 뒤에 main, stop, noworker / worker.js 일꾼 계산 확인 / slow.js 느린 컴퓨터에서 멈추는 시간
- pick.js 파일을 고르는 사이 화면이 바뀌어도 파일이 들어가는지
- gold.js 고치기 전후의 결과가 같은지 견줄 지문을 남긴다
- mkhelp.js 사용 방법에 넣는 화면 사진을 다시 찍는다
