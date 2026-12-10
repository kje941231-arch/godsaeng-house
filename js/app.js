// 갓생 하우스 화면
import * as D from './data.js';
import * as St from './state.js';
import { sync, initSync, login, logout } from './sync.js';
import { pix } from './pix.js';

const $ = (sel, el = document) => el.querySelector(sel);
const app = $('#app');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const won = n => n.toLocaleString('ko-KR');
const roomName = id => D.ROOMS.find(r => r.id === id)?.name || '';
const st = () => St.S; // replaceState 뒤에도 최신 상태를 쓰기 위해

let tab = 'home';
let roomId = 'home';
const place = () => D.PLACES.find(p => p.id === roomId) || D.PLACES[0];
const floor = () => ({ ...D.FLOOR, top: place().floorTop });
const outfitSlot = () => roomId === 'home' && D.isDark(new Date().getHours()) ? 'night' : roomId;
const outfitOf = slot => (st().outfits || {})[slot] || st().outfit || D.PLACE_OUTFIT[slot];
const curOutfit = () => D.OUTFITS.find(o => o.id === outfitOf(outfitSlot())) || D.OUTFITS[0];
let closetSlot = null;
const placeImg = p => (p.night && D.isDark(new Date().getHours())) ? p.night : (p.seasons && p.seasons[D.season()]) || p.img;
let dayView = 'today', placeMenu = false;
let growTab = 'cal';
let calMonth = St.today().slice(0, 7);

// ---------- 공통 ----------
function vibrate() { if (st().settings.vibe && navigator.vibrate) navigator.vibrate(25); }
function toast(msg) {
  document.querySelectorAll('.toast').forEach(t => t.remove());
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
  document.body.appendChild(t); setTimeout(() => t.remove(), 2200);
}
// 눌러서 고르는 버튼 묶음 (select 대신)
const chips = (id, label, list, cur) => `<div class="fl">${label}</div><div class="chips" id="${id}">${list.map(([v, n]) => `<button type="button" class="${String(v) === String(cur) ? 'on' : ''}" data-cv="${v}">${n}</button>`).join('')}</div>`;
const fval = (m, s) => { const el = m.querySelector(s); return el.classList.contains('chips') ? (el.querySelector('.on')?.dataset.cv ?? '') : el.value; };
function modal(html, onClose) {
  const m = document.createElement('div'); m.className = 'modal';
  m.innerHTML = `<div class="box2"><div class="winbar"><span>알림</span><button data-close aria-label="닫기">${pix('close', 2)}</button></div><div class="winbody">${html}</div></div>`;
  m.addEventListener('click', e => { const c = e.target.closest('[data-cv]'); if (c) { c.parentNode.querySelectorAll('[data-cv]').forEach(b => b.classList.toggle('on', b === c)); return; } if (e.target === m || e.target.closest('[data-close]')) { m.remove(); onClose && onClose(); } });
  document.body.appendChild(m); return m;
}
function floatText(text) {
  if (tab !== 'home') return;
  const el = document.createElement('div'); el.className = 'float'; el.textContent = text;
  const a = room.avatar; el.style.left = a.style.left ? `calc(${a.style.left} + 12%)` : '50%';
  el.style.bottom = '55%'; room.el.appendChild(el); setTimeout(() => el.remove(), 1100);
}

// 레벨이 오르면 축하 창
function afterReward(xp) {
  vibrate();
  if (xp) floatText(`+${xp} XP`);
  const lv = St.level();
  if (lv > st().seenLv) {
    const items = [];
    for (let l = st().seenLv + 1; l <= lv; l++) items.push(...St.unlockedAt(l));
    st().seenLv = lv; St.save();
    modal(`<div class="big">${pix('star', 6)}</div><h2>LV.${lv}</h2>
      <p class="muted">${items.length ? '상점에 새 물건이 열렸어요' : '꾸준함이 쌓이고 있어요'}</p>
      ${items.map(i => `<div>${esc(i.name)}</div>`).join('')}
      <p><button class="btn" data-close>좋아요</button></p>`);
  }
  for (const r of D.STAT_ROOMS) {
    const rl = St.roomLevel(r.id);
    if (rl > (st().seenRoomLv[r.id] || 1)) { st().seenRoomLv[r.id] = rl; St.save(); toast(`${r.name} Lv.${rl}로 올랐어요`); }
  }
}

// ---------- 상단 줄 ----------
function topBar() {
  const xp = St.totalXp(), si = St.streakInfo();
  return `<div class="top">
    <span class="lv">LV.${St.level(xp)}</span>
    <div class="xpbar" title="${xp % D.XP_PER_LV} / ${D.XP_PER_LV} XP"><i style="width:${St.lvProgress(xp) * 100}%"></i></div>
    <span class="stat">${pix('fire')}<b>${si.streak}</b></span>
    <span class="stat">${pix('ticket')}<b>${si.tickets}</b></span>
    <span class="stat">${pix('coin')}<b>${won(St.coins())}</b></span>
  </div>`;
}

// ---------- 방 (화면을 다시 그려도 아바타가 이어서 움직이도록 따로 둔다) ----------
const pct = v => `${(v / 228) * 100}%`;
const room = {
  el: null, avatar: null, pet: null, pos: { x: 114, y: 214 }, busy: false, shower: false, wanderT: null,
  build() {
    this.el = document.createElement('div'); this.el.className = 'room';
    this.el.addEventListener('click', e => this.onTap(e));
    this.avatar = document.createElement('div'); this.avatar.className = 'avatar';
    this.avatar.innerHTML = '<div class="body"><img class="px me" alt=""></div>';
    this.avatar.style.width = pct(D.AV.w * D.AV.scale);
    this.avatar.addEventListener('click', e => { e.stopPropagation(); this.cheer(talkLine()); });
    this.pet = document.createElement('div'); this.pet.className = 'pet';
    this.pet.addEventListener('click', e => { e.stopPropagation(); const w = St.wordOfDay(D.WORDS); this.say(); toast(`${w[0]} (${w[1]}) · ${w[2]}`); });
    const [x0, y0] = this.free(114, 214); this.pos = { x: x0, y: y0 };
    this.place(true);
    // 혼자 돌아다니지 않는다 (탭한 곳으로만 이동)
  },
  cheer(text) {
    if (tab !== 'home' || !this.avatar) return;
    const b = this.avatar.querySelector('.body'); b.classList.remove('jump'); void b.offsetWidth; b.classList.add('jump');
    if (this.bubble) { this.say(text || D.CHEER[Math.floor(Math.random() * D.CHEER.length)]); }
  },
  say(text) {
    const b = this.bubble; if (!b) return;
    b.textContent = text || St.wordOfDay(D.WORDS)[0]; b.style.display = '';
    clearTimeout(this.sayT); this.sayT = setTimeout(() => { b.style.display = 'none'; }, 3500);
  },
  outfitImg() {
    if (this.shower && roomId === 'bath') return D.SHOWER_OUTFIT;
    return curOutfit().img;
  },
  draw() {
    const r = place();
    const el = this.el; el.innerHTML = '';
    el.insertAdjacentHTML('beforeend', `<img class="bg" src="${placeImg(r)}" alt="${r.name}">`);
    if (roomId === 'fame') this.drawFame();
    // 가구
    for (const f of D.FURNITURE[roomId] || []) {
      if (D.SHOP_FURN_IDS.has(f.id) && !St.owns(f.id)) continue;
      if (f.hideIf && St.owns(f.hideIf)) continue;
      const up = D.SHOP.find(s => s.replaces === f.id && St.owns(s.id));
      const src = up ? UPGRADE_IMG[up.id] : (f.closed ? f.imgClosed : f.img);
      const o = document.createElement('div'); o.className = 'obj' + (f.act ? ' tap' : '');
      Object.assign(o.style, { left: pct(f.x - f.w / 2), bottom: pct(228 - f.y), width: pct(f.w), zIndex: f.flat ? 1 : f.on ? (D.FURNITURE[roomId].find(p => p.id === f.on)?.y || f.y) + 1 : f.y });
      o.innerHTML = `<img class="px" src="${src}" alt="" onerror="this.parentNode.remove()">`;
      if (f.act) o.addEventListener('click', e => { e.stopPropagation(); this.action(f, o); });
      el.appendChild(o);
    }
    this.extras(el);
    this.mess(el);
    // 크리스마스 트리 (12월 25일까지)
    const xt = D.isXmas() && D.XMAS_TREE.at[roomId];
    if (xt) {
      const o = document.createElement('div'); o.className = 'obj xtree' + (D.isDark(new Date().getHours()) ? ' night' : '');
      Object.assign(o.style, { left: pct(xt.x - xt.w / 2), bottom: pct(228 - xt.y), width: pct(xt.w), zIndex: xt.y });
      o.innerHTML = `<img class="px" src="assets/place/트리_${roomId}.png?v=4" alt="크리스마스 트리">`;
      o.addEventListener('click', e => { e.stopPropagation(); this.cheer(['메리 크리스마스!', '산타 할아버지 저 착했어요', '선물 하나만 몰래 열어 볼까?', '트리 반짝반짝 예쁘다'][Math.floor(Math.random() * 4)]); });
      el.appendChild(o);
    }
    // 아바타와 펫
    const an = this.actNow(), me = this.avatar.querySelector('.me');
    me.src = an ? `assets/act/${an}.png` : this.outfitImg(); me.classList.toggle('act', !!an);
    el.appendChild(this.avatar);
    this.drawAcc();
    if (st().pet) {
      const p = D.PETS.find(x => x.id === st().pet);
      this.pet.innerHTML = `<img class="px" src="${p.img}" alt="${p.name}">`;
      const im = this.pet.firstChild; im.onload = () => { if (!this.pet.dataset.w) this.pet.style.width = pct(im.naturalWidth); };
      el.appendChild(this.pet); this.placePet();
    }
    // 펫이 말하는 오늘의 단어
    if (st().pet) {
      const b = document.createElement('div'); b.className = 'bubble'; b.style.display = 'none';
      el.appendChild(b); this.bubble = b; this.placePet();
      if (this.lastRoom !== roomId) { this.lastRoom = roomId; this.say(); }
    }
  },
  // 못 채운 날이 이어지면 방이 어질러진다. 오늘 3개 채우면 사라짐.
  mess(el) {
    const lv = St.messLevel(); if (!lv || !place().mess) return;
    const spots = [['dust', 40, 200, 28], ['paper', 150, 190, 18], ['dust', 196, 214, 26], ['sock', 92, 216, 15], ['can', 176, 182, 14], ['dust', 120, 186, 22], ['paper', 30, 216, 18]];
    spots.slice(0, [0, 2, 4, 7][lv]).forEach(([n, x, y, w]) => {
      const o = document.createElement('div'); o.className = 'clutter';
      Object.assign(o.style, { left: pct(x - w / 2), bottom: pct(228 - y), width: pct(w), zIndex: y });
      o.innerHTML = pix(n, 1); o.addEventListener('click', e => { e.stopPropagation(); toast('오늘 일일 퀘스트 3개 하면 치워져요'); });
      el.appendChild(o);
    });
    if (lv >= 3) el.insertAdjacentHTML('beforeend', '<div class="gloom"></div>');
    if (this.lastMess !== roomId) { this.lastMess = roomId; setTimeout(() => this.say(lv >= 2 ? `${lv}일째 방치…` : '어제 못 했지?'), 300); }
  },
  // 1년의 증거: 작업 액자, 저축 나무, 업적 소품
  extras(el) {
    if (roomId === 'work') {
      const slots = [[78, 26], [98, 26], [118, 26], [78, 46], [98, 46], [118, 46]];
      st().frames.slice(-6).forEach((src, i) => {
        const [x, y] = slots[i]; const im = document.createElement('img'); im.className = 'frameimg'; im.src = src;
        Object.assign(im.style, { left: pct(x), top: pct(y), width: pct(16), zIndex: 2 }); el.appendChild(im);
      });
    }
    if (roomId === 'living') {
      const stage = St.treeStage();
      const t = document.createElement('div'); t.className = 'trophy';
      Object.assign(t.style, { left: pct(10), bottom: pct(228 - 200), zIndex: 150 });
      t.innerHTML = pix('grow', 2 + stage); t.title = `저축 나무 ${stage}단계`; el.appendChild(t);
    }
    const spots = { badge: ['work', 196, 150], cert: ['work', 178, 150], camera: ['work', 160, 150], key: ['living', 190, 70], shoes: ['bed', 190, 140] };
    for (const tr of St.trophies()) {
      const s = spots[tr]; if (!s || s[0] !== roomId) continue;
      const t = document.createElement('div'); t.className = 'trophy';
      t.textContent = { badge: '🪪', cert: '📜', camera: '📷', key: '🔑', shoes: '👟' }[tr];
      Object.assign(t.style, { left: pct(s[1]), top: pct(s[2]), zIndex: 3 }); el.appendChild(t);
    }
  },
  // 명예의 전당: 선반 12칸에 업적, 코르크보드에 최근 작업 3장, 화분에 저축 나무
  drawFame() {
    const items = fameItems(), el = this.el;
    items.forEach((it, i) => {
      const o = document.createElement('div'); o.className = 'fi' + (it.on ? '' : ' lock');
      Object.assign(o.style, { left: D.FAME_COLS[i % 4] + '%', top: D.FAME_ROWS[Math.floor(i / 4)] + '%' });
      o.innerHTML = `<img src="assets/fame/${it.img}.png" alt="">${it.on && it.n > 1 ? `<b>×${it.n}</b>` : ''}`;
      o.addEventListener('click', e => { e.stopPropagation(); toast(it.on ? it.name : `${it.name} · ${it.how}`); });
      el.appendChild(o);
    });
    [[4.4, 21.4, 10, 7.6], [3.4, 32.4, 5.6, 6.8], [10.3, 32.4, 5.6, 6.8]].forEach(([l, t, w, h], i) => {
      const f = st().frames[st().frames.length - 1 - i]; if (!f) return;
      el.insertAdjacentHTML('beforeend', `<img class="ff" src="${f}" alt="" style="left:${l}%;top:${t}%;width:${w}%;height:${h}%">`);
    });
    const saved = St.savedTotal();
    if (saved > 0) {
      const o = document.createElement('div'); o.className = 'fplant';
      o.innerHTML = `<img src="assets/fame/${St.treeStage() >= 1 ? 'tree' : 'sprout'}.png" alt="">`;
      o.addEventListener('click', e => { e.stopPropagation(); toast(`저축 나무 · 누적 ${won(saved)}원`); });
      el.appendChild(o);
    }
  },
  // 행동 장면: 버튼을 누르면 잠깐 그 행동을 한다 (집중 타이머 중엔 계속 노트북)
  actNow() {
    if (st().timer && tab === 'home') return '노트북';
    return this.actUntil > Date.now() ? this.actName : null;
  },
  act(name, ms = 6000) {
    this.actName = name; this.actUntil = Date.now() + ms;
    clearTimeout(this.actT); this.actT = setTimeout(() => { if (tab === 'home' && !document.querySelector('.modal')) render(); }, ms + 50);
  },
  drawAcc() {
    this.avatar.querySelectorAll('.acc').forEach(a => a.remove());
    if (this.actNow()) return;
    if (this.shower && roomId === 'bath') return;
    for (const id of Object.values(st().equip)) {
      const it = D.SHOP.find(s => s.id === id); if (!it || !it.img) continue;
      const a = document.createElement('img'); a.className = 'acc px'; a.src = it.img; a.alt = '';
      const o = curOutfit().off;
      a.style.left = `${(it.at[0] + o[0]) * D.AV.k / D.AV.w * 100}%`; a.style.top = `${(it.at[1] + o[1]) * D.AV.k / D.AV.h * 100}%`;
      a.onload = () => { a.style.width = `${a.naturalWidth * D.AV.k / D.AV.w * 100}%`; };
      this.avatar.querySelector('.body').appendChild(a);
    }
  },
  place(instant) {
    const a = this.avatar;
    if (instant) a.style.transition = 'none';
    a.style.left = pct(this.pos.x - D.AV.w * D.AV.scale / 2); a.style.bottom = pct(228 - this.pos.y - 2 * D.AV.k * D.AV.scale); a.style.zIndex = Math.round(this.pos.y) + 1;
    if (instant) requestAnimationFrame(() => { a.style.transition = ''; });
    this.placePet();
  },
  placePet() {
    if (!st().pet) return;
    const right = this.pos.x < 160; this.pet.classList.toggle('flip', !right); const [px, py] = this.free(right ? this.pos.x + 38 : this.pos.x - 38, Math.min(222, this.pos.y + 4));
    Object.assign(this.pet.style, { left: pct(px - 13), bottom: pct(228 - py), zIndex: Math.round(py) + 1 });
    // 말풍선은 캐릭터 머리 위 (화면 밖으로 안 나가게 가운데 쪽으로)
    if (this.bubble) Object.assign(this.bubble.style, { left: pct(Math.min(228 * .69, Math.max(228 * .31, this.pos.x))), bottom: pct(228 - this.pos.y + D.AV.h * D.AV.scale - 16), zIndex: 400 });
  },
  // 지금 방에 보이는 가구의 바닥 자리
  blocks() {
    return (D.FURNITURE[roomId] || []).filter(f => f.foot && !(D.SHOP_FURN_IDS.has(f.id) && !St.owns(f.id)) && !(f.hideIf && St.owns(f.hideIf)))
      .map(f => ({ l: f.x - f.w / 2 - 6, r: f.x + f.w / 2 + 6, t: 0, b: f.y + 4 })); // 가구 뒤로는 못 감
  },
  free(x, y) {
    const f = floor();
    for (let i = 0; i < 4; i++) {
      const hit = this.blocks().find(k => x > k.l && x < k.r && y > k.t && y < k.b);
      if (!hit) break;
      if (hit.b + 2 <= f.bottom) y = hit.b + 2; // 가구 앞으로
      else x = x < (hit.l + hit.r) / 2 ? hit.l - 2 : hit.r + 2; // 옆으로
    }
    return [Math.max(f.left + 20, Math.min(f.right - 20, x)), Math.max(f.top, Math.min(f.bottom, y))];
  },
  moveTo(x, y, done) {
    const f = floor();
    x = Math.max(f.left + 20, Math.min(f.right - 20, x)); y = Math.max(f.top, Math.min(f.bottom, y));
    [x, y] = this.free(x, y);
    const a = this.avatar; a.classList.toggle('flip', x < this.pos.x);
    a.classList.add('walk'); this.pos = { x, y }; this.place();
    const p = D.PETS.find(v => v.id === st().pet), pim = this.pet.querySelector('img');
    if (p && pim) { pim.src = p.walk; this.pet.classList.add('walk'); }
    clearTimeout(this.walkT); this.walkT = setTimeout(() => { a.classList.remove('walk'); done && done(); }, 900);
    clearTimeout(this.petT); this.petT = setTimeout(() => { if (p && pim) { pim.src = p.img; this.pet.classList.remove('walk'); } }, 1100);
  },
  onTap(e) {
    if (this.busy) return;
    const r = this.el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width * 228, y = (e.clientY - r.top) / r.height * 228;
    if (y < floor().top - 10) return;
    this.moveTo(x, y);
  },
  wander() {
    clearTimeout(this.wanderT);
    this.wanderT = setTimeout(() => {
      if (tab === 'home' && !this.busy && document.visibilityState === 'visible') {
        const f = floor(); this.moveTo(f.left + 20 + Math.random() * (f.right - f.left - 40), f.top + Math.random() * (f.bottom - f.top));
      }
      this.wander();
    }, 5000 + Math.random() * 6000);
  },
  // 화장실: 씻기, 볼일
  action(f, o) {
    if (this.busy) return; this.busy = true;
    this.moveTo(f.x, f.y + 4, () => {
      this.avatar.style.visibility = 'hidden';
      o.querySelector('img').src = f.imgClosed;
      const fx = document.createElement('div'); fx.className = 'steam';
      fx.textContent = f.act === 'shower' ? '🫧' : '💧';
      Object.assign(fx.style, { left: pct(f.x - 8), bottom: pct(228 - f.y + 70), zIndex: 500 }); this.el.appendChild(fx);
      if (f.act === 'toilet') toast('쏴아~');
      setTimeout(() => {
        fx.remove(); o.querySelector('img').src = f.img;
        if (f.act === 'shower') { this.shower = true; this.avatar.querySelector('.me').src = this.outfitImg(); this.drawAcc(); toast('개운해요'); }
        this.avatar.style.visibility = ''; this.busy = false;
        this.moveTo(f.x + (f.act === 'shower' ? 50 : -60), f.y + 4);
      }, f.act === 'shower' ? 2600 : 1800);
    });
  },
};
const UPGRADE_IMG = {
  fsofa: 'assets/furniture/상점_패브릭소파.png', hotelbed: 'assets/furniture/상점_호텔침구.png',
  dchair: 'assets/furniture/상점_디자이너의자.png', pvanity: 'assets/furniture/상점_화장대세트.png',
};

