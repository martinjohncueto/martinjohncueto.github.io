'use strict';
/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Math.random().toString(36).slice(2, 10);
const money = n => 'AED ' + Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 2 });
const iso = d => { const x = new Date(d); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
const parse = s => new Date(s + 'T12:00:00');
const fmtDate = (s, o) => parse(s).toLocaleDateString('en-GB', o || { weekday: 'short', day: 'numeric', month: 'short' });
const fmtTime = t => { const [h, m] = (t || '00:00').split(':').map(Number); return ((h % 12) || 12) + ':' + String(m).padStart(2, '0') + ' ' + (h >= 12 ? 'PM' : 'AM'); };
const addMins = (t, n) => { const [h, m] = t.split(':').map(Number); const x = (h * 60 + m + n) % 1440; return String(Math.floor(x / 60)).padStart(2, '0') + ':' + String(x % 60).padStart(2, '0'); };
const timeRange = x => fmtTime(x.time) + ' to ' + fmtTime(x.end || addMins(x.time, 60));
const deadline = date => { const d = parse(date); d.setDate(d.getDate() - 1); d.setHours(18, 0, 0, 0); return d; };
const isPast = (date, time) => new Date(date + 'T' + (time || '23:59') + ':00') < new Date();
const todayIso = () => iso(new Date());
const img = src => (src && src.startsWith('asset:')) ? ASSETS[src.slice(6)] : src;
const digits = s => String(s || '').replace(/\D/g, '');

/* ---------- constants ---------- */
const LS = 'cfdemo.v2', AUTH = 'cfdemo.auth2', CART = 'cfdemo.cart2';
const METHODS = { ziina: 'Ziina', enbd: 'ENBD transfer', wio: 'Wio transfer', cash: 'Cash', comp: 'Complimentary' };
const PAY_LABEL = { unpaid: 'Unpaid', pending: 'Payment sent', partial: 'Partially paid', paid: 'Paid', comp: 'Complimentary', refunded: 'Refunded', refund_due: 'Refund due', unrecorded: 'Not recorded' };
const PAY_CLASS = { unpaid: 'bad', pending: 'blue', partial: 'warn', paid: 'ok', comp: 'ok', refunded: '', refund_due: 'bad', unrecorded: '' };
const BK_LABEL = { pending: 'Awaiting coach', confirmed: 'Confirmed', cancelled: 'Cancelled' };
const BK_CLASS = { pending: 'warn', confirmed: 'ok', cancelled: 'bad' };
const OWING = ['unpaid', 'pending', 'partial'];
const PROG_COLOR = { brgy: '#1B2A86', youth: '#D9A93A', premium: '#0A1033', pt: '#0E7C86', event: '#FF5C93' };
const PROG_FG = { brgy: '#fff', youth: '#0A1033', premium: '#fff', pt: '#fff', event: '#0A1033' };
const PROG_SHORT = { brgy: 'BRGY', youth: 'Youth', premium: 'Premium', pt: 'PT', event: 'Event' };
const isUnl = x => !x.slots;
const leftOf = (type, x) => isUnl(x) ? Infinity : Math.max(0, x.slots - taken(type, x.id));
const slotsText = (type, x) => isUnl(x) ? taken(type, x.id) + ' booked · unlimited slots' : (leftOf(type, x) ? leftOf(type, x) + ' of ' + x.slots + ' slots left' : 'Full');
const slotsCount = (type, x) => taken(type, x.id) + (isUnl(x) ? ' / no limit' : ' / ' + x.slots);
const priceText = x => x.paid === false ? 'Free' : money(x.price) + ' per person';

function ptProgram() { return { id: 'pt', name: 'Personal Training', tag: 'One-on-one coaching', desc: 'Private sessions built around your goals, with the coach focused on you for the full hour. The coach opens time slots; pick one that suits you. Price is a placeholder until confirmed.', price: 200, slots: 1, when: 'By appointment, 1 hour', where: 'Demo Gym, Dubai', theme: 'd', dow: null, time: '07:00', end: '08:00', banner: '', ig: 'main' }; }
function nextDays(dow, n, from) {
  const out = []; const d = from ? parse(from) : new Date(); d.setHours(12, 0, 0, 0);
  while (d.getDay() !== dow) d.setDate(d.getDate() + 1);
  for (let i = 0; i < n; i++) { out.push(iso(d)); d.setDate(d.getDate() + 7); }
  return out;
}
function shiftDays(s, n) { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); }

