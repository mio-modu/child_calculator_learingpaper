/* 줄기가 전부 받침 없는 글자로 끝나는지 검사한다.
   받침이 있으면 '~시면 좋겠습니다' 가 비문이 된다 (읽시면 ✗). */
global.window = {};
require('/home/user/child_calculator_learingpaper/web/data/ch6-combos.js');
const src = require('fs').readFileSync('/home/user/child_calculator_learingpaper/web/data/ch6-combos.js', 'utf8');
const m = src.match(/var STEMS = \{[\s\S]*?\n  \};/);
const stems = [];
m[0].replace(/'([^']+)'/g, (_, s) => { stems.push(s); return _; });
let bad = [];
for (const s of stems) {
  const ch = s[s.length - 1];
  const code = ch.charCodeAt(0);
  if (code < 0xAC00 || code > 0xD7A3) { bad.push([s, '한글이 아님']); continue; }
  const jong = (code - 0xAC00) % 28;
  if (jong !== 0) bad.push([s, '받침 있음: ' + ch]);
}
console.log('줄기', stems.length, '개 검사');
if (bad.length) { bad.forEach(b => console.log('  ✗', b[0], '—', b[1])); process.exit(1); }
console.log('전부 받침 없이 끝남 — 네 어미가 모두 붙는다');
