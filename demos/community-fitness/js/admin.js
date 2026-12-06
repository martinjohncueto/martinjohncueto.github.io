/* ---------- coach admin ---------- */
const ADMIN_TABS = [['overview', 'Overview'], ['calendar', 'Calendar'], ['bookings', 'Bookings'], ['payments', 'Pending payments'], ['sessions', 'Sessions'], ['events', 'Events'], ['shop', 'Shop & orders'], ['media', 'Photos & videos'], ['customers', 'Fit Peeps'], ['settings', 'Settings']];
const sel = (name, opts, val, attrs) => `<select name="${name}" ${attrs || ''}>${opts.map(o => `<option value="${esc(o[0])}" ${String(o[0]) === String(val) ? 'selected' : ''}>${esc(o[1])}</option>`).join('')}</select>`;
const dd = (title, inner, open) => `<details class="dd" ${open ? 'open' : ''}><summary>${title}</summary><div class="ddb">${inner}</div></details>`;
const owingList = () => db.bookings.filter(b => b.status !== 'cancelled' && b.method !== 'comp' && OWING.includes(b.payStatus) && target(b));
const placeholderChip = u => u && u.guest ? ' <span class="chip">No account yet</span>' : '';
const progName = id => (db.programs.find(p => p.id === id) || {}).name || '';

function vAdmin(q) {
  if (!isAdmin()) return pageHead('Coach admin') + `<div class="wrap s"><div class="empty">${me() ? 'This area is for the coach account only.' : 'Log in with the coach account to continue. <a href="#/login?next=/admin">Log in</a>'}${!hasAdmin() ? ' <a href="#/setup">Create the coach account</a>' : ''}</div></div>`;
  const tab = q.t || 'overview';
  const fn = { overview: aOverview, calendar: aCalendar, bookings: aBookings, payments: aPayments, sessions: aSessions, events: aEvents, shop: aShop, media: aMedia, customers: aCustomers, settings: aSettings }[tab] || aOverview;
  const pend = db.bookings.filter(b => b.status === 'pending').length, owe = owingList().length;
  const badge = { bookings: pend, payments: owe };
  return pageHead('Coach admin', 'Confirm bookings, track payments and run your sessions.') + `<section class="s"><div class="wrap">
  <div class="tabs">${ADMIN_TABS.map(t => `<a href="#/admin?t=${t[0]}" class="${tab === t[0] ? 'on' : ''}">${t[1]}${badge[t[0]] ? `<span class="badge">${badge[t[0]]}</span>` : ''}</a>`).join('')}</div>${fn(q)}</div></section>`;
}

function aOverview() {
  const live = db.bookings.filter(b => b.status !== 'cancelled' && target(b) && !isPast(target(b).date, target(b).time));
  const pend = db.bookings.filter(b => b.status === 'pending');
  const owe = owingList();
  const month = new Date().getMonth(), yr = new Date().getFullYear();
  const inMonth = ts => { const d = new Date(ts); return d.getMonth() === month && d.getFullYear() === yr; };
  const rev = db.bookings.reduce((n, b) => n + (inMonth(b.createdAt) ? (b.paidAmount || 0) : 0), 0) + db.orders.filter(o => o.payStatus === 'paid' && inMonth(o.createdAt)).reduce((n, o) => n + o.total, 0);
  const ordPend = db.orders.filter(o => o.status === 'placed').length;
  const past = owe.filter(b => target(b).date < todayIso()), fut = owe.filter(b => target(b).date >= todayIso());
  const outst = list => list.reduce((n, b) => n + balance(b), 0);
  const hist = db.sessions.filter(s => s.programId === 'brgy' && s.date < todayIso()).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 9).reverse().map(s => {
    const bs = db.bookings.filter(b => b.targetType === 'session' && b.targetId === s.id && b.status !== 'cancelled');
    return { label: fmtDate(s.date, { day: 'numeric', month: 'short' }) + (dispNo(s) ? ' · S' + dispNo(s) : ''), total: bs.length, paid: bs.filter(b => b.payStatus === 'paid').length, comp: bs.filter(b => b.payStatus === 'comp').length, noshow: bs.filter(b => b.attendance === 'noshow').length, open: bs.filter(b => b.payStatus !== 'paid' && b.payStatus !== 'comp' && b.attendance !== 'noshow').length };
  });
  const max = Math.max(1, ...hist.map(h => h.total)), tot = hist.reduce((n, h) => n + h.total, 0) || 1;
  const upcoming = [...db.sessions.filter(s => s.status === 'open' && s.date >= todayIso()).map(s => ({ d: s.date, t: s.time, label: progName(s.programId) + ' · ' + sessLabel(s), key: 'session:' + s.id, n: taken('session', s.id) })), ...db.events.filter(e => e.status === 'open' && e.date >= todayIso()).map(e => ({ d: e.date, t: e.time, label: e.title, key: 'event:' + e.id, n: taken('event', e.id) }))].sort((a, b) => (a.d + a.t).localeCompare(b.d + b.t)).slice(0, 6);
  return `<div class="grid g4"><a class="kpi" href="#/admin?t=bookings"><b>${live.length}</b>upcoming bookings</a><a class="kpi" href="#/admin?t=bookings"><b>${pend.length}</b>awaiting your confirmation</a><a class="kpi" href="#/admin?t=payments"><b>${owe.length}</b>payments to check<div class="small muted">${money(outst(owe))} outstanding. Open the list</div></a><div class="kpi"><b>${money(rev)}</b>collected this month</div><a class="kpi" href="#/admin?t=shop"><b>${ordPend}</b>shirt orders to handle</a></div>
  <div class="grid g2" style="margin-top:14px"><a class="kpi" href="#/admin?t=payments#past"><b>${past.length}</b>past due, session already happened<div class="small muted">${money(outst(past))}</div></a><a class="kpi" href="#/admin?t=payments#future"><b>${fut.length}</b>for upcoming sessions<div class="small muted">${money(outst(fut))}</div></a></div>
  <div class="stack" style="margin-top:22px">
  ${dd(`Next on your calendar · ${upcoming.length}`, upcoming.length ? `<div class="tw"><table><thead><tr><th>When</th><th>What</th><th>Booked</th><th></th></tr></thead><tbody>${upcoming.map(u => `<tr><td>${esc(fmtDate(u.d, { weekday: 'short', day: 'numeric', month: 'short' }))} · ${fmtTime(u.t)}</td><td>${esc(u.label)}</td><td>${u.n}</td><td><a class="btn sm ghost" href="#/admin?t=bookings&s=${encodeURIComponent(u.key)}">Open bookings</a></td></tr>`).join('')}</tbody></table></div><p style="margin-top:10px"><a href="#/admin?t=calendar">Open the full calendar</a></p>` : '<div class="empty">Nothing scheduled. Create a session.</div>', true)}
  ${dd(`Needs your confirmation · ${pend.length}`, pend.length ? `<div class="tw"><table><thead><tr><th>Fit Peep</th><th>Session</th><th>Payment</th><th></th></tr></thead><tbody>${pend.map(b => { const t = target(b), u = userById(b.userId); return `<tr><td>${esc(u ? u.name : '?')}</td><td>${esc(t ? t.title + ' · ' + fmtDate(t.date) : '')}</td><td><span class="chip ${PAY_CLASS[b.payStatus]}">${PAY_LABEL[b.payStatus]}</span> ${esc(METHODS[b.method])}${b.ref ? ' · ' + esc(b.ref) : ''}</td><td><div class="row"><button class="btn sm" data-act="bkConfirm" data-id="${b.id}">Confirm</button><button class="btn sm ghost" data-act="bkPaid" data-id="${b.id}">Confirm + mark paid</button></div></td></tr>`; }).join('')}</tbody></table></div>` : '<div class="empty">Nothing is waiting. New bookings will show up here.</div>', pend.length > 0)}
  ${dd(`Last ${hist.length} Community Circuit sessions`, `<p class="muted small">Calculated from your session records, so edits show up here. Paid ${Math.round(hist.reduce((n, h) => n + h.paid, 0) / tot * 100)}%, did-not-show ${Math.round(hist.reduce((n, h) => n + h.noshow, 0) / tot * 100)}%.</p><div class="card"><div class="bars">${hist.map(h => `<div class="bar"><span>${esc(h.label)}</span><div class="t" title="${h.total} people"><i style="width:${h.paid / max * 100}%;background:var(--court)"></i><i style="width:${h.comp / max * 100}%;background:var(--sun)"></i><i style="width:${h.noshow / max * 100}%;background:var(--pink)"></i><i style="width:${h.open / max * 100}%;background:#C8CEE6"></i></div><span class="muted">${h.total} people</span></div>`).join('')}</div>
  <div class="legend"><span style="--c:var(--court)">Paid</span><span style="--c:var(--sun)">Complimentary</span><span style="--c:var(--pink)">Did not show</span><span style="--c:#C8CEE6">Not paid or not recorded</span></div></div>`, false)}</div>`;
}

