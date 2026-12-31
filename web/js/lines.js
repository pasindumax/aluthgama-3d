// What people say aloud. A spoken line is a list of phrases; tools/speak.py records every phrase of all() in a man's and a woman's voice.
import { TALK, INFO, NAMES } from './info.js';
// [recording, speed]: a little slower and deeper for older people, a little quicker for younger ones
export const VOICE = { monk: ['m', .93], sarong: ['m', .96], thobe: ['m', 1], shirt: ['m', 1.06], saree: ['f', 1], abaya: ['f', .96], dress: ['f', 1.08] };
// small talk in the street
export const STREET = ['ආයුබෝවන්! කොහෙද යන්නේ?', 'අද හරිම රස්නෙයි නේද?', 'තේ එකක් බොමුද?', 'හෙට පොළට යනවද?', 'කෝච්චිය තාම ආවේ නෑ.', 'අද ගෙදරට මාළු ගෙනියන්න ඕනේ.', 'හවසට වෙරළ පැත්තේ යමුද?', 'ළමයි ඉස්කෝලේ ඇරිලා ආවද?', 'වැස්සක් එන පාටයි.', 'අද පාරේ වාහන වැඩියි.', 'පරිස්සමින් යන්න!', 'කොහොමද, සැප සනීප කොහොමද?', 'ඉක්මනට යමු, පරක්කු වෙනවා.', 'තැඹිලි ගෙඩියක් බොමුද?', 'බෙන්තොට පාලම ළඟ හරිම ලස්සනයි.', 'මේ දවස්වල සංචාරකයෝ ගොඩක් එනවා.', 'හරි හරි, පස්සේ කතා කරමු.', 'බස් එක එනකම් ඉන්නවා.'];
export const BYE = 'පරිස්සමින් ගිහින් එන්න!', WAY = 'පාර සිතියමේ රතු ඉරෙන් තියෙනවා.', JOB = { go: 'යමු!', slow: 'අයියෝ, හිමින් යන්න!', oh: 'අම්මෝ!', thanks: 'බොහොම ස්තූතියි!', keep: 'බොහොම ස්තූතියි, ඉතුරු සල්ලි තියාගන්න!', late: 'පරක්කුයි.' };
export const HIT = ['අම්මෝ!', 'අයියෝ! බලලා එළවන්න!', 'හිමින් යන්න අනේ!'];
// only roads whose Sinhala name is clear; the others are shown but not read
const ROAD = { 'Galle Road': 'ගාලු පාර', 'Old Galle Road': 'පරණ ගාලු පාර', 'Elpitiya Road': 'ඇල්පිටිය පාර', 'Matugama Road': 'මතුගම පාර', 'Jeelani Road': 'ජීලානි පාර', 'Kande Vihara Road': 'කන්දේ විහාරය පාර', 'Station Road': 'ස්ටේෂන් පාර', 'Hospital Road': 'රෝහල පාර', 'Beach Road': 'බීච් පාර', 'Kalawila Road': 'කලවිල පාර', 'Zahira college road': 'සහිරා විද්‍යාලය පාර', 'Fatha Hajiar Mawatha': 'ෆාතා හජියාර් මාවත' };
const ALOUD = { slbuild: 'එස් එල් බිල්ඩ් ත්‍රී ඩී ප්‍රින්ටින්' }, name = id => ALOUD[id] || INFO[id].si.split(' · ')[0];
const H = ['', 'එකසිය', 'දෙසිය', 'තුන්සිය', 'හාරසිය', 'පන්සිය', 'හයසිය', 'හත්සිය', 'අටසිය', 'නවසිය'], C = ['', 'සීයක්', 'දෙසීයක්', 'තුන්සීයක්', 'හාරසීයක්', 'පන්සීයක්', 'හයසීයක්', 'හත්සීයක්', 'අටසීයක්', 'නවසීයක්'], K = ['', 'එක', 'දෙක', 'තුන', 'හතර', 'පහ', 'හය', 'හත', 'අට', 'නවය', 'දහය'];
const metres = m => `මීටර් ${m % 100 ? `${H[m / 100 | 0]} පනහක්` : C[m / 100]} විතර,`.replace('  ', ' '), kilos = k => `කිලෝමීටර් ${K[k | 0]}${k % 1 ? 'හමාරක්' : 'ක්'} විතර,`;
// distance the way people say it: 50 m steps, then half kilometres
export const steps = d => d < 950 ? { m: Math.max(50, Math.round(d / 50) * 50) } : { k: Math.min(10, Math.max(1, Math.round(d / 500) / 2)) };
export const far = d => { const s = steps(d); return s.m ? metres(s.m) : kilos(s.k); }, toward = i => NAMES[i].split('|')[0] + '.';
export const here = id => `මේ තමයි ${name(id)}.`, closest = id => `ළඟම තියෙන්නේ ${name(id)},`, visit = id => `${name(id)} බලන්න යන්න,`, road = n => ROAD[n] ? `මේ ${ROAD[n]}.` : null;
export function all() { const L = [...Object.values(TALK).flat().map(t => t[0]), ...STREET, BYE, WAY, ...Object.values(JOB), ...HIT, ...Object.keys(ROAD).map(road), ...NAMES.map((_, i) => toward(i))]; for (let m = 50; m <= 950; m += 50) L.push(metres(m)); for (let k = 1; k <= 10; k += .5) L.push(kilos(k)); for (const id in INFO) L.push(here(id), closest(id), visit(id)); return [...new Set(L)]; }
