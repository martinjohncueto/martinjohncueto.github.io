/* ---------- router ---------- */
let lastPath = null;
function genPlan(p) {
  const mine = db.sessions.filter(s => s.programId === p.id).map(s => s.date).sort();
  const last = mine.length ? mine[mine.length - 1] : null; const floor = p.start || todayIso();
  const from = last && last >= floor ? shiftDays(last, 1) : floor;
  return { dates: nextDays(p.dow, 4, from) };
}
/* lightbox */
let lbList = [], lbI = 0;
function openLightbox(id) {
  lbList = db.media.filter(x => x.type === 'image'); lbI = Math.max(0, lbList.findIndex(x => x.id === id));
  closeLightbox(); const o = document.createElement('div'); o.id = 'lb'; o.className = 'lb'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', 'Photo viewer');
  document.body.appendChild(o); drawLb();
  let x0 = null; o.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true }); o.addEventListener('touchend', e => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 50) lbStep(dx < 0 ? 1 : -1); x0 = null; });
  o.addEventListener('mousedown', e => { if (e.target === o) closeLightbox(); });
}
function drawLb() {
  const o = $('#lb'); if (!o) return; const m = lbList[lbI]; if (!m) return closeLightbox();
  o.innerHTML = `<button class="lb-x" data-act="lbClose" aria-label="Close">×</button>${lbList.length > 1 ? `<button class="lb-n lb-p" data-act="lbPrev" aria-label="Previous photo">‹</button><button class="lb-n lb-r" data-act="lbNext" aria-label="Next photo">›</button>` : ''}<figure><img src="${esc(img(m.src))}" alt="${esc(m.caption || 'Past session')}"><figcaption>${esc(m.caption || '')} <span class="muted">${lbI + 1} of ${lbList.length}</span></figcaption></figure>`;
}
function lbStep(d) { if (!lbList.length) return; lbI = (lbI + d + lbList.length) % lbList.length; drawLb(); }
function closeLightbox() { const o = $('#lb'); if (o) o.remove(); }
document.addEventListener('keydown', e => { if (!$('#lb')) { if (e.key === 'Enter' && e.target.classList && e.target.classList.contains('zoom')) openLightbox(e.target.dataset.id); return; } if (e.key === 'ArrowLeft') lbStep(-1); else if (e.key === 'ArrowRight') lbStep(1); else if (e.key === 'Escape') closeLightbox(); });
function render() {
  const { path, q, anchor } = route();
  const views = { '/': vHome, '/programs': vPrograms, '/book': vBook, '/events': vEvents, '/gallery': vGallery, '/contact': vContact, '/shop': vShop, '/cart': vCart, '/login': vLogin, '/register': vRegister, '/setup': vSetup, '/account': vAccount, '/admin': vAdmin };
  const v = views[path] || vHome;
  const body = v(q);
  $('#app').innerHTML = header(path) + `<main id="main">${body}</main>` + footer();
  if (anchor && document.getElementById(anchor)) document.getElementById(anchor).scrollIntoView();
  else if (lastPath !== path) window.scrollTo(0, 0);
  lastPath = path;
  document.title = path === '/' ? 'Community Fitness · Group fitness in Dubai' : 'Community Fitness · ' + path.slice(1).replace(/^./, c => c.toUpperCase());
}
window.addEventListener('hashchange', render);