/* ---- calendar ---- */
function aCalendar(q) {
  const now = new Date();
  let [y, m] = (q.m || `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`).split('-').map(Number);
  const first = new Date(y, m - 1, 1), days = new Date(y, m, 0).getDate(), lead = (first.getDay() + 6) % 7;
  const ym = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  const key = d => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  const today = todayIso();
  let cells = '';
  for (let i = 0; i < lead; i++) cells += '<div class="cal-c off"></div>';
  for (let d = 1; d <= days; d++) {
    const k = key(d);
    const items = [...db.sessions.filter(s => s.date === k).map(s => ({ t: s.time, pg: s.programId, c: s.status !== 'open', h: !!s.hidden, n: taken('session', s.id), href: `#/admin?t=bookings&pg=${s.programId}&s=${encodeURIComponent('session:' + s.id)}`, tip: `${progName(s.programId)} ${sessLabel(s)} · ${timeRange(s)}` })),
    ...db.events.filter(e => e.date === k).map(e => ({ t: e.time, pg: 'event', c: e.status !== 'open', h: !!e.hidden, n: taken('event', e.id), href: `#/admin?t=bookings&pg=event&s=${encodeURIComponent('event:' + e.id)}`, tip: e.title }))].sort((a, b) => a.t.localeCompare(b.t));
    cells += `<div class="cal-c ${k === today ? 'today' : ''}"><div class="cal-d"><span>${d}</span><button class="cal-add" data-act="calAdd" data-date="${k}" aria-label="Add a session or event on ${esc(fmtDate(k))}">+</button></div>${items.map(i => `<a class="cal-i ${i.c ? 'x' : ''} ${i.h ? 'h' : ''}" style="background:${PROG_COLOR[i.pg]};color:${PROG_FG[i.pg]}" href="${i.href}" title="${esc(i.tip + (i.h ? ' (hidden from Fit Peeps)' : ''))}">${fmtTime(i.t).replace(':00', '')} ${PROG_SHORT[i.pg]}<b>${i.n}</b></a>`).join('')}</div>`;
  }
  const monthName = first.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
  return `<div class="row between" style="margin-bottom:14px"><h3>${esc(monthName)}</h3><div class="row"><a class="btn sm ghost" href="#/admin?t=calendar&m=${ym(new Date(y, m - 2, 1))}">Previous</a><a class="btn sm ghost" href="#/admin?t=calendar">Today</a><a class="btn sm ghost" href="#/admin?t=calendar&m=${ym(new Date(y, m, 1))}">Next</a><button class="btn sm" data-act="sessionForm">Create session</button></div></div>
  <div class="cal-w"><div class="cal"><div class="cal-h">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(x => `<div>${x}</div>`).join('')}</div><div class="cal-g">${cells}</div></div></div>
  <div class="legend">${Object.keys(PROG_COLOR).map(k => `<span style="--c:${PROG_COLOR[k]}">${esc(k === 'event' ? 'Special events' : progName(k))}</span>`).join('')}</div>
  <p class="muted small">The number on each item is how many people are booked. Click an item to open its bookings, or the + on a day to add a session.</p>`;
}

