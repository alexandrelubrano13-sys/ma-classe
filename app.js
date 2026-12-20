/* =====================================================================
   MA CLASSE — appli pour jouer à la maîtresse d'école (Emma et Maeva)
   Fichier assemblé à partir de parts/*.js (voir build.sh)
   ===================================================================== */
'use strict';
const VERSION_APPLI = '1.1.1';
const C = window.CONFIG || {};

/* ---------------------------------------------------------------- Petits outils */
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const esc = s => String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const hasard = n => Math.floor(Math.random() * n);
const piocher = l => l[hasard(l.length)];
const melanger = l => { const a = l.slice(); for (let i = a.length - 1; i > 0; i--) { const j = hasard(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pluriel = (n, un, plusieurs) => n + ' ' + (n > 1 ? (plusieurs || un + 's') : un);
const de = p => (/^[aeiouyéèêàâîïôûh]/i.test(p) ? 'd’' : 'de ') + p;   /* « la classe d’Emma », « de Maeva » */
const virgule = n => String(Math.round(n * 10) / 10).replace('.', ',');

const LS = 'mc.';   /* toutes les applis du site github.io partagent la même mémoire : préfixe obligatoire */
function lire(k, defaut) { try { const v = localStorage.getItem(LS + k); return v === null ? defaut : JSON.parse(v); } catch (e) { return defaut; } }
function garder(k, v) { try { if (v === undefined) localStorage.removeItem(LS + k); else localStorage.setItem(LS + k, JSON.stringify(v)); } catch (e) { /* mémoire pleine : tant pis */ } }
function lireSession(k, defaut) { try { const v = sessionStorage.getItem(LS + k); return v === null ? defaut : JSON.parse(v); } catch (e) { return defaut; } }
function garderSession(k, v) { try { if (v === undefined) sessionStorage.removeItem(LS + k); else sessionStorage.setItem(LS + k, JSON.stringify(v)); } catch (e) { /* rien */ } }

/* ---------------------------------------------------------------- Dates */
const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const JOURS_ECOLE = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi'];
function isoDe(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function dateDe(iso) { const p = String(iso || '').split('-'); return new Date(+p[0], (+p[1] || 1) - 1, +p[2] || 1); }
const aujourdhui = () => isoDe(new Date());
function dateLongue(iso, annee) { const d = dateDe(iso); return JOURS[d.getDay()] + ' ' + (d.getDate() === 1 ? '1er' : d.getDate()) + ' ' + MOIS[d.getMonth()] + (annee ? ' ' + d.getFullYear() : ''); }
function dateCourte(iso) { const d = dateDe(iso); return String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0'); }
function jourDe(iso) { return JOURS[dateDe(iso).getDay()]; }
function lundiDe(d) { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); const j = (x.getDay() + 6) % 7; x.setDate(x.getDate() - j); return x; }
function plusJours(iso, n) { const d = dateDe(iso); d.setDate(d.getDate() + n); return isoDe(d); }
function minutesDe(h) { const m = /(\d{1,2})\s*h\s*(\d{0,2})/.exec(String(h || '')); return m ? (+m[1]) * 60 + (+m[2] || 0) : 0; }

/* Année scolaire : de septembre à août */
function anneeScolaire(d) { d = d || new Date(); return d.getMonth() >= 8 ? d.getFullYear() : d.getFullYear() - 1; }
function trimestreDe(iso) {
  const d = dateDe(iso), m = d.getMonth() + 1;
  const n = (m >= 9 && m <= 11) ? 1 : (m === 12 || m <= 2) ? 2 : 3;
  return anneeScolaire(d) + '-T' + n;
}
const trimestreActuel = () => trimestreDe(aujourdhui());
function nomTrimestre(cle) { const n = +String(cle).slice(-1); return (n === 1 ? '1er' : n + 'e') + ' trimestre'; }

/* Niveaux : la classe d'un profil avance toute seule chaque mois de septembre */
const NIVEAUX = ['CP', 'CE1', 'CE2', 'CM1', 'CM2', '6e', '5e', '4e', '3e', '2de', '1re', 'Tle'];
function niveauDe(p) {
  if (!p) return 'CE2';
  const i = NIVEAUX.indexOf(p.niveau);
  if (i < 0) return p.niveau || 'CE2';
  const ecart = Math.max(0, anneeScolaire() - (+p.annee || anneeScolaire()));
  return NIVEAUX[Math.min(NIVEAUX.length - 1, i + ecart)];
}
const indiceNiveau = n => Math.max(0, NIVEAUX.indexOf(n));
const estCollege = n => indiceNiveau(n) >= 5 && indiceNiveau(n) <= 8;
const estLycee = n => indiceNiveau(n) >= 9;

/* ---------------------------------------------------------------- Icônes (traits, sans émoji) */
const ICONES = {
  ecole: '<path d="M3 21h18M5 21V10l7-5 7 5v11M9 21v-6h6v6M12 5V2l3 1.5"/>',
  cloche: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 21a2 2 0 0 0 4 0"/>',
  appel: '<path d="M9 11l2 2 4-4"/><rect x="4" y="3" width="16" height="18" rx="2"/>',
  tableau: '<rect x="2" y="4" width="20" height="13" rx="1"/><path d="M8 21l4-4 4 4M6 9h6"/>',
  eclair: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  livre: '<path d="M4 19V5a2 2 0 0 1 2-2h12v16H6a2 2 0 0 0-2 2zM8 7h6M8 11h6"/>',
  stylo: '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  agenda: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  etoile: '<path d="M12 2l2.9 6.3 6.9.7-5.2 4.6 1.5 6.8L12 17l-6.1 3.4 1.5-6.8L2.2 9l6.9-.7z"/>',
  bulle: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  carnet: '<path d="M4 4h16v16H4zM8 9h8M8 13h5"/><path d="M14 17l2 2 3-4"/>',
  groupe: '<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M3 20a6 6 0 0 1 12 0M14 20a4 4 0 0 1 7-2.6"/>',
  imprimante: '<path d="M6 9V3h12v6M6 18H4v-7h16v7h-2M7 14h10v7H7z"/>',
  ticket: '<rect x="5" y="8" width="14" height="9" rx="2"/><path d="M8 8V4h8v4M9 17v4h6v-4"/>',
  micro: '<path d="M3 11l18-6v14L3 13zM7 12v6a2 2 0 0 0 4 0v-5"/>',
  retour: '<path d="M15 18l-6-6 6-6"/>',
  horloge: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  liste: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8"/>',
  clavier: '<path d="M5 5h14M12 5v14M9 19h6"/>',
  coche: '<path d="M5 12l5 5L20 7"/>',
  croix: '<path d="M6 6l12 12M18 6L6 18"/>',
  eponge: '<path d="M4 14l6-8h10l-6 8z"/><path d="M4 14v4h10l6-8v-4"/>',
  poubelle: '<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/>',
  lignes: '<path d="M3 6h18M3 11h18M3 16h18M7 3v18"/>',
  regle: '<path d="M3 17L17 3l4 4L7 21z"/><path d="M7 13l2 2M10 10l2 2M13 7l2 2"/>',
  hautparleur: '<path d="M11 5L6 9H2v6h4l5 4zM15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>',
  disquette: '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><path d="M17 21v-8H7v8M7 3v5h8"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  envoyer: '<path d="M22 2L11 13M22 2l-7 20-4-9-9-4z"/>',
  reglages: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  porte: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  partager: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/>',
  sablier: '<path d="M6 2h12M6 22h12M7 2c0 6 10 6 10 10S7 16 7 22M17 2c0 6-10 6-10 10s10 4 10 10"/>'
};
function ic(nom, taille, couleur) {
  return '<svg width="' + (taille || 24) + '" height="' + (taille || 24) + '" viewBox="0 0 24 24" fill="none" stroke="' + (couleur || 'currentColor') +
    '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONES[nom] || '') + '</svg>';
}
/* Visages du comportement : v = Bravo, o = Attention, r = Stop */
function visage(c, taille) {
  const t = taille || 30;
  const f = { v: ['#1E9E5A', 'M8 13c1.5 2 6.5 2 8 0'], o: ['#E89B1C', 'M8 14.5h8'], r: ['#C8302B', 'M8 16c1.5-2 6.5-2 8 0'] }[c] || ['#1E9E5A', 'M8 13c1.5 2 6.5 2 8 0'];
  return '<svg width="' + t + '" height="' + t + '" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="' + f[0] + '"/><path d="' + f[1] +
    '" stroke="#FFFFFF" stroke-width="2" fill="none" stroke-linecap="round"/><circle cx="9" cy="9.5" r="1.2" fill="#FFFFFF"/><circle cx="15" cy="9.5" r="1.2" fill="#FFFFFF"/></svg>';
}
function av(el, cls) {
  if (!el) return '';
  return '<span class="av ' + (cls || '') + '" style="background:' + esc(el.couleur || '#5E6A7D') + '">' + esc((el.prenom || '?').charAt(0).toUpperCase()) + '</span>';
}

/* Ne remplace le contenu que s'il a changé (sinon un doigt posé sur un bouton pendant la mise à jour serait perdu) */
function poserHtml(el, html) {
  if (!el) return;
  if (el._html === html) return;
  el.innerHTML = html; el._html = html;
}

/* ---------------------------------------------------------------- Messages à l'écran */
let minuteurToast = 0;
function toast(msg, duree) {
  let t = $('#toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
  t.textContent = msg; t.hidden = false;
  clearTimeout(minuteurToast);
  minuteurToast = setTimeout(() => { t.hidden = true; }, duree || 3200);
}
function erreur(message, code) { const e = new Error(message); e.code = code || ''; return e; }

/* Feuille qui monte du bas (formulaires, choix) — posée dans #calque, jamais effacée par un rafraîchissement */
let feuilleOuverte = null;
function feuille(html, options) {
  fermerFeuille();
  const o = options || {};
  const v = document.createElement('div');
  v.className = 'voile';
  v.innerHTML = '<div class="feuille' + (o.large ? ' large' : '') + '" role="dialog" aria-modal="true"><div class="poignee"></div>' + html + '</div>';
  v.addEventListener('pointerdown', e => { if (e.target === v) v.dataset.dehors = '1'; });
  v.addEventListener('click', e => { if (e.target === v && v.dataset.dehors) fermerFeuille(); });
  $('#calque').appendChild(v);
  feuilleOuverte = { el: v, quandFerme: o.quandFerme };
  const champ = v.querySelector('[autofocus]');
  if (champ) setTimeout(() => champ.focus(), 60);
  if (o.monte) o.monte(v);
  return v;
}
function fermerFeuille() {
  if (!feuilleOuverte) return;
  const f = feuilleOuverte; feuilleOuverte = null;
  f.el.remove();
  if (f.quandFerme) f.quandFerme();
}
function confirmer(question, oui, libelle) {
  feuille('<h2>' + esc(question) + '</h2><div class="actions"><button class="btn second" data-a="fermer">Non</button><button class="btn" data-a="confirmerOui">' + esc(libelle || 'Oui') + '</button></div>');
  ACTIONS.confirmerOui = () => { fermerFeuille(); oui(); };
}

/* Écran plein (cloche, annonce, bon point…) au-dessus de tout */
function plein(cls, html, duree) {
  const d = document.createElement('div');
  d.className = 'plein ' + cls;
  d.innerHTML = html;
  d.addEventListener('click', e => { if (!e.target.closest('[data-a]')) d.remove(); });
  document.body.appendChild(d);
  if (duree) setTimeout(() => d.remove(), duree);
  return d;
}

/* ---------------------------------------------------------------- Actions (un seul écouteur pour toute l'appli) */
const ACTIONS = {
  fermer: () => fermerFeuille(),
  aller: el => aller(el.dataset.ecran, el.dataset.p),
  accueil: () => aller(E.role === 'eleve' ? 'eleve' : 'accueil')
};
document.addEventListener('click', e => {
  const el = e.target.closest('[data-a]');
  if (!el || el.disabled) return;
  const f = ACTIONS[el.dataset.a];
  if (!f) return;
  e.preventDefault();
  try { f(el, e); } catch (err) { console.error(err); toast(err.message || 'Oups, ça n’a pas marché.'); }
});
document.addEventListener('change', e => {
  const el = e.target.closest('[data-change]');
  if (el && ACTIONS[el.dataset.change]) ACTIONS[el.dataset.change](el, e);
});

/* ---------------------------------------------------------------- État de l'appli */
const E = {
  famille: lire('famille', ''),
  profils: lire('profils', null),
  role: null,          /* 'maitresse' | 'eleve' */
  moi: null,           /* 'emma' | 'maeva' | 'autre:Prénom' */
  classeId: null,
  classe: null,
  attente: [],         /* modifications pas encore envoyées */
  ecran: null, param: null,
  live: null,          /* session à deux : { code, etat, vu, decalage } */
  envoi: null,
  sablier: null,
  monEleve: null       /* côté élève : son identifiant dans la classe */
};
const envoiVide = () => ({ ev: [], etat: {}, traits: [], ardoise: [], effacerTableau: false, effacerArdoise: false });
E.envoi = envoiVide();

/* ---------------------------------------------------------------- Serveur (script Apps Script « Ma classe – serveur ») */
function serveur(d) {
  if (!C.SERVEUR || /A_REMPLACER/.test(C.SERVEUR)) return Promise.reject(erreur('L’appli n’est pas encore configurée : adresse du serveur à mettre dans config.js.', 'config'));
  d.famille = d.famille || E.famille;
  return fetch(C.SERVEUR, { method: 'POST', body: JSON.stringify(d), redirect: 'follow' })
    .catch(() => { throw erreur('Pas de réseau : vérifie le Wi-Fi.', 'reseau'); })
    .then(r => r.json().catch(() => { throw erreur('Le serveur de la classe ne répond pas correctement.', 'reseau'); }))
    .then(r => { if (r.erreur) throw erreur(r.erreur, r.code); return r; });
}

/* ---------------------------------------------------------------- La classe (données partagées) */
function eleves() { const c = E.classe; if (!c) return []; return (c.ordre || Object.keys(c.eleves || {})).map(id => c.eleves[id]).filter(Boolean); }
function eleve(id) { return E.classe && E.classe.eleves ? E.classe.eleves[id] : null; }
function profil(id) { return E.profils ? E.profils[id] : null; }
function prenomMaitresse() { const p = profil(E.classe && E.classe.maitresse); return p ? p.prenom : 'la maîtresse'; }
function idEleveDuProfil(p) {
  if (!p) return null;
  if (p.indexOf('autre:') === 0) return 'x-' + p.slice(6).toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '').slice(0, 20);
  return 'e-' + p;
}
function niveauEleve(id) {
  const el = eleve(id);
  if (el && el.profil && profil(el.profil)) return niveauDe(profil(el.profil));
  return niveauClasse();
}
/* Tables de multiplication déjà vues à l'école : 0 = pas encore (réglage de chaque joueuse) */
function tablesEleve(id) {
  const el = eleve(id), p = el && el.profil ? profil(el.profil) : null;
  if (p && p.tables !== undefined && p.tables !== null) return +p.tables;
  return indiceNiveau(niveauEleve(id)) >= 3 ? 10 : undefined;
}
function niveauClasse() { return (E.classe && NIVEAUX.indexOf(E.classe.nom) >= 0) ? E.classe.nom : 'CE2'; }

function appliquerOps(c, ops) {
  ops.forEach(op => {
    let o = c;
    for (let i = 0; i < op.p.length - 1; i++) {
      if (o[op.p[i]] === null || typeof o[op.p[i]] !== 'object') o[op.p[i]] = {};
      o = o[op.p[i]];
    }
    const k = op.p[op.p.length - 1];
    if (op.suppr) { if (Array.isArray(o)) o.splice(+k, 1); else delete o[k]; } else o[k] = op.v;
  });
}
function chargerClasse(id) {
  return serveur({ action: 'classe', id: id }).then(r => {
    if (E.classeId !== id) return;
    E.classe = r.classe;
    if (E.attente.length) appliquerOps(E.classe, E.attente);
    garder('classe.' + id, E.classe);
    rafraichir();
  });
}
let envoiEnCours = false, minuteurAttente = 0;
function modifier(ops) {
  if (!E.classe) return;
  appliquerOps(E.classe, ops);
  E.attente = E.attente.concat(ops);
  garder('attente.' + E.classeId, E.attente);
  garder('classe.' + E.classeId, E.classe);
  envoyerAttente();
  rafraichir();
}
const mettre = (chemin, v) => modifier([{ p: chemin, v: v }]);
const enlever = chemin => modifier([{ p: chemin, suppr: true }]);
function envoyerAttente() {
  if (envoiEnCours || !E.attente.length || !E.classeId) return;
  envoiEnCours = true;
  const id = E.classeId, lot = E.attente.slice(0, 150), revAvant = E.classe.rev || 0;
  serveur({ action: 'patch', id: id, ops: lot }).then(r => {
    envoiEnCours = false;
    if (E.classeId !== id) return;
    E.attente.splice(0, lot.length);
    garder('attente.' + id, E.attente);
    if (r.rev === revAvant + 1) { E.classe.rev = r.rev; garder('classe.' + id, E.classe); }
    else if (!E.attente.length) chargerClasse(id).catch(() => {});
    if (E.attente.length) envoyerAttente();
  }).catch(err => {
    envoiEnCours = false;
    if (err.code === 'reseau' || err.code === 'config') { clearTimeout(minuteurAttente); minuteurAttente = setTimeout(envoyerAttente, 5000); return; }
    /* refusé par le serveur : on abandonne ces modifications et on recharge la vraie classe */
    E.attente.splice(0, lot.length); garder('attente.' + id, E.attente);
    toast(err.message);
    chargerClasse(id).catch(() => {});
  });
}
function ouvrirClasseLocale(id) {
  E.classeId = id;
  E.classe = lire('classe.' + id, null);
  E.attente = lire('attente.' + id, []);
  if (E.attente.length) envoyerAttente();
  return chargerClasse(id).catch(err => { if (!E.classe) throw err; toast('Hors ligne : la classe affichée est celle gardée sur cet appareil.'); });
}

/* ---------------------------------------------------------------- Messages non lus (gardés sur l'appareil) */
function luCle() { return 'lu.' + E.classeId + '.' + E.role; }
function marquerLu(conv) { const l = lire(luCle(), {}); l[conv] = Date.now() + 1000; garder(luCle(), l); }
function nonLus(conv) {
  const l = lire(luCle(), {}), c = E.classe;
  if (!c) return 0;
  const moi = E.role === 'eleve' ? 'e' : 'm';
  return Object.values(c.messages || {}).filter(m => m.de !== moi && (!conv || m.c === conv) && m.d > (l[m.c] || 0) &&
    (E.role === 'maitresse' || m.c === E.monEleve)).length;
}
/* =====================================================================
   Sons (cloche, ding) et voix (lecture à voix haute)
   ===================================================================== */
let audio = null;
function debloquerSon() {
  try {
    if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') audio.resume();
  } catch (e) { audio = null; }
  try { if (window.speechSynthesis && !debloquerSon.fait) { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); debloquerSon.fait = true; } } catch (e) { /* rien */ }
}
document.addEventListener('pointerdown', debloquerSon, { capture: true });

function note(freq, debut, duree, volume, type) {
  if (!audio) return;
  const t = audio.currentTime + debut;
  const o = audio.createOscillator(), g = audio.createGain();
  o.type = type || 'sine'; o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(volume || 0.3, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
  o.connect(g); g.connect(audio.destination);
  o.start(t); o.stop(t + duree + 0.05);
}
const SONS = {
  cloche() {   /* une vraie sonnerie d'école : coups rapides pendant 2,5 s */
    debloquerSon();
    for (let i = 0; i < 26; i++) { note(1318, i * 0.095, 0.16, 0.22, 'triangle'); note(2637, i * 0.095, 0.09, 0.06, 'sine'); }
  },
  ding() { debloquerSon(); note(1046, 0, 0.5, 0.25); note(1568, 0.12, 0.6, 0.2); },
  bravo() { debloquerSon(); [523, 659, 784, 1046].forEach((f, i) => note(f, i * 0.09, 0.35, 0.22, 'triangle')); },
  rate() { debloquerSon(); note(330, 0, 0.25, 0.2, 'square'); note(247, 0.2, 0.35, 0.18, 'square'); },
  fin() { debloquerSon(); [784, 659, 523].forEach((f, i) => note(f, i * 0.22, 0.5, 0.25, 'triangle')); }
};

/* Voix française du navigateur */
let voixFr = null;
function choisirVoix() {
  if (!window.speechSynthesis) return;
  const l = speechSynthesis.getVoices().filter(v => /^fr/i.test(v.lang));
  voixFr = l.find(v => /fr-FR/i.test(v.lang) && /google|amélie|amelie|audrey|marie|denise|julie/i.test(v.name)) || l.find(v => /fr-FR/i.test(v.lang)) || l[0] || null;
}
if (window.speechSynthesis) { choisirVoix(); speechSynthesis.onvoiceschanged = choisirVoix; }
function dire(texte, options) {
  const o = options || {};
  return new Promise(ok => {
    if (!window.speechSynthesis || !texte) { setTimeout(ok, 600); return; }
    if (!o.suite) speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(texte);
    u.lang = 'fr-FR'; if (voixFr) u.voice = voixFr;
    u.rate = o.vitesse || 0.95; u.pitch = o.ton || 1;
    let fini = false;
    const finir = () => { if (!fini) { fini = true; ok(); } };
    u.onend = finir; u.onerror = finir;
    setTimeout(finir, 1500 + texte.length * 140);   /* certaines tablettes oublient de prévenir à la fin */
    speechSynthesis.speak(u);
  });
}

/* =====================================================================
   Jouer à deux : la maîtresse ouvre la classe (code à 4 chiffres),
   chaque appareil interroge le serveur toutes les 1 à 3 secondes.
   ===================================================================== */
let minuteurLive = 0, liveEnCours = false, liveRelance = false;
function maintenantServeur() { return Date.now() + ((E.live && E.live.decalage) || 0); }

function demarrerLive(code, etat) {
  E.live = { code: code, etat: etat || {}, vu: { n: 0, tn: 0, te: -1, an: 0, ae: -1 }, decalage: 0, premier: true, horsLigne: false };
  E.envoi = envoiVide();
  if (E.role === 'maitresse') {   /* la maîtresse est la seule à écrire au tableau : elle renvoie le sien */
    const l = FLUX.T.s.length ? FLUX.T.s : lire('tableau.' + E.classeId, []);
    FLUX.T.s = l.slice();
    if (l.length) { E.envoi.effacerTableau = true; E.envoi.traits = l.map(traitPropre); }
  }
  garderSession('live', { code: code, role: E.role, moi: E.moi, classeId: E.classeId });
  clearTimeout(minuteurLive);
  tourLive();
}
function arreterLive() {
  clearTimeout(minuteurLive);
  E.live = null;
  E.envoi = envoiVide();
  garderSession('live', undefined);
}
function envoyerVite() {
  if (!E.live) return;
  if (liveEnCours) { liveRelance = true; return; }
  clearTimeout(minuteurLive);
  tourLive();
}
function liveRapide() {
  const l = E.live && E.live.etat;
  return !!(l && (l.exo || l.tableauDirect || l.appel || E.ecran === 'tableau' || E.ecran === 'exercice'));
}
function tourLive() {
  if (!E.live) return;
  liveEnCours = true;
  const envoi = E.envoi;
  E.envoi = envoiVide();
  /* gros dessins : on envoie par morceaux */
  E.envoi.traits = envoi.traits.splice(150);
  E.envoi.ardoise = envoi.ardoise.splice(150);
  const code = E.live.code;
  serveur({ action: 'live', code: code, role: E.role, vu: E.live.vu, envoi: envoi }).then(r => {
    liveEnCours = false;
    if (!E.live || E.live.code !== code) return;
    E.live.horsLigne = false;
    traiterLive(r);
  }).catch(err => {
    liveEnCours = false;
    if (!E.live || E.live.code !== code) return;
    if (err.code === 'famille') { toast(err.message); return; }
    /* pas de réseau : on remet de côté ce qui n'est pas parti */
    E.live.horsLigne = true;
    const n = E.envoi;
    E.envoi = {
      ev: envoi.ev.concat(n.ev), etat: Object.assign({}, envoi.etat, n.etat),
      traits: n.effacerTableau ? n.traits : envoi.traits.concat(n.traits),
      ardoise: n.effacerArdoise ? n.ardoise : envoi.ardoise.concat(n.ardoise),
      effacerTableau: envoi.effacerTableau || n.effacerTableau, effacerArdoise: envoi.effacerArdoise || n.effacerArdoise
    };
  }).then(() => {
    if (!E.live || E.live.code !== code) return;
    clearTimeout(minuteurLive);
    const presse = liveRelance || E.envoi.ev.length || E.envoi.traits.length || E.envoi.ardoise.length;
    liveRelance = false;
    /* tableau ou ardoise en direct : on regarde très souvent pour que les traits arrivent presque tout de suite */
    const direct = E.live.etat && (E.live.etat.tableauDirect || E.live.etat.exo) && !E.live.etat.exo?.fini;
    minuteurLive = setTimeout(tourLive, presse ? 120 : E.live.horsLigne ? 5000 : direct ? 600 : liveRapide() ? 1300 : 2600);
  });
}

function traiterLive(r) {
  if (r.ferme) {
    const role = E.role;
    arreterLive();
    if (role === 'eleve') { toast('La maîtresse a fermé la classe.'); sortir(); }
    else { toast('La classe a été fermée (plus de 6 heures) : rouvre-la pour jouer à deux.'); rafraichir(); }
    return;
  }
  const L = E.live, avant = L.etat || {};
  L.decalage = r.maintenant - Date.now();
  L.etat = Object.assign({}, r.live, E.envoi.etat);   /* ce qui n'est pas encore parti reste prioritaire */
  if (r.plein) toast('Le tableau est plein : efface-le ou garde-le pour continuer.');

  /* traits du tableau (écrits par la maîtresse) et de l'ardoise (écrits par l'élève) */
  const estMaitresse = E.role === 'maitresse';
  recevoirFlux('T', r.t, r.tn, estMaitresse);
  recevoirFlux('A', r.a, r.an, !estMaitresse);
  L.premier = false;

  (r.ev || []).forEach(ev => { if (ev.n > L.vu.n && ev.de !== E.role) recevoirEvenement(ev); });
  L.vu.n = Math.max(L.vu.n, r.n || 0);

  if (E.classe && r.rev > (E.classe.rev || 0) && !E.attente.length && !envoiEnCours) chargerClasse(E.classeId).catch(() => {});

  changementLive(avant, L.etat);
}
/* Chaque flux n'a qu'un seul auteur : l'auteur n'écoute son propre flux qu'au premier tour (pour le retrouver après un rechargement) */
const FLUX = { T: { s: [], e: -1, ecouteurs: [] }, A: { s: [], e: -1, ecouteurs: [] } };
function recevoirFlux(nom, f, total, auteur) {
  const L = E.live, F = FLUX[nom], k = nom === 'T' ? 't' : 'a';
  if (!f) return;
  if (auteur) {
    if (L.premier && f.s.length && !F.s.length) { F.s = f.s.slice(); F.e = f.e; F.ecouteurs.forEach(fn => fn('tout')); }
  } else if (f.tout || f.e !== L.vu[k + 'e']) {
    F.s = f.s.slice(); F.e = f.e; F.ecouteurs.forEach(fn => fn('tout'));
  } else if (f.s.length) {
    F.s = F.s.concat(f.s); F.ecouteurs.forEach(fn => fn('ajout', f.s));
  }
  L.vu[k + 'n'] = total; L.vu[k + 'e'] = f.e;
}
function ecouterFlux(nom, fn) { FLUX[nom].ecouteurs.push(fn); return () => { FLUX[nom].ecouteurs = FLUX[nom].ecouteurs.filter(x => x !== fn); }; }
function ajouterAuFlux(nom, t) {
  const trait = traitPropre(t);
  FLUX[nom].s.push(trait);
  if (!E.live) return;
  (nom === 'T' ? E.envoi.traits : E.envoi.ardoise).push(trait);
  envoyerVite();
}
function viderFlux(nom) {
  FLUX[nom].s = [];
  if (!E.live) return;
  if (nom === 'T') { E.envoi.traits = []; E.envoi.effacerTableau = true; } else { E.envoi.ardoise = []; E.envoi.effacerArdoise = true; }
  envoyerVite();
}

function evenement(type, data) {
  if (!E.live) return;
  E.envoi.ev.push({ type: type, data: data === undefined ? null : data });
  envoyerVite();
}
function etatLive(champs) {
  if (!E.live) return;
  Object.assign(E.envoi.etat, champs);
  Object.assign(E.live.etat, champs);
  envoyerVite();
}
function eleveConnecte() {
  const l = E.live && E.live.etat;
  return !!(l && l.eleve && l.eleveVu && maintenantServeur() - l.eleveVu < 12000);
}
function maitresseConnectee() {
  const l = E.live && E.live.etat;
  return !!(l && l.maitresseVu && maintenantServeur() - l.maitresseVu < 12000);
}
function idEleveLive() { return E.live && E.live.etat && E.live.etat.eleve ? idEleveDuProfil(E.live.etat.eleve) : null; }
/* =====================================================================
   Dessin au doigt : tableau noir (craie) et ardoise de l'élève (feutre)
   Les traits sont rangés dans un repère de 1600 de large, quel que soit l'écran,
   et codés de façon très compacte pour passer par le serveur.
   ===================================================================== */
const LARG = 1600, HAUT_MAX = 2400;
const CRAIES = ['#F4F1E8', '#F2E27A', '#F6B8C8', '#9FD3F5', '#B8E3A1'];
const FEUTRES = ['#1F4FA8', '#D64933', '#2F6B45', '#23324A', '#B7791F'];
const EPAISSEURS = { noir: [5, 9, 15], blanc: [6, 10, 16] };
const ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

/* Points → texte : premier point en clair, puis des petits pas d'un caractère chacun */
function coder(points) {
  if (!points.length) return '';
  let x = Math.round(points[0][0]), y = Math.round(points[0][1]);
  let s = x + ',' + y + ':';
  for (let i = 1; i < points.length; i++) {
    const tx = Math.round(points[i][0]), ty = Math.round(points[i][1]);
    const dx = tx - x, dy = ty - y;
    const pas = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 30));
    for (let k = 1; k <= pas; k++) {
      s += ALPHA[Math.round(x + dx * k / pas) - Math.round(x + dx * (k - 1) / pas) + 32] + ALPHA[Math.round(y + dy * k / pas) - Math.round(y + dy * (k - 1) / pas) + 32];
    }
    x = tx; y = ty;
  }
  return s;
}
function decoder(s) {
  const i = s.indexOf(':');
  if (i < 0) return [];
  const p0 = s.slice(0, i).split(',');
  let x = +p0[0], y = +p0[1];
  const pts = [[x, y]];
  for (let k = i + 1; k + 1 < s.length; k += 2) {
    x += ALPHA.indexOf(s[k]) - 32; y += ALPHA.indexOf(s[k + 1]) - 32;
    pts.push([x, y]);
  }
  return pts;
}

/* Texture de craie : la couleur avec des petits trous, toujours la même (hasard « fixe ») */
const motifsCraie = {};
function motifCraie(ctx, couleur) {
  if (motifsCraie[couleur]) return ctx.createPattern(motifsCraie[couleur], 'repeat');
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = couleur; g.fillRect(0, 0, 64, 64);
  const img = g.getImageData(0, 0, 64, 64);
  let graine = 12345;
  const alea = () => { graine = (graine * 16807) % 2147483647; return graine / 2147483647; };
  for (let p = 0; p < img.data.length; p += 4) {
    const r = alea();
    img.data[p + 3] = r < 0.12 ? 40 : r < 0.3 ? 170 : 235;
  }
  g.putImageData(img, 0, 0);
  motifsCraie[couleur] = c;
  return ctx.createPattern(c, 'repeat');
}

function dessinerTrait(ctx, t, style) {
  if (t.k === 't') {   /* texte écrit au clavier */
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = style === 'noir' ? motifCraie(ctx, CRAIES[t.c] || CRAIES[0]) : (FEUTRES[t.c] || FEUTRES[0]);
    ctx.font = (t.s || 56) + 'px Schoolbell, cursive';
    ctx.textBaseline = 'top';
    String(t.t || '').split('\n').forEach((l, i) => ctx.fillText(l, t.x, t.y + i * (t.s || 56) * 1.25));
    ctx.restore();
    return;
  }
  const pts = t.pts || (t.pts = decoder(t.d || ''));
  if (!pts.length) return;
  ctx.save();
  const eponge = t.c === 9;
  ctx.globalCompositeOperation = eponge ? 'destination-out' : 'source-over';
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.lineWidth = eponge ? 70 : (EPAISSEURS[style] || EPAISSEURS.noir)[t.w || 0] || 8;
  ctx.strokeStyle = eponge ? '#000' : style === 'noir' ? motifCraie(ctx, CRAIES[t.c] || CRAIES[0]) : (FEUTRES[t.c] || FEUTRES[0]);
  ctx.fillStyle = ctx.strokeStyle;
  if (pts.length === 1) {
    ctx.beginPath(); ctx.arc(pts[0][0], pts[0][1], ctx.lineWidth / 2, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length - 1; i++) {
      const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2;
      ctx.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
    }
    const d = pts[pts.length - 1]; ctx.lineTo(d[0], d[1]);
    ctx.stroke();
  }
  ctx.restore();
}

/* Une planche à dessin posée dans un conteneur : repère de 1600 de large, quelle que soit la taille de l'écran */
function Planche(conteneur, o) {
  const style = o.style || 'noir';
  const fond = document.createElement('canvas');
  const dessus = document.createElement('canvas');
  [fond, dessus].forEach(c => { c.style.position = 'absolute'; c.style.left = '0'; c.style.top = '0'; c.style.width = '100%'; c.style.height = '100%'; conteneur.appendChild(c); });
  dessus.style.touchAction = 'none';
  const P = {
    traits: [], outil: { c: 0, w: 1, eponge: false, regle: false, clavier: false },
    ecrire: o.ecrire !== false, echelle: 1
  };
  function taille() {
    const r = conteneur.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    [fond, dessus].forEach(c => { c.width = Math.round(r.width * dpr); c.height = Math.round(r.height * dpr); });
    /* toute la largeur est toujours visible ; la hauteur visible dépend de l'écran */
    P.echelle = r.width / LARG;
    P.dx = 0; P.dy = 0;
    P.dpr = dpr;
    redessiner();
  }
  function prep(ctx) { ctx.setTransform(P.dpr * P.echelle, 0, 0, P.dpr * P.echelle, P.dpr * P.dx, P.dpr * P.dy); }
  function redessiner() {
    const ctx = fond.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, fond.width, fond.height);
    prep(ctx);
    P.traits.forEach(t => dessinerTrait(ctx, t, style));
  }
  P.redessiner = redessiner;
  P.remplacer = l => { P.traits = l.slice(); redessiner(); };
  P.ajouter = l => { const ctx = fond.getContext('2d'); prep(ctx); l.forEach(t => { P.traits.push(t); dessinerTrait(ctx, t, style); }); };
  P.vider = () => { P.traits = []; redessiner(); };
  P.ajouterTexte = (x, y, texte, s) => {
    const t = { k: 't', x: Math.round(x), y: Math.round(y), t: texte, s: s, c: P.outil.c };
    P.ajouter([t]);
    if (o.quandTrait) o.quandTrait(t);
  };

  /* dessin au doigt */
  let encours = null;
  function point(e) {
    const r = dessus.getBoundingClientRect();
    return [Math.max(0, Math.min(LARG, (e.clientX - r.left - P.dx) / P.echelle)), Math.max(0, Math.min(HAUT_MAX, (e.clientY - r.top - P.dy) / P.echelle))];
  }
  function apercu() {
    const ctx = dessus.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, dessus.width, dessus.height);
    if (!encours) return;
    prep(ctx);
    const t = { c: P.outil.eponge ? 9 : P.outil.c, w: P.outil.w, pts: encours.regle ? [encours.pts[0], encours.pts[encours.pts.length - 1]] : encours.pts };
    if (t.c === 9) {   /* l'éponge : on montre seulement un rond */
      const d = encours.pts[encours.pts.length - 1];
      ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(d[0], d[1], 35, 0, Math.PI * 2); ctx.stroke();
      const f = fond.getContext('2d'); prep(f); dessinerTrait(f, { c: 9, pts: encours.pts.slice(-2) }, style);
      return;
    }
    dessinerTrait(ctx, t, style);
  }
  dessus.addEventListener('pointerdown', e => {
    if (!P.ecrire) return;
    if (P.outil.clavier) { if (o.quandClavier) o.quandClavier(point(e)); return; }
    if (encours) return;
    dessus.setPointerCapture(e.pointerId);
    encours = { id: e.pointerId, pts: [point(e)], regle: P.outil.regle, envoye: 0, dernier: Date.now() };
    apercu();
  });
  dessus.addEventListener('pointermove', e => {
    if (!encours || e.pointerId !== encours.id) return;
    const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    evs.forEach(ev => {
      const p = point(ev), d = encours.pts[encours.pts.length - 1];
      if (Math.hypot(p[0] - d[0], p[1] - d[1]) >= 3) encours.pts.push(p);
    });
    apercu();
    /* en direct : le trait part en petits morceaux pendant qu'on dessine (pas pour la règle, qui ne fait qu'un trait droit) */
    if (o.quandMorceau && !encours.regle && Date.now() - encours.dernier > 220 && encours.pts.length - encours.envoye >= 2) {
      const morceau = encours.pts.slice(Math.max(0, encours.envoye - 1));
      encours.envoye = encours.pts.length; encours.dernier = Date.now();
      o.quandMorceau({ c: P.outil.eponge ? 9 : P.outil.c, w: P.outil.w, d: coder(morceau) });
    }
  });
  const finir = e => {
    if (!encours || e.pointerId !== encours.id) return;
    const pts = encours.regle ? [encours.pts[0], encours.pts[encours.pts.length - 1]] : encours.pts;
    const t = { c: P.outil.eponge ? 9 : P.outil.c, w: P.outil.w, d: coder(pts) };
    const fin = encours;
    encours = null;
    apercu();
    P.ajouter([t]);
    if (o.quandMorceau && !fin.regle) {
      const reste = fin.pts.slice(Math.max(0, fin.envoye - 1));
      if (reste.length && (fin.envoye === 0 || reste.length > 1)) o.quandMorceau({ c: t.c, w: t.w, d: coder(reste) });
    } else if (o.quandTrait) o.quandTrait(t);
  };
  dessus.addEventListener('pointerup', finir);
  dessus.addEventListener('pointercancel', finir);

  const obs = new ResizeObserver(taille);
  obs.observe(conteneur);
  if (document.fonts) document.fonts.load('40px Schoolbell').then(redessiner).catch(() => {});
  P.detruire = () => obs.disconnect();
  taille();
  return P;
}