// ---------- 홈 ----------
function renderHome() {
  const si = St.streakInfo();
  // 방은 시간대·방금 한 행동에 맞춰 자동으로
  const want = room.force && Date.now() < room.force.until ? room.force.id : D.ROOM_BY_HOUR(new Date().getHours());
  if (want !== roomId) { roomId = want; room.shower = false; const [x, y] = room.free(114, 210); room.pos = { x, y }; room.place(true); }
  let h = '';
  if (si.canRestYesterday) h += `<div class="sec"><div class="banner warn"><span class="grow">어제 3개를 못 채웠어요. 휴식권으로 메울까요?</span><button class="btn soft" data-act="rest">휴식권 쓰기</button></div></div>`;
  h += statusScreen(si);
  h += isNight() ? nightCard() : focusCard();
  h += upcomingCard();
  app.innerHTML = h;
  $('#roomSlot').appendChild(room.el);
  room.draw();
  tickClock();
  if (!st().pet) choosePet(true);
}

// ---------- 상태 화면: 날짜·시간, 오늘 하트, 방, 기분, 일일 퀘스트 버튼 ----------
const questDay = q => dayView === 'yesterday' ? St.yesterday() : St.today(); // 어제 건 '어제' 버튼으로 따로 체크
// FEELING: 상태마다 멘트 여러 개, 한 시간마다 바뀐다 (화면이 다시 그려질 때마다 바뀌면 정신없으니까)
const MOODS = {
  focus: ['집중 모드 ON', '방해 금지 중', '지금 몰입 중이야', '말 걸지 마… 아니 걸어도 돼'],
  mess: ['N일째 방치 중…', 'N일째 먼지 쌓이는 중', '나 여기 있어… N일째…', '방이 날 부른다 (N일째)'],
  back: ['어제는 쉬었으니 오늘은!', '다시 시작하면 되지 뭐', '어제는 어제, 오늘은 오늘', '리셋 완료, 출발!'],
  top: ['오늘 완전 갓생', '오늘 나 좀 멋있다', '갓생 그 자체', '이 기세 그대로!', '오늘의 MVP는 나'],
  good: ['갓생 모드 ON', '슬슬 시동 걸렸다', '오늘 좀 되는 날', '리듬 탔어!', '이대로만 가자'],
  warm: ['시동 거는 중', '천천히 예열 중', '한 칸씩 가는 중', '나쁘지 않은 출발', '조금씩 굴러가는 중'],
  night: ['하루 끝, 정리할 시간', '오늘도 수고했어', '폰 내려놓을 시간', '이불이 부른다', '내일의 나에게 토스'],
  sleepy: ['아직 잠이 덜 깸', '눈 반쯤 뜬 상태', '로딩 중… 잠시만', '커피가 필요해', '일단 물부터 마시자'],
};
function mood(hearts, si) {
  const sum = Object.values(hearts).reduce((a, b) => a + b, 0), mess = St.messLevel(), hr = new Date().getHours();
  const key = st().timer ? 'focus' : mess >= 2 ? 'mess' : (mess === 1 && sum < 5) ? 'back' : sum >= 16 ? 'top' : sum >= 10 ? 'good' : sum >= 4 ? 'warm' : (hr >= 20 || hr < 4) ? 'night' : 'sleepy';
  const list = MOODS[key], seed = [...St.today()].reduce((a, c) => a + c.charCodeAt(0), 0) + hr;
  return list[seed % list.length].replace('N', mess);
}
function todayPlansLine() {
  const night = isNight(), ds = night ? St.addDays(St.today(), 1) : St.today();
  const ps = St.plansOn(ds), gs = St.goalsOn(ds);
  if (!ps.length && !gs.length) return '';
  return `<button class="plansline" data-tab="plan">${pix('pin')} <b>${night ? '내일' : '오늘'}</b> ${[...ps.map(planText), ...gs.map(g => `${esc(g)} 마감`)].join(' / ')}</button>`;
}
function statusScreen(si) {
  const hearts = St.todayHearts(), xp = St.totalXp(), t = St.today(), rr = place();
  const row = (id) => { const r = D.ROOMS.find(x => x.id === id); return `<div class="hrow"><span class="hl">${r.stat}</span>${[0, 1, 2, 3, 4].map(i => pix(i < hearts[id] ? 'heart' : 'heart0', 2)).join('')}</div>`; };
  const cnt = D.DAILY.filter(q => St.isDailyDone(questDay(q), q.id)).length;
  return `<div class="sec"><div class="dev">
    <div class="dhead">
      <div><small>DATE</small><b>${t.slice(5).replace('-', '/')}</b></div>
      <div class="dname">${pix('heart', 2)} 갓생 하우스 ${pix('heart', 2)}</div>
      <div class="r"><small>TIME</small><b id="clock"></b></div>
    </div>
    <div class="dstats">
      <div class="hearts">${['bed', 'work', 'powder', 'living'].map(row).join('')}</div>
      <div class="dlv">
        <div class="lvline">LV. ${String(St.level(xp)).padStart(2, '0')}</div>
        <div class="xpline">XP ${xp % D.XP_PER_LV}/${D.XP_PER_LV}</div>
        <div class="xpbar"><i style="width:${St.lvProgress(xp) * 100}%"></i></div>
        <div class="mini3">${pix('fire')}${si.streak} ${pix('ticket')}${si.tickets} ${pix('coin')}${won(St.coins())}</div>
      </div>
    </div>
    <div class="droom"><div id="roomSlot"></div><button class="rname" data-placemenu="1">${rr.name} ▾</button><button class="rname rcloset" data-qcloset="1">옷장</button>${placeMenu ? `<div class="placemenu">${D.PLACES.map(p => `<button class="${p.id === roomId ? 'on' : ''}" data-goplace="${p.id}">${p.name}</button>`).join('')}</div>` : ''}</div>
    ${todayPlansLine()}
    <div class="feel">FEELING : ${esc(mood(hearts, si))} ${pix('heart', 2)}</div>
    <div class="dbtns ${dayView === 'yesterday' ? 'yday' : ''}">${D.DAILY.map(q => {
      const done = St.isDailyDone(questDay(q), q.id);
      return `<button class="qa ${done ? 'done' : ''}" data-qa="${q.id}">${pix(q.icon, 3)}<span>${q.short}</span></button>`;
    }).join('')}</div>
    <div class="dfoot">${dayView === 'yesterday' ? `<b>어제(${dlabel(St.yesterday())}) 체크 중</b> ${cnt}/${D.DAILY.length} · <button class="link" data-day="today">오늘로 ›</button>` : `일일 퀘스트 ${cnt}/${D.DAILY.length} · ${cnt >= D.DAILY_GOAL ? '오늘 달성 ✓' : `${D.DAILY_GOAL - cnt}개 더 하면 달성`} · <button class="link" data-day="yesterday">어제 ›</button>`}</div>
  </div></div>`;
}
let clockT = null;
function tickClock() {
  const c = $('#clock'); if (!c) return;
  const d = new Date(), h = d.getHours();
  c.textContent = `${(h % 12) || 12}:${String(d.getMinutes()).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
  clearTimeout(clockT); clockT = setTimeout(() => { if (tab === 'home') { if (D.ROOM_BY_HOUR(new Date().getHours()) !== roomId && !(room.force && Date.now() < room.force.until)) render(); else tickClock(); } }, 30000);
}

// ---------- 일정: 약속 달력, 빈 날, 목표 마감과 겹침 ----------
let planMonth = St.today().slice(0, 7);
const WD = ['일', '월', '화', '수', '목', '금', '토'];
const dlabel = ds => { const d = St.parse(ds); return `${d.getMonth() + 1}/${d.getDate()}(${D.HOLIDAYS[ds] ? '휴' : WD[d.getDay()]})`; };
const tlabel = t => { if (!t) return ''; const [h, m] = t.split(':').map(Number); return `${h < 12 ? '오전' : '오후'} ${(h % 12) || 12}${m ? `:${String(m).padStart(2, '0')}` : '시'}`; };
const nights = p => p.end && p.end > p.day ? St.dayDiff(p.day, p.end) : 0;
const planText = p => `${nights(p) ? `[${nights(p)}박${nights(p) + 1}일] ` : ''}${p.time ? tlabel(p.time) + ' ' : ''}${esc(p.title)}${p.place ? ` · ${esc(p.place)}` : ''}`;
function freeDays(month, weekendOnly) {
  const [y, m] = month.split('-').map(Number), n = new Date(y, m, 0).getDate(), t = St.today(), out = [];
  for (let d = 1; d <= n; d++) {
    const ds = `${month}-${String(d).padStart(2, '0')}`, wd = St.parse(ds).getDay();
    if (ds < t || (weekendOnly && wd !== 0 && wd !== 6 && !D.HOLIDAYS[ds])) continue;
    if (!St.plansOn(ds).length && !St.goalsOn(ds).length) out.push(ds);
  }
  return out;
}
function renderPlan() {
  const [y, m] = planMonth.split('-').map(Number);
  const first = new Date(y, m - 1, 1), days = new Date(y, m, 0).getDate(), lead = first.getDay(), t = St.today();
  let cells = Array(lead).fill('<div></div>');
  for (let d = 1; d <= days; d++) {
    const ds = `${planMonth}-${String(d).padStart(2, '0')}`, ps = St.plansOn(ds), gs = St.goalsOn(ds), wd = St.parse(ds).getDay();
    cells.push(`<button class="pd ${ds === t ? 'today' : ''} ${ds < t ? 'past' : ''} ${ps.length ? 'has' : ''} ${gs.length ? 'goal' : ''} ${wd === 0 || wd === 6 ? 'we' : ''} ${D.HOLIDAYS[ds] ? 'hol' : ''}" data-pday="${ds}">
      <span class="n">${d}</span>${D.HOLIDAYS[ds] ? `<span class="hn">${D.HOLIDAYS[ds]}</span>` : ''}${ps.slice(0, 3).map(p => `<span class="t ${nights(p) ? 'trip' : ''} ${p.day < ds ? 'cont' : ''}">${p.day < ds ? '' : esc(p.title)}</span>`).join('')}${ps.length > 3 ? `<span class="more">+${ps.length - 3}</span>` : ''}${gs.length ? '<i class="gbar"></i>' : ''}</button>`);
  }
  const prev = St.fmt(new Date(y, m - 2, 1)).slice(0, 7), next = St.fmt(new Date(y, m, 1)).slice(0, 7);
  // 다가오는 약속 2주
  const up = []; for (let i = 0; i < 14; i++) { const ds = St.addDays(t, i); St.plansOn(ds).forEach(p => { if (p.day === ds || (i === 0 && p.day < ds)) up.push([ds, p]); }); St.goalsOn(ds).forEach(g => up.push([ds, { goal: g }])); if (D.HOLIDAYS[ds]) up.push([ds, { hol: D.HOLIDAYS[ds] }]); }
  const fAll = freeDays(planMonth), fWe = freeDays(planMonth, true);
  let h = topBar();
  h += `<div class="sec"><div class="card">
    <div class="row"><button class="btn line" data-pmon="${prev}">‹</button><b class="grow" style="text-align:center">${y}년 ${m}월</b><button class="btn line" data-pmon="${next}">›</button></div>
    <div class="pcal">${['일', '월', '화', '수', '목', '금', '토'].map(x => `<div class="muted">${x}</div>`).join('')}${cells.join('')}</div>
    <div class="row muted" style="margin-top:8px;gap:12px;font-size:11px"><span><i class="key has"></i>약속</span><span><i class="key goal"></i>목표 마감</span><span>날짜를 눌러 약속 추가</span></div>
  </div></div>`;
  h += `<div class="h">다가오는 2주</div><div class="sec"><div class="card">${up.length ? up.sort((a, b) => a[0].localeCompare(b[0])).map(([ds, p]) => `<div class="mini"><b style="width:74px">${dlabel(ds)}</b><span class="grow">${p.goal ? `${pix('trophy')} ${esc(p.goal)} 마감` : p.hol ? `<span style="color:var(--pink-ink)">${p.hol}</span>` : planText(p)}</span></div>`).join('') : '<div class="muted">2주 안에 잡힌 약속이 없어요</div>'}</div></div>`;
  h += `<div class="h">${m}월 빈 날</div><div class="sec"><div class="card">
    <div class="muted" style="font-size:11px">약속도 목표 마감도 없는 날이에요. 눌러서 복사해 카톡에 붙이세요.</div>
    <div class="free"><b>주말·휴일</b> ${fWe.length ? fWe.map(dlabel).join(', ') : '없음'}</div>
    <div class="free"><b>전체</b> ${fAll.length ? fAll.map(dlabel).join(', ') : '없음'}</div>
    <div class="row" style="margin-top:8px"><button class="btn line grow" data-act="copyFreeWe">주말·휴일 복사</button><button class="btn grow" data-act="copyFree">전체 복사</button></div>
  </div></div>`;
  app.innerHTML = h;
}
function openDay(ds) {
  const draw = () => {
    const ps = St.plansOn(ds), gs = St.goalsOn(ds);
    return `<h2>${dlabel(ds)}</h2>${D.HOLIDAYS[ds] ? `<div class="muted" style="color:var(--pink-ink)">${D.HOLIDAYS[ds]}</div>` : ''}
      ${gs.map(g => `<div class="warnline">${pix('trophy')} ${esc(g)} 마감일이에요</div>`).join('')}
      ${ps.map(p => `<div class="mini"><span class="grow">${planText(p)}${p.day !== ds ? ` <small class="muted">(${dlabel(p.day)} 시작)</small>` : ''}</span>
        <label class="btn line movebtn">옮기기<input type="date" data-moveplan="${p.id}" value="${p.day}"></label><button class="muted" data-delplan="${p.id}">✕</button></div>`).join('') || '<p class="muted">아직 약속이 없어요</p>'}
      <div class="pform">
        <input class="txt" id="pTitle" placeholder="약속 (예: 지수 저녁)">
        <div class="row"><input class="txt" id="pTime" type="time" style="width:45%"><input class="txt" id="pPlace" placeholder="장소"></div>
        <div class="row"><select class="txt" id="pLen" style="width:45%"><option value="0">당일</option><option value="1">1박 2일</option><option value="2">2박 3일</option><option value="3">3박 4일</option><option value="4">4박 5일</option><option value="x">직접 고르기</option></select>
          <input class="txt" id="pEnd" type="date" min="${ds}" style="display:none" aria-label="끝나는 날"></div>
        ${gs.length || ps.length ? `<div class="muted" style="font-size:11px">${gs.length ? '목표 마감과 겹쳐요. ' : ''}${ps.length ? `이날 약속 ${ps.length}개 · 더 넣을 수 있어요` : ''}</div>` : ''}
        <button class="btn" id="pAdd">추가</button>
      </div>`;
  };
  const m = modal(`<div id="pBody">${draw()}</div>`, () => render());
  const bind = () => {
    $('#pAdd', m).onclick = () => {
      const title = $('#pTitle', m).value.trim(); if (!title) return toast('약속 이름을 적어 주세요');
      const len = $('#pLen', m).value, end = len === 'x' ? $('#pEnd', m).value : len !== '0' ? St.addDays(ds, Number(len)) : '';
      if (end && end < ds) return toast('끝나는 날이 시작일보다 빨라요');
      const clash = []; for (let d2 = St.addDays(ds, 1); end && d2 <= end; d2 = St.addDays(d2, 1)) if (St.plansOn(d2).length || St.goalsOn(d2).length) clash.push(dlabel(d2));
      St.addPlan({ day: ds, end: end && end > ds ? end : '', title, time: $('#pTime', m).value, place: $('#pPlace', m).value.trim() });
      toast(clash.length ? `${clash.join(', ')}에 겹치는 일정이 있어요` : '약속을 넣었어요');
      m.remove(); render();
    };
    $('#pLen', m).onchange = e => { $('#pEnd', m).style.display = e.target.value === 'x' ? '' : 'none'; };
    m.querySelectorAll('[data-moveplan]').forEach(inp => { inp.onclick = () => { try { inp.showPicker(); } catch (e) { /* 지원 안 하면 기본 동작 */ } }; });
    m.querySelectorAll('[data-moveplan]').forEach(inp => inp.onchange = () => {
      if (!inp.value) return;
      St.movePlan(Number(inp.dataset.moveplan), inp.value);
      const clash = St.plansOn(inp.value).length > 1 || St.goalsOn(inp.value).length;
      toast(`${dlabel(inp.value)}로 옮겼어요${clash ? ' · 그날 다른 일정이 있어요' : ''}`);
      planMonth = inp.value.slice(0, 7); m.remove(); render();
    });
    m.querySelectorAll('[data-delplan]').forEach(b => b.onclick = () => { St.removePlan(Number(b.dataset.delplan)); $('#pBody', m).innerHTML = draw(); bind(); });
  };
  bind();
}

// ---------- 오늘의 핵심 (아침·낮) / 오늘 정리 (밤) ----------
const isNight = () => { const hr = new Date().getHours(); return hr >= 20 || hr < 4; };
const dday = n => n > 0 ? `D-${n}` : n === 0 ? 'D-DAY' : `D+${-n}`;
function paceLine() {
  const p = St.paceOf('job');
  if (!p) return '';
  return p.late
    ? `<div class="pace late">${pix('fire')} 이 속도면 늦어요 · ${esc(p.step.name)} ${Math.round(p.have * 100)}% (지금쯤 ${Math.round(p.need * 100)}%)</div>`
    : `<div class="pace">${esc(p.step.name)} ${Math.round(p.have * 100)}% · ${dday(p.left)}</div>`;
}
function focusCard() {
  const f = St.focusToday(), done = St.focusDoneToday(f), gap = St.focusGap(f);
  const n = St.dayDiff(St.today(), St.focusDue(f)), cnt = St.focusCount(f);
  const t = st().timer;
  const sub = done ? (f.kind === 'ex' ? '오늘 운동 완료' : `오늘 ${cnt}번 집중했어요`)
    : gap === null ? '아직 한 번도 안 했어요' : gap >= 2 ? `${gap}일째 손 놓았어요` : '어제에 이어서';
  const btn = f.kind === 'ex'
    ? `<button class="btn big" data-act="focusEx">운동했어요</button>`
    : t ? `<button class="btn big" data-act="timerOpen">${pix('clock')} 집중 중 · 이어 보기</button>`
      : `<button class="btn big" data-act="timerStart">${pix('clock')} ${done ? '한 번 더 ' : ''}${D.FOCUS_MIN}분 시작</button>`;
  return `<div class="sec"><div class="focus ${done ? 'done' : ''}">
    <div class="row"><span class="kicker">오늘의 핵심</span><span class="grow"></span><b class="dd">${dday(n)}</b></div>
    <div class="ftitle">${pix(f.icon, 3)} ${esc(f.name)}</div>
    <div class="fsub">${sub}</div>
    ${f.id === 'pf' ? paceLine() : ''}
    <div class="row" style="margin-top:8px">${btn}<button class="btn line" data-act="focusNext">다른 거</button></div>
  </div></div>`;
}
// ---------- 다가오는 일: 내가 할 일(단발 퀘스트·목표 단계)의 마감, 날짜 가까운 순 ----------
function upcomingCard() {
  const t = St.today(), list = [];
  for (const q of D.MAIN) {
    if (St.mainState(q.id).done) continue;
    for (const s of q.steps) {
      const ss = St.stepState(q.id, s.id); if (ss.done) continue;
      if (ss.due) list.push({ day: ss.due, name: s.name, sub: q.name, go: 'quests' });
      for (const [i, c] of (s.checks || []).entries()) { const cd = (ss.cdue || {})[i]; if (cd && !ss.checks[i]) list.push({ day: cd, name: c, sub: `${q.name} · ${s.name}`, go: 'quests', near: true }); }
    }
  }
  for (const o of st().oneoffs || []) if (!o.done && o.due) list.push({ day: o.due, name: o.name, sub: '단발 퀘스트', go: 'quests', near: true });
  const by = (a, b) => a.day.localeCompare(b.day); list.sort(by);
  // 단발 퀘스트 마감은 4개까지, 목표 단계 마감은 남은 자리(최소 2개)
  const ones = list.filter(x => x.near).slice(0, 4);
  const top = [...ones, ...list.filter(x => !x.near).slice(0, Math.max(2, 5 - ones.length))].sort(by);
  if (!top.length) return '';
  const row = it => { const n = St.dayDiff(t, it.day); const cls = n < 0 ? 'over' : n <= 7 ? 'soon' : n <= 30 ? 'mid' : '';
    return `<button class="uprow" data-go="${it.go}"><b class="dd ${cls}">${dday(n)}</b><span class="grow"><span class="upname">${esc(it.name)}</span><small>${esc(it.sub)} · ${it.day.slice(5).replace('-', '/')}</small></span></button>`; };
  return `<div class="sec"><div class="card upcoming"><div class="row"><span class="kicker">다가오는 일</span></div>${top.map(row).join('')}</div></div>`;
}
function nightCard() {
  const t = St.today(), cnt = St.dailyCount(t), f = St.focusToday(), fd = St.focusDoneToday(f);
  const missed = D.DAILY.filter(q => !q.night && !St.isDailyDone(t, q.id));
  const nx = St.focusTomorrow();
  return `<div class="sec"><div class="focus night">
    <div class="row"><span class="kicker">${pix('moon')} 오늘 정리</span></div>
    <div class="ftitle">${cnt >= D.DAILY_GOAL ? '오늘도 달성!' : `${D.DAILY_GOAL - cnt}개 더 하면 달성`}</div>
    <div class="fsub">핵심 ${esc(f.name)} ${fd ? '완료 ✓' : '못 했어요'}${missed.length ? ` · 남은 것: ${missed.map(q => esc(q.name)).join(', ')}` : ''}</div>
    ${!fd && f.kind === 'timer' ? `<div class="row" style="margin-top:8px"><button class="btn big" data-act="timerStart">${pix('clock')} 자기 전 ${D.FOCUS_MIN}분</button></div>` : ''}
    <div class="pace">내일의 핵심 · ${esc(nx.name)} · 밤 퀘스트는 내일 아침 '어제' 칸에 체크</div>
  </div></div>`;
}

// ---------- 25분 타이머 ----------
let timerTick = null;
function openTimer() {
  const t = st().timer; if (!t) return;
  const f = D.FOCUS.find(x => x.id === t.id);
  document.querySelectorAll('.modal.timer').forEach(m => m.remove());
  const m = modal(`<div class="tclock" id="tClock">25:00</div>
    <div class="muted">${esc(f.verb)} 중 · 다른 앱 가도 시간은 계속 가요</div>
    <div class="progress" style="margin:10px 0"><i id="tBar" style="width:0%"></i></div>
    <div class="row"><button class="btn line grow" data-close data-act="timerQuit">그만두기</button><button class="btn grow" data-close>숨기기</button></div>`);
  m.classList.add('timer');
  const tick = () => {
    const cur = st().timer; if (!cur) { clearInterval(timerTick); m.remove(); return; }
    const left = Math.max(0, cur.end - Date.now()), all = D.FOCUS_MIN * 60000;
    const c = $('#tClock', m), b = $('#tBar', m);
    if (c) c.textContent = `${String(Math.floor(left / 60000)).padStart(2, '0')}:${String(Math.floor(left / 1000) % 60).padStart(2, '0')}`;
    if (b) b.style.width = `${(1 - left / all) * 100}%`;
    if (left <= 0) { clearInterval(timerTick); m.remove(); finishTimer(); }
  };
  clearInterval(timerTick); tick(); timerTick = setInterval(tick, 1000);
}
function finishTimer() {
  const f = St.timerFinish(); if (!f) return;
  if (st().settings.vibe && navigator.vibrate) navigator.vibrate([200, 100, 200]);
  render(); afterReward(D.FOCUS_XP); room.cheer(`${D.FOCUS_MIN}분 끝!`);
  toast(`${f.name} ${D.FOCUS_MIN}분 완료 +${D.FOCUS_XP}XP`);
}
function checkTimer() { const t = st().timer; if (t && t.end <= Date.now()) finishTimer(); }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { checkTimer(); if (tab === 'home') render(); } });

function roomCaption() {
  const r = D.ROOMS.find(x => x.id === roomId);
  if (!r.stat) return `<div class="roomcap"><span>욕조나 변기 칸을 눌러 보세요</span></div>`;
  return `<div class="roomcap"><span>다음 ${r.stat} 레벨까지</span><span class="rbar"><i style="width:${St.roomProgress(r.id) * 100}%"></i></span></div>`;
}
function exToday(day) {
  const ex = St.findEvents(e => e.k === 'ex' && e.day === day);
  return ex.length ? `${dayView === 'today' ? '오늘' : '어제'} ${ex.length}번` : '';
}
function choosePet(first) {
  const have = new Set(st().pets);
  const list = D.PETS.filter(p => first || !have.has(p.id));
  const m = modal(`<h2>${first ? '함께 살 첫 펫을 골라요' : '새 펫을 골라요'}</h2>
    <p class="muted">매일 일본어 단어를 하나씩 알려 줘요</p>
    <div class="grid3">${list.map(p => `<button class="tile" data-pet="${p.id}"><img class="px" src="${p.img}" alt="" style="width:50%;margin:6px 0">${p.name}</button>`).join('')}</div>`);
  m.querySelectorAll('[data-pet]').forEach(b => b.addEventListener('click', () => {
    st().pets.push(b.dataset.pet); st().pet = b.dataset.pet; St.save(); m.remove(); render();
  }));
}

// ---------- 퀘스트 ----------
function renderQuests() {
  const t = St.today(), w = St.weekId(t), mo = St.monthId(t);
  const cleanDone = St.findEvents(e => e.k === 'weekly' && e.ref === w).length;
  const yt = St.findEvents(e => e.k === 'yt' && St.monthId(e.day) === mo).length;
  const sv = St.savedInMonth(mo);
  let h = topBar();
  h += `<div class="h">일일 퀘스트</div><div class="sec"><div class="card">${D.DAILY.map(q => `<div class="mini dq" data-editdaily="${q.id}"><span class="dqi">${pix(q.icon || 'star', 3)}</span><span class="grow">${esc(q.name)}<div class="muted" style="font-size:11px">${(D.STAT_ROOMS.find(r => r.id === q.room) || {}).stat || ''} · ${D.DIFF[q.diff].label} ${D.DIFF[q.diff].xp}XP</div></span><span class="muted">수정 ›</span></div>`).join('')}
    <button class="btn line" data-editdaily="" style="margin-top:8px;width:100%">+ 일일 퀘스트 추가</button></div></div>`;
  // 운동 기록 (가끔 하니까 홈 대신 여기)
  h += `<div class="h">운동 기록</div><div class="sec"><div class="card excard"><div class="row"><span class="grow"></span><span class="muted">${exToday(St.today())}</span></div>
    <div class="row" style="margin-top:8px">${D.EXERCISE.map(x => `<button class="btn line grow" data-ex="${x.id}">${x.label}<br><small class="muted">${D.DIFF[x.diff].xp}XP</small></button>`).join('')}</div>
  </div></div>`;
  h += `<div class="h">주간·월간</div><div class="sec">
    <div class="card row"><div class="grow"><b>${pix('broom')} 대청소</b><div class="muted">이번 주 ${cleanDone}/1 · 50XP</div></div>
      <button class="btn ${cleanDone ? 'line' : ''}" data-act="clean">${cleanDone ? '취소' : '했어요'}</button></div>
    <div class="card"><div class="row"><div class="grow"><b>${pix('video')} 유튜브 업로드</b><div class="muted">이번 달 ${yt}/2 · 영상당 60XP</div></div>
      <button class="btn line" data-act="yt-" ${yt ? '' : 'disabled'}>−</button><button class="btn" data-act="yt+">+1</button></div>
      <div class="progress"><i style="width:${Math.min(100, yt / 2 * 100)}%"></i></div></div>
    <div class="card"><b>${pix('coin')} 저축 100만 원</b><div class="muted">이번 달 ${won(sv)}원 / 1,000,000원 · 누적 ${won(St.savedTotal())}원</div>
      <div class="progress"><i style="width:${Math.min(100, sv / 10000)}%"></i></div>
      <div class="row" style="margin-top:8px"><input class="txt" id="svAmt" inputmode="numeric" placeholder="금액(만 원)" style="width:40%"><input class="txt" id="svMemo" placeholder="메모 (예: 저축, 주식)"><button class="btn" data-act="save">추가</button></div>
      ${st().savings.filter(s => St.monthId(s.day) === mo).map((s, i) => `<div class="mini"><span class="grow">${s.day.slice(5)} · ${esc(s.memo || '')}</span><b>${won(s.amt)}원</b><button class="muted" data-delsave="${st().savings.indexOf(s)}">✕</button></div>`).join('')}
    </div>
    ${(st().reps || []).map(r => { const n = St.findEvents(e => e.k === 'rep' && e.ref === r.id && repIn(r, e.day)).length; return `<div class="card"><div class="row"><div class="grow" data-editrep="${r.id}" style="cursor:pointer"><b>${pix(r.icon || 'star')} ${esc(r.name)}</b><div class="muted">${r.per === 'week' ? '이번 주' : '이번 달'} ${n}/${r.target} · 한 번에 ${r.xp}XP · 수정 ›</div></div>
      <button class="btn line" data-rep="${r.id}|-1" ${n ? '' : 'disabled'}>−</button><button class="btn" data-rep="${r.id}|1">+1</button></div>
      <div class="progress"><i style="width:${Math.min(100, n / r.target * 100)}%"></i></div></div>`; }).join('')}
    <button class="btn line" data-editrep="" style="width:100%">+ 주간·월간 퀘스트 추가</button></div>`;

  h += `<div class="h">메인 퀘스트</div><div class="sec">`;
  for (const q of D.MAIN) {
    const ms = St.mainState(q.id);
    const doneSteps = q.steps.filter(s => St.stepState(q.id, s.id).done).length;
    h += `<details class="q" ${ms.open ? 'open' : ''} data-q="${q.id}"><summary><span class="grow">${ms.done ? pix('trophy') + ' ' : ''}${esc(q.name)} <span class="muted">· ${roomName(q.room)} · ${esc(ms.goal || q.goal)}</span></span><span class="pill">${doneSteps}/${q.steps.length}</span></summary>`;
    for (const s of q.steps) {
      const ss = St.stepState(q.id, s.id), open = St.stepUnlocked(q, s);
      const sn = ss.due ? St.dayDiff(St.today(), ss.due) : 0;
      const sd = ss.due && !ss.done ? `<span class="muted cmeta"><b class="${sn <= 7 ? 'hot' : ''}">${dday(sn)}</b> ${ss.due.slice(5).replace('-', '/')}</span>` : '';
      h += `<div class="step ${open ? '' : 'locked'}"><div class="t"><span class="grow">${ss.done ? '✅' : '▫️'} ${esc(s.name)} ${sd}</span>
        <label class="btn line movebtn">${ss.due ? '날짜' : '날짜 +'}<input type="date" value="${ss.due || ''}" data-due="${q.id}|${s.id}"></label></div>`;
      for (const [i, c] of (s.checks || []).entries()) {
        const on = !!ss.checks[i], cd = (ss.cdue || {})[i] || '', cn = cd ? St.dayDiff(St.today(), cd) : 0;
        const dtxt = cd && !on ? ` <b class="${cn <= 7 ? 'hot' : ''}">${dday(cn)}</b> ${cd.slice(5).replace('-', '/')}` : '';
        h += `<div class="onerow"><div class="mini grow ${on ? 'done' : ''}" data-chk="${q.id}|${s.id}|${i}"><div class="box">${on ? pix('check', 2) : ''}</div><span class="grow">${esc(c)}</span><span class="muted cmeta">20XP${dtxt}</span></div>${on ? '' : `<label class="btn line movebtn">${cd ? '날짜' : '날짜 +'}<input type="date" data-cdue="${q.id}|${s.id}|${i}" value="${cd}"></label>`}</div>`;
      }
      if (s.counter) h += `<div class="counter"><span class="grow">${esc(s.counter.label)} ${ss.count}/${s.counter.target}${s.counter.attempt ? ' · 도전마다 30XP' : ''}</span><button data-cnt="${q.id}|${s.id}|-1">−</button><button data-cnt="${q.id}|${s.id}|1">+</button></div>`;
      if (s.attempt) h += `<div class="counter"><span class="grow">도전 ${ss.attempts}회 · 도전마다 30XP</span><button data-att="${q.id}|${s.id}|-1">−</button><button data-att="${q.id}|${s.id}|1">+</button></div>`;
      if (open) h += `<div style="margin-top:6px"><button class="btn ${ss.done ? 'line' : 'soft'}" data-step="${q.id}|${s.id}">${ss.done ? '완료 취소' : s.final ? `${q.name} 달성! (+500XP)` : '단계 완료 (+200XP)'}</button></div>`;
      h += `</div>`;
    }
    h += `<div style="margin-top:6px">${q.custom ? `<button class="btn line" data-editmain="${q.id}">이 퀘스트 수정</button>` : `<button class="btn line" data-act="goalEdit" data-qid="${q.id}">언제까지 바꾸기</button>`}</div>`;
    h += `</details>`;
  }
  h += `<button class="btn line" data-editmain="" style="width:100%;margin-top:8px">+ 메인 퀘스트 추가</button>`;
  const lastW = st().weights[st().weights.length - 1];
  const start = st().weights[0]?.kg;
  const prog = start && lastW ? Math.max(0, Math.min(100, (start - lastW.kg) / (start - D.WEIGHT_GOAL) * 100)) : 0;
  const isThu = St.parse(t).getDay() === 4;
  const loggedToday = st().weights.some(x => x.day === t);
  h += `<div class="card" style="margin-top:10px"><b>${pix('shoe')} 52kg</b> <span class="muted">· 침실 · 매주 목요일 10XP</span>
    <div class="progress"><i style="width:${prog}%"></i></div><div class="muted">목표까지 ${Math.round(prog)}%</div>
    <div class="row" style="margin-top:8px"><input class="txt" id="kg" inputmode="decimal" placeholder="${isThu ? '오늘 몸무게(kg)' : '목요일에 기록해요'}"><button class="btn" data-act="kg" ${loggedToday ? 'disabled' : ''}>${loggedToday ? '기록함' : '기록'}</button></div></div></div>`;

  h += `<div class="h">단발 퀘스트</div><div class="sec"><div class="card">`;
  const tt = St.today();
  for (const o of st().oneoffs.filter(o => !o.done).sort((a, b) => (a.due || '9').localeCompare(b.due || '9'))) {
    const due = o.due ? ` · <b class="${St.dayDiff(tt, o.due) <= 7 ? 'hot' : ''}">${dday(St.dayDiff(tt, o.due))}</b> ${o.due.slice(5).replace('-', '/')}` : '';
    h += `<div class="onerow"><div class="check grow" data-one="${o.id}"><div class="box"></div><div class="grow"><div class="name">${esc(o.name)}</div><div class="meta">${roomName(o.room)} · 50XP${due}</div></div></div><label class="btn line movebtn">${o.due ? '날짜' : '날짜 +'}<input type="date" data-onedue="${o.id}" value="${o.due || ''}"></label><button class="muted" data-delone="${o.id}" aria-label="지우기">✕</button></div>`;
  }
  h += `<input class="txt" id="oneName" placeholder="새 단발 퀘스트" style="margin-top:8px"><div class="row" style="margin-top:6px"><select id="oneRoom" class="txt" style="width:auto">${D.STAT_ROOMS.map(r => `<option value="${r.id}">${r.name}</option>`).join('')}</select><input class="txt" id="oneDue" type="date" aria-label="마감 날짜" style="width:auto;flex:1;min-width:0"><button class="btn" data-act="addOne">추가</button></div></div></div>`;

  const fame = [...D.MAIN.filter(q => St.mainState(q.id).done).map(q => `${pix('trophy')} ${q.name}`), ...st().oneoffs.filter(o => o.done).map(o => `${pix('star')} ${esc(o.name)} <span class="muted">${o.day || ''}</span><span class="grow"></span><button class="btn line movebtn" data-undoone="${o.id}">되돌리기</button>`)];
  h += `<div class="h">명예의 전당</div><div class="sec"><div class="card">${fame.length ? fame.map(f => `<div class="mini">${f}</div>`).join('') : '<span class="muted">끝낸 퀘스트가 여기에 모여요</span>'}</div></div>`;
  app.innerHTML = h;
}

// ---------- 일일 퀘스트 고치기 ----------
const ICONS = ['moon', 'nophone', 'drop', 'pill', 'owl', 'spark', 'book', 'run', 'shoe', 'broom', 'video', 'star', 'heart', 'clock', 'coin', 'cal', 'pin'];
const ACTS = [['', '없음'], ['물', '물 마시기'], ['공부', '책 읽기'], ['노트북', '노트북'], ['달리기', '달리기'], ['경락', '볼 감싸기'], ['잠', '자기']];
function saveDaily() { st().daily = D.DAILY.map(q => ({ ...q })); St.save(); }
function openDaily(id) {
  const q = D.DAILY.find(x => x.id === id) || { id: 'q' + Date.now(), name: '', short: '', icon: 'star', room: 'bed', diff: 'easy', place: 'home', act: '', night: false };
  let icon = q.icon || 'star';
  const opt = (list, cur) => list.map(([v, n]) => `<option value="${v}" ${v === cur ? 'selected' : ''}>${n}</option>`).join('');
  const m = modal(`<h2>${id ? '퀘스트 바꾸기' : '새 일일 퀘스트'}</h2><div class="pform">
    <input class="txt" id="dqName" placeholder="퀘스트 (예: 스트레칭 10분)" value="${esc(q.name)}">
    <input class="txt" id="dqShort" maxlength="4" placeholder="홈 버튼 이름 (4자까지)" value="${esc(q.short || '')}">
    <div class="muted" style="font-size:11px">아이콘</div>
    <div class="iconpick">${ICONS.map(i => `<button class="ip ${i === icon ? 'on' : ''}" data-ip="${i}">${pix(i, 3)}</button>`).join('')}</div>
    ${chips('dqRoom', '능력치', D.STAT_ROOMS.map(r => [r.id, r.stat]), q.room)}
    ${chips('dqDiff', '난이도', Object.entries(D.DIFF).map(([k, v]) => [k, `${v.label} ${v.xp}XP`]), q.diff)}
    ${chips('dqPlace', '누르면 가는 곳', D.PLACES.map(p => [p.id, p.name]), q.place || 'home')}
    ${chips('dqAct', '하는 행동', ACTS, q.act || '')}
    <div class="row"><button class="btn" id="dqSave">저장</button>${id ? '<button class="btn line" id="dqDel">삭제</button>' : ''}</div></div>`);
  m.addEventListener('click', e => {
    const ip = e.target.closest('[data-ip]');
    if (ip) { icon = ip.dataset.ip; m.querySelectorAll('.ip').forEach(b => b.classList.toggle('on', b === ip)); return; }
    const v = s => fval(m, s);
    if (e.target.id === 'dqSave') {
      const name = v('#dqName').trim(); if (!name) return toast('퀘스트 이름을 적어 주세요');
      Object.assign(q, { name, short: v('#dqShort').trim() || name.slice(0, 4), icon, room: v('#dqRoom'), diff: v('#dqDiff'), place: v('#dqPlace'), act: v('#dqAct') });
      if (!D.DAILY.includes(q)) D.DAILY.push(q);
      saveDaily(); m.remove(); toast('저장했어요'); render();
    }
    if (e.target.id === 'dqDel') {
      if (D.DAILY.length <= D.DAILY_GOAL) return toast(`일일 퀘스트는 ${D.DAILY_GOAL}개 이상 있어야 해요`);
      if (!confirm(`'${q.name}' 퀘스트를 지울까요? 지난 기록은 남아요`)) return;
      D.DAILY.splice(D.DAILY.indexOf(q), 1); saveDaily(); m.remove(); render();
    }
  });
}

// ---------- 캐릭터 한마디: 누를 때마다 지금 상황에 맞는 말 중 하나 ----------
let lastLine = '';
function talkLine() {
  const h = new Date().getHours(), t = St.today(), tm = St.addDays(t, 1);
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const L = [];
  // 시간
  if (h >= 5 && h < 10) L.push('좋은 아침! 물 한 잔 먼저', '오늘도 한 칸씩 가 보자');
  else if (h >= 11 && h < 14) L.push('점심 뭐 먹지…', '밥 먹고 조금만 쉬자');
  else if (h >= 14 && h < 18) L.push('오후엔 졸려…', '집중 25분만 해 볼까?');
  else if (h >= 18 && h < 22) L.push('오늘 하루 어땠어?', '저녁엔 산책 어때?');
  else L.push('슬슬 잘 시간이야', '릴스 말고 자자!', '12시 전에 눕기!');
  // 오늘 퀘스트
  const cnt = D.DAILY.filter(q => St.isDailyDone(t, q.id)).length, left = D.DAILY.filter(q => !St.isDailyDone(t, q.id));
  if (cnt === 0) L.push('첫 퀘스트 하나만 해 볼까?');
  else if (cnt >= D.DAILY_GOAL) L.push('오늘 할 거 다 했다!', '오늘 진짜 갓생이다');
  else L.push(`${D.DAILY_GOAL - cnt}개만 더 하면 달성!`);
  if (left.length) L.push(`${pick(left).name} 아직이야~`);
  // 약속
  const pt = St.plansOn(t), pm = St.plansOn(tm);
  if (pt.length) L.push(`오늘 ${pt[0].title}${pt[0].time ? ` ${pt[0].time}` : ''} 있지!`);
  if (pm.length) L.push(`내일 ${pm[0].title} 잊지 마`);
  // 목표 마감
  const nd = St.nearestDue();
  if (nd) { const n = St.dayDiff(t, nd.due); if (n >= 0 && n <= 30) L.push(`${nd.step.name}까지 D-${n}`); }
  // 연속 기록
  const si = St.streakInfo(); if (si.streak >= 2) L.push(`${si.streak}일 연속 중!`);
  // 장소
  L.push(...({ home: ['집이 최고야', '방 정리 좀 할까'], cafe: ['커피 한 잔 하면서 공부!', '여기 케이크 맛있겠다'], city: ['구경하기 좋은 날', '오늘 뭐 살 거 없나?'], park: ['공기 좋다~', '한 바퀴만 더 걷자'], fame: ['언젠가 여기 꽉 채울 거야', '다음 트로피는 뭐가 될까'] }[roomId] || []));
  // 계절·옷
  if (D.season() === 'winter') L.push('손 시려… 따뜻하게 입자');
  L.push(`오늘 ${curOutfit().name} 어때?`);
  // 오늘의 일본어
  const w = St.wordOfDay(D.WORDS); L.push(`오늘의 단어: ${w[0]} (${w[1]}) ${w[2]}`);
  // 열 번 중 여섯 번은 뜬금없는 말
  if (Math.random() < 0.6) { const sp = D.SILLY.filter(x => x !== lastLine); return (lastLine = pick(sp)); }
  const pool = L.filter(x => x !== lastLine);
  return (lastLine = pick(pool.length ? pool : L));
}

// ---------- 명예의 전당 ----------
function fameItems() {
  const done = id => St.mainState(id).done, si = St.streakInfo(), best = si.best || 0;
  const mainsDone = D.MAIN.filter(q => St.mainState(q.id).done).length;
  const custom = D.MAIN.filter(q => q.custom);
  const ones = st().oneoffs.filter(o => o.done).length;
  const cm = i => custom[i] ? { img: 'trophy', name: `${custom[i].name} 달성`, how: '메인 퀘스트를 끝내면 생겨요', on: done(custom[i].id) } : { img: 'trophy', name: '새 메인 퀘스트', how: '메인 퀘스트를 만들고 끝내면 생겨요', on: false };
  return [
    { img: 'trophy', name: `메인 퀘스트 ${mainsDone}개 달성`, how: '메인 퀘스트를 하나 끝내면 생겨요', on: mainsDone > 0, n: mainsDone },
    { img: 'badge', name: '이직 성공', how: '이직 퀘스트를 끝내면 생겨요', on: done('job') },
    { img: 'key', name: '새 집 열쇠', how: '이사 퀘스트를 끝내면 생겨요', on: done('move') },
    { img: 'cert', name: 'JLPT 합격증', how: 'JLPT 퀘스트를 끝내면 생겨요', on: done('jlpt') },
    { img: 'shoes', name: '52kg 달성', how: '몸무게 52kg을 기록하면 생겨요', on: st().weights.some(w => w.kg <= 52) },
    { img: 'camera', name: '첫 유튜브 업로드', how: '유튜브 영상을 올리면 생겨요', on: St.findEvents(e => e.k === 'yt').length > 0 },
    { img: 'bronze', name: '7일 연속 달성', how: `일일 퀘스트 7일 연속 (최고 ${best}일)`, on: best >= 7 },
    { img: 'silver', name: '30일 연속 달성', how: `일일 퀘스트 30일 연속 (최고 ${best}일)`, on: best >= 30 },
    { img: 'gold', name: '100일 연속 달성', how: `일일 퀘스트 100일 연속 (최고 ${best}일)`, on: best >= 100 },
    { img: 'star', name: `단발 퀘스트 ${ones}개 달성`, how: '단발 퀘스트를 하나 끝내면 생겨요', on: ones > 0, n: ones },
    cm(0), cm(1),
  ];
}

// ---------- 주간·월간 퀘스트 ----------
const repIn = (r, day) => r.per === 'week' ? St.weekId(day) === St.weekId(St.today()) : St.monthId(day) === St.monthId(St.today());
const REP_XP = [[20, '쉬움 20XP'], [40, '보통 40XP'], [60, '어려움 60XP']];
function openRep(id) {
  st().reps = st().reps || [];
  const r = st().reps.find(x => x.id === id) || { id: 'r' + Date.now(), name: '', per: 'week', target: 1, xp: 40, room: 'living', icon: 'star' };
  let icon = r.icon || 'star';
  const opt = (list, cur) => list.map(([v, n]) => `<option value="${v}" ${String(v) === String(cur) ? 'selected' : ''}>${n}</option>`).join('');
  const m = modal(`<h2>${id ? '퀘스트 바꾸기' : '새 주간·월간 퀘스트'}</h2><div class="pform">
    <input class="txt" id="rpName" placeholder="퀘스트 (예: 블로그 글 쓰기)" value="${esc(r.name)}">
    ${chips('rpPer', '반복', [['week', '매주'], ['month', '매달']], r.per)}
    <div class="row" style="align-items:center"><span class="fl" style="margin:0">목표</span><input class="txt" id="rpN" type="number" min="1" max="31" inputmode="numeric" value="${r.target}" style="width:80px"><span class="muted">번</span></div>
    <div class="muted" style="font-size:11px">아이콘</div>
    <div class="iconpick">${ICONS.map(i => `<button class="ip ${i === icon ? 'on' : ''}" data-ip="${i}">${pix(i, 3)}</button>`).join('')}</div>
    ${chips('rpRoom', '능력치', D.STAT_ROOMS.map(x => [x.id, x.stat]), r.room)}
    ${chips('rpXp', '한 번에 받는 XP', REP_XP, r.xp)}
    <div class="row"><button class="btn" id="rpSave">저장</button>${id ? '<button class="btn line" id="rpDel">삭제</button>' : ''}</div></div>`);
  m.addEventListener('click', e => {
    const ip = e.target.closest('[data-ip]');
    if (ip) { icon = ip.dataset.ip; m.querySelectorAll('.ip').forEach(b => b.classList.toggle('on', b === ip)); return; }
    const v = s => fval(m, s);
    if (e.target.id === 'rpSave') {
      const name = v('#rpName').trim(); if (!name) return toast('퀘스트 이름을 적어 주세요');
      Object.assign(r, { name, per: v('#rpPer'), target: Math.max(1, parseInt(v('#rpN')) || 1), room: v('#rpRoom'), xp: +v('#rpXp'), icon });
      if (!st().reps.includes(r)) st().reps.push(r);
      St.save(); m.remove(); toast('저장했어요'); render();
    }
    if (e.target.id === 'rpDel') {
      if (!confirm(`'${r.name}' 퀘스트를 지울까요? 받은 XP는 남아요`)) return;
      st().reps = st().reps.filter(x => x !== r); St.save(); m.remove(); render();
    }
  });
}

// ---------- 메인 퀘스트 만들기 ----------
// 단계는 한 줄에 하나. '단계: 할 일, 할 일' 처럼 쓰면 체크리스트가 붙는다. 마지막엔 '달성' 단계가 자동으로 붙는다
function useMains() { D.MAIN.splice(0, D.MAIN.length, ...D.MAIN.filter(q => !q.custom), ...(st().mains || [])); }
function openMain(id) {
  st().mains = st().mains || [];
  const q = st().mains.find(x => x.id === id) || { id: 'm' + Date.now(), name: '', room: 'work', goal: '', trophy: 'star', custom: true, steps: [] };
  const lines = q.steps.filter(s => !s.final).map(s => s.name + (s.checks && s.checks.length ? ': ' + s.checks.join(', ') : '')).join('\n');
  const m = modal(`<h2>${id ? '메인 퀘스트 바꾸기' : '새 메인 퀘스트'}</h2><div class="pform">
    <input class="txt" id="mqName" placeholder="목표 (예: 운전면허)" value="${esc(q.name)}">
    ${chips('mqRoom', '능력치', D.STAT_ROOMS.map(x => [x.id, x.stat]), q.room)}
    <input class="txt" id="mqGoal" placeholder="언제까지 (예: 6월 말)" value="${esc(q.goal)}">
    <div class="muted" style="font-size:11px;text-align:left">단계를 한 줄에 하나씩 적어요. 단계 뒤에 ':'를 붙이고 할 일을 쉼표로 나누면 체크리스트가 돼요. 마지막 '달성' 단계는 자동으로 붙어요.</div>
    <textarea class="txt" id="mqSteps" rows="5" placeholder="필기시험: 문제집 사기, 모의고사 3번&#10;기능시험&#10;도로주행">${esc(lines)}</textarea>
    <div class="row"><button class="btn" id="mqSave">저장</button>${id ? '<button class="btn line" id="mqDel">삭제</button>' : ''}</div></div>`);
  m.addEventListener('click', e => {
    const v = s => fval(m, s);
    if (e.target.id === 'mqSave') {
      const name = v('#mqName').trim(); if (!name) return toast('목표 이름을 적어 주세요');
      const rows = v('#mqSteps').split('\n').map(x => x.trim()).filter(Boolean);
      if (!rows.length) return toast('단계를 한 줄 이상 적어 주세요');
      const old = q.steps;
      const steps = rows.map((row, i) => {
        const [n, rest] = row.split(/[:：]/); const nm = n.trim();
        const prev = old.find(s => !s.final && s.name === nm);
        return { id: prev ? prev.id : `s${Date.now()}${i}`, name: nm, checks: rest ? rest.split(',').map(x => x.trim()).filter(Boolean) : [] };
      });
      steps.push(old.find(s => s.final) || { id: 'done', name: `${name} 달성`, final: true });
      steps[steps.length - 1].name = `${name} 달성`;
      Object.assign(q, { name, room: v('#mqRoom'), goal: v('#mqGoal').trim(), steps });
      if (!st().mains.includes(q)) st().mains.push(q);
      St.save(); useMains(); m.remove(); toast('저장했어요'); render();
    }
    if (e.target.id === 'mqDel') {
      if (!confirm(`'${q.name}' 퀘스트를 지울까요? 받은 XP는 남아요`)) return;
      st().mains = st().mains.filter(x => x !== q); St.save(); useMains(); m.remove(); render();
    }
  });
}

// ---------- 성장 기록 ----------
function renderGrow() {
  let h = topBar();
  h += `<div class="sec"><div class="seg">${[['cal', '달력'], ['weight', '몸무게'], ['closet', '옷장'], ['shop', '상점'], ['work', '내 작업']].map(([k, n]) => `<button data-grow="${k}" class="${growTab === k ? 'on' : ''}">${n}</button>`).join('')}</div></div>`;
  h += `<div class="sec">${({ cal: growCal, weight: growWeight, closet: growCloset, shop: growShop, work: growWork })[growTab]()}</div>`;
  app.innerHTML = h;
}
function growCal() {
  const [y, m] = calMonth.split('-').map(Number);
  const first = new Date(y, m - 1, 1), days = new Date(y, m, 0).getDate();
  const lead = first.getDay(), t = St.today(), rest = new Set(st().restDays);
  let cells = Array(lead).fill('<div></div>');
  for (let d = 1; d <= days; d++) {
    const ds = `${calMonth}-${String(d).padStart(2, '0')}`;
    let cls = '';
    if (ds >= st().start && ds <= t) cls = St.dailyCount(ds) >= 3 ? 'ok' : rest.has(ds) ? 'rest' : ds < St.yesterday() ? 'miss' : '';
    cells.push(`<div class="d ${cls} ${ds === t ? 'today' : ''}">${d}</div>`);
  }
  const prev = St.fmt(new Date(y, m - 2, 1)).slice(0, 7), next = St.fmt(new Date(y, m, 1)).slice(0, 7);
  return `<div class="card"><div class="row"><button class="btn line" data-cal="${prev}">‹</button><b class="grow" style="text-align:center">${y}년 ${m}월</b><button class="btn line" data-cal="${next}">›</button></div>
    <div class="cal" style="margin-top:10px">${['일', '월', '화', '수', '목', '금', '토'].map(x => `<div class="muted">${x}</div>`).join('')}${cells.join('')}</div>
    <div class="row muted" style="margin-top:10px;gap:12px"><span><i class="key ok"></i>달성</span><span><i class="key rest"></i>휴식권</span><span><i class="key miss"></i>못 한 날</span></div></div>
    <div class="card">${D.STAT_ROOMS.map(r => `<div class="row" style="padding:4px 0"><span class="grow">${r.name} · ${r.stat}</span><b>Lv.${St.roomLevel(r.id)}</b><span class="rbar"><i style="width:${St.roomProgress(r.id) * 100}%"></i></span></div>`).join('')}</div>`;
}
function growWeight() {
  const ws = st().weights;
  if (ws.length < 1) return `<div class="card muted">목요일마다 퀘스트 탭에서 몸무게를 기록하면 그래프가 그려져요. 실제 kg은 여기서만 보여요.</div>`;
  const W = 320, H = 160, ks = ws.map(w => w.kg), lo = Math.min(D.WEIGHT_GOAL, ...ks) - 1, hi = Math.max(...ks) + 1;
  const X = i => 20 + (ws.length === 1 ? (W - 40) / 2 : i * (W - 40) / (ws.length - 1)), Y = k => 10 + (hi - k) / (hi - lo) * (H - 30);
  return `<div class="card"><svg viewBox="0 0 ${W} ${H}" width="100%">
    <line x1="10" x2="${W - 10}" y1="${Y(D.WEIGHT_GOAL)}" y2="${Y(D.WEIGHT_GOAL)}" stroke="#8fbf7f" stroke-dasharray="4 4"/>
    <text x="${W - 12}" y="${Y(D.WEIGHT_GOAL) - 4}" font-size="11" text-anchor="end" fill="#8fbf7f">52kg</text>
    <polyline fill="none" stroke="#f28fa6" stroke-width="2.5" points="${ws.map((w, i) => `${X(i)},${Y(w.kg)}`).join(' ')}"/>
    ${ws.map((w, i) => `<circle cx="${X(i)}" cy="${Y(w.kg)}" r="3.5" fill="#f28fa6"/><text x="${X(i)}" y="${Y(w.kg) - 8}" font-size="10" text-anchor="middle" fill="#3b2d2a">${w.kg}</text>`).join('')}
  </svg>${ws.slice().reverse().map(w => `<div class="mini"><span class="grow">${w.day}</span><b>${w.kg}kg</b></div>`).join('')}</div>`;
}
// 홈에서 바로 여는 옷장: 지금 장소에 입을 옷을 고르면 바로 갈아입는다
function quickCloset() {
  const sl = outfitSlot(), cur = outfitOf(sl), name = D.OUTFIT_SLOTS.find(x => x[0] === sl)[1];
  const tiles = list => list.map(o => `<button class="tile ${cur === o.id ? 'on' : ''}" data-qoutfit="${o.id}"><img class="px" src="${o.img}" alt=""><div>${o.name}</div></button>`).join('');
  const pj = sl === 'night';
  const list = pj ? [...D.OUTFITS.filter(o => o.pj), ...D.OUTFITS.filter(o => !o.pj)] : [...D.OUTFITS.filter(o => !o.pj), ...D.OUTFITS.filter(o => o.pj)];
  const m = modal(`<p class="muted">${name}에서 입을 옷</p><div class="grid3 qcloset">${tiles(list)}</div>`);
  m.querySelector('.winbar span').textContent = '옷장';
  m.addEventListener('click', e => {
    const b = e.target.closest('[data-qoutfit]'); if (!b) return;
    st().outfits = { ...(st().outfits || {}), [sl]: b.dataset.qoutfit }; St.markDressed(); St.save();
    m.remove(); render(); setTimeout(() => room.cheer(['어때? 잘 어울려?', '오늘은 이거다!', '변신 완료!', '거울 보고 올게'][Math.floor(Math.random() * 4)]), 80);
  });
}
function growCloset() {
  const sl = closetSlot || outfitSlot(), cur = outfitOf(sl);
  const tiles = list => `<div class="grid3">${list.map(o => `<button class="tile ${cur === o.id ? 'on' : ''}" data-outfit="${o.id}"><img class="px" src="${o.img}" alt=""><div>${o.name}</div></button>`).join('')}</div>`;
  return `<p class="muted">장소마다 입을 옷을 골라요</p><div class="row slots">${D.OUTFIT_SLOTS.map(([id, n]) => `<button class="btn ${sl === id ? '' : 'line'}" data-cslot="${id}">${n}</button>`).join('')}</div>${tiles(D.OUTFITS.filter(o => !o.pj))}
    <div class="h" style="margin-left:0">잠옷</div>${tiles(D.OUTFITS.filter(o => o.pj))}`;
}
function growShop() {
  const lv = St.level(), c = St.coins();
  const group = (title, items) => `<div class="h" style="margin-left:0">${title}</div><div class="grid3">${items.map(it => {
    const own = St.owns(it.id), lock = lv < it.lv;
    const eq = it.kind === 'acc' && st().equip[it.slot] === it.id;
    return `<button class="tile ${lock ? 'lock' : ''} ${eq ? 'on' : ''}" data-buy="${it.id}">${lock ? `<div class="emo">${pix('lock', 4)}</div>` : it.img ? `<img class="px" src="${it.img}" alt="" style="width:auto;max-width:90%;height:40px;object-fit:contain;margin:6px 0">` : `<div class="emo">${it.emoji}</div>`}<div>${esc(it.name)}</div>
      <div class="price">${own ? (it.kind === 'acc' ? (eq ? '착용 중' : '착용하기') : '보유') : lock ? `LV.${it.lv}에 열림` : `${pix('coin')} ${won(it.price)}`}</div></button>`;
  }).join('')}</div>`;
  return `<div class="card row"><span class="grow">LV.${lv} · ${pix('coin')} ${won(c)}</span><button class="btn line" data-act="petPick" ${st().pets.length < 1 + ['pet2', 'pet3'].filter(St.owns).length ? '' : 'disabled'}>새 펫 맞이하기</button></div>
    ${st().pets.length > 1 ? `<div class="card"><b>함께 다닐 펫</b><div class="row" style="margin-top:6px">${st().pets.map(id => { const p = D.PETS.find(x => x.id === id); return `<button class="btn ${st().pet === id ? '' : 'line'}" data-usepet="${id}">${p.name}</button>`; }).join('')}</div></div>` : ''}
    ${group('액세서리', D.SHOP.filter(s => s.kind === 'acc' && s.img))}${group('펫', D.SHOP.filter(s => s.kind === 'pet'))}`;
}
function growWork() {
  return `<div class="card"><b>내 작업 액자</b><p class="muted">포트폴리오 작업이나 유튜브 썸네일을 고르면 픽셀로 바뀌어 작업방 코르크 보드에 꽂혀요. 보드에는 최근 6개가 보여요.</p>
    <label class="btn" style="display:inline-block">사진 고르기<input type="file" accept="image/*" id="frameIn" hidden></label></div>
    <div class="grid3" style="margin-top:10px">${st().frames.map((f, i) => `<div class="tile"><img class="px" src="${f}" style="width:100%"><button class="muted" data-delframe="${i}">삭제</button></div>`).join('')}</div>`;
}

// ---------- 설정 ----------
function syncCard() {
  if (!sync.user) return `<p class="muted" style="margin-top:0;text-align:left">구글 계정으로 로그인하면 체크할 때마다 기록이 서버에 자동 저장돼요. 휴대폰을 바꿔도 같은 계정으로 로그인하면 그대로 돌아와요.</p>
    <button class="btn" data-act="login">구글로 로그인</button>`;
  const at = sync.at ? new Date(sync.at).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : '아직 없음';
  return `<div class="row"><span class="grow" style="text-align:left">${esc(sync.user.email || '')}<div class="muted">마지막 저장 ${at}</div></span><button class="btn line" data-act="logout">로그아웃</button></div>
    ${sync.err ? `<div class="warnline">${esc(sync.err)}</div>` : ''}`;
}
function renderSettings() {
  app.innerHTML = topBar() + `<div class="h">서버 자동 저장</div><div class="sec"><div class="card">${syncCard()}</div></div>
    <div class="sec"><details class="card oldbk"><summary class="muted">파일로 옮기기 (예전 방식)</summary>
    <p class="muted" style="text-align:left">서버 자동 저장을 쓰면 필요 없어요. 예전에 받아 둔 백업 파일이나 일정을 넣을 때만 써요.</p>
    <div class="row"><label class="btn line">파일 불러오기<input type="file" id="importIn" hidden></label><button class="btn line" data-act="pastePlans">일정 붙여넣기</button></div></details></div>
    <div class="h">진동</div><div class="sec"><div class="card row"><span class="grow">체크할 때 짧게 진동</span><button class="btn ${st().settings.vibe ? '' : 'line'}" data-act="vibe">${st().settings.vibe ? '켜짐' : '꺼짐'}</button></div></div>
    <div class="h">알림 설정 방법</div><div class="sec"><div class="card muted">
      매일 밤 10시에 ntfy 앱으로 '오늘 정리할 시간' 알림이 와요. 알림을 누르면 갓생 하우스가 열려요. 안 오면 ntfy 앱에서 구독이 켜져 있는지, 휴대폰 설정에서 ntfy 알림이 허용돼 있는지 확인해 주세요.</div></div>
    <div class="h">정보</div><div class="sec"><div class="card muted">앱 버전 12/10-39 · 시작일 ${st().start} · 누적 ${won(St.totalXp())}XP</div></div>`;
}

// ---------- 그리기 ----------
const TABS = [['home', 'home', '홈'], ['plan', 'cal', '일정'], ['quests', 'quest', '퀘스트'], ['grow', 'grow', '성장'], ['settings', 'gear', '설정']];
function render() {
  $('#tabs').innerHTML = TABS.map(([k, i, n]) => `<button data-tab="${k}" class="${tab === k ? 'on' : ''}"><span>${pix(i, 3)}</span>${n}</button>`).join('');
  ({ home: renderHome, plan: renderPlan, quests: renderQuests, grow: renderGrow, settings: renderSettings })[tab]();
}

// ---------- 동작 ----------
document.addEventListener('click', e => {
  const t = e.target.closest('[data-qcloset],[data-placemenu],[data-goplace],[data-editrep],[data-rep],[data-editmain],[data-editdaily],[data-pday],[data-pmon],[data-qa],[data-tab],[data-go],[data-room],[data-day],[data-daily],[data-ex],[data-act],[data-chk],[data-cnt],[data-att],[data-step],[data-one],[data-undoone],[data-delone],[data-grow],[data-cal],[data-outfit],[data-buy],[data-usepet],[data-delsave],[data-delframe]');
  if (!t) return;
  const d = t.dataset;
  if (d.placemenu) { placeMenu = !placeMenu; return render(); }
  if (d.goplace) { placeMenu = false; room.force = { id: d.goplace, until: Date.now() + 60 * 60000 }; return render(); }
  if (d.editdaily !== undefined) return openDaily(d.editdaily);
  if (d.editrep !== undefined) return openRep(d.editrep);
  if (d.editmain !== undefined) return openMain(d.editmain);
  if (d.rep) {
    const [id, n] = d.rep.split('|'); const r = st().reps.find(x => x.id === id); const t = St.today();
    if (+n > 0) { St.addEvent({ k: 'rep', ref: id, day: t, xp: r.xp, room: r.room, pct: 100 }); render(); return afterReward(r.xp); }
    const ev = St.findEvents(e => e.k === 'rep' && e.ref === id && repIn(r, e.day)).pop(); if (ev) St.removeEvents(e => e.id === ev.id); return render();
  }
  if (d.tab || d.go) { tab = d.tab || d.go; dayView = 'today'; window.scrollTo(0, 0); return render(); }
  if (d.room) { if (roomId !== d.room) { roomId = d.room; room.shower = false; const [x, y] = room.free(114, 210); room.pos = { x, y }; room.place(true); } return render(); }
  if (d.day) { dayView = d.day; return render(); }
  if (d.pday) return openDay(d.pday);
  if (d.pmon) { planMonth = d.pmon; return render(); }
  if (d.act === 'copyFree' || d.act === 'copyFreeWe') {
    const list = freeDays(planMonth, d.act === 'copyFreeWe').map(dlabel).join(', ');
    navigator.clipboard?.writeText(list ? `저 ${list} 괜찮아요!` : '').then(() => toast('복사했어요'), () => toast(list));
    return;
  }
  if (d.qa) {
    const q = D.DAILY.find(x => x.id === d.qa), day = questDay(q);
    const on = St.toggleDaily(day, q.id);
    if (on) { room.force = { id: q.place, until: Date.now() + 20 * 60000 }; room.act(q.act); }
    render();
    if (on) { afterReward(D.DIFF[q.diff].xp); room.cheer(); const si = St.streakInfo(); if (St.dailyCount(day) === 3 && si.streak > 0 && si.streak % 7 === 0) setTimeout(() => toast('7일 연속! 휴식권을 받았어요'), 600); }
    return;
  }
  if (d.daily) {
    const day = dayView === 'today' ? St.today() : St.yesterday();
    const on = St.toggleDaily(day, d.daily);
    const q = D.DAILY.find(x => x.id === d.daily);
    if (on) {
      const si = St.streakInfo();
      if (tab === 'home' && roomId !== q.room) toast(`${roomName(q.room)} +${D.DIFF[q.diff].xp}XP`);
      if (St.dailyCount(day) === 3 && si.streak > 0 && si.streak % 7 === 0) setTimeout(() => toast('7일 연속! 휴식권을 받았어요'), 600);
    }
    render(); if (on) { afterReward(D.DIFF[q.diff].xp); room.cheer(); }
    return;
  }
  if (d.act === 'timerStart') { const f = St.focusToday(); St.timerStart(f.id); room.force = { id: f.place, until: Date.now() + 40 * 60000 }; render(); return openTimer(); }
  if (d.act === 'timerOpen') return openTimer();
  if (d.act === 'timerQuit') { St.timerStop(); clearInterval(timerTick); toast('다음엔 끝까지 가 봐요'); return render(); }
  if (d.act === 'focusNext') { St.focusNext(); return render(); }
  if (d.act === 'focusEx') { document.querySelector('.excard')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
  if (d.ex) {
    const x = D.EXERCISE.find(v => v.id === d.ex), day = dayView === 'today' ? St.today() : St.yesterday();
    St.addEvent({ k: 'ex', ref: x.id, day, xp: D.DIFF[x.diff].xp, coin: D.DIFF[x.diff].coin, room: 'bed' });
    room.force = { id: 'park', until: Date.now() + 20 * 60000 }; room.act('달리기'); render(); afterReward(D.DIFF[x.diff].xp); room.cheer(); return;
  }
  if (d.chk) {
    const [qid, sid, i] = d.chk.split('|'); const ss = St.stepState(qid, sid); const q = D.MAIN.find(x => x.id === qid);
    const ref = `${qid}|${sid}|${i}`;
    if (ss.checks[i]) { delete ss.checks[i]; St.removeEvents(e => e.k === 'check' && e.ref === ref); }
    else { ss.checks[i] = true; St.addEvent({ k: 'check', ref, day: St.today(), xp: D.MAIN_REWARD.check, room: q.room }); afterReward(D.MAIN_REWARD.check); }
    keepOpen(qid); St.save(); return render();
  }
  if (d.cnt || d.att) {
    const [qid, sid, n] = (d.cnt || d.att).split('|'); const ss = St.stepState(qid, sid); const q = D.MAIN.find(x => x.id === qid);
    const s = q.steps.find(x => x.id === sid); const key = d.cnt ? 'count' : 'attempts';
    const delta = Number(n); if (ss[key] + delta < 0) return;
    ss[key] += delta;
    const isAttempt = d.att || s.counter?.attempt;
    if (isAttempt) {
      if (delta > 0) { St.addEvent({ k: 'attempt', ref: `${qid}|${sid}`, day: St.today(), xp: D.MAIN_REWARD.attempt, room: q.room }); afterReward(D.MAIN_REWARD.attempt); }
      else { const ev = St.findEvents(e => e.k === 'attempt' && e.ref === `${qid}|${sid}`).pop(); if (ev) St.removeEvents(e => e.id === ev.id); }
    }
    keepOpen(qid); St.save(); return render();
  }
  if (d.step) {
    const [qid, sid] = d.step.split('|'); const ss = St.stepState(qid, sid); const q = D.MAIN.find(x => x.id === qid); const s = q.steps.find(x => x.id === sid);
    const ref = `${qid}|${sid}`; const ms = St.mainState(qid);
    if (ss.done) {
      ss.done = false; St.removeEvents(e => (e.k === 'step' && e.ref === ref) || (s.final && e.k === 'quest' && e.ref === qid)); if (s.final) ms.done = false;
    } else {
      ss.done = true; St.addEvent({ k: 'step', ref, day: St.today(), xp: D.MAIN_REWARD.step, room: q.room, pct: 100 });
      let xp = D.MAIN_REWARD.step;
      if (s.final) {
        ms.done = true; St.addEvent({ k: 'quest', ref: qid, day: St.today(), xp: D.MAIN_REWARD.quest, room: q.room }); xp += D.MAIN_REWARD.quest;
        setTimeout(() => celebrateQuest(q), 400);
      }
      afterReward(xp);
    }
    keepOpen(qid); St.save(); return render();
  }
  if (d.undoone) {
    const o = st().oneoffs.find(x => x.id === d.undoone); if (!o) return;
    o.done = false; o.day = ''; St.removeEvents(e => e.k === 'oneoff' && e.ref === o.id); St.save(); toast('단발 퀘스트로 되돌렸어요'); return render();
  }
  if (d.delone) {
    const o = st().oneoffs.find(x => x.id === d.delone); if (!o || !confirm(`"${o.name}" 지울까요?`)) return;
    st().oneoffs = st().oneoffs.filter(x => x !== o); St.save(); return render();
  }
  if (d.one) {
    const o = st().oneoffs.find(x => x.id === d.one); o.done = true; o.day = St.today();
    St.addEvent({ k: 'oneoff', ref: o.id, day: St.today(), xp: D.ONEOFF_REWARD.xp, coin: D.ONEOFF_REWARD.coin, room: o.room });
    St.save(); render(); afterReward(D.ONEOFF_REWARD.xp); return;
  }
  if (d.grow) { growTab = d.grow; return render(); }
  if (d.cal) { calMonth = d.cal; return render(); }
  if (d.qcloset) return quickCloset();
  if (d.cslot) { closetSlot = d.cslot; return render(); }
  if (d.outfit) { const sl = closetSlot || outfitSlot(); st().outfits = { ...(st().outfits || {}), [sl]: d.outfit }; St.markDressed(); St.save(); toast(`${D.OUTFIT_SLOTS.find(x => x[0] === sl)[1]} 옷을 바꿨어요`); return render(); }
  if (d.usepet) { st().pet = d.usepet; St.save(); return render(); }
  if (d.buy) {
    const it = D.SHOP.find(s => s.id === d.buy);
    if (St.owns(it.id)) {
      if (it.kind === 'acc') { st().equip[it.slot] = st().equip[it.slot] === it.id ? null : it.id; St.save(); }
      return render();
    }
    if (St.level() < it.lv) return toast(`LV.${it.lv}이 되면 살 수 있어요`);
    if (St.coins() < it.price) return toast(`코인이 ${won(it.price - St.coins())}개 모자라요`);
    const m = modal(`${it.img ? `<img class="px big" src="${it.img}" alt="">` : ''}<h2>${esc(it.name)}</h2><p class="muted">${pix('coin')} ${won(it.price)}코인으로 살까요?</p><div class="row" style="justify-content:center"><button class="btn line" data-close>아니요</button><button class="btn" id="okBuy">살래요</button></div>`);
    $('#okBuy', m).addEventListener('click', () => {
      St.buy(it); m.remove(); vibrate(); toast(`${it.name}을(를) 샀어요`);
      if (it.kind === 'pet') choosePet(false); else render();
    });
    return;
  }
  if (d.delsave) { const s = st().savings.splice(Number(d.delsave), 1)[0]; St.syncSavingReward(St.monthId(s.day)); St.save(); return render(); }
  if (d.delframe) { st().frames.splice(Number(d.delframe), 1); St.save(); return render(); }
  if (d.act === 'goalEdit') {
    const q = D.MAIN.find(x => x.id === d.qid); if (!q) return;
    const ms = St.mainState(q.id), v = prompt(`${q.name} 언제까지? (예: 6월 말)`, ms.goal || q.goal);
    if (v === null) return; ms.goal = v.trim(); keepOpen(q.id); St.save(); return render();
  }
  if (d.act) return act(d.act);
});
function keepOpen(qid) { for (const q of D.MAIN) St.mainState(q.id).open = q.id === qid; }
document.addEventListener('toggle', e => { const q = e.target.closest?.('details[data-q]'); if (q) { St.mainState(q.dataset.q).open = q.open; St.save(); } }, true);
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.cdue) { const [qid, sid, i] = t.dataset.cdue.split('|'); const ss = St.stepState(qid, sid); ss.cdue = { ...(ss.cdue || {}), [i]: t.value }; if (!t.value) delete ss.cdue[i]; keepOpen(qid); St.save(); render(); }
  if (t.dataset.onedue) { const o = st().oneoffs.find(x => x.id === t.dataset.onedue); if (o) { o.due = t.value; St.save(); render(); } }
  if (t.dataset.due) { const [qid, sid] = t.dataset.due.split('|'); St.stepState(qid, sid).due = t.value; keepOpen(qid); St.save(); render(); }
  if (t.id === 'frameIn' && t.files[0]) pixelize(t.files[0]);
  if (t.id === 'importIn' && t.files[0]) importBackup(t.files[0]);
});

function act(a) {
  const t = St.today();
  if (a === 'rest') { St.useRestTicket(); toast('휴식권으로 어제를 메웠어요'); return render(); }
  if (a === 'clean') {
    const w = St.weekId(t);
    if (St.findEvents(e => e.k === 'weekly' && e.ref === w).length) St.removeEvents(e => e.k === 'weekly' && e.ref === w);
    else { St.addEvent({ k: 'weekly', ref: w, day: t, xp: 50, room: 'living', pct: 100 }); afterReward(50); }
    return render();
  }
  if (a === 'yt+') { St.addEvent({ k: 'yt', day: t, xp: 60, room: 'work', pct: 100 }); render(); afterReward(60); return; }
  if (a === 'yt-') { const ev = St.findEvents(e => e.k === 'yt' && St.monthId(e.day) === St.monthId(t)).pop(); if (ev) St.removeEvents(e => e.id === ev.id); return render(); }
  if (a === 'save') {
    const amt = Math.round(parseFloat($('#svAmt').value) * 10000);
    if (!amt) return toast('금액을 만 원 단위로 적어 주세요');
    const before = St.treeStage();
    st().savings.push({ day: t, amt, memo: $('#svMemo').value.trim() }); St.save();
    const had = St.findEvents(e => e.k === 'saving' && e.ref === St.monthId(t)).length;
    St.syncSavingReward(St.monthId(t));
    if (!had && St.findEvents(e => e.k === 'saving' && e.ref === St.monthId(t)).length) afterReward(100);
    if (St.treeStage() > before) setTimeout(() => toast('🌳 저축 나무가 자랐어요'), 500);
    return render();
  }
  if (a === 'kg') {
    const kg = parseFloat($('#kg').value);
    if (!kg) return toast('몸무게를 숫자로 적어 주세요');
    st().weights.push({ day: t, kg }); St.save();
    St.addEvent({ k: 'weight', ref: t, day: t, xp: D.MAIN_REWARD.weight, room: 'bed' });
    render(); afterReward(D.MAIN_REWARD.weight); return;
  }
  if (a === 'addOne') {
    const name = $('#oneName').value.trim(); if (!name) return;
    st().oneoffs.push({ id: 'o' + Date.now(), name, room: $('#oneRoom').value, due: $('#oneDue').value || '', done: false }); St.save(); return render();
  }
  if (a === 'petPick') return choosePet(false);
  if (a === 'vibe') { st().settings.vibe = !st().settings.vibe; St.save(); return render(); }
  if (a === 'pastePlans') { const t = prompt('받은 일정 글자를 통째로 붙여넣어 주세요'); if (t) importBackup(t.trim()); return; }
  if (a === 'login') { login().catch(e => toast(e.code === 'auth/popup-closed-by-user' ? '로그인을 취소했어요' : '로그인하지 못했어요')); return; }
  if (a === 'logout') { if (confirm('로그아웃할까요? 이 휴대폰 기록은 그대로 남아요')) logout().then(() => toast('로그아웃했어요')); return; }
  if (a === 'export') {
    // 휴대폰 공유 창으로 구글 드라이브·카톡 '나와의 채팅'에 바로 보낸다. 안 되면 파일로 저장
    const name = `갓생하우스-백업-${t}.json`, txt = JSON.stringify({ ...st(), lastBackup: t });
    const file = new File([txt], name, { type: 'application/json' });
    const done = () => { st().lastBackup = t; St.save(); render(); };
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      navigator.share({ files: [file], title: '갓생 하우스 백업' }).then(() => { done(); toast('백업을 보냈어요'); }, () => toast('백업을 보내지 않았어요'));
      return;
    }
    const link = document.createElement('a'); link.href = URL.createObjectURL(file); link.download = name; link.click();
    done(); toast('백업 파일을 저장했어요'); return;
  }
}
function celebrateQuest(q) {
  const extra = { job: '새 회사 사원증이 작업방에 생겼어요', move: '새 열쇠가 거실에 걸렸어요', jlpt: '합격증 액자가 작업방에 걸렸어요' }[q.id];
  modal(`<div class="big">${pix('trophy', 6)}</div><h2>${esc(q.name)} 달성!</h2><p class="muted">+500XP · ${extra}</p><p><button class="btn" data-close>최고예요</button></p>`);
}
function pixelize(file) {
  const img = new Image();
  img.onload = () => {
    const c = document.createElement('canvas'); c.width = 24; c.height = 18;
    const x = c.getContext('2d'); const r = Math.max(24 / img.width, 18 / img.height);
    x.drawImage(img, (24 - img.width * r) / 2, (18 - img.height * r) / 2, img.width * r, img.height * r);
    st().frames.push(c.toDataURL('image/png')); St.save(); toast('작업방 보드에 꽂았어요'); render();
  };
  img.src = URL.createObjectURL(file);
}
function importBackup(file) {
  (typeof file === 'string' ? Promise.resolve(file) : file.text()).then(txt => {
    try {
      const j = JSON.parse(txt);
      // 일정만 담긴 파일이면 지금 기록은 그대로 두고 일정만 합친다
      if (j.gshPlans) { const have = new Set(st().plans.map(p => p.id)); const add = j.gshPlans.filter(p => !have.has(p.id)); st().plans.push(...add); St.save(); toast(`일정 ${add.length}개를 합쳤어요`); return render(); }
      St.replaceState(j); toast('백업을 불러왔어요'); render();
    }
    catch (e) { toast('백업 파일을 읽지 못했어요'); }
  });
}

// 장소 그림 미리 받아 두기 (바뀔 때 빈 화면 안 보이게)
D.PLACES.forEach(p => [placeImg(p), p.night].filter(Boolean).forEach(u => { new Image().src = u; }));
// 내가 고친 일일 퀘스트가 있으면 기본 목록 대신 쓴다
// 12/10: 취침+릴스 X를 하나로 합치고 영양제 추가 (이미 퀘스트를 고친 사람도 한 번만 적용)
if (st().daily && !st().mig1210) {
  const d = st().daily.filter(q => q.id !== 'reels');
  const sl = d.find(q => q.id === 'sleep'); if (sl) Object.assign(sl, { name: '12시 전 폰 끄고 자기', short: '폰 끄고 취침' });
  if (!d.some(q => q.id === 'vitamin')) d.splice(Math.max(0, d.findIndex(q => q.id === 'water') + 1), 0, { ...D.DAILY.find(q => q.id === 'vitamin') });
  st().daily = d;
}
if (!st().mig1210) { st().mig1210 = true; St.save(); }
if (st().daily) D.DAILY.splice(0, D.DAILY.length, ...st().daily);
useMains();
room.build();
render();
checkTimer(); if (st().timer) openTimer();
initSync(kind => { if (kind === 'loaded') { toast('서버 기록을 불러왔어요'); setTimeout(() => location.reload(), 600); } else if (tab === 'settings') render(); });
// 저장 공간이 부족해도 크롬이 이 앱 기록을 임의로 지우지 않게 요청
navigator.storage?.persist?.();
if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js');
