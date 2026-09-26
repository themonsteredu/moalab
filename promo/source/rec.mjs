// 실제 앱 화면을 CDP 스크린캐스트로 녹화 → ffmpeg 로 30fps 클립
import { chromium } from 'playwright';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { mockContext } from './mock.mjs';

export const FF = process.env.FFMPEG
  ?? execFileSync('python3', ['-c', 'import imageio_ffmpeg as f;print(f.get_ffmpeg_exe())']).toString().trim();
const DPR = Number(process.env.DPR || 1.5);
export const BASE = process.env.BASE || 'http://localhost:3000';
// jsDelivr 가 막힌 환경이라 에스코어드림 대신 로컬 Pretendard 로 그린다
const FONT = `*{font-family:"Pretendard","S-Core Dream",sans-serif !important}`;

export async function session(fn, { width = 1600, height = 900, role = 'admin', mobile = false } = {}) {
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
  const ctx = await b.newContext({ viewport: { width, height }, deviceScaleFactor: DPR, isMobile: mobile, hasTouch: mobile });
  await mockContext(ctx, role);
  await ctx.addInitScript((css) => {
    document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s); });
  }, FONT);
  const page = await ctx.newPage();
  page.vp = { width, height };
  try { await fn(page); } finally { await b.close(); }
}

export async function record(page, name, actions) {
  const { width, height } = page.vp;
  const dir = `clips/${name}`; fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const cdp = await page.context().newCDPSession(page);
  const frames = [];
  cdp.on('Page.screencastFrame', async (f) => {
    const i = frames.length; frames.push(f.metadata.timestamp);
    fs.writeFileSync(`${dir}/${String(i).padStart(5, '0')}.jpg`, Buffer.from(f.data, 'base64'));
    cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
  });
  const W = Math.round(width * DPR / 2) * 2, H = Math.round(height * DPR / 2) * 2;
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: W, maxHeight: H, everyNthFrame: 1 });
  const start = Date.now() / 1000;
  await actions();
  const end = Date.now() / 1000;
  await cdp.send('Page.stopScreencast');
  let list = '';
  frames.forEach((t, i) => {
    const next = i + 1 < frames.length ? frames[i + 1] : end;
    list += `file '${String(i).padStart(5, '0')}.jpg'\nduration ${Math.max(0.001, next - t).toFixed(4)}\n`;
  });
  list += `file '${String(frames.length - 1).padStart(5, '0')}.jpg'\n`;
  fs.writeFileSync(`${dir}/list.txt`, list);
  execFileSync(FF, ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', `${dir}/list.txt`,
    '-vf', `fps=30,scale=${W}:${H}:flags=lanczos,format=yuv420p`, '-c:v', 'libx264', '-crf', '14', '-preset', 'medium', `clips/${name}.mp4`]);
  // compose.html 이 읽을 프레임 (30fps 로 고른 것)
  const fdir = `frames/${name}`; fs.rmSync(fdir, { recursive: true, force: true }); fs.mkdirSync(fdir, { recursive: true });
  execFileSync(FF, ['-y', '-loglevel', 'error', '-i', `clips/${name}.mp4`, '-q:v', '3', `${fdir}/%05d.jpg`]);
  console.log(name, frames.length, 'frames', (end - start).toFixed(1), 's', fs.readdirSync(fdir).length, 'out', `${W}x${H}`);
}