/* Les traits sans leurs points décodés (pour l'envoi) */
const traitPropre = t => t.k === 't' ? { k: 't', x: t.x, y: t.y, t: t.t, s: t.s, c: t.c } : { c: t.c, w: t.w, d: t.d };
/* =====================================================================
   Contenu des exercices (selon le niveau de l'élève) et messages surprises
   ===================================================================== */
const entre = (a, b) => a + hasard(b - a + 1);

/* Calcul mental : une question au hasard pour le niveau (CP = 0 … 3e = 8) */
function questionCalcul(niv, tablesMax) {
  const i = indiceNiveau(niv);
  const tm = tablesMax === undefined ? (i >= 3 ? 10 : 0) : tablesMax;   /* 0 = pas encore de multiplication */
  const q = (texte, r) => ({ q: texte, r: String(r).replace('.', ',') });
  const tables = (min, max) => { const a = entre(min, Math.min(max, Math.max(tm, min))), b = entre(2, 10); return q(a + ' × ' + b + ' = ?', a * b); };
  const t = hasard(4);
  switch (i) {
    case 0: { if (t < 2) { const a = entre(1, 9), b = entre(1, 10 - a); return q(a + ' + ' + b + ' = ?', a + b); } const a = entre(3, 10), b = entre(1, a - 1); return q(a + ' − ' + b + ' = ?', a - b); }
    case 1: {
      if (t === 0) { const a = entre(11, 60), b = entre(2, 9); return q(a + ' + ' + b + ' = ?', a + b); }
      if (t === 1) { const a = entre(20, 90), b = entre(2, 9); return q(a + ' − ' + b + ' = ?', a - b); }
      if (t === 2) { const a = entre(2, 25); return q('Le double de ' + a + ' = ?', a * 2); }
      if (tm >= 2) return tables(2, 5);
      { const a = entre(1, 9) * 10; return q(a + ' + 10 = ?', a + 10); }
    }
    case 2: {
      /* CE2 : les tables seulement quand elles ont été vues en classe (réglage de la joueuse) */
      if (t <= 1 && tm >= 2) return tables(2, tm);
      const u = hasard(5);
      if (u === 0) { const a = entre(12, 69), b = entre(11, 30); return q(a + ' + ' + b + ' = ?', a + b); }
      if (u === 1) { const a = entre(40, 99), b = entre(11, a - 10); return q(a + ' − ' + b + ' = ?', a - b); }
      if (u === 2) { const a = entre(1, 9) * 10; return q('Combien faut-il ajouter à ' + a + ' pour faire 100 ?', 100 - a); }
      if (u === 3) { const a = entre(2, 9) * 2 + (hasard(2) ? 20 : 0); return q('La moitié de ' + a + ' = ?', a / 2); }
      { const a = entre(11, 49); return q('Le double de ' + a + ' = ?', a * 2); }
    }
    case 3: {
      if (t === 0) return tables(2, 9);
      if (t === 1) { const b = entre(2, 9), r = entre(2, 10); return q((b * r) + ' ÷ ' + b + ' = ?', r); }
      if (t === 2) { const a = entre(120, 900), b = entre(11, 99); return q(a + ' − ' + b + ' = ?', a - b); }
      const a = entre(3, 99); return q(a + ' × 100 = ?', a * 100);
    }
    case 4: {
      if (t === 0) { const a = entre(1, 9) / 2; return q(String(a).replace('.', ',') + ' + ' + String(a).replace('.', ',') + ' = ?', a * 2); }
      if (t === 1) { const a = entre(12, 98) / 10; return q(String(a).replace('.', ',') + ' × 10 = ?', Math.round(a * 100) / 10); }
      if (t === 2) { const a = entre(10, 90) * 2; return q('La moitié de ' + a + ' = ?', a / 2); }
      const b = entre(3, 9), r = entre(3, 12); return q((b * r) + ' ÷ ' + b + ' = ?', r);
    }
    case 5: {
      if (t === 0) { const f = piocher([[2, 'la moitié'], [4, 'le quart'], [3, 'le tiers']]), n = f[0] * entre(2, 12); return q(f[1][0].toUpperCase() + f[1].slice(1) + ' de ' + n + ' = ?', n / f[0]); }
      if (t === 1) { const a = entre(11, 49) / 10, b = entre(11, 49) / 10; return q(String(a).replace('.', ',') + ' + ' + String(b).replace('.', ',') + ' = ?', Math.round((a + b) * 10) / 10); }
      if (t === 2) { const a = entre(2, 9), b = entre(2, 9), c = entre(1, 9); return q(c + ' + ' + a + ' × ' + b + ' = ?', c + a * b); }
      const a = entre(2, 9) * 100; return q(a + ' ÷ 100 = ?', a / 100);
    }
    case 6: {
      if (t === 0) { const a = -entre(1, 9), b = entre(1, 12); return q('(' + a + ') + ' + b + ' = ?', a + b); }
      if (t === 1) { const a = entre(2, 9), b = entre(2, 9), c = entre(1, 9); return q('(' + c + ' + ' + a + ') × ' + b + ' = ?', (c + a) * b); }
      if (t === 2) { const p = piocher([10, 50, 25]), n = piocher([20, 40, 60, 80, 100, 200]); return q(p + ' % de ' + n + ' = ?', p * n / 100); }
      const a = entre(2, 9), b = entre(1, 9); return q(a + ' − ' + (a + b) + ' = ?', -b);
    }
    case 7: {
      if (t === 0) { const a = -entre(2, 9), b = entre(2, 9) * piocher([1, -1]); return q('(' + a + ') × (' + b + ') = ?', a * b); }
      if (t === 1) { const a = piocher([2, 3, 5, 10]), n = a === 10 ? entre(2, 4) : entre(2, 4); return q(a + ' puissance ' + n + ' = ?', Math.pow(a, n)); }
      if (t === 2) { const x = entre(2, 15), b = entre(2, 20); return q('x + ' + b + ' = ' + (x + b) + '   x = ?', x); }
      const x = entre(2, 9), a = entre(2, 6); return q(a + 'x = ' + (a * x) + '   x = ?', x);
    }
    default: {
      if (t === 0) { const a = entre(2, 15); return q(a + '² = ?', a * a); }
      if (t === 1) { const a = entre(2, 12); return q('Racine carrée de ' + (a * a) + ' = ?', a); }
      if (t === 2) { const x = entre(1, 9), a = entre(2, 5), b = entre(1, 9); return q(a + 'x + ' + b + ' = ' + (a * x + b) + '   x = ?', x); }
      const p = piocher([20, 30, 75]), n = piocher([40, 80, 120, 200]); return q(p + ' % de ' + n + ' = ?', p * n / 100);
    }
  }
}
function questionsCalcul(niv, n, tablesMax) {
  const l = [], vues = {};
  for (let essai = 0; l.length < n && essai < n * 20; essai++) {
    const x = questionCalcul(niv, tablesMax);
    if (!vues[x.q]) { vues[x.q] = 1; l.push(x); }
  }
  return l;
}

/* Dictées : phrases lues à voix haute par la tablette */
const DICTEES = [
  [ /* CP – CE2 */
    'Le petit chat gris dort au soleil.', 'Les enfants jouent dans la cour de l’école.', 'Demain, nous irons à la bibliothèque.',
    'Maman prépare une tarte aux pommes.', 'Le chien court après la balle rouge.', 'Il pleut, je prends mon parapluie.',
    'La maîtresse écrit au tableau.', 'Mon frère a un vélo bleu.', 'Les oiseaux chantent dans les arbres.', 'Le lapin mange une carotte.',
    'Nous allons à la piscine le mercredi.', 'La lune brille dans le ciel noir.', 'J’aime lire des histoires de dragons.', 'Le boulanger vend du pain chaud.'
  ],
  [ /* CM1 – 6e */
    'Les feuilles mortes tombent doucement sur le chemin.', 'Pendant les vacances, nous avons visité un château fort.',
    'Le vent souffle si fort que les volets claquent.', 'Mes cousins sont arrivés hier soir avec leurs valises.',
    'La neige recouvre les toits du village endormi.', 'Le marchand de fruits installe ses cagettes sur la place.',
    'Les élèves écoutent attentivement l’histoire de la maîtresse.', 'Au bord de la mer, les mouettes tournoient au-dessus des bateaux.',
    'Ma grand-mère conserve ses photos dans une vieille boîte en fer.', 'Le spectacle commencera dès que les lumières s’éteindront.',
    'Nous avons planté des tomates et des haricots dans le jardin.', 'Les pompiers sont intervenus rapidement pour éteindre le feu.'
  ],
  [ /* 5e et au-delà */
    'Malgré la tempête, les marins ont réussi à regagner le port.', 'Les randonneurs se sont arrêtés au sommet pour admirer le paysage.',
    'Quoiqu’il fût tard, le château restait illuminé.', 'Les lettres qu’elle avait écrites ont été retrouvées dans le grenier.',
    'Dès l’aube, les agriculteurs se sont mis au travail.', 'Ces vieilles légendes, nos grands-parents nous les ont souvent racontées.',
    'Il faut que tu viennes avant que la nuit ne tombe.', 'Les comédiens se sont salués après une représentation applaudie.',
    'Quelles que soient les difficultés, elle ne renoncera jamais.', 'Les hirondelles sont revenues, annonçant le printemps.',
    'Après s’être longuement entraînés, les athlètes ont battu le record.', 'Les nuages s’amoncelaient à l’horizon, menaçants.'
  ]
];
const cycleDe = niv => { const i = indiceNiveau(niv); return i <= 2 ? 0 : i <= 5 ? 1 : 2; };
function questionsDictee(niv, n) { return melanger(DICTEES[cycleDe(niv)]).slice(0, n).map(p => ({ q: p, r: p })); }

/* QCM : la bonne réponse est toujours la première ici (les choix sont mélangés au lancement) */
const QCM = [
  [ /* CP – CE2 */
    ['Combien de pattes a une araignée ?', '8', '6', '4'], ['Quel est le contraire de « grand » ?', 'petit', 'gros', 'long'],
    ['Combien de jours y a-t-il dans une semaine ?', '7', '5', '10'], ['Quel animal pond des œufs ?', 'la poule', 'le chat', 'la vache'],
    ['Combien font 5 + 5 ?', '10', '55', '12'], ['Quelle saison vient après l’hiver ?', 'le printemps', 'l’automne', 'l’été'],
    ['Quel mot est un verbe ?', 'courir', 'maison', 'jolie'], ['De quelle couleur est le ciel quand il fait beau ?', 'bleu', 'vert', 'rose'],
    ['Combien de doigts a une main ?', '5', '4', '10'], ['Quel est le pluriel de « un cheval » ?', 'des chevaux', 'des chevals', 'des chevalles'],
    ['Quelle forme a 3 côtés ?', 'le triangle', 'le carré', 'le rond'], ['Où vit le poisson ?', 'dans l’eau', 'dans un arbre', 'sous la terre'],
    ['Combien y a-t-il de mois dans une année ?', '12', '10', '7'], ['Quel mot commence par la lettre B ?', 'ballon', 'pomme', 'domino'],
    ['Combien font 10 + 7 ?', '17', '107', '71'], ['Quel est le féminin de « le roi » ?', 'la reine', 'la roie', 'la princesse']
  ],
  [ /* CM1 – 6e */
    ['Quelle est la capitale de la France ?', 'Paris', 'Lyon', 'Marseille'], ['Combien font 7 × 8 ?', '56', '54', '48'],
    ['Quel est le plus long fleuve de France ?', 'la Loire', 'la Seine', 'le Rhône'], ['Combien de côtés a un hexagone ?', '6', '5', '8'],
    ['Quel est le sujet dans « Le chat mange » ?', 'le chat', 'mange', 'le'], ['Quelle planète est la plus proche du Soleil ?', 'Mercure', 'Mars', 'Vénus'],
    ['Combien de minutes dans une heure ?', '60', '100', '30'], ['Quel mot est un adjectif ?', 'courageux', 'courage', 'courir'],
    ['Quel est le passé composé de « je finis » ?', 'j’ai fini', 'je finissais', 'je finirai'], ['Combien font 1 000 − 1 ?', '999', '990', '1 001'],
    ['Quel océan borde l’ouest de la France ?', 'l’Atlantique', 'le Pacifique', 'l’océan Indien'], ['Un angle droit mesure…', '90°', '180°', '45°'],
    ['Combien de centimètres dans un mètre ?', '100', '10', '1 000'], ['Qui a peint la Joconde ?', 'Léonard de Vinci', 'Picasso', 'Monet'],
    ['Quel est le synonyme de « rapide » ?', 'vif', 'lent', 'lourd'], ['Combien vaut la moitié de 3 ?', '1,5', '1', '2']
  ],
  [ /* 5e et au-delà */
    ['Quelle est la valeur de 2³ ?', '8', '6', '9'], ['Qui a écrit « Les Misérables » ?', 'Victor Hugo', 'Molière', 'Zola'],
    ['Quel est le symbole chimique de l’eau ?', 'H₂O', 'O₂', 'CO₂'], ['Combien font (−3) × (−4) ?', '12', '−12', '−7'],
    ['En quelle année a eu lieu la prise de la Bastille ?', '1789', '1815', '1914'], ['Quelle est la somme des angles d’un triangle ?', '180°', '360°', '90°'],
    ['Quel temps est « nous chanterions » ?', 'conditionnel présent', 'futur simple', 'imparfait'], ['Quelle est la racine carrée de 81 ?', '9', '8', '18'],
    ['Quel organe pompe le sang ?', 'le cœur', 'les poumons', 'le foie'], ['Quelle est la capitale de l’Espagne ?', 'Madrid', 'Barcelone', 'Lisbonne'],
    ['Que vaut 25 % de 80 ?', '20', '25', '40'], ['Quelle figure de style dans « fort comme un lion » ?', 'une comparaison', 'une métaphore', 'une répétition'],
    ['Combien de côtés a un octogone ?', '8', '6', '10'], ['Qui était le premier empereur des Français ?', 'Napoléon Ier', 'Louis XIV', 'Charlemagne'],
    ['Si 3x = 21, combien vaut x ?', '7', '18', '24'], ['Quel gaz les plantes absorbent-elles ?', 'le dioxyde de carbone', 'l’oxygène', 'l’hélium']
  ]
];
function questionsQcm(niv, n) {
  return melanger(QCM[cycleDe(niv)]).slice(0, n).map(l => {
    const choix = melanger(l.slice(1));
    return { q: l[0], choix: choix, r: l[1] };
  });
}

const TYPES_EXO = {
  calcul: { nom: 'Calcul mental', aide: 'Elle écrit le résultat sur son ardoise', n: 10, ic: 'eclair' },
  dictee: { nom: 'Dictée', aide: 'La tablette lit la phrase, elle l’écrit', n: 4, ic: 'hautparleur' },
  qcm: { nom: 'QCM', aide: 'Elle touche la bonne réponse', n: 8, ic: 'liste' },
  ardoise: { nom: 'Ardoise libre', aide: 'Tu poses tes propres questions', n: 0, ic: 'stylo' },
  fiches: { nom: 'Fiches d’Emma', aide: 'Les quiz de ses vraies fiches de révision', n: 10, ic: 'livre' }
};

/* Messages surprises : des parents imaginaires et la directrice écrivent à la maîtresse */
const SURPRISES_PARENTS = [
  'Bonjour Maîtresse, {p} a oublié son cahier de poésie à l’école. Pouvons-nous le récupérer demain ?',
  'Bonjour, pourrions-nous vous rencontrer cette semaine pour parler des progrès de {p} ?',
  'Merci pour la sortie ! {p} n’a parlé que de ça toute la soirée.',
  '{p} a perdu son bonnet bleu dans la cour. L’auriez-vous vu ?',
  'Bonjour Maîtresse, {p} n’a pas bien compris les devoirs de maths. Pouvez-vous réexpliquer demain ?',
  'Pouvez-vous rappeler à {p} de rapporter le livre de la bibliothèque ?',
  'Bonjour Maîtresse, c’est l’anniversaire de {p} vendredi : pouvons-nous apporter un gâteau pour la classe ?',
  '{p} adore vos dictées : à la maison, on s’entraîne tous les soirs !',
  'Bonjour, {p} a un peu mal au ventre ce matin. Merci d’y faire attention.',
  'Merci pour le joli diplôme, il est accroché dans la chambre de {p} !'
];
/* Ces messages arrivent en début de séance et décident de l'absence (a) ou du retard (r) de la peluche aujourd'hui */
const SURPRISES_ABSENCE = [
  { t: 'Bonjour Maîtresse, {p} est malade et restera à la maison aujourd’hui.', e: 'a' },
  { t: '{p} ne viendra pas à l’école aujourd’hui : rendez-vous chez le dentiste.', e: 'a' },
  { t: 'Bonjour, {p} part chez ses grands-parents : pas d’école aujourd’hui. Merci !', e: 'a' },
  { t: 'Bonjour, {p} arrivera en retard ce matin : la voiture ne veut pas démarrer !', e: 'r' },
  { t: '{p} a raté le bus ce matin, arrivée en retard. Désolés !', e: 'r' }
];
/* {jour} = une date dans les jours qui viennent ; rdv = ce qui s'ajoute tout seul dans l'emploi du temps */
const SURPRISES_DIRECTRICE = [
  { t: 'Rappel : la photo de classe aura lieu {jour} à 10 h. Les élèves doivent être bien coiffés !', rdv: { type: 'evenement', titre: 'Photo de classe', h: '10h00' } },
  { t: 'Exercice d’évacuation incendie {jour} à 10 h 30. Merci de préparer les élèves.', rdv: { type: 'evenement', titre: 'Exercice incendie', h: '10h30' } },
  { t: 'Le menu de la cantine change vendredi : poisson pané et frites !' },
  { t: 'Pouvez-vous m’envoyer la liste d’appel de ce matin, s’il vous plaît ?' },
  { t: 'Bravo pour le spectacle de votre classe, toute l’école a adoré !' },
  { t: 'Réunion des maîtresses {jour} à 17 h dans la salle des maîtres.', rdv: { type: 'evenement', titre: 'Réunion des maîtresses', h: '17h00' } },
  { t: 'La sortie au musée est confirmée pour {jour}. Pensez à faire signer les mots aux parents !', rdv: { type: 'evenement', titre: 'Sortie au musée', h: '9h00' } },
  { t: 'Le conseil de classe aura lieu {jour} à 16 h. Préparez les bulletins.', rdv: { type: 'conseil', h: '16h00' } },
  { t: 'Un inspecteur passera dans votre classe {jour} à 9 h.', rdv: { type: 'evenement', titre: 'Visite de l’inspecteur', h: '9h00' } },
  { t: 'Pouvez-vous passer me voir dans mon bureau {jour} à 16 h 30 ?', rdv: { type: 'evenement', titre: 'Rendez-vous avec la directrice', h: '16h30' } },
  { t: 'Attention, la cour sera fermée demain : récréation dans le préau.' }
];
const SURPRISES_RDV_PARENTS = [
  'Bonjour Maîtresse, pourrions-nous vous rencontrer {jour} à 18 h pour parler des progrès de {p} ?',
  'Bonjour, nous aimerions faire le point sur le travail de {p}. Seriez-vous disponible {jour} à 18 h ?'
];
const REPONSES_PARENTS = ['Merci beaucoup Maîtresse !', 'D’accord, merci et bonne journée.', 'Très bien, nous en parlerons à la maison.', 'Super, merci pour votre réponse !', 'C’est noté, merci Maîtresse.'];
const REPONSES_DIRECTRICE = ['Merci, c’est noté.', 'Parfait, merci beaucoup !', 'Très bien, bonne journée à votre classe.'];

/* Petites phrases toutes prêtes */
const ANNONCES = ['Rangez vos affaires, s’il vous plaît.', 'Silence, tout le monde écoute.', 'C’est l’heure de la dictée !', 'Bravo à toute la classe !', 'Sortez vos cahiers de mathématiques.', 'On se met en rang pour la récréation.'];
const AVIS_CONSEIL = ['Félicitations', 'Compliments', 'Encouragements', 'Doit travailler plus', 'Avertissement travail', 'Avertissement bavardage'];
const COULEUR_AVIS = { 'Félicitations': ['#E3F4EA', '#16723F'], 'Compliments': ['#EAF2FF', '#1F4FA8'], 'Encouragements': ['#FFF3D6', '#8A5608'], 'Doit travailler plus': ['#FFF0D6', '#8A5608'] };
const MATIERES = { fr: 'Français', ma: 'Mathématiques', de: 'Découverte du monde', ar: 'Arts et musique', sp: 'Sport et sorties', re: 'Pause' };
const COULEURS_MATIERES = { 'Histoire-Géo': ['#C2410C', '#FDE9DC'], 'SVT': ['#2F7D3B', '#E5F2E1'], 'Maths': ['#1D4ED8', '#E4ECFD'], 'Français': ['#7E22CE', '#F3E8FF'],
  'Physique-Chimie': ['#0E7490', '#DFF3F7'], 'Anglais': ['#BE185D', '#FCE7F3'], 'Autre': ['#56625A', '#EFECE3'] };
