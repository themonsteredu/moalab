// 장면별 녹화:  node go.mjs home task apps detail schedule roles proposal mobile
import { session, record, BASE } from './rec.mjs';
const w = (ms) => new Promise((r) => setTimeout(r, ms));
// 사람이 굴리는 것처럼 부드럽게 내린다
async function scroll(p, dy, ms = 1500) {
  const steps = Math.round(ms / 16);
  for (let i = 0; i < steps; i++) {
    const k = (i + 1) / steps, prev = i / steps;
    const e = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
    await p.evaluate((d) => window.scrollBy(0, d), dy * (e(k) - e(prev)));
    await w(16);
  }
}
const go = async (p, path) => { await p.goto(BASE + path); await w(2500); };

const want = new Set(process.argv.slice(2));
const on = (n) => want.size === 0 || want.has(n);

await session(async (p) => {
  if (on('home')) {
    await go(p, '/home');
    await record(p, 'home', async () => {
      await w(1500);
      await p.getByText('일정 · 마감', { exact: true }).first().click(); await w(2800);
      await scroll(p, 420, 1400); await w(1200);
      await p.getByText('AI 그림책 교육안 정리').first().locator('xpath=ancestor::*[.//button][1]').locator('button').first().click().catch(() => {});
      await w(2200);
    });
  }
  if (on('task')) {
    await go(p, '/task');
    await record(p, 'task', async () => {
      await w(1500);
      await p.getByRole('button', { name: '사람별', exact: true }).click(); await w(2200);
      await scroll(p, 380, 1600); await w(2500);
    });
  }
  if (on('apps')) {
    await go(p, '/apps');
    await record(p, 'apps', async () => {
      await w(1300);
      await p.getByText('AI 그림', { exact: true }).first().click(); await w(1300);
      await p.getByText('AI 음악', { exact: true }).first().click(); await w(2600);
    });
  }
  if (on('detail')) {
    await go(p, '/apps/app0');
    await record(p, 'detail', async () => {
      await w(1500);
      await scroll(p, 560, 1800); await w(3200);
      await scroll(p, 520, 1500); await w(2500);
    });
  }
  if (on('schedule')) {
    await go(p, '/schedule');
    await record(p, 'schedule', async () => {
      await w(1200);
      await p.getByRole('button', { name: '전체', exact: true }).click(); await w(2200);
      await p.getByText('24', { exact: true }).first().click().catch(() => {}); await w(1200);
      await scroll(p, 420, 1400); await w(2400);
    });
  }
  if (on('roles')) {
    await go(p, '/roles/u0');
    await scroll(p, 300, 10);
    await record(p, 'roles', async () => {
      await w(1500);
      const s = p.getByPlaceholder(/줄에서 찾기/);
      await s.click(); await w(400);
      await s.pressSequentially('초등', { delay: 260 }); await w(2600);
      await s.fill(''); await w(1800);
    });
  }
  if (on('proposal')) {
    await go(p, '/proposal');
    await record(p, 'proposal', async () => {
      await w(1000);
      await p.getByPlaceholder('예: 광주 ○○중학교').pressSequentially('햇살초등학교', { delay: 140 }); await w(600);
      await p.getByRole('button', { name: '프로그램 고르기' }).click(); await w(1200);
      await p.getByText('AI 그림책 만들기', { exact: true }).last().click(); await w(500);
      await p.getByText('나만의 AI 작곡가', { exact: true }).last().click(); await w(700);
      await p.getByRole('button', { name: /담고 닫기/ }).click(); await w(1500);
      await scroll(p, 520, 1600); await w(2500);
    });
  }
}, { width: 1600, height: 900 });

if (on('mobile')) {
  await session(async (p) => {
    await go(p, '/mywork');
    await record(p, 'mobile', async () => {
      await w(1500); await scroll(p, 360, 1600); await w(1400);
      await p.goto(BASE + '/home'); await w(2800); await scroll(p, 300, 1400); await w(1500);
    });
  }, { width: 390, height: 844, mobile: true, role: 'teacher' });
}
