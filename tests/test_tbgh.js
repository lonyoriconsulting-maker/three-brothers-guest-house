const test = require('node:test');
const assert = require('node:assert/strict');
const { esc, cloneDefault, checkInRoom, checkOutRoom, sellDrinkItem, recordPayroll } = require('../logic.js');

test('check-in prevents double booking and logs multi-night revenue', () => {
  const db = cloneDefault();
  const total = checkInRoom(db, 4, 'Asha Juma', 3, 'Lipa', '2026-12-16');
  assert.equal(total, 60000);
  assert.throws(() => checkInRoom(db, 4, 'Other Guest', 1, 'Cash', '2026-12-16'), /already occupied/);
  checkOutRoom(db, 4);
  assert.equal(db.rooms.find(r => r.n === 4).s, 'vacant');
});

test('cold drink sales deduct stock and block overselling', () => {
  const db = cloneDefault();
  sellDrinkItem(db, 1, 6, '2026-12-16');
  assert.equal(db.drinks.find(d => d.id === 1).qty, 30);
  assert.throws(() => sellDrinkItem(db, 1, 50, '2026-12-16'), /Insufficient stock/);
});

test('payroll enforces Proprietor PIN and blocks duplicate month runs', () => {
  const db = cloneDefault();
  assert.throws(() => recordPayroll(db, false, 'Neema', '2026-12', 250000, '2026-12-16'), /Proprietor PIN/);
  recordPayroll(db, true, 'Neema', '2026-12', 250000, '2026-12-16');
  assert.throws(() => recordPayroll(db, true, 'Neema', '2026-12', 250000, '2026-12-16'), /Duplicate payroll/);
});

test('XSS escaper neutralizes script injection', () => {
  assert.equal(esc('<script>alert(1)</script>'), '&lt;script&gt;alert(1)&lt;/script&gt;');
});
