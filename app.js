const KEY = 'tb_mazimbu_2027';
let DB = JSON.parse(localStorage.getItem(KEY) || 'null') || cloneDefault();
if (!DB.payroll) DB.payroll = [];
if (!DB.audit) DB.audit = [];
if (!DB.ownerPin) DB.ownerPin = '2026';
let TAB = 'rooms', OWNER = false, SW = false, MSG = '';
const saveDB = () => localStorage.setItem(KEY, JSON.stringify(DB));
const today = () => new Date().toISOString().slice(0, 10);

function go(t) {
  TAB = t; MSG = '';
  document.querySelectorAll('#nav button').forEach(b => b.classList.toggle('active', b.dataset.t === t));
  render();
}
function toggleOwner() {
  if (OWNER) { OWNER = false; MSG = 'Switched to Staff mode.'; render(); return; }
  const pin = prompt('Enter Proprietor PIN (Default: 2026):');
  if (pin === DB.ownerPin) { OWNER = true; MSG = 'Proprietor Mode Unlocked.'; }
  else if (pin !== null) { MSG = 'Invalid PIN.'; }
  render();
}
function handleRoom(n) {
  const rm = DB.rooms.find(x => x.n === n); if (!rm) return;
  try {
    if (rm.s === 'vacant') {
      const g = prompt(`Guest name for Room ${n} (TZS ${rm.r.toLocaleString()}/night):`, 'Walk-in Guest');
      if (g === null) return;
      const nights = prompt('Number of nights (1-60):', '1');
      if (nights === null) return;
      const pay = confirm('Paid via Lipa Namba? (OK = Lipa Namba, Cancel = Cash)') ? 'Lipa' : 'Cash';
      MSG = `Checked in Room ${n} · TZS ${checkInRoom(DB, n, g, Number(nights), pay, today()).toLocaleString()}`;
    } else if (confirm(`Check out Room ${n} (${rm.g})?`)) {
      checkOutRoom(DB, n); MSG = `Checked out Room ${n}`;
    }
    saveDB();
  } catch (e) { MSG = 'Error: ' + e.message; }
  render();
}
function handleDrink(id, q) { try { sellDrinkItem(DB, id, q, today()); saveDB(); MSG = 'Sale recorded.'; } catch (e) { MSG = 'Error: ' + e.message; } render(); }
function restock(id, add) { const d = DB.drinks.find(x => x.id === id); if (d) { d.qty += add; addAudit(DB, OWNER ? 'PROPRIETOR' : 'STAFF', 'RESTOCK', `${d.name} +${add}`); saveDB(); render(); } }
function addExpense() {
  const note = prompt('Expense description:'); if (!note) return;
  const amt = Number(prompt('Amount in TZS:', '0') || 0); if (amt <= 0) return;
  DB.tx.unshift({ id: Date.now(), d: today(), type: 'out', cat: 'Expense', amt, pay: 'Cash', note: note.trim() });
  addAudit(DB, OWNER ? 'PROPRIETOR' : 'STAFF', 'EXPENSE', `${note.trim()} TZS ${amt}`); saveDB(); render();
}
function runPayroll() {
  try {
    const s = document.getElementById('payStaff').value, m = document.getElementById('payMonth').value, a = document.getElementById('payAmt').value;
    recordPayroll(DB, OWNER, s, m, a, today()); saveDB(); MSG = `Payroll recorded for ${s} (${m})`;
  } catch (e) { MSG = 'Error: ' + e.message; }
  render();
}
function exportBackup() {
  if (!OWNER) { MSG = 'Unlock Proprietor Mode to export backup.'; render(); return; }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(DB, null, 2)], { type: 'application/json' }));
  a.download = `tbgh_backup_${today()}.json`; a.click();
  addAudit(DB, 'PROPRIETOR', 'EXPORT_BACKUP', a.download); saveDB();
}
function resetDemo() { if (OWNER && confirm('Reset all local records?')) { DB = cloneDefault(); saveDB(); MSG = 'Reset complete.'; render(); } }
function speak(t) { if ('speechSynthesis' in window) { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'en-GB'; speechSynthesis.speak(u); } }
function saveCfg() {
  if (!OWNER) { MSG = 'Unlock Proprietor Mode first.'; render(); return; }
  DB.lipa = document.getElementById('inLipa').value.trim() || DB.lipa;
  DB.savePct = Math.min(90, Math.max(5, Number(document.getElementById('inPct').value || 35)));
  addAudit(DB, 'PROPRIETOR', 'UPDATE_CONFIG', `Lipa=${DB.lipa}`); saveDB(); MSG = 'Settings saved.'; render();
}
function render() {
  document.getElementById('ownerBtn').textContent = OWNER ? (SW ? '🔓 Mmiliki' : '🔓 Proprietor') : (SW ? '🔒 Mhudumu' : '🔒 Staff Mode');
  document.getElementById('langBtn').textContent = SW ? 'EN' : 'SW';
  const td = today(), occ = DB.rooms.filter(r => r.s === 'occupied').length;
  const inc = DB.tx.filter(x => x.type === 'in' && x.d === td).reduce((s, x) => s + x.amt, 0);
  const exp = DB.tx.filter(x => x.type === 'out' && x.d === td).reduce((s, x) => s + x.amt, 0);
  const banner = MSG ? `<div class="card" style="background:#d1fae5;color:#065f46;font-weight:700;">${esc(MSG)}</div>` : '';
  const app = document.getElementById('app');

  if (TAB === 'rooms') {
    const cards = DB.rooms.map(r => `<div class="card" onclick="handleRoom(${r.n})" style="cursor:pointer;border-left:5px solid ${r.s === 'occupied' ? '#D4AF37' : '#1f7a4c'};margin:0;"><div style="display:flex;justify-content:space-between;"><b style="font-size:18px;">Room ${r.n}</b><span class="pill" style="background:${r.s === 'occupied' ? '#FDF3E7' : '#EBF2F8'};color:#0B1F3A;">${r.s.toUpperCase()}</span></div><div style="margin-top:6px;"><b>TZS ${r.r.toLocaleString()}</b>/night<br><small>${esc(r.g || 'Ready')}${r.nights ? ` (${r.nights}n)` : ''}</small></div></div>`).join('');
    app.innerHTML = banner + `<div class="card" style="background:#0B1F3A;color:#FAF8F5;"><b>${SW ? 'Vyumba' : 'Occupancy'}: ${occ}/${DB.rooms.length}</b></div><div class="grid2">${cards}</div>`;
  } else if (TAB === 'drinks') {
    const rows = DB.drinks.map(d => `<div class="card" style="display:flex;justify-content:space-between;align-items:center;"><div><b>${esc(d.name)}</b><br><small>Stock: <b style="color:${d.qty <= d.min ? '#b91c1c' : 'inherit'};">${d.qty}</b> (Min ${d.min}) ${d.price ? '· TZS ' + d.price.toLocaleString() : ''}</small></div><div style="display:flex;gap:6px;">${d.price ? `<button class="btn gold" onclick="handleDrink(${d.id},1)">-1</button>` : ''}<button class="btn" onclick="restock(${d.id},24)">+24</button></div></div>`).join('');
    app.innerHTML = banner + `<div class="card" style="background:#0B1F3A;color:#FAF8F5;"><b>🥤 Cold Beverages &amp; Supplies (Alcohol-Free)</b></div>` + rows;
  } else if (TAB === 'money') {
    const payBox = OWNER ? `<div class="card"><b>Staff Payroll</b><div class="grid3" style="margin:8px 0;"><input id="payStaff" placeholder="Name"><input id="payMonth" type="month" value="${td.slice(0, 7)}"><input id="payAmt" type="number" placeholder="TZS"></div><button class="btn block" onclick="runPayroll()">Save Salary</button></div>` : '';
    const txRows = DB.tx.slice(0, 12).map(t => `<div style="display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid #cbd5e1;"><span><b>${esc(t.cat)}</b> · ${esc(t.note)}</span><b>${t.type === 'in' ? '+' : '-'}${t.amt.toLocaleString()}</b></div>`).join('') || '<p>No entries yet.</p>';
    app.innerHTML = banner + `<div class="grid2"><div class="card"><small>INCOME</small><br><b style="font-size:18px;">TZS ${inc.toLocaleString()}</b></div><div class="card"><small>EXPENSES</small><br><b style="font-size:18px;color:#b91c1c;">TZS ${exp.toLocaleString()}</b></div></div><button class="btn gold block" style="margin-bottom:10px;" onclick="addExpense()">+ Record Expense</button>${payBox}<div class="card"><b>Activity</b>${txRows}</div>`;
  } else if (TAB === 'advisor') {
    const net = Math.max(0, inc - exp), save = Math.round(net * (DB.savePct / 100)), rsv = Math.round(net * 0.4), flt = Math.max(0, net - save - rsv);
    const low = DB.drinks.filter(d => d.qty <= d.min).map(d => ({ ...d, buy: Math.ceil(d.min * 1.6) - d.qty, est: (Math.ceil(d.min * 1.6) - d.qty) * d.cost }));
    const tot = low.reduce((s, x) => s + x.est, 0);
    const brief = `Mazimbu Guest House has ${occ} of 11 rooms occupied. Today income is ${inc.toLocaleString()} TZS. Recommended savings: ${save.toLocaleString()} TZS. Restock estimate: ${tot.toLocaleString()} TZS.`;
    const list = low.length ? low.map(i => `- ${i.name}: +${i.buy} (~TZS ${i.est.toLocaleString()})`).join('\n') : '- All stocks healthy';
    app.innerHTML = banner + `<div class="card" style="background:#0B1F3A;color:#FAF8F5;"><div style="display:flex;justify-content:space-between;"><b>2027 AI BRIEFING</b><button class="btn gold" onclick="speak('${esc(brief).replace(/'/g, '')}')">🔊 Listen</button></div><p>${esc(brief)}</p></div><div class="card"><b>Restock: TZS ${tot.toLocaleString()}</b><a class="btn block" style="margin-top:8px;" href="https://wa.me{encodeURIComponent('Three Brothers Mazimbu Order:\n' + list)}">📲 WhatsApp Order</a></div><div class="card"><b>Split: Save ${DB.savePct}% (TZS ${save.toLocaleString()}) · Restock (TZS ${rsv.toLocaleString()}) · Float (TZS ${flt.toLocaleString()})</b></div><div class="card"><div class="grid2" style="margin-bottom:8px;"><input id="inLipa" value="${esc(DB.lipa)}" ${OWNER ? '' : 'disabled'}><input id="inPct" type="number" value="${DB.savePct}" ${OWNER ? '' : 'disabled'}></div><div class="grid2" style="margin-bottom:8px;"><button class="btn" onclick="saveCfg()">Save Settings</button><button class="btn" onclick="exportBackup()">Export JSON</button></div><a class="btn gold block" style="margin-bottom:8px;" href="https://wa.me{encodeURIComponent('AUDIT ' + td + ': Occ ' + occ + '/11 | Inc TZS ' + inc.toLocaleString() + ' | Save TZS ' + save.toLocaleString())}">📤 Audit to Madam (+255 764 161 683)</a>${OWNER ? `<button class="btn block" onclick="resetDemo()">Reset State</button>` : ''}</div>`;
  } else {
    app.innerHTML = banner + `<div class="card" style="background:#0B1F3A;color:#FAF8F5;"><h2 style="margin:0 0 6px;">Three Brothers Guest House &amp; Cold Drinks</h2><p>Mazimbu · Near Ipo Ipo · Morogoro. Standard TZS 15,000 | Deluxe TZS 20,000.</p><a class="btn gold block" href="https://wa.me.">📲 Book via WhatsApp (+255 717 238 156)</a></div>`;
  }
}
if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
render();
