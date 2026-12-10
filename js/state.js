// 저장, 날짜, 계산. 모든 점수는 기록(events)에서 계산해서 체크를 취소하면 자동으로 되돌아간다.
import {
  XP_PER_LV, DIFF, DAILY, DAILY_GOAL, STAT_ROOMS, MAIN, MAIN_REWARD, SAVING, SHOP, ONEOFF_DEFAULT,
} from './data.js';

const KEY = 'godsaeng-house-v1';

// ---------- 날짜 (새벽 4시에 하루가 넘어간다) ----------
const pad = n => String(n).padStart(2, '0');
export const fmt = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return fmt(d); };
export const today = () => fmt(new Date(Date.now() - 4 * 3600 * 1000));
export const yesterday = () => addDays(today(), -1);
export const weekId = s => { const d = parse(s); const dow = (d.getDay() + 6) % 7; d.setDate(d.getDate() - dow); return fmt(d); };
export const monthId = s => s.slice(0, 7);
export const dayDiff = (a, b) => Math.round((parse(b) - parse(a)) / 86400000);

// ---------- 저장 ----------
function fresh() {
  return {
    v: 1, start: today(), events: [], spent: 0, owned: [], equip: {}, pet: null, pets: [],
    outfit: '00_기본', plans: [], restDays: [], savings: [], weights: [], main: {}, frames: [],
    oneoffs: ONEOFF_DEFAULT.map(o => ({ ...o, done: false })),
    settings: { vibe: true }, lastBackup: null, seenLv: 1, seenRoomLv: {},
  };
}
export let S = load();
function load() {
  try { const raw = localStorage.getItem(KEY); if (raw) return { ...fresh(), ...JSON.parse(raw) }; } catch (e) { /* 손상되면 새로 시작 */ }
  return fresh();
}
// 저장할 때마다 서버 자동 저장(sync.js)에 알린다
let saveHook = null;
export const onSave = fn => { saveHook = fn; };
export const savedAt = () => +localStorage.getItem(KEY + '-at') || 0;
export function save() { localStorage.setItem(KEY, JSON.stringify(S)); localStorage.setItem(KEY + '-at', Date.now()); if (saveHook) saveHook(); }
export function replaceState(obj) { S = { ...fresh(), ...obj }; save(); }

// ---------- 기록 ----------
let seq = Date.now();
export function addEvent(e) {
  const ev = { id: ++seq, at: Date.now(), coin: Math.floor((e.xp || 0) / 2), pct: 0, ...e };
  S.events.push(ev); save(); return ev;
}
export function removeEvents(pred) { S.events = S.events.filter(e => !pred(e)); save(); }
export const findEvents = pred => S.events.filter(pred);

// 일일 퀘스트 체크
export function isDailyDone(day, qid) { return S.events.some(e => e.k === 'daily' && e.day === day && e.ref === qid); }
export function toggleDaily(day, qid) {
  if (isDailyDone(day, qid)) { removeEvents(e => e.k === 'daily' && e.day === day && e.ref === qid); return false; }
  const q = DAILY.find(d => d.id === qid);
  const n = DAILY.filter(d => d.room === q.room).length;
  addEvent({ k: 'daily', ref: qid, day, xp: DIFF[q.diff].xp, coin: DIFF[q.diff].coin, room: q.room, pct: 100 / n });
  return true;
}
export const dailyCount = day => new Set(S.events.filter(e => e.k === 'daily' && e.day === day).map(e => e.ref)).size;

// ---------- 합계 ----------
export const totalXp = () => S.events.reduce((a, e) => a + (e.xp || 0), 0);
export const coins = () => S.events.reduce((a, e) => a + (e.coin || 0), 0) - S.spent;
export const level = (xp = totalXp()) => Math.floor(xp / XP_PER_LV) + 1;
export const lvProgress = (xp = totalXp()) => (xp % XP_PER_LV) / XP_PER_LV;