/* ---- pending payments ---- */
function payRow(b, overdue) {
  const t = target(b), u = userById(b.userId) || {};
  const days = Math.round((new Date(todayIso() + 'T12:00:00') - parse(t.date)) / 86400000);
  const remind = u.phone ? `https://wa.me/${digits(u.phone)}?text=${encodeURIComponent(`Hi ${u.name.split(' ')[0]}, a friendly reminder about your balance of ${money(balance(b))} for ${t.title} ${sessLabel(t)} on ${fmtDate(t.date)}. Thank you!`)}` : '';
  return `<tr><td><b>${esc(u.name)}</b>${placeholderChip(u)}<div class="small muted">${esc(u.phone || u.email || 'No contact yet')}</div></td>
  <td>${esc(t.title)} · ${esc(sessLabel(t))}<div class="small muted">${esc(fmtDate(t.date, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }))}</div></td>
  <td>${overdue ? `<span class="chip bad">${days} day${days === 1 ? '' : 's'} overdue</span>` : `<span class="chip blue">${days === 0 ? 'Today' : 'In ' + (-days) + ' day' + (days === -1 ? '' : 's')}</span>`}</td>
  <td>${money(b.amount)}<div class="small muted">Paid ${money(b.paidAmount)}</div></td><td class="bal">${money(balance(b))}</td>
  <td>${esc(METHODS[b.method])}${b.ref ? `<div class="small muted">Ref ${esc(b.ref)}</div>` : ''}${b.note ? `<div class="small muted">${esc(b.note)}</div>` : ''}</td>
  <td><div class="row"><button class="btn sm" data-act="recordPayOpen" data-id="${b.id}">Record payment</button><button class="btn sm ghost" data-act="bkPaid" data-id="${b.id}">Paid in full</button>${remind ? `<a class="btn sm ghost" href="${remind}" target="_blank" rel="noopener">Remind</a>` : ''}<button class="btn sm ghost" data-act="bkEditOpen" data-id="${b.id}">Edit</button></div></td></tr>`;
}
function payTable(list, overdue) {
  if (!list.length) return `<div class="empty">${overdue ? 'No overdue payments.' : 'Nothing outstanding for upcoming sessions.'}</div>`;
  return `<div class="tw"><table><thead><tr><th>Fit Peep</th><th>Session they did not pay for</th><th>Due</th><th>Amount</th><th>Balance</th><th>Method</th><th>Actions</th></tr></thead><tbody>${list.map(b => payRow(b, overdue)).join('')}</tbody></table></div>`;
}
function aPayments() {
  const owe = owingList(), today = todayIso();
  const past = owe.filter(b => target(b).date < today).sort((a, b) => target(b).date.localeCompare(target(a).date));
  const fut = owe.filter(b => target(b).date >= today).sort((a, b) => target(a).date.localeCompare(target(b).date));
  const sum = l => l.reduce((n, b) => n + balance(b), 0);
  return `<p class="muted">Anyone with an unpaid, pending or partial payment. A payment is due on the session date. People who never made an account show as a placeholder, so add their phone number under Fit Peeps to send reminders.</p>
  <div class="stack" style="margin-top:14px"><div id="past">${dd(`Past due · ${past.length} · ${money(sum(past))}`, payTable(past, true), true)}</div><div id="future">${dd(`Upcoming sessions · ${fut.length} · ${money(sum(fut))}`, payTable(fut, false), true)}</div></div>`;
}

