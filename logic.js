const DEFAULT_DATA = {
  lipa: 'Enter Current Lipa Namba',
  savePct: 35,
  ownerPin: '2026',
  rooms: [
    { n: 2, r: 15000, s: 'vacant', g: '', nights: 0 }, { n: 3, r: 15000, s: 'vacant', g: '', nights: 0 },
    { n: 4, r: 20000, s: 'vacant', g: '', nights: 0 }, { n: 5, r: 15000, s: 'vacant', g: '', nights: 0 },
    { n: 6, r: 20000, s: 'vacant', g: '', nights: 0 }, { n: 7, r: 15000, s: 'vacant', g: '', nights: 0 },
    { n: 8, r: 20000, s: 'vacant', g: '', nights: 0 }, { n: 9, r: 20000, s: 'vacant', g: '', nights: 0 },
    { n: 21, r: 20000, s: 'vacant', g: '', nights: 0 }, { n: 22, r: 15000, s: 'vacant', g: '', nights: 0 },
    { n: 23, r: 15000, s: 'vacant', g: '', nights: 0 },
  ],
  drinks: [
    { id: 1, name: 'Coca-Cola / Fanta / Sprite', qty: 36, min: 24, cost: 700, price: 1000 },
    { id: 2, name: 'Kilimanjaro Water (500ml)', qty: 40, min: 24, cost: 400, price: 700 },
    { id: 3, name: 'Kilimanjaro Water (1.5L)', qty: 18, min: 12, cost: 750, price: 1200 },
    { id: 4, name: 'Azam Tropical Juice (250ml)', qty: 24, min: 15, cost: 650, price: 1000 },
    { id: 5, name: 'Grand Malt / Soft Energy', qty: 24, min: 15, cost: 1100, price: 1500 },
    { id: 6, name: 'Guest Bath Soap & Tissue Set', qty: 14, min: 10, cost: 1200, price: 0 },
  ],
  tx: [],
  payroll: [],
  audit: [],
};

function esc(v) {
  return String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function cloneDefault() { return JSON.parse(JSON.stringify(DEFAULT_DATA)); }
function addAudit(db, actor, action, detail) {
  db.audit.unshift({ ts: new Date().toISOString(), actor, action, detail });
  if (db.audit.length > 200) db.audit.length = 200;
}
function checkInRoom(db, roomNum, guestName, nights, payMethod, todayStr) {
  const rm = db.rooms.find(x => x.n === roomNum);
  if (!rm) throw new Error('Room not found');
  if (rm.s === 'occupied') throw new Error(`Room ${roomNum} is already occupied`);
  const n = Number(nights || 1);
  if (!Number.isInteger(n) || n < 1 || n > 60) throw new Error('Nights must be 1..60');
  const g = String(guestName || '').trim() || 'Walk-in Guest';
  const total = rm.r * n;
  rm.s = 'occupied'; rm.g = g; rm.nights = n;
  db.tx.unshift({ id: Date.now(), d: todayStr, type: 'in', cat: `Room ${roomNum} (${n}n)`, amt: total, pay: payMethod || 'Cash', note: g });
  addAudit(db, 'FRONT_DESK', 'CHECK_IN', `Room ${roomNum} · ${g} · ${n}n · TZS ${total}`);
  return total;
}
function checkOutRoom(db, roomNum) {
  const rm = db.rooms.find(x => x.n === roomNum);
  if (!rm || rm.s !== 'occupied') throw new Error('Room is not occupied');
  const prev = rm.g;
  rm.s = 'vacant'; rm.g = ''; rm.nights = 0;
  addAudit(db, 'FRONT_DESK', 'CHECK_OUT', `Room ${roomNum} (${prev})`);
}
function sellDrinkItem(db, id, qtySold, todayStr) {
  const d = db.drinks.find(x => x.id === id);
  const q = Number(qtySold || 1);
  if (!d) throw new Error('Item not found');
  if (!Number.isInteger(q) || q < 1) throw new Error('Quantity must be >= 1');
  if (d.qty < q) throw new Error(`Insufficient stock for ${d.name} (${d.qty} left)`);
  d.qty -= q;
  if (d.price > 0) {
    db.tx.unshift({ id: Date.now(), d: todayStr, type: 'in', cat: 'Cold Drink', amt: d.price * q, pay: 'Lipa/Cash', note: `${d.name} x${q}` });
  }
  addAudit(db, 'FRONT_DESK', 'SELL_DRINK', `${d.name} x${q}`);
}
function recordPayroll(db, isOwner, staffName, monthKey, amountTzs, todayStr) {
  if (!isOwner) throw new Error('Proprietor PIN required for payroll');
  const name = String(staffName || '').trim();
  const amt = Number(amountTzs);
  if (!name || !monthKey) throw new Error('Staff name and month required');
  if (!Number.isFinite(amt) || amt <= 0) throw new Error('Salary must be > 0');
  if (db.payroll.some(p => p.staff.toLowerCase() === name.toLowerCase() && p.month === monthKey)) {
    throw new Error(`Duplicate payroll for ${name} (${monthKey})`);
  }
  db.payroll.unshift({ id: Date.now(), staff: name, month: monthKey, amt, d: todayStr });
  db.tx.unshift({ id: Date.now() + 1, d: todayStr, type: 'out', cat: 'Payroll', amt, pay: 'Cash/Mobile', note: `${name} (${monthKey})` });
  addAudit(db, 'PROPRIETOR', 'PAYROLL', `${name} · ${monthKey} · TZS ${amt}`);
}
if (typeof module !== 'undefined') module.exports = { DEFAULT_DATA, esc, cloneDefault, checkInRoom, checkOutRoom, sellDrinkItem, recordPayroll };
