const g = document.getElementById('c').getContext('2d');
const img = n => Object.assign(new Image(), { src: `assets/${n}.png` });
const normal = img('normal'), skill = img('skill');

const keys = {}, hit = {};
const press = (k, on) => { if (on && !keys[k]) hit[k] = true; keys[k] = on; };
addEventListener('keydown', e => { if (/Arrow|Space/.test(e.code)) e.preventDefault(); press(e.code, true); });
addEventListener('keyup', e => press(e.code, false));
addEventListener('blur', () => Object.keys(keys).forEach(k => keys[k] = false));
document.querySelectorAll('button').forEach(b => {
  b.onpointerdown = () => press(b.dataset.k, true);
  b.onpointerup = b.onpointerleave = b.onpointercancel = () => press(b.dataset.k, false);
});

// 레벨 데이터: [x, y, 너비, 높이]
const LEVEL = [
  [0,460,800,80], [940,460,600,80], [1680,460,500,80], [2320,460,700,80], [3160,460,1100,80],
  [450,340,160,20], [1100,350,140,20], [1320,260,140,20], [1900,340,180,20], [2650,330,160,20]
];
const SPAWN = [600, 1150, 1400, 1850, 2050, 2500, 2800];
let p, foes, shots, cam, state;

function reset() {
  p = { x: 80, y: 370, w: 46, h: 90, vx: 0, vy: 0, dir: 1, jumps: 2, dash: 0, dashCd: 0, cast: 0, cd: 0, hp: 3, inv: 0, safe: 80 };
  foes = SPAWN.map(x => ({ x, y: 200, w: 40, h: 36, vx: -1.3, vy: 0, hp: 1 }));
  foes.push({ x: 3800, y: 200, w: 100, h: 110, vx: -2, vy: 0, hp: 8, boss: true, inv: 0 });
  shots = []; cam = 0; state = 'play';
}

const touch = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
const solids = LEVEL.map(([x, y, w, h]) => ({ x, y, w, h }));

function move(o) { // 발판은 위에서만 착지
  o.x += o.vx;
  const feet = o.y + o.h;
  o.y += o.vy;
  for (const s of solids) {
    if (o.vy >= 0 && feet <= s.y && o.y + o.h >= s.y && o.x + o.w > s.x && o.x < s.x + s.w) {
      o.y = s.y - o.h; o.vy = 0; return s;
    }
  }
}

function hurt() {
  if (p.inv > 0) return;
  p.hp--; p.inv = 90; p.vy = -8;
  if (p.hp <= 0) state = 'over';
}

function damage(f, n) {
  if (f.inv > 0) return;
  f.hp -= n; f.inv = 30;
  if (f.boss && f.hp <= 0) state = 'clear';
}

function update() {
  if (hit.KeyR) reset();
  if (state !== 'play') return;
  const axis = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0);
  if (axis) p.dir = axis;
  if (hit.KeyX && !p.dashCd) { p.dash = 14; p.dashCd = 45; }
  if (hit.KeyC && !p.cd) {
    p.cast = 20; p.cd = 90;
    shots.push({ x: p.x + p.w / 2, y: p.y + 20, w: 34, h: 24, vx: 10 * p.dir, life: 50 });
  }
  if ((hit.KeyZ || hit.Space) && p.jumps) { p.vy = -12.5; p.jumps--; }
  p.vx = p.dash ? 14 * p.dir : 5 * axis;
  p.vy = p.dash ? 0 : Math.min(p.vy + 0.6, 14);
  const ground = move(p);
  p.x = Math.max(0, Math.min(p.x, 4200));
  if (ground) {
    p.jumps = 2;
    p.safe = Math.max(ground.x + 20, Math.min(p.x, ground.x + ground.w - 70));
  }
  if (p.y > 600) { p.inv = 0; hurt(); p.x = p.safe; p.y = 120; p.vy = 0; }
  for (const k of ['dash', 'dashCd', 'cast', 'cd', 'inv']) if (p[k] > 0) p[k]--;

  for (const s of shots) {
    s.x += s.vx; s.life--;
    for (const f of foes) if (s.life > 0 && touch(s, f)) { damage(f, 2); s.life = 0; }
  }
  shots = shots.filter(s => s.life > 0);

  for (const f of foes) {
    if (Math.abs(f.x - p.x) > 900) continue; // 화면 근처만 움직임
    if (f.inv > 0) f.inv--;
    f.vy += 0.6;
    const s = move(f);
    if (s && (f.x <= s.x || f.x + f.w >= s.x + s.w)) f.vx = Math.abs(f.vx) * (f.x <= s.x ? 1 : -1);
    if (f.boss && s && Math.random() < 0.012) f.vy = -13;
    if (!touch(p, f)) continue;
    if (p.dash) damage(f, 1);
    else if (p.vy > 0 && p.y + p.h - f.y < 22) { damage(f, 1); p.vy = -10; p.jumps = 1; }
    else if (!(f.inv > 0)) hurt();
  }
  foes = foes.filter(f => f.hp > 0);
  cam = Math.max(0, Math.min(p.x - 320, 4260 - 960));
}