/* ---- bookings ---- */
function targetList(pg) {
  const mk = (type, x) => { const bs = db.bookings.filter(b => b.targetType === type && b.targetId === x.id); const pend = bs.filter(b => b.status === 'pending').length; return { key: type + ':' + x.id, d: x.date, t: x.time, pend, n: bs.filter(b => b.status !== 'cancelled').length, label: `${type === 'session' ? sessLabel(x) : x.title} · ${fmtDate(x.date, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}` }; };
  if (pg === 'event') return db.events.map(e => mk('event', e));
  return db.sessions.filter(s => s.programId === pg).map(s => mk('session', s));
}
function aBookings(q) {
  let pg = q.pg;
  if (q.s) { const [ty, id] = q.s.split(':'); const x = ty === 'event' ? db.events.find(e => e.id === id) : db.sessions.find(s => s.id === id); if (x) pg = ty === 'event' ? 'event' : x.programId; }
  pg = pg || 'brgy';
  const tabs = [...db.programs.map(p => [p.id, p.name]), ['event', 'Special events']];
  const pendBy = id => id === 'event' ? db.bookings.filter(b => b.targetType === 'event' && b.status === 'pending').length : db.bookings.filter(b => b.status === 'pending' && b.targetType === 'session' && (db.sessions.find(s => s.id === b.targetId) || {}).programId === id).length;
  const tl = targetList(pg), today = todayIso();
  const needs = tl.filter(x => x.pend).sort((a, b) => a.d.localeCompare(b.d));
  const upc = tl.filter(x => !x.pend && x.d >= today).sort((a, b) => a.d.localeCompare(b.d));
  const pst = tl.filter(x => !x.pend && x.d < today).sort((a, b) => b.d.localeCompare(a.d));
  const nextUp = needs[0] || upc[0] || pst[0];
  const key = (q.s && tl.some(x => x.key === q.s)) ? q.s : (nextUp ? nextUp.key : '');
  const opt = x => `<option value="${x.key}" ${x.key === key ? 'selected' : ''}>${esc(x.label)}${x.pend ? ` · ${x.pend} to confirm` : ''} · ${x.n} booked</option>`;
  const head = `<div class="tabs">${tabs.map(t => `<a href="#/admin?t=bookings&pg=${t[0]}" class="${pg === t[0] ? 'on' : ''}">${esc(t[1])}${pendBy(t[0]) ? `<span class="badge">${pendBy(t[0])}</span>` : ''}</a>`).join('')}</div>`;
  if (!tl.length) return head + `<div class="empty">No ${pg === 'event' ? 'events' : 'sessions'} here yet. <a href="#/admin?t=${pg === 'event' ? 'events' : 'sessions'}">Create one</a></div>`;
  const [type, id] = key.split(':');
  const rows = db.bookings.filter(b => b.targetType === type && b.targetId === id).sort((a, b) => (a.status === 'pending' ? 0 : 1) - (b.status === 'pending' ? 0 : 1) || a.createdAt - b.createdAt);
  const t = target({ targetType: type, targetId: id });
  const active = rows.filter(b => b.status !== 'cancelled');
  return head + `<div class="row between" style="margin-bottom:14px"><div class="field" style="margin:0;min-width:280px;flex:1"><label for="tsel">Session or event (sessions with people to confirm are listed first)</label><select id="tsel" data-chg="pickTarget" data-pg="${pg}">
  ${needs.length ? `<optgroup label="Needs your confirmation">${needs.map(opt).join('')}</optgroup>` : ''}${upc.length ? `<optgroup label="Upcoming">${upc.map(opt).join('')}</optgroup>` : ''}${pst.length ? `<optgroup label="Past (all editable)">${pst.map(opt).join('')}</optgroup>` : ''}</select></div>
  <div class="row"><button class="btn sm" data-act="walkinOpen" data-key="${key}">Add walk-in or manual booking</button><button class="btn sm ghost" data-act="exportBk" data-key="${key}">Export CSV</button></div></div>
  ${t ? `<p class="muted small">${active.reduce((n, b) => n + b.qty, 0)} ${isUnl(t) ? 'booked, unlimited slots' : 'of ' + t.slots + ' slots booked'} · ${money(active.reduce((n, b) => n + (b.paidAmount || 0), 0))} collected · ${active.filter(b => OWING.includes(b.payStatus)).length} payments to check · ${rows.filter(b => b.status === 'pending').length} to confirm</p>` : ''}
  ${rows.length ? `<div class="tw"><table><thead><tr><th>Fit Peep</th><th>Qty</th><th>Method</th><th>Payment</th><th>Paid / total</th><th>Booking</th><th>Attendance</th><th>Actions</th></tr></thead><tbody>
  ${rows.map(b => { const u = userById(b.userId) || {}; return `<tr><td><b>${esc(u.name)}</b>${placeholderChip(u)}<div class="small muted">${esc(u.phone || u.email || '')}</div></td><td>${b.qty}</td>
  <td>${sel('m', Object.entries(METHODS), b.method, `data-chg="bkMethod" data-id="${b.id}"`)}${b.ref ? `<div class="small muted">Ref ${esc(b.ref)}</div>` : ''}</td>
  <td>${sel('p', Object.entries(PAY_LABEL), b.payStatus, `data-chg="bkPay" data-id="${b.id}"`)}</td>
  <td>${money(b.paidAmount)} / ${money(b.amount)}${balance(b) && b.payStatus !== 'comp' && b.payStatus !== 'unrecorded' && b.status !== 'cancelled' ? `<div class="bal small">Balance ${money(balance(b))}</div>` : ''}${b.note ? `<div class="small muted">${esc(b.note)}</div>` : ''}</td>
  <td><span class="chip ${BK_CLASS[b.status]}">${BK_LABEL[b.status]}</span>${b.lateCancel ? '<div class="small" style="color:var(--bad)">Late cancel: charge</div>' : ''}</td>
  <td>${b.attendance === 'going' ? '<span class="chip blue">Coming</span>' : b.attendance === 'attended' ? '<span class="chip ok">Attended</span>' : b.attendance === 'noshow' ? '<span class="chip bad">Did not show</span>' : '<span class="muted small">Not set</span>'}</td>
  <td><div class="row">${b.status === 'pending' ? `<button class="btn sm" data-act="bkConfirm" data-id="${b.id}">Confirm</button>` : ''}${b.status !== 'cancelled' ? `<button class="btn sm" data-act="recordPayOpen" data-id="${b.id}">Record payment</button><button class="btn sm ghost" data-act="bkAttended" data-id="${b.id}">Attended</button><button class="btn sm ghost" data-act="bkNoshow" data-id="${b.id}">No-show</button>` : ''}<button class="btn sm ghost" data-act="bkEditOpen" data-id="${b.id}">Edit</button></div></td></tr>`; }).join('')}</tbody></table></div>` : '<div class="empty">No bookings for this one yet.</div>'}`;
}