// 방 레벨: 하루 달성률(%)을 더해 2,000%마다 1레벨. 운동은 하루 한 번만 100%.
export function roomPct(room) {
  let sum = 0; const exDays = new Set();
  for (const e of S.events) {
    if (e.room !== room) continue;
    if (e.k === 'ex') { if (!exDays.has(e.day)) { exDays.add(e.day); sum += 100; } continue; }
    sum += e.pct || 0;
  }
  return sum;
}
export const roomLevel = room => Math.floor(roomPct(room) / 2000) + 1;
export const roomProgress = room => (roomPct(room) % 2000) / 2000;

// ---------- 연속 기록과 휴식권 ----------
// 시작일부터 하루씩 걸어가며 계산한다. 어제와 오늘은 아직 체크할 수 있어서 끊지 않는다.
export function streakInfo() {
  const t = today(), y = yesterday();
  let streak = 0, held = 0, earnedTotal = 0, best = 0;
  const rest = new Set(S.restDays);
  for (let d = S.start; d <= t; d = addDays(d, 1)) {
    const ok = dailyCount(d) >= DAILY_GOAL;
    if (ok) {
      streak++; best = Math.max(best, streak);
      if (streak % 7 === 0) { earnedTotal++; held = Math.min(3, held + 1); }
    } else if (rest.has(d)) {
      held = Math.max(0, held - 1);
    } else if (d !== t && d !== y) {
      streak = 0;
    }
  }
  const yMissed = y >= S.start && dailyCount(y) < DAILY_GOAL && !rest.has(y);
  return { streak, best, tickets: held, canRestYesterday: yMissed && held > 0 && streak > 0 };
}
export function useRestTicket() {
  const y = yesterday();
  if (!S.restDays.includes(y)) S.restDays.push(y);
  save();
}

// ---------- 메인 퀘스트 ----------
export function mainState(qid) {
  if (!S.main[qid]) S.main[qid] = { steps: {}, done: false };
  return S.main[qid];
}
export function stepState(qid, sid) {
  const m = mainState(qid);
  if (!m.steps[sid]) {
    const def = MAIN.find(q => q.id === qid).steps.find(s => s.id === sid);
    m.steps[sid] = { checks: {}, count: 0, attempts: 0, done: false, due: def.due || '' };
  }
  return m.steps[sid];
}
export function stepUnlocked(q, step) {
  if (!step.final) return true;
  return q.steps.filter(s => !s.final).every(s => stepState(q.id, s.id).done);
}
export function nearestDue() {
  let best = null;
  for (const q of MAIN) {
    if (mainState(q.id).done) continue;
    for (const s of q.steps) {
      const st = stepState(q.id, s.id);
      if (st.done || !st.due) continue;
      if (!best || st.due < best.due) best = { quest: q, step: s, due: st.due };
    }
  }
  return best;
}

// ---------- 저축 ----------
export const savedTotal = () => S.savings.reduce((a, s) => a + s.amt, 0);
export const savedInMonth = m => S.savings.filter(s => monthId(s.day) === m).reduce((a, s) => a + s.amt, 0);
export function syncSavingReward(m) {
  const has = S.events.some(e => e.k === 'saving' && e.ref === m);
  const ok = savedInMonth(m) >= SAVING.target;
  if (ok && !has) addEvent({ k: 'saving', ref: m, day: today(), xp: SAVING.xp, room: SAVING.room, pct: 100 });
  if (!ok && has) removeEvents(e => e.k === 'saving' && e.ref === m);
}
export const treeStage = () => Math.min(6, Math.floor(savedTotal() / 2000000));

// ---------- 상점 ----------
export const owns = id => S.owned.includes(id);
export function buy(item) {
  if (owns(item.id) || level() < item.lv || coins() < item.price) return false;
  S.owned.push(item.id); S.spent += item.price;
  if (item.kind === 'acc') S.equip[item.slot] = item.id;
  save(); return true;
}
export const unlockedAt = lv => SHOP.filter(s => s.lv === lv);

