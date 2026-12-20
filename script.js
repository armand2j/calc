const $ = id => document.getElementById(id);
const KEY = 'calc-force-v1';
let cfg = { armed: true, mode: 'date', fmt: 'DDMMHHmm', clock: '24', offset: 0, fixed: '' };
try { Object.assign(cfg, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch (e) { } };

let disp = '0', acc = null, op = null, fresh = true, hadOp = false;

function forceNumber() {
  if (cfg.mode === 'fixed') return (cfg.fixed || '').replace(/\D/g, '') || '0';
  const d = new Date(Date.now() + cfg.offset * 60000);
  const p = n => String(n).padStart(2, '0');
  let h = d.getHours();
  if (cfg.clock === '12') h = h % 12 || 12;
  const parts = { DD: p(d.getDate()), MM: p(d.getMonth() + 1), YYYY: String(d.getFullYear()), HH: p(h), mm: p(d.getMinutes()) };
  return cfg.fmt.replace(/YYYY|DD|MM|HH|mm/g, t => parts[t]);
}

function fmt(s) {
  if (s === 'Error') return s;
  let neg = s.startsWith('-'); if (neg) s = s.slice(1);
  let [i, f] = s.split('.');
  i = i.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return (neg ? '-' : '') + i + (f !== undefined ? '.' + f : '');
}
function numToStr(n) {
  if (!isFinite(n)) return 'Error';
  if (Math.abs(n) >= 1e9 || (n !== 0 && Math.abs(n) < 1e-8)) return n.toExponential(5).replace(/\.?0+e/, 'e').replace('e+', 'e');
  return String(parseFloat(n.toPrecision(9)));
}
function render() {
  const el = $('calculator-display'), t = fmt(disp);
  el.textContent = t;
  let size = 84; el.style.fontSize = size + 'px';
  const max = el.clientWidth - 20;
  while (el.scrollWidth > el.clientWidth && size > 30) { size -= 4; el.style.fontSize = size + 'px'; }
  document.querySelectorAll('#calculator-keys .operator-key').forEach(b => b.classList.toggle('selected', fresh && op === b.dataset.key));
}
function calc(a, b, o) {
  return o === '+' ? a + b : o === '-' ? a - b : o === '*' ? a * b : b === 0 ? NaN : a / b;
}
function press(k) {
  if (disp === 'Error' && k !== 'clear') { disp = '0'; acc = null; op = null; fresh = true; hadOp = false; }
  if (/^\d$/.test(k) || k === '.') {
    if (fresh) { disp = k === '.' ? '0.' : k; fresh = false; }
    else if (k === '.') { if (!disp.includes('.')) disp += '.'; }
    else if (disp.replace(/\D/g, '').length < 9) disp = disp === '0' ? k : disp === '-0' ? '-' + k : disp + k;
  } else if (k === 'clear') { disp = '0'; acc = null; op = null; fresh = true; hadOp = false; }
  else if (k === 'delete') { if (!fresh) { disp = disp.slice(0, -1); if (disp === '' || disp === '-') disp = '0'; } }
  else if (k === 'negate') { disp = disp.startsWith('-') ? disp.slice(1) : '-' + disp; }
  else if (k === 'percent') { disp = numToStr(parseFloat(disp) / 100); fresh = true; }
  else if (k === '=') {
    if (cfg.armed && hadOp) { disp = String(parseInt(forceNumber(), 10) || 0); }
    else if (op !== null) { disp = numToStr(calc(acc, parseFloat(disp), op)); }
    acc = null; op = null; fresh = true; hadOp = false;
  } else {
    if (op !== null && !fresh) disp = numToStr(calc(acc, parseFloat(disp), op));
    acc = parseFloat(disp); op = k; fresh = true; hadOp = true;
  }
  render();
}
$('calculator-keys').addEventListener('pointerdown', e => {
  const b = e.target.closest('button'); if (b) { e.preventDefault(); press(b.dataset.key); }
});

/* hidden settings: three quick taps on the display */
let taps = 0, tapTimer;
$('calculator-display').addEventListener('pointerdown', () => {
  taps++; clearTimeout(tapTimer);
  if (taps >= 3) { taps = 0; openSet(); } else tapTimer = setTimeout(() => taps = 0, 600);
});
function syncSet() {
  $('date-options').style.display = cfg.mode === 'date' ? '' : 'none';
  $('fixed-options').style.display = cfg.mode === 'fixed' ? '' : 'none';
  $('settings-preview').innerHTML = cfg.armed ? 'The display will show <b>' + fmt(String(parseInt(forceNumber(), 10) || 0)) + '</b>' : 'Force is off: the calculator gives real answers.';
}
function openSet() {
  $('force-enabled').checked = cfg.armed; $('force-mode').value = cfg.mode; $('date-format').value = cfg.fmt;
  $('clock-format').value = cfg.clock; $('minute-offset').value = String(cfg.offset); $('fixed-number').value = cfg.fixed;
  syncSet(); $('settings').classList.add('open');
}
$('settings').addEventListener('input', () => {
  cfg.armed = $('force-enabled').checked; cfg.mode = $('force-mode').value; cfg.fmt = $('date-format').value;
  cfg.clock = $('clock-format').value; cfg.offset = +$('minute-offset').value;
  cfg.fixed = $('fixed-number').value.replace(/\D/g, '').slice(0, 9);
  save(); syncSet();
});
$('settings-done').addEventListener('click', () => $('settings').classList.remove('open'));
/* iOS Home Screen mode reports a viewport shorter than the screen (by the status bar height),
   which leaves an empty strip at the bottom. Stretch the page to the real screen height. */
function fit() {
  const standalone = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  const portrait = innerHeight > innerWidth;
  const h = standalone && portrait ? Math.max(innerHeight, screen.height) + 'px' : '';
  document.documentElement.style.height = document.body.style.height = $('calculator').style.height = h;
}
addEventListener('resize', () => { fit(); render(); });
fit();
render();
