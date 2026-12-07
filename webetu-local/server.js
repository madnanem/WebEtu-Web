// Serveur local WebEtu : sert le site (dossier public) et relaie les requêtes vers PROGRES.
// Il doit tourner sur un ordinateur connecté en Algérie. Node 18+ requis.
const express = require('express');
const path = require('path');
const app = express();
const PORT = process.env.PORT || 5000;
const BASE = 'https://progres.mesrs.dz/api';

// CORS : accepte les pages ouvertes depuis localhost (Live Server, autre port) ou un fichier local
app.use((req, res, next) => {
  const o = req.headers.origin;
  if (o && (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o) || o === 'null')) {
    res.set({
      'Access-Control-Allow-Origin': o,
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      Vary: 'Origin',
    });
  }
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Envoie la requête à PROGRES et renvoie la réponse telle quelle
async function forward(res, url, opts = {}) {
  try {
    const r = await fetch(url, { ...opts, signal: AbortSignal.timeout(30000) });
    const text = await r.text();
    let body; try { body = JSON.parse(text); } catch (e) { body = text; }
    if (!r.ok) return res.status(r.status).json({ error: body || 'Request failed' });
    res.json(body);
  } catch (e) {
    res.status(503).json({ error: 'PROGRES injoignable : ' + (e.cause?.code || e.message) });
  }
}

app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) return res.status(400).json({ error: 'Username and password required' });
  forward(res, BASE + '/authentication/v1/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
});

// Routes /api/student/... => API PROGRES
const I = BASE + '/infos';
const routes = {
  '/individu/:uuid':             p => `${I}/bac/${p.uuid}/individu`,
  '/dias/:uuid':                 p => `${I}/bac/${p.uuid}/dias`,
  '/groups/:idDia':              p => `${I}/dia/${p.idDia}/groups`,
  '/bilans/:uuid/:idDia':        p => `${I}/bac/${p.uuid}/dias/${p.idDia}/periode/bilans`,
  '/bilan/:uuid/:idDia/:idPeriode': p => `${I}/bac/${p.uuid}/dia/${p.idDia}/periode/${p.idPeriode}/bilan`,
  '/notes/:uuid':                p => `${I}/bac/${p.uuid}/notes`,
  '/annuelbilan/:uuid/:idDia':   p => `${I}/bac/${p.uuid}/dia/${p.idDia}/annuel/bilan`,
  '/timetable/:idDia':           p => `${I}/seanceEmploi/inscription/${p.idDia}`,
  '/examgrades/:idDia':          p => `${I}/planningSession/dia/${p.idDia}/noteExamens`,
  '/ccgrades/:idDia':            p => `${I}/controleContinue/dia/${p.idDia}/notesCC`,
};
const auth = req => ({ Authorization: req.headers.authorization || '' });

for (const [route, build] of Object.entries(routes)) {
  app.get('/api/student' + route, (req, res) => {
    if (!req.headers.authorization) return res.status(401).json({ error: 'No token provided' });
    forward(res, build(req.params), { headers: { ...auth(req), 'Content-Type': 'application/json' } });
  });
}

// Congé académique : PROGRES répond « Cannot GET » sur certains chemins, on essaie plusieurs variantes
app.get('/api/student/conge/:uuid/:idAnnee', async (req, res) => {
  if (!req.headers.authorization) return res.status(401).json({ error: 'No token provided' });
  const { uuid, idAnnee } = req.params;
  const urls = [
    `${I}/bac/${uuid}/anneeAcademique/${idAnnee}/congeacademique`,
    `${I}/bac/${uuid}/congeacademique`,
    `${I}/bac/${uuid}/conges`,
    `${I}/bac/${uuid}/congesAcademiques`,
  ];
  for (const u of urls) {
    try {
      const r = await fetch(u, { headers: { ...auth(req), 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(15000) });
      console.log('[conge]', r.status, u);
      if (r.ok) { const t = await r.text(); try { return res.json(JSON.parse(t)); } catch (e) { return res.json([]); } }
      if (r.status === 401) return res.status(401).json({ error: 'Unauthorized' });
    } catch (e) { console.log('[conge] erreur', u, e.cause?.code || e.message); }
  }
  res.status(404).json({ error: 'conge endpoint not found' });
});

// Photo de l'étudiant : PROGRES renvoie du base64 en texte
app.get('/api/student/photo/:uuid', async (req, res) => {
  if (!req.headers.authorization) return res.status(401).json({ error: 'No token provided' });
  try {
    const r = await fetch(`${I}/image/${req.params.uuid}`, { headers: { ...auth(req), Accept: 'image/jpeg' }, signal: AbortSignal.timeout(8000) });
    const b64 = await r.text();
    if (r.ok && b64.length > 100) return res.json({ photo: b64, mime: 'image/jpeg' });
  } catch (e) {}
  res.status(404).json({ error: 'photo not found' });
});

app.get('/health', (req, res) => res.json({ status: 'ok' }));

app.listen(PORT, () => console.log(`WebEtu : ouvre http://localhost:${PORT}`));