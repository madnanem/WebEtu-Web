// ===== CONFIG: API du MESRS (appelée directement depuis le navigateur) =====
// Ton serveur Express local fait le lien avec PROGRES (pas de CORS).
// Servi par Express (port 5000) : même origine. Sinon (Live Server, etc.) : http://localhost:5000
const SERVER = location.port === '5000' ? '' : 'http://localhost:5000';

// ===== État =====
const $ = s => document.querySelector(s);
const app = $('#app');
let auth = null, lang = localStorage.getItem('webetu_lang') || 'en', theme = localStorage.getItem('webetu_theme') || 'light';
try { auth = JSON.parse(localStorage.getItem('webetu_auth')); } catch (e) {}
const t = (p) => p.split('.').reduce((o, k) => o && o[k], TR[lang]) || p;
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

function applyPrefs() {
  document.documentElement.dataset.theme = theme;
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  localStorage.setItem('webetu_lang', lang);
  localStorage.setItem('webetu_theme', theme);
}

// ===== Appels API =====
async function call(path, opts = {}) {
  let r;
  try {
    r = await fetch(SERVER + path, { ...opts, headers: { 'Content-Type': 'application/json', ...(auth ? { Authorization: auth.token } : {}), ...opts.headers } });
  } catch (e) {
    throw new Error('Serveur local injoignable. Lance-le avec: cd server && node index.js');
  }
  if (r.status === 401 && auth && !opts.noLogout) { logout(); throw new Error('Session expirée.'); }
  const text = await r.text();
  let data; try { data = JSON.parse(text); } catch (e) { data = text; }
  if (!r.ok) { const m = data && (data.error || data.message); throw new Error(m ? (typeof m === 'string' ? m : JSON.stringify(m)) : 'Erreur ' + r.status); }
  return data;
}
const st = p => call('/api/student' + p);

async function login(username, password) {
  const d = await call('/api/auth/login', { method: 'POST', body: JSON.stringify({ username, password }), noLogout: true });
  auth = { token: d.token, uuid: d.uuid, userId: d.userId, individuId: d.idIndividu, etablissementId: d.etablissementId, username: d.username };
  localStorage.setItem('webetu_auth', JSON.stringify(auth));
}
function logout() { localStorage.removeItem('webetu_auth'); auth = null; location.hash = '#/login'; render(); }

