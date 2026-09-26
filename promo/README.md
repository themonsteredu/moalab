# 모아랩 업무 워크스페이스 홍보영상

- `moalab-promo.mp4` — 1920×1080, 30fps, 약 57초, 배경음악 + 하단 한국어 자막 포함
- 실제 앱 화면(홈 대시보드, 업무 나누기, 프로그램·검증, 일정 달력, 기관 관리 표, 제안서, 스마트폰 화면)을 녹화해 자막과 함께 편집했습니다.
- 화면에 나오는 이름·학교·연락처는 모두 녹화용으로 지어낸 더미 데이터입니다 (실제 개인정보 없음).
- `moalab-promo.srt` — 자막 파일 (유튜브 등에 따로 올릴 때 사용)
- `source/` — 다시 만들 때 쓰는 녹화·편집 스크립트 (앱 배포에는 포함되지 않음)

## 다시 만들기

```bash
npm ci && npx next build && npx next start        # 앱 실행 (NEXT_PUBLIC_SUPABASE_* 는 아무 값이나 — 응답은 가짜 데이터로 가로챈다)
cd promo/source
pip install numpy imageio-ffmpeg
node make-img.mjs          # 더미 캡처·작품 이미지
node go.mjs                # 장면 녹화 → clips/, frames/
node render.mjs            # compose.html 을 프레임 단위로 렌더 → out/
python3 music.py           # 배경음악 합성 (저작권 없음)
ffmpeg -framerate 30 -i out/%05d.jpg -i music.wav -c:v libx264 -crf 20 -pix_fmt yuv420p -c:a aac -shortest ../moalab-promo.mp4
```

- `mock.mjs` — Supabase REST 응답을 가로채 돌려주는 더미 데이터
- `rec.mjs` — CDP 스크린캐스트 녹화 → 30fps 클립
- `compose.html` — 편집 화면 (장면·자막·전환)
