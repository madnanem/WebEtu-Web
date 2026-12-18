// WebEtu : le site passe par le serveur Express local, qui relaie vers PROGRES.
const IS_LOCAL = ['localhost', '127.0.0.1'].includes(location.hostname) || location.protocol === 'file:';
const SERVER = (IS_LOCAL && location.port !== '5000') ? 'http://localhost:5000' : '';

const $ = s => document.querySelector(s), app = $('#app');
let lang = localStorage.getItem('webetu_lang') || 'en', theme = localStorage.getItem('webetu_theme') || 'light', auth = null, cache = {};
try { auth = JSON.parse(localStorage.getItem('webetu_auth')); } catch (e) {}
const tt = p => p.split('.').reduce((o, k) => o && o[k], TR[lang]) || '';
const t = p => tt(p) || p;
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const loc = () => lang === 'ar' ? 'ar-DZ-u-nu-latn' : 'en-GB';

function prefs() {
  const d = document.documentElement;
  d.dataset.theme = theme; d.lang = lang; d.dir = lang === 'ar' ? 'rtl' : 'ltr';
  localStorage.setItem('webetu_lang', lang); localStorage.setItem('webetu_theme', theme);
}

// ---- API ----
async function call(path, opts = {}) {
  let r;
  try { r = await fetch(SERVER + path, { ...opts, headers: { 'Content-Type': 'application/json', ...(auth ? { Authorization: auth.token } : {}) } }); }
  catch (e) { throw new Error(t('ui.unreachable')); }
  if (r.status === 401 && auth && !opts.login) { logout(); throw new Error(t('ui.sessionExpired')); }
  const txt = await r.text(); let d; try { d = JSON.parse(txt); } catch (e) { d = txt; }
  if (!r.ok) { const m = d && (d.error || d.message); const e = new Error(opts.login ? t('ui.loginFailed') : (m ? (typeof m === 'string' ? m : JSON.stringify(m)) : t('ui.httpError') + ' ' + r.status)); e.status = r.status; throw e; }
  return d;
}
const st = p => call('/api/student' + p);
async function login(u, p) {
  const d = await call('/api/auth/login', { method: 'POST', body: JSON.stringify({ username: u, password: p }), login: true });
  auth = { token: d.token, uuid: d.uuid, userId: d.userId, individuId: d.idIndividu, etablissementId: d.etablissementId, username: d.username };
  localStorage.setItem('webetu_auth', JSON.stringify(auth)); cache = {};
}
function logout() { localStorage.removeItem('webetu_auth'); auth = null; cache = {}; location.hash = '#/login'; render(); }
const once = (k, f) => cache[k] || (cache[k] = f());
// Année de l'inscription (pour trier : la plus récente en premier)
function yearVal(d) {
  let best = -1;
  (function w(o, path) {
    if (o && typeof o === 'object') { for (const [k, v] of Object.entries(o)) w(v, path + '.' + k); }
    else if (/annee/i.test(path)) { const m = String(o).match(/\d{4}/g); const n = m ? Math.max(...m.map(Number)) : (typeof o === 'number' ? o : NaN); if (!isNaN(n) && n > best) best = n; }
  })(d, '');
  return best >= 0 ? best : Number(d.id) || 0;
}
const dias = () => once('dias', () => st(`/dias/${auth.uuid}`).then(l => Array.isArray(l) ? l.slice().sort((a, b) => yearVal(b) - yearVal(a) || (b.id - a.id)) : l));