/* ---------- seed ---------- */
function seed() {
  const venue = 'Demo Gym, Dubai';
  const programs = [
    { id: 'brgy', name: 'Community Circuit', tag: 'Weekly community fitness', desc: 'Our Sunday athletic circuit: strength, cardio, conditioning, movement and team challenges. All levels welcome. Come as you are, leave stronger.', price: 35, slots: 25, when: 'Sundays, 2:30 to 3:30 PM', where: venue, theme: 'a', dow: 0, time: '14:30', end: '15:30', banner: 'asset:banner', ig: 'brgy' },
    { id: 'youth', name: 'Youth Athletics', tag: 'Young athletes', desc: 'Speed, agility, coordination and strength for young athletes, built around fun drills and good habits.', price: 70, slots: 16, when: 'Tuesdays, 4:30 to 5:30 PM', where: venue, theme: 'b', dow: 2, time: '16:30', end: '17:30', banner: '', ig: 'youth' },
    { id: 'premium', name: 'Premium Coaching', tag: 'Starts January 2027', desc: 'Small group coaching with a capped group of 8, programming matched to your goals and form checks. Wednesdays at first, then Mondays, Wednesdays and Fridays.', price: 120, slots: 8, when: 'Wednesdays, 6:00 to 7:00 AM from January 2027', where: venue, theme: 'c', dow: 3, time: '06:00', end: '07:00', start: '2027-01-06', banner: '', ig: 'main' }
    , ptProgram()
  ];
  const mk = (p, date, no) => ({ id: uid(), programId: p.id, no, title: p.name, date, time: p.time, end: p.end, venue: p.venue || venue, price: p.price, slots: p.slots, status: 'open', note: '' });
  const [pb, py, pp] = programs;
  const sessions = [];
  const guests = {}, bookings = [];
  /* past sessions imported from the Community Circuit sheet */
  HISTORY_DATA.forEach(h => {
    const s = { id: uid(), programId: 'brgy', no: h.no, title: 'Community Circuit', date: h.date, time: h.time, end: addMins(h.time, 60), venue, price: 35, slots: 25, status: 'open', note: h.note || '', banner: '' };
    sessions.push(s);
    h.rows.forEach(r => {
      const key = r.n.toLowerCase();
      if (!guests[key]) guests[key] = { id: uid(), name: r.n, email: '', phone: '', guest: true, role: 'customer', programs: ['brgy'], createdAt: Date.parse(h.date) };
      const paid = r.p === 'paid';
      bookings.push({ id: uid(), userId: guests[key].id, targetType: 'session', targetId: s.id, qty: 1, method: r.m, ref: '', amount: 35, paidAmount: paid ? 35 : 0, status: r.a === 'cancelled' ? 'cancelled' : 'confirmed', attendance: r.a === 'noshow' ? 'noshow' : (paid || r.p === 'comp') ? 'attended' : null, payStatus: r.p, note: r.raw && !['paid'].includes(r.raw.toLowerCase()) ? 'Sheet note: ' + r.raw : '', createdAt: Date.parse(h.date) });
    });
  });
  /* Session 58 (Nov 29) has no attendance sheet yet */
  sessions.push({ id: uid(), programId: 'brgy', no: 58, title: 'Community Circuit', date: '2026-11-29', time: '14:30', end: '15:30', venue, price: 35, slots: 25, status: 'open', note: 'Shirt distribution day', banner: '' });
  /* upcoming */
  let no = 58;
  nextDays(0, 4, shiftDays(todayIso(), 0)).forEach(d => { if (d > '2026-11-29') sessions.push(mk(pb, d, ++no)); });
  nextDays(2, 4).forEach((d, i) => sessions.push(mk(py, d, i + 1)));
  nextDays(3, 4, '2027-01-01').forEach((d, i) => sessions.push(mk(pp, d, i + 1)));
  const sun = nextDays(0, 4);
  return {
    v: 4,
    settings: {
      brand: 'Community Fitness', coach: 'Coach Demo', venue: 'Demo Gym', area: 'Dubai, UAE',
      mapUrl: '',
      price: 35, slots: 25, whatsapp: '', email: '',
      ziinaLink: '', enbd: 'Account name: Community Fitness\nAdd your ENBD account details in Admin > Settings.',
      wio: 'Account holder: Community Fitness\nAdd your Wio account details in Admin > Settings.', cashNote: 'Pay the coach in cash before the session starts.',
      tagline: 'Move together.', motto: 'Progress through community',
      igMain: '', igBrgy: '', igYouth: '',
      facebook: '', tiktok: ''
    },
    programs, sessions,
    events: [{ id: uid(), title: 'Year-End Burn', date: sun[2], time: '14:30', venue, price: 50, slots: 30, paid: true, color: '#FF5C93', dress: 'Wear your most festive gym outfit', desc: 'A themed double-length session to close the year. Sample event: edit or delete it in Admin.', status: 'open' }],
    products: [
      { id: 'tee', name: 'The Premium Tee', price: 55, desc: 'Crew neck, 2026 issue. Sample product description.', image: 'asset:tee', sleeves: 'With sleeves', sizes: ['XS', 'S', 'M', 'L', 'XL'], stock: 100, active: true },
      { id: 'tank', name: 'The Sleeveless Cut', price: 55, desc: 'Fitness line, 2026 issue. Sample product description. Price is a placeholder.', image: 'asset:tank', sleeves: 'Without sleeves', sizes: ['XS', 'S', 'M', 'L', 'XL'], stock: 100, active: true }
    ],
    media: [
      { id: uid(), type: 'image', src: 'asset:team1', caption: 'Session crew at Demo Gym', date: '2026-11-29' },
      { id: uid(), type: 'image', src: 'asset:team2', caption: 'Flexing after the workout', date: '2026-11-29' },
      { id: uid(), type: 'image', src: 'asset:team3', caption: 'Pointing at the next session', date: '2026-11-29' }
    ],
    users: Object.values(guests), bookings, orders: []
  };
}