/* Une Limousine (comme dans l'appli des fiches d'Emma) */
function vacheSvg(veau, largeur) {
  const robe = veau ? '#C9763C' : '#B85C26', l = largeur || 70;
  return '<svg width="' + l + '" height="' + Math.round(l * 0.7) + '" viewBox="0 0 120 84" aria-hidden="true"><rect x="30" y="54" width="9" height="24" rx="3" fill="#8E4519"/><rect x="44" y="56" width="9" height="22" rx="3" fill="' + robe + '"/>' +
    '<rect x="72" y="54" width="9" height="24" rx="3" fill="#8E4519"/><rect x="84" y="56" width="9" height="22" rx="3" fill="' + robe + '"/><rect x="22" y="26" width="76" height="36" rx="17" fill="' + robe + '"/>' +
    (veau ? '' : '<path d="M96 16 C92 6 102 4 104 10" stroke="#EFE3C8" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M110 16 C114 6 106 2 104 10" stroke="#EFE3C8" stroke-width="4" fill="none" stroke-linecap="round"/>') +
    '<ellipse cx="104" cy="30" rx="14" ry="13" fill="' + robe + '"/><circle cx="102" cy="26" r="4.5" fill="#F1C58F"/><circle cx="102.5" cy="26" r="1.8" fill="#3B2414"/><ellipse cx="110" cy="39" rx="9" ry="7.5" fill="#F1C58F"/></svg>';
}
const COULEURS_PELUCHES = ['#B7791F', '#6B44B0', '#2F6B45', '#D64933', '#1F4FA8', '#A8743F', '#5E6A7D', '#0E7C86', '#A2366B', '#2E6FD8'];
/* =====================================================================
   Écrans et navigation
   ===================================================================== */
const ECRANS = {};
function aller(nom, param) {
  const avant = ECRANS[E.ecran];
  if (avant && avant.quitter) avant.quitter();
  fermerFeuille();
  E.ecran = nom; E.param = param === undefined ? null : param;
  if (E.role && nom !== 'attente') garderSession('ecran', { nom: nom, param: E.param });
  rendre();
  window.scrollTo(0, 0);
}
function rendre() {
  const e = ECRANS[E.ecran];
  if (!e) return;
  rafraichir.attente = false;
  document.body.classList.toggle('eleve', E.role === 'eleve' && !e.neutre);
  $('#metaTheme').setAttribute('content', E.role === 'eleve' && !e.neutre ? '#2E6FD8' : '#D64933');
  $('#app').innerHTML = e.vue(E.param);
  if (e.monte) e.monte(E.param);
}
function rafraichir() {
  const e = ECRANS[E.ecran];
  if (!e) return;
  if (e.maj) { e.maj(); return; }
  const f = document.activeElement;
  if (f && $('#app').contains(f) && /INPUT|TEXTAREA|SELECT/.test(f.tagName)) { rafraichir.attente = true; return; }
  rendre();
}
document.addEventListener('focusout', () => setTimeout(() => {
  const f = document.activeElement;
  if (rafraichir.attente && !(f && $('#app').contains(f) && /INPUT|TEXTAREA|SELECT/.test(f.tagName))) rendre();
}, 50));

/* Barre du haut des écrans de la maîtresse (comme sur les maquettes) */
function barre(titre, droite) {
  return '<div class="barre"><button class="retour" data-a="accueil">' + ic('retour', 22) + 'Accueil</button><h1>' + esc(titre) + '</h1><div class="espace"></div>' + (droite || '') + '</div>';
}
function puceLive() {
  if (!E.live) return '<button class="pilule" style="background:#F1ECE2;color:#5E6A7D" data-a="rouvrirClasse"><span class="point" style="background:#B9B2A3"></span>Je joue seule · ouvrir la classe</button>';
  const nom = E.live.etat && E.live.etat.eleve ? prenomDuProfil(E.live.etat.eleve) : '';
  const ok = eleveConnecte();
  return '<button class="pilule" style="background:#EAF2FF;color:#1F4FA8" data-a="voirCode"><span class="point" style="background:' + (ok ? '#1E9E5A' : '#E89B1C') + '"></span>Code de classe ' +
    esc(E.live.code) + ' · ' + (ok ? esc(nom) + ' est connectée' : nom ? esc(nom) + ' n’est plus là' : 'en attente de l’élève') + '</button>';
}
function prenomDuProfil(p) { if (!p) return ''; if (p.indexOf('autre:') === 0) return p.slice(6); const x = profil(p); return x ? x.prenom : p; }

/* ---------------------------------------------------------------- Démarrage */
function demarrer() {
  if (!E.famille) { aller('famille'); return; }
  const finir = () => {
    const s = lireSession('live', null), ec = lireSession('ecran', null);
    if (s && s.role === 'maitresse') {
      E.role = 'maitresse'; E.moi = s.moi;
      ouvrirClasseLocale(s.classeId).then(() => {
        aller(ec && ec.nom ? ec.nom : 'accueil', ec ? ec.param : null);
        if (s.code) return serveur({ action: 'ouvrir', classeId: s.classeId, maitresse: s.moi }).then(r => { demarrerLive(r.code, r.live); prevoirSurprises(); rafraichir(); });
        prevoirSurprises();
      }).catch(err => { toast(err.message); aller('roles'); });
      return;
    }
    if (s && s.role === 'eleve') {
      E.role = 'eleve'; E.moi = s.moi;
      entrerEnClasse(s.code, s.moi).catch(() => { E.role = null; garderSession('live', undefined); aller('roles'); });
      return;
    }
    if (s && s.role === 'seule') {
      E.role = 'maitresse'; E.moi = s.moi;
      ouvrirClasseLocale(s.classeId).then(() => { aller(ec && ec.nom ? ec.nom : 'accueil', ec ? ec.param : null); prevoirSurprises(); }).catch(() => aller('roles'));
      return;
    }
    aller('roles');
  };
  if (E.profils) { finir(); serveur({ action: 'profils' }).then(r => { E.profils = r.profils; garder('profils', r.profils); if (E.ecran === 'roles') rendre(); }).catch(() => {}); return; }
  serveur({ action: 'profils' }).then(r => { E.profils = r.profils; garder('profils', r.profils); finir(); })
    .catch(err => { if (err.code === 'famille') { E.famille = ''; garder('famille', undefined); aller('famille'); toast(err.message); } else { aller('panne', err.message); } });
}
function sortir() {
  const live = E.live, role = E.role, classeId = E.classeId;
  arreterLive();
  if (live && role === 'maitresse') serveur({ action: 'fermer', code: live.code, classeId: classeId }).catch(() => {});
  E.role = null; E.moi = null; E.monEleve = null; E.classeId = null; E.classe = null; E.sablier = null;
  FLUX.T.s = []; FLUX.A.s = [];
  garderSession('live', undefined); garderSession('ecran', undefined);
  aller('roles');
}
ACTIONS.sortir = () => confirmer('Changer de joueuse ?', sortir, 'Oui, changer');

ECRANS.panne = {
  neutre: true,
  vue: msg => '<div class="depart"><h1>Ma classe</h1><p style="max-width:520px;font-size:18px">' + esc(msg) + '</p><button class="btn" data-a="reessayer">Réessayer</button></div>'
};
ACTIONS.reessayer = () => demarrer();

/* ---------------------------------------------------------------- Code de la famille (une seule fois par appareil) */
ECRANS.famille = {
  neutre: true,
  vue: () => '<div class="depart">' + ic('ecole', 64, '#D64933') + '<h1>Ma classe</h1>' +
    '<p style="font-size:18px;max-width:520px;margin:0">Pour commencer, tape le <b>code de la famille</b>.<br>Papa l’a choisi en installant l’appli : il suffit de le taper une seule fois sur cet appareil.</p>' +
    '<input id="champFamille" class="champ" type="password" inputmode="numeric" autocomplete="off" style="max-width:320px;text-align:center;font-size:26px;letter-spacing:6px" aria-label="Code de la famille">' +
    '<button class="btn" data-a="validerFamille">Entrer</button></div>',
  monte: () => { const c = $('#champFamille'); c.focus(); c.addEventListener('keydown', e => { if (e.key === 'Enter') ACTIONS.validerFamille(); }); }
};
ACTIONS.validerFamille = () => {
  const code = $('#champFamille').value.trim();
  if (!code) return;
  serveur({ action: 'ping', famille: code }).then(r => {
    if (!r.famille) { toast('Ce n’est pas le bon code.'); return; }
    E.famille = code; garder('famille', code);
    demarrer();
  }).catch(err => toast(err.message));
};

/* ---------------------------------------------------------------- Qui joue aujourd'hui ? */
function carteProfil(id) {
  const p = profil(id);
  if (!p) return '';
  const classe = lire('classe.' + id, null);
  const nb = classe ? (classe.ordre || []).length : (id === 'emma' ? 8 : 6);
  const niv = niveauDe(p);
  const nomClasse = classe && classe.nom ? classe.nom : 'CE2';
  return '<div class="profil">' +
    '<span class="av g" style="width:96px;height:96px;font-size:44px;background:' + esc(p.couleur) + '">' + esc(p.prenom.charAt(0)) + '</span>' +
    '<span class="fred" style="font-size:30px">' + esc(p.prenom) + '</span>' +
    '<span style="font-size:15px;color:#5E6A7D;font-weight:700">Sa classe : ' + esc(nomClasse) + ' · ' + nb + ' élèves</span>' +
    '<span style="font-size:15px;color:#5E6A7D;font-weight:700">Comme élève : exercices niveau ' + esc(estCollege(niv) ? 'collège (' + niv + ')' : estLycee(niv) ? 'lycée (' + niv + ')' : niv) + '</span>' +
    '<div style="display:flex;flex-direction:column;gap:10px;width:100%;margin-top:6px">' +
    '<button class="role" data-a="choisirRole" data-id="' + id + '" data-role="maitresse"><span class="ico" style="background:#FDE7E2">' + ic('ecole', 26, '#D64933') + '</span><div><b>Je suis la maîtresse</b><span>' +
    (id === 'maeva' ? 'Aujourd’hui : Maîtresse ' + esc(p.prenom) + ' !' : 'J’ouvre ma classe et je donne le code') + '</span></div></button>' +
    '<button class="role" data-a="choisirRole" data-id="' + id + '" data-role="eleve"><span class="ico" style="background:#EAF2FF">' + ic('stylo', 26, '#2E6FD8') + '</span><div><b>Je suis l’élève</b><span>J’entre le code de la maîtresse</span></div></button>' +
    '</div></div>';
}
ECRANS.roles = {
  neutre: true,
  vue: () => '<div class="depart" style="gap:22px">' +
    '<div style="display:flex;align-items:center;gap:14px">' + ic('ecole', 52, '#D64933') + '<h1>Qui joue aujourd’hui ?</h1></div>' +
    '<div class="profils">' + carteProfil('emma') + carteProfil('maeva') + '</div>' +
    '<p style="margin:0;color:#5E6A7D;font-weight:700">Chacune garde sa propre classe : ses élèves, ses notes et son emploi du temps.</p>' +
    '<button class="lien" data-a="aller" data-ecran="reglages">' + 'Réglages</button></div>'
};
ACTIONS.choisirRole = el => {
  debloquerSon();
  E.moi = el.dataset.id;
  if (el.dataset.role === 'maitresse') { E.role = 'maitresse'; ouvrirLaClasse(); }
  else { E.role = 'eleve'; aller('entrer'); }
};

/* ---------------------------------------------------------------- La maîtresse ouvre sa classe */
/* Écran d'attente : la classe se charge (rien d'autre ne doit s'afficher entre-temps) */
ECRANS.attente = {
  neutre: true,
  vue: msg => '<div class="depart">' + ic('ecole', 64, '#D64933') + '<h1>' + esc(msg || 'Un instant…') + '</h1></div>'
};
function ouvrirLaClasse() {
  aller('attente', 'J’ouvre la classe…');
  ouvrirClasseLocale(E.moi).then(() => serveur({ action: 'ouvrir', classeId: E.moi, maitresse: E.moi })).then(r => {
    demarrerLive(r.code, r.live);
    aller('ouverte');
  }).catch(err => {
    if (E.classe) {   /* hors ligne : on joue seule avec la classe gardée sur l'appareil */
      garderSession('live', { role: 'seule', moi: E.moi, classeId: E.classeId });
      toast(err.message + ' On joue seule pour l’instant.');
      aller('accueil'); prevoirSurprises();
    } else { E.role = null; aller('panne', err.message); }
  });
}
ACTIONS.rouvrirClasse = () => {
  serveur({ action: 'ouvrir', classeId: E.classeId, maitresse: E.moi }).then(r => { demarrerLive(r.code, r.live); aller('ouverte'); }).catch(err => toast(err.message));
};
ACTIONS.voirCode = () => aller('ouverte');

ECRANS.ouverte = {
  vue: () => {
    const code = E.live ? E.live.code : '----';
    const p = profil(E.moi) || { prenom: '' };
    const nom = E.live && E.live.etat && E.live.etat.eleve ? prenomDuProfil(E.live.etat.eleve) : '';
    const elv = idEleveLive() ? eleve(idEleveLive()) : null;
    return '<div class="depart" style="background:#FFF8EC">' +
      '<span class="pilule" style="background:#FDE7E2;color:#9E2F1E">' + esc(p.prenom) + ' · la maîtresse</span>' +
      '<h1 style="font-size:44px">La classe est ouverte !</h1>' +
      '<p style="margin:0;font-size:19px;color:#5E6A7D;font-weight:700">Montre ce code à ton élève pour qu’elle entre en classe.</p>' +
      '<div style="display:flex;gap:14px">' + code.split('').map(c => '<span class="chiffre">' + esc(c) + '</span>').join('') + '</div>' +
      '<div class="bloc" style="width:100%;max-width:520px;text-align:left"><span style="font-size:13px;font-weight:800;color:#5E6A7D">EN CLASSE</span>' +
      (nom ? '<div class="ligne">' + (elv ? av(elv) : '<span class="av" style="background:#2E6FD8">' + esc(nom.charAt(0)) + '</span>') + '<b>' + esc(nom) + '</b><span style="color:#5E6A7D">' + (eleveConnecte() ? 'vient d’entrer sur la tablette' : 'n’est plus connectée') + '</span></div>'
        : '<div class="ligne"><span class="av" style="background:#E9DFC9">?</span><span style="color:#5E6A7D;font-weight:700">En attente de l’élève…</span></div>') +
      '<div class="ligne"><span style="width:38px;display:grid;place-items:center">' + ic('groupe', 22, '#5E6A7D') + '</span><span style="color:#5E6A7D">Les autres élèves (peluches) sont joués par la maîtresse</span></div></div>' +
      '<div style="display:flex;gap:14px"><button class="btn second" data-a="jouerSeule">Jouer seule</button><button class="btn" data-a="commencerClasse">Commencer la classe</button></div>' +
      '</div>';
  }
};
ACTIONS.commencerClasse = () => { aller('accueil'); prevoirSurprises(); };
ACTIONS.jouerSeule = () => {
  const live = E.live;
  arreterLive();
  if (live) serveur({ action: 'fermer', code: live.code }).catch(() => {});
  garderSession('live', { role: 'seule', moi: E.moi, classeId: E.classeId });
  aller('accueil'); prevoirSurprises();
};

/* ---------------------------------------------------------------- L'élève entre le code */
let codeTape = '';
ECRANS.entrer = {
  vue: () => {
    const qui = [['maeva'], ['emma']].map(x => x[0]).map(id => {
      const p = profil(id); if (!p) return '';
      return '<button class="profil-mini' + (E.moi === id ? ' on' : '') + '" data-a="choisirEleve" data-id="' + id + '">' + '<span class="av g" style="background:' + esc(p.couleur) + '">' + esc(p.prenom.charAt(0)) + '</span><b>' + esc(p.prenom) + '</b></button>';
    }).join('') + '<button class="profil-mini' + (E.moi && E.moi.indexOf('autre:') === 0 ? ' on' : '') + '" data-a="choisirAutre"><span class="av g" style="background:#5E6A7D">+</span><b>' + (E.moi && E.moi.indexOf('autre:') === 0 ? esc(E.moi.slice(6)) : 'Autre') + '</b></button>';
    return '<div class="depart" style="gap:16px">' +
      '<span class="pilule" style="background:#EAF2FF;color:#1F4FA8">L’élève</span>' +
      '<h1>Qui es-tu ?</h1><div style="display:flex;gap:18px">' + qui + '</div>' +
      '<span style="font-weight:800;color:#5E6A7D">Tape le code de la maîtresse</span>' +
      '<div style="display:flex;gap:12px" id="cases">' + casesCode() + '</div>' +
      '<div class="clavier">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(n => '<button data-a="touche" data-n="' + n + '">' + n + '</button>').join('') + '</div>' +
      '<div style="display:flex;gap:12px"><button class="btn second" data-a="effacerCode">Effacer</button><button class="btn bleu" data-a="entrerClasse" id="btnEntrer">Entrer en classe</button></div>' +
      '<button class="lien" data-a="retourRoles">Retour</button></div>';
  },
  monte: () => { codeTape = ''; }
};
function casesCode() { return [0, 1, 2, 3].map(i => '<span class="case-code' + (codeTape[i] ? '' : ' vide') + '">' + esc(codeTape[i] || '') + '</span>').join(''); }
ACTIONS.touche = el => { if (codeTape.length < 4) codeTape += el.dataset.n; $('#cases').innerHTML = casesCode(); };
ACTIONS.effacerCode = () => { codeTape = codeTape.slice(0, -1); $('#cases').innerHTML = casesCode(); };
ACTIONS.choisirEleve = el => { E.moi = el.dataset.id; const c = codeTape; rendre(); codeTape = c; $('#cases').innerHTML = casesCode(); };
ACTIONS.retourRoles = () => { E.role = null; aller('roles'); };
ACTIONS.choisirAutre = () => {
  feuille('<h2>Comment t’appelles-tu ?</h2><input class="champ" id="champAutre" maxlength="20" autofocus placeholder="Ton prénom">' +
    '<div class="actions"><button class="btn second" data-a="fermer">Annuler</button><button class="btn bleu" data-a="validerAutre">C’est moi !</button></div>');
};
ACTIONS.validerAutre = () => {
  const n = $('#champAutre').value.trim();
  if (!n) return;
  E.moi = 'autre:' + n.charAt(0).toUpperCase() + n.slice(1);
  fermerFeuille();
  const c = codeTape; rendre(); codeTape = c; $('#cases').innerHTML = casesCode();
};
ACTIONS.entrerClasse = el => {
  if (!E.moi) { toast('Choisis d’abord qui tu es.'); return; }
  if (codeTape.length !== 4) { toast('Le code a 4 chiffres.'); return; }
  el.disabled = true;
  const code = codeTape;
  entrerEnClasse(code, E.moi).catch(err => { aller('entrer'); codeTape = code; $('#cases').innerHTML = casesCode(); toast(err.message); });
};
function entrerEnClasse(code, moi) {
  if (E.ecran !== 'attente') aller('attente', 'J’entre en classe…');
  return serveur({ action: 'rejoindre', code: code, profil: moi }).then(r => {
    E.role = 'eleve'; E.moi = moi;
    E.monEleve = idEleveDuProfil(moi);
    return ouvrirClasseLocale(r.maitresse).then(() => {
      demarrerLive(r.code, r.live);
      /* un élève « Autre » s'ajoute tout seul dans la classe */
      if (!eleve(E.monEleve)) {
        const nom = prenomDuProfil(moi);
        const pr = profil(moi);
        modifier([{ p: ['eleves', E.monEleve], v: { id: E.monEleve, prenom: nom, couleur: pr ? pr.couleur : '#0E7C86', profil: pr ? moi : '' } },
          { p: ['ordre'], v: (E.classe.ordre || []).concat([E.monEleve]) }]);
      }
      SONS.ding();
      aller('eleve');
    });
  });
}

/* ---------------------------------------------------------------- Réglages */
ECRANS.reglages = {
  neutre: true,
  vue: () => {
    let h = '<div class="barre"><button class="retour" data-a="retourReglages">' + ic('retour', 22) + 'Retour</button><h1>Réglages</h1></div><div class="page-reglages">';
    h += '<section class="bloc"><h2>Les joueuses</h2>';
    ['emma', 'maeva'].forEach(id => {
      const p = profil(id); if (!p) return;
      const niv = niveauDe(p);
      h += '<div class="ligne" style="gap:14px"><span class="av" style="background:' + esc(p.couleur) + '">' + esc(p.prenom.charAt(0)) + '</span>' +
        '<label class="etiq" style="flex:1">Prénom<input class="champ" data-change="profilPrenom" data-id="' + id + '" value="' + esc(p.prenom) + '" maxlength="20"></label>' +
        '<label class="etiq" style="flex:1">Sa classe à l’école (cette année)<select class="champ" data-change="profilNiveau" data-id="' + id + '">' +
        NIVEAUX.map(n => '<option' + (n === niv ? ' selected' : '') + '>' + n + '</option>').join('') + '</select></label>' +
        '<label class="etiq" style="flex:1">Tables de multiplication vues<select class="champ" data-change="profilTables" data-id="' + id + '">' +
        [[0, 'Pas encore']].concat([2, 3, 4, 5, 6, 7, 8, 9].map(n => [n, n === 2 ? 'La table de 2' : 'Jusqu’à la table de ' + n])).concat([[10, 'Toutes']]).map(o => {
          const actuel = p.tables !== undefined && p.tables !== null ? +p.tables : (indiceNiveau(niv) >= 3 ? 10 : 0);
          return '<option value="' + o[0] + '"' + (o[0] === actuel ? ' selected' : '') + '>' + o[1] + '</option>';
        }).join('') + '</select></label></div>';
    });
    h += '<p style="color:#5E6A7D;margin:8px 0 0;font-size:14px">Chaque année en septembre, la classe passe toute seule au niveau supérieur. Les exercices de l’élève suivent ce niveau, et le calcul mental ne pose des multiplications que pour les tables déjà vues.</p></section>';
    if (E.role === 'maitresse' && E.classe) {
      const c = E.classe;
      h += '<section class="bloc"><h2>La classe ' + esc(de(prenomMaitresse())) + '</h2><div style="display:flex;gap:14px">' +
        '<label class="etiq" style="flex:1">Niveau de la classe<select class="champ" data-change="classeNom">' + NIVEAUX.map(n => '<option' + (n === c.nom ? ' selected' : '') + '>' + n + '</option>').join('') + '</select></label>' +
        '<label class="etiq" style="flex:2">Nom de l’école<input class="champ" data-change="classeEcole" value="' + esc(c.ecole) + '" maxlength="40"></label></div>' +
        '<h3 style="margin:16px 0 6px">Les élèves</h3>';
      eleves().forEach(el => {
        h += '<div class="ligne" style="gap:12px">' + av(el) + '<input class="champ" style="flex:1" data-change="elevePrenom" data-id="' + el.id + '" value="' + esc(el.prenom) + '" maxlength="20"' + (el.profil ? ' disabled' : '') + '>' +
          (el.profil ? '' : '<div class="puces">') + (el.profil ? '' : COULEURS_PELUCHES.slice(0, 8).map(co => '<button aria-label="Couleur" data-a="eleveCouleur" data-id="' + el.id + '" data-c="' + co + '" style="width:30px;min-height:30px;padding:0;background:' + co + ';border-color:' + (co === el.couleur ? '#23324A' : '#fff') + '"></button>').join('') + '</div>') +
          (el.profil ? '<span style="width:46px"></span>' : '<button class="rond" aria-label="Enlever ' + esc(el.prenom) + '" data-a="enleverEleve" data-id="' + el.id + '">' + ic('poubelle', 20, '#A3261F') + '</button>') + '</div>';
      });
      h += '<button class="btn second" style="margin-top:12px" data-a="ajouterEleve">' + ic('plus', 20) + 'Ajouter une peluche</button></section>';
    }
    h += '<section class="bloc"><h2>Cet appareil</h2><div class="ligne"><span style="flex:1">Code de la famille</span><button class="btn second petit" data-a="oublierFamille">Changer le code</button></div>' +
      '<div class="ligne"><span style="flex:1">Version de l’appli</span><b>' + VERSION_APPLI + '</b></div></section></div>';
    return h;
  }
};
ACTIONS.retourReglages = () => aller(E.role === 'maitresse' && E.classe ? 'accueil' : 'roles');
function majProfil(id, patch) {
  serveur({ action: 'majProfil', id: id, patch: patch }).then(r => { E.profils = r.profils; garder('profils', r.profils); toast('C’est enregistré.'); })
    .catch(err => toast(err.message));
}
ACTIONS.profilPrenom = el => { const v = el.value.trim(); if (v) { E.profils[el.dataset.id].prenom = v; majProfil(el.dataset.id, { prenom: v }); } };
ACTIONS.profilNiveau = el => { E.profils[el.dataset.id].niveau = el.value; E.profils[el.dataset.id].annee = anneeScolaire(); majProfil(el.dataset.id, { niveau: el.value, annee: anneeScolaire() }); };
ACTIONS.profilTables = el => { E.profils[el.dataset.id].tables = +el.value; majProfil(el.dataset.id, { tables: +el.value }); };
ACTIONS.classeNom = el => mettre(['nom'], el.value);
ACTIONS.classeEcole = el => mettre(['ecole'], el.value.trim() || 'École des Tilleuls');
ACTIONS.elevePrenom = el => { const v = el.value.trim(); if (v) mettre(['eleves', el.dataset.id, 'prenom'], v); };
ACTIONS.eleveCouleur = el => mettre(['eleves', el.dataset.id, 'couleur'], el.dataset.c);
ACTIONS.enleverEleve = el => {
  const x = eleve(el.dataset.id);
  confirmer('Enlever ' + x.prenom + ' de la classe ?', () => modifier([{ p: ['ordre'], v: E.classe.ordre.filter(i => i !== x.id) }, { p: ['eleves', x.id], suppr: true }]), 'Enlever');
};
ACTIONS.ajouterEleve = () => {
  feuille('<h2>Nouvelle peluche dans la classe</h2><input class="champ" id="champPeluche" maxlength="20" autofocus placeholder="Son prénom">' +
    '<div class="actions"><button class="btn second" data-a="fermer">Annuler</button><button class="btn" data-a="validerPeluche">Ajouter</button></div>');
};
ACTIONS.validerPeluche = () => {
  const n = $('#champPeluche').value.trim(); if (!n) return;
  const id = 'e' + uid();
  const pris = eleves().map(x => x.couleur);
  const couleur = COULEURS_PELUCHES.find(c => pris.indexOf(c) < 0) || piocher(COULEURS_PELUCHES);
  fermerFeuille();
  modifier([{ p: ['eleves', id], v: { id: id, prenom: n.charAt(0).toUpperCase() + n.slice(1), couleur: couleur, profil: '' } }, { p: ['ordre'], v: (E.classe.ordre || []).concat([id]) }]);
};
ACTIONS.oublierFamille = () => confirmer('Changer le code de la famille sur cet appareil ?', () => { sortir(); E.famille = ''; garder('famille', undefined); aller('famille'); }, 'Changer');
/* =====================================================================
   La maîtresse : accueil, appel, notes, emploi du temps, devoirs, cloche, annonce
   ===================================================================== */
function coursDuJour(iso) {
  const j = jourDe(iso);
  const l = (E.classe.emploi && E.classe.emploi[j]) || [];
  return l.slice().sort((a, b) => minutesDe(a.h) - minutesDe(b.h));
}
function coursActuel(l) {
  const m = new Date().getHours() * 60 + new Date().getMinutes();
  let x = -1;
  l.forEach((c, i) => { if (minutesDe(c.h) <= m) x = i; });
  return x;
}
function prochaineReunion() {
  const auj = aujourdhui();
  return Object.values(E.classe.reunions || {}).filter(r => !r.fait && r.date >= auj).sort((a, b) => (a.date + a.h).localeCompare(b.date + b.h))[0];
}
function couleurComportement(id) {
  const c = E.classe.comportement || {};
  return c.date === aujourdhui() ? (c[id] || 'v') : 'v';
}
const PT = { v: '#1E9E5A', o: '#E89B1C', r: '#C8302B' };