/* ---------- actions ---------- */
const byId = (arr, id) => arr.find(x => x.id === id);
const done = (msg) => { save(); render(); if (msg) toast(msg); };
const actions = {
  logout() { setAuth(null); go('/'); render(); toast('You are logged out.'); },
  closeModal: closeModal,
  askOk() { const cb = askCb; closeModal(); if (cb) cb(); },
  bookOpen(d) { bookOpen(d.type, d.id); },
  productOpen(d) { productModal(d.id); },
  cartRemove(d) { cart.splice(+d.i, 1); saveCart(); render(); },
  cancelAsk(d) {
    const b = byId(db.bookings, d.id); if (!b) return;
    ask('Cancel this booking?', lateWarning(b), 'Cancel booking', () => { cancelBooking(b, 'customer'); done(b.lateCancel ? 'Booking cancelled. This counts as a charged session.' : 'Booking cancelled.'); }, true);
  },
  attendGo(d) { const b = byId(db.bookings, d.id); b.attendance = 'going'; done('Thanks. The coach can see you are coming.'); },
  bkConfirm(d) { const b = byId(db.bookings, d.id); b.status = 'confirmed'; done('Booking confirmed.'); },
  bkPaid(d) { const b = byId(db.bookings, d.id); b.status = b.status === 'cancelled' ? b.status : 'confirmed'; if (b.method === 'comp') b.payStatus = 'comp'; else setPay(b, 'paid'); done('Marked as paid in full.'); },
  bkAttended(d) { const b = byId(db.bookings, d.id); b.attendance = 'attended'; if (b.status === 'pending') b.status = 'confirmed'; done('Marked as attended.'); },
  bkNoshow(d) { const b = byId(db.bookings, d.id); b.attendance = 'noshow'; done('Marked as did not show.'); },
  recordPayOpen(d) { recordPayOpen(d.id); },
  bkEditOpen(d) { bkEditOpen(d.id); },
  bkDelete(d) { ask('Delete this booking?', 'This removes the booking record completely. To keep a history, cancel it instead.', 'Delete booking', () => { db.bookings = db.bookings.filter(b => b.id !== d.id); done('Booking deleted.'); }, true); },
  walkinOpen(d) { walkinOpen(d.key); },
  exportBk(d) {
    const [type, id] = d.key.split(':'); const t = target({ targetType: type, targetId: id });
    const rows = [['Name', 'Email', 'Phone', 'People', 'Method', 'Reference', 'Payment', 'Paid AED', 'Total AED', 'Booking', 'Attendance']];
    db.bookings.filter(b => b.targetType === type && b.targetId === id).forEach(b => { const u = userById(b.userId) || {}; rows.push([u.name, u.email, u.phone, b.qty, METHODS[b.method], b.ref, PAY_LABEL[b.payStatus], b.paidAmount, b.amount, BK_LABEL[b.status], b.attendance || '']); });
    download(`cfdemo-${t ? t.date : 'bookings'}.csv`, csv(rows));
  },
  sessionForm(d) { sessionForm(d.id, d.date); },
  sessionToggle(d) { const s = byId(db.sessions, d.id); s.status = s.status === 'open' ? 'cancelled' : 'open'; done(s.status === 'open' ? 'Session reopened.' : 'Session cancelled. Remember to message booked customers.'); },
  sessionDelete(d) { ask('Delete this session?', 'The session and all its bookings are removed. This cannot be undone.', 'Delete session', () => { closeModal(); db.sessions = db.sessions.filter(s => s.id !== d.id); db.bookings = db.bookings.filter(b => b.targetId !== d.id); done('Session deleted.'); }, true); },
  genAsk(d) {
    const p = byId(db.programs, d.p); const plan = genPlan(p);
    ask('Add the next 4 ' + p.name + ' sessions?', plan.dates.map(x => fmtDate(x, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })).join(', ') + ' at ' + timeRange(p) + ', ' + money(p.price) + ' each. You can edit or cancel any of them afterwards.', 'Add 4 sessions', () => actions.genSessions({ p: p.id }));
  },
  lightbox(d) { openLightbox(d.id); },
  lbPrev() { lbStep(-1); }, lbNext() { lbStep(1); }, lbClose() { closeLightbox(); },
  genSessions(d) {
    const p = byId(db.programs, d.p); 
    let no = Math.max(0, ...db.sessions.filter(s => s.programId === p.id).map(s => s.no || 0));
    genPlan(p).dates.forEach(dt => db.sessions.push({ id: uid(), programId: p.id, no: ++no, title: p.name, date: dt, time: p.time, end: p.end, venue: db.settings.venue + ', ' + db.settings.area, price: p.price, slots: p.slots, status: 'open', note: '' }));
    done('Added 4 more ' + p.name + ' sessions.');
  },
  eventForm(d) { eventForm(d.id, d.date); },
  calAdd(d) { calAddOpen(d.date); },
  eventToggle(d) { const e = byId(db.events, d.id); e.status = e.status === 'open' ? 'cancelled' : 'open'; done(e.status === 'open' ? 'Event reopened.' : 'Event cancelled.'); },
  programForm(d) { programForm(d.id); },
  productForm(d) { productForm(d.id); },
  custEdit(d) { custEdit(d.id); },
  hideToggle(d) { const x = byId(d.kind === 'event' ? db.events : db.sessions, d.id); x.hidden = !x.hidden; done(x.hidden ? 'Hidden from Fit Peeps. Only you can see it now.' : 'Visible to Fit Peeps again.'); },
  linkOpen(d) { linkOpen(d.id); },
  addPeep() { addPeepOpen(); },
  resetPass(d) {
    const u = byId(db.users, d.id);
    ask('Reset password for ' + u.name + '?', 'A temporary password is created and shown once. They must choose a new one at their next login.', 'Reset password', async () => {
      const pw = genPass(); await setPassword(u, pw, true);
      openModal(`<h3>Temporary password</h3><p class="muted small" style="margin-top:6px">Send this to ${esc(u.name)} on WhatsApp. It is shown only now.</p><div class="card" style="margin:14px 0;font:700 1.4rem/1 monospace;letter-spacing:.06em;user-select:all">${esc(pw)}</div><div class="row"><button class="btn" data-act="closeModal">Done</button></div>`);
      render();
    });
  },
  mediaDelete(d) { ask('Remove this item?', 'It will disappear from the gallery.', 'Remove', () => { db.media = db.media.filter(m => m.id !== d.id); done('Removed.'); }, true); },
  backup() { download('cfdemo-backup-' + todayIso() + '.json', JSON.stringify(db, null, 2), 'application/json'); },
  resetAll() { ask('Reset everything?', 'This deletes all bookings, orders, customers and settings in this browser and reloads the sheet history. Export a backup first.', 'Delete everything', () => { db = seed(); setAuth(null); cart = []; saveCart(); done('All data was reset.'); go('/'); }, true); }
};
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]'); if (!el) return;
  const fn = actions[el.dataset.act]; if (!fn) return;
  if (el.tagName === 'BUTTON' || el.dataset.act === 'logout') e.preventDefault();
  fn(el.dataset);
});