function upgrade(d) {
  d.v = 4;
  if (!d.programs.find(p => p.id === 'pt')) d.programs.push(ptProgram());
  const pr = d.programs.find(p => p.id === 'premium');
  if (pr) { if (pr.time === '19:00') { pr.time = '06:00'; pr.end = '07:00'; } if (/7:00 to 8:00 PM/.test(pr.when || '')) pr.when = 'Wednesdays, 6:00 to 7:00 AM from January 2027'; }
  d.sessions.forEach(s => { if (s.programId === 'premium' && s.time === '19:00') { s.time = '06:00'; s.end = '07:00'; } });
  d.events.forEach(e => { if (e.paid === undefined) e.paid = true; });
  d.media = d.media || [];
  const bk = d.bookings; d.users.forEach(u => { if (u.role !== 'admin' && !Array.isArray(u.programs)) { const s = new Set(); bk.forEach(b => { if (b.userId === u.id && b.targetType === 'session') { const x = d.sessions.find(q => q.id === b.targetId); if (x) s.add(x.programId); } }); u.programs = [...s]; } });
  return d;
}
let db = (() => { try { const r = localStorage.getItem(LS); if (r) return upgrade(JSON.parse(r)); } catch (e) { } return seed(); })();
let saveWarned = false;
function save() { try { localStorage.setItem(LS, JSON.stringify(db)); saveWarned = false; } catch (e) { if (!saveWarned) { saveWarned = true; toast('Browser storage is full. Remove photos or videos, or export a backup.'); } } }
let cart = (() => { try { return JSON.parse(localStorage.getItem(CART)) || []; } catch (e) { return []; } })();
function saveCart() { try { localStorage.setItem(CART, JSON.stringify(cart)); } catch (e) { } }

