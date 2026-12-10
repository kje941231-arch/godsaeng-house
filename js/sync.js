// 서버 자동 저장: 구글 로그인 → Firestore users/{내 uid} 문서 하나에 기록 전체를 저장
// 규칙상 내 계정으로 로그인한 나만 읽고 쓸 수 있다. Firebase는 로그인했을 때만 불러온다.
import * as St from './state.js';

const CFG = {
  apiKey: 'AIzaSyCkYgNhey6jiKejdawxg1hufCj0tyEVdjM', // Firebase 웹 키는 공개용. 보호는 Firestore 규칙이 한다 harness-kit:allow-secret
  authDomain: 'godsaeng-house.firebaseapp.com',
  projectId: 'godsaeng-house',
  storageBucket: 'godsaeng-house.firebasestorage.app',
  messagingSenderId: '718427623853',
  appId: '1:718427623853:web:b7777ca7974490eb2b9124',
};
const SDK = 'https://www.gstatic.com/firebasejs/13.5.0/';
const META = 'gsh-sync'; // { uid, at }: 서버와 마지막으로 맞춘 시각

export const sync = { user: null, at: 0, err: '' };
let fb = null, onChange = () => {}, timer = null, quiet = false, listening = false;

const meta = () => { try { return JSON.parse(localStorage.getItem(META)) || {}; } catch (e) { return {}; } };
const setMeta = (uid, at) => { localStorage.setItem(META, JSON.stringify({ uid, at })); sync.at = at; };

async function sdk() {
  if (fb) return fb;
  const [a, au, fs] = await Promise.all(['app', 'auth', 'firestore'].map(m => import(`${SDK}firebase-${m}.js`)));
  const app = a.initializeApp(CFG);
  fb = { au, fs, auth: au.getAuth(app), db: fs.getFirestore(app) };
  return fb;
}
const ref = () => fb.fs.doc(fb.db, 'users', sync.user.uid);

async function listen() {
  if (listening) return; listening = true;
  const f = await sdk();
  f.au.onAuthStateChanged(f.auth, async u => {
    sync.user = u;
    if (u) await pull(); else localStorage.removeItem(META);
    onChange();
  });
}

export function initSync(cb) {
  onChange = cb; sync.at = meta().at || 0;
  St.onSave(() => { if (!quiet && sync.user) { clearTimeout(timer); timer = setTimeout(push, 2000); } });
  window.addEventListener('online', () => sync.user && pull());
  document.addEventListener('visibilitychange', () => {
    if (!sync.user) return;
    if (document.hidden) { if (timer) { clearTimeout(timer); push(); } } else pull();
  });
  if (meta().uid) listen().catch(() => {});
}

export async function login() {
  await listen(); const f = await sdk();
  await f.au.signInWithPopup(f.auth, new f.au.GoogleAuthProvider());
}
export async function logout() { const f = await sdk(); await f.au.signOut(f.auth); onChange(); }

async function push() {
  timer = null; if (!sync.user) return;
  try {
    const at = Date.now();
    await fb.fs.setDoc(ref(), { data: JSON.stringify(St.S), at });
    setMeta(sync.user.uid, at); sync.err = '';
  } catch (e) { sync.err = '서버에 저장하지 못했어요. 인터넷이 되면 다시 저장해요'; }
  onChange();
}

// 서버가 더 새로우면(다른 휴대폰에서 저장) 받아오고, 이 휴대폰이 더 새로우면 올린다
async function pull() {
  try {
    const snap = await fb.fs.getDoc(ref());
    const m = meta(), uid = sync.user.uid;
    if (!snap.exists()) return push();
    const r = snap.data();
    if (m.uid === uid && r.at <= m.at) { if (St.savedAt() > m.at) push(); return; }
    const empty = !St.S.events.length && !St.S.plans.length;
    let take = m.uid === uid || empty;
    if (!take) {
      take = confirm(`서버에 저장된 기록(${new Date(r.at).toLocaleString('ko-KR')})을 불러올까요?\n이 휴대폰 기록은 서버 기록으로 바뀌어요.`);
      if (!take) {
        if (confirm('그럼 이 휴대폰 기록을 서버에 저장할까요?\n서버 기록은 이 휴대폰 기록으로 바뀌어요.')) return push();
        return logout();
      }
    }
    quiet = true; St.replaceState(JSON.parse(r.data)); quiet = false;
    setMeta(uid, r.at); sync.err = '';
    onChange('loaded');
  } catch (e) { sync.err = '서버에 연결하지 못했어요'; onChange(); }
}