// ===== Affichage générique des données =====
const hidden = k => /^id$|^id[A-Z]|Id$|uuid/i.test(k);
const pretty = k => k.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[_.]/g, ' ');
function flat(o, pre = '', out = {}) {
  for (const [k, v] of Object.entries(o || {})) {
    if (hidden(k)) continue;
    if (v && typeof v === 'object' && !Array.isArray(v)) flat(v, pre + k + '.', out);
    else if (!Array.isArray(v) && v !== null && v !== '') out[pre + k] = v;
  }
  return out;
}
const label = k => pretty(k.split('.').pop());
function view(data) {
  if (Array.isArray(data)) {
    if (!data.length) return `<div class="empty">${esc(t('common.noData'))}</div>`;
    const rows = data.map(r => flat(r)), keys = [...new Set(rows.flatMap(Object.keys))];
    return `<div class="tw"><table><thead><tr>${keys.map(k => `<th>${esc(label(k))}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${keys.map(k => `<td>${esc(r[k])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  }
  if (data && typeof data === 'object') {
    const f = flat(data), keys = Object.keys(f);
    if (!keys.length) return `<div class="empty">${esc(t('common.noData'))}</div>`;
    return `<dl>${keys.map(k => `<div><dt>${esc(label(k))}</dt><dd>${esc(f[k])}</dd></div>`).join('')}</dl>`;
  }
  return `<div class="empty">${esc(t('common.noData'))}</div>`;
}
const loader = '<div class="spinner" role="status" aria-label="Loading"></div>';
const fail = e => `<div class="err">${esc(e.message)}</div>`;
const head = (title, sub) => `<h1>${esc(title)}</h1><p class="sub">${esc(sub || '')}</p>`;

// Libellé d'une inscription (champs inconnus : on cherche les plus probables)
function diaName(d) {
  const f = flat(d), pick = re => Object.keys(f).find(k => re.test(k));
  const y = pick(/annee/i), n = pick(/niveau|libelle|filiere/i);
  return [y && f[y], n && f[n]].filter(Boolean).join(' - ') || 'Inscription ' + d.id;
}
let diasCache = null;
async function dias() { return diasCache || (diasCache = await st(`/dias/${auth.uuid}`)); }

// Page avec sélecteur d'inscription
async function byDia(box, title, sub, url) {
  box.innerHTML = head(title, sub) + loader;
  try {
    const list = await dias();
    if (!list.length) { box.innerHTML = head(title, sub) + `<div class="empty">${esc(t('common.noData'))}</div>`; return; }
    box.innerHTML = head(title, sub) + `<select id="dia" aria-label="${esc(t('groups.selectYear'))}">${list.map(d => `<option value="${d.id}">${esc(diaName(d))}</option>`).join('')}</select><div class="card" id="res"></div>`;
    const load = async () => {
      const res = $('#res'); res.innerHTML = loader;
      try { const d = list.find(x => String(x.id) === $('#dia').value); res.innerHTML = view(await url(d)); } catch (e) { res.innerHTML = fail(e); }
    };
    $('#dia').onchange = load; load();
  } catch (e) { box.innerHTML = head(title, sub) + fail(e); }
}

// ===== Pages =====
const pages = {
  async dashboard(box) {
    box.innerHTML = head(`${t('dashboard.greeting')} ${auth.username}`, t('dashboard.subtitle')) + loader;
    const tiles = ['profile', 'inscriptions', 'bilans', 'groups', 'timetable', 'examgrades', 'ccgrades'].map(k => `<a class="tile" href="#/${k}"><b>${esc(t('nav.' + k))}</b><small>${esc(t('nav.' + k + 'Desc') !== 'nav.' + k + 'Desc' ? t('nav.' + k + 'Desc') : t('dashboard.' + k + 'Desc') === 'dashboard.' + k + 'Desc' ? '' : t('dashboard.' + k + 'Desc'))}</small></a>`).join('');
    let info = '';
    try { const l = await dias(); info = `<div class="card"><b>${esc(t('dashboard.inscriptions'))}:</b> ${l.length}</div>`; } catch (e) { info = fail(e); }
    box.innerHTML = head(`${t('dashboard.greeting')} ${auth.username}`, t('dashboard.subtitle')) + info + `<h1 style="font-size:1.1rem;margin-bottom:.6rem">${esc(t('dashboard.quickAccess'))}</h1><div class="grid">${tiles}</div>`;
  },
  async profile(box) {
    box.innerHTML = head(t('profile.title'), t('profile.subtitle')) + loader;
    try {
      const d = await st(`/individu/${auth.uuid}`);
      let img = '';
      try { const b = await st(`/photo/${auth.uuid}`); if (b && b.photo) img = `<img class="photo" alt="" src="data:image/jpeg;base64,${esc(b.photo)}">`; } catch (e) {}
      box.innerHTML = head(t('profile.title'), t('profile.subtitle')) + `<div class="card">${img}${view(d)}</div>`;
    } catch (e) { box.innerHTML = head(t('profile.title'), '') + fail(e); }
  },
  async inscriptions(box) {
    box.innerHTML = head(t('nav.inscriptions'), '') + loader;
    try { box.innerHTML = head(t('nav.inscriptions'), '') + `<div class="card">${view(await dias())}</div>`; } catch (e) { box.innerHTML = head(t('nav.inscriptions'), '') + fail(e); }
  },
  bilans: box => byDia(box, t('bilans.title'), t('bilans.subtitle'), d => st(`/bilans/${auth.uuid}/${d.id}`)),
  groups: box => byDia(box, t('groups.title'), t('groups.subtitle'), d => st(`/groups/${d.id}`)),
  timetable: box => byDia(box, t('timetable.title'), t('timetable.subtitle'), d => st(`/timetable/${d.id}`)),
  examgrades: box => byDia(box, t('examgrades.title'), t('examgrades.subtitle'), d => st(`/examgrades/${d.id}`)),
  ccgrades: box => byDia(box, t('ccgrades.title'), t('ccgrades.subtitle'), d => st(`/ccgrades/${d.id}`)),
  conge: box => byDia(box, t('conge.title'), t('conge.subtitle'), d => st(`/conge/${auth.uuid}/${d.anneeAcademiqueId || d.idAnneeAcademique || (d.anneeAcademique && d.anneeAcademique.id)}`)),
};
const navKeys = ['dashboard', 'profile', 'inscriptions', 'bilans', 'groups', 'conge', 'timetable', 'examgrades', 'ccgrades'];

// ===== Rendu =====
function loginView() {
  app.innerHTML = `<div class="login"><form id="lf"><img src="webetu.jpeg" alt="WebEtu"><h1>${esc(t('login.portalTitle'))}</h1><p class="sub">${esc(t('login.ministry'))}</p>
  <label>${esc(t('login.username'))}<input id="u" autocomplete="username" required placeholder="${esc(t('login.usernamePlaceholder'))}"></label>
  <label>${esc(t('login.password'))}<input id="p" type="password" autocomplete="current-password" required placeholder="${esc(t('login.passwordPlaceholder'))}"></label>
  <div id="le" role="alert"></div><button class="btn" id="lb">${esc(t('login.submit'))}</button></form></div>`;
  $('#lf').onsubmit = async e => {
    e.preventDefault(); $('#lb').disabled = true; $('#le').innerHTML = '';
    try { await login($('#u').value.trim(), $('#p').value); diasCache = null; location.hash = '#/dashboard'; render(); }
    catch (err) { $('#le').innerHTML = fail(err); $('#lb').disabled = false; }
  };
}

function render() {
  applyPrefs();
  const route = (location.hash.replace('#/', '') || 'dashboard');
  if (!auth) { if (route !== 'login') location.hash = '#/login'; return loginView(); }
  const key = pages[route] ? route : 'dashboard';
  app.innerHTML = `<aside class="side" id="side"><div class="brand"><img src="webetu.jpeg" alt=""><span>WebEtu</span></div>
  <div class="user">${esc(auth.username)}<small>${esc(t('nav.student'))}</small></div>
  <nav aria-label="Menu">${navKeys.map(k => `<a href="#/${k}" class="${k === key ? 'on' : ''}">${esc(t('nav.' + k))}</a>`).join('')}</nav>
  <div class="ctl"><span><button data-l="en" class="${lang === 'en' ? 'on' : ''}">EN</button> <button data-l="ar" class="${lang === 'ar' ? 'on' : ''}">ع</button></span><button id="th" aria-label="Theme">${theme === 'dark' ? '☀' : '☾'}</button></div>
  <button class="out" id="lo">${esc(t('nav.logout'))}</button></aside><div class="ov" id="ov"></div>
  <div class="wrap"><header class="top"><button id="mb" aria-label="Menu">☰</button><b>WebEtu</b></header><main id="main"></main></div>`;
  document.querySelectorAll('[data-l]').forEach(b => b.onclick = () => { lang = b.dataset.l; render(); });
  $('#th').onclick = () => { theme = theme === 'dark' ? 'light' : 'dark'; render(); };
  $('#lo').onclick = logout;
  $('#mb').onclick = () => $('#side').classList.add('open');
  $('#ov').onclick = () => $('#side').classList.remove('open');
  pages[key]($('#main'));
}
addEventListener('hashchange', render);
render();