/* ---------- auth (browser-only prototype: swap for a real backend before going live) ---------- */
async function sha(txt) {
  if (window.crypto && crypto.subtle) {
    const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(txt));
    return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  }
  let h = 5381; for (const c of txt) h = ((h << 5) + h + c.charCodeAt(0)) | 0; return 'x' + h;
}
function me() { let id = null; try { id = localStorage.getItem(AUTH); } catch (e) { } return db.users.find(u => u.id === id) || null; }
const isAdmin = () => { const u = me(); return !!u && u.role === 'admin'; };
const hasAdmin = () => db.users.some(u => u.role === 'admin');
function setAuth(id) { try { id ? localStorage.setItem(AUTH, id) : localStorage.removeItem(AUTH); } catch (e) { } }
async function createUser({ name, email, phone, password, role }) {
  email = email.trim().toLowerCase();
  if (db.users.some(u => u.email === email)) throw new Error('An account with this email already exists in this browser. Log in, or ask the coach to reset your password.');
  const salt = uid();
  const u = { id: uid(), name: name.trim(), email, phone: (phone || '').trim(), salt, hash: await sha(salt + password), role: role || 'customer', programs: [], createdAt: Date.now() };
  db.users.push(u); save(); return u;
}
async function login(email, password) {
  const u = db.users.find(x => x.email && x.email === email.trim().toLowerCase());
  if (!u || u.guest || (await sha(u.salt + password)) !== u.hash) throw new Error('Email or password is not right. Check both and try again.');
  setAuth(u.id); return u;
}

