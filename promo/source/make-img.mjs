// 녹화용 더미 이미지(지적 캡처·샘플 작품)를 그린다
import { chromium } from 'playwright';
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const p = await b.newPage({ viewport: { width: 800, height: 600 } });
const F = `font-family:Pretendard,sans-serif`;
const cap = (title, body) => `<body style="margin:0;${F};background:#eef6ff">
<div style="height:60px;background:#3b82f6;color:#fff;display:flex;align-items:center;padding:0 28px;font-size:26px;font-weight:700">AI 그림책 만들기</div>
<div style="padding:30px;display:flex;gap:24px"><div style="width:360px;height:360px;border-radius:18px;background:linear-gradient(135deg,#fde68a,#fca5a5);display:flex;align-items:center;justify-content:center;font-size:120px">${title}</div>
<div style="flex:1"><div style="font-size:24px;font-weight:700;margin-bottom:14px">${body}</div>
<div style="height:18px;background:#cbd5e1;border-radius:9px;margin:10px 0;width:90%"></div><div style="height:18px;background:#cbd5e1;border-radius:9px;margin:10px 0;width:70%"></div>
<div style="margin-top:140px;display:inline-block;padding:16px 40px;border-radius:14px;background:#94a3b8;color:#fff;font-size:24px;font-weight:700;outline:5px solid #ef4444;outline-offset:6px">다음 ›</div></div></div></body>`;
const art = (bg, sky, shapes) => `<body style="margin:0;width:800px;height:600px;background:${bg};overflow:hidden"><svg width="800" height="600">
<rect width="800" height="380" fill="${sky}"/><circle cx="640" cy="110" r="70" fill="#fde047"/>${shapes}<rect y="380" width="800" height="220" fill="#86efac"/></svg></body>`;
const shots = [
  ['cap1', cap('🐰', '토끼가 숲으로 갔어요')], ['cap2', cap('🌙', '그림을 저장하는 중…')],
  ['art1', art('#fff', '#bae6fd', '<path d="M100 380 L260 160 L420 380Z" fill="#a78bfa"/><path d="M300 380 L480 120 L660 380Z" fill="#818cf8"/><circle cx="200" cy="470" r="40" fill="#f472b6"/>')],
  ['art2', art('#fff', '#fecaca', '<rect x="260" y="200" width="260" height="180" fill="#fb923c"/><path d="M240 210 L390 90 L540 210Z" fill="#dc2626"/><rect x="360" y="290" width="60" height="90" fill="#78350f"/>')],
  ['art3', art('#fff', '#c7d2fe', '<ellipse cx="400" cy="300" rx="170" ry="110" fill="#fbbf24"/><circle cx="340" cy="280" r="18" fill="#111"/><circle cx="460" cy="280" r="18" fill="#111"/><path d="M350 340 Q400 380 450 340" stroke="#111" stroke-width="10" fill="none"/>')],
];
for (const [n, html] of shots) { await p.setContent(html); await p.screenshot({ path: `img/${n}.png` }); }
await b.close();