// 업적 소품
export function trophies() {
  const t = [];
  for (const q of MAIN) if (mainState(q.id).done) t.push(q.trophy);
  if (S.events.some(e => e.k === 'yt')) t.push('camera');
  if (S.weights.some(w => w.kg <= 52)) t.push('shoes');
  return t;
}

// 오늘의 일본어 단어
export function wordOfDay(words) {
  const n = dayDiff('2026-01-01', today());
  return words[((n % words.length) + words.length) % words.length];
}

// ---------- 오늘의 핵심 ----------
// 고르는 기준: 손 놓은 날이 길수록, 마감이 가까울수록 위로. 하루 동안은 고정(바꾸기 버튼으로만 바뀜).
import { FOCUS, FOCUS_MIN, FOCUS_XP } from './data.js';
function focusLastDay(f) {
  const ks = f.kind === 'ex' ? ['ex'] : f.id === 'yt' ? ['focus', 'yt'] : ['focus'];
  let last = null;
  for (const e of S.events) if (ks.includes(e.k) && (e.k !== 'focus' || e.ref === f.id) && (!last || e.day > last)) last = e.day;
  return last;
}
export function focusDue(f) {
  if (f.due) return f.due;
  if (f.quest) { const n = nearestDueOf(f.quest); if (n) return n; }
  const t = parse(today()); return fmt(new Date(t.getFullYear(), t.getMonth() + 1, 0));
}
function nearestDueOf(qid) {
  const q = MAIN.find(x => x.id === qid); let best = null;
  for (const s of q.steps) { const st = stepState(q.id, s.id); if (!st.done && st.due && (!best || st.due < best)) best = st.due; }
  return best;
}
export function focusScore(f) {
  const last = focusLastDay(f), t = today();
  const gap = last ? Math.min(14, dayDiff(last, t)) : 7;
  const left = Math.max(1, dayDiff(t, focusDue(f)));
  return gap * 10 + 300 / left;
}
export function focusToday() {
  const t = today();
  if (!S.focus || S.focus.day !== t || !FOCUS.find(f => f.id === S.focus.id)) {
    const best = [...FOCUS].sort((a, b) => focusScore(b) - focusScore(a))[0];
    S.focus = { day: t, id: best.id }; save();
  }
  return FOCUS.find(f => f.id === S.focus.id);
}
export function focusNext() {
  const order = [...FOCUS].sort((a, b) => focusScore(b) - focusScore(a));
  const i = order.findIndex(f => f.id === focusToday().id);
  S.focus = { day: today(), id: order[(i + 1) % order.length].id }; save();
}
export const focusDoneToday = f => S.events.some(e => e.day === today() && (f.kind === 'ex' ? e.k === 'ex' : e.k === 'focus' && e.ref === f.id));
export const focusCount = (f, day = today()) => S.events.filter(e => e.k === 'focus' && e.ref === f.id && e.day === day).length;
export const focusGap = f => { const l = focusLastDay(f); return l ? dayDiff(l, today()) : null; };
// 내일의 핵심 미리보기 (오늘 한 걸 반영한 점수로)
export function focusTomorrow() { return [...FOCUS].filter(f => f.id !== focusToday().id || !focusDoneToday(f)).sort((a, b) => focusScore(b) - focusScore(a))[0]; }

// 25분 타이머: 끝나는 시각을 저장해서 앱을 닫았다 열어도 이어진다
export function timerStart(id) { S.timer = { id, end: Date.now() + FOCUS_MIN * 60000, day: today() }; save(); }
export function timerStop() { S.timer = null; save(); }
export function timerFinish() {
  const t = S.timer; if (!t) return null;
  S.timer = null;
  const f = FOCUS.find(x => x.id === t.id);
  addEvent({ k: 'focus', ref: t.id, day: t.day, xp: FOCUS_XP, room: f.room, pct: 25 });
  return f;
}

