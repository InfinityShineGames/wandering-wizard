// 작은 개울을 여는 쪽. 엔진은 한 번에 한 땅만 읽으므로, 하늘섬과 다른 틀에서 연다
import { Sky } from './sky/ui.js';
const root = document.documentElement, up = parent !== window, tell = (k) => (up ? parent.postMessage({ river: k }, '*') : k === 'close' && history.back());
addEventListener('message', (e) => { if (e.source !== parent || e.data?.river !== 'pads') return; ['--t', '--r', '--b', '--l'].forEach((k, i) => root.style.setProperty(k, e.data.v[i])); root.classList.toggle('canturn', !!e.data.turn); });
const k = new Sky(document.querySelector('#sky'), () => tell('close')); k.turn = () => tell('turn'); if (new URLSearchParams(location.search).has('test')) { k.manual = true; window.K = k; } tell('up'); await k.open(); tell('open');