// ---- Langue des données : une seule langue à la fois ----
const AR = /(Ar|Arabe)$/, LT = /(Lt|Fr|Latin)$/, base = k => k.replace(/(Ar|Arabe|Lt|Fr|Latin)$/, '');
function byLang(keys) {
  // Un champ sans suffixe (ex: llPeriode) est la version latine si sa version arabe existe (llPeriodeAr)
  const arBases = new Set(keys.filter(k => AR.test(k)).map(base));
  const isLat = k => LT.test(k) || (!AR.test(k) && arBases.has(k));
  const latBases = new Set(keys.filter(isLat).map(base));
  return keys.filter(k => !(arBases.has(base(k)) && latBases.has(base(k))) || (lang === 'ar' ? AR.test(k) : isLat(k)));
}
// Mots courants des champs, traduits (en, ar)
const W = {nom:['Last name','اللقب'],prenom:['First name','الاسم'],date:['Date','تاريخ'],naissance:['of birth','الميلاد'],lieu:['Place','مكان'],annee:['Year','السنة'],academique:['academic','الأكاديمية'],niveau:['Level','المستوى'],filiere:['Field','الشعبة'],specialite:['Specialty','التخصص'],domaine:['Domain','الميدان'],etablissement:['Institution','المؤسسة'],moyenne:['Average','المعدل'],moy:['Average','المعدل'],credit:['Credits','الرصيد'],credits:['Credits','الأرصدة'],note:['Grade','العلامة'],matiere:['Subject','المادة'],module:['Module','المقياس'],ap:['AP','AP'],semestre:['Semester','السداسي'],periode:['Period','الفترة'],session:['Session','الدورة'],groupe:['Group','الفوج'],section:['Section','القسم'],jour:['Day','اليوم'],heure:['Time','الساعة'],debut:['Start','البداية'],fin:['End','النهاية'],salle:['Room','القاعة'],enseignant:['Teacher','الأستاذ'],type:['Type','النوع'],observation:['Note','الملاحظة'],absent:['Absent','غائب'],decision:['Decision','القرار'],code:['Code','الرمز'],numero:['Number','الرقم'],inscription:['Enrollment','التسجيل'],cycle:['Cycle','الطور'],ue:['Unit','الوحدة'],coefficient:['Coefficient','المعامل'],resultat:['Result','النتيجة'],mention:['Mention','التقدير'],rang:['Rank','الترتيب'],email:['Email','البريد الإلكتروني'],telephone:['Phone','الهاتف'],adresse:['Address','العنوان'],sexe:['Gender','الجنس'],nationalite:['Nationality','الجنسية'],libelle:['Name','التسمية'],seance:['Class','الحصة'],duree:['Duration','المدة'],cc:['Continuous','المراقبة'],examen:['Exam','الامتحان'],rattrapage:['Retake','الاستدراك'],total:['Total','المجموع'],motif:['Reason','السبب'],etat:['Status','الحالة'],long:['',''],ll:['',''],lc:['','']};
const isMcNameField = k => {
  const key = k.toLowerCase().replace(/[^a-z0-9]/g, '');
  return /mc(name|nom|libelle)/.test(key) || (key.includes('rattachement') && key.includes('mc') && /(name|nom|libelle)/.test(key));
};
function label(k, page = '') {
  const key = k.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (page === 'groups') {
    if (/group.*pedagogique/.test(key)) return label('groupe');
    if (/section/.test(key) && /(nom|name|lastname)/.test(key)) return label('section');
    if (/periode/.test(key) && /(nom|name|libelle)/.test(key)) return label('periode');
  }
  if (/niveau/.test(key) && /(nom|name|libelle)/.test(key)) return label('niveau');
  if (/periode/.test(key) && /(nom|name|libelle)/.test(key)) return label('periode');
  if (isMcNameField(k)) return label('module');
  if (page === 'bilans' && /credits?acquis/.test(key)) return label('credits');
  if (page === 'examgrades' && /(?:grade|note).*(?:exam|examen)|(?:exam|examen).*(?:grade|note)/.test(key)) return label('note');
  if (page === 'examgrades' && /planningsession.*(intitule|name|libelle)/.test(key)) return label('session');
  if ((page === 'examgrades' || page === 'ccgrades') && /coefficient/.test(key)) return label('coefficient');
  const seg = k.split('.').pop().replace(/(Ar|Arabe|Lt|Fr|Latin|Ll|Lc)$/, '');
  const words = seg.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[_-]/g, ' ').split(' ').filter(w => w && w.toLowerCase() !== 'code');
  const out = words.map(w => { const e = W[w.toLowerCase()]; return e ? e[lang === 'ar' ? 1 : 0] : w.toLowerCase(); }).filter(Boolean).join(' ');
  return out.charAt(0).toUpperCase() + out.slice(1);
}
function fieldVisible(k, page) {
  const key = k.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (page === 'profile' && /acceptercgu/.test(key)) return false;
  if (page === 'inscriptions' && ((/individu/.test(key) && /(datenaissance|lieunaissance|nom|prenom)/.test(key)) || (/ref/.test(key) && /cycle/.test(key) && /(name|nom|libelle)/.test(key)))) return false;
  if (page === 'bilans' && (/(moy|average)/.test(key) && !/(semestre|semester)/.test(key) || /niveau|level/.test(key))) return false;
  if (page === 'ccgrades' && /absent/.test(key)) return false;
  if ((page === 'examgrades' || page === 'ccgrades') && /autorisationdemand(e|ede)recours/.test(key)) return false;
  if (page === 'examgrades' && /(date(start|debut)depotrecours|datelimitedepotrecours)/.test(key)) return false;
  return true;
}
function orderFields(keys, page) {
  const rank = k => {
    const key = k.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (page === 'ccgrades') {
      if (isMcNameField(k) || /module/.test(key)) return 0;
      if (/note|grade/.test(key)) return 1;
      const words = k.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase().split(/[^a-z0-9]+/);
      if (words.includes('ap')) return 2;
      if (/periode|period/.test(key)) return 3;
    }
    if (page === 'examgrades') {
      if (isMcNameField(k) || /module/.test(key)) return 0;
      if (/note|grade/.test(key)) return 1;
      if (/coefficient/.test(key)) return 2;
      if (/session/.test(key)) return 3;
    }
    if (page === 'groups') {
      if (/periode|period/.test(key)) return 0;
      if (/section/.test(key)) return 1;
      if (/groupepedagogique|grouppedagogique/.test(key)) return 2;
    }
    if (page === 'bilans') {
      if (/periode|period/.test(key)) return 0;
      if (/(moy|average)/.test(key) && /(semestre|semester)/.test(key)) return 1;
      if (/credit/.test(key)) return 2;
    }
    return page === 'examgrades' || page === 'ccgrades' ? 4 : 3;
  };
  const ordered = keys.map((key, index) => ({ key, index, rank: rank(key) }));
  ordered.sort((a, b) => a.rank - b.rank || a.index - b.index);
  return ordered.map(item => item.key);
}
function pageFields(keys, page) {
  let visible = byLang(keys.filter(k => fieldVisible(k, page)));
  if (page === 'inscriptions') {
    const levelLabel = W.niveau[lang === 'ar' ? 1 : 0];
    const levels = visible.filter(k => label(k, page) === levelLabel);
    if (levels.length > 1) {
      const keep = levels.find(k => !/code/i.test(k)) || levels[0];
      visible = visible.filter(k => label(k, page) !== levelLabel || k === keep);
    }
  }
  return orderFields(visible, page);
}
// Cache tous les identifiants techniques (id, idDia, id_dia, diaId, uuid...)
const hidden = k => {
  const w = k.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[_-]/g, ' ').toLowerCase().split(' ').filter(Boolean);
  return w[0] === 'id' || w[w.length - 1] === 'id' || w.includes('uuid') || /^id(dia|ind|etab|per|ann|niv|fil|spec|dom|grp|group|sec|inscr|uni)/.test(k.toLowerCase());
};
function flat(o, pre = '', out = {}) {
  for (const [k, v] of Object.entries(o || {})) {
    if (hidden(k)) continue;
    if (v && typeof v === 'object' && !Array.isArray(v)) flat(v, pre + k + '.', out);
    else if (!Array.isArray(v) && v !== null && v !== '') out[pre + k] = v;
  }
  return out;
}
function fmt(k, v) {
  if (typeof v === 'boolean') return esc(t(v ? 'ui.yes' : 'ui.no'));
  if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}(T|$)/.test(v)) { const d = new Date(v); if (!isNaN(d)) return esc(d.toLocaleDateString(loc())); }
  if (typeof v === 'number' && /note|moy|average/i.test(k)) return `<span class="g ${v >= 10 ? 'ok' : 'bad'}">${esc(v)}</span>`;
  return esc(v);
}
function apiDecisionValue(data) {
  if (!data || typeof data !== 'object') return null;
  for (const [key, value] of Object.entries(data)) {
    if (/decision/i.test(key)) {
      if (value != null && typeof value !== 'object') return value;
      if (value && typeof value === 'object') {
        const nested = apiDecisionValue(value);
        if (nested != null) return nested;
        const label = Object.entries(value).find(([name, v]) => /libelle|label|name|valeur|value/i.test(name) && v != null && typeof v !== 'object');
        if (label) return label[1];
        const firstValue = Object.values(value).find(v => v != null && typeof v !== 'object');
        if (firstValue != null) return firstValue;
      }
    }
  }
  for (const value of Object.values(data)) {
    if (value && typeof value === 'object') {
      const nested = apiDecisionValue(value);
      if (nested != null) return nested;
    }
  }
  return null;
}
function apiAnnualAverageValue(data) {
  const find = (value, pattern) => {
    if (!value || typeof value !== 'object') return null;
    for (const [key, item] of Object.entries(value)) {
      if (pattern.test(key) && item != null && typeof item !== 'object') return item;
    }
    for (const item of Object.values(value)) {
      if (item && typeof item === 'object') {
        const nested = find(item, pattern);
        if (nested != null) return nested;
      }
    }
    return null;
  };
  return find(data, /(moyenne.*annuel|annuel.*moyenne|annual.*average|average.*annual)/i)
    ?? find(data, /^(moyenne|moy|average)$/i);
}
function apiDecisionKey(value) {
  const s = String(value == null ? '' : value).normalize('NFD').replace(/[\u0300-\u036f\u064b-\u065f\u0670]/g, '').replace(/[أإآؤئ]/g, c => ({'أ':'ا','إ':'ا','آ':'ا','ؤ':'و','ئ':'ي'}[c])).toLowerCase();
  if (/dette|debt|ديون|دين/.test(s)) return 'dette';
  if (/ajourn|adjourn|defer|موجل|راسب/.test(s)) return 'ajourn';
  if (/admis|admit|مقبول|قبول|ناجح/.test(s)) return 'admis';
  return '';
}
function apiIndicatesRetake(data, inDecisionField = false) {
  if (typeof data === 'string') return /rattrapage|retake|make[\s-]?up/i.test(data);
  if (!data || typeof data !== 'object') return false;
  for (const [key, value] of Object.entries(data)) {
    const relevant = inDecisionField || /(decision|admission|session)/i.test(key);
    if (relevant && typeof value === 'string' && /rattrapage|retake|make[\s-]?up/i.test(value)) return true;
    if (value && typeof value === 'object' && apiIndicatesRetake(value, relevant)) return true;
  }
  return false;
}
const empty = () => `<div class="empty">${esc(t('common.noData'))}</div>`;
const decisionBox = (decision, average, decisionData) => {
  if (decision == null && average == null) return '';
  const decisionKey = apiDecisionKey(decision);
  const labelKey = decisionKey === 'admis' && apiIndicatesRetake(decisionData) ? 'admisRetake' : decisionKey;
  return `<div class="card" style="display:flex;align-items:center;gap:2rem">${decision == null ? '' : `<div><b>${esc(t('bilans.decision'))}</b><div><span class="g">${esc(t('bilans.' + labelKey) || decision)}</span></div></div>`}${average == null ? '' : `<div><b>${esc(t('bilans.annualAverage'))}</b><div>${fmt('average', average)}</div></div>`}</div>`;
};
function view(data, page = '') {
  if (Array.isArray(data)) {
    if (!data.length) return empty();
    const rows = data.map(r => flat(r)), keys = pageFields([...new Set(rows.flatMap(Object.keys))], page);
    const visibleKeys = page === 'bilans' ? keys.filter(k => !/decision/i.test(k)) : keys;
    return `<div class="tw"><table><thead><tr>${visibleKeys.map(k => `<th>${esc(label(k, page))}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${visibleKeys.map(k => `<td data-label="${esc(label(k, page))}">${r[k] == null ? '' : fmt(k, r[k])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  }
  if (data && typeof data === 'object') {
    const f = flat(data), keys = pageFields(Object.keys(f), page);
    if (page === 'bilans') {
      const visibleKeys = keys.filter(k => !/decision/i.test(k));
      return visibleKeys.length ? `<dl>${visibleKeys.map(k => `<div><dt>${esc(label(k, page))}</dt><dd>${fmt(k, f[k])}</dd></div>`).join('')}</dl>` : empty();
    }
    return keys.length ? `<dl>${keys.map(k => `<div><dt>${esc(label(k, page))}</dt><dd>${fmt(k, f[k])}</dd></div>`).join('')}</dl>` : empty();
  }
  return empty();
}
const loader = '<div class="spinner" role="status" aria-label="..."></div>';
const fail = e => `<div class="err" role="alert">${esc(e.message)}</div>`;
const head = (a, b) => `<div class="ph"><h1>${esc(a)}</h1>${b ? `<p>${esc(b)}</p>` : ''}</div>`;
function diaName(d) {
  const f = flat(d), ks = byLang(Object.keys(f)), pick = re => ks.find(k => re.test(k));
  const y = pick(/annee/i), n = pick(/niveau|filiere|libelle/i);
  return [y && f[y], n && f[n]].filter(Boolean).join(' - ') || t('ui.enrollment') + (yearVal(d) > 1900 ? ' ' + yearVal(d) : '');
}

// ---- Pages ----
async function byDia(box, a, b, url, page = '', annualUrl = null) {
  box.innerHTML = head(a, b) + loader;
  try {
    const l = await dias();
    if (!l.length) { box.innerHTML = head(a, b) + `<div class="card">${empty()}</div>`; return; }
    box.innerHTML = head(a, b) + `<select id="dia" aria-label="${esc(t('ui.selectYear'))}">${l.map(d => `<option value="${d.id}">${esc(diaName(d))}</option>`).join('')}</select><div id="res"></div>`;
    const go = async () => {
      const r = $('#res'); r.innerHTML = loader;
      try {
        const dia = l.find(x => String(x.id) === $('#dia').value);
        const data = await url(dia);
        let annualData = null, annualError = null;
        if (annualUrl) {
          try { annualData = await annualUrl(dia); } catch (e) { annualError = e; }
        }
        const annualDecision = apiDecisionValue(annualData);
        const decision = annualDecision ?? apiDecisionValue(data);
        const average = apiAnnualAverageValue(annualData);
        r.innerHTML = ((decision == null || average == null) && annualError ? fail(annualError) : '') + decisionBox(decision, average, annualDecision == null ? data : annualData) + view(data, page);
      } catch (e) { r.innerHTML = fail(e); }
    };
    $('#dia').onchange = go; go();
  } catch (e) { box.innerHTML = head(a, b) + fail(e); }
}
const simple = (box, a, b, f) => { box.innerHTML = head(a, b) + loader; return f().then(h => box.innerHTML = head(a, b) + h).catch(e => box.innerHTML = head(a, b) + fail(e)); };
const photo = () => once('photo', () => st(`/photo/${auth.uuid}`).then(b => b && b.photo ? 'data:image/jpeg;base64,' + b.photo : '').catch(() => ''));
const ICON = { dashboard:'M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM9 22V12h6v10', profile:'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8', inscriptions:'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8M8 17h8', bilans:'M18 20V10M12 20V4M6 20v-6', groups:'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8', conge:'M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z', timetable:'M3 6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM16 2v4M8 2v4M3 10h18', examgrades:'M9 11l3 3L22 4M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11', ccgrades:'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z', out:'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9', menu:'M3 12h18M3 6h18M3 18h18' };
const ic = k => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[k]}"/></svg>`;
const keys = ['dashboard','profile','inscriptions','bilans','groups','conge','timetable','examgrades','ccgrades'];
const pages = {
  async dashboard(box) {
    box.innerHTML = loader;
    try {
      const [l, ind, img] = await Promise.all([dias(), once('ind', () => st(`/individu/${auth.uuid}`)).catch(() => null), photo()]);
      let name = auth.username;
      if (ind) { const f = flat(ind), ks = byLang(Object.keys(f)), n = ks.find(k => /^nom/i.test(k)), p = ks.find(k => /^prenom/i.test(k)); name = [p && f[p], n && f[n]].filter(Boolean).join(' ') || name; }
      const tiles = keys.slice(1).map(k => `<a class="tile" href="#/${k}"><span class="ic">${ic(k)}</span><span><b>${esc(t('nav.' + k))}</b><small>${esc(tt('nav.' + k + 'Desc') || tt('dashboard.' + k + 'Desc'))}</small></span></a>`).join('');
      box.innerHTML = `<section class="hero"><div class="av">${img ? `<img alt="" src="${img}">` : esc(name[0] || 'E')}</div><div><small>${esc(t('ui.welcome'))}</small><h2>${esc(name)}</h2><p>${esc(t('dashboard.subtitle'))}</p></div></section>
      <div class="stats"><div class="stat"><small>${esc(t('dashboard.inscriptions'))}</small><b>${l.length}</b></div><div class="stat"><small>${esc(t('ui.current'))}</small><b>${l.length ? esc(diaName(l[0])) : '-'}</b></div></div>
      <h2 class="sec">${esc(t('dashboard.quickAccess'))}</h2><div class="grid">${tiles}</div>`;
    } catch (e) { box.innerHTML = fail(e); }
  },
  async profile(box) { const img = await photo().catch(() => ''); return simple(box, t('profile.title'), t('profile.subtitle'), async () => `<div class="card">${img ? `<img class="photo" alt="" src="${img}">` : ''}${view(await once('ind', () => st(`/individu/${auth.uuid}`)), 'profile')}</div>`); },
  inscriptions: box => simple(box, t('nav.inscriptions'), '', async () => {
    const l = await dias(); if (!l.length) return `<div class="card">${empty()}</div>`;
    return `<div class="enrs">${l.map(d => {
      const f = flat(d), ks = byLang(Object.keys(f)), sub = ks.filter(k => /etablissement|specialite|filiere|domaine/i.test(k) && f[k] !== diaName(d)).slice(0, 2).map(k => esc(f[k])).join(' · ');
      return `<details class="enr"><summary><b>${esc(diaName(d))}</b>${sub ? `<small>${sub}</small>` : ''}</summary>${view(d, 'inscriptions')}</details>`;
    }).join('')}</div>`;
  }),
  bilans: box => byDia(box, t('bilans.title'), t('bilans.subtitle'), d => st(`/bilans/${auth.uuid}/${d.id}`), 'bilans', d => st(`/annuelbilan/${auth.uuid}/${d.id}`)),
  groups: box => byDia(box, t('groups.title'), t('groups.subtitle'), d => st(`/groups/${d.id}`), 'groups'),
  timetable: box => byDia(box, t('timetable.title'), t('timetable.subtitle'), d => st(`/timetable/${d.id}`)),
  examgrades: box => byDia(box, t('examgrades.title'), t('examgrades.subtitle'), d => st(`/examgrades/${d.id}`), 'examgrades'),
  ccgrades: box => byDia(box, t('ccgrades.title'), t('ccgrades.subtitle'), d => st(`/ccgrades/${d.id}`), 'ccgrades'),
  conge: box => byDia(box, t('conge.title'), t('conge.subtitle'), d => st(`/conge/${auth.uuid}/${d.anneeAcademiqueId || d.idAnneeAcademique || (d.anneeAcademique && d.anneeAcademique.id)}`).catch(e => { if (e.status === 404) return []; throw e; })),
};

// ---- Rendu ----
const langBtns = () => `<button data-l="en" class="${lang === 'en' ? 'on' : ''}">EN</button><button data-l="ar" class="${lang === 'ar' ? 'on' : ''}">العربية</button>`;
function loginView() {
  app.innerHTML = `<div class="login"><section class="lb"><img src="webetu.jpeg" alt="WebEtu"><h1>${esc(t('login.portalTitle'))}</h1><p>${esc(t('login.ministry'))}</p></section>
  <section class="lf"><div class="lg">${langBtns()}</div><form id="lf"><h2>${esc(t('login.submit'))}</h2>
  <label>${esc(t('login.username'))}<input id="u" autocomplete="username" required placeholder="${esc(t('login.usernamePlaceholder'))}"></label>
  <label>${esc(t('login.password'))}<input id="p" type="password" autocomplete="current-password" required placeholder="${esc(t('login.passwordPlaceholder'))}"></label>
  <div id="le" aria-live="polite"></div><button class="btn" id="lb">${esc(t('login.submit'))}</button></form><div class="login-credit">Made by Adnane</div></section></div>`;
  document.querySelectorAll('[data-l]').forEach(b => b.onclick = () => { lang = b.dataset.l; render(); });
  $('#lf').onsubmit = async e => { e.preventDefault(); $('#lb').disabled = true; $('#le').innerHTML = ''; try { await login($('#u').value.trim(), $('#p').value); location.hash = '#/dashboard'; render(); } catch (er) { $('#le').innerHTML = fail(er); $('#lb').disabled = false; } };
}
function render() {
  prefs();
  const r = location.hash.replace('#/', '') || 'dashboard';
  if (!auth) { if (r !== 'login') location.hash = '#/login'; return loginView(); }
  const k = pages[r] ? r : 'dashboard';
  const date = new Date().toLocaleDateString(loc(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  app.innerHTML = `<aside class="side" id="side"><div class="brand"><img src="webetu.jpeg" alt=""><span>WebEtu</span></div>
  <div class="me"><div class="av" id="sav">${esc((auth.username || 'E')[0].toUpperCase())}</div><div style="min-width:0"><b>${esc(auth.username)}</b><small>${esc(t('nav.student'))}</small></div></div>
  <nav aria-label="${esc(t('ui.menu'))}">${keys.map(x => `<a href="#/${x}" class="${x === k ? 'on' : ''}">${ic(x)}<span>${esc(t('nav.' + x))}</span></a>`).join('')}</nav>
  <div class="ctl">${langBtns()}<button id="th" aria-label="${esc(t('ui.theme'))}">${theme === 'dark' ? '☀' : '☾'}</button></div>
  <button class="out" id="lo">${ic('out')}<span>${esc(t('nav.logout'))}</span></button></aside><div class="ov" id="ov"></div>
  <div class="wrap"><header class="top"><button class="mb" id="mb" aria-label="${esc(t('ui.menu'))}">${ic('menu')}</button><span class="dt">${esc(date)}</span></header><main id="main"></main></div>`;
  document.querySelectorAll('[data-l]').forEach(b => b.onclick = () => { lang = b.dataset.l; render(); });
  $('#th').onclick = () => { theme = theme === 'dark' ? 'light' : 'dark'; render(); };
  $('#lo').onclick = logout;
  $('#mb').onclick = () => $('#side').classList.add('open');
  $('#ov').onclick = () => $('#side').classList.remove('open');
  document.querySelectorAll('.side nav a').forEach(a => a.onclick = () => $('#side').classList.remove('open'));
  photo().then(i => { const e = $('#sav'); if (i && e) e.innerHTML = `<img alt="" src="${i}">`; });
  pages[k]($('#main'));
}
addEventListener('hashchange', render);
render();