const box = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };

function draw() {
  box('#cfe3f0', 0, 0, 960, 540);
  for (let i = 0; i < 18; i++) { // 야근하는 도시 배경
    const x = i * 150 - cam * 0.3, h = 150 + (i * 67) % 170;
    box('#9fb4cc', x, 540 - h, 110, h);
    for (let y = 560 - h; y < 440; y += 40) box('#fff3b0', x + 20 + (i % 3) * 25, y, 18, 14);
  }
  g.save(); g.translate(-cam, 0);
  for (const s of solids) { box('#3b4266', s.x, s.y, s.w, s.h); box('#111', s.x, s.y, s.w, 5); }
  for (const f of foes) { // 적: 서류 뭉치
    if (f.inv % 6 > 2) continue;
    box('#111', f.x - 3, f.y - 3, f.w + 6, f.h + 6); box('#fff', f.x, f.y, f.w, f.h);
    for (let y = 8; y < f.h - 6; y += f.boss ? 18 : 9) box('#aaa', f.x + 6, f.y + y, f.w - 12, 2);
    box('#111', f.x + f.w * 0.2, f.y + f.h * 0.35, f.w * 0.15, f.h * 0.18);
    box('#111', f.x + f.w * 0.65, f.y + f.h * 0.35, f.w * 0.15, f.h * 0.18);
    if (f.boss) box('#e00', f.x, f.y - 16, f.hp * 12.5, 7);
  }
  for (const s of shots) box('#f00', s.x, s.y, s.w, s.h);

  const red = p.dash || p.cast, sprite = red ? skill : normal;
  if (p.inv % 8 < 4) {
    g.save(); g.translate(p.x + p.w / 2, p.y); g.scale(p.dir, 1);
    const step = p.vx && !p.vy ? Math.sin(performance.now() / 60) * 8 : 0;
    g.strokeStyle = '#111'; g.lineWidth = 5; g.lineCap = 'round';
    g.beginPath(); g.moveTo(-8, 74); g.lineTo(-10 + step, 88); g.moveTo(14, 74); g.lineTo(16 - step, 88); g.stroke();
    const draw1 = dx => sprite.complete && g.drawImage(sprite, -62 + dx, -24, 110, 103);
    if (p.dash) { g.globalAlpha = 0.25; draw1(-50); draw1(-25); g.globalAlpha = 1; }
    draw1(0); g.restore();
  }
  g.restore();

  g.fillStyle = '#111'; g.textAlign = 'left'; g.font = 'bold 22px system-ui';
  g.fillText(`체력 ${'♥'.repeat(Math.max(p.hp, 0))}　돌진 ${p.dashCd ? '충전 중' : '준비'}　스킬 ${p.cd ? '충전 중' : '준비'}`, 20, 34);
  if (state !== 'play') {
    box('#000a', 0, 0, 960, 540); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = 'bold 44px system-ui';
    g.fillText(state === 'clear' ? '퇴근 성공!' : '야근 확정…', 480, 260);
    g.font = '22px system-ui'; g.fillText('R 또는 재시작 버튼을 누르세요', 480, 310);
  }
}

let last = performance.now(), acc = 0;
function loop(now) {
  acc += Math.min(now - last, 100); last = now;
  while (acc >= 1000 / 60) { update(); for (const k in hit) delete hit[k]; acc -= 1000 / 60; }
  draw(); requestAnimationFrame(loop);
}
reset(); requestAnimationFrame(loop);