/* ---------- domain helpers ---------- */
const userById = id => db.users.find(u => u.id === id);
/* A cancelled numbered session gives up its number: later sessions move up by one. Reopening restores it. */
const dispNo = s => (!s.no || s.status === 'cancelled') ? null : s.no - db.sessions.filter(x => x.programId === s.programId && x.status === 'cancelled' && x.no && x.no < s.no).length;
const sessLabel = s => dispNo(s) ? 'Session ' + dispNo(s) : (s.status === 'cancelled' && s.no ? 'Cancelled session' : (s.note || 'Special session'));
function target(b) {
  if (b.targetType === 'event') {
    const e = db.events.find(x => x.id === b.targetId); if (!e) return null;
    return { ...e, kind: 'event', programName: 'Special event' };
  }
  const s = db.sessions.find(x => x.id === b.targetId); if (!s) return null;
  const p = db.programs.find(x => x.id === s.programId);
  return { ...s, kind: 'session', programName: p ? p.name : 'Session', title: s.title || (p && p.name) };
}
const taken = (type, id) => db.bookings.filter(b => b.targetType === type && b.targetId === id && b.status !== 'cancelled').reduce((n, b) => n + (b.qty || 1), 0);
const paidOf = (type, id) => db.bookings.filter(b => b.targetType === type && b.targetId === id && b.status !== 'cancelled' && (b.payStatus === 'paid')).reduce((n, b) => n + (b.qty || 1), 0);
const upcomingSessions = () => db.sessions.filter(s => s.status === 'open' && !s.hidden && !isPast(s.date, s.end || s.time)).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
const upcomingEvents = () => db.events.filter(e => e.status === 'open' && !e.hidden && !isPast(e.date, e.time)).sort((a, b) => a.date.localeCompare(b.date));
const nextBrgy = () => upcomingSessions().find(s => s.programId === 'brgy');
function mergeUsers(fromId, toId) {
  const f = userById(fromId), t = userById(toId); if (!f || !t || f === t) return { bookings: 0, orders: 0 };
  let b = 0, o = 0;
  db.bookings.forEach(x => { if (x.userId === fromId) { x.userId = toId; b++; } });
  db.orders.forEach(x => { if (x.userId === fromId) { x.userId = toId; o++; } });
  if (!t.phone && f.phone) t.phone = f.phone;
  t.programs = [...new Set([...(t.programs || []), ...(f.programs || [])])];
  db.users = db.users.filter(u => u.id !== fromId); save(); return { bookings: b, orders: o };
}
function inferPrograms(uid_) {
  const s = new Set(); db.bookings.forEach(b => { if (b.userId === uid_ && b.targetType === 'session') { const x = db.sessions.find(q => q.id === b.targetId); if (x) s.add(x.programId); } }); return [...s];
}
function addUserProgram(userId, pid) { const u = userById(userId); if (u && u.role !== 'admin') { u.programs = u.programs || []; if (!u.programs.includes(pid)) u.programs.push(pid); } }
function genPass() { const ch = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789'; const a = new Uint32Array(10); (window.crypto || {}).getRandomValues ? crypto.getRandomValues(a) : a.forEach((_, i) => a[i] = Math.random() * 4e9); return [...a].map(x => ch[x % ch.length]).join(''); }
async function setPassword(u, pw, mustChange) { u.salt = uid(); u.hash = await sha(u.salt + pw); u.mustChange = !!mustChange; save(); }
const balance = b => Math.max(0, (b.amount || 0) - (b.paidAmount || 0));
function setPay(b, status) {
  b.payStatus = status;
  if (status === 'paid') b.paidAmount = b.amount;
  else if (status === 'unpaid' || status === 'pending' || status === 'comp' || status === 'unrecorded') { if (status !== 'pending') b.paidAmount = 0; }
}
function recordPayment(b, amt, method, ref) {
  amt = Math.max(0, +amt || 0); b.paidAmount = Math.min(b.amount, (b.paidAmount || 0) + amt);
  if (method) b.method = method; if (ref) b.ref = ref;
  b.payStatus = b.paidAmount >= b.amount ? 'paid' : b.paidAmount > 0 ? 'partial' : b.payStatus;
}
function ticks(type, id, slots) {
  if (!slots) return '';
  const t = taken(type, id), p = paidOf(type, id);
  let out = '';
  for (let i = 0; i < slots; i++) out += `<b class="${i < p ? 'f' : i < t ? 'p' : ''}"></b>`;
  return `<div class="ticks" role="img" aria-label="${t} of ${slots} slots booked">${out}</div>`;
}
function cancelBooking(b, by) {
  const t = target(b); const late = t ? new Date() > deadline(t.date) : false;
  b.status = 'cancelled'; b.cancelledAt = Date.now(); b.cancelledBy = by; b.lateCancel = by === 'customer' && late;
  if ((b.paidAmount || 0) > 0 && !b.lateCancel) b.payStatus = 'refund_due';
  else if (!b.paidAmount && !b.lateCancel) b.payStatus = 'unpaid';
  save(); return b;
}
function lateWarning(b) {
  const t = target(b); if (!t) return '';
  return new Date() > deadline(t.date)
    ? 'The 6 PM cancellation deadline the day before has passed, so this counts as a charged session.'
    : 'Free cancellation until ' + deadline(t.date).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) + '.';
}
function csv(rows) { return rows.map(r => r.map(c => '"' + String(c ?? '').replace(/"/g, '""') + '"').join(',')).join('\n'); }
function download(name, text, type) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: type || 'text/csv' })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); }
function readImage(file, max) {
  return new Promise((res, rej) => {
    const r = new FileReader(); r.onerror = rej;
    r.onload = () => { const im = new Image(); im.onerror = rej; im.onload = () => { const k = Math.min(1, (max || 900) / Math.max(im.width, im.height)); const c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', 0.78)); }; im.src = r.result; };
    r.readAsDataURL(file);
  });
}
const readFile = file => new Promise((res, rej) => { const r = new FileReader(); r.onerror = rej; r.onload = () => res(r.result); r.readAsDataURL(file); });
function embedUrl(u) {
  const m = String(u).match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|shorts\/|embed\/))([\w-]{11})/); return m ? 'https://www.youtube.com/embed/' + m[1] : null;
}