/* ---------------------------------------------------------------- Accueil */
ECRANS.accueil = {
  vue: () => {
    const c = E.classe, p = profil(E.moi) || { prenom: '' };
    let jour = aujourdhui(), titreJour = 'Aujourd’hui';
    let l = coursDuJour(jour);
    if (!l.length) {   /* mercredi ou week-end : on montre le prochain jour d'école */
      for (let i = 1; i < 7 && !l.length; i++) { jour = plusJours(aujourdhui(), i); l = coursDuJour(jour); }
      titreJour = jour === plusJours(aujourdhui(), 1) ? 'Demain' : jourDe(jour).charAt(0).toUpperCase() + jourDe(jour).slice(1);
    }
    const act = jour === aujourdhui() ? coursActuel(l) : -1;
    const r = prochaineReunion();
    const nbDevoirs = Object.values(c.devoirs || {}).filter(d => d.pour >= aujourdhui()).length;
    const nm = nonLus();
    const aSigner = Object.values(c.mots || {}).filter(m => motEnAttente(m).length).length;
    const tuile = (a, icone, coul, fond, titre, sous, ecran) => '<button class="tuile" data-a="' + a + '"' + (ecran ? ' data-ecran="' + ecran + '"' : '') + '><div class="ico" style="background:' + fond + '">' + ic(icone, 26, coul) + '</div><b>' + titre + '</b><span>' + sous + '</span></button>';
    return '<header class="entete">' + ic('ecole', 40, '#D64933') +
      '<div class="titre"><b>Ma classe</b><span>' + esc(c.nom) + ' · ' + esc(c.ecole) + ' · ' + esc(dateLongue(aujourdhui())) + '</span></div><div class="espace"></div>' +
      puceLive() +
      '<button class="btn" data-a="sonnerCloche">' + ic('cloche', 26) + 'Sonner la cloche</button>' +
      '<button class="rond" aria-label="Réglages" data-a="aller" data-ecran="reglages">' + ic('reglages', 22) + '</button>' +
      '<button class="rond" aria-label="Changer de joueuse" data-a="sortir">' + ic('porte', 22) + '</button></header>' +
      '<div class="contenu">' +
      '<section class="bloc" style="width:250px;flex:none;display:flex;flex-direction:column;gap:2px"><h2>' + titreJour + '</h2>' +
      (l.length ? l.map((x, i) => '<div class="cours' + (i === act ? ' maint' : '') + '"><i>' + esc(x.h) + '</i>' + esc(x.m) + '</div>').join('') : '<div class="vide">Pas de cours prévu</div>') +
      (r ? '<div class="note-reunion" data-a="aller" data-ecran="planning">' + esc(jourCourt(r.date)) + ' ' + esc(r.h) + ' : ' + esc(titreReunion(r)) + '</div>' : '') +
      '</section>' +
      '<section style="flex:1;min-width:0;display:flex;flex-direction:column;gap:14px"><h1 style="font-size:30px">Bonjour, Maîtresse ' + esc(p.prenom) + '</h1><div class="tuiles">' +
      tuile('aller', 'appel', '#D64933', '#FDE7E2', 'Faire l’appel', pluriel(eleves().length, 'élève'), 'appel') +
      tuile('aller', 'tableau', '#2F6B45', '#DDEBE0', 'Tableau noir', 'Écrire à la craie', 'tableau') +
      tuile('aller', 'eclair', '#2E6FD8', '#EAF2FF', 'Exercice en direct', 'Dictée, calcul, QCM', 'exercice') +
      tuile('aller', 'livre', '#B7791F', '#FFF3D6', 'Devoirs', nbDevoirs ? pluriel(nbDevoirs, 'devoir') + ' à venir' : 'Cahier de textes', 'devoirs') +
      tuile('aller', 'stylo', '#D64933', '#FDE7E2', 'Notes', 'Carnet et bulletins', 'notes') +
      tuile('aller', 'agenda', '#6B44B0', '#EFE6FA', 'Emploi du temps', 'La semaine', 'planning') +
      tuile('aller', 'etoile', '#2F6B45', '#DDEBE0', 'Vie de classe', 'Bons points, roue', 'vie') +
      tuile('aller', 'bulle', '#2E6FD8', '#EAF2FF', 'Messagerie', nm ? pluriel(nm, 'nouveau message', 'nouveaux messages') : 'Parents, élèves', 'messagerie') +
      tuile('aller', 'carnet', '#B7791F', '#FFF3D6', 'Carnet de liaison', aSigner ? pluriel(aSigner, 'mot') + ' à signer' : 'Mots aux parents', 'messagerie') +
      tuile('aller', 'groupe', '#6B44B0', '#EFE6FA', 'Réunions et conseils', 'Parents, conseil de classe', 'planning') +
      tuile('aller', 'imprimante', '#D64933', '#FDE7E2', 'Imprimer', 'Bulletins, diplômes', 'imprimer') +
      tuile('annonce', 'micro', '#2F6B45', '#DDEBE0', 'Annonce au micro', 'La tablette lit à voix haute') +
      '</div></section>' +
      '<section style="width:250px;flex:none;display:flex;flex-direction:column;gap:14px">' +
      '<div class="bloc" style="display:flex;flex-direction:column;align-items:center;gap:6px" data-a="aller" data-ecran="vie"><h2 style="align-self:flex-start">Sablier</h2>' + dessinSablier(66) +
      '<span class="fred" data-sablier-temps style="font-size:30px;font-weight:700">' + texteSablier() + '</span><span data-sablier-lib style="font-size:13px;color:#5E6A7D;font-weight:700">' + esc(libSablier()) + '</span></div>' +
      '<div class="bloc" style="flex:1;overflow:auto"><h2>Les élèves</h2>' + eleves().map(el => '<div class="ligne" style="padding:4px 0;font-weight:700;font-size:14px;border:none">' + av(el) + esc(el.prenom) +
        '<span style="margin-left:auto;width:14px;height:14px;border-radius:50%;background:' + PT[couleurComportement(el.id)] + '"></span></div>').join('') + '</div>' +
      '</section></div>';
  }
};
function jourCourt(iso) { const j = jourDe(iso); return iso === aujourdhui() ? 'Aujourd’hui' : j.charAt(0).toUpperCase() + j.slice(1); }
function titreReunion(r) {
  if (r.type === 'conseil') return 'conseil de classe';
  if (r.type === 'evenement') return (r.titre || 'rendez-vous').charAt(0).toLowerCase() + (r.titre || 'rendez-vous').slice(1);
  const el = eleve(r.eleve);
  return 'réunion parents-professeur avec les parents ' + (el ? de(el.prenom) : 'de …');
}

/* ---------------------------------------------------------------- Cloche */
let recreEnCours = false;
ACTIONS.sonnerCloche = () => {
  recreEnCours = !recreEnCours;
  const msg = recreEnCours ? 'C’est la récréation !' : 'Fin de la récré, on rentre en classe !';
  evenement('cloche', { msg: msg });
  afficherCloche(msg, true);
};
function afficherCloche(msg, maitresse) {
  SONS.cloche();
  plein('cloche', '<div style="position:relative;display:grid;place-items:center"><span class="onde"></span><svg class="balance" width="220" height="220" viewBox="0 0 24 24" fill="#FFD25A" stroke="#7A3A0A" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 21a2 2 0 0 0 4 0" fill="#7A3A0A"/></svg></div>' +
    '<h1 class="fred">DRIIIING !</h1><p>' + esc(msg) + '</p>' + (maitresse ? '' : '<button class="btn" style="background:#fff;color:#9E2F1E;box-shadow:0 4px 0 #C2561B" data-a="fermerPlein">J’arrive !</button>'), maitresse ? 5000 : 0);
}
ACTIONS.fermerPlein = el => { const p = el.closest('.plein'); if (p) p.remove(); };

/* ---------------------------------------------------------------- Annonce au micro */
ACTIONS.annonce = () => {
  feuille('<h2>Annonce au micro</h2><textarea class="champ" id="champAnnonce" maxlength="200" autofocus placeholder="Écris ce que la tablette doit dire…"></textarea>' +
    '<div class="puces" style="margin-top:10px">' + ANNONCES.map(a => '<button data-a="annoncePrete" data-t="' + esc(a) + '">' + esc(a) + '</button>').join('') + '</div>' +
    '<div class="actions"><button class="btn second" data-a="fermer">Annuler</button><button class="btn vert" data-a="lancerAnnonce">' + ic('hautparleur', 22) + 'Annoncer</button></div>');
};
ACTIONS.annoncePrete = el => { $('#champAnnonce').value = el.dataset.t; };
ACTIONS.lancerAnnonce = () => {
  const t = $('#champAnnonce').value.trim(); if (!t) return;
  fermerFeuille();
  evenement('annonce', { t: t, de: prenomMaitresse() });
  afficherAnnonce(t, prenomMaitresse());
};
function afficherAnnonce(t, de) {
  SONS.ding();
  const p = plein('annonce', '<div class="bulle">' + ic('micro', 40, '#2F6B45') + '<div style="font-size:16px;color:#5E6A7D;margin:6px 0">Maîtresse ' + esc(de) + ' annonce :</div>' + esc(t) + '</div>');
  setTimeout(() => dire(t).then(() => setTimeout(() => p.remove(), 1200)), 700);
}

/* ---------------------------------------------------------------- Faire l'appel */
function presencePeluche(id, jour) {
  const el = eleve(id);
  if (!el || el.profil || id.indexOf('x-') === 0) return 'p';
  const prevu = ((E.classe.prevus || {})[jour] || {})[id];
  if (prevu) return prevu;
  let h = 7; const s = jour + id;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 100003;
  const r = (h % 1000) / 1000;
  return r < 0.07 ? 'a' : r < 0.13 ? 'r' : 'p';
}
const motDesParents = id => ((E.classe.prevus || {})[aujourdhui()] || {})[id];
let appelTemp = null;
ECRANS.appel = {
  quitter: () => { appelTemp = null; appelEnCours = false; },
  vue: () => {
    if (!appelTemp) appelTemp = Object.assign({}, (E.classe.appels || {})[aujourdhui()] || {});
    const l = eleves();
    const n = k => l.filter(e => appelTemp[e.id] === k).length;
    const appele = E.live && E.live.etat && E.live.etat.appel ? E.live.etat.appel.eleve : appelLocal;
    return '<div class="ecran">' + barre('L’appel du ' + dateLongue(aujourdhui()),
      '<span class="pilule" style="background:#E3F4EA;color:#16723F">' + pluriel(n('p'), 'présent') + '</span>' +
      '<span class="pilule" style="background:#FDE7E2;color:#A3261F">' + pluriel(n('a'), 'absent') + '</span>' +
      '<span class="pilule" style="background:#FFF0D6;color:#8A5608">' + n('r') + ' en retard</span>') +
      '<div class="grille-appel">' + l.map(el => {
        const f = (el.f !== undefined ? el.f : /^(Maeva|Emma|Lila|Capucine|Rosie|Zoé|Mimi|Pirouette|Lou|Léa|Chloé|Jade|Louise|Alice|Lina|Rose|Anna|Inès)$/i.test(el.prenom)) ? 'e' : '';
        const v = appelTemp[el.id];
        const mot = motDesParents(el.id);
        return '<div class="carte-eleve' + (appele === el.id ? ' appele' : '') + '">' + av(el, 'g') + '<span class="fred" style="font-size:22px">' + esc(el.prenom) + '</span>' +
          (mot ? '<span class="badge" data-a="aller" data-ecran="messagerie" style="cursor:pointer;background:' + (mot === 'a' ? '#FDE7E2;color:#A3261F' : '#FFF0D6;color:#8A5608') + '">' + ic('bulle', 14) + '&nbsp;Message : ' + (mot === 'a' ? 'absent' + f : 'en retard') + '</span>' : '') +
          '<div class="choix"><button class="' + (v === 'p' ? 'p' : '') + '" data-a="marquerAppel" data-id="' + el.id + '" data-v="p">Présent' + f + '</button>' +
          '<button class="' + (v === 'a' ? 'a' : '') + '" data-a="marquerAppel" data-id="' + el.id + '" data-v="a">Absent' + f + '</button>' +
          '<button class="' + (v === 'r' ? 'r' : '') + '" data-a="marquerAppel" data-id="' + el.id + '" data-v="r">Retard</button></div></div>';
      }).join('') + '</div>' +
      '<div class="pied">' + ic('hautparleur', 26, '#2F6B45') + '<span style="flex:1;color:#5E6A7D;font-weight:700">La tablette appelle chaque prénom à voix haute ; l’élève répond « Présent ! » en touchant sa carte.</span>' +
      '<button class="btn second" data-a="appelVoix">' + (appelEnCours ? 'Arrêter l’appel' : 'Appel à voix haute') + '</button><button class="btn" data-a="validerAppel">Valider l’appel</button></div></div>';
  }
};
ACTIONS.marquerAppel = el => { appelTemp[el.dataset.id] = el.dataset.v; rendre(); };
ACTIONS.validerAppel = () => {
  eleves().forEach(e => { if (!appelTemp[e.id]) appelTemp[e.id] = presencePeluche(e.id, aujourdhui()); });
  mettre(['appels', aujourdhui()], Object.assign({}, appelTemp));
  const abs = eleves().filter(e => appelTemp[e.id] === 'a').map(e => e.prenom);
  toast('Appel validé' + (abs.length ? ' · absent : ' + abs.join(', ') : ' : tout le monde est là !'));
  aller('accueil');
};
let appelEnCours = false, appelLocal = null, reponseAppel = null;
ACTIONS.appelVoix = () => {
  if (appelEnCours) { appelEnCours = false; return; }
  appelEnCours = true; rendre();
  const l = eleves();
  const reel = idEleveLive();
  (async () => {
    await dire('On fait l’appel !');
    for (const el of l) {
      if (!appelEnCours || E.ecran !== 'appel') break;
      if (appelTemp[el.id] === 'a') continue;
      appelLocal = el.id; reponseAppel = null;
      etatLive({ appel: { eleve: el.id, prenom: el.prenom } });
      rendre();
      await dire(el.prenom + ' ?', { vitesse: 0.9 });
      if (el.id === reel && eleveConnecte()) {
        for (let t = 0; t < 40 && reponseAppel !== el.id && appelEnCours; t++) await new Promise(ok => setTimeout(ok, 250));
        if (reponseAppel === el.id) { appelTemp[el.id] = appelTemp[el.id] || 'p'; SONS.ding(); }
      } else {
        /* les peluches répondent… ou pas : absente (message des parents ou hasard), en retard, ou présente */
        const etat = presencePeluche(el.id, aujourdhui());
        await new Promise(ok => setTimeout(ok, etat === 'p' ? 500 : 2200));
        if (etat === 'p') { await dire(/^(Lila|Capucine|Rosie|Zoé|Mimi|Pirouette)$/.test(el.prenom) || el.f ? 'Présente !' : 'Présent !', { ton: 1.5, vitesse: 1.15 }); }
        else if (etat === 'r') { toast('Personne ne répond… ' + el.prenom + ' arrive en courant !'); await dire('Pardon maîtresse, je suis en retard !', { ton: 1.4, vitesse: 1.1 }); }
        else toast('Personne ne répond : ' + el.prenom + ' n’est pas là.');
        appelTemp[el.id] = appelTemp[el.id] || etat;
      }
      rendre();
    }
    appelEnCours = false; appelLocal = null;
    etatLive({ appel: null });
    if (E.ecran === 'appel') rendre();
  })();
};

/* ---------------------------------------------------------------- Notes */
let trimNotes = null, eleveBulletin = null;
function evaluationsDu(trim) {
  return Object.values(E.classe.evaluations || {}).filter(v => trimestreDe(v.date) === trim).sort((a, b) => (a.date + a.id).localeCompare(b.date + b.id));
}
function moyenneDe(id, trim) {
  let s = 0, n = 0;
  evaluationsDu(trim).forEach(v => {
    if (v.bareme === 'c') return;
    const x = (v.notes || {})[id];
    if (typeof x === 'number') { s += x * 20 / v.bareme; n++; }
  });
  return n ? s / n : null;
}
function celluleNote(v, x) {
  if (x === undefined || x === null || x === '') return '<span style="color:#C9BFAA">—</span>';
  if (v.bareme === 'c') return '<span class="pt ' + esc(x) + '" aria-label="' + ({ v: 'Acquis', o: 'En cours', r: 'Pas encore' }[x] || '') + '"></span>';
  if (x === 'abs') return '<span class="n" style="color:#5E6A7D">abs.</span>';
  const r = x / v.bareme;
  return '<span class="n" style="color:' + (r >= 0.7 ? '#16723F' : r >= 0.5 ? '#8A5608' : '#A3261F') + '">' + virgule(x) + '</span>';
}
ECRANS.notes = {
  monte: () => { if (!trimNotes) trimNotes = trimestreActuel(); },
  vue: () => {
    if (!trimNotes) trimNotes = trimestreActuel();
    const ev = evaluationsDu(trimNotes), l = eleves();
    if (!eleveBulletin || !eleve(eleveBulletin)) eleveBulletin = (l[0] || {}).id;
    const annee = trimNotes.slice(0, 4);
    const trims = [1, 2, 3].map(n => annee + '-T' + n);
    let h = '<div class="ecran">' + barre('Carnet de notes · ' + nomTrimestre(trimNotes),
      '<div class="seg" style="width:300px">' + trims.map(t => '<button class="' + (t === trimNotes ? 'on' : '') + '" data-a="choisirTrim" data-t="' + t + '">' + nomTrimestre(t).replace(' trimestre', ' trim.') + '</button>').join('') + '</div>' +
      '<span style="display:flex;align-items:center;gap:6px;font-size:13px;font-weight:800;color:#5E6A7D"><span class="pt v"></span>Acquis <span class="pt o"></span>En cours <span class="pt r"></span>Pas encore</span>') +
      '<div class="contenu" style="padding:0"><div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:10px"><div style="overflow:auto;border-radius:18px">';
    h += '<table class="t"><thead><tr><th scope="col" style="text-align:left">Élève</th>' + ev.map(v => '<th scope="col" class="clic" data-a="modifierEval" data-id="' + v.id + '">' + esc(v.titre) + '<br>' + (v.bareme === 'c' ? 'couleurs' : 'sur ' + v.bareme) + '</th>').join('') +
      '<th scope="col">Moyenne<br>sur 20</th></tr></thead><tbody>';
    l.forEach(el => {
      const m = moyenneDe(el.id, trimNotes);
      h += '<tr' + (el.id === eleveBulletin ? ' style="background:#FFF8EC"' : '') + '><th scope="row" class="clic" data-a="choisirBulletin" data-id="' + el.id + '">' + esc(el.prenom) + '</th>' +
        ev.map(v => '<td class="clic" data-a="saisirNote" data-ev="' + v.id + '" data-el="' + el.id + '">' + celluleNote(v, (v.notes || {})[el.id]) + '</td>').join('') +
        '<td><span class="n">' + (m === null ? '—' : virgule(m)) + '</span></td></tr>';
    });
    if (!ev.length) h += '<tr><td colspan="2" class="vide">Pas encore d’évaluation ce trimestre : crée la première à droite !</td></tr>';
    h += '</tbody></table></div><p style="margin:0;color:#5E6A7D;font-size:14px;font-weight:700">Touche une case pour mettre une note. Les évaluations en couleurs ne comptent pas dans la moyenne ; elles apparaissent sur le bulletin.</p></div>';
    const b = eleve(eleveBulletin), mb = b ? moyenneDe(b.id, trimNotes) : null;
    const appr = b ? (((E.classe.appreciations || {})[trimNotes] || {})[b.id] || '') : '';
    h += '<aside style="width:330px;flex:none;display:flex;flex-direction:column;gap:14px">' +
      '<div class="bloc" style="display:flex;flex-direction:column;gap:10px"><h2>Nouvelle évaluation</h2><label class="etiq">Titre<input class="champ" id="titreEval" maxlength="40" placeholder="Problèmes de multiplication"></label>' +
      '<span class="etiq">Comment noter ?</span><div class="seg" id="segBareme">' + [['20', 'Sur 20'], ['10', 'Sur 10'], ['c', 'Couleurs']].map((x, i) => '<button class="' + (i === 0 ? 'on' : '') + '" data-a="choisirBareme" data-b="' + x[0] + '">' + x[1] + '</button>').join('') + '</div>' +
      '<button class="btn" data-a="creerEval">Créer l’évaluation</button></div>' +
      (b ? '<div class="bloc" style="display:flex;flex-direction:column;gap:8px;background:#FFF3D6;border-color:#F2DDA4"><h2>Bulletin ' + esc(de(b.prenom)) + '</h2><span style="font-size:13px;font-weight:800;color:#8A5608">' + esc(nomTrimestre(trimNotes)) + ' · moyenne générale</span>' +
        '<span class="fred" style="font-size:40px;font-weight:700">' + (mb === null ? '—' : virgule(mb)) + ' <small style="font-size:20px">/ 20</small></span>' +
        '<button class="appr" data-a="modifierAppreciation">' + (appr ? esc(appr) : '<i style="color:#8A5608">Touche ici pour écrire l’appréciation…</i>') + '</button>' +
        '<div style="display:flex;gap:10px"><button class="btn second petit" style="flex:1" data-a="imprimerBulletin">' + ic('imprimante', 18) + 'Imprimer</button><button class="btn second petit" style="flex:1" data-a="diplomeDe">' + ic('etoile', 18) + 'Diplôme</button></div></div>' : '') +
      '</aside></div></div>';
    return h;
  }
};
let baremeChoisi = '20';
ACTIONS.choisirTrim = el => { trimNotes = el.dataset.t; rendre(); };
ACTIONS.choisirBulletin = el => { eleveBulletin = el.dataset.id; rendre(); };
ACTIONS.choisirBareme = el => { baremeChoisi = el.dataset.b; $$('#segBareme button').forEach(b => b.classList.toggle('on', b === el)); };
ACTIONS.creerEval = () => {
  const t = $('#titreEval').value.trim();
  if (!t) { toast('Écris d’abord le titre de l’évaluation.'); $('#titreEval').focus(); return; }
  const id = 'v' + uid();
  let date = aujourdhui();
  if (trimestreDe(date) !== trimNotes) {   /* on crée l'évaluation dans le trimestre affiché */
    const n = +trimNotes.slice(-1), a = +trimNotes.slice(0, 4);
    date = n === 1 ? a + '-10-01' : n === 2 ? a + '-12-15' : (a + 1) + '-04-01';
  }
  $('#titreEval').value = '';
  mettre(['evaluations', id], { id: id, titre: t, bareme: baremeChoisi === 'c' ? 'c' : +baremeChoisi, date: date, notes: {} });
  toast('Évaluation créée : touche les cases pour mettre les notes.');
};
ACTIONS.saisirNote = el => {
  const v = E.classe.evaluations[el.dataset.ev], x = eleve(el.dataset.el);
  if (!v || !x) return;
  let h = '<h2>' + esc(x.prenom) + ' · ' + esc(v.titre) + '</h2>';
  if (v.bareme === 'c') {
    h += '<div style="display:flex;flex-direction:column;gap:10px">' + [['v', 'Acquis', '#E3F4EA', '#16723F'], ['o', 'En cours', '#FFF0D6', '#8A5608'], ['r', 'Pas encore', '#FDE7E2', '#A3261F']].map(c =>
      '<button class="btn" style="background:' + c[2] + ';color:' + c[3] + ';box-shadow:0 3px 0 ' + c[3] + '55;justify-content:flex-start" data-a="poserNote" data-v="' + c[0] + '"><span class="pt ' + c[0] + '"></span>' + c[1] + '</button>').join('') + '</div>';
  } else {
    const max = v.bareme;
    h += '<div class="pave">' + Array.from({ length: max + 1 }, (_, i) => '<button data-a="poserNote" data-v="' + i + '">' + i + '</button>').join('') + '<button data-a="poserNote" data-v="demi" title="Ajouter un demi-point">+ ½</button></div>';
    h += '<button class="btn second" style="margin-top:10px;width:100%" data-a="poserNote" data-v="abs">Absent·e</button>';
  }
  h += '<div class="actions"><button class="btn second" data-a="poserNote" data-v="">Effacer la note</button><button class="btn second" data-a="fermer">Fermer</button></div>';
  feuille(h);
  ACTIONS.poserNote = b => {
    let val = b.dataset.v;
    const avant = (v.notes || {})[x.id];
    if (val === 'demi') { if (typeof avant !== 'number' || avant + 0.5 > v.bareme) return; val = avant + 0.5; }
    else if (/^\d+$/.test(val)) val = +val;
    fermerFeuille();
    if (val === '') enlever(['evaluations', v.id, 'notes', x.id]); else mettre(['evaluations', v.id, 'notes', x.id], val);
    if (val !== '' && val !== 'abs' && idEleveLive() === x.id) evenement('note', { titre: v.titre });
  };
};
ACTIONS.modifierEval = el => {
  const v = E.classe.evaluations[el.dataset.id]; if (!v) return;
  feuille('<h2>Évaluation</h2><label class="etiq">Titre<input class="champ" id="titreModif" maxlength="40" value="' + esc(v.titre) + '"></label>' +
    '<div class="actions"><button class="btn danger" data-a="supprimerEval">' + ic('poubelle', 20) + 'Supprimer</button><button class="btn" data-a="renommerEval">Enregistrer</button></div>');
  ACTIONS.renommerEval = () => { const t = $('#titreModif').value.trim(); fermerFeuille(); if (t) mettre(['evaluations', v.id, 'titre'], t); };
  ACTIONS.supprimerEval = () => { fermerFeuille(); confirmer('Supprimer « ' + v.titre + ' » et toutes ses notes ?', () => enlever(['evaluations', v.id]), 'Supprimer'); };
};
ACTIONS.modifierAppreciation = () => {
  const b = eleve(eleveBulletin); if (!b) return;
  const appr = ((E.classe.appreciations || {})[trimNotes] || {})[b.id] || '';
  const idees = ['Très bon trimestre ! ' + b.prenom + ' participe beaucoup. Continue comme ça.', 'Bon travail, mais attention aux bavardages.', 'Des progrès ! Il faut continuer à apprendre ses leçons.', 'Excellent trimestre, bravo !'];
  feuille('<h2>Appréciation ' + esc(de(b.prenom)) + '</h2><textarea class="champ" id="champAppr" maxlength="300" autofocus>' + esc(appr) + '</textarea>' +
    '<div class="puces" style="margin-top:10px">' + idees.map(t => '<button data-a="idee" data-t="' + esc(t) + '">' + esc(t.length > 38 ? t.slice(0, 36) + '…' : t) + '</button>').join('') + '</div>' +
    '<div class="actions"><button class="btn second" data-a="fermer">Annuler</button><button class="btn" data-a="garderAppr">Enregistrer</button></div>');
  ACTIONS.idee = el => { $('#champAppr').value = el.dataset.t; };
  ACTIONS.garderAppr = () => { const t = $('#champAppr').value.trim(); fermerFeuille(); mettre(['appreciations', trimNotes, b.id], t); };
};
ACTIONS.imprimerBulletin = () => aller('imprimer', { onglet: 'bulletin', eleve: eleveBulletin, trim: trimNotes });
ACTIONS.diplomeDe = () => aller('imprimer', { onglet: 'diplome', eleve: eleveBulletin });

