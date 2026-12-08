# 결과 아카이브 (Google Sheets) 설치

1. 구글 드라이브에서 새 스프레드시트를 만든다.
2. 메뉴 **확장 프로그램 → Apps Script** → 기본 코드를 지우고 `Code.gs` 내용을 붙여넣고 저장.
3. 오른쪽 위 **배포 → 새 배포** → 유형 **웹 앱**
   - 실행 사용자: **나**
   - 액세스 권한: **모든 사용자**
   → 배포 후 권한 승인, **웹 앱 URL** (`https://script.google.com/macros/s/.../exec`) 복사.
4. GitHub 저장소 **Settings → Secrets and variables → Actions → Variables** 탭에서
   `ARCHIVE_URL` 변수를 만들고 위 URL을 넣는다.
5. Actions에서 "Deploy to GitHub Pages"를 다시 실행 (또는 main에 푸시).

로컬 테스트: 프로젝트 루트에 `.env.local` 파일을 만들고 `VITE_ARCHIVE_URL=<URL>` 입력 후 `npm run dev`.

## 메모
- 시트 `results` 탭에 한 줄씩 쌓인다 (첫 요청 때 헤더 자동 생성).
- 회차 구분: 링크를 `https://onezero01010.github.io/seminar_MBTI/?s=2026-11` 처럼 공유하면 `session` 열에 기록된다.
- `Code.gs`를 수정했다면 **배포 → 배포 관리 → 수정 → 새 버전**으로 다시 배포해야 반영된다 (URL 유지).
- 두 번째 페이지(발령장)에서 입력한 **이름·소속**이 `name`, `location` 열에 기록된다 (선택 입력, 비우면 빈칸). 이메일 등 다른 개인정보는 수집하지 않는다.
- `anonId`는 같은 기기에서 여러 번 응답했는지 구분하는 랜덤 값.

## 집계 (`summary` 탭)
- 응답이 들어올 때마다 `summary` 탭이 자동으로 다시 만들어진다. 직접 고치지 말 것 (매번 덮어씀).
- 내용: 유형별 인원·비율(회차별 열 포함), 지표별(E/I·S/N·T/F·J/P) 인원, 소속별 인원과 가장 많은 유형, 유형별 명단(이름 · 소속).
- 같은 기기·같은 회차에서 여러 번 응답했으면 **마지막 응답만** 센다. `results` 탭에는 모든 응답이 그대로 남는다.
- `results` 탭을 직접 지우거나 고친 뒤에는 시트를 새로고침하고 메뉴 **세미나 집계 → 집계 새로고침**을 누른다.
- 예전 버전으로 만든 시트도 그대로 쓸 수 있다: 다음 응답이 들어올 때 헤더 끝에 `name`, `location`이 자동으로 추가된다.