/* ---- sessions ---- */
function sessRow(s) {
  return `<tr><td>${esc(dispNo(s) || '·')}${s.status === 'cancelled' && s.no ? `<div class="small muted">was ${s.no}</div>` : ''}</td><td>${esc(fmtDate(s.date, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }))}<div class="small muted">${timeRange(s)}</div>${s.note ? `<div class="small muted">${esc(s.note)}</div>` : ''}</td><td>${money(s.price)}</td><td>${esc(slotsCount('session', s))}</td><td><span class="chip ${s.status === 'open' ? 'ok' : 'bad'}">${s.status === 'open' ? 'Open' : 'Cancelled'}</span>${s.hidden ? ' <span class="chip">Hidden</span>' : ''}</td><td><div class="row"><a class="btn sm ghost" href="#/admin?t=bookings&pg=${s.programId}&s=${encodeURIComponent('session:' + s.id)}">Bookings</a><button class="btn sm ghost" data-act="sessionForm" data-id="${s.id}">Edit</button><button class="btn sm ghost" data-act="hideToggle" data-kind="session" data-id="${s.id}">${s.hidden ? 'Show' : 'Hide'}</button><button class="btn sm ${s.status === 'open' ? 'danger' : 'ghost'}" data-act="sessionToggle" data-id="${s.id}">${s.status === 'open' ? 'Cancel' : 'Reopen'}</button></div></td></tr>`;
}
function aSessions() {
  const head = '<thead><tr><th>No.</th><th>Date and time</th><th>Price</th><th>Booked</th><th>Status</th><th></th></tr></thead>';
  const tbl = l => l.length ? `<div class="tw"><table>${head}<tbody>${l.map(sessRow).join('')}</tbody></table></div>` : '<div class="empty">None yet.</div>';
  return `<div class="row" style="margin-bottom:16px"><button class="btn" data-act="sessionForm">Create session</button></div>
  <div class="stack">${db.programs.map((p, i) => {
    const mine = db.sessions.filter(s => s.programId === p.id);
    const up = mine.filter(s => s.date >= todayIso()).sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));
    const past = mine.filter(s => s.date < todayIso()).sort((a, b) => b.date.localeCompare(a.date));
    return dd(`<span class="dot" style="background:${PROG_COLOR[p.id] || '#999'}"></span>${esc(p.name)} · ${up.length} upcoming · ${past.length} past`,
      `<div class="row" style="margin-bottom:12px">${p.dow === null || p.dow === undefined ? '<span class="muted small">Personal training slots are added one by one with Create session.</span>' : `<button class="btn sm" data-act="genAsk" data-p="${p.id}">Add next 4 sessions</button>`}<button class="btn sm ghost" data-act="programForm" data-id="${p.id}">Edit program</button></div>
      ${dd(`Upcoming · ${up.length}`, tbl(up), true)}<div style="height:10px"></div>${dd(`Past · ${past.length}`, tbl(past), false)}`, i === 0);
  }).join('')}</div>
  <p class="muted small" style="margin-top:14px">Community Circuit past sessions were imported from your sheet. Session 58 (Nov 29) has no attendance list yet: open its bookings and use "Add walk-in".</p>`;
}
function evRow(e) {
  return `<tr><td><b>${esc(e.title)}</b><div class="small muted">${e.paid === false ? 'Free event' : 'Paid event'}</div></td><td>${esc(fmtDate(e.date, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }))} · ${fmtTime(e.time)}</td><td>${e.paid === false ? 'Free' : money(e.price)}</td><td>${esc(slotsCount('event', e))}</td><td><span class="chip ${e.status === 'open' ? 'ok' : 'bad'}">${e.status === 'open' ? 'Open' : 'Cancelled'}</span>${e.hidden ? ' <span class="chip">Hidden</span>' : ''}</td><td><div class="row"><a class="btn sm ghost" href="#/admin?t=bookings&pg=event&s=${encodeURIComponent('event:' + e.id)}">Bookings</a><button class="btn sm ghost" data-act="eventForm" data-id="${e.id}">Edit</button><button class="btn sm ghost" data-act="hideToggle" data-kind="event" data-id="${e.id}">${e.hidden ? 'Show' : 'Hide'}</button><button class="btn sm ${e.status === 'open' ? 'danger' : 'ghost'}" data-act="eventToggle" data-id="${e.id}">${e.status === 'open' ? 'Cancel event' : 'Reopen'}</button></div></td></tr>`;
}
function aEvents() {
  const up = db.events.filter(e => e.date >= todayIso()).sort((a, b) => a.date.localeCompare(b.date)), past = db.events.filter(e => e.date < todayIso()).sort((a, b) => b.date.localeCompare(a.date));
  const tbl = l => l.length ? `<div class="tw"><table><thead><tr><th>Event</th><th>Date</th><th>Price</th><th>Booked</th><th>Status</th><th></th></tr></thead><tbody>${l.map(evRow).join('')}</tbody></table></div>` : '<div class="empty">None yet. Create one for a theme day, birthday workout or charity session.</div>';
  return `<div class="row" style="margin-bottom:14px"><button class="btn" data-act="eventForm">Create special event</button></div><div class="stack">${dd(`Upcoming · ${up.length}`, tbl(up), true)}${dd(`Past · ${past.length}`, tbl(past), false)}</div>`;
}
function aShop() {
  const ords = [...db.orders].sort((a, b) => b.createdAt - a.createdAt);
  return `<div class="row between" style="margin-bottom:12px"><h3>Products</h3><button class="btn" data-act="productForm">Add product</button></div>
  <div class="grid g3">${db.products.map(p => `<div class="card"><div class="mini"><img src="${esc(img(p.image))}" alt=""><div><b>${esc(p.name)}</b> ${p.active ? '' : '<span class="chip">Hidden</span>'}<div class="small muted">${money(p.price)} · stock ${p.stock}</div></div></div><button class="btn sm ghost" style="margin-top:10px" data-act="productForm" data-id="${p.id}">Edit</button></div>`).join('')}</div>
  <div style="margin-top:24px">${dd(`Orders · ${ords.length}`, ords.length ? `<div class="tw"><table><thead><tr><th>Order</th><th>Fit Peep</th><th>Items (name on hem)</th><th>Total</th><th>Payment</th><th>Status</th></tr></thead><tbody>${ords.map(o => { const u = userById(o.userId) || {}; return `<tr><td>${o.id.slice(0, 5).toUpperCase()}<div class="small muted">${new Date(o.createdAt).toLocaleDateString('en-GB')}</div></td><td>${esc(u.name)}<div class="small muted">${esc(u.phone || '')}</div></td><td class="small">${o.items.map(i => `${i.qty}× ${esc(i.name)}, ${esc(i.cut)} ${esc(i.size)}: <b>${esc(i.shirtName)}</b>`).join('<br>')}</td><td>${money(o.total)}<div class="small muted">${esc(METHODS[o.method])}${o.ref ? ' · ' + esc(o.ref) : ''}</div></td><td>${sel('p', Object.entries(PAY_LABEL), o.payStatus, `data-chg="ordPay" data-id="${o.id}"`)}</td><td>${sel('s', [['placed', 'Awaiting coach'], ['ready', 'Ready for pickup'], ['delivered', 'Delivered'], ['cancelled', 'Cancelled']], o.status, `data-chg="ordStatus" data-id="${o.id}"`)}</td></tr>`; }).join('')}</tbody></table></div>` : '<div class="empty">No orders yet.</div>', true)}</div>`;
}
function aMedia() {
  return `<div class="card" style="max-width:640px"><h3>Add photos or a video</h3><form data-form="media" style="margin-top:14px">
  <div class="field"><label>Photos (select as many as you like)</label><input type="file" name="photos" accept="image/*" multiple></div>
  <div class="field"><label>Video file (MP4, under 3 MB)</label><input type="file" name="video" accept="video/*"></div>
  <div class="field"><label>Or a video link (YouTube link or direct MP4 link)</label><input name="link" placeholder="https://"></div>
  <div class="grid g2"><div class="field"><label>Caption (applies to all photos added now)</label><input name="caption"></div><div class="field"><label>Session date</label><input name="date" type="date" value="${todayIso()}"></div></div>
  <button class="btn" type="submit">Add to gallery</button><p class="small muted" style="margin-top:10px">Photos are resized to fit. Files are stored in this browser, which holds roughly 5 MB in total, so keep videos short or use a link.</p></form></div>
  <div style="margin-top:24px">${dd(`Gallery · ${db.media.length}`, db.media.length ? `<div class="gal">${db.media.map(m => `<div>${mediaTile(m)}<button class="btn sm danger" style="margin-top:8px" data-act="mediaDelete" data-id="${m.id}">Remove</button></div>`).join('')}</div>` : '<div class="empty">The gallery is empty.</div>', true)}</div>`;
}
function aCustomers(q) {
  q = q || {};
  const all = db.users.filter(u => u.role !== 'admin').sort((a, b) => a.name.localeCompare(b.name));
  const pf = q.pf || 'all';
  const inCat = u => pf === 'all' ? true : pf === 'none' ? !(u.programs || []).length : (u.programs || []).includes(pf);
  const list = all.filter(inCat);
  const withAcc = list.filter(u => !u.guest), guests = list.filter(u => u.guest);
  const cnt = id => id === 'all' ? all.length : id === 'none' ? all.filter(u => !(u.programs || []).length).length : all.filter(u => (u.programs || []).includes(id)).length;
  const tabs = [['all', 'All'], ...db.programs.map(p => [p.id, p.name]), ['none', 'No category']];
  const cats = u => (u.programs || []).map(id => `<span class="chip" style="background:${PROG_COLOR[id] || '#ddd'};color:${PROG_FG[id] || '#000'}">${esc(progName(id))}</span>`).join(' ') || '<span class="muted small">None</span>';
  const tbl = l => l.length ? `<div class="tw"><table><thead><tr><th>Name</th><th>Programs</th><th>Contact</th><th>Sessions</th><th>Owes</th><th>No-shows</th><th></th></tr></thead><tbody>${l.map(u => { const b = db.bookings.filter(x => x.userId === u.id && x.status !== 'cancelled'); const owe = b.filter(x => OWING.includes(x.payStatus) && x.method !== 'comp').reduce((n, x) => n + balance(x), 0); return `<tr><td><b>${esc(u.name)}</b>${placeholderChip(u)}${u.mustChange ? ' <span class="chip">Temp password</span>' : ''}</td><td>${cats(u)}</td><td class="small">${esc(u.email || '')}<br>${esc(u.phone || '')}</td><td>${b.length}</td><td>${owe ? `<span class="bal">${money(owe)}</span>` : '·'}</td><td>${b.filter(x => x.attendance === 'noshow').length}</td><td><div class="row"><button class="btn sm ghost" data-act="custEdit" data-id="${u.id}">Edit</button>${u.guest ? `<button class="btn sm" data-act="linkOpen" data-id="${u.id}">Link to account</button>` : `<button class="btn sm ghost" data-act="resetPass" data-id="${u.id}">Reset password</button>`}</div></td></tr>`; }).join('')}</tbody></table></div>` : '<div class="empty">Nobody in this category yet.</div>';
  return `<p class="muted">Your Fit Peeps. Give each one a category (one or more programs) with Edit. Placeholder accounts have no login: link them to a real account once that person signs up.</p>
  <div class="row" style="margin:12px 0"><button class="btn sm" data-act="addPeep">Add Fit Peep account</button></div>
  <div class="note" style="margin-bottom:14px"><b>Where accounts live:</b> accounts are saved in the browser they were created in. A Fit Peep who signs up on their own phone will not appear here until the site runs on a hosted database.</div>
  <div class="tabs">${tabs.map(t => `<a href="#/admin?t=customers&pf=${t[0]}" class="${pf === t[0] ? 'on' : ''}">${esc(t[1])} (${cnt(t[0])})</a>`).join('')}</div>
  <div class="stack">${dd(`With an account · ${withAcc.length}`, tbl(withAcc), true)}${dd(`Placeholder accounts · ${guests.length}`, tbl(guests), pf !== 'all')}</div>`;
}
function aSettings() {
  const s = db.settings, f = (n, l, t) => `<div class="field"><label>${l}</label>${t === 'area' ? `<textarea name="${n}">${esc(s[n])}</textarea>` : `<input name="${n}" value="${esc(s[n])}" ${t === 'num' ? 'type="number" min="0"' : ''}>`}</div>`;
  return `<div class="stack"><form class="card" data-form="settings" style="max-width:720px"><h3>Studio and payment details</h3><div class="grid g2" style="margin-top:14px">
  ${f('brand', 'Site title')}${f('coach', 'Coach name')}${f('venue', 'Venue')}${f('area', 'Area')}${f('mapUrl', 'Google Maps link')}${f('tagline', 'Tagline')}${f('price', 'Default price per person (AED)', 'num')}${f('slots', 'Default slots (leave 0 for unlimited)', 'num')}${f('whatsapp', 'WhatsApp number (with country code)')}${f('email', 'Contact email')}</div>
  <h3 style="margin:10px 0 12px">Social links</h3><div class="grid g2">${f('igMain', 'Instagram · Community Fitness')}${f('igBrgy', 'Instagram · Community Circuit')}${f('igYouth', 'Instagram · Youth')}${f('facebook', 'Facebook page link (placeholder)')}${f('tiktok', 'TikTok link (placeholder)')}</div>
  <h3 style="margin:10px 0 12px">Payments</h3>${f('ziinaLink', 'Ziina payment link')}${f('enbd', 'ENBD account details shown to Fit Peeps', 'area')}${f('wio', 'Wio account details shown to Fit Peeps', 'area')}${f('cashNote', 'Cash payment note')}
  <button class="btn" type="submit">Save settings</button></form>
  <div class="card" style="max-width:720px"><h3>Backup</h3><p class="muted small" style="margin-top:8px">This site stores data in this browser. Export a backup regularly, and move to a hosted database before sharing the link publicly.</p>
  <div class="row"><button class="btn sm" data-act="backup">Export backup</button><label class="btn sm ghost" style="margin:0;cursor:pointer">Import backup<input type="file" accept=".json" data-chg="restore" style="display:none"></label><button class="btn sm danger" data-act="resetAll">Reset everything</button></div></div></div>`;
}