/* ---------------------------------------------------------------- Emploi du temps, réunions et conseils */
const COURS_COULEURS = ['fr', 'ma', 'de', 'ar', 'sp', 're'];
let decalageSemaine = 0;
ECRANS.planning = {
  vue: () => {
    const d = new Date();
    if (d.getDay() === 6 || d.getDay() === 0) d.setDate(d.getDate() + 2);   /* le week-end : on montre la semaine qui vient */
    d.setDate(d.getDate() + 7 * decalageSemaine);
    const lundi = lundiDe(d);
    const isoLundi = isoDe(lundi);
    const jours = JOURS_ECOLE.filter(j => j !== 'mercredi' || ((E.classe.emploi || {}).mercredi || []).length);
    const reus = Object.values(E.classe.reunions || {});
    let h = '<div class="ecran">' + barre('Semaine du ' + lundi.getDate() + ' ' + MOIS[lundi.getMonth()],
      '<div style="display:flex;gap:8px"><button class="rond" aria-label="Semaine d’avant" data-a="semaine" data-d="-1">' + ic('retour', 22) + '</button>' +
      (decalageSemaine ? '<button class="btn second petit" data-a="semaine" data-d="0">Cette semaine</button>' : '') +
      '<button class="rond" aria-label="Semaine d’après" data-a="semaine" data-d="1" style="transform:scaleX(-1)">' + ic('retour', 22) + '</button></div>' +
      '<button class="btn second" data-a="nouvelleReunion" data-type="evenement">' + ic('agenda', 20) + 'Rendez-vous</button>' +
      '<button class="btn second" data-a="ajouterCours">' + ic('plus', 20) + 'Ajouter un cours</button>') +
      '<div class="contenu" style="padding:0"><section class="semaine" style="grid-template-columns:repeat(' + jours.length + ',minmax(0,1fr))">';
    jours.forEach(j => {
      const iso = plusJours(isoLundi, JOURS_ECOLE.indexOf(j));
      const l = ((E.classe.emploi || {})[j] || []).map((c, i) => Object.assign({ i: i }, c)).sort((a, b) => minutesDe(a.h) - minutesDe(b.h));
      h += '<div class="jour"><h3' + (iso === aujourdhui() ? ' style="color:#D64933"' : '') + '>' + j.charAt(0).toUpperCase() + j.slice(1) + ' ' + dateDe(iso).getDate() + '</h3>' +
        l.map(c => '<button class="c m-' + esc(c.t) + '" data-a="modifierCours" data-j="' + j + '" data-i="' + c.i + '">' + esc(c.m) + (c.t === 're' ? '' : '<small>' + esc(c.h) + '</small>') + '</button>').join('') +
        reus.filter(r => r.date === iso).sort((a, b) => minutesDe(a.h) - minutesDe(b.h)).map(r => '<button class="c ' + (r.type === 'evenement' ? 'm-sp' : 'm-ar') + '" style="border:2px solid ' + (r.type === 'evenement' ? '#E7C873' : '#CDB6EE') + '" data-a="ouvrirReunion" data-id="' + r.id + '">' +
          esc(r.type === 'conseil' ? 'Conseil de classe' : r.type === 'evenement' ? (r.titre || 'Rendez-vous') : 'Réunion parents' + (eleve(r.eleve) ? ' · ' + eleve(r.eleve).prenom : '')) + '<small>' + esc(r.h) + '</small></button>').join('') + '</div>';
    });
    h += '</section><aside style="width:360px;flex:none;display:flex;flex-direction:column;gap:14px">';
    const r = Object.values(E.classe.reunions || {}).filter(x => x.type === 'parents' && !x.fait && x.date >= aujourdhui()).sort((a, b) => (a.date + a.h).localeCompare(b.date + b.h))[0];
    if (r) {
      const el = eleve(r.eleve);
      h += '<div class="bloc" style="background:#EFE6FA;border-color:#D9C8F2"><h2>Réunion parents-professeur</h2><span style="font-weight:800;color:#55358F">' + esc(dateLongue(r.date)) + ' · ' + esc(r.h) + ' · parents ' + esc(de(el ? el.prenom : '…')) + '</span>' +
        '<ul style="margin:10px 0;padding-left:20px">' + (r.points || []).map(p => '<li>' + esc(p) + '</li>').join('') + '</ul>' +
        '<div style="display:flex;gap:10px"><button class="btn second petit" style="flex:1" data-a="ouvrirReunion" data-id="' + r.id + '">Ouvrir le dossier</button><button class="btn violet petit" style="flex:1" data-a="commencerReunion" data-id="' + r.id + '">Commencer</button></div></div>';
    } else {
      h += '<div class="bloc" style="background:#EFE6FA;border-color:#D9C8F2"><h2>Réunion parents-professeur</h2><p style="margin:0 0 10px;color:#55358F;font-weight:700">Aucune réunion prévue.</p><button class="btn violet petit" data-a="nouvelleReunion" data-type="parents">' + ic('plus', 18) + 'Prévoir une réunion</button></div>';
    }
    const tr = trimestreActuel(), avis = (E.classe.conseil || {})[tr] || {};
    const conseil = Object.values(E.classe.reunions || {}).filter(x => x.type === 'conseil' && !x.fait && x.date >= aujourdhui())[0];
    h += '<div class="bloc"><h2>Conseil de classe · ' + esc(nomTrimestre(tr)) + '</h2>' + (conseil ? '<span style="font-size:13px;font-weight:800;color:#5E6A7D">' + esc(dateLongue(conseil.date)) + ' · ' + esc(conseil.h) + '</span>' : '<button class="lien" style="padding:0 0 6px" data-a="nouvelleReunion" data-type="conseil">Choisir la date du conseil</button>') +
      eleves().map(e => {
        const a = avis[e.id], co = COULEUR_AVIS[a] || (a ? ['#FDE7E2', '#A3261F'] : ['#F1ECE2', '#5E6A7D']);
        return '<button class="avis" data-a="choisirAvis" data-id="' + e.id + '"><span>' + esc(e.prenom) + '</span><span class="tag" style="background:' + co[0] + ';color:' + co[1] + '">' + esc(a || 'À décider') + '</span></button>';
      }).join('') + '</div></aside></div></div>';
    return h;
  }
};
function feuilleCours(j, i) {
  const c = i === undefined ? { h: '9h00', m: '', t: 'fr' } : E.classe.emploi[j][i];
  let coul = c.t;
  feuille('<h2>' + (i === undefined ? 'Nouveau cours' : 'Modifier le cours') + '</h2><div style="display:flex;flex-direction:column;gap:10px">' +
    '<label class="etiq">Matière<input class="champ" id="coursM" maxlength="30" value="' + esc(c.m) + '" placeholder="Dictée, sciences, sport…"' + (i === undefined ? ' autofocus' : '') + '></label>' +
    '<div style="display:flex;gap:10px"><label class="etiq" style="flex:1">Jour<select class="champ" id="coursJ">' + JOURS_ECOLE.map(x => '<option value="' + x + '"' + (x === j ? ' selected' : '') + '>' + x + '</option>').join('') + '</select></label>' +
    '<label class="etiq" style="flex:1">Heure<input class="champ" id="coursH" maxlength="6" value="' + esc(c.h) + '" placeholder="9h00"></label></div>' +
    '<span class="etiq">Couleur</span><div class="puces" id="coursCoul">' + COURS_COULEURS.map(t => '<button class="m-' + t + (t === coul ? ' on' : '') + '" data-a="coulCours" data-t="' + t + '">' + MATIERES[t] + '</button>').join('') + '</div></div>' +
    '<div class="actions">' + (i === undefined ? '<button class="btn second" data-a="fermer">Annuler</button>' : '<button class="btn danger" data-a="supprimerCours">' + ic('poubelle', 20) + 'Supprimer</button>') + '<button class="btn" data-a="garderCours">Enregistrer</button></div>');
  ACTIONS.coulCours = el => { coul = el.dataset.t; $$('#coursCoul button').forEach(b => b.classList.toggle('on', b === el)); };
  ACTIONS.garderCours = () => {
    const m = $('#coursM').value.trim(), nj = $('#coursJ').value;
    let hh = $('#coursH').value.trim().replace(/[:.]/, 'h');
    if (!m) { toast('Écris la matière.'); return; }
    if (!/^\d{1,2}h\d{0,2}$/.test(hh)) { toast('Écris l’heure comme ceci : 9h30'); return; }
    if (/h$/.test(hh)) hh += '00';
    const neuf = { h: hh, m: m, t: coul };
    const emploi = JSON.parse(JSON.stringify(E.classe.emploi || {}));
    if (i !== undefined) emploi[j].splice(i, 1);
    (emploi[nj] = emploi[nj] || []).push(neuf);
    fermerFeuille();
    mettre(['emploi'], emploi);
  };
  ACTIONS.supprimerCours = () => {
    const emploi = JSON.parse(JSON.stringify(E.classe.emploi || {}));
    emploi[j].splice(i, 1);
    fermerFeuille();
    mettre(['emploi'], emploi);
  };
}
ACTIONS.ajouterCours = () => feuilleCours(jourDe(aujourdhui()) === 'samedi' || jourDe(aujourdhui()) === 'dimanche' ? 'lundi' : jourDe(aujourdhui()));
ACTIONS.modifierCours = el => feuilleCours(el.dataset.j, +el.dataset.i);
ACTIONS.nouvelleReunion = el => {
  const type = el.dataset.type;
  let quand = plusJours(aujourdhui(), 3);
  while (['samedi', 'dimanche', 'mercredi'].indexOf(jourDe(quand)) >= 0) quand = plusJours(quand, 1);
  feuille('<h2>' + (type === 'conseil' ? 'Conseil de classe' : type === 'evenement' ? 'Nouveau rendez-vous' : 'Réunion parents-professeur') + '</h2><div style="display:flex;flex-direction:column;gap:10px">' +
    (type === 'evenement' ? '<label class="etiq">C’est quoi ?<input class="champ" id="reuT" maxlength="40" placeholder="Rendez-vous avec la directrice, sortie…"></label>' : '') +
    (type === 'parents' ? '<label class="etiq">Avec les parents de<select class="champ" id="reuEl">' + eleves().map(e => '<option value="' + e.id + '">' + esc(e.prenom) + '</option>').join('') + '</select></label>' : '') +
    '<div style="display:flex;gap:10px"><label class="etiq" style="flex:1">Date<input class="champ" type="date" id="reuD" value="' + quand + '"></label><label class="etiq" style="flex:1">Heure<input class="champ" id="reuH" value="' + (type === 'conseil' ? '16h00' : type === 'evenement' ? '9h00' : '18h00') + '"></label></div>' +
    (type === 'parents' ? '<label class="etiq">Ce qu’il faut dire (une idée par ligne)<textarea class="champ" id="reuP" placeholder="Très bons résultats en dictée&#10;Doit apprendre ses tables"></textarea></label>' : '') +
    '</div><div class="actions"><button class="btn second" data-a="fermer">Annuler</button><button class="btn violet" data-a="garderReunion">Enregistrer</button></div>');
  ACTIONS.garderReunion = () => {
    const id = 'r' + uid(), d = $('#reuD').value || quand;
    const r = { id: id, type: type, date: d, h: $('#reuH').value.trim() || '18h00', fait: false };
    if (type === 'parents') { r.eleve = $('#reuEl').value; r.points = $('#reuP').value.split('\n').map(x => x.trim()).filter(Boolean); r.notes = ''; }
    if (type === 'evenement') { r.titre = $('#reuT').value.trim() || 'Rendez-vous'; if (!$('#reuH').value.trim()) r.h = '9h00'; }
    fermerFeuille();
    mettre(['reunions', id], r);
  };
};
function resumeEleve(id) {
  const tr = trimestreActuel(), m = moyenneDe(id, tr);
  const ev = evaluationsDu(tr).filter(v => (v.notes || {})[id] !== undefined);
  const bp = (E.classe.bonsPoints || {})[id] || 0;
  const devoirs = Object.values(E.classe.devoirs || {}).filter(d => d.rendre);
  const rendus = devoirs.filter(d => (d.rendus || {})[id]).length;
  return '<div class="resume"><div><b>' + (m === null ? '—' : virgule(m)) + '</b><span>moyenne</span></div><div><b>' + bp + '</b><span>bons points</span></div><div><b>' + rendus + '/' + devoirs.length + '</b><span>devoirs rendus</span></div>' +
    '<div>' + visage(couleurComportement(id), 34) + '<span>aujourd’hui</span></div></div>' +
    (ev.length ? '<div style="margin-top:10px">' + ev.map(v => '<div class="ligne"><span style="flex:1">' + esc(v.titre) + '</span>' + celluleNote(v, v.notes[id]) + '</div>').join('') + '</div>' : '<div class="vide">Pas encore de note ce trimestre.</div>');
}
ACTIONS.semaine = el => { decalageSemaine = el.dataset.d === '0' ? 0 : decalageSemaine + (+el.dataset.d); rendre(); };
ACTIONS.ouvrirReunion = el => {
  const r = E.classe.reunions[el.dataset.id]; if (!r) return;
  if (r.type === 'evenement') {
    feuille('<h2>' + esc(r.titre || 'Rendez-vous') + '</h2><p style="margin:0;font-weight:800;color:#5E6A7D">' + esc(dateLongue(r.date)) + ' · ' + esc(r.h) + '</p>' +
      (r.message ? '<div class="bloc" style="margin-top:12px;font-size:15px"><span style="font-size:12px;font-weight:800;color:#5E6A7D">LE MESSAGE</span><br>' + esc(r.message) + '</div>' : '') +
      '<div class="actions"><button class="btn danger" data-a="supprimerReunion">' + ic('poubelle', 20) + 'Annuler</button><button class="btn second" data-a="fermer">Fermer</button></div>');
    ACTIONS.supprimerReunion = () => { fermerFeuille(); enlever(['reunions', r.id]); };
    return;
  }
  if (r.type === 'conseil') { aller('planning'); toast('Conseil de classe : choisis l’avis de chaque élève à droite.'); return; }
  const x = eleve(r.eleve);
  feuille('<h2>Dossier ' + esc(de(x ? x.prenom : '…')) + '</h2>' + (x ? resumeEleve(x.id) : '') +
    '<div class="actions"><button class="btn danger" data-a="supprimerReunion">Annuler la réunion</button><button class="btn violet" data-a="commencerReunion" data-id="' + r.id + '">Commencer</button></div>', { large: true });
  ACTIONS.supprimerReunion = () => { fermerFeuille(); enlever(['reunions', r.id]); };
};
ACTIONS.commencerReunion = el => aller('reunion', el.dataset.id);
ECRANS.reunion = {
  vue: id => {
    const r = E.classe.reunions[id]; if (!r) return '<div class="ecran">' + barre('Réunion') + '<div class="vide">Réunion introuvable.</div></div>';
    const x = eleve(r.eleve);
    return '<div class="ecran">' + barre('Réunion avec les parents ' + (x ? de(x.prenom) : 'de …')) + '<div class="contenu" style="padding:0">' +
      '<section class="bloc" style="flex:1">' + (x ? '<div style="display:flex;align-items:center;gap:12px;margin-bottom:10px">' + av(x, 'g') + '<h2 style="font-size:28px">' + esc(x.prenom) + '</h2></div>' + resumeEleve(x.id) : '') + '</section>' +
      '<aside class="bloc" style="width:380px;flex:none;display:flex;flex-direction:column;gap:10px"><h2>À dire aux parents</h2>' +
      (r.points || []).map((p, i) => '<label class="ligne" style="cursor:pointer"><input type="checkbox" style="width:24px;height:24px" data-change="cocherPoint" data-i="' + i + '"' + ((r.dits || {})[i] ? ' checked' : '') + '><span>' + esc(p) + '</span></label>').join('') +
      '<label class="etiq">Notes pendant la réunion<textarea class="champ" id="reuNotes" data-change="notesReunion">' + esc(r.notes || '') + '</textarea></label>' +
      '<button class="btn violet" data-a="finirReunion">Terminer la réunion</button></aside></div></div>';
  }
};
ACTIONS.cocherPoint = el => mettre(['reunions', E.param, 'dits', el.dataset.i], el.checked);
ACTIONS.notesReunion = el => mettre(['reunions', E.param, 'notes'], el.value);
ACTIONS.finirReunion = () => { const n = $('#reuNotes'); if (n) mettre(['reunions', E.param, 'notes'], n.value); mettre(['reunions', E.param, 'fait'], true); toast('Réunion terminée. Au revoir !'); aller('planning'); };
ACTIONS.choisirAvis = el => {
  const x = eleve(el.dataset.id), tr = trimestreActuel();
  feuille('<h2>Avis du conseil pour ' + esc(x.prenom) + '</h2>' + resumeEleve(x.id) + '<div class="puces" style="margin-top:14px">' + AVIS_CONSEIL.map(a => '<button data-a="poserAvis" data-v="' + esc(a) + '">' + esc(a) + '</button>').join('') +
    '<button data-a="poserAvis" data-v="">Effacer</button></div>', { large: true });
  ACTIONS.poserAvis = b => { fermerFeuille(); if (b.dataset.v) mettre(['conseil', tr, x.id], b.dataset.v); else enlever(['conseil', tr, x.id]); };
};

/* ---------------------------------------------------------------- Devoirs (cahier de textes) */
ECRANS.devoirs = {
  vue: () => {
    const l = Object.values(E.classe.devoirs || {}).sort((a, b) => b.pour.localeCompare(a.pour));
    const avenir = l.filter(d => d.pour >= aujourdhui()).reverse(), passes = l.filter(d => d.pour < aujourdhui()).slice(0, 10);
    const carte = d => {
      const rendus = Object.keys(d.rendus || {});
      return '<div class="devoir"><div class="ico m-' + esc(d.mat) + '">' + ic('livre', 22) + '</div><div style="flex:1;min-width:0"><b>' + esc(jourCourt(d.pour)) + ' ' + esc(dateCourte(d.pour)) + ' · ' + esc(MATIERES[d.mat] || '') + '</b><div>' + esc(d.t) + '</div>' +
        (d.rendre ? '<div class="puces" style="margin-top:8px">' + eleves().map(e => '<button class="' + (rendus.indexOf(e.id) >= 0 ? 'on' : '') + '" data-a="basculerRendu" data-d="' + d.id + '" data-e="' + e.id + '">' + esc(e.prenom) + '</button>').join('') + '</div>' : '') +
        '</div><button class="rond" aria-label="Supprimer le devoir" data-a="supprimerDevoir" data-id="' + d.id + '">' + ic('poubelle', 20, '#A3261F') + '</button></div>';
    };
    return '<div class="ecran">' + barre('Cahier de textes') + '<div class="contenu" style="padding:0">' +
      '<section style="flex:1;min-width:0;display:flex;flex-direction:column;gap:12px;overflow:auto"><h2>À faire</h2>' + (avenir.length ? avenir.map(carte).join('') : '<div class="vide bloc">Aucun devoir à venir.</div>') +
      (passes.length ? '<h2 style="margin-top:8px">Déjà passés</h2>' + passes.map(carte).join('') : '') + '</section>' +
      '<aside class="bloc" style="width:360px;flex:none;display:flex;flex-direction:column;gap:10px;align-self:flex-start"><h2>Nouveau devoir</h2>' +
      '<label class="etiq">Pour le<input class="champ" type="date" id="devD" value="' + plusJours(aujourdhui(), jourDe(aujourdhui()) === 'vendredi' ? 3 : 1) + '"></label>' +
      '<label class="etiq">Matière<select class="champ" id="devM">' + COURS_COULEURS.filter(t => t !== 're').map(t => '<option value="' + t + '">' + MATIERES[t] + '</option>').join('') + '</select></label>' +
      '<label class="etiq">Le travail<textarea class="champ" id="devT" maxlength="200" placeholder="Apprendre la poésie « L’hiver »"></textarea></label>' +
      '<label class="ligne" style="border:none;cursor:pointer"><input type="checkbox" id="devR" checked style="width:22px;height:22px"><span>À rendre sur la tablette</span></label>' +
      '<button class="btn" data-a="creerDevoir">Donner le devoir</button><p style="margin:0;font-size:13px;color:#5E6A7D">Touche le prénom d’une peluche quand elle a rendu son travail.</p></aside></div></div>';
  }
};
ACTIONS.creerDevoir = () => {
  const t = $('#devT').value.trim();
  if (!t) { toast('Écris le travail à faire.'); return; }
  const id = 'd' + uid();
  mettre(['devoirs', id], { id: id, pour: $('#devD').value || plusJours(aujourdhui(), 1), mat: $('#devM').value, t: t, rendre: $('#devR').checked, rendus: {} });
  if (idEleveLive()) evenement('devoir', { t: t });
  toast('Devoir donné !');
};
ACTIONS.basculerRendu = el => {
  const d = E.classe.devoirs[el.dataset.d];
  if ((d.rendus || {})[el.dataset.e]) enlever(['devoirs', d.id, 'rendus', el.dataset.e]); else mettre(['devoirs', d.id, 'rendus', el.dataset.e], Date.now());
};
ACTIONS.supprimerDevoir = el => confirmer('Supprimer ce devoir ?', () => enlever(['devoirs', el.dataset.id]), 'Supprimer');
/* =====================================================================
   Vie de classe : roue, comportement, sablier, bons points
   ===================================================================== */
/* ---------------------------------------------------------------- Sablier (le même sur les deux appareils) */
function sablierActif() { return (E.live && E.live.etat && E.live.etat.sablier) || E.sablier; }
function resteSablier() { const s = sablierActif(); return s ? Math.max(0, s.fin - maintenantServeur()) : 0; }
function texteSablier() {
  const s = sablierActif();
  const ms = s ? resteSablier() : 0;
  const t = Math.ceil(ms / 1000);
  return String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0');
}
function libSablier() { const s = sablierActif(); return s ? s.lib : 'Touche pour lancer'; }
function dessinSablier(largeur) {
  const s = sablierActif();
  const f = s ? Math.max(0, Math.min(1, resteSablier() / (s.duree * 1000))) : 1;
  const coule = s && f > 0;
  const haut = 30 * f, bas = 30 * (1 - f);
  return '<svg data-sablier-svg width="' + largeur + '" height="' + Math.round(largeur * 4 / 3) + '" viewBox="0 0 60 80" aria-hidden="true">' +
    '<defs><clipPath id="hautS"><path d="M12 6c0 18 16 22 16 34h4c0-12 16-16 16-34z"/></clipPath><clipPath id="basS"><path d="M28 40c0 12-16 16-16 34h36c0-18-16-22-16-34z"/></clipPath></defs>' +
    '<path d="M8 4h44M8 76h44" stroke="#A8743F" stroke-width="5" stroke-linecap="round"/>' +
    '<path d="M12 6c0 18 16 22 16 34S12 56 12 74h36c0-18-16-22-16-34S48 24 48 6z" fill="#EAF2FF" stroke="#23324A" stroke-width="2"/>' +
    '<rect clip-path="url(#hautS)" x="10" y="' + (40 - haut) + '" width="40" height="' + haut + '" fill="#F2B544"/>' +
    '<rect clip-path="url(#basS)" x="10" y="' + (74 - bas) + '" width="40" height="' + bas + '" fill="#F2B544"/>' +
    (coule ? '<circle class="grain" cx="30" cy="46" r="1.6" fill="#F2B544"/><circle class="grain" style="animation-delay:.4s" cx="30" cy="52" r="1.6" fill="#F2B544"/>' : '') + '</svg>';
}
function lancerSablier(minutes, lib) {
  const s = { fin: maintenantServeur() + minutes * 60000, duree: minutes * 60, lib: lib, id: uid() };
  E.sablier = s;
  etatLive({ sablier: s });
  majSablier();
}
let sablierSonne = null;
function majSablier() {
  $$('[data-sablier-temps]').forEach(x => { x.textContent = texteSablier(); });
  $$('[data-sablier-lib]').forEach(x => { x.textContent = libSablier(); });
  $$('[data-sablier-svg]').forEach(x => { x.outerHTML = dessinSablier(+x.getAttribute('width')); });
  const s = sablierActif();
  const mini = $('#sablierMini');
  const voir = s && resteSablier() > 0 && ['accueil', 'vie'].indexOf(E.ecran) < 0;
  if (voir && !mini) { const d = document.createElement('div'); d.id = 'sablierMini'; d.className = 'sablier-mini'; d.innerHTML = ic('sablier', 24, '#B7791F') + '<span data-sablier-temps>' + texteSablier() + '</span>'; document.body.appendChild(d); }
  if (!voir && mini) mini.remove();
  if (s && resteSablier() <= 0 && sablierSonne !== s.id) {
    sablierSonne = s.id;
    if (s.fin > maintenantServeur() - 5000) { SONS.fin(); toast('Le sablier est fini : « ' + s.lib + ' » !', 5000); dire('Le temps est écoulé !'); }
  }
}
setInterval(() => { if (sablierActif()) majSablier(); }, 1000);

/* ---------------------------------------------------------------- La roue des élèves */
let rotationRoue = 0, roueChoisi = null;
function dessinRoue(l) {
  const n = Math.max(l.length, 1), R = 160, cx = 170, cy = 170;
  let h = '<svg id="roue" width="340" height="340" viewBox="0 0 340 340" role="img" aria-label="Roue des élèves" style="transition:transform 4.2s cubic-bezier(.17,.67,.2,1);transform:rotate(' + rotationRoue + 'deg)">';
  l.forEach((e, i) => {
    const a0 = (i / n) * 2 * Math.PI - Math.PI / 2, a1 = ((i + 1) / n) * 2 * Math.PI - Math.PI / 2, am = (a0 + a1) / 2;
    const x0 = cx + R * Math.cos(a0), y0 = cy + R * Math.sin(a0), x1 = cx + R * Math.cos(a1), y1 = cy + R * Math.sin(a1);
    h += '<path d="M' + cx + ' ' + cy + 'L' + x0.toFixed(1) + ' ' + y0.toFixed(1) + 'A' + R + ' ' + R + ' 0 ' + (a1 - a0 > Math.PI ? 1 : 0) + ' 1 ' + x1.toFixed(1) + ' ' + y1.toFixed(1) + 'Z" fill="' + esc(e.couleur) + '" stroke="#FFFFFF" stroke-width="3"/>';
    const tx = cx + R * 0.62 * Math.cos(am), ty = cy + R * 0.62 * Math.sin(am);
    let deg = am * 180 / Math.PI;
    if (deg > 90 && deg < 270) deg -= 180;   /* jamais la tête en bas */
    h += '<text x="' + tx.toFixed(1) + '" y="' + ty.toFixed(1) + '" transform="rotate(' + deg.toFixed(1) + ' ' + tx.toFixed(1) + ' ' + ty.toFixed(1) + ')" text-anchor="middle" dominant-baseline="middle" fill="#FFFFFF" font-family="Fredoka, sans-serif" font-size="' + (n > 10 ? 13 : 17) + '" font-weight="600">' + esc(e.prenom) + '</text>';
  });
  return h + '<circle cx="170" cy="170" r="26" fill="#FFFFFF" stroke="#23324A" stroke-width="3"/></svg>';
}
ACTIONS.tournerRoue = () => {
  const l = eleves(); if (!l.length) return;
  const i = hasard(l.length), n = l.length;
  /* la flèche est en haut : on tourne pour amener le milieu de la part i en haut */
  const milieu = (i + 0.5) / n * 360;
  const cible = 360 - milieu;
  rotationRoue = rotationRoue - (rotationRoue % 360) + 360 * 5 + cible;
  roueChoisi = null;
  const r = $('#roue'); if (r) r.style.transform = 'rotate(' + rotationRoue + 'deg)';
  $('#roueNom').innerHTML = '…';
  setTimeout(() => {
    roueChoisi = l[i].id;
    const z = $('#roueNom'); if (z) z.innerHTML = 'C’est à <span style="color:' + esc(l[i].couleur) + '">' + esc(l[i].prenom) + '</span> !';
    SONS.ding(); dire('C’est à ' + l[i].prenom + ' !');
    if (idEleveLive() === l[i].id) evenement('roue', { prenom: l[i].prenom });
  }, 4300);
};

