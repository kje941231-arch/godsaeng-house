// 픽셀 아이콘: 글자 한 칸 = 픽셀 한 칸. 이모지 대신 이걸 쓴다.
const C = {
  k: '#2b2b2b', p: '#f7a8c8', P: '#e57aa8', w: '#ffffff', y: '#ffd76a', Y: '#f0b340', o: '#ff9a6b',
  g: '#8fd19e', G: '#5fae73', b: '#c49a7a', l: '#f7c6d6', L: '#e27fa5', s: '#bcd0f2', n: '#7d6cc0', d: '#c9c1c4', v: '#7ccf3a', D: '#8d8589',
};
const B = {
  home: ['....k....', '...kpk...', '..kpppk..', '.kpppppk.', 'kkpppppkk', '.kwwwwwk.', '.kwwkkwk.', '.kwwkkwk.', '.kkkkkkk.'],
  quest: ['.kkkkkkk.', '.kwwwwwk.', '.kwPwkwk.', '.kwwwwwk.', '.kwPwkwk.', '.kwwwwwk.', '.kwPwkwk.', '.kwwwwwk.', '.kkkkkkk.'],
  grow: ['.gg...gg.', 'gGgg.ggGg', '.ggg.ggg.', '...ggg...', '....g....', '..kkkkk..', '..kpppk..', '..kpppk..', '...kkk...'],
  gear: ['...kkk...', '.k.kwk.k.', '..kwwwk..', 'kkwwkwwkk', 'kwwk.kwwk', 'kkwwkwwkk', '..kwwwk..', '.k.kwk.k.', '...kkk...'],
  heart: ['.kk.kk.', 'kpwkppk', 'kppppPk', '.kppPk.', '..kPk..', '...k...'],
  heart0: ['.kk.kk.', 'kwwkwwk', 'kwwwwwk', '.kwwwk.', '..kwk..', '...k...'],
  fire: ['...o...', '..oo...', '.ooyo..', '.oyyoo.', 'ooyyyoo', 'oyywyyo', '.oyyyo.', '..ooo..'],
  coin: ['..kkk..', '.kyyyk.', 'kyywyYk', 'kyywyYk', 'kyywyYk', '.kYYYk.', '..kkk..'],
  ticket: ['kkkkkkkkk', 'kllwklllk', '.kllkllk.', 'kllwklllk', 'kkkkkkkkk'],
  moon: ['..yyy.', '.yyY..', 'yyY...', 'yyY...', 'yyY...', '.yyY..', '..yyy.'],
  star: ['...y...', '...y...', 'yyyyyyy', '.yyyyy.', '..yyy..', '.yy.yy.', 'y.....y'],
  broom: ['......k', '.....k.', '....k..', '...k...', '.yyy...', 'yYyYy..', 'yYyYy..'],
  video: ['kkkkkk...', 'kwwwwkk.k', 'kwwwwkkkk', 'kwwwwkk.k', 'kkkkkk...'],
  shoe: ['..kkk....', '..kwk....', '..kwkkkk.', '.kwwwwwwk', 'kppppppPk', 'kkkkkkkkk'],
  trophy: ['kkkkkkk', 'kyyyyYk', 'kyyyyYk', '.kyyYk.', '..kYk..', '..kYk..', '.kkkkk.'],
  check: ['......k', '.....kk', 'k...kk.', 'kk.kk..', '.kkk...', '..k....'],
  lock: ['..kkk..', '.k...k.', '.k...k.', 'kkkkkkk', 'klllllk', 'kllklLk', 'kkkkkkk'],
  run: ['...kk.', '...kk.', '.kkk..', 'k.kkk.', '..k..k', '.k.k..', 'k...k.'],
  close: ['k...k', '.k.k.', '..k..', '.k.k.', 'k...k'],
  sprout0: ['.....', '.g.g.', '..g..', '..g..'],
  owl: ['.k.....k.', 'kvk...kvk', 'kvvkkkvvk', 'kvwwvwwvk', 'kvwkvwkvk', 'kvwwywwvk', 'kvvvovvvk', '.kvvvvvk.', '..kkkkk..'],
  pill: ['.....kk.', '....kppk', '...kpppk', '..kwkpk.', '.kwwwk..', 'kwwwk...', 'kwwk....', '.kk.....'],
  drop: ['...k...', '..ksk..', '.kssk..', 'kssssk.', 'kswsssk', 'kswsssk', '.kssk.k', '..kkk..'],
  nophone: ['.kkkkk..', '.kwwwkP.', '.kwwwPk.', '.kwwPwk.', '.kwPwwk.', '.kPwwwk.', 'Pkkkkk..'],
  book: ['kkkk.kkkk', 'kppkkkwwk', 'kppkkwwwk', 'kppkkwwwk', 'kppkkwwwk', 'kkkkkkkkk'],
  spark: ['...p...', '...p...', '..pwp..', 'ppwwwpp', '..pwp..', '...p...', '...p...'],
  cal: ['.k...k.', 'kkkkkkk', 'kpppppk', 'kkkkkkk', 'kwkwkwk', 'kkkkkkk', 'kwkPkwk', 'kkkkkkk'],
  pin: ['.kkk.', 'kpppk', 'kpwpk', 'kpppk', '.kpk.', '..k..'],
  clock: ['..kkkkk..', '.kwwwwwk.', 'kwwwkwwwk', 'kwwwkwwwk', 'kwwwkkkwk', 'kwwwwwwwk', 'kwwwwwwwk', '.kwwwwwk.', '..kkkkk..'],
  dust: ['...dd.d..', '.ddDdddd.', 'ddDdddDdd', '.dddDddd.', '..d..dd..'],
  paper: ['..kkkk..', '.kwwwwk.', 'kwwkwwwk', 'kwwwwkwk', '.kwkwwk.', '..kkkk..'],
  can: ['.kkkk.', 'klllLk', 'kwwwwk', 'klllLk', 'klllLk', '.kkkk.'],
  sock: ['.kkk..', '.kpk..', '.kpk..', '.kppkk', 'kppppk', '.kkkk.'],
};
export function pix(name, scale = 2, cls = '') {
  const rows = B[name]; if (!rows) return '';
  const h = rows.length, w = rows[0].length; let r = '';
  rows.forEach((row, y) => [...row].forEach((ch, x) => { if (C[ch]) r += `<rect x="${x}" y="${y}" width="1" height="1" fill="${C[ch]}"/>`; }));
  return `<svg class="pix ${cls}" width="${w * scale}" height="${h * scale}" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges" aria-hidden="true">${r}</svg>`;
}
// CSS 배경용
export function pixUrl(name) {
  const rows = B[name], h = rows.length, w = rows[0].length; let r = '';
  rows.forEach((row, y) => [...row].forEach((ch, x) => { if (C[ch]) r += `<rect x='${x}' y='${y}' width='1' height='1' fill='${C[ch]}'/>`; }));
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${w} ${h}' shape-rendering='crispEdges'>${r}</svg>`)}")`;
}