/* ---------- change / input handlers ---------- */
const changes = {
  pickTarget(el) { go('/admin?t=bookings&pg=' + el.dataset.pg + '&s=' + encodeURIComponent(el.value)); },
  bkMethod(el) { const b = byId(db.bookings, el.dataset.id); b.method = el.value; if (el.value === 'comp') b.payStatus = 'comp'; done(); },
  bkPay(el) { const b = byId(db.bookings, el.dataset.id); setPay(b, el.value); done('Payment updated.'); },
  ordPay(el) { byId(db.orders, el.dataset.id).payStatus = el.value; done('Payment updated.'); },
  ordStatus(el) { byId(db.orders, el.dataset.id).status = el.value; done('Order updated.'); },
  restore(el) {
    const f = el.files[0]; if (!f) return; const r = new FileReader();
    r.onload = () => { try { const j = JSON.parse(r.result); if (!(j.v >= 2) || !j.settings) throw 0; db = upgrade(j); save(); render(); toast('Backup restored.'); } catch (x) { toast('That file is not a Community Fitness backup.'); } };
    r.readAsText(f);
  }
};
document.addEventListener('change', e => {
  const el = e.target; if (el.dataset && el.dataset.chg && changes[el.dataset.chg]) { changes[el.dataset.chg](el); return; }
  const f = el.closest && el.closest('form[data-form]'); if (!f) return;
  const k = f.dataset.form;
  if (el.name === 'unlimited') { const n = f.querySelector('input[name=slots]'); if (n) { n.disabled = el.checked; if (el.checked) n.value = ''; else if (!n.value) n.value = 10; } }
  if (el.name === 'paid') { const n = f.querySelector('input[name=price]'); if (n) { n.disabled = el.value === 'free'; if (el.value === 'free') n.value = 0; else if (!+n.value) n.value = db.settings.price; } }
  if (k === 'book' || k === 'checkout') {
    const fd = new FormData(f); let amt;
    if (k === 'book') { const x = f.dataset.type === 'event' ? byId(db.events, f.dataset.id) : byId(db.sessions, f.dataset.id); amt = x.price * (+fd.get('qty') || 1); }
    else amt = cart.reduce((a, c) => a + c.price * c.qty, 0);
    $('#payInfo', f).innerHTML = payInstructions(fd.get('method'), amt);
  }
});
document.addEventListener('input', e => { const f = e.target.closest && e.target.closest('form[data-form="addCart"]'); if (f) { const h = $('#hemPrev'); if (h) h.textContent = (new FormData(f).get('shirtName') || 'YOUR NAME').toUpperCase(); } });