/* ---------------------------------------------------------------- Écran Vie de classe */
ECRANS.vie = {
  vue: () => {
    const l = eleves(), ch = roueChoisi ? eleve(roueChoisi) : null;
    const bp = E.classe.bonsPoints || {};
    const col = (c, titre) => '<div class="feu" data-col="' + c + '">' + visage(c, 34) + '<b>' + titre + '</b><div class="pile">' +
      l.filter(e => couleurComportement(e.id) === c).map(e => '<span class="av glisse" data-id="' + e.id + '" style="background:' + esc(e.couleur) + '" title="' + esc(e.prenom) + '">' + esc(e.prenom.charAt(0)) + '</span>').join('') + '</div></div>';
    return '<div class="ecran">' + barre('Vie de classe') + '<div class="contenu" style="padding:0">' +
      '<section class="bloc" style="width:400px;flex:none;display:flex;flex-direction:column;align-items:center;gap:12px"><h2 style="align-self:flex-start">Qui est interrogé ?</h2>' +
      '<div style="position:relative">' + dessinRoue(l) + '<svg width="40" height="40" viewBox="0 0 24 24" style="position:absolute;left:150px;top:-14px" aria-hidden="true"><path d="M12 22L4 6h16z" fill="#23324A"/></svg></div>' +
      '<div class="fred" id="roueNom" style="font-size:28px;min-height:36px">' + (ch ? 'C’est à <span style="color:' + esc(ch.couleur) + '">' + esc(ch.prenom) + '</span> !' : '&nbsp;') + '</div>' +
      '<button class="btn" data-a="tournerRoue">Tourner la roue</button></section>' +
      '<section style="flex:1;min-width:0;display:flex;flex-direction:column;gap:14px">' +
      '<div class="bloc"><h2>Le comportement</h2><span style="font-size:13px;color:#5E6A7D;font-weight:700">Glisse un élève d’une couleur à l’autre (ou touche-le)</span>' +
      '<div class="feux">' + col('v', 'Bravo') + col('o', 'Attention') + col('r', 'Stop') + '</div></div>' +
      '<div class="bloc"><h2>Le sablier</h2><div style="display:flex;gap:18px;align-items:center">' + dessinSablier(74) +
      '<div style="flex:1"><div style="display:flex;align-items:baseline;gap:12px"><span class="fred" data-sablier-temps style="font-size:44px;font-weight:700">' + texteSablier() + '</span>' +
      '<span style="font-size:14px;color:#5E6A7D;font-weight:700">' + (E.live && eleveConnecte() ? 'Le sable coule aussi sur la tablette ' + esc(de(prenomDuProfil(E.live.etat.eleve))) : esc(libSablier())) + '</span></div>' +
      '<div class="puces" style="margin-top:10px">' + [1, 3, 5, 10].map(m => '<button data-a="sablier" data-m="' + m + '" style="white-space:nowrap">' + m + ' min</button>').join('') + '<button data-a="sablier" data-m="15" data-lib="Récréation">Récré</button>' +
      (sablierActif() && resteSablier() > 0 ? '<button data-a="arreterSablier">Arrêter</button>' : '') + '</div></div></div></div></section>' +
      '<section class="bloc" style="width:290px;flex:none;overflow:auto"><h2>Bons points</h2>' +
      l.map(e => '<div class="bp">' + av(e) + '<span style="flex:1;font-weight:700">' + esc(e.prenom) + '</span><b class="fred" style="font-size:20px">' + (bp[e.id] || 0) + '</b>' +
        '<button class="plus" aria-label="Un bon point pour ' + esc(e.prenom) + '" data-a="bonPoint" data-id="' + e.id + '">+</button></div>').join('') +
      '<p style="font-size:13px;color:#5E6A7D;margin:10px 0 0;font-weight:700">10 bons points = une image, imprimée sur la petite imprimante.</p></section></div></div>';
  },
  monte: () => activerGlisser()
};
ACTIONS.sablier = el => {
  const m = +el.dataset.m;
  lancerSablier(m, el.dataset.lib || (m + (m > 1 ? ' minutes' : ' minute')));
  rendre();
};
ACTIONS.arreterSablier = () => { E.sablier = null; etatLive({ sablier: null }); majSablier(); rendre(); };
function changerComportement(id, c) {
  const comp = E.classe.comportement || {};
  if (comp.date !== aujourdhui()) mettre(['comportement'], { date: aujourdhui() });
  mettre(['comportement', id], c);
  if (idEleveLive() === id) evenement('comportement', { c: c });
}
function activerGlisser() {
  let g = null;
  $$('.glisse').forEach(a => {
    a.addEventListener('pointerdown', e => {
      e.preventDefault();
      a.setPointerCapture(e.pointerId);
      g = { a: a, x: e.clientX, y: e.clientY, bouge: false };
    });
    a.addEventListener('pointermove', e => {
      if (!g || g.a !== a) return;
      const dx = e.clientX - g.x, dy = e.clientY - g.y;
      if (Math.hypot(dx, dy) > 8) g.bouge = true;
      if (g.bouge) { a.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(1.15)'; a.style.zIndex = 5; a.style.position = 'relative'; }
    });
    a.addEventListener('pointerup', e => {
      if (!g || g.a !== a) return;
      const id = a.dataset.id, actuel = couleurComportement(id);
      let c = null;
      if (g.bouge) {
        a.style.visibility = 'hidden';
        const sous = document.elementFromPoint(e.clientX, e.clientY);
        a.style.visibility = '';
        const col = sous && sous.closest('[data-col]');
        c = col ? col.dataset.col : null;
      } else c = { v: 'o', o: 'r', r: 'v' }[actuel];
      g = null;
      a.style.transform = '';
      if (c && c !== actuel) changerComportement(id, c); else rendre();
    });
  });
}
ACTIONS.bonPoint = el => {
  const id = el.dataset.id, x = eleve(id);
  const n = ((E.classe.bonsPoints || {})[id] || 0) + 1;
  mettre(['bonsPoints', id], n);
  SONS.bravo();
  if (idEleveLive() === id) {
    evenement('bonpoint', { n: n });
    const mid = 'm' + uid();
    mettre(['messages', mid], { c: id, de: 'm', t: 'Un bon point envoyé', bp: 1, d: Date.now() });
  }
  if (n % 10 === 0) toast(x.prenom + ' a ' + n + ' bons points : une image à imprimer (Imprimer > Bons points) !', 5000);
};
function afficherBonPoint(n) {
  SONS.bravo();
  plein('etoile', '<div class="saute">' + ic('etoile', 200, '#E89B1C') + '</div><h1 class="fred" style="font-size:54px;color:#8A5608">Un bon point !</h1>' +
    '<p class="fred" style="font-size:26px;margin:0">Tu en as ' + n + '. ' + (n % 10 === 0 ? 'Bravo, ça fait une image !' : 'Encore ' + (10 - n % 10) + ' pour une image.') + '</p>', 4500);
  dire('Bravo ! Un bon point !');
}

/* =====================================================================
   Messagerie et carnet de liaison
   ===================================================================== */
function infoConv(conv) {
  if (conv === 'directrice') return { nom: 'La directrice', lettre: 'D', couleur: '#23324A', imaginaire: true };
  if (conv.indexOf('parents-') === 0) { const e = eleve(conv.slice(8)); return { nom: 'Parents ' + (e ? de(e.prenom) : 'de …'), lettre: e ? e.prenom.charAt(0) : 'P', couleur: e ? e.couleur : '#5E6A7D', imaginaire: true }; }
  const e = eleve(conv);
  return { nom: e ? e.prenom : conv, lettre: e ? e.prenom.charAt(0) : '?', couleur: e ? e.couleur : '#5E6A7D', imaginaire: false };
}
function messagesDe(conv) { return Object.entries(E.classe.messages || {}).map(([id, m]) => Object.assign({ id: id }, m)).filter(m => m.c === conv).sort((a, b) => a.d - b.d); }
function conversations() {
  const par = {};
  Object.values(E.classe.messages || {}).forEach(m => { if (!par[m.c] || par[m.c].d < m.d) par[m.c] = m; });
  eleves().filter(e => e.profil || e.id.indexOf('x-') === 0).forEach(e => { if (!par[e.id]) par[e.id] = { c: e.id, d: 0, t: '' }; });
  /* une nouvelle conversation (pas encore de message) reste ouverte en haut de la liste */
  if (convOuverte && !par[convOuverte] && (convOuverte === 'directrice' || eleve(convOuverte.replace(/^parents-/, '')))) par[convOuverte] = { c: convOuverte, d: Date.now(), t: '' };
  return Object.values(par).sort((a, b) => b.d - a.d);
}
let convOuverte = null;
function motEnAttente(m) {
  const qui = m.pour === 'tous' ? eleves().map(e => e.id) : [m.pour];
  const s = m.signes || {};
  return qui.filter(id => eleve(id) && !(s[id] && s[id] <= Date.now()));
}
ECRANS.messagerie = {
  vue: () => {
    const convs = conversations();
    if (!convOuverte || !convs.find(c => c.c === convOuverte)) convOuverte = convs[0] ? convs[0].c : null;
    return '<div class="ecran messagerie">' + barre('Messagerie') + '<div class="contenu" style="padding:0">' +
      '<section class="bloc" style="width:300px;flex:none;display:flex;flex-direction:column;gap:4px;overflow:auto" id="listeConv">' + listeConv(convs) + '</section>' +
      '<section class="bloc" style="flex:1;min-width:0;display:flex;flex-direction:column;gap:10px" id="zoneConv">' + zoneConv() + '</section>' +
      '<section class="bloc" style="width:330px;flex:none;display:flex;flex-direction:column;gap:10px;overflow:auto" id="zoneCarnet">' + zoneCarnet() + '</section></div></div>';
  },
  monte: () => { if (convOuverte) marquerLu(convOuverte); defiler(); },
  maj: () => {
    const z = $('#zoneConv'); if (!z) { rendre(); return; }
    const champ = $('#champMsg'), texte = champ ? champ.value : '', focus = document.activeElement === champ;
    if (convOuverte) marquerLu(convOuverte);   /* la conversation ouverte est lue : pas de pastille */
    poserHtml($('#listeConv'), listeConv(conversations()));
    const fil = filConv();
    if ($('#fil')._html !== fil) { $('#fil').outerHTML = fil; $('#fil')._html = fil; }
    poserHtml($('#zoneCarnet'), zoneCarnet());
    const enTete = $('#enteteConv'); if (enTete) enTete.outerHTML = enteteConv();
    if (champ && focus) champ.focus();
    if (champ) champ.value = texte;
    if (convOuverte) marquerLu(convOuverte);
    defiler();
  }
};
function defiler() { const f = $('#fil'); if (f) f.scrollTop = f.scrollHeight; }
function listeConv(convs) {
  return '<h2>Conversations</h2>' + convs.map(m => {
    const i = infoConv(m.c), nl = nonLus(m.c);
    return '<button class="conv' + (m.c === convOuverte ? ' on' : '') + '" data-a="ouvrirConv" data-c="' + esc(m.c) + '"><span class="av" style="background:' + esc(i.couleur) + '">' + esc(i.lettre) + '</span>' +
      '<div style="flex:1;min-width:0"><b>' + esc(i.nom) + '</b><small>' + esc(m.t || 'Pas encore de message') + '</small></div>' +
      (nl ? '<span class="badge" style="background:#D64933;color:#fff">' + nl + '</span>' : m.s ? '<span class="badge" style="background:#FFF3D6;color:#8A5608">Surprise</span>' : '') + '</button>';
  }).join('') +
    '<span style="font-size:12px;color:#5E6A7D;font-weight:700;margin-top:6px">« Surprise » : message envoyé tout seul par l’appli, à toi de répondre !</span>' +
    '<button class="btn second petit" style="margin-top:8px" data-a="nouveauMessage">' + ic('plus', 18) + 'Nouveau message</button>';
}
function enteteConv() {
  if (!convOuverte) return '<div id="enteteConv"></div>';
  const i = infoConv(convOuverte);
  const enLigne = !i.imaginaire && idEleveLive() === convOuverte && eleveConnecte();
  return '<div id="enteteConv" style="display:flex;align-items:center;gap:10px;padding-bottom:10px;border-bottom:1px solid #F1E9D8"><span class="av" style="background:' + esc(i.couleur) + '">' + esc(i.lettre) + '</span><b class="fred" style="font-size:20px">' + esc(i.nom) + '</b>' +
    (enLigne ? '<span style="display:flex;align-items:center;gap:6px;font-size:13px;color:#16723F;font-weight:800;margin-left:auto"><span style="width:9px;height:9px;border-radius:50%;background:#1E9E5A"></span>sur la tablette</span>' : '') + '</div>';
}
function bulle(m, moi) {
  if (m.bp) return '<div style="align-self:center;display:flex;align-items:center;gap:8px;padding:6px 14px;border-radius:999px;background:#FFF3D6;color:#8A5608;font-weight:800;font-size:14px">' + ic('etoile', 18, '#E89B1C') + esc(m.t) + '</div>';
  const a = m.de === moi;
  return '<div class="bul" style="align-self:' + (a ? 'flex-end' : 'flex-start') + ';background:' + (a ? (moi === 'e' ? '#2E6FD8' : '#D64933') : '#F1ECE2') + ';color:' + (a ? '#fff' : '#23324A') + '">' + esc(m.t) + '</div>';
}
function filConv() {
  const l = convOuverte ? messagesDe(convOuverte) : [];
  return '<div id="fil" style="flex:1;overflow:auto;display:flex;flex-direction:column;gap:10px;padding:4px">' + (l.length ? l.map(m => bulle(m, 'm')).join('') : '<div class="vide">Pas encore de message.</div>') +
    (convOuverte && ecritEnCours[convOuverte] ? '<div class="bul" style="align-self:flex-start;background:#F1ECE2;color:#5E6A7D;font-style:italic">' + esc(infoConv(convOuverte).nom) + ' écrit…</div>' : '') + '</div>';
}
function zoneConv() {
  if (!convOuverte) return '<div class="vide">Pas encore de conversation : écris un nouveau message !</div>';
  return enteteConv() + filConv() +
    '<div style="display:flex;gap:10px"><input class="champ" id="champMsg" maxlength="300" placeholder="Écrire un message…" aria-label="Écrire un message" style="flex:1">' +
    (eleve(convOuverte) ? '<button class="rond" aria-label="Envoyer un bon point" data-a="bonPointConv" style="height:50px;width:50px">' + ic('etoile', 22, '#E89B1C') + '</button>' : '') +
    '<button class="btn" data-a="envoyerMsg">' + ic('envoyer', 20) + 'Envoyer</button></div>';
}
function zoneCarnet() {
  const mots = Object.entries(E.classe.mots || {}).map(([id, m]) => Object.assign({ id: id }, m)).sort((a, b) => b.cree - a.cree).slice(0, 15);
  return '<h2>Carnet de liaison</h2>' + (mots.length ? mots.map(m => {
    const att = motEnAttente(m);
    const signes = (m.pour === 'tous' ? eleves().map(e => e.id) : [m.pour]).filter(id => att.indexOf(id) < 0 && eleve(id));
    return '<div class="mot"><b>' + esc(m.titre) + '</b><span style="font-size:14px">' + esc(m.texte) + '</span>' +
      (signes.length ? '<div class="sig" style="color:#16723F">' + ic('coche', 16, '#16723F') + 'Signé : ' + esc(signes.map(id => eleve(id).prenom).join(', ')) + '</div>' : '') +
      (att.length ? '<div class="sig" style="color:#8A5608">' + ic('horloge', 16, '#8A5608') + 'En attente : ' + esc(att.map(id => eleve(id).prenom).join(', ')) + '</div>' : '') +
      '<button class="lien" style="align-self:flex-start;padding:0;font-size:13px" data-a="supprimerMot" data-id="' + m.id + '">Retirer</button></div>';
  }).join('') : '<div class="vide">Aucun mot pour l’instant.</div>') +
    '<button class="btn second petit" data-a="nouveauMot">' + ic('stylo', 18) + 'Écrire un mot aux parents</button>';
}
ACTIONS.ouvrirConv = el => { convOuverte = el.dataset.c; marquerLu(convOuverte); rendre(); };
ACTIONS.envoyerMsg = () => {
  const c = $('#champMsg'), t = c.value.trim();
  if (!t || !convOuverte) return;
  c.value = '';
  const id = 'm' + uid();
  mettre(['messages', id], { c: convOuverte, de: 'm', t: t, d: Date.now() });
  if (eleve(convOuverte) && idEleveLive() === convOuverte) evenement('message', {});
  if (infoConv(convOuverte).imaginaire) repondreImaginaire(convOuverte);
  setTimeout(() => { const x = $('#champMsg'); if (x) x.focus(); }, 30);
};
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target && e.target.id === 'champMsg') { e.preventDefault(); (E.role === 'eleve' ? ACTIONS.envoyerMsgEleve : ACTIONS.envoyerMsg)(); } });
ACTIONS.bonPointConv = () => ACTIONS.bonPoint({ dataset: { id: convOuverte } });
ACTIONS.nouveauMessage = () => {
  const choix = eleves().filter(e => e.profil || e.id.indexOf('x-') === 0).map(e => [e.id, e.prenom])
    .concat(eleves().filter(e => !e.profil && e.id.indexOf('x-') !== 0).map(e => ['parents-' + e.id, 'Parents ' + de(e.prenom)])).concat([['directrice', 'La directrice']]);
  feuille('<h2>Écrire à…</h2><div class="puces">' + choix.map(c => '<button data-a="choisirDest" data-c="' + esc(c[0]) + '">' + esc(c[1]) + '</button>').join('') + '</div>');
  ACTIONS.choisirDest = el => { convOuverte = el.dataset.c; fermerFeuille(); rendre(); setTimeout(() => { const x = $('#champMsg'); if (x) x.focus(); }, 50); };
};
/* Les parents imaginaires et la directrice répondent une fois, quelques secondes plus tard */
/* Les parents imaginaires et la directrice répondent vraiment à ce que la maîtresse écrit (Gemini, par le serveur).
   On attend qu'elle ait fini d'écrire (4 s sans nouveau message) ; sans réseau ni clé, une réponse toute faite. */
const ecritEnCours = {}, minuteursReponse = {};
function repondreImaginaire(conv) {
  clearTimeout(minuteursReponse[conv]);
  minuteursReponse[conv] = setTimeout(() => {
    if (!E.classe || E.role !== 'maitresse') return;
    const l = messagesDe(conv).filter(m => !m.bp).slice(-12);
    const enfant = conv.indexOf('parents-') === 0 ? eleve(conv.slice(8)) : null;
    const prevu = enfant ? ((E.classe.prevus || {})[aujourdhui()] || {})[enfant.id] : null;
    ecritEnCours[conv] = true; rafraichir();
    const repli = () => piocher(conv === 'directrice' ? REPONSES_DIRECTRICE : REPONSES_PARENTS);
    const attente = new Promise(ok => setTimeout(ok, 1500 + hasard(2000)));   /* le temps « d'écrire » */
    const demande = serveur({
      action: 'repondreImaginaire', qui: conv === 'directrice' ? 'directrice' : 'parents', enfant: enfant ? enfant.prenom : '',
      fille: enfant ? !!(enfant.f || /^(Lila|Capucine|Rosie|Zoé|Mimi|Pirouette)$/.test(enfant.prenom)) : false,
      maitresse: prenomMaitresse(), ecole: E.classe.ecole, jour: aujourdhui(), jourSemaine: jourDe(aujourdhui()),
      etatEnfant: prevu === 'a' ? 'absent aujourd’hui (tu as prévenu la maîtresse)' : prevu === 'r' ? 'en retard ce matin (tu as prévenu la maîtresse)' : '',
      historique: l.map(m => ({ de: m.de === 'm' ? 'maitresse' : 'moi', t: m.t }))
    }).catch(() => ({ reponse: null }));
    Promise.all([demande, attente]).then(([r]) => {
      ecritEnCours[conv] = false;
      if (!E.classe) return;
      const ops = [{ p: ['messages', 'm' + uid()], v: { c: conv, de: 'x', t: (r && r.reponse) || repli(), d: Date.now(), rep: 1 } }];
      if (r && r.rdv && r.rdv.date >= aujourdhui()) {
        const id = 'r' + uid();
        const deja = Object.values(E.classe.reunions || {}).some(x => x.date === r.rdv.date && x.h === r.rdv.heure && (conv === 'directrice' ? x.type === 'evenement' : x.eleve === (enfant && enfant.id)));
        if (!deja) {
          ops.push({ p: ['reunions', id], v: conv === 'directrice'
            ? { id: id, type: 'evenement', titre: 'Rendez-vous avec la directrice', date: r.rdv.date, h: r.rdv.heure, fait: false, notes: '', points: [], message: r.reponse }
            : { id: id, type: 'parents', eleve: enfant.id, date: r.rdv.date, h: r.rdv.heure, fait: false, notes: '', points: [], message: r.reponse } });
          setTimeout(() => toast('Ajouté à l’emploi du temps : ' + (conv === 'directrice' ? 'rendez-vous avec la directrice' : 'réunion avec les parents ' + de(enfant.prenom)) + ', ' + dateLongue(r.rdv.date) + ' à ' + r.rdv.heure + '.', 5000), 600);
        }
      }
      modifier(ops);
      SONS.ding();
    });
  }, 4000);
}
ACTIONS.nouveauMot = () => {
  feuille('<h2>Mot aux parents</h2><div style="display:flex;flex-direction:column;gap:10px"><label class="etiq">Titre<input class="champ" id="motT" maxlength="40" autofocus placeholder="Sortie à la bibliothèque"></label>' +
    '<label class="etiq">Le message<textarea class="champ" id="motX" maxlength="300" placeholder="Vendredi, nous irons à la bibliothèque. Prévoir un sac."></textarea></label>' +
    '<label class="etiq">Pour<select class="champ" id="motP"><option value="tous">Toute la classe</option>' + eleves().map(e => '<option value="' + e.id + '">Les parents ' + esc(de(e.prenom)) + '</option>').join('') + '</select></label></div>' +
    '<div class="actions"><button class="btn second" data-a="fermer">Annuler</button><button class="btn" data-a="garderMot">Envoyer le mot</button></div>');
};
ACTIONS.garderMot = () => {
  const t = $('#motT').value.trim(), x = $('#motX').value.trim(), p = $('#motP').value;
  if (!t || !x) { toast('Écris le titre et le message.'); return; }
  /* les parents des peluches signent tout seuls un peu plus tard (sauf certains, pour qu'il y ait des retards) */
  const signes = {};
  (p === 'tous' ? eleves() : [eleve(p)]).forEach(e => { if (e && !e.profil && e.id.indexOf('x-') !== 0 && Math.random() < 0.75) signes[e.id] = Date.now() + (1 + hasard(15)) * 60000; });
  const id = 'w' + uid();
  fermerFeuille();
  mettre(['mots', id], { titre: t, texte: x, pour: p, cree: Date.now(), date: aujourdhui(), signes: signes });
  if (idEleveLive() && (p === 'tous' || p === idEleveLive())) evenement('mot', { titre: t });
};
ACTIONS.supprimerMot = el => confirmer('Retirer ce mot du carnet ?', () => enlever(['mots', el.dataset.id]), 'Retirer');

/* ---------------------------------------------------------------- Messages surprises (1 ou 2 par séance) */
function prevoirSurprises() {
  const cle = 'surprises.' + E.classeId;
  let plan = lireSession(cle, null);
  if (!plan) {
    const n = 1 + hasard(2);
    plan = Array.from({ length: n }, () => Date.now() + (90 + hasard(420)) * 1000);
    garderSession(cle, plan);
  }
  plan.forEach((t, i) => setTimeout(() => envoyerSurprise(cle, i), Math.max(2000, t - Date.now())));
  /* une fois sur deux, en début de séance, des parents préviennent d'une absence ou d'un retard (avant l'appel) */
  const cleAbs = 'absence.' + E.classeId + '.' + aujourdhui();
  if (!lireSession(cleAbs, null)) {
    garderSession(cleAbs, { fait: Math.random() < 0.5 ? 'non' : 'prevu' });
    if (lireSession(cleAbs).fait === 'prevu') setTimeout(() => envoyerAbsence(), (15 + hasard(30)) * 1000);
  }
}
function envoyerAbsence() {
  if (E.role !== 'maitresse' || !E.classe) return;
  const auj = aujourdhui(), deja = (E.classe.prevus || {})[auj] || {};
  const peluches = eleves().filter(e => !e.profil && e.id.indexOf('x-') !== 0 && !deja[e.id]);
  if (!peluches.length) return;
  const e = piocher(peluches), m = piocher(SURPRISES_ABSENCE), conv = 'parents-' + e.id;
  modifier([{ p: ['prevus', auj, e.id], v: m.e }, { p: ['messages', 'm' + uid()], v: { c: conv, de: 'x', t: m.t.replace(/\{p\}/g, e.prenom), d: Date.now(), s: 1 } }]);
  SONS.ding();
  toast('Nouveau message : ' + infoConv(conv).nom + ' !', 4500);
}
function envoyerSurprise(cle, i) {
  if (E.role !== 'maitresse' || !E.classe || 'surprises.' + E.classeId !== cle) return;
  const plan = lireSession(cle, []);
  if (!plan[i]) return;
  plan[i] = 0; garderSession(cle, plan);
  const peluches = eleves().filter(e => !e.profil && e.id.indexOf('x-') !== 0);
  let conv, t, rdv = null;
  /* le rendez-vous proposé est un vrai jour d'école dans la semaine ou la suivante */
  let jour = plusJours(aujourdhui(), 1 + hasard(8));
  while (['samedi', 'dimanche', 'mercredi'].indexOf(jourDe(jour)) >= 0) jour = plusJours(jour, 1);
  const r = Math.random();
  if (!peluches.length || r < 0.4) {
    const m = piocher(SURPRISES_DIRECTRICE);
    conv = 'directrice'; t = m.t.replace('{jour}', dateLongue(jour));
    if (m.rdv) rdv = Object.assign({ date: jour }, m.rdv);
  } else {
    const e = piocher(peluches);
    conv = 'parents-' + e.id;
    if (r < 0.6) { t = piocher(SURPRISES_RDV_PARENTS).replace('{jour}', dateLongue(jour)).replace(/\{p\}/g, e.prenom); rdv = { type: 'parents', eleve: e.id, date: jour, h: '18h00' }; }
    else t = piocher(SURPRISES_PARENTS).replace(/\{p\}/g, e.prenom);
  }
  const ops = [{ p: ['messages', 'm' + uid()], v: { c: conv, de: 'x', t: t, d: Date.now(), s: 1 } }];
  if (rdv) {
    const id = 'r' + uid();
    ops.push({ p: ['reunions', id], v: Object.assign({ id: id, fait: false, notes: '', points: [], message: t }, rdv) });
  }
  modifier(ops);
  if (rdv) setTimeout(() => toast('Ajouté à l’emploi du temps : ' + (rdv.titre || (rdv.type === 'conseil' ? 'conseil de classe' : 'rendez-vous avec les parents')) + ', ' + dateLongue(rdv.date) + '.', 5000), 4800);
  SONS.ding();
  toast('Nouveau message : ' + infoConv(conv).nom + ' !', 4500);
}
/* =====================================================================
   Tableau noir (maîtresse) et exercices en direct
   ===================================================================== */
let planche = null, finEcouteT = null;
const outilsT = { c: 0, w: 1, eponge: false, regle: false, clavier: false, lignes: false };
function garderTableauLocal() { clearTimeout(garderTableauLocal.t); garderTableauLocal.t = setTimeout(() => garder('tableau.' + E.classeId, FLUX.T.s), 800); }

function puceDirect() {
  if (!E.live) return '<span class="pilule" style="background:#F1ECE2;color:#5E6A7D">Tu joues seule : le tableau reste ici</span>';
  const nom = prenomDuProfil(E.live.etat.eleve) || 'l’élève';
  const on = !!E.live.etat.tableauDirect;
  return '<button class="pilule" id="puceDirect" data-a="basculerDirect" style="background:' + (on ? '#EAF2FF' : '#F1ECE2') + ';color:' + (on ? '#1F4FA8' : '#5E6A7D') + '"><span class="point" style="background:' +
    (on && eleveConnecte() ? '#1E9E5A' : '#B9B2A3') + '"></span>' + (on ? 'En direct sur la tablette ' + esc(de(nom)) : 'Montrer le tableau à ' + esc(nom)) + '</button>';
}
ECRANS.tableau = {
  vue: () => {
    const o = outilsT;
    const btn = (a, nom, label, on) => '<button class="outil' + (on ? ' on' : '') + '" aria-label="' + label + '" title="' + label + '" data-a="' + a + '">' + ic(nom, 24) + '</button>';
    return '<div class="ecran" style="height:100vh">' + '<div class="barre"><button class="retour" data-a="accueil">' + ic('retour', 22) + 'Accueil</button><h1>Tableau noir</h1><div class="espace"></div><span id="zoneDirect">' + puceDirect() + '</span></div>' +
      '<div class="cadre"><div class="ardoise-noire" id="planche"><div class="lignes-cahier"' + (o.lignes ? '' : ' hidden') + '></div><div class="morceau-craie"></div></div></div>' +
      '<div class="outils"><span class="etiq" style="font-size:14px">Craie</span>' +
      CRAIES.map((c, i) => '<button class="crayon' + (i === o.c && !o.eponge ? ' on' : '') + '" aria-label="Craie" data-a="craie" data-i="' + i + '" style="background:' + c + '"></button>').join('') +
      '<span class="sep"></span><span class="etiq" style="font-size:14px">Trait</span>' +
      [8, 14, 22].map((t, i) => '<button class="outil' + (i === o.w ? ' on' : '') + '" aria-label="Épaisseur" data-a="epaisseur" data-i="' + i + '"><span style="width:' + t + 'px;height:' + t + 'px;border-radius:50%;background:#23324A"></span></button>').join('') +
      '<span class="sep"></span>' + btn('eponge', 'eponge', 'Éponge', o.eponge) + btn('lignes', 'lignes', 'Lignes du cahier', o.lignes) + btn('regle', 'regle', 'Règle', o.regle) + btn('clavier', 'clavier', 'Écrire au clavier', o.clavier) +
      '<div class="espace"></div><button class="btn second" data-a="effacerTableau">' + ic('poubelle', 22) + 'Effacer</button><button class="btn vert" data-a="garderTableau">' + ic('disquette', 22) + 'Garder</button></div></div>';
  },
  monte: () => {
    if (!FLUX.T.s.length) FLUX.T.s = lire('tableau.' + E.classeId, []);
    planche = Planche($('#planche'), {
      style: 'noir',
      quandTrait: t => { ajouterAuFlux('T', t); garderTableauLocal(); },
      quandMorceau: t => { ajouterAuFlux('T', t); garderTableauLocal(); },
      quandClavier: p => ecrireAuClavier(p)
    });
    Object.assign(planche.outil, outilsT);
    planche.remplacer(FLUX.T.s);
    finEcouteT = ecouterFlux('T', () => planche.remplacer(FLUX.T.s));
    if (E.live && !E.live.etat.tableauDirect) etatLive({ tableauDirect: true });
  },
  maj: () => { const z = $('#zoneDirect'); if (z) z.innerHTML = puceDirect(); },
  quitter: () => {
    if (planche) planche.detruire(); planche = null;
    if (finEcouteT) finEcouteT(); finEcouteT = null;
    if (E.live && E.live.etat.tableauDirect) etatLive({ tableauDirect: false });
  }
};
function majOutils() { if (planche) Object.assign(planche.outil, outilsT); const p = FLUX.T.s; rendreOutils(); return p; }
function rendreOutils() {   /* on redessine seulement la barre d'outils, pas le tableau */
  const tmp = document.createElement('div'); tmp.innerHTML = ECRANS.tableau.vue();
  $('.outils').replaceWith(tmp.querySelector('.outils'));
  const l = $('.lignes-cahier'); if (l) l.hidden = !outilsT.lignes;
}
ACTIONS.craie = el => { outilsT.c = +el.dataset.i; outilsT.eponge = false; majOutils(); };
ACTIONS.epaisseur = el => { outilsT.w = +el.dataset.i; majOutils(); };
ACTIONS.eponge = () => { outilsT.eponge = !outilsT.eponge; outilsT.clavier = false; majOutils(); };
ACTIONS.lignes = () => { outilsT.lignes = !outilsT.lignes; majOutils(); };
ACTIONS.regle = () => { outilsT.regle = !outilsT.regle; outilsT.clavier = false; majOutils(); };
ACTIONS.clavier = () => { outilsT.clavier = !outilsT.clavier; outilsT.eponge = false; majOutils(); if (outilsT.clavier) toast('Touche le tableau là où tu veux écrire.'); };
ACTIONS.basculerDirect = () => { etatLive({ tableauDirect: !E.live.etat.tableauDirect }); ECRANS.tableau.maj(); };
ACTIONS.effacerTableau = () => { if (planche) planche.vider(); viderFlux('T'); garderTableauLocal(); };
function ecrireAuClavier(p) {
  let taille = 64;
  feuille('<h2>Écrire au tableau</h2><textarea class="champ" id="champCraie" maxlength="400" autofocus placeholder="Lundi 4 janvier&#10;Dictée"></textarea>' +
    '<div class="seg" id="segTaille" style="margin-top:10px">' + [[44, 'Petit'], [64, 'Moyen'], [96, 'Gros']].map(x => '<button class="' + (x[0] === 64 ? 'on' : '') + '" data-a="tailleCraie" data-s="' + x[0] + '">' + x[1] + '</button>').join('') + '</div>' +
    '<div class="actions"><button class="btn second" data-a="fermer">Annuler</button><button class="btn vert" data-a="poserTexte">Écrire</button></div>');
  ACTIONS.tailleCraie = el => { taille = +el.dataset.s; $$('#segTaille button').forEach(b => b.classList.toggle('on', b === el)); };
  ACTIONS.poserTexte = () => {
    const t = $('#champCraie').value.replace(/\s+$/, '');
    fermerFeuille();
    if (t && planche) { planche.ajouterTexte(p[0], p[1], t, taille); }
  };
}
ACTIONS.garderTableau = () => {
  const titre = 'Tableau du ' + dateLongue(aujourdhui());
  feuille('<h2>Garder le tableau</h2><label class="etiq">Nom<input class="champ" id="nomTableau" maxlength="60" value="' + esc(titre) + '"></label>' +
    '<div class="actions"><button class="btn second" data-a="fermer">Annuler</button><button class="btn vert" data-a="validerGarder">' + ic('disquette', 20) + 'Garder</button></div>' +
    '<h3 style="margin:18px 0 6px">Tableaux déjà gardés</h3><div id="listeTableaux" class="vide">Chargement…</div>');
  serveur({ action: 'tableaux', classeId: E.classeId }).then(r => afficherListeTableaux(r.tableaux)).catch(err => { const z = $('#listeTableaux'); if (z) z.textContent = err.message; });
  ACTIONS.validerGarder = el => {
    if (!FLUX.T.s.length) { toast('Le tableau est vide.'); return; }
    el.disabled = true;
    serveur({ action: 'garderTableau', classeId: E.classeId, titre: $('#nomTableau').value.trim() || titre, date: aujourdhui(), traits: FLUX.T.s.map(traitPropre) })
      .then(r => { toast('Tableau gardé !'); afficherListeTableaux(r.tableaux); el.disabled = false; })
      .catch(err => { el.disabled = false; toast(err.message); });
  };
};
function afficherListeTableaux(l) {
  const z = $('#listeTableaux'); if (!z) return;
  z.className = '';
  z.innerHTML = l.length ? l.map(t => '<div class="ligne"><span style="flex:1"><b>' + esc(t.titre) + '</b></span><button class="btn second petit" data-a="rouvrirTableau" data-id="' + t.id + '">Ressortir</button>' +
    '<button class="rond" aria-label="Supprimer" data-a="supprimerTableauGarde" data-id="' + t.id + '">' + ic('poubelle', 18, '#A3261F') + '</button></div>').join('') : '<div class="vide">Aucun pour l’instant.</div>';
}
ACTIONS.rouvrirTableau = el => {
  serveur({ action: 'tableau', classeId: E.classeId, id: el.dataset.id }).then(r => {
    fermerFeuille();
    viderFlux('T');
    r.tableau.traits.forEach(t => ajouterAuFlux('T', t));
    if (planche) planche.remplacer(FLUX.T.s);
    garderTableauLocal();
  }).catch(err => toast(err.message));
};
ACTIONS.supprimerTableauGarde = el => serveur({ action: 'supprimerTableau', classeId: E.classeId, id: el.dataset.id }).then(r => afficherListeTableaux(r.tableaux)).catch(err => toast(err.message));