/* ---------- ui helpers ---------- */
function toast(msg) { document.querySelectorAll('.toast').forEach(x => x.remove()); const t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), 3600); }
let lastFocus = null;
function openModal(html, wide) {
  closeModal(); lastFocus = document.activeElement;
  const o = document.createElement('div'); o.className = 'ov'; o.id = 'ov';
  o.innerHTML = `<div class="modal ${wide ? 'wide' : ''}" role="dialog" aria-modal="true">${html}</div>`;
  o.addEventListener('mousedown', e => { if (e.target === o) closeModal(); });
  document.body.appendChild(o);
  const f = o.querySelector('input,select,textarea,button'); if (f) f.focus();
}
function closeModal() { const o = $('#ov'); if (o) o.remove(); if (lastFocus && lastFocus.focus) try { lastFocus.focus(); } catch (e) { } }
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });
let askCb = null;
function ask(title, msg, ok, cb, danger) {
  askCb = cb;
  openModal(`<h3>${esc(title)}</h3><p style="margin-top:10px">${esc(msg)}</p><div class="row" style="margin-top:18px"><button class="btn ${danger ? 'danger' : ''}" data-act="askOk">${esc(ok)}</button><button class="btn ghost" data-act="closeModal">Keep as is</button></div>`);
}
const payInstructions = (method, amount) => {
  const s = db.settings;
  if (method === 'ziina') return `<div class="note blue"><b>Pay ${money(amount)} with Ziina.</b><br>${s.ziinaLink ? `<a href="${esc(s.ziinaLink)}" target="_blank" rel="noopener">Open the Community Fitness Ziina link</a>, then add the Ziina reference below.` : 'The coach has not added a Ziina link yet. Message the coach for the payment link.'}</div>`;
  if (method === 'enbd') return `<div class="note blue"><b>Transfer ${money(amount)} to Community Fitness (ENBD).</b><br>${esc(s.enbd).replace(/\n/g, '<br>')}</div>`;
  if (method === 'wio') return `<div class="note blue"><b>Transfer ${money(amount)} to Community Fitness (Wio).</b><br>${esc(s.wio).replace(/\n/g, '<br>')}</div>`;
  if (method === 'cash') return `<div class="note blue"><b>Pay ${money(amount)} in cash.</b><br>${esc(s.cashNote)}</div>`;
  return '';
};
const SOC_ICON = {
  ig: '<i class="si" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.3" cy="6.7" r="1" fill="currentColor" stroke="none"/></svg></i>',
  fb: '<i class="si" aria-hidden="true"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M14 8.5V6.9c0-.8.2-1.2 1.4-1.2H17V2.6C16.700 2.600 15.700 2.500 14.600 2.500 12.100 2.500 10.500 4 10.500 6.700v1.800H8v3.200h2.500v9.800H14v-9.800h2.600l.4-3.200H14z"/></svg></i>',
  tt: '<i class="si" aria-hidden="true"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M16.600 2h-3.300v13.300a2.800 2.800 0 1 1-2.800-2.800c.3 0 .6 0 .8.100V9.200a6.100 6.100 0 1 0 5.300 6V8.800a7.400 7.400 0 0 0 4.300 1.400V6.900a4.300 4.300 0 0 1-4.300-4.900z"/></svg></i>'
};
function socials(cls) {
  const s = db.settings;
  const L = [['Instagram · Community Fitness', s.igMain, '@demo_fitness', 'ig'], ['Instagram · Community Circuit', s.igBrgy, '@demo_circuit', 'ig'], ['Instagram · Youth', s.igYouth, '@demo_youth', 'ig'], ['Facebook', s.facebook, 'Coming soon', 'fb'], ['TikTok', s.tiktok, 'Coming soon', 'tt']];
  return L.map(x => x[1] ? `<a class="soc ${cls || ''}" href="${esc(x[1])}" target="_blank" rel="noopener" aria-label="${esc(x[0])}">${SOC_ICON[x[3]]}<div><b>${esc(x[0])}</b><span>${esc(x[2] === 'Coming soon' ? 'Follow us' : x[2])}</span></div></a>` : `<div class="soc off">${SOC_ICON[x[3]]}<div><b>${esc(x[0])}</b><span>Coming soon</span></div></div>`).join('');
}