/* ---------- forms ---------- */
const forms = {
  async login(fd, f) {
    const u = await login(fd.get('email'), fd.get('password'));
    if (u.mustChange) { go('/account?t=profile'); toast('Please choose a new password.'); return; }
    const next = f.dataset.next; go(next || (u.role === 'admin' ? '/admin' : '/account')); toast('Welcome back, ' + u.name.split(' ')[0] + '.');
  },
  async register(fd, f) {
    const u = await newAccount(fd, 'customer'); const dig = s => (s || '').replace(/\D/g, '');
    const m = db.users.filter(g => g.guest && ((g.email && g.email === u.email) || (dig(g.phone).length > 6 && dig(g.phone) === dig(u.phone))));
    m.forEach(g => mergeUsers(g.id, u.id)); save(); setAuth(u.id); go(f.dataset.next || '/book'); toast('Account created. You can book now.'); },
  async setup(fd) { if (hasAdmin()) throw new Error('A coach account already exists.'); const u = await newAccount(fd, 'admin'); setAuth(u.id); go('/admin'); toast('Coach account created.'); },
  book(fd, f) {
    const u = me(), type = f.dataset.type, id = f.dataset.id, x = type === 'event' ? byId(db.events, id) : byId(db.sessions, id), qty = +fd.get('qty') || 1;
    if (!x || x.status !== 'open') throw new Error('This one is no longer open.');
    if (db.bookings.some(b => b.userId === u.id && b.targetId === id && b.status !== 'cancelled')) throw new Error('You already have a booking for this date. Check My account.');
    if (x.slots && taken(type, id) + qty > x.slots) throw new Error('Not enough slots left for ' + qty + ' people.');
    const free = type === 'event' && x.paid === false;
    const ref = (fd.get('ref') || '').trim(), method = free ? 'comp' : fd.get('method');
    db.bookings.push({ id: uid(), userId: u.id, targetType: type, targetId: id, qty, method, ref, amount: free ? 0 : x.price * qty, paidAmount: 0, status: free ? 'confirmed' : 'pending', attendance: null, payStatus: free ? 'comp' : (ref ? 'pending' : 'unpaid'), note: '', createdAt: Date.now() });
    if (type === 'session') addUserProgram(u.id, x.programId);
    closeModal(); save(); go('/account'); render(); toast('Spot reserved. The coach will confirm after checking your payment.');
  },
  addCart(fd, f) {
    const p = byId(db.products, f.dataset.id); const name = (fd.get('shirtName') || '').trim(); if (!name) throw new Error('Enter the name to print on the shirt.');
    cart.push({ productId: p.id, name: p.name, price: p.price, qty: Math.max(1, Math.min(10, +fd.get('qty') || 1)), size: fd.get('size'), cut: fd.get('cut'), sleeve: p.sleeves, shirtName: name });
    saveCart(); closeModal(); render(); toast('Added to your cart.');
  },
  checkout(fd) {
    const u = me(); if (!u) { go('/login?next=/cart'); throw new Error('Log in to place your order.'); }
    const total = cart.reduce((a, c) => a + c.price * c.qty, 0), ref = (fd.get('ref') || '').trim();
    db.orders.push({ id: uid(), userId: u.id, items: cart.map(c => ({ ...c })), total, method: fd.get('method'), ref, payStatus: ref ? 'pending' : 'unpaid', status: 'placed', createdAt: Date.now() });
    cart.forEach(c => { const p = byId(db.products, c.productId); if (p) p.stock = Math.max(0, p.stock - c.qty); });
    cart = []; saveCart(); save(); go('/account?t=orders'); render(); toast('Order placed. The coach will confirm your payment.');
  },
  async profile(fd) {
    const u = me(); const np = fd.get('newpw') || '';
    if (np) {
      if (np.length < 8) throw new Error('Choose a new password with at least 8 characters.');
      if (!u.mustChange && (await sha(u.salt + (fd.get('current') || ''))) !== u.hash) throw new Error('Your current password is not right.');
      await setPassword(u, np, false);
    }
    u.name = fd.get('name').trim() || u.name; u.phone = fd.get('phone').trim(); done(np ? 'Profile and password saved.' : 'Profile saved.');
  },
  link(fd, f) { const r = mergeUsers(f.dataset.id, fd.get('to')); closeModal(); done('Linked. ' + r.bookings + ' booking(s) and ' + r.orders + ' order(s) moved.'); },
  async addPeep(fd) {
    const pw = genPass(); const email = (fd.get('email') || '').trim();
    if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error('Enter a valid email address.');
    const u = await createUser({ name: fd.get('name'), email, phone: fd.get('phone'), password: pw, role: 'customer' }); const cur = me();
    u.programs = fd.getAll('programs'); u.mustChange = true; save(); if (cur) setAuth(cur.id);
    db.users.filter(g => g.guest && g.id !== u.id && ((g.email && g.email === u.email) || (g.name.toLowerCase() === u.name.toLowerCase() && !g.email))).forEach(g => mergeUsers(g.id, u.id));
    openModal(`<h3>Account created</h3><p class="muted small" style="margin-top:6px">Send these to ${esc(u.name)}. The password is shown only now.</p><div class="card" style="margin:14px 0"><div class="small muted">Email</div><b>${esc(u.email)}</b><div class="small muted" style="margin-top:10px">Temporary password</div><div style="font:700 1.4rem/1.2 monospace;user-select:all">${esc(pw)}</div></div><div class="row"><button class="btn" data-act="closeModal">Done</button></div>`);
    render();
  },
  payRef(fd, f) { const b = byId(db.bookings, f.dataset.id); b.ref = fd.get('ref').trim(); if (b.ref && b.payStatus === 'unpaid') b.payStatus = 'pending'; done('Reference sent to the coach.'); },
  session(fd, f) {
    const o = { programId: fd.get('programId'), no: +fd.get('no') || null, date: fd.get('date'), time: fd.get('time'), end: fd.get('end') || addMins(fd.get('time'), 60), price: +fd.get('price'), slots: slotsFrom(fd), venue: fd.get('venue'), note: fd.get('note'), hidden: !!fd.get('hidden') };
    const p = byId(db.programs, o.programId); o.title = p ? p.name : 'Session';
    if (f.dataset.id) Object.assign(byId(db.sessions, f.dataset.id), o); else db.sessions.push({ id: uid(), status: 'open', ...o });
    closeModal(); done('Session saved.');
  },
  async event(fd, f) {
    const o = { title: fd.get('title').trim(), date: fd.get('date'), time: fd.get('time'), paid: fd.get('paid') !== 'free', price: fd.get('paid') === 'free' ? 0 : +fd.get('price'), slots: slotsFrom(fd), color: fd.get('color'), dress: fd.get('dress'), venue: fd.get('venue'), desc: fd.get('desc'), hidden: !!fd.get('hidden') };
    const file = fd.get('banner'); if (file && file.size) o.banner = await readImage(file, 1100); else if (fd.get('removeBanner')) o.banner = '';
    if (f.dataset.id) Object.assign(byId(db.events, f.dataset.id), o); else db.events.push({ id: uid(), status: 'open', ...o });
    closeModal(); done('Event saved.');
  },
  async program(fd, f) {
    const p = byId(db.programs, f.dataset.id); Object.assign(p, { name: fd.get('name'), tag: fd.get('tag'), desc: fd.get('desc'), when: fd.get('when'), where: fd.get('where'), price: +fd.get('price'), slots: slotsFrom(fd) });
    const file = fd.get('banner'); if (file && file.size) p.banner = await readImage(file, 900);
    closeModal(); done('Program saved.');
  },
  async product(fd, f) {
    const o = { name: fd.get('name').trim(), desc: fd.get('desc'), price: +fd.get('price'), stock: +fd.get('stock'), sizes: fd.get('sizes').split(',').map(s => s.trim()).filter(Boolean), active: !!fd.get('active') };
    const file = fd.get('image'); if (file && file.size) o.image = await readImage(file, 900);
    if (f.dataset.id) Object.assign(byId(db.products, f.dataset.id), o); else db.products.push({ id: uid(), image: '', sleeves: 'With sleeves', ...o });
    closeModal(); done('Product saved.');
  },
  walkin(fd, f) {
    const [type, id] = f.dataset.key.split(':'); const x = target({ targetType: type, targetId: id }); const name = fd.get('name').trim();
    let u = db.users.find(g => g.guest && g.name.toLowerCase() === name.toLowerCase());
    if (!u) { u = { id: uid(), name, email: '', phone: fd.get('phone').trim(), guest: true, role: 'customer', programs: [], createdAt: Date.now() }; db.users.push(u); } else if (fd.get('phone').trim()) u.phone = fd.get('phone').trim();
    if (x.slots && taken(type, id) + 1 > x.slots) throw new Error('This one is full.');
    const method = fd.get('method'); const b = { id: uid(), userId: u.id, targetType: type, targetId: id, qty: 1, method, ref: '', amount: (type === 'event' && x.paid === false) ? 0 : x.price, paidAmount: 0, status: 'confirmed', attendance: null, payStatus: 'unpaid', note: '', createdAt: Date.now() };
    const ps = method === 'comp' ? 'comp' : fd.get('payStatus'); const part = +fd.get('paidAmount') || 0;
    if (ps === 'paid') setPay(b, 'paid'); else if (ps === 'partial' || part > 0) { b.paidAmount = Math.min(part, b.amount); b.payStatus = b.paidAmount >= b.amount ? 'paid' : b.paidAmount > 0 ? 'partial' : 'unpaid'; } else b.payStatus = ps;
    db.bookings.push(b); if (type === 'session') addUserProgram(u.id, x.programId); closeModal(); done('Booking added.');
  },
  recordPay(fd, f) { const b = byId(db.bookings, f.dataset.id); recordPayment(b, fd.get('amount'), fd.get('method'), (fd.get('ref') || '').trim()); if (b.status === 'pending') b.status = 'confirmed'; closeModal(); done(b.payStatus === 'paid' ? 'Paid in full.' : 'Partial payment saved. ' + money(balance(b)) + ' is still due.'); },
  bookingEdit(fd, f) {
    const b = byId(db.bookings, f.dataset.id);
    Object.assign(b, { qty: Math.max(1, +fd.get('qty') || 1), amount: +fd.get('amount') || 0, paidAmount: +fd.get('paidAmount') || 0, method: fd.get('method'), payStatus: fd.get('payStatus'), status: fd.get('status'), attendance: fd.get('attendance') || null, ref: fd.get('ref'), note: fd.get('note') });
    closeModal(); done('Booking saved.');
  },
  customerEdit(fd, f) { const u = byId(db.users, f.dataset.id); u.name = fd.get('name').trim() || u.name; u.phone = fd.get('phone').trim(); u.programs = fd.getAll('programs'); if (u.guest && fd.get('email') !== null) u.email = (fd.get('email') || '').trim().toLowerCase(); closeModal(); done('Saved.'); },
  async media(fd) {
    const photos = fd.getAll('photos').filter(x => x && x.size), video = fd.get('video'), link = (fd.get('link') || '').trim();
    if (photos.length) { const out = []; for (const f of photos) out.push({ id: uid(), type: 'image', src: await readImage(f, 800), caption: fd.get('caption'), date: fd.get('date') }); db.media.unshift(...out); return done(out.length + (out.length === 1 ? ' photo' : ' photos') + ' added to the gallery.'); }
    const m = { id: uid(), caption: fd.get('caption'), date: fd.get('date') };
    if (video && video.size) { if (video.size > 3 * 1024 * 1024) throw new Error('That video is over 3 MB. Paste a YouTube link instead.'); m.type = 'video'; m.src = await readFile(video); }
    else if (link) { m.type = 'video'; m.src = link; }
    else throw new Error('Choose a photo, a video file or paste a video link.');
    db.media.unshift(m); done('Added to the gallery.');
  },
  settings(fd) { const s = db.settings; for (const [k, v] of fd.entries()) s[k] = (k === 'price' || k === 'slots') ? +v : v; done('Settings saved.'); }
};
const slotsFrom = fd => fd.get('unlimited') ? null : (+fd.get('slots') || null);
async function newAccount(fd, role) {
  const pw = fd.get('password') || '';
  if (!fd.get('name').trim()) throw new Error('Enter your name.');
  if (!/^\S+@\S+\.\S+$/.test(fd.get('email'))) throw new Error('Enter a valid email address.');
  if (pw.length < 8) throw new Error('Choose a password with at least 8 characters.');
  return createUser({ name: fd.get('name'), email: fd.get('email'), phone: fd.get('phone'), password: pw, role });
}
document.addEventListener('submit', async e => {
  const f = e.target.closest('form[data-form]'); if (!f) return; e.preventDefault();
  const fn = forms[f.dataset.form]; if (!fn) return;
  try { await fn(new FormData(f), f); }
  catch (err) { const box = $('#err', f); if (box) box.textContent = err.message; else toast(err.message); }
});

render();