/* ---------------------------------------------------------------- Exercices en direct (côté maîtresse) */
let exoChoix = 'calcul', exoResultats = {}, plancheMiroir = null, finEcouteA = null;
function exoActuel() { return E.live ? E.live.etat.exo : exoSeule; }
let exoSeule = null;   /* quand on joue seule */
function poserExo(x) { if (E.live) etatLive({ exo: x, correction: null }); else exoSeule = x; }
function pourQui() {
  const id = idEleveLive();
  if (id && eleve(id)) return { id: id, prenom: eleve(id).prenom, niveau: niveauEleve(id), tables: tablesEleve(id) };
  return { id: null, prenom: '', niveau: niveauClasse(), tables: undefined };
}
ECRANS.exercice = {
  vue: () => {
    const x = exoActuel();
    if (!x) return vueChoixExo();
    if (x.fini) return vueFinExo(x);
    return vueExoEnCours(x);
  },
  monte: () => montrerMiroir(),
  maj: () => {
    const x = exoActuel();
    const zr = $('#zoneReponse');
    if (x && !x.fini && zr && zr.dataset.i === String(x.i)) { zr.innerHTML = reponseEleve(x); const zp = $('#presenceEleve'); if (zp) zp.innerHTML = presenceEleve(); return; }
    if (plancheMiroir) { plancheMiroir.detruire(); plancheMiroir = null; }
    rendre();
  },
  quitter: () => { if (plancheMiroir) plancheMiroir.detruire(); plancheMiroir = null; if (finEcouteA) finEcouteA(); finEcouteA = null; }
};
function montrerMiroir() {
  const z = $('#miroir');
  if (!z) return;
  plancheMiroir = Planche(z, { style: 'blanc', ecrire: !E.live });   /* en solo, la maîtresse écrit la réponse de la peluche */
  plancheMiroir.remplacer(FLUX.A.s);
  if (finEcouteA) finEcouteA();
  finEcouteA = ecouterFlux('A', (k, l) => { if (!plancheMiroir) return; if (k === 'tout') plancheMiroir.remplacer(FLUX.A.s); else plancheMiroir.ajouter(l); });
}
function presenceEleve() {
  const q = pourQui();
  if (!E.live) return '<span class="pilule" style="background:#F1ECE2;color:#5E6A7D">Tu joues seule</span>';
  return '<span class="pilule" style="background:' + (eleveConnecte() ? '#E3F4EA;color:#16723F' : '#FFF0D6;color:#8A5608') + '"><span class="point" style="background:' + (eleveConnecte() ? '#1E9E5A' : '#E89B1C') + '"></span>' +
    (eleveConnecte() ? esc(q.prenom) + ' est sur la tablette' : 'En attente de l’élève') + '</span>';
}
function vueChoixExo() {
  const q = pourQui();
  return '<div class="ecran">' + barre('Exercice en direct', '<span id="presenceEleve">' + presenceEleve() + '</span>') +
    '<div class="contenu" style="padding:0;flex-direction:column;align-items:center;justify-content:center;gap:22px">' +
    '<h2 style="font-size:26px">Quel exercice ' + (q.prenom ? 'pour ' + esc(q.prenom) : '') + ' ? <span style="color:#5E6A7D;font-size:18px">· niveau ' + esc(q.niveau) + '</span></h2>' +
    '<div class="tuiles" style="width:100%;max-width:1000px">' + Object.keys(TYPES_EXO).map(k => {
      const t = TYPES_EXO[k];
      return '<button class="tuile' + (k === exoChoix ? ' choisie' : '') + '" data-a="choixExo" data-k="' + k + '"><div class="ico" style="background:#EAF2FF">' + ic(t.ic, 26, '#2E6FD8') + '</div><b>' + t.nom + '</b><span>' + t.aide + '</span></button>';
    }).join('') + '</div>' +
    '<button class="btn bleu" style="min-width:260px" data-a="lancerExo">' + ic('eclair', 22) + 'Lancer l’exercice</button>' +
    (E.live && !eleveConnecte() ? '<p style="margin:0;color:#5E6A7D;font-weight:700">L’exercice s’affichera sur la tablette dès que l’élève sera entrée avec le code.</p>' : '') + '</div></div>';
}
ACTIONS.choixExo = el => { exoChoix = el.dataset.k; rendre(); };
ACTIONS.lancerExo = () => {
  if (exoChoix === 'fiches') return choisirFicheEmma();
  const q = pourQui(), t = TYPES_EXO[exoChoix];
  let questions = [];
  if (exoChoix === 'calcul') questions = questionsCalcul(q.niveau, t.n, q.tables);
  else if (exoChoix === 'dictee') questions = questionsDictee(q.niveau, t.n);
  else if (exoChoix === 'qcm') questions = questionsQcm(q.niveau, t.n);
  exoResultats = {};
  const x = { id: uid(), type: exoChoix, titre: t.nom, questions: questions, i: 0, n: questions.length, eleve: q.id, debut: Date.now() };
  if (exoChoix === 'ardoise') { x.questions = []; x.n = 0; x.i = -1; }
  poserExo(x);
  if (exoChoix === 'dictee') setTimeout(() => lireDictee(), 800);
  rendre();
};
/* Exercice « Fiches d'Emma » : la maîtresse choisit une fiche, ses questions de quiz arrivent sur la tablette */
function choisirFicheEmma() {
  feuille('<h2>Quelle fiche d’Emma ?</h2><div id="listeFichesEmma" class="vide">Je cherche les fiches…</div>', { large: true });
  return serveur({ action: 'fichesEmma' }).then(r => {
    const z = $('#listeFichesEmma'); if (!z) return;
    if (!r.fiches.length) { z.textContent = 'Emma n’a pas encore de fiche avec un quiz.'; return; }
    ficheEmmaListe = r.fiches;
    z.className = ''; z.style.cssText = 'display:flex;flex-direction:column;gap:8px';
    z.innerHTML = r.fiches.map((f, i) => { const c = COULEURS_MATIERES[f.matiere] || COULEURS_MATIERES.Autre;
      return '<button class="role" data-a="lancerFicheEmma" data-i="' + i + '"><span class="badge" style="background:' + c[1] + ';color:' + c[0] + '">' + esc(f.matiere) + '</span><div><b>' + esc(f.titre) + '</b><span>' + pluriel(f.quiz.length, 'question') + '</span></div></button>'; }).join('');
  }).catch(err => { const z = $('#listeFichesEmma'); if (z) z.textContent = err.message; });
}
let ficheEmmaListe = [];
ACTIONS.lancerFicheEmma = el => {
  const f = ficheEmmaListe[+el.dataset.i]; if (!f) return;
  fermerFeuille();
  const questions = melanger(f.quiz).slice(0, 10).map(q => ({ q: q.question, choix: melanger(q.choix), r: q.choix[q.bonne], e: q.explication || '' }));
  exoResultats = {};
  poserExo({ id: uid(), type: 'fiches', titre: 'Fiches d’Emma', fiche: { id: f.id, titre: f.titre, matiere: f.matiere }, questions: questions, i: 0, n: questions.length, eleve: pourQui().id, debut: Date.now() });
  rendre();
};
/* À la fin : 7 sur 10 = une Limousine dans le pré d'Emma (si c'est bien Emma l'élève) */
function recompenserFiche(x) {
  if (x.type !== 'fiches' || x.recompense !== undefined) return;
  const res = exoResultats[x.id] || {}, bons = Object.values(res).filter(Boolean).length, total = x.n;
  const el = eleve(x.eleve);
  if (!el || el.profil !== 'emma') { x.recompense = null; return; }
  x.recompense = 'attente';
  serveur({ action: 'troupeauEmma', ficheId: x.fiche.id, titre: x.fiche.titre, bons: bons, total: total, maitresse: prenomMaitresse() }).then(r => {
    const y = Object.assign({}, exoActuel() || x);
    y.recompense = r.nouveaux.length ? r.nouveaux.map(a => a.nom + (a.type === 'veau' ? ' (un veau)' : '')).join(' et ') : (r.deja ? 'deja' : 'non');
    if (r.nouveaux.length) evenement('limousine', { animaux: r.nouveaux.map(a => ({ nom: a.nom, type: a.type })) });
    poserExo(y); rendre();
  }).catch(err => { toast(err.message); });
}
function texteQuestion(x) { return x.i >= 0 && x.questions[x.i] ? x.questions[x.i].q : ''; }
function reponseEleve(x) {
  const r = E.live && E.live.etat.reponse;
  const aRepondu = r && r.id === x.id && r.i === x.i;
  if (x.type === 'qcm' || x.type === 'fiches') {
    const q = x.questions[x.i] || { choix: [] };
    return '<div style="display:flex;flex-direction:column;gap:10px;width:100%">' + q.choix.map(c => {
      const choisi = aRepondu && r.choix === c, bon = c === q.r;
      return '<div class="choix-qcm" style="' + (choisi ? 'border-color:#2E6FD8;background:#EAF2FF' : '') + '">' + esc(c) + (bon ? '<span class="badge" style="background:#E3F4EA;color:#16723F;margin-left:auto">bonne réponse</span>' : '') + (choisi ? '<span class="badge" style="background:#2E6FD8;color:#fff;margin-left:8px">son choix</span>' : '') + '</div>';
    }).join('') + '</div>';
  }
  if (!E.live) return '<span style="color:#5E6A7D;font-weight:700">Tu joues seule : écris ici la réponse de ta peluche, puis corrige !</span>';
  return aRepondu && r.montre ? '<span class="pilule" style="background:#E3F4EA;color:#16723F">' + ic('coche', 18) + 'Elle te montre son ardoise !</span>' : '<span style="color:#5E6A7D;font-weight:700">Son ardoise, en direct :</span>';
}
function vueExoEnCours(x) {
  const res = exoResultats[x.id] || {};
  const bons = Object.values(res).filter(Boolean).length, faits = Object.keys(res).length;
  const q = x.questions[x.i];
  const c = E.live && E.live.etat.correction;
  const corrige = c && c.id === x.id && c.i === x.i;
  let gauche = '';
  if (x.type === 'ardoise') {
    gauche = '<label class="etiq">Ta question<input class="champ" id="questionLibre" maxlength="80" placeholder="Écris le mot « maison »" style="font-size:22px"></label><button class="btn bleu" data-a="envoyerQuestionLibre">' + ic('envoyer', 20) + 'Poser la question</button>' +
      (q ? '<div class="question" style="font-size:40px">' + esc(q.q) + '</div>' : '');
  } else if (x.type === 'fiches') {
    const cm = COULEURS_MATIERES[x.fiche.matiere] || COULEURS_MATIERES.Autre;
    gauche = '<div class="question" style="font-size:' + ((q && q.q.length > 60) ? 28 : 36) + 'px;line-height:1.25;padding:18px;min-height:170px">' + esc(q ? q.q : '') + '</div>' +
      (q ? '<div style="display:flex;flex-direction:column;gap:6px;padding:14px 16px;border-radius:18px;background:#E3F4EA;color:#16723F"><span style="font-size:13px;font-weight:800;letter-spacing:.04em">LA BONNE RÉPONSE (TOI SEULE LA VOIS)</span>' +
        '<span class="fred" style="font-size:22px">' + esc(q.r) + '</span>' + (q.e ? '<span style="font-size:15px;color:#1F5A2A;line-height:1.4">' + esc(q.e) + '</span>' : '') + '</div>' : '');
    gauche = '<span class="badge" style="align-self:flex-start;background:' + cm[1] + ';color:' + cm[0] + ';font-size:13px;padding:6px 12px">' + esc(x.fiche.matiere + ' · ' + x.fiche.titre.replace(/^[^–-]+[–-]\s*/, '')) + '</span>' + gauche;
  } else {
    gauche = '<div class="question"' + (x.type === 'dictee' ? ' style="font-size:30px;line-height:1.3;padding:20px"' : '') + '>' + esc(q ? q.q : '') + '</div>' +
      (x.type === 'calcul' ? '<span class="pilule" style="background:#E3F4EA;color:#16723F;align-self:flex-start">Réponse : ' + esc(q.r) + '</span>' : '') +
      (x.type === 'dictee' ? '<button class="btn second" data-a="lireDictee">' + ic('hautparleur', 22) + 'Relire la phrase</button>' : '');
  }
  return '<div class="ecran">' + barre(x.titre + (x.n ? ' · question ' + (x.i + 1) + ' sur ' + x.n : ''), '<span id="presenceEleve">' + presenceEleve() + '</span><span class="pilule" style="background:#FFF3D6;color:#8A5608">Score : ' + bons + ' / ' + faits + '</span>') +
    '<div class="contenu" style="padding:0"><section style="width:440px;flex:none;display:flex;flex-direction:column;gap:14px"><span class="badge" style="align-self:flex-start;background:#D64933;color:#fff;font-size:13px;padding:6px 12px">EXERCICE EN DIRECT</span>' + gauche +
    '<div class="espace"></div>' +
    (q ? '<div style="display:flex;gap:12px"><button class="btn danger" style="flex:1" data-a="corriger" data-ok="0">' + ic('croix', 22) + 'Faux</button><button class="btn vert" style="flex:1" data-a="corriger" data-ok="1">' + ic('coche', 22) + 'Juste</button></div>' : '') +
    (corrige ? '<span class="pilule" style="align-self:center;background:' + (c.ok ? '#E3F4EA;color:#16723F' : '#FDE7E2;color:#A3261F') + '">Corrigé : ' + (c.ok ? 'juste' : 'faux') + '</span>' : '') +
    '<div style="display:flex;gap:12px"><button class="btn second" style="flex:1" data-a="finirExo">Terminer</button>' +
    (x.type !== 'ardoise' ? '<button class="btn bleu" style="flex:1" data-a="questionSuivante">' + (x.i + 1 >= x.n ? 'Voir le score' : 'Question suivante') + '</button>' : '') + '</div></section>' +
    '<section style="flex:1;min-width:0;display:flex;flex-direction:column;gap:10px">' + (x.type === 'fiches' && E.live ? '<span style="font-weight:800;color:#5E6A7D;font-size:15px">Sur la tablette ' + esc(de(pourQui().prenom || 'l’élève')) + ' :</span>' : '') + '<div id="zoneReponse" data-i="' + x.i + '" style="min-height:40px;display:flex;align-items:center">' + reponseEleve(x) + '</div>' +
    (x.type === 'qcm' || x.type === 'fiches' ? (x.type === 'fiches' ? '<div class="espace"></div><div class="bloc" style="display:flex;align-items:center;gap:14px;border-color:#F0C27B">' + vacheSvg(false, 70) + '<span style="font-size:15px"><b>7 bonnes réponses sur 10 = une Limousine</b> dans le pré d’Emma (une seule par fiche et par jour). Un sans-faute donne aussi un veau.</span></div>' : '') : '<div class="ardoise-blanche" id="miroir"><div class="lignes"></div></div>') + '</section></div></div>';
}
function vueFinExo(x) {
  const res = exoResultats[x.id] || {};
  const bons = Object.values(res).filter(Boolean).length, n = Math.max(Object.keys(res).length, 1);
  const q = pourQui();
  return '<div class="ecran">' + barre(x.titre + ' · terminé') + '<div class="contenu" style="padding:0;flex-direction:column;align-items:center;justify-content:center;gap:18px">' +
    ic('etoile', 120, '#E89B1C') + '<h1 class="fred" style="font-size:60px">' + bons + ' / ' + n + '</h1>' +
    '<p style="margin:0;font-size:20px;font-weight:700;color:#5E6A7D">' + (bons === n ? 'Parfait !' : bons >= n / 2 ? 'Bien joué !' : 'On s’entraînera encore !') + '</p>' +
    (x.type === 'fiches' && x.recompense && x.recompense !== 'attente' ? '<div class="bloc" style="display:flex;align-items:center;gap:14px;border-color:#F0C27B">' + vacheSvg(false, 80) + '<span style="font-size:17px;font-weight:700">' +
      (x.recompense === 'deja' ? 'Emma a déjà gagné sa Limousine avec cette fiche aujourd’hui.' : x.recompense === 'non' ? 'Pas de Limousine cette fois : il faut 7 bonnes réponses sur 10.' : esc(x.recompense) + ' rejoint le pré d’Emma !') + '</span></div>' : '') +
    '<div style="display:flex;gap:14px">' + (q.id ? '<button class="btn" data-a="garderNoteExo">' + ic('stylo', 22) + 'Garder la note ' + esc(de(q.prenom)) + '</button>' : '') +
    '<button class="btn bleu" data-a="nouvelExo">Nouvel exercice</button></div></div></div>';
}
function lireDictee() {
  const x = exoActuel(); if (!x || x.type !== 'dictee') return;
  const t = texteQuestion(x);
  if (E.live && eleveConnecte()) evenement('dire', { t: t, lent: 1 }); else dire(t, { vitesse: 0.75 });
}
ACTIONS.lireDictee = () => lireDictee();
ACTIONS.envoyerQuestionLibre = () => {
  const t = $('#questionLibre').value.trim(); if (!t) return;
  const x = Object.assign({}, exoActuel());
  x.questions = x.questions.concat([{ q: t, r: '' }]); x.i = x.questions.length - 1;
  poserExo(x); rendre();
};
ACTIONS.corriger = el => {
  const x = exoActuel(), ok = el.dataset.ok === '1';
  exoResultats[x.id] = exoResultats[x.id] || {};
  exoResultats[x.id][x.i] = ok;
  if (E.live) etatLive({ correction: { id: x.id, i: x.i, ok: ok } });
  (ok ? SONS.bravo : SONS.rate)();
  rendre();
};
ACTIONS.questionSuivante = () => {
  const x = Object.assign({}, exoActuel());
  if (x.i + 1 >= x.n) { x.fini = true; poserExo(x); rendre(); SONS.fin(); recompenserFiche(x); return; }
  x.i++;
  poserExo(x);
  if (!E.live) FLUX.A.s = [];
  if (x.type === 'dictee') setTimeout(lireDictee, 600);
  rendre();
};
ACTIONS.finirExo = () => { const x = Object.assign({}, exoActuel()); x.fini = true; poserExo(x); rendre(); recompenserFiche(x); };
ACTIONS.nouvelExo = () => { poserExo(null); rendre(); };
ACTIONS.garderNoteExo = () => {
  const x = exoActuel(), res = exoResultats[x.id] || {};
  const bons = Object.values(res).filter(Boolean).length, n = Math.max(Object.keys(res).length, 1);
  const id = 'v' + uid(), q = pourQui();
  const bareme = n <= 10 ? 10 : 20;
  mettre(['evaluations', id], { id: id, titre: x.titre + ' du ' + dateCourte(aujourdhui()), bareme: bareme, date: aujourdhui(), notes: { [q.id]: Math.round(bons / n * bareme * 2) / 2 } });
  evenement('note', { titre: x.titre });
  toast('Note gardée dans le carnet de notes.');
  poserExo(null); rendre();
};
/* =====================================================================
   Imprimer : grande imprimante (A4) ou petite imprimante PeriPage (appli « Imprimante caisse »)
   ===================================================================== */
const ONGLETS_IMP = [['bulletin', 'Bulletin'], ['diplome', 'Diplôme'], ['mot', 'Mot aux parents'], ['liste', 'Liste d’appel'], ['bonspoints', 'Bons points']];
const DIPLOMES = [
  ['du champion des tables de multiplication', 'pour avoir appris toutes ses tables, de 2 à 9'],
  ['de la reine de la dictée', 'pour ses dictées sans faute'],
  ['du meilleur lecteur', 'pour sa belle lecture à voix haute'],
  ['de l’élève la plus sage', 'pour son comportement exemplaire'],
  ['du super artiste', 'pour ses magnifiques dessins'],
  ['du champion de calcul mental', 'pour sa rapidité en calcul'],
  ['de la poésie', 'pour avoir récité sa poésie par cœur']
];
let IMP = { onglet: 'diplome', eleve: null, trim: null, diplome: 0, mot: null, raison: 'Pour ta belle dictée', imprimante: 'grande' };
ECRANS.imprimer = {
  monte: () => {},
  vue: p => {
    if (p && typeof p === 'object') { Object.assign(IMP, p); E.param = null; }
    if (!IMP.eleve || !eleve(IMP.eleve)) IMP.eleve = (eleves()[0] || {}).id;
    if (!IMP.trim) IMP.trim = trimestreActuel();
    if (IMP.onglet === 'bonspoints') IMP.imprimante = 'petite'; else IMP.imprimante = 'grande';
    const onglets = ONGLETS_IMP.map(o => '<button class="onglet' + (o[0] === IMP.onglet ? ' on' : '') + '" data-a="ongletImp" data-o="' + o[0] + '">' + o[1] + '</button>').join('');
    return '<div class="ecran">' + barre('Imprimer', onglets) + '<div class="contenu" style="padding:0">' +
      '<section class="apercu-a4"><div class="feuille-a4" id="feuilleA4">' + (IMP.onglet === 'bonspoints' ? pageBonsPoints() : pageA4()) + '</div></section>' +
      '<aside class="bloc" style="width:340px;flex:none;display:flex;flex-direction:column;gap:12px;overflow:auto">' + optionsImp() +
      '<h2 style="margin-top:4px">Sur quelle imprimante ?</h2>' +
      '<button class="imp' + (IMP.imprimante === 'grande' ? ' on' : '') + '"' + (IMP.onglet === 'bonspoints' ? ' disabled' : '') + '>' + ic('imprimante', 30) + '<div><b>Grande imprimante</b><span>Format A4 : bulletins, diplômes, mots</span></div></button>' +
      '<button class="imp' + (IMP.imprimante === 'petite' ? ' on' : '') + '"' + (IMP.onglet !== 'bonspoints' ? ' disabled' : '') + '>' + ic('ticket', 30) + '<div><b>Petite imprimante</b><span>Ticket : bons points, images</span></div></button>' +
      (IMP.onglet === 'bonspoints' ? apercuTicket() : '') +
      '<button class="btn" data-a="lancerImpression">' + ic('imprimante', 22) + 'Imprimer ' + ({ bulletin: 'le bulletin', diplome: 'le diplôme', mot: 'le mot', liste: 'la liste', bonspoints: 'le bon point' })[IMP.onglet] + '</button>' +
      (IMP.onglet === 'bonspoints' ? '<button class="btn second" data-a="imprimerImage">' + ic('etoile', 20) + 'Imprimer une image (10 bons points)</button>' : '') +
      '</aside></div></div>';
  }
};
ACTIONS.ongletImp = el => { IMP.onglet = el.dataset.o; rendre(); };
ACTIONS.impOption = el => { IMP[el.dataset.k] = el.value; rendre(); };
function choixEleve() { return '<label class="etiq">Élève<select class="champ" data-change="impOption" data-k="eleve">' + eleves().map(e => '<option value="' + e.id + '"' + (e.id === IMP.eleve ? ' selected' : '') + '>' + esc(e.prenom) + '</option>').join('') + '</select></label>'; }
function optionsImp() {
  switch (IMP.onglet) {
    case 'bulletin': {
      const a = IMP.trim.slice(0, 4);
      return choixEleve() + '<label class="etiq">Trimestre<select class="champ" data-change="impOption" data-k="trim">' + [1, 2, 3].map(n => a + '-T' + n).map(t => '<option value="' + t + '"' + (t === IMP.trim ? ' selected' : '') + '>' + nomTrimestre(t) + '</option>').join('') + '</select></label>';
    }
    case 'diplome': return choixEleve() + '<label class="etiq">Diplôme<select class="champ" data-change="impOption" data-k="diplome">' + DIPLOMES.map((d, i) => '<option value="' + i + '"' + (+IMP.diplome === i ? ' selected' : '') + '>' + esc(d[0].replace(/^(du|de la|de l’)\s*/, '')) + '</option>').join('') + '</select></label>';
    case 'mot': {
      const mots = Object.entries(E.classe.mots || {}).sort((a, b) => b[1].cree - a[1].cree);
      if (!IMP.mot || !(E.classe.mots || {})[IMP.mot]) IMP.mot = mots[0] ? mots[0][0] : null;
      return mots.length ? '<label class="etiq">Quel mot ?<select class="champ" data-change="impOption" data-k="mot">' + mots.map(([id, m]) => '<option value="' + id + '"' + (id === IMP.mot ? ' selected' : '') + '>' + esc(m.titre) + '</option>').join('') + '</select></label><p style="margin:0;font-size:13px;color:#5E6A7D">Deux mots par feuille : il suffit de couper au milieu.</p>'
        : '<p class="vide">Écris d’abord un mot dans le carnet de liaison (Messagerie).</p>';
    }
    case 'liste': return '<p style="margin:0;color:#5E6A7D;font-weight:700">La liste de la classe avec une case par jour de la semaine.</p>';
    default: return choixEleve() + '<label class="etiq">Pour…<input class="champ" data-change="impOption" data-k="raison" maxlength="30" value="' + esc(IMP.raison) + '"></label>';
  }
}
function enteteA4() { return '<div class="a4-ecole">' + esc(E.classe.ecole).toUpperCase() + ' · CLASSE DE ' + esc(E.classe.nom).toUpperCase() + '</div>'; }
function pageA4() {
  const el = eleve(IMP.eleve) || { prenom: '…' }, maitresse = prenomMaitresse();
  switch (IMP.onglet) {
    case 'bulletin': {
      const ev = evaluationsDu(IMP.trim), m = moyenneDe(el.id, IMP.trim);
      const appr = ((E.classe.appreciations || {})[IMP.trim] || {})[el.id] || '';
      const avis = ((E.classe.conseil || {})[IMP.trim] || {})[el.id] || '';
      return '<div class="a4 bulletin">' + enteteA4() + '<h1>Bulletin · ' + esc(nomTrimestre(IMP.trim)) + '</h1><div class="a4-nom">' + esc(el.prenom) + '</div>' +
        '<table><thead><tr><th>Évaluation</th><th>Date</th><th>Résultat</th></tr></thead><tbody>' +
        (ev.length ? ev.map(v => { const x = (v.notes || {})[el.id]; return '<tr><td>' + esc(v.titre) + '</td><td>' + esc(dateCourte(v.date)) + '</td><td>' + (x === undefined ? '—' : v.bareme === 'c' ? ({ v: 'Acquis', o: 'En cours', r: 'Pas encore' }[x] || '—') : x === 'abs' ? 'absent·e' : virgule(x) + ' / ' + v.bareme) + '</td></tr>'; }).join('') : '<tr><td colspan="3">Pas encore d’évaluation.</td></tr>') +
        '</tbody></table><div class="a4-moy">Moyenne générale : <b>' + (m === null ? '—' : virgule(m) + ' / 20') + '</b></div>' +
        '<div class="a4-cadre"><b>Appréciation de la maîtresse</b><p>' + esc(appr || ' ') + '</p></div>' +
        (avis ? '<div class="a4-cadre"><b>Avis du conseil de classe</b><p>' + esc(avis) + '</p></div>' : '') +
        '<div class="a4-signatures"><div>La maîtresse<br><span class="craie-sig">' + esc(maitresse) + '</span></div><div>Signature des parents</div></div></div>';
    }
    case 'diplome': {
      const d = DIPLOMES[+IMP.diplome] || DIPLOMES[0];
      return '<div class="a4 diplome"><svg class="medaille" width="90" height="120" viewBox="0 0 60 80" aria-hidden="true"><path d="M18 0l12 28L42 0z" fill="#D64933"/><circle cx="30" cy="46" r="22" fill="#F2B544" stroke="#B7791F" stroke-width="3"/><path d="M30 33l3.9 8.4 9.2.9-6.9 6.1 2 9.1-8.2-4.6-8.2 4.6 2-9.1-6.9-6.1 9.2-.9z" fill="#FFF8EC"/></svg>' +
        enteteA4() + '<div class="d-titre">Diplôme</div><div class="d-sous">' + esc(d[0]) + '</div><div class="d-dec">décerné à</div><div class="d-nom">' + esc(el.prenom) + '</div><div class="d-pour">' + esc(d[1]) + '</div>' +
        '<div class="d-bas"><span>Le ' + esc(dateLongue(aujourdhui(), true).replace(/^\S+ /, '')) + '</span><div><span class="craie-sig">' + esc(maitresse) + '</span><span>la maîtresse</span></div></div></div>';
    }
    case 'mot': {
      const m = (E.classe.mots || {})[IMP.mot];
      if (!m) return '<div class="a4"><p>Aucun mot à imprimer.</p></div>';
      const un = '<div class="a4-mot">' + enteteA4() + '<h2>' + esc(m.titre) + '</h2><p>' + esc(m.texte) + '</p><div class="a4-signatures"><div>Maîtresse ' + esc(maitresse) + ' · ' + esc(dateCourte(m.date || aujourdhui())) + '</div><div>Signature des parents</div></div></div>';
      return '<div class="a4">' + un + '<div class="a4-coupe">couper ici</div>' + un + '</div>';
    }
    case 'liste': {
      const lundi = lundiDe(new Date());
      return '<div class="a4 liste">' + enteteA4() + '<h1>Liste d’appel · semaine du ' + lundi.getDate() + ' ' + MOIS[lundi.getMonth()] + '</h1><table><thead><tr><th>Élève</th>' + JOURS_ECOLE.map(j => '<th>' + j + '</th>').join('') + '</tr></thead><tbody>' +
        eleves().map(e => '<tr><td>' + esc(e.prenom) + '</td>' + JOURS_ECOLE.map(() => '<td></td>').join('') + '</tr>').join('') + '</tbody></table></div>';
    }
  }
  return '';
}
function pageBonsPoints() {
  return '<div class="a4" style="display:grid;place-items:center"><div style="text-align:center;color:#5E6A7D;font-weight:700;max-width:420px">' + ic('ticket', 60, '#B7791F') +
    '<p>Les bons points s’impriment sur la <b>petite imprimante</b> avec l’appli « Imprimante caisse » de la tablette.</p>' +
    '<p>' + esc((eleve(IMP.eleve) || {}).prenom || '') + ' a <b>' + ((E.classe.bonsPoints || {})[IMP.eleve] || 0) + '</b> bons points.</p></div></div>';
}
function apercuTicket() {
  const el = eleve(IMP.eleve) || { prenom: '' };
  return '<div class="ticket"><span style="font-weight:800;letter-spacing:3px">BON POINT</span>' + ic('etoile', 54, '#23324A') +
    '<span class="fred" style="font-size:22px">Bravo ' + esc(el.prenom) + ' !</span><span style="font-size:14px">' + esc(IMP.raison) + '</span><span style="font-size:12px;color:#5E6A7D">Maîtresse ' + esc(prenomMaitresse()) + ' · ' + esc(dateCourte(aujourdhui())) + '</span></div>';
}