// ---------- 페이스: 마감 대비 진도가 늦은가 ----------
export function paceOf(qid) {
  const q = MAIN.find(x => x.id === qid); const t = today();
  for (const s of q.steps) {
    const st = stepState(q.id, s.id);
    if (st.done || !st.due || !s.checks) continue;
    const left = dayDiff(t, st.due), span = Math.max(1, dayDiff(S.start, st.due));
    const need = 1 - Math.max(0, left) / span;               // 지금쯤 끝냈어야 할 비율
    const have = Object.keys(st.checks).length / s.checks.length;
    return { step: s, due: st.due, left, need, have, late: left <= 30 && have + 0.2 < need };
  }
  return null;
}

// ---------- 어질러짐: 어제까지 연속으로 못 채운 날 수 (오늘 채우면 0) ----------
export function messLevel() {
  const t = today();
  if (dailyCount(t) >= DAILY_GOAL) return 0;
  let n = 0;
  for (let d = yesterday(); d >= S.start && n < 3; d = addDays(d, -1)) {
    if (dailyCount(d) >= DAILY_GOAL || S.restDays.includes(d)) break;
    n++;
  }
  return n;
}

// ---------- 오늘 하트: 오늘(새벽 4시 기준) 한 일로 채워지고 새벽 4시에 빈다 ----------
import { HEART_GOAL } from './data.js';
const dayOfMs = ms => fmt(new Date(ms - 4 * 3600 * 1000));
const PTS = { ex: 2, focus: 2, check: 1, attempt: 1, weekly: 2, yt: 2, saving: 2, oneoff: 1, step: 0, quest: 0 };
export function markDressed() { const t = today(); const a = (S.dressDays || (S.dressDay ? [S.dressDay] : [])).filter(d => d !== t).slice(-13); S.dressDays = [...a, t]; delete S.dressDay; }
export function todayHearts() { // 이름은 그대로, 이번 주(월요일 새벽 4시부터) 한 일로 채워진다
  const t = today(), wk = weekId(t), pts = { bed: 0, work: 0, powder: 0, living: 0 };
  const inWeek = d => d <= t && weekId(d) === wk;
  for (const e of S.events) {
    const d = e.day || dayOfMs(e.at); if (!inWeek(d) || !(e.room in pts)) continue;
    pts[e.room] += e.k === 'daily' ? ({ easy: 1, normal: 2, hard: 3 }[DAILY.find(q => q.id === e.ref)?.diff] || 1) : (PTS[e.k] ?? 1);
  }
  if (S.savings.some(v => inWeek(v.day))) pts.living += 2;
  pts.powder += (S.dressDays || (S.dressDay ? [S.dressDay] : [])).filter(inWeek).length; // 옷 갈아입은 날마다 매력 1점
  const out = {}; for (const k in pts) out[k] = Math.min(5, Math.round(pts[k] / HEART_GOAL[k] * 5));
  return out;
}

// ---------- 약속 (일정 탭) ----------
export const plansOn = day => (S.plans || []).filter(p => p.day <= day && day <= (p.end || p.day)).sort((a, b) => (a.time || '99').localeCompare(b.time || '99'));
export function addPlan(p) { S.plans = S.plans || []; S.plans.push({ id: Date.now(), ...p }); save(); }
export function removePlan(id) { S.plans = (S.plans || []).filter(p => p.id !== id); save(); }
// 목표 마감: 메인 퀘스트 단계 날짜 + JLPT 시험일
export function goalsOn(day) {
  const out = [];
  for (const q of MAIN) for (const s of q.steps) { const st = stepState(q.id, s.id); if (!st.done && st.due === day) out.push(`${q.name} · ${s.name}`); }
  return out;
}
export function movePlan(id, newDay) {
  const p = (S.plans || []).find(x => x.id === id); if (!p) return;
  if (p.end) p.end = addDays(newDay, dayDiff(p.day, p.end));
  p.day = newDay; save();
}
