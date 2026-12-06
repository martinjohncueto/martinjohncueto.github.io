/* ---------- layout ---------- */
function route() { const raw = location.hash.replace(/^#/, '') || '/'; const [h, anchor] = raw.split('#'); const [p, q] = h.split('?'); return { path: p, q: Object.fromEntries(new URLSearchParams(q || '')), anchor }; }
const go = p => { location.hash = p; };

function header(path) {
  const u = me(); const n = cart.reduce((a, c) => a + c.qty, 0);
  const l = (href, label, extra) => `<a href="#${href}" class="${path === href || (href !== '/' && path.startsWith(href)) ? 'on' : ''}">${label}${extra || ''}</a>`;
  return `<header class="top"><div class="wrap"><a class="logo" href="#/"><img src="${ASSETS.logo}" alt="">${esc(db.settings.brand)}</a>
  <nav class="nav" aria-label="Main">
    ${l('/programs', 'Programs')}${l('/book', 'Book')}${l('/events', 'Events')}${l('/shop', 'Shop')}${l('/gallery', 'Gallery')}${l('/contact', 'Contact')}
    ${n ? l('/cart', 'Cart', `<span class="badge">${n}</span>`) : ''}
    ${u ? l('/account', 'My account') : l('/login', 'Log in')}
    ${u && u.role === 'admin' ? l('/admin', 'Coach admin') : ''}
    ${u ? '<a href="#/" data-act="logout">Log out</a>' : '<a class="cta" href="#/register">Sign up</a>'}
  </nav></div></header>`;
}
function footer() {
  const s = db.settings;
  return `<footer><div class="wrap grid g3">
  <div><h4 style="color:#fff">${esc(s.brand)}</h4><p>${esc(s.tagline)}</p><p class="small">${esc(s.venue)}, ${esc(s.area)}<br><a href="${esc(s.mapUrl)}" target="_blank" rel="noopener">Open in Google Maps</a></p></div>
  <div><h4 style="color:#fff">Connect with us</h4><div class="stack">${socials()}</div></div>
  <div><h4 style="color:#fff">Good to know</h4><p>Bring water and a towel. Cancel before 6 PM the day before a session to avoid being charged.</p>
  ${s.whatsapp ? `<p><a href="https://wa.me/${digits(s.whatsapp)}" target="_blank" rel="noopener">Message the coach on WhatsApp</a></p>` : ''}<p><a href="#/contact">Contact us</a></p></div></div></footer>`;
}
function pageHead(title, sub) { return `<div class="page-h"><div class="wrap"><h2>${esc(title)}</h2>${sub ? `<p style="margin-top:10px;color:#C9CFEA">${esc(sub)}</p>` : ''}</div></div>`; }

/* ---------- public pages ---------- */
const courtSvg = `<svg class="court" viewBox="0 0 1200 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true" fill="none" stroke="#fff" stroke-width="4"><rect x="30" y="30" width="1140" height="540" rx="6"/><line x1="600" y1="30" x2="600" y2="570"/><circle cx="600" cy="300" r="90"/><circle cx="600" cy="300" r="8" fill="#fff"/><rect x="30" y="170" width="220" height="260"/><path d="M250 210 A100 100 0 0 1 250 390"/><rect x="950" y="170" width="220" height="260"/><path d="M950 210 A100 100 0 0 0 950 390"/><path d="M30 80 A330 330 0 0 1 30 520" /><path d="M1170 80 A330 330 0 0 0 1170 520"/></svg>`;

function ticketCard() {
  const s = nextBrgy();
  if (!s) return `<div class="ticket"><h3>No session is open yet</h3><p class="muted" style="margin-top:8px">New Sunday sessions are posted every week. Check back soon.</p><a class="btn" href="#/programs">See programs</a></div>`;
  const left = leftOf('session', s);
  return `<div class="ticket"><div class="no">${esc(sessLabel(s))}</div>
  <div class="day">${esc(fmtDate(s.date, { weekday: 'long' }))}<br>${esc(fmtDate(s.date, { day: 'numeric', month: 'long' }))}</div>
  <div class="muted">${timeRange(s)} · ${esc(s.venue)} · ${money(s.price)}</div>
  ${ticks('session', s.id, s.slots)}
  <p class="small muted" style="margin:0 0 14px">${left ? slotsText('session', s) : 'This session is full'}</p>
  <a class="btn ${left ? '' : 'ghost'}" href="#/book?p=brgy">${left ? 'Book this session' : 'See other sessions'}</a></div>`;
}
function galleryGrid(items, min) {
  const tiles = items.map(mediaTile);
  for (let i = items.length; i < (min || 0); i++) tiles.push(`<div class="ph">Photo or video from a past session goes here</div>`);
  return `<div class="gal">${tiles.join('')}</div>`;
}
function mediaTile(m) {
  const src = img(m.src);
  let el;
  if (m.type === 'video') { const yt = embedUrl(m.src); el = yt ? `<iframe src="${esc(yt)}" title="${esc(m.caption || 'Session video')}" allowfullscreen loading="lazy"></iframe>` : `<video src="${esc(src)}" controls preload="metadata" playsinline></video>`; }
  else el = `<img class="zoom" src="${esc(src)}" alt="${esc(m.caption || 'Past session')}" loading="lazy" tabindex="0" role="button" data-act="lightbox" data-id="${m.id}">`;
  return `<figure>${el}<figcaption>${esc(m.caption || '')}${m.date ? `<div class="small" style="opacity:.7">${esc(fmtDate(m.date, { day: 'numeric', month: 'short', year: 'numeric' }))}</div>` : ''}</figcaption></figure>`;
}
function vHome() {
  const evs = upcomingEvents().slice(0, 2);
  const tee = db.products.find(p => p.active);
  return `<section class="hero">${courtSvg}<div class="wrap">
    <div><h1>Sunday workouts that feel like a team.</h1>
    <p class="lead">${esc(db.settings.brand)} runs coach-led community sessions in Dubai for every fitness level. Pick a session, pay your way, and show up.</p>
    <div class="row" style="margin-top:22px"><a class="btn sun" href="#/book">Book a session</a><a class="btn ghost onblue" href="#/programs">See programs</a></div>
    ${!hasAdmin() ? `<div class="note" style="margin-top:26px;color:var(--ink)"><b>Demo:</b> create a coach account to explore the admin area. Your data stays in this browser. <a href="#/setup">Create coach account</a></div>` : ''}
    </div>${ticketCard()}</div></section>

  <section class="s"><div class="wrap"><div class="head"><h2>Ways to train</h2><p class="muted">Same coach, same standards. Choose the format that fits you or your athlete.</p></div>
    <div class="grid g3">${db.programs.map(progCard).join('')}</div></div></section>

  <section class="s alt"><div class="wrap"><div class="head"><h2>How booking works</h2></div>
    <div class="grid g4">
    ${[['Pick a session', 'Choose the date and how many people are coming.'], ['Pay your way', 'Ziina, ENBD or Wio transfer, or cash at the venue.'], ['Coach confirms', 'You get a confirmed status once the coach checks your payment.'], ['Show up', 'Confirm your attendance in your account, or cancel before 6 PM the day before.']].map((x, i) => `<div class="step"><div class="n">${i + 1}</div><div><h4>${x[0]}</h4><p class="muted small">${x[1]}</p></div></div>`).join('')}
    </div></div></section>

  ${evs.length ? `<section class="s"><div class="wrap"><div class="row between head" style="display:flex"><h2>Special events</h2><a class="btn ghost" href="#/events">All events</a></div>
    <div class="grid g2">${evs.map(x => sessCard(x, 'event')).join('')}</div></div></section>` : ''}

  <section class="s alt"><div class="wrap"><div class="row between head" style="display:flex"><h2>From past sessions</h2><a class="btn ghost" href="#/gallery">See the gallery</a></div>
    ${galleryGrid(db.media.slice(0, 6), 4)}</div></section>

  ${tee ? `<section class="s ink"><div class="wrap grid g2" style="align-items:center">
    <div><img class="shot" src="${esc(img(tee.image))}" alt="${esc(tee.name)}, front and back"></div>
    <div class="stack"><h2>Exclusive team merch</h2><p style="color:#C9CFEA">The 2026 premium tee and sleeveless cut, with your name printed on the bottom hem. ${money(tee.price)} each, in men's and women's cuts.</p><a class="btn sun" href="#/shop">Order yours</a></div></div></section>` : ''}

  <section class="s"><div class="wrap"><div class="head"><h2>Connect with us</h2><p class="muted">Follow the sessions, see the shirts in action and message the coach.</p></div>
    <div class="grid g3">${socials()}</div></div></section>`;
}
function progCard(p) {
  const ig = { brgy: db.settings.igBrgy, youth: db.settings.igYouth, main: db.settings.igMain }[p.ig];
  return `<div class="prog ${p.theme}">${p.banner ? `<img class="banner" src="${esc(img(p.banner))}" alt="${esc(p.name)} session banner">` : ''}<span class="chip" style="align-self:flex-start">${esc(p.tag)}</span><h3>${esc(p.name)}</h3><p>${esc(p.desc)}</p>
  <div class="small">${esc(p.when)}<br>${esc(p.where)} · ${p.slots ? 'up to ' + p.slots + ' people' : 'open group size'}</div>
  <div class="price">${money(p.price)}<span class="small" style="font-family:var(--body);font-weight:500"> per person</span></div>
  <div class="row"><a class="btn ${p.theme === 'b' ? '' : 'sun'}" href="#/book?p=${p.id}">Book ${esc(p.name)}</a>${ig ? `<a class="btn ghost sm ${p.theme === 'b' ? '' : 'onblue'}" href="${esc(ig)}" target="_blank" rel="noopener">Instagram</a>` : ''}</div></div>`;
}
function vPrograms() {
  return pageHead('Programs', 'Pick the format that fits. All sessions are coach-led.') + `<section class="s"><div class="wrap grid g3">${db.programs.map(progCard).join('')}</div>
  <div class="wrap" style="margin-top:28px"><div class="note"><b>Cancellation policy.</b> Tell us before 6 PM the day before a session. Later cancellations are treated as a charged session.</div></div></section>`;
}
function sessCard(x, type) {
  const left = leftOf(type, x);
  const p = type === 'session' ? db.programs.find(q => q.id === x.programId) : null;
  const my = me() && db.bookings.find(b => b.userId === me().id && b.targetId === x.id && b.status !== 'cancelled');
  const card = `<div class="card sess ${type === 'event' ? 'ev' : ''}" ${type === 'event' ? `style="border-top:6px solid ${esc(x.color)}"` : ''}>
    <div class="date"><span class="small">${esc(fmtDate(x.date, { month: 'short' }))}</span><b>${parse(x.date).getDate()}</b><span class="small">${esc(fmtDate(x.date, { weekday: 'short' }))}</span></div>
    <div><h3>${esc(type === 'session' ? `${p ? p.name : x.title} · ${sessLabel(x)}` : x.title)}</h3>
    <div class="muted small">${timeRange(x)} · ${esc(x.venue)} · ${priceText(x)}</div>
    ${x.dress ? `<div class="small">Dress code: ${esc(x.dress)}</div>` : ''}${x.desc ? `<p class="small muted" style="margin:6px 0 0">${esc(x.desc)}</p>` : ''}${x.note ? `<p class="small" style="margin:6px 0 0">${esc(x.note)}</p>` : ''}
    ${ticks(type, x.id, x.slots)}<span class="small muted">${slotsText(type, x)}</span></div>
    <div class="act">${my ? `<a class="btn ghost" href="#/account">You're booked</a>` : `<button class="btn" data-act="bookOpen" data-type="${type}" data-id="${x.id}" ${left ? '' : 'disabled'}>${left ? 'Book' : 'Full'}</button>`}</div></div>`;
  return type === 'event' && x.banner ? `<div class="evbn"><img class="evimg" src="${esc(x.banner)}" alt="${esc(x.title)} banner">${card}</div>` : card;
}
function vBook(q) {
  let list = upcomingSessions();
  if (q.p) list = list.filter(s => s.programId === q.p);
  const tabs = [['', 'All'], ...db.programs.map(p => [p.id, p.name])];
  const prog = db.programs.find(p => p.id === q.p);
  return pageHead('Book a session', 'Choose a date, then pay and send your reference. The coach confirms your spot.') + `<section class="s"><div class="wrap">
  <div class="tabs">${tabs.map(t => `<a href="#/book${t[0] ? '?p=' + t[0] : ''}" class="${(q.p || '') === t[0] ? 'on' : ''}">${esc(t[1])}</a>`).join('')}</div>
  ${prog && prog.start ? `<div class="note" style="margin-bottom:16px"><b>${esc(prog.name)} starts in January 2027.</b> Wednesdays first, with Mondays and Fridays to follow.</div>` : ''}
  <div class="stack">${list.length ? list.map(s => sessCard(s, 'session')).join('') : `<div class="empty">${q.p === 'pt' ? 'No personal training slots are open right now. Message the coach to arrange a time.' : 'No open sessions for this program right now. The coach posts new dates every week.'}</div>`}</div></div></section>`;
}
function vEvents() {
  const list = upcomingEvents();
  return pageHead('Special events', 'Themed sessions, charity days and celebrations.') + `<section class="s"><div class="wrap stack">${list.length ? list.map(x => sessCard(x, 'event')).join('') : '<div class="empty">No special events are scheduled yet.</div>'}</div></section>`;
}
function vGallery() {
  return pageHead('Gallery', 'Photos and videos from past sessions.') + `<section class="s"><div class="wrap">${isAdmin() ? `<p><a class="btn sm" href="#/admin?t=media">Add photos or videos</a></p><br>` : ''}${galleryGrid(db.media, 8)}</div></section>`;
}
function vContact() {
  const s = db.settings;
  return pageHead('Contact us', 'Questions about a session, payments or merch? Reach the coach here.') + `<section class="s"><div class="wrap grid g2" style="align-items:start">
  <div class="stack"><h3>Message the coach</h3>
  ${s.whatsapp ? `<a class="btn" href="https://wa.me/${digits(s.whatsapp)}" target="_blank" rel="noopener">WhatsApp ${esc(s.coach)}</a>` : '<div class="note">The coach has not added a WhatsApp number yet.</div>'}
  ${s.email ? `<p>Email: <a href="mailto:${esc(s.email)}">${esc(s.email)}</a></p>` : ''}
  <p class="muted">${esc(s.venue)}, ${esc(s.area)}<br><a href="${esc(s.mapUrl)}" target="_blank" rel="noopener">Open in Google Maps</a></p></div>
  <div><h3 style="margin-bottom:12px">Connect with us</h3><div class="stack">${socials()}</div></div></div></section>`;
}

/* ---------- auth pages ---------- */
function authForm(kind, q) {
  const reg = kind === 'register' || kind === 'setup';
  return pageHead(kind === 'setup' ? 'Create the coach account' : reg ? 'Create your account' : 'Log in', kind === 'setup' ? 'This account manages bookings, payments, events and the shop.' : 'One account for bookings, payments and orders.') +
    `<section class="s"><div class="wrap" style="max-width:520px"><form class="card" data-form="${kind}" data-next="${esc(q.next || '')}" novalidate>
    ${reg ? `<div class="field"><label for="n">Full name</label><input id="n" name="name" autocomplete="name" required></div>` : ''}
    <div class="field"><label for="e">Email</label><input id="e" name="email" type="email" autocomplete="email" required></div>
    ${reg ? `<div class="field"><label for="ph">WhatsApp / phone</label><input id="ph" name="phone" type="tel" autocomplete="tel" placeholder="+971 50 000 0000"></div>` : ''}
    <div class="field"><label for="pw">Password ${reg ? '(at least 8 characters)' : ''}</label><input id="pw" name="password" type="password" autocomplete="${reg ? 'new-password' : 'current-password'}" required></div>
    <div class="field" id="err" role="alert" style="color:var(--bad);font-weight:600"></div>
    <button class="btn" type="submit">${kind === 'setup' ? 'Create coach account' : reg ? 'Create account' : 'Log in'}</button>
    <p class="small muted" style="margin-top:14px">${reg ? 'Already have an account? <a href="#/login">Log in</a>' : 'New here? <a href="#/register">Create an account</a>'}</p>${kind === 'login' ? '<p class="small muted">Forgot your password? Message the coach to reset it.</p>' : ''}</form></div></section>`;
}
const vLogin = q => authForm('login', q);
const vRegister = q => authForm('register', q);
const vSetup = q => hasAdmin() ? '<div class="wrap s"><div class="empty">A coach account already exists. <a href="#/login">Log in</a></div></div>' : authForm('setup', q);

/* ---------- shop ---------- */
function vShop() {
  const list = db.products.filter(p => p.active);
  return pageHead('Exclusive merch', 'The 2026 issue. Your name is printed on the bottom hem, wearer\'s left.') + `<section class="s"><div class="wrap grid g2">
  ${list.length ? list.map(p => `<div class="card pdt"><img class="shot" src="${esc(img(p.image))}" alt="${esc(p.name)}, front and back"><h3>${esc(p.name)}</h3><p class="muted">${esc(p.desc)}</p><div class="row between"><b style="font-family:var(--display);font-size:1.6rem">${money(p.price)}</b><button class="btn" data-act="productOpen" data-id="${p.id}" ${p.stock > 0 ? '' : 'disabled'}>${p.stock > 0 ? 'Choose size' : 'Sold out'}</button></div></div>`).join('') : '<div class="empty">New merch is on the way.</div>'}</div></section>`;
}
function productModal(id) {
  const p = db.products.find(x => x.id === id); if (!p) return;
  openModal(`<h3>${esc(p.name)}</h3><img class="shot" style="margin:14px 0" src="${esc(img(p.image))}" alt="">
  <form data-form="addCart" data-id="${p.id}">
  <div class="field"><label>Cut</label><div class="pick"><label><input type="radio" name="cut" value="Men's" checked><span>Men's</span></label><label><input type="radio" name="cut" value="Women's"><span>Women's</span></label></div></div>
  <div class="grid g2"><div class="field"><label for="sz">Size</label><select id="sz" name="size">${p.sizes.map(s => `<option>${esc(s)}</option>`).join('')}</select></div>
  <div class="field"><label for="qt">Quantity</label><input id="qt" name="qty" type="number" min="1" max="10" value="1"></div></div>
  <div class="field"><label for="sn">Name printed on the bottom hem</label><input id="sn" name="shirtName" maxlength="14" placeholder="Up to 14 characters" required><p class="small muted" style="margin:6px 0 0">Preview: <span class="hem" id="hemPrev">YOUR NAME</span></p></div>
  <div class="row"><button class="btn" type="submit">Add to cart · ${money(p.price)}</button><button class="btn ghost" type="button" data-act="closeModal">Cancel</button></div></form>`);
}
function vCart() {
  if (!cart.length) return pageHead('Your cart') + '<div class="wrap s"><div class="empty">Your cart is empty. <a href="#/shop">Browse the shop</a></div></div>';
  const total = cart.reduce((a, c) => a + c.price * c.qty, 0);
  return pageHead('Your cart') + `<section class="s"><div class="wrap grid g2" style="align-items:start">
  <div class="stack">${cart.map((c, i) => `<div class="card row between"><div><b>${esc(c.name)}</b><div class="small muted">${esc(c.cut)} · Size ${esc(c.size)}<br>Name on hem: ${esc(c.shirtName)}</div></div><div class="row"><span>${c.qty} × ${money(c.price)}</span><button class="btn sm danger" data-act="cartRemove" data-i="${i}">Remove</button></div></div>`).join('')}</div>
  <form class="card" data-form="checkout"><h3>Checkout · ${money(total)}</h3>
  <div class="field" style="margin-top:14px"><label>How will you pay?</label><div class="pick">${['ziina', 'enbd', 'wio', 'cash'].map((m, i) => `<label><input type="radio" name="method" value="${m}" ${i === 0 ? 'checked' : ''}><span>${METHODS[m]}</span></label>`).join('')}</div></div>
  <div id="payInfo">${payInstructions('ziina', total)}</div>
  <div class="field" style="margin-top:14px"><label for="rf">Payment reference (optional)</label><input id="rf" name="ref" placeholder="Transfer or Ziina reference"></div>
  <p class="small muted">The coach confirms your order once the payment is received. Pick up your shirt at a Sunday session.</p>
  <button class="btn" type="submit">Place order</button></form></div></section>`;
}

/* ---------- customer account ---------- */
function vAccount(q) {
  const u = me(); if (!u) { go('/login?next=/account'); return ''; }
  const tab = q.t || (u.mustChange ? 'profile' : 'bookings');
  const mine = db.bookings.filter(b => b.userId === u.id && target(b));
  const key = b => { const t = target(b); return t.date + t.time; };
  const upcoming = mine.filter(b => b.status !== 'cancelled' && !isPast(target(b).date, target(b).end || target(b).time)).sort((a, b) => key(a).localeCompare(key(b)));
  const attended = mine.filter(b => b.status !== 'cancelled' && b.attendance === 'attended').sort((a, b) => key(b).localeCompare(key(a)));
  const other = mine.filter(b => !upcoming.includes(b) && !attended.includes(b)).sort((a, b) => key(b).localeCompare(key(a)));
  const ords = db.orders.filter(o => o.userId === u.id).sort((a, b) => b.createdAt - a.createdAt);
  const tabs = [['bookings', 'Bookings'], ['attended', `Attended (${attended.length})`], ['orders', 'Orders'], ['profile', 'Profile']];
  let body = '';
  if (tab === 'bookings') body = (upcoming.length ? upcoming.map(bkCard).join('') : `<div class="empty">No upcoming bookings. <a href="#/book">Book a session</a></div>`) + (other.length ? dd(`Past, cancelled or not marked as attended · ${other.length}`, `<div class="stack">${other.map(bkCard).join('')}</div>`, false) : '');
  if (tab === 'attended') {
    const ev = attended.filter(b => b.targetType === 'event').length;
    body = `<div class="grid g3"><div class="kpi"><b>${attended.length}</b>sessions and events attended</div><div class="kpi"><b>${attended.length - ev}</b>sessions</div><div class="kpi"><b>${ev}</b>special events</div></div>` + (attended.length ? attended.map(bkCard).join('') : `<div class="empty">Your attended sessions and events will show here once the coach marks you as attended.</div>`);
  }
  if (tab === 'orders') body = ords.length ? ords.map(ordCard).join('') : `<div class="empty">No orders yet. <a href="#/shop">Visit the shop</a></div>`;
  if (tab === 'profile') body = `<form class="card" data-form="profile" style="max-width:520px">${u.mustChange ? '<div class="note" style="margin-bottom:14px"><b>Please set a new password.</b> The coach gave you a temporary one.</div>' : ''}<div class="field"><label>Name</label><input name="name" value="${esc(u.name)}" required></div><div class="field"><label>Email</label><input value="${esc(u.email)}" disabled></div><div class="field"><label>WhatsApp / phone</label><input name="phone" value="${esc(u.phone)}"></div>
  <h4 style="margin:18px 0 10px">Change password</h4>${u.mustChange ? '' : '<div class="field"><label>Current password</label><input name="current" type="password" autocomplete="current-password"></div>'}<div class="field"><label>New password (at least 8 characters${u.mustChange ? '' : ', leave blank to keep the current one'})</label><input name="newpw" type="password" autocomplete="new-password" ${u.mustChange ? 'required' : ''}></div><div class="field" id="err" role="alert" style="color:var(--bad);font-weight:600"></div><button class="btn" type="submit">Save profile</button></form>`;
  return pageHead(`Hi, ${u.name.split(' ')[0]}`, 'Manage your bookings, payments and orders.') + `<section class="s"><div class="wrap"><div class="tabs">${tabs.map(t => `<a href="#/account?t=${t[0]}" class="${tab === t[0] ? 'on' : ''}">${t[1]}</a>`).join('')}</div><div class="stack">${body}</div></div></section>`;
}
function bkCard(b) {
  const t = target(b); if (!t) return '';
  const past = isPast(t.date, t.time);
  const canPay = b.status !== 'cancelled' && OWING.includes(b.payStatus);
  return `<div class="card"><div class="row between"><div><h3>${esc(t.title)}${t.kind === 'session' ? ' · ' + esc(sessLabel(t)) : ''}</h3><div class="muted small">${esc(fmtDate(t.date, { weekday: 'long', day: 'numeric', month: 'long' }))} · ${timeRange(t)} · ${esc(t.venue)}</div></div>
  <div class="row"><span class="chip ${BK_CLASS[b.status]}">${BK_LABEL[b.status]}</span><span class="chip ${PAY_CLASS[b.payStatus]}">${PAY_LABEL[b.payStatus]}</span>${b.attendance === 'going' ? '<span class="chip blue">You confirmed attendance</span>' : ''}${b.attendance === 'attended' ? '<span class="chip ok">Attended</span>' : ''}${b.attendance === 'noshow' ? '<span class="chip bad">Did not show</span>' : ''}${b.lateCancel ? '<span class="chip bad">Late cancel: charged</span>' : ''}</div></div>
  <p class="small muted" style="margin:10px 0 0">${b.qty} ${b.qty > 1 ? 'people' : 'person'} · ${money(b.amount)} via ${esc(METHODS[b.method])}${b.ref ? ' · Ref ' + esc(b.ref) : ''}${b.payStatus === 'partial' ? ` · Paid ${money(b.paidAmount)}, <span class="bal">balance ${money(balance(b))}</span>` : ''}</p>
  ${canPay ? `<div style="margin-top:12px">${payInstructions(b.method, balance(b) || b.amount)}<form class="row" data-form="payRef" data-id="${b.id}" style="margin-top:10px"><input name="ref" placeholder="Payment reference" value="${esc(b.ref || '')}" style="flex:1;min-width:180px"><button class="btn sm" type="submit">Send reference</button></form></div>` : ''}
  <div class="row" style="margin-top:14px">
  ${b.status === 'confirmed' && !past && !b.attendance ? `<button class="btn sm" data-act="attendGo" data-id="${b.id}">Confirm I'm coming</button>` : ''}
  ${b.status !== 'cancelled' && !past ? `<button class="btn sm danger" data-act="cancelAsk" data-id="${b.id}">Cancel booking</button>` : ''}</div></div>`;
}
function ordCard(o) {
  return `<div class="card"><div class="row between"><b>Order ${o.id.slice(0, 5).toUpperCase()} · ${money(o.total)}</b><div class="row"><span class="chip ${o.status === 'delivered' ? 'ok' : o.status === 'cancelled' ? 'bad' : 'blue'}">${esc(o.status === 'placed' ? 'Awaiting coach' : o.status === 'ready' ? 'Ready for pickup' : o.status === 'delivered' ? 'Delivered' : 'Cancelled')}</span><span class="chip ${PAY_CLASS[o.payStatus]}">${PAY_LABEL[o.payStatus]}</span></div></div>
  <ul class="small muted">${o.items.map(i => `<li>${i.qty} × ${esc(i.name)} · ${esc(i.cut)} · ${esc(i.size)} · name on hem: ${esc(i.shirtName)}</li>`).join('')}</ul>
  <p class="small muted" style="margin:0">Paid via ${esc(METHODS[o.method])} · placed ${new Date(o.createdAt).toLocaleDateString('en-GB')}</p></div>`;
}

/* booking dialog */
function bookOpen(type, id) {
  const u = me(); if (!u) { go('/login?next=' + encodeURIComponent('/book')); toast('Log in or sign up to book.'); return; }
  const x = type === 'event' ? db.events.find(e => e.id === id) : db.sessions.find(s => s.id === id); if (!x) return;
  const left = leftOf(type, x), free = type === 'event' && x.paid === false;
  const title = type === 'event' ? x.title : (db.programs.find(p => p.id === x.programId) || {}).name + ' · ' + sessLabel(x);
  openModal(`${type === 'event' && x.banner ? `<img class="evimg" style="border-radius:12px;margin-bottom:12px" src="${esc(x.banner)}" alt="">` : ''}<h3>${esc(title)}</h3><p class="muted small" style="margin-top:6px">${esc(fmtDate(x.date, { weekday: 'long', day: 'numeric', month: 'long' }))} · ${timeRange(x)} · ${esc(x.venue)}</p>
  <form data-form="book" data-type="${type}" data-id="${id}" style="margin-top:16px">
  <div class="field"><label for="q">People (you plus guests)</label><select id="q" name="qty">${Array.from({ length: Math.min(4, left) }, (_, i) => `<option value="${i + 1}">${i + 1}</option>`).join('')}</select></div>
  ${free ? '<div class="note blue"><b>This is a free event.</b> No payment is needed. Just reserve your spot.</div><input type="hidden" name="method" value="comp">' : `<div class="field"><label>How will you pay? <span class="muted">(${money(x.price)} per person)</span></label><div class="pick">${['ziina', 'enbd', 'wio', 'cash'].map((m, i) => `<label><input type="radio" name="method" value="${m}" ${i === 0 ? 'checked' : ''}><span>${METHODS[m]}</span></label>`).join('')}</div></div>
  <div id="payInfo">${payInstructions('ziina', x.price)}</div>
  <div class="field" style="margin-top:14px"><label for="rf">Payment reference (optional, you can add it later)</label><input id="rf" name="ref"></div>`}
  <div class="note small">Cancel before ${deadline(x.date).toLocaleString('en-GB', { weekday: 'short', hour: 'numeric', minute: '2-digit' })} the day before to avoid being charged.</div>
  <div class="row" style="margin-top:16px"><button class="btn" type="submit">Reserve my spot</button><button class="btn ghost" type="button" data-act="closeModal">Not now</button></div></form>`);
}