/* Lien vers l'appli Android « Imprimante caisse » : texte en base64url du JSON {"l":[lignes]} */
function b64url(texte) {
  const octets = new TextEncoder().encode(texte);
  let bin = ''; octets.forEach(b => { bin += String.fromCharCode(b); });
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function lienTicket(lignes) { return 'caisse-imprimante://imprimer?t=' + b64url(JSON.stringify({ l: lignes })); }
/* La petite imprimante est reliée à la tablette Android : depuis le Chromebook, le ticket part sur la tablette de l'élève */
const SUR_ANDROID = /Android/i.test(navigator.userAgent);
function versPetiteImprimante(type, donnees, direct) {
  if (SUR_ANDROID || !E.live || !eleveConnecte()) {
    if (!SUR_ANDROID) toast('La petite imprimante marche avec la tablette : si rien ne se passe, ouvre la classe et fais entrer l’élève sur la tablette.', 6000);
    direct();
    return;
  }
  evenement(type, donnees);
  toast('C’est parti sur la tablette de ' + prenomDuProfil(E.live.etat.eleve) + ' : elle n’a plus qu’à toucher « Imprimer ».', 5000);
}
ACTIONS.lancerImpression = () => {
  if (IMP.onglet === 'bonspoints') {
    const el = eleve(IMP.eleve) || { prenom: '' };
    const lignes = [
      { k: 'c', t: 'BON POINT', s: 'T' }, { k: 's' },
      { k: 'c', t: 'Bravo ' + el.prenom + ' !', s: 'G' },
      { k: 'c', t: IMP.raison || 'Bon travail', s: 'N' }, { k: 'v', h: 20 },
      { k: 'c', t: 'Maîtresse ' + prenomMaitresse() + ' · ' + dateCourte(aujourdhui()), s: 'P' }
    ];
    versPetiteImprimante('ticket', { lignes: lignes, prenom: el.prenom }, () => { location.href = lienTicket(lignes); });
    return;
  }
  const z = $('#impression');
  z.innerHTML = '<div class="page-a4">' + pageA4() + '</div>';
  setTimeout(() => window.print(), 100);
};
/* Image tous les 10 bons points : un PNG partagé vers l'appli de la petite imprimante */
function faireImage(prenom, maitresse) {
  const c = document.createElement('canvas'); c.width = 384; c.height = 520;
  const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, 384, 520);
  g.fillStyle = '#000'; g.strokeStyle = '#000'; g.textAlign = 'center';
  g.font = '700 34px Fredoka, sans-serif'; g.fillText('SUPER IMAGE', 192, 52);
  /* une grande étoile souriante avec des rayons */
  g.save(); g.translate(192, 230);
  for (let i = 0; i < 16; i++) { g.rotate(Math.PI / 8); g.fillRect(-3, 120, 6, 36); }
  g.beginPath();
  for (let i = 0; i < 10; i++) { const r = i % 2 ? 50 : 115, a = -Math.PI / 2 + i * Math.PI / 5; g.lineTo(r * Math.cos(a), r * Math.sin(a)); }
  g.closePath(); g.lineWidth = 8; g.stroke();
  g.beginPath(); g.arc(-18, -6, 6, 0, 7); g.fill(); g.beginPath(); g.arc(18, -6, 6, 0, 7); g.fill();
  g.beginPath(); g.lineWidth = 6; g.arc(0, 6, 18, 0.3, Math.PI - 0.3); g.stroke();
  g.restore();
  g.font = '700 38px Fredoka, sans-serif'; g.fillText('Bravo ' + prenom + ' !', 192, 440);
  g.font = '22px Nunito, sans-serif'; g.fillText('10 bons points · Maîtresse ' + maitresse, 192, 482);
  return new Promise(ok => c.toBlob(b => ok(new File([b], 'image-' + prenom + '.png', { type: 'image/png' })), 'image/png'));
}
function partagerImage(f) {
  if (navigator.canShare && navigator.canShare({ files: [f] })) return navigator.share({ files: [f], title: f.name }).catch(() => {});
  const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click();
  toast('Image enregistrée : ouvre-la avec l’appli « Imprimante caisse ».');
}
/* Image tous les 10 bons points : un PNG partagé vers l'appli de la petite imprimante */
ACTIONS.imprimerImage = () => {
  const el = eleve(IMP.eleve) || { prenom: '' };
  versPetiteImprimante('image', { prenom: el.prenom, maitresse: prenomMaitresse() }, () => faireImage(el.prenom, prenomMaitresse()).then(partagerImage));
};
/* Côté tablette : le ticket ou l'image arrive, l'élève touche « Imprimer » (le navigateur exige un vrai toucher) */
let ticketRecu = null;
function recevoirTicket(type, d) {
  ticketRecu = { type: type, d: d };
  if (type === 'image') faireImage(d.prenom, d.maitresse).then(f => { ticketRecu.fichier = f; });
  SONS.bravo();
  plein('etoile', ic(type === 'image' ? 'etoile' : 'ticket', 110, '#E89B1C') + '<h1 class="fred" style="font-size:46px;color:#8A5608">' + (type === 'image' ? 'Ton image est prête !' : 'Ton bon point est prêt !') + '</h1>' +
    '<button class="btn" style="font-size:28px;min-height:80px;padding:0 40px;background:#B7791F;box-shadow:0 4px 0 #8A5608" data-a="imprimerRecu">' + ic('imprimante', 30) + 'Imprimer</button>');
}
ACTIONS.imprimerRecu = el => {
  const t = ticketRecu; if (!t) return;
  const p = el.closest('.plein'); if (p) p.remove();
  if (t.type === 'ticket') location.href = lienTicket(t.d.lignes);
  else if (t.fichier) partagerImage(t.fichier);
  else faireImage(t.d.prenom, t.d.maitresse).then(partagerImage);
};
/* =====================================================================
   La tablette de l'élève
   ===================================================================== */
let plancheEleve = null, plancheTableauEleve = null, finEcoutes = [], modeEleve = null;
function exoEleve() { const x = E.live && E.live.etat && E.live.etat.exo; return x && (!x.eleve || x.eleve === E.monEleve) ? x : null; }
function modeEleveActuel() {
  const x = exoEleve();
  if (x && !x.fini) return 'exo:' + x.id + ':' + x.i;
  if (x && x.fini) return 'fin:' + x.id;
  if (E.live && E.live.etat.tableauDirect) return 'tableau';
  return 'ardoise';
}
ECRANS.eleve = {
  vue: () => {
    const el = eleve(E.monEleve) || { prenom: prenomDuProfil(E.moi), couleur: '#2E6FD8' };
    const bp = (E.classe.bonsPoints || {})[E.monEleve] || 0, nm = nonLus(E.monEleve);
    return '<header class="entete"><span class="av" style="width:46px;height:46px;background:#fff;color:#2E6FD8;font-size:22px">' + esc(el.prenom.charAt(0)) + '</span>' +
      '<div class="titre"><b>' + esc(el.prenom) + '</b><span>' + esc(niveauEleve(E.monEleve)) + ' · classe de Maîtresse ' + esc(prenomMaitresse()) + '</span></div><div class="espace"></div>' +
      '<span class="pilule" style="background:rgba(255,255,255,.18)">' + ic('etoile', 20) + pluriel(bp, 'bon point') + '</span>' +
      '<button class="pilule" style="background:rgba(255,255,255,.18);border:none;color:#fff" data-a="messagesEleve">' + ic('bulle', 20) + (nm ? pluriel(nm, 'message') : 'Messages') + '</button>' +
      '<span class="pilule" id="etatMaitresse" style="background:rgba(255,255,255,.18)">' + etatMaitresse() + '</span>' +
      '<button class="rond" aria-label="Quitter la classe" data-a="sortir">' + ic('porte', 22) + '</button></header>' +
      '<div class="contenu"><section style="flex:1;min-width:0;display:flex;flex-direction:column;gap:14px" id="zoneEleve">' + zoneEleve() + '</section>' +
      '<aside style="width:360px;flex:none;display:flex;flex-direction:column;gap:14px;overflow:auto" id="asideEleve">' + asideEleve() + '</aside></div>';
  },
  monte: () => { modeEleve = modeEleveActuel(); monterPlanches(); },
  maj: () => {
    const m = modeEleveActuel();
    if (m !== modeEleve) { demonterPlanches(); modeEleve = m; const z = $('#zoneEleve'); if (!z) { rendre(); return; } z.innerHTML = zoneEleve(); monterPlanches(); }
    else majZoneEleve();
    poserHtml($('#asideEleve'), asideEleve());
    if ($('#filEleve') && ACTIONS.majFilEleve) ACTIONS.majFilEleve();
    const h = $('header.entete');
    if (h) { const tmp = document.createElement('div'); tmp.innerHTML = ECRANS.eleve.vue(); poserHtml(h, tmp.querySelector('header').innerHTML); }
  },
  quitter: () => { demonterPlanches(); }
};
function etatMaitresse() { return '<span class="point" style="background:' + (maitresseConnectee() ? '#7CE0A6' : '#FFC46B') + '"></span>' + (maitresseConnectee() ? 'En classe' : 'La maîtresse arrive…'); }
function demonterPlanches() {
  if (plancheEleve) plancheEleve.detruire(); if (plancheTableauEleve) plancheTableauEleve.detruire();
  plancheEleve = plancheTableauEleve = null;
  finEcoutes.forEach(f => f()); finEcoutes = [];
}
function monterPlanches() {
  const za = $('#ardoiseEleve');
  if (za) {
    plancheEleve = Planche(za, { style: 'blanc', quandTrait: t => ajouterAuFlux('A', t), quandMorceau: t => ajouterAuFlux('A', t) });
    plancheEleve.outil.w = 1;
    plancheEleve.remplacer(FLUX.A.s);
    finEcoutes.push(ecouterFlux('A', k => { if (k === 'tout' && plancheEleve) plancheEleve.remplacer(FLUX.A.s); }));
  }
  const zt = $('#tableauEleve');
  if (zt) {
    plancheTableauEleve = Planche(zt, { style: 'noir', ecrire: false });
    plancheTableauEleve.remplacer(FLUX.T.s);
    finEcoutes.push(ecouterFlux('T', (k, l) => { if (!plancheTableauEleve) return; if (k === 'tout') plancheTableauEleve.remplacer(FLUX.T.s); else plancheTableauEleve.ajouter(l); }));
  }
}
function zoneEleve() {
  const x = exoEleve();
  if (x && x.fini) return '<div class="bloc" style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px">' + ic('etoile', 110, '#E89B1C') + '<h1 class="fred" style="font-size:40px">Exercice terminé !</h1><p style="margin:0;font-size:18px;color:#5E6A7D;font-weight:700">La maîtresse regarde tes réponses.</p></div>';
  if (x) {
    const q = x.questions[x.i];
    let h = '<div style="display:flex;align-items:center;gap:12px"><span class="badge" style="background:#D64933;color:#fff;font-size:13px;padding:6px 12px">EXERCICE EN DIRECT</span><h1 style="font-size:26px">' + esc(x.titre) + (x.n ? ' · question ' + (x.i + 1) + ' sur ' + x.n : '') + '</h1><div class="espace"></div>' +
      (sablierActif() && resteSablier() > 0 ? '<span class="fred" data-sablier-temps style="font-size:24px;font-weight:700;color:#B7791F">' + texteSablier() + '</span>' : '') + '</div>';
    if (!q) return h + '<div class="question" style="font-size:34px;color:#5E6A7D">Attends la question de la maîtresse…</div>' + ardoiseHtml();
    if (x.type === 'dictee') h += '<div class="question" style="font-size:28px;gap:14px">' + ic('hautparleur', 40, '#2E6FD8') + 'Écoute bien et écris la phrase<button class="btn bleu petit" data-a="reecouter">Réécouter</button></div>';
    else h += '<div class="question" style="font-size:' + tailleQuestion(q.q) + 'px">' + esc(q.q) + '</div>';
    if (x.type === 'qcm' || x.type === 'fiches') {
      const r = E.live.etat.reponse;
      return h + '<div style="display:flex;flex-direction:column;gap:12px;flex:1" id="zoneQcm">' + q.choix.map(c => '<button class="choix-qcm grand' + (r && r.id === x.id && r.i === x.i && r.choix === c ? ' on' : '') + '" data-a="repondreQcm" data-c="' + esc(c) + '">' + esc(c) + '</button>').join('') + '</div>' + bandeauCorrection();
    }
    return h + ardoiseHtml() + '<div id="bandeau">' + bandeauCorrection() + '</div>' +
      '<div style="display:flex;gap:12px"><button class="btn second" data-a="effacerArdoise">Effacer l’ardoise</button><div class="espace"></div><button class="btn bleu" data-a="montrerArdoise">Montrer à la maîtresse</button></div>';
  }
  if (E.live && E.live.etat.tableauDirect) {
    return '<div style="display:flex;align-items:center;gap:12px"><span class="badge" style="background:#2F6B45;color:#fff;font-size:13px;padding:6px 12px">AU TABLEAU</span><h1 style="font-size:26px">Regarde le tableau</h1></div>' +
      '<div class="cadre"><div class="ardoise-noire" id="tableauEleve"></div></div>';
  }
  return '<div style="display:flex;align-items:center;gap:12px"><h1 style="font-size:26px">Mon ardoise</h1><div class="espace"></div><span style="color:#5E6A7D;font-weight:700">En attendant la maîtresse, tu peux dessiner !</span></div>' +
    ardoiseHtml() + '<div style="display:flex;gap:12px"><button class="btn second" data-a="effacerArdoise">Effacer l’ardoise</button><div class="puces">' +
    FEUTRES.map((c, i) => '<button aria-label="Couleur" data-a="feutre" data-i="' + i + '" style="width:44px;min-height:44px;padding:0;background:' + c + ';border-color:' + (plancheEleve && plancheEleve.outil.c === i ? '#23324A' : '#fff') + '"></button>').join('') + '</div></div>';
}
/* Plus la question est longue, plus le texte est petit : les réponses doivent rester visibles sans faire défiler */
function tailleQuestion(t) {
  const n = String(t || '').length;
  return n <= 14 ? 60 : n <= 32 ? 44 : n <= 70 ? 32 : n <= 120 ? 26 : 22;
}
function majZoneEleve() {
  const b = $('#bandeau'); if (b) b.innerHTML = bandeauCorrection();
  const x = exoEleve(), zq = $('#zoneQcm');
  if (x && zq) { const tmp = document.createElement('div'); tmp.innerHTML = zoneEleve(); const n = tmp.querySelector('#zoneQcm'); if (n) zq.replaceWith(n); const ob = $('#zoneEleve > .bandeau-c'), nb = tmp.querySelector('.bandeau-c'); if (ob && nb) ob.replaceWith(nb); else if (!ob && nb) $('#zoneEleve').appendChild(nb); }
}
function ardoiseHtml() { return '<div class="ardoise-blanche" id="ardoiseEleve"><div class="lignes"></div><span class="aide">Mon ardoise : écris avec ton doigt</span></div>'; }
function bandeauCorrection() {
  const x = exoEleve(), c = E.live && E.live.etat.correction;
  if (!x || !c || c.id !== x.id || c.i !== x.i) return '';
  return '<div class="bandeau-c" style="background:' + (c.ok ? '#E3F4EA;color:#16723F' : '#FDE7E2;color:#A3261F') + '">' + ic(c.ok ? 'coche' : 'croix', 30) + (c.ok ? 'Bravo, c’est juste !' : 'Pas tout à fait… on regarde ensemble !') + '</div>';
}
function asideEleve() {
  const c = E.classe, moi = E.monEleve;
  const devoirs = Object.values(c.devoirs || {}).filter(d => d.pour >= aujourdhui()).sort((a, b) => a.pour.localeCompare(b.pour)).slice(0, 5);
  const notes = Object.values(c.evaluations || {}).filter(v => (v.notes || {})[moi] !== undefined).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4);
  const mot = Object.entries(c.mots || {}).map(([id, m]) => Object.assign({ id: id }, m)).filter(m => (m.pour === 'tous' || m.pour === moi) && !(m.signes || {})[moi]).sort((a, b) => b.cree - a.cree)[0];
  let h = '<div class="bloc"><h2>Mes devoirs</h2>' + (devoirs.length ? devoirs.map(d => '<div class="ligne">' + ic('livre', 20, '#B7791F') + '<span style="flex:1"><b>' + esc(jourCourt(d.pour)) + '</b> · ' + esc(d.t) + '</span>' +
    (d.rendre ? ((d.rendus || {})[moi] ? '<span class="badge" style="background:#E3F4EA;color:#16723F">Rendu</span>' : '<button class="btn bleu petit" data-a="rendreDevoir" data-id="' + d.id + '">Rendre</button>') : '') + '</div>').join('') : '<div class="vide">Pas de devoirs !</div>') + '</div>';
  h += '<div class="bloc"><h2>Mes dernières notes</h2>' + (notes.length ? notes.map(v => '<div class="ligne"><span style="flex:1">' + esc(v.titre) + '</span>' +
    (v.bareme === 'c' ? celluleNote(v, v.notes[moi]) : v.notes[moi] === 'abs' ? 'abs.' : '<span class="n" style="color:' + (v.notes[moi] / v.bareme >= 0.5 ? '#16723F' : '#A3261F') + '">' + virgule(v.notes[moi]) + ' / ' + v.bareme + '</span>') + '</div>').join('') : '<div class="vide">Pas encore de note.</div>') + '</div>';
  if (mot) h += '<div class="bloc" style="background:#FFF3D6;border-color:#F2DDA4"><h2>Carnet de liaison</h2><p style="margin:0 0 4px;font-weight:800">' + esc(mot.titre) + '</p><p style="margin:0 0 10px;font-size:14px">' + esc(mot.texte) + ' Mot à faire signer par les parents.</p>' +
    '<button class="btn petit" style="background:#B7791F;box-shadow:0 3px 0 #8A5608" data-a="signerMot" data-id="' + mot.id + '">Faire signer</button></div>';
  return h;
}
ACTIONS.feutre = el => { if (plancheEleve) plancheEleve.outil.c = +el.dataset.i; $$('[data-a="feutre"]').forEach(b => { b.style.borderColor = b === el ? '#23324A' : '#fff'; }); };
ACTIONS.effacerArdoise = () => { if (plancheEleve) plancheEleve.vider(); viderFlux('A'); };
ACTIONS.montrerArdoise = () => {
  const x = exoEleve(); if (!x) return;
  etatLive({ reponse: { id: x.id, i: x.i, montre: true } });
  evenement('montre', {});
  toast('La maîtresse regarde ton ardoise !');
};
ACTIONS.repondreQcm = el => {
  const x = exoEleve(); if (!x) return;
  etatLive({ reponse: { id: x.id, i: x.i, choix: el.dataset.c } });
  $$('#zoneQcm .choix-qcm').forEach(b => b.classList.toggle('on', b === el));
};
ACTIONS.reecouter = () => evenement('relire', {});
ACTIONS.rendreDevoir = el => { mettre(['devoirs', el.dataset.id, 'rendus', E.monEleve], Date.now()); SONS.ding(); toast('Devoir rendu à la maîtresse !'); evenement('rendu', {}); };
ACTIONS.signerMot = el => {
  const id = el.dataset.id;
  feuille('<h2>Signature des parents</h2><p style="margin:0 0 8px;color:#5E6A7D">Papa ou maman signe ici avec le doigt :</p><div class="ardoise-blanche" id="zoneSignature" style="height:220px;flex:none;border-width:4px"></div>' +
    '<div class="actions"><button class="btn second" data-a="fermer">Annuler</button><button class="btn bleu" data-a="validerSignature">C’est signé</button></div>', {
    monte: v => { const p = Planche(v.querySelector('#zoneSignature'), { style: 'blanc' }); p.outil.c = 3; p.outil.w = 0; v.planche = p; },
    quandFerme: () => {}
  });
  ACTIONS.validerSignature = () => { fermerFeuille(); mettre(['mots', id, 'signes', E.monEleve], Date.now()); SONS.ding(); toast('Mot signé !'); evenement('signe', {}); };
};
ACTIONS.messagesEleve = () => {
  const moi = E.monEleve;
  const fil = () => { const l = messagesDe(moi); return l.length ? l.map(m => bulle(m, 'e')).join('') : '<div class="vide">Écris un message à la maîtresse !</div>'; };
  feuille('<h2>Messages avec Maîtresse ' + esc(prenomMaitresse()) + '</h2><div id="filEleve" style="max-height:46vh;overflow:auto;display:flex;flex-direction:column;gap:10px;padding:4px">' + fil() + '</div>' +
    '<div style="display:flex;gap:10px;margin-top:12px"><input class="champ" id="champMsg" maxlength="300" placeholder="Écrire un message…" aria-label="Écrire un message" style="flex:1"><button class="btn bleu" data-a="envoyerMsgEleve">' + ic('envoyer', 20) + 'Envoyer</button></div>', {
    large: true,
    monte: v => { const f = v.querySelector('#filEleve'); f.scrollTop = f.scrollHeight; marquerLu(moi); }
  });
  ACTIONS.majFilEleve = () => { const f = $('#filEleve'); if (f) { f.innerHTML = fil(); f.scrollTop = f.scrollHeight; marquerLu(moi); } };
};
ACTIONS.envoyerMsgEleve = () => {
  const c = $('#champMsg'), t = c ? c.value.trim() : '';
  if (!t) return;
  c.value = '';
  mettre(['messages', 'm' + uid()], { c: E.monEleve, de: 'e', t: t, d: Date.now() });
  evenement('message', {});
  if (ACTIONS.majFilEleve) ACTIONS.majFilEleve();
};
/* =====================================================================
   Ce qui arrive de l'autre appareil
   ===================================================================== */
function recevoirEvenement(ev) {
  const d = ev.data || {};
  switch (ev.type) {
    case 'cloche': afficherCloche(d.msg || 'C’est la récréation !', false); break;
    case 'annonce': afficherAnnonce(d.t || '', d.de || prenomMaitresse()); break;
    case 'bonpoint': afficherBonPoint(d.n || 1); break;
    case 'dire': dire(d.t, { vitesse: d.lent ? 0.75 : 0.95 }); break;
    case 'relire': lireDictee(); break;
    case 'present': reponseAppel = d.eleve; break;
    case 'arrivee': SONS.ding(); toast(prenomDuProfil(E.live.etat.eleve) + ' est entrée en classe !'); rafraichir(); break;
    case 'message': SONS.ding(); if (E.ecran !== 'messagerie' && !$('#filEleve')) toast('Nouveau message !'); break;
    case 'note': SONS.ding(); toast('Nouvelle note : ' + (d.titre || '')); break;
    case 'devoir': SONS.ding(); toast('Nouveau devoir : ' + (d.t || '')); break;
    case 'mot': SONS.ding(); toast('Nouveau mot dans le carnet de liaison : ' + (d.titre || '')); break;
    case 'montre': SONS.ding(); break;
    case 'ticket': case 'image': recevoirTicket(ev.type, d); break;
    case 'limousine':
      SONS.bravo();
      plein('etoile', '<div class="saute" style="display:flex;gap:16px;align-items:flex-end">' + (d.animaux || []).map(a => vacheSvg(a.type === 'veau', a.type === 'veau' ? 150 : 220)).join('') + '</div>' +
        '<h1 class="fred" style="font-size:48px;color:#8E4519;text-align:center">' + esc((d.animaux || []).map(a => a.nom).join(' et ')) + ((d.animaux || []).length > 1 ? ' rejoignent' : ' rejoint') + ' ton pré !</h1>' +
        '<p class="fred" style="font-size:24px;margin:0">Tu les retrouveras dans le pré de l’appli de tes fiches.</p>', 6000);
      break;
    case 'rendu': SONS.ding(); toast('Un devoir vient d’être rendu.'); break;
    case 'signe': SONS.ding(); toast('Un mot du carnet vient d’être signé.'); break;
    case 'roue':
      SONS.bravo();
      plein('etoile', '<h1 class="fred saute" style="font-size:64px;color:#1F4FA8">C’est à toi !</h1><p class="fred" style="font-size:26px;margin:0">La roue t’a choisie : la maîtresse t’interroge.</p>', 4000);
      break;
    case 'comportement':
      if (d.c === 'v') toast('Bravo, tu es dans le vert !');
      else plein('annonce', '<div class="bulle" style="text-align:center">' + visage(d.c, 90) + '<div>' + (d.c === 'o' ? 'Attention !' : 'Stop !') + '</div><div style="font-size:20px;color:#5E6A7D">La maîtresse t’a changé de couleur.</div></div>', 3500);
      break;
  }
}

let signatureLive = '';
function changementLive(avant, apres) {
  if (E.role === 'eleve') {
    /* l'appel : la maîtresse prononce mon prénom */
    const a0 = avant.appel && avant.appel.eleve, a1 = apres.appel && apres.appel.eleve;
    if (a1 !== a0) {
      const p = $('.plein.appel'); if (p) p.remove();
      if (a1 && a1 === E.monEleve) {
        plein('etoile appel', '<h1 class="fred" style="font-size:54px;color:#1F4FA8">La maîtresse t’appelle !</h1><button class="btn bleu" style="font-size:30px;min-height:90px;padding:0 50px" data-a="repondrePresent">Présente !</button>');
      }
    }
    /* nouvelle question : l'ardoise s'efface toute seule */
    const x0 = avant.exo, x1 = apres.exo;
    if (x1 && (!x0 || x0.id !== x1.id || x0.i !== x1.i)) {
      FLUX.A.s = []; if (plancheEleve) plancheEleve.vider(); viderFlux('A');
      if (!x0 || x0.id !== x1.id) SONS.ding();
    }
    const c0 = avant.correction, c1 = apres.correction;
    if (c1 && (!c0 || c0.id !== c1.id || c0.i !== c1.i || c0.ok !== c1.ok)) (c1.ok ? SONS.bravo : SONS.rate)();
  }
  if (JSON.stringify(avant.sablier) !== JSON.stringify(apres.sablier)) { if (E.role === 'maitresse' && apres.sablier) E.sablier = apres.sablier; majSablier(); }
  const sig = JSON.stringify([eleveConnecte(), maitresseConnectee(), apres.eleve, apres.exo, apres.tableauDirect, apres.correction, apres.reponse, apres.appel && apres.appel.eleve]);
  if (sig !== signatureLive) { signatureLive = sig; rafraichir(); }
}
ACTIONS.repondrePresent = el => {
  evenement('present', { eleve: E.monEleve });
  SONS.ding();
  const p = el.closest('.plein'); if (p) p.remove();
};

/* ---------------------------------------------------------------- Clavier de la tablette
   Quand le clavier s'ouvre, certains navigateurs (Firefox sur Android) ne réduisent pas la page :
   on suit la partie vraiment visible de l'écran et on y place la conversation et les fenêtres. */
(function () {
  const vv = window.visualViewport;
  if (!vv) return;
  let max = 0, largeur = 0;
  const maj = () => {
    if (Math.abs(vv.width - largeur) > 50) { largeur = vv.width; max = 0; }   /* la tablette a tourné */
    max = Math.max(max, vv.height);
    const f = document.activeElement;
    const ouvert = vv.height < max * 0.78 && !!f && /INPUT|TEXTAREA/.test(f.tagName) && !/checkbox|date/.test(f.type || '');
    document.documentElement.style.setProperty('--hv', Math.round(vv.height) + 'px');
    document.documentElement.style.setProperty('--vt', Math.round(vv.offsetTop) + 'px');
    if (ouvert !== document.body.classList.contains('clavier-ouvert')) {
      document.body.classList.toggle('clavier-ouvert', ouvert);
      if (ouvert) setTimeout(() => { defiler(); if (f && f.scrollIntoView) f.scrollIntoView({ block: 'nearest' }); }, 60);
    }
  };
  vv.addEventListener('resize', maj);
  vv.addEventListener('scroll', maj);
  document.addEventListener('focusin', () => setTimeout(maj, 350));
  document.addEventListener('focusout', () => setTimeout(maj, 350));
})();

/* ---------------------------------------------------------------- Lancement */
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return;
  envoyerAttente();
  if (E.live) envoyerVite();
  else if (E.classeId) chargerClasse(E.classeId).catch(() => {});
});
window.addEventListener('online', () => { envoyerAttente(); if (E.live) envoyerVite(); });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
demarrer();