/* ---------- admin forms ---------- */
function fld(n, l, v, t, extra) { return `<div class="field"><label>${l}</label><input name="${n}" type="${t || 'text'}" value="${esc(v ?? '')}" ${extra || ''}></div>`; }
const slotsField = v => `<div class="field"><label for="slt">Slots</label><input id="slt" name="slots" type="number" min="1" value="${v || ''}" ${v ? '' : 'disabled'}><label class="chk"><input type="checkbox" name="unlimited" ${v ? '' : 'checked'}> Unlimited slots</label></div>`;
const hideField = v => `<div class="field"><label class="chk"><input type="checkbox" name="hidden" ${v ? 'checked' : ''}> Hide from Fit Peeps (only you can see it; people already booked still see their booking)</label></div>`;
const colorField = v => `<div class="field"><label for="clr">Accent color (click the box)</label><input id="clr" class="colorbox" name="color" type="color" value="${esc(v)}"></div>`;
function sessionForm(id, date) {
  const prog = db.programs[0];
  const s = db.sessions.find(x => x.id === id) || { programId: 'brgy', no: Math.max(58, ...db.sessions.filter(x => x.programId === 'brgy').map(x => x.no || 0)) + 1, date: date || nextDays(0, 1)[0], time: '14:30', end: '15:30', venue: db.settings.venue + ', ' + db.settings.area, price: db.settings.price, slots: db.settings.slots, note: '' };
  openModal(`<h3>${id ? 'Edit session' : 'Create session'}</h3><form data-form="session" data-id="${id || ''}" style="margin-top:14px"><div class="grid g2">
  <div class="field"><label>Program</label>${sel('programId', db.programs.map(p => [p.id, p.name]), s.programId)}</div>${fld('no', 'Session number (blank for a special session)', s.no || '', 'number')}
  ${fld('date', 'Date', s.date, 'date', 'required')}${fld('time', 'Start time', s.time, 'time', 'required')}${fld('end', 'End time', s.end || addMins(s.time, 60), 'time')}${fld('price', 'Price per person (AED)', s.price, 'number', 'min="0"')}${slotsField(s.slots)}</div>
  ${fld('venue', 'Venue', s.venue)}${fld('note', 'Note or theme shown to Fit Peeps (optional)', s.note)}
  ${hideField(s.hidden)}
  <div class="row"><button class="btn" type="submit">Save session</button><button class="btn ghost" type="button" data-act="closeModal">Cancel</button>${id ? `<button class="btn danger" type="button" data-act="sessionDelete" data-id="${id}">Delete session</button>` : ''}</div></form>`);
}
function calAddOpen(date) {
  openModal(`<h3>Add on ${esc(fmtDate(date, { weekday: 'long', day: 'numeric', month: 'long' }))}</h3><div class="cal-pick"><button class="btn" data-act="sessionForm" data-date="${date}">Create a session</button><button class="btn ghost" data-act="eventForm" data-date="${date}">Create a special event</button><button class="btn ghost" data-act="closeModal">Cancel</button></div>`);
}
function eventForm(id, date) {
  const e = db.events.find(x => x.id === id) || { title: '', date: date || nextDays(0, 1)[0], time: '14:30', venue: db.settings.venue + ', ' + db.settings.area, price: db.settings.price, paid: true, slots: 30, color: '#FF5C93', dress: '', desc: '' };
  const free = e.paid === false;
  openModal(`<h3>${id ? 'Edit event' : 'Create special event'}</h3><form data-form="event" data-id="${id || ''}" style="margin-top:14px">
  ${fld('title', 'Event name', e.title, 'text', 'required')}<div class="grid g2">${fld('date', 'Date', e.date, 'date', 'required')}${fld('time', 'Start time', e.time, 'time', 'required')}
  <div class="field"><label>Is this event paid?</label>${sel('paid', [['paid', 'Paid event'], ['free', 'Free event']], free ? 'free' : 'paid')}</div>${fld('price', 'Price per person (AED)', free ? 0 : e.price, 'number', `min="0" ${free ? 'disabled' : ''}`)}${slotsField(e.slots)}${colorField(e.color)}</div>
  ${fld('dress', 'Dress code or theme (optional)', e.dress)}${fld('venue', 'Venue', e.venue)}<div class="field"><label>Description</label><textarea name="desc">${esc(e.desc)}</textarea></div>
  <div class="field"><label>Event picture or banner (optional)</label>${e.banner ? `<img class="evimg" style="max-width:320px;border-radius:10px;margin-bottom:8px" src="${esc(e.banner)}" alt="Current banner">` : ''}<input type="file" name="banner" accept="image/*">${e.banner ? '<label class="chk"><input type="checkbox" name="removeBanner"> Remove the current banner</label>' : ''}</div>
  ${hideField(e.hidden)}
  <div class="row"><button class="btn" type="submit">Save event</button><button class="btn ghost" type="button" data-act="closeModal">Cancel</button></div></form>`);
}
function programForm(id) {
  const p = db.programs.find(x => x.id === id); if (!p) return;
  openModal(`<h3>Edit ${esc(p.name)}</h3><form data-form="program" data-id="${id}" style="margin-top:14px">${fld('name', 'Name', p.name)}${fld('tag', 'Short label', p.tag)}<div class="field"><label>Description</label><textarea name="desc">${esc(p.desc)}</textarea></div>${fld('when', 'Schedule text', p.when)}${fld('where', 'Location text', p.where)}<div class="grid g2">${fld('price', 'Price (AED)', p.price, 'number', 'min="0"')}${slotsField(p.slots)}</div><div class="field"><label>Banner image (optional)</label><input type="file" name="banner" accept="image/*"></div><div class="row"><button class="btn" type="submit">Save program</button><button class="btn ghost" type="button" data-act="closeModal">Cancel</button></div></form>`);
}
function productForm(id) {
  const p = db.products.find(x => x.id === id) || { name: '', price: 55, desc: '', image: '', sleeves: 'With sleeves', sizes: ['XS', 'S', 'M', 'L', 'XL'], stock: 50, active: true };
  openModal(`<h3>${id ? 'Edit product' : 'Add product'}</h3><form data-form="product" data-id="${id || ''}" style="margin-top:14px">${fld('name', 'Name', p.name, 'text', 'required')}<div class="field"><label>Description</label><textarea name="desc">${esc(p.desc)}</textarea></div><div class="grid g2">${fld('price', 'Price (AED)', p.price, 'number', 'min="0"')}${fld('stock', 'Stock', p.stock, 'number', 'min="0"')}</div>${fld('sizes', 'Sizes (comma separated)', p.sizes.join(', '))}<div class="field"><label>Product image</label><input type="file" name="image" accept="image/*"></div><div class="field"><label class="chk"><input type="checkbox" name="active" ${p.active ? 'checked' : ''}> Show in shop</label></div><div class="row"><button class="btn" type="submit">Save product</button><button class="btn ghost" type="button" data-act="closeModal">Cancel</button></div></form>`);
}
function walkinOpen(key) {
  openModal(`<h3>Add walk-in or manual booking</h3><p class="muted small" style="margin-top:6px">For people who signed up in the WhatsApp group or paid you directly. If they have no account, a placeholder is created.</p><form data-form="walkin" data-key="${key}" style="margin-top:14px">${fld('name', 'Name', '', 'text', 'required')}${fld('phone', 'Phone (optional)', '')}<div class="grid g2"><div class="field"><label>Method</label>${sel('method', Object.entries(METHODS), 'cash')}</div><div class="field"><label>Payment</label>${sel('payStatus', Object.entries(PAY_LABEL).filter(x => ['unpaid', 'pending', 'partial', 'paid', 'comp'].includes(x[0])), 'paid')}</div></div>${fld('paidAmount', 'Amount paid so far (AED, for partial)', '', 'number', 'min="0" step="0.01"')}<div class="row"><button class="btn" type="submit">Add booking</button><button class="btn ghost" type="button" data-act="closeModal">Cancel</button></div></form>`);
}
function recordPayOpen(id) {
  const b = db.bookings.find(x => x.id === id), u = userById(b.userId) || {}, t = target(b);
  openModal(`<h3>Record a payment</h3><p class="muted small" style="margin-top:6px">${esc(u.name)} · ${esc(t ? t.title + ' ' + sessLabel(t) + ' · ' + fmtDate(t.date) : '')}<br>Total ${money(b.amount)} · paid ${money(b.paidAmount)} · <b class="bal">balance ${money(balance(b))}</b></p>
  <form data-form="recordPay" data-id="${id}" style="margin-top:14px">${fld('amount', 'Amount received now (AED)', balance(b) || b.amount, 'number', 'min="0" step="0.01" required')}<div class="field"><label>Method</label>${sel('method', Object.entries(METHODS).filter(x => x[0] !== 'comp'), b.method === 'comp' ? 'cash' : b.method)}</div>${fld('ref', 'Reference (optional)', b.ref || '')}<p class="small muted">If the amount is less than the balance, the booking is marked as partially paid and stays in Pending payments.</p><div class="row"><button class="btn" type="submit">Save payment</button><button class="btn ghost" type="button" data-act="closeModal">Cancel</button></div></form>`);
}
function bkEditOpen(id) {
  const b = db.bookings.find(x => x.id === id), u = userById(b.userId) || {};
  openModal(`<h3>Edit booking · ${esc(u.name)}</h3><form data-form="bookingEdit" data-id="${id}" style="margin-top:14px"><div class="grid g2">${fld('qty', 'People', b.qty, 'number', 'min="1"')}${fld('amount', 'Total amount (AED)', b.amount, 'number', 'min="0" step="0.01"')}${fld('paidAmount', 'Paid so far (AED)', b.paidAmount, 'number', 'min="0" step="0.01"')}<div class="field"><label>Method</label>${sel('method', Object.entries(METHODS), b.method)}</div><div class="field"><label>Payment status</label>${sel('payStatus', Object.entries(PAY_LABEL), b.payStatus)}</div><div class="field"><label>Booking</label>${sel('status', Object.entries(BK_LABEL), b.status)}</div><div class="field"><label>Attendance</label>${sel('attendance', [['', 'Not set'], ['going', 'Coming'], ['attended', 'Attended'], ['noshow', 'Did not show']], b.attendance || '')}</div>${fld('ref', 'Reference', b.ref || '')}</div>${fld('note', 'Note', b.note || '')}
  <div class="row"><button class="btn" type="submit">Save booking</button><button class="btn ghost" type="button" data-act="closeModal">Cancel</button><button class="btn danger" type="button" data-act="bkDelete" data-id="${id}">Delete booking</button></div></form>`);
}
function progChecks(sel_) { return `<div class="field"><label>Category (tick one or more programs)</label><div class="row" style="gap:14px">${db.programs.map(p => `<label class="chk"><input type="checkbox" name="programs" value="${p.id}" ${(sel_ || []).includes(p.id) ? 'checked' : ''}> ${esc(p.name)}</label>`).join('')}</div></div>`; }
function linkOpen(id) {
  const g = userById(id); if (!g) return;
  const accs = db.users.filter(u => !u.guest && u.role !== 'admin');
  const bk = db.bookings.filter(b => b.userId === id).length;
  openModal(`<h3>Link ${esc(g.name)} to an account</h3><p class="muted small" style="margin-top:6px">${bk} booking${bk === 1 ? '' : 's'} and any orders move to the account you choose, and this placeholder is removed.</p>${accs.length ? `<form data-form="link" data-id="${id}" style="margin-top:14px"><div class="field"><label>Account</label>${sel('to', accs.map(u => [u.id, u.name + ' · ' + u.email]), accs[0].id)}</div><div class="row"><button class="btn" type="submit">Link accounts</button><button class="btn ghost" type="button" data-act="closeModal">Cancel</button></div></form>` : '<div class="empty" style="margin-top:14px">No Fit Peep has an account yet. People who sign up with the same email or phone are linked automatically.</div>'}`);
}
function addPeepOpen() {
  openModal(`<h3>Add Fit Peep account</h3><p class="muted small" style="margin-top:6px">Creates a login with a temporary password. They must choose their own at first login.</p><form data-form="addPeep" style="margin-top:14px">${fld('name', 'Name', '', 'text', 'required')}${fld('email', 'Email', '', 'email', 'required')}${fld('phone', 'WhatsApp / phone', '')}${progChecks([])}<div class="field" id="err" role="alert" style="color:var(--bad);font-weight:600"></div><div class="row"><button class="btn" type="submit">Create account</button><button class="btn ghost" type="button" data-act="closeModal">Cancel</button></div></form>`);
}
function custEdit(id) {
  const u = userById(id); if (!u) return;
  openModal(`<h3>Edit ${esc(u.name)}</h3><form data-form="customerEdit" data-id="${id}" style="margin-top:14px">${fld('name', 'Name', u.name, 'text', 'required')}${fld('phone', 'WhatsApp / phone', u.phone)}${u.guest ? fld('email', 'Email (optional)', u.email, 'email') : ''}${progChecks(u.programs)}<p class="small muted">${u.guest ? 'This is a placeholder account. They can sign up later with their own email.' : 'Email changes are made by the Fit Peep.'}</p><div class="row"><button class="btn" type="submit">Save</button><button class="btn ghost" type="button" data-act="closeModal">Cancel</button></div></form>`);
}
