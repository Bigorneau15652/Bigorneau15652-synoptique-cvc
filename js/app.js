/* ============================================================
   Editeur de synoptiques CVC : interface et interactions
   ============================================================ */
(function () {
  const S = window.SYM, M = window.MODEL, P = window.PDFW;
  const NS = `http://www.w3.org/2000/svg`;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const r2 = (n) => Math.round(n * 100) / 100;
  const clone = (o) => JSON.parse(JSON.stringify(o));

  /* ---------- Etat ---------- */
  let doc = M.newDoc();
  let sel = new Set();
  let view = { x: 40, y: 40, z: 2 };
  let tool = `select`;
  let cur = { color: `#000000`, w: 0.7, dash: `solid`, arrow: `none` };
  let opts = { ortho: true, magnet: true };
  let spaceDown = false;
  let drag = null;
  let draft = null;
  let snapMark = null;
  let clip = [];
  let pasteN = 0;
  const hist = { stack: [], i: -1 };
  const FS = { handle: null, name: ``, state: `none`, last: null, busy: false, again: false };
  const hasFS = () => typeof window.showSaveFilePicker === `function` && typeof window.showOpenFilePicker === `function`;
  const el = {};
  const nodes = new Map();

  const SWATCHES = [
    [`#000000`, `Noir`], [`#1f4fd8`, `Bleu (eau froide sanitaire)`], [`#18a9e8`, `Bleu clair (eau glacée)`], [`#d6001c`, `Rouge (départ chauffage)`],
    [`#f06fa5`, `Rose (retour chauffage)`], [`#1fa63a`, `Vert (change-over)`], [`#f57c00`, `Orange (primaire)`], [`#7a4bb5`, `Violet`],
    [`#8b5a2b`, `Marron`], [`#6b7785`, `Gris`], [`#e0b400`, `Jaune`], [`#ffffff`, `Blanc`]
  ];
  const WIDTHS = [0.18, 0.25, 0.35, 0.5, 0.7, 1, 1.4, 2, 3];
  const GRIDS = [1, 2, 2.5, 5, 10, 20];

  /* ---------- Icones ---------- */
  const IC = {
    file: `<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/>`,
    sheet: `<rect x="4" y="3" width="16" height="18" rx="1"/><path d="M8 8h8M8 12h8"/>`,
    tb: `<rect x="3" y="4" width="18" height="16" rx="1"/><path d="M3 14h18M10 14v6M14 14v6"/>`,
    legend: `<rect x="4" y="4" width="16" height="16" rx="1"/><path d="M8 9h3M8 15h3M14 9h3M14 15h3"/>`,
    select: `<path d="M5 3l13 8-6 1.6L9.5 19z"/>`,
    hand: `<path d="M8 13V6.5a1.5 1.5 0 013 0V11M11 10V5a1.5 1.5 0 013 0v6M14 11V6.5a1.5 1.5 0 013 0V14c0 4-2 6-5 6-3 0-4.500-1.500-6-4l-1.500-3a1.400 1.400 0 012.500-1.200L8 13"/>`,
    line: `<path d="M4 18l5-9 6 6 5-9"/><circle cx="4" cy="18" r="1.600"/><circle cx="20" cy="6" r="1.600"/>`,
    rect: `<rect x="4" y="6" width="16" height="12" rx="1" stroke-dasharray="3 2"/>`,
    text: `<path d="M5 6V4h14v2M12 4v16M9 20h6"/>`,
    erase: `<path d="M8 20h10M5 15l8-9 6 5-6 9H9z"/>`,
    rot: `<path d="M19 12a7 7 0 11-2.200-5.100"/><path d="M19 4v4h-4"/>`,
    mir: `<path d="M12 3v18" stroke-dasharray="2 2"/><path d="M9 7L3 12l6 5zM15 7l6 5-6 5z"/>`,
    undo: `<path d="M9 8L5 12l4 4"/><path d="M5 12h9a5 5 0 010 10h-2" transform="translate(0,-4)"/>`,
    redo: `<path d="M15 8l4 4-4 4"/><path d="M19 12h-9a5 5 0 000 10h2" transform="translate(0,-4)"/>`,
    grid: `<path d="M4 4h16v16H4zM4 9.300h16M4 14.700h16M9.300 4v16M14.700 4v16"/>`,
    gdots: `<path d="M6 6h.01M12 6h.01M18 6h.01M6 12h.01M12 12h.01M18 12h.01M6 18h.01M12 18h.01M18 18h.01" stroke-width="3"/>`,
    goff: `<path d="M4 4h16v16H4zM4 9.300h16M4 14.700h16M9.300 4v16M14.700 4v16" opacity=".55"/><path d="M3 21L21 3" stroke-width="2.200"/>`,
    magnet: `<path d="M6 4v8a6 6 0 0012 0V4h-4v8a2 2 0 01-4 0V4z"/><path d="M6 8h4M14 8h4"/>`,
    ortho: `<path d="M5 19V5h14"/><path d="M5 19h6M19 5v6"/>`,
    zin: `<circle cx="11" cy="11" r="6"/><path d="M16 16l5 5M11 8v6M8 11h6"/>`,
    zout: `<circle cx="11" cy="11" r="6"/><path d="M16 16l5 5M8 11h6"/>`,
    fit: `<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/><rect x="8" y="8" width="8" height="8"/>`,
    fitd: `<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/><path d="M8 15l3-4 2 2 3-4"/>`,
    table: `<rect x="3" y="5" width="18" height="14" rx="1"/><path d="M3 10h18M3 14.500h18M9 5v14"/>`,
    star: `<path d="M12 3l2.700 5.600 6.100.9-4.400 4.300 1 6.100L12 17l-5.400 2.900 1-6.100L3.200 9.500l6.100-.9z"/>`,
    edit: `<path d="M4 20h4L19 9l-4-4L4 16z"/>`,
    list: `<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>`,
    gridv: `<rect x="4" y="4" width="7" height="7"/><rect x="13" y="4" width="7" height="7"/><rect x="4" y="13" width="7" height="7"/><rect x="13" y="13" width="7" height="7"/>`,
    fold: `<path d="M6 9l6-5 6 5M6 15l6 5 6-5"/>`,
    caret: `<path d="M2 3l3 3 3-3"/>`,
    arr: `<path d="M3 1l4 4-4 4"/>`
  };
  const icon = (n, cls) => `<svg viewBox="${n === `caret` || n === `arr` ? `0 0 10 10` : `0 0 24 24`}" class="${cls || ``}" aria-hidden="true">${IC[n] || ``}</svg>`;

  /* ============================================================
     Initialisation
     ============================================================ */
  function init() {
    el.cv = $(`#cv`); el.world = $(`#world`); el.gsheet = $(`#gsheet`); el.gobjs = $(`#gobjs`); el.gjunc = $(`#gjunc`);
    el.gtb = $(`#gtb`); el.govl = $(`#govl`); el.gridrect = $(`#gridrect`); el.gridpat = $(`#gridpat`);
    el.props = $(`#props`); el.status = $(`#status`); el.work = $(`#work`); el.modal = $(`#modal`);
    bindProps();
    loadCustomLibrary();
    buildToolbar();
    buildZoom();
    buildPalette();
    bindCanvas();
    bindKeys();
    bindFiles();
    bindTabs();
    bindPaletteToggle();
    window.addEventListener(`resize`, () => { updateView(); });
    document.addEventListener(`visibilitychange`, () => { if (document.hidden) { clearTimeout(saveT); doSave(); } });
    const saved = safeGet(`cvc_autosave`);
    if (saved) {
      try { loadDoc(JSON.parse(saved), true, true); toast(`Dernier dessin restauré depuis ce navigateur.`); restoreHandle(); } catch (e) { newDocument(true); }
    } else newDocument(true);
    renderSaveState();
  }

  function safeGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function safeSet(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }

  function loadCustomLibrary() {
    const t = safeGet(`cvc_custom_syms`);
    if (!t) return;
    try { JSON.parse(t).forEach((d) => { const k = S.clean(d); if (k) S.addCustom(k); }); } catch (e) { /* bibliotheque illisible */ }
  }
  function saveCustomLibrary() {
    safeSet(`cvc_custom_syms`, JSON.stringify(S.list.filter((d) => d.custom)));
  }

  /* ============================================================
     Documents : nouveau, historique, sauvegarde
     ============================================================ */
  function newDocument(silent) {
    doc = M.newDoc();
    M.RT.logoSrc = null; M.RT.logoJpeg = null;
    sel = new Set();
    hist.stack = []; hist.i = -1;
    commit(true);
    renderAll(); renderSheet(); fitSheet(); syncToolbar(); renderProps(); renderTabs();
    if (!silent) toast(`Nouveau dessin créé.`);
  }

  function commit(initial) {
    const json = M.snapshotJSON(doc);
    if (hist.stack[hist.i] === json) return;
    hist.stack = hist.stack.slice(0, hist.i + 1);
    hist.stack.push(json);
    if (hist.stack.length > 120) hist.stack.shift();
    hist.i = hist.stack.length - 1;
    if (!initial) scheduleSave();
    syncToolbar();
  }
  function applySnap(json) {
    const d = JSON.parse(json);
    M.flush(doc);
    const old = doc.pages.map((p) => JSON.stringify(p));
    doc.grid = d.grid; doc.seq = d.seq; doc.pages = d.pages;
    let c = Math.min(doc.cur, d.pages.length - 1);
    if (old[c] === JSON.stringify(d.pages[c])) {
      for (let i = 0; i < d.pages.length; i++) if (old[i] !== JSON.stringify(d.pages[i])) { c = i; break; }
    }
    M.activate(doc, c);
    sel = new Set(Array.from(sel).filter((id) => doc.objs.some((o) => o.id === id)));
    renderAll(); renderSheet(); updateView(); syncToolbar(); renderProps(); renderTabs();
  }
  function undo() { if (hist.i > 0) { hist.i--; applySnap(hist.stack[hist.i]); scheduleSave(); } }
  function redo() { if (hist.i < hist.stack.length - 1) { hist.i++; applySnap(hist.stack[hist.i]); scheduleSave(); } }

  /* ---------- Sauvegarde automatique : navigateur et fichier choisi ---------- */
  let saveT = null;
  function scheduleSave() {
    clearTimeout(saveT);
    saveT = setTimeout(doSave, 400);
  }
  function syncCustom() {
    const used = new Set();
    M.flush(doc);
    doc.pages.forEach((pg) => pg.objs.forEach((o) => { if (o.type === `symbol`) used.add(o.sym); }));
    doc.customSyms = S.list.filter((d) => d.custom && used.has(d.id)).map((d) => ({ id: d.id, cat: d.cat, name: d.name, kw: d.kw, shapes: d.shapes, ports: d.ports, custom: true }));
  }
  function doSave() {
    syncCustom();
    if (!safeSet(`cvc_autosave`, M.fullJSON(doc)) && !doSave.warned) {
      doSave.warned = true;
      if (!FS.handle) toast(`Sauvegarde automatique du navigateur impossible (dessin trop volumineux). Choisissez un fichier d'enregistrement.`);
    }
    if (FS.handle && FS.state !== `reconnect`) writeFile();
  }

  function idb() {
    return new Promise((res, rej) => {
      const r = indexedDB.open(`cvc`, 1);
      r.onupgradeneeded = () => r.result.createObjectStore(`kv`);
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
  }
  async function idbSet(k, v) {
    try { const db = await idb(); await new Promise((res, rej) => { const t = db.transaction(`kv`, `readwrite`); if (v === null) t.objectStore(`kv`).delete(k); else t.objectStore(`kv`).put(v, k); t.oncomplete = res; t.onerror = () => rej(t.error); }); } catch (e) { /* stockage indisponible */ }
  }
  async function idbGet(k) {
    try { const db = await idb(); return await new Promise((res, rej) => { const q = db.transaction(`kv`).objectStore(`kv`).get(k); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); }); } catch (e) { return null; }
  }

  async function writeFile() {
    if (!FS.handle) return;
    if (FS.busy) { FS.again = true; return; }
    FS.busy = true; renderSaveState();
    try {
      syncCustom();
      const w = await FS.handle.createWritable();
      await w.write(M.fullJSON(doc));
      await w.close();
      FS.state = `ok`; FS.last = new Date();
    } catch (e) {
      FS.state = e && e.name === `NotAllowedError` ? `reconnect` : `error`;
    }
    FS.busy = false; renderSaveState();
    if (FS.again) { FS.again = false; writeFile(); }
  }
  function linkFile(h) {
    FS.handle = h; FS.name = h.name; FS.state = `ok`;
    safeSet(`cvc_file`, h.name); idbSet(`handle`, h);
    renderSaveState();
  }
  function clearFile() {
    FS.handle = null; FS.name = ``; FS.state = `none`;
    try { localStorage.removeItem(`cvc_file`); } catch (e) { /* ignore */ }
    idbSet(`handle`, null);
    renderSaveState();
  }
  async function restoreHandle() {
    if (!hasFS()) return;
    const h = await idbGet(`handle`);
    if (!h || safeGet(`cvc_file`) !== h.name) return;
    FS.handle = h; FS.name = h.name; FS.state = `reconnect`;
    try { if ((await h.queryPermission({ mode: `readwrite` })) === `granted`) FS.state = `ok`; } catch (e) { /* ignore */ }
    renderSaveState();
  }
  async function chooseFile() {
    if (!hasFS()) { saveFile(); return false; }
    try {
      const h = await window.showSaveFilePicker({ suggestedName: baseName() + `.synoptique.json`, types: [{ description: `Synoptique CVC`, accept: { [`application/json`]: [`.json`] } }] });
      linkFile(h);
      await writeFile();
      toast(`Enregistrement automatique actif : ` + h.name);
      return true;
    } catch (e) {
      if (e && e.name !== `AbortError`) toast(`Impossible de créer le fichier : ` + e.message);
      else toast(`Aucun fichier choisi. Le dessin reste sauvegardé dans le navigateur. Cliquez sur l'indicateur en bas pour choisir un fichier.`);
      return false;
    }
  }
  async function reconnectFile() {
    try {
      const r = await FS.handle.requestPermission({ mode: `readwrite` });
      if (r === `granted`) { FS.state = `ok`; await writeFile(); toast(`Enregistrement automatique réactivé : ` + FS.name); }
      else toast(`Autorisation refusée : le fichier ne sera pas mis à jour.`);
    } catch (e) { toast(`Reconnexion impossible : ` + e.message); }
    renderSaveState();
  }
  function saveCmd() {
    if (FS.handle && FS.state === `reconnect`) return reconnectFile();
    if (FS.handle) { clearTimeout(saveT); doSave(); toast(`Fichier enregistré : ` + FS.name); return; }
    if (hasFS()) return chooseFile();
    saveFile();
  }
  function renderSaveState() {
    const b = $(`#savestate`); if (!b) return;
    let txt, cls = ``;
    if (!hasFS()) { txt = `Sauvegarde dans le navigateur (Ctrl+S : télécharger le fichier)`; cls = `warn`; }
    else if (!FS.handle) { txt = `Aucun fichier lié : cliquer pour choisir où enregistrer`; cls = `warn`; }
    else if (FS.state === `reconnect`) { txt = `Cliquer pour reconnecter : ` + FS.name; cls = `warn`; }
    else if (FS.state === `error`) { txt = `Erreur d'enregistrement : cliquer pour réessayer`; cls = `err`; }
    else if (FS.busy) { txt = `Enregistrement…`; }
    else { txt = `Enregistré : ` + FS.name + (FS.last ? ` à ` + FS.last.toLocaleTimeString(`fr-FR`) : ``); cls = `ok`; }
    b.textContent = txt; b.className = cls;
  }
  async function openFile() {
    closeMenu();
    if (!hasFS()) return $(`#fileOpen`).click();
    try {
      const hs = await window.showOpenFilePicker({ types: [{ description: `Synoptique CVC`, accept: { [`application/json`]: [`.json`] } }], multiple: false });
      const h = hs[0];
      const f = await h.getFile();
      loadDoc(JSON.parse(await f.text()));
      let ok = false;
      try { ok = (await h.requestPermission({ mode: `readwrite` })) === `granted`; } catch (e) { ok = false; }
      if (ok) { linkFile(h); toast(`Fichier chargé. Enregistrement automatique actif : ` + h.name); }
      else toast(`Fichier chargé, mais sans autorisation d'écriture : les modifications ne seront pas enregistrées dans ce fichier.`);
    } catch (e) { if (e && e.name !== `AbortError`) toast(`Ouverture impossible : ` + e.message); }
  }
  async function newProject() {
    if (!confirm(`Créer un nouveau dessin ? Le dessin actuel reste dans son fichier s'il est lié, sinon il sera perdu.`)) return;
    clearFile();
    newDocument(true);
    doSave();
    if (hasFS()) { toast(`Nouveau dessin. Choisissez où l'enregistrer.`); await chooseFile(); }
    else toast(`Nouveau dessin créé.`);
  }

  /* Normalise une feuille lue dans un fichier */
  function normPage(p) {
    const b = M.newPage((p && p.name) || `Feuille 1`);
    return {
      name: (p && p.name) || b.name,
      sheet: Object.assign(b.sheet, (p && p.sheet) || {}),
      tb: { show: p && p.tb && p.tb.show !== undefined ? p.tb.show : true, f: Object.assign(b.tb.f, (p && p.tb && p.tb.f) || {}) },
      objs: Array.isArray(p && p.objs) ? p.objs : []
    };
  }
  function loadDoc(d, silent, keepFile) {
    if (!d || (!Array.isArray(d.objs) && !Array.isArray(d.pages))) throw new Error(`Fichier non reconnu`);
    const base = M.newDoc();
    let pages, logo = d.logo || null;
    if (Array.isArray(d.pages) && d.pages.length) pages = d.pages.map(normPage);
    else { pages = [normPage({ name: `Feuille 1`, sheet: d.sheet, tb: d.tb, objs: d.objs })]; if (d.tb && d.tb.logo) logo = d.tb.logo; }
    doc = base;
    doc.grid = Object.assign(base.grid, d.grid || {});
    doc.logo = logo; doc.pages = pages;
    doc.customSyms = Array.isArray(d.customSyms) ? d.customSyms : [];
    doc.customSyms = doc.customSyms.map((c) => S.clean(c)).filter(Boolean);
    doc.customSyms.forEach((c) => { if (!S.byId[c.id]) S.addCustom(c); });
    let mx = 0;
    pages.forEach((pg) => pg.objs.forEach((o) => { mx = Math.max(mx, parseInt(String(o.id).replace(/\D/g, ``), 10) || 0); }));
    doc.seq = Math.max(parseInt(d.seq, 10) || 1, mx + 1);
    M.activate(doc, Math.max(0, Math.min(parseInt(d.cur, 10) || 0, pages.length - 1)));
    M.RT.logoSrc = null; M.RT.logoJpeg = null;
    if (!keepFile) clearFile();
    sel = new Set();
    hist.stack = []; hist.i = -1;
    commit(true);
    renderAll(); renderSheet(); fitSheet(); syncToolbar(); renderProps(); refreshPalette(); renderTabs();
    if (!silent) toast(`Fichier chargé.`);
  }

  function download(blob, name) {
    const a = document.createElement(`a`);
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  const baseName = () => (doc.tb.f.titre || doc.tb.f.operation || `synoptique-cvc`).replace(/[^\wÀ-ſ -]+/g, ``).trim().replace(/\s+/g, `_`).slice(0, 60) || `synoptique-cvc`;

  function saveFile() {
    syncCustom();
    download(new Blob([M.fullJSON(doc)], { type: `application/json` }), baseName() + `.synoptique.json`);
    safeSet(`cvc_autosave`, M.fullJSON(doc));
    toast(`Fichier enregistré dans vos téléchargements.`);
  }
  async function exportPdf(scope) {
    try {
      toast(`Création du PDF…`);
      download(await M.exportPdfBlob(doc, scope || `all`), baseName() + `.pdf`);
      toast(scope === `current` ? `PDF vectoriel de la feuille exporté.` : `PDF vectoriel exporté (` + doc.pages.length + ` feuille(s)).`);
    } catch (e) { toast(`Échec de l'export PDF : ` + e.message); }
  }
  function exportSvg() { download(new Blob([M.exportSvgString(doc)], { type: `image/svg+xml` }), baseName() + `.svg`); toast(`SVG exporté.`); }
  async function exportPng() {
    try { toast(`Création du PNG…`); download(await M.exportPngBlob(doc, 200), baseName() + `.png`); toast(`PNG exporté (200 dpi).`); } catch (e) { toast(`Échec de l'export PNG : ` + e.message); }
  }

  /* ============================================================
     Barre d outils
     ============================================================ */
  const TOOLS = [[`select`, `Sélection (V)`], [`hand`, `Main : déplacer la vue (H)`], [`line`, `Trait : ligne brisée (L)`], [`rect`, `Cadre / zone (B)`], [`text`, `Texte (T)`], [`erase`, `Gomme : supprime l'élément cliqué (E)`]];

  function buildToolbar() {
    const tb = $(`#topbar`);
    const btn = (id, ic, title, label) => `<button class="tb" data-act="${id}" title="${title}" aria-label="${title}">${icon(ic)}${label ? `<span>${label}</span>` : ``}</button>`;
    const menu = (id, ic, title) => `<button class="tb" data-menu="${id}" title="${title}" aria-label="${title}">${icon(ic)}${icon(`caret`, `caret`)}</button>`;
    const split = (act, mid, ic, title, mtitle) => `<span class="split"><button class="tb" data-act="${act}" title="${title}" aria-label="${title}">${icon(ic)}</button><button class="tb tbc" data-menu="${mid}" title="${mtitle}" aria-label="${mtitle}">${icon(`caret`, `caret`)}</button></span>`;
    tb.innerHTML = [
      menu(`file`, `file`, `Fichier : ouvrir, enregistrer, exporter`),
      menu(`sheet`, `sheet`, `Format et orientation de la feuille`),
      split(`titleblock`, `mtb`, `tb`, `Afficher ou masquer le cartouche`, `Options du cartouche`),
      split(`legend`, `mleg`, `legend`, `Afficher ou masquer la légende`, `Options de la légende`),
      split(`table`, `mtab`, `table`, `Afficher ou masquer le tableau récapitulatif`, `Options du tableau`),
      `<i class="sep"></i>`,
      TOOLS.map((t) => `<button class="tb" data-tool="${t[0]}" title="${t[1]}" aria-label="${t[1]}">${icon(t[0])}</button>`).join(``),
      `<i class="sep"></i>`,
      btn(`rotate`, `rot`, `Rotation de 90° (R)`), btn(`mirror`, `mir`, `Miroir horizontal (M)`),
      `<i class="sep"></i>`,
      btn(`undo`, `undo`, `Annuler (Ctrl+Z)`), btn(`redo`, `redo`, `Rétablir (Ctrl+Y)`),
      `<i class="sep"></i>`,
      `<button class="tb" data-menu="color" title="Couleur du trait" aria-label="Couleur du trait"><i class="swatch-btn" id="swc"></i>${icon(`caret`, `caret`)}</button>`,
      `<select id="selW" title="Épaisseur du trait (mm)" aria-label="Épaisseur du trait">${WIDTHS.map((w) => `<option value="${w}">${w} mm</option>`).join(``)}</select>`,
      `<select id="selD" title="Style du trait" aria-label="Style du trait"><option value="solid">Continu</option><option value="dash">Tirets</option><option value="dot">Pointillé</option><option value="dashdot">Tiret-point</option></select>`,
      `<select id="selA" title="Flèche de sens d'écoulement" aria-label="Flèche"><option value="none">Sans flèche</option><option value="end">Flèche à la fin</option><option value="start">Flèche au début</option><option value="both">Deux flèches</option><option value="mid">Flèche au milieu</option></select>`,
      `<i class="sep"></i>`,
      `<span class="split"><button class="tb" data-act="gridcycle" id="btnGrid" title="Grille : un clic change entre grille, points et masquée"></button><button class="tb tbc" data-menu="grid" title="Réglages de la grille" aria-label="Réglages de la grille">${icon(`caret`, `caret`)}</button></span>`,
      `<input type="range" id="gridop" min="10" max="100" step="5" title="Intensité de la grille ou des points" aria-label="Intensité de la grille">`,
      btn(`snapgrid`, `magnet`, `Aimanter à la grille`),
      btn(`magnet`, `rect`, `Aimanter aux points de raccordement`),
      btn(`ortho`, `ortho`, `Traits orthogonaux (Maj pour inverser)`)
    ].join(``);
    $(`[data-act=magnet]`).innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3.500"/><path d="M12 3v4M12 17v4M3 12h4M17 12h4"/></svg>`;

    tb.addEventListener(`click`, (e) => {
      const t = e.target.closest(`[data-tool]`);
      if (t) return setTool(t.dataset.tool);
      const m = e.target.closest(`[data-menu]`);
      if (m) return openMenu(m);
      const a = e.target.closest(`[data-act]`);
      if (a) return act(a.dataset.act);
    });
    $(`#selW`).addEventListener(`change`, (e) => styleChange({ w: parseFloat(e.target.value) }));
    $(`#selD`).addEventListener(`change`, (e) => styleChange({ dash: e.target.value }));
    $(`#selA`).addEventListener(`change`, (e) => styleChange({ arrow: e.target.value }));
    $(`#gridop`).addEventListener(`input`, (e) => { doc.grid.opacity = parseInt(e.target.value, 10) / 100; updateGrid(); });
    $(`#gridop`).addEventListener(`change`, () => commit());
    document.addEventListener(`pointerdown`, (e) => { if (!e.target.closest(`.pop`) && !e.target.closest(`[data-menu]`)) closeMenu(); }, true);
  }

  function act(id) {
    closeMenu();
    if (id === `undo`) undo();
    else if (id === `redo`) redo();
    else if (id === `rotate`) rotateSel(90);
    else if (id === `mirror`) mirrorSel();
    else if (id === `titleblock`) { doc.tb.show = !doc.tb.show; commit(); renderSheet(); syncToolbar(); }
    else if (id === `tbedit`) { if (!doc.tb.show) { doc.tb.show = true; commit(); renderSheet(); syncToolbar(); } openTitleBlock(); }
    else if (id === `legend`) toggleLegend();
    else if (id === `table`) toggleTable();
    else if (id === `legedit`) editObjOf(`legend`);
    else if (id === `legdel`) deleteObjOf(`legend`);
    else if (id === `tabedit`) editObjOf(`table`);
    else if (id === `tabdel`) deleteObjOf(`table`);
    else if (id === `gridcycle`) cycleGrid();
    else if (id === `snapgrid`) { doc.grid.snap = !doc.grid.snap; commit(); syncToolbar(); }
    else if (id === `magnet`) { opts.magnet = !opts.magnet; syncToolbar(); }
    else if (id === `ortho`) { opts.ortho = !opts.ortho; syncToolbar(); }
    else if (id === `new`) newProject();
    else if (id === `open`) openFile();
    else if (id === `save`) saveCmd();
    else if (id === `saveas`) chooseFile();
    else if (id === `download`) saveFile();
    else if (id === `pdf`) exportPdf(`all`);
    else if (id === `pdf1`) exportPdf(`current`);
    else if (id === `svg`) exportSvg();
    else if (id === `png`) exportPng();
    else if (id === `importsvg`) $(`#fileSvg`).click();
  }

  function setTool(t) {
    if (draft) finishDraft();
    tool = t; closeMenu();
    el.cv.classList.toggle(`hand`, t === `hand`);
    el.cv.classList.toggle(`cross`, t === `line` || t === `rect` || t === `text`);
    el.cv.classList.toggle(`erase`, t === `erase`);
    if (t === `line`) toast(`Trait : clic pour chaque point. Double-clic, clic droit ou Entrée pour terminer. Maj inverse le mode orthogonal.`);
    syncToolbar(); renderOverlay(); renderProps();
  }

  function syncToolbar() {
    $$(`[data-tool]`).forEach((b) => b.classList.toggle(`on`, b.dataset.tool === tool));
    const set = (id, on) => { const b = $(`[data-act=${id}]`); if (b) b.classList.toggle(`on`, on); };
    set(`snapgrid`, doc.grid.snap); set(`magnet`, opts.magnet); set(`ortho`, opts.ortho);
    set(`titleblock`, doc.tb.show);
    const lg = doc.objs.find((o) => o.type === `legend`), tbl = doc.objs.find((o) => o.type === `table`);
    set(`legend`, !!lg && !lg.off); set(`table`, !!tbl && !tbl.off);
    const gm = gridMode(), gb = $(`#btnGrid`);
    if (gb) {
      gb.innerHTML = icon(gm === `squares` ? `grid` : (gm === `dots` ? `gdots` : `goff`));
      gb.classList.toggle(`on`, gm !== `off`);
    }
    const go = $(`#gridop`);
    if (go) { go.disabled = gm === `off`; if (document.activeElement !== go) go.value = String(Math.round((doc.grid.opacity === undefined ? 0.8 : doc.grid.opacity) * 100)); }
    const u = $(`[data-act=undo]`), r = $(`[data-act=redo]`);
    if (u) u.disabled = hist.i <= 0;
    if (r) r.disabled = hist.i >= hist.stack.length - 1;
    const first = firstSel();
    const c = first && first.color ? first.color : cur.color;
    $(`#swc`).style.background = c;
    const src = first && first.type === `line` ? first : cur;
    $(`#selW`).value = String(first && first.w ? first.w : cur.w);
    if (!Array.from($(`#selW`).options).some((o) => parseFloat(o.value) === parseFloat($(`#selW`).value))) {
      const o = document.createElement(`option`); o.value = $(`#selW`).value; o.textContent = $(`#selW`).value + ` mm`; $(`#selW`).appendChild(o); $(`#selW`).value = o.value;
    }
    $(`#selD`).value = (first && first.dash) || cur.dash || `solid`;
    $(`#selA`).value = (src.arrow) || `none`;
    const zv = $(`#zoomctl .zv`); if (zv) zv.textContent = Math.round(view.z / 3.7795 * 100) + ` %`;
  }
  const firstSel = () => { for (const id of sel) { const o = byId(id); if (o) return o; } return null; };
  const byId = (id) => doc.objs.find((o) => o.id === id);

  /* ---------- Menus deroulants ---------- */
  let pop = null;
  function closeMenu() { if (pop) { pop.remove(); pop = null; } }
  function openMenu(btnEl) {
    const id = btnEl.dataset.menu;
    if (pop && pop.dataset.id === id) return closeMenu();
    closeMenu();
    pop = document.createElement(`div`);
    pop.className = `pop`; pop.dataset.id = id;
    const mi = (a, label, hint) => `<button class="menu-item" data-act="${a}">${label}${hint ? `<small>${hint}</small>` : ``}</button>`;
    if (id === `file`) {
      const multi = doc.pages.length > 1;
      pop.innerHTML = mi(`new`, `Nouveau dessin…`) + mi(`open`, `Ouvrir un fichier…`, `Ctrl+O`) + mi(`save`, `Enregistrer`, `Ctrl+S`) +
        (hasFS() ? mi(`saveas`, `Enregistrer sous…`) : ``) + mi(`download`, `Télécharger une copie`) + `<hr>` +
        mi(`pdf`, multi ? `Exporter en PDF (toutes les feuilles)` : `Exporter en PDF (vectoriel)`) + (multi ? mi(`pdf1`, `Exporter en PDF (feuille courante)`) : ``) +
        mi(`svg`, `Exporter en SVG (feuille courante)`) + mi(`png`, `Exporter en PNG (feuille courante)`) + `<hr>` + mi(`importsvg`, `Importer un picto SVG…`);
      pop.addEventListener(`click`, (e) => { const a = e.target.closest(`[data-act]`); if (a) act(a.dataset.act); });
    } else if (id === `mtb` || id === `mleg` || id === `mtab`) {
      const ex = id === `mleg` ? doc.objs.find((o) => o.type === `legend`) : (id === `mtab` ? doc.objs.find((o) => o.type === `table`) : null);
      pop.innerHTML = id === `mtb` ? mi(`tbedit`, `Modifier le cartouche…`)
        : (id === `mleg` ? mi(`legedit`, ex ? `Modifier la légende` : `Créer la légende`) + (ex ? mi(`legdel`, `Supprimer la légende`) : ``)
          : mi(`tabedit`, ex ? `Modifier le tableau` : `Créer le tableau`) + (ex ? mi(`tabdel`, `Supprimer le tableau`) : ``));
      pop.addEventListener(`click`, (e) => { const a = e.target.closest(`[data-act]`); if (a) act(a.dataset.act); });
    } else if (id === `sheet`) buildSheetPop();
    else if (id === `grid`) buildGridPop();
    else if (id === `color`) buildColorPop();
    document.body.appendChild(pop);
    const r = btnEl.getBoundingClientRect();
    pop.style.top = (r.bottom + 6) + `px`;
    pop.style.left = Math.max(8, Math.min(r.left, window.innerWidth - pop.offsetWidth - 8)) + `px`;
  }

  function buildSheetPop() {
    const s = doc.sheet;
    pop.innerHTML = `<h4>Feuille</h4>
      <label class="row"><span>Format</span><select data-k="format">${Object.keys(M.FORMATS).map((f) => `<option value="${f}"${s.format === f ? ` selected` : ``}>${f}</option>`).join(``)}<option value="custom"${s.format === `custom` ? ` selected` : ``}>Personnalisé</option></select></label>
      <label class="row"><span>Orientation</span><select data-k="orient"><option value="landscape"${s.orient === `landscape` ? ` selected` : ``}>Paysage</option><option value="portrait"${s.orient === `portrait` ? ` selected` : ``}>Portrait</option></select></label>
      <div data-custom ${s.format === `custom` ? `` : `hidden`}>
        <label class="row"><span>Petit côté (mm)</span><input type="number" data-k="cw" min="50" max="3000" value="${s.cw}"></label>
        <label class="row"><span>Grand côté (mm)</span><input type="number" data-k="ch" min="50" max="3000" value="${s.ch}"></label>
      </div>
      <label class="row"><span>Marge du cadre (mm)</span><input type="number" data-k="margin" min="0" max="50" step="1" value="${s.margin}"></label>
      <label class="row"><span>Afficher le cadre</span><input type="checkbox" data-k="frame"${s.frame ? ` checked` : ``}></label>`;
    pop.addEventListener(`change`, (e) => {
      const k = e.target.dataset.k; if (!k) return;
      const v = e.target.type === `checkbox` ? e.target.checked : (e.target.type === `number` ? parseFloat(e.target.value) || 0 : e.target.value);
      doc.sheet[k] = v;
      if (k === `format`) $(`[data-custom]`, pop).hidden = v !== `custom`;
      commit(); renderSheet(); renderAll(); fitSheet();
    });
  }
  function gridMode() { const g = doc.grid; return !g.show ? `off` : (g.style === `squares` ? `squares` : `dots`); }
  function cycleGrid() {
    const g = doc.grid, m = gridMode();
    if (m === `squares`) { g.show = true; g.style = `dots`; }
    else if (m === `dots`) { g.show = false; }
    else { g.show = true; g.style = `squares`; }
    updateGrid(); commit(); syncToolbar();
    toast(`Grille : ` + (gridMode() === `squares` ? `quadrillage` : (gridMode() === `dots` ? `points` : `masquée`)) + `.`);
  }
  function buildGridPop() {
    const g = doc.grid;
    pop.innerHTML = `<h4>Grille</h4>
      <label class="row"><span>Afficher</span><input type="checkbox" data-k="show"${g.show ? ` checked` : ``}></label>
      <label class="row"><span>Aimanter</span><input type="checkbox" data-k="snap"${g.snap ? ` checked` : ``}></label>
      <label class="row"><span>Pas (mm)</span><select data-k="size">${GRIDS.map((v) => `<option value="${v}"${g.size === v ? ` selected` : ``}>${v}</option>`).join(``)}</select></label>
      <label class="row"><span>Affichage</span><select data-k="style"><option value="dots"${g.style === `dots` ? ` selected` : ``}>Points</option><option value="squares"${g.style === `squares` ? ` selected` : ``}>Carrés</option></select></label>
      <label class="row"><span>Couleur</span><input type="color" data-k="color" value="${g.color}"></label>`;
    pop.addEventListener(`input`, (e) => {
      const k = e.target.dataset.k; if (!k) return;
      g[k] = e.target.type === `checkbox` ? e.target.checked : (k === `size` ? parseFloat(e.target.value) : e.target.value);
      updateGrid(); syncToolbar();
    });
    pop.addEventListener(`change`, () => commit());
  }
  function buildColorPop() {
    const first = firstSel();
    const col = (first && first.color) || cur.color;
    pop.innerHTML = `<h4>Couleur</h4><div class="swatches">${SWATCHES.map((s) => `<button style="background:${s[0]}" data-c="${s[0]}" title="${s[1]}" class="${s[0] === col ? `sel` : ``}" aria-label="${s[1]}"></button>`).join(``)}</div>
      <label class="row"><span>Autre couleur</span><input type="color" id="pcol" value="${col}"></label>`;
    pop.addEventListener(`click`, (e) => { const b = e.target.closest(`[data-c]`); if (b) { styleChange({ color: b.dataset.c }); closeMenu(); } });
    pop.addEventListener(`input`, (e) => { if (e.target.id === `pcol`) styleChange({ color: e.target.value }, true); });
    pop.addEventListener(`change`, (e) => { if (e.target.id === `pcol`) commit(); });
  }

  /* Applique un reglage de style : valeur par defaut et selection courante */
  function styleChange(ch, live) {
    Object.assign(cur, ch.color ? { color: ch.color } : {}, ch.w ? { w: ch.w } : {}, ch.dash ? { dash: ch.dash } : {}, ch.arrow ? { arrow: ch.arrow } : {});
    const ids = [];
    for (const id of sel) {
      const o = byId(id); if (!o) continue;
      if (ch.color && o.type !== `legend`) { o.color = ch.color; if (o.type === `text`) o.color = ch.color; ids.push(id); }
      if (ch.w) { if (o.type === `line` || o.type === `rect`) { o.w = ch.w; ids.push(id); } else if (o.type === `symbol`) { o.lw = Math.min(ch.w, 1.2); ids.push(id); } }
      if (ch.dash && (o.type === `line` || o.type === `rect`)) { o.dash = ch.dash; ids.push(id); }
      if (ch.arrow && o.type === `line`) { o.arrow = ch.arrow; ids.push(id); }
    }
    if (ids.length) renderIds(ids);
    if (!live) { if (ids.length) commit(); renderProps(); }
    syncToolbar();
  }

  /* ============================================================
     Zoom et vue
     ============================================================ */
  function buildZoom() {
    const z = $(`#zoomctl`);
    z.innerHTML = `<button class="tb" data-z="out" title="Dézoomer" aria-label="Dézoomer">${icon(`zout`)}</button><span class="zv">100 %</span>
      <button class="tb" data-z="in" title="Zoomer" aria-label="Zoomer">${icon(`zin`)}</button>
      <button class="tb" data-z="sheet" title="Recentrer : afficher toute la feuille" aria-label="Recentrer sur la feuille">${icon(`fit`)}</button>
      <button class="tb" data-z="draw" title="Ajuster au dessin" aria-label="Ajuster au dessin">${icon(`fitd`)}</button>`;
    z.addEventListener(`click`, (e) => {
      const b = e.target.closest(`[data-z]`); if (!b) return;
      const a = b.dataset.z;
      if (a === `in`) zoomAt(workW() / 2, workH() / 2, 1.25);
      else if (a === `out`) zoomAt(workW() / 2, workH() / 2, 0.8);
      else if (a === `sheet`) fitSheet();
      else fitDrawing();
    });
  }
  const workW = () => el.cv.clientWidth, workH = () => el.cv.clientHeight;
  let viewRaf = 0;
  function updateView() {
    el.world.setAttribute(`transform`, `translate(${r2(view.x)} ${r2(view.y)}) scale(${view.z})`);
    if (viewRaf) return;
    viewRaf = requestAnimationFrame(() => { viewRaf = 0; updateGrid(); renderOverlay(); syncToolbar(); });
  }
  function zoomAt(px, py, f) {
    const nz = Math.max(0.05, Math.min(80, view.z * f));
    f = nz / view.z;
    view.x = px - (px - view.x) * f; view.y = py - (py - view.y) * f; view.z = nz;
    updateView();
  }
  function fitBox(x0, y0, x1, y1) {
    const w = Math.max(x1 - x0, 1), h = Math.max(y1 - y0, 1);
    view.z = Math.max(0.05, Math.min(80, Math.min((workW() - 60) / w, (workH() - 60) / h)));
    view.x = (workW() - w * view.z) / 2 - x0 * view.z;
    view.y = (workH() - h * view.z) / 2 - y0 * view.z;
    updateView();
  }
  function fitSheet() { const [w, h] = M.sheetSize(doc); fitBox(0, 0, w, h); }
  function fitDrawing() {
    if (!doc.objs.length) return fitSheet();
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const o of doc.objs) { const b = M.bboxObj(o, doc); x0 = Math.min(x0, b[0]); y0 = Math.min(y0, b[1]); x1 = Math.max(x1, b[2]); y1 = Math.max(y1, b[3]); }
    fitBox(x0 - 10, y0 - 10, x1 + 10, y1 + 10);
  }
  function toWorld(cx, cy) {
    const r = el.cv.getBoundingClientRect();
    return [(cx - r.left - view.x) / view.z, (cy - r.top - view.y) / view.z];
  }

  function updateGrid() {
    const g = doc.grid, [pw, ph] = M.sheetSize(doc);
    el.gridrect.setAttribute(`width`, pw); el.gridrect.setAttribute(`height`, ph);
    const visible = g.show && g.size * view.z >= 5;
    el.gridrect.style.display = visible ? `` : `none`;
    el.gridrect.style.opacity = g.opacity === undefined ? 0.8 : g.opacity;
    const key = g.size + g.style + g.color + Math.round(view.z * 100);
    if (key === updateGrid.key) return;
    updateGrid.key = key;
    el.gridpat.setAttribute(`width`, g.size); el.gridpat.setAttribute(`height`, g.size);
    if (g.style === `squares`) {
      el.gridpat.innerHTML = `<path d="M${g.size} 0H0V${g.size}" fill="none" stroke="${g.color}" stroke-width="${r2(1 / view.z * 100) / 100}"/>`;
    } else {
      el.gridpat.innerHTML = `<circle cx="0" cy="0" r="${r2(1.3 / view.z * 100) / 100}" fill="${g.color}"/><circle cx="${g.size}" cy="0" r="${r2(1.3 / view.z * 100) / 100}" fill="${g.color}"/><circle cx="0" cy="${g.size}" r="${r2(1.3 / view.z * 100) / 100}" fill="${g.color}"/><circle cx="${g.size}" cy="${g.size}" r="${r2(1.3 / view.z * 100) / 100}" fill="${g.color}"/>`;
    }
  }

  /* ============================================================
     Rendu
     ============================================================ */
  function objMarkup(o) { return `<g data-id="${o.id}" class="obj">${M.shapesSvg(M.objShapes(o, doc, { edit: true }))}</g>`; }
  function makeNode(markup) {
    const t = document.createElementNS(NS, `g`);
    t.innerHTML = markup;
    return t.firstChild;
  }
  function renderAll() {
    el.gobjs.innerHTML = doc.objs.map(objMarkup).join(``);
    nodes.clear();
    for (const n of el.gobjs.children) nodes.set(n.dataset.id, n);
    el.gjunc.style.display = ``;
    renderJunctions(); renderOverlay();
  }
  function renderIds(ids) {
    const done = new Set();
    for (const id of ids) {
      if (done.has(id)) continue; done.add(id);
      const o = byId(id), old = nodes.get(id);
      if (!o) { if (old) { old.remove(); nodes.delete(id); } continue; }
      const n = makeNode(objMarkup(o));
      if (old) old.replaceWith(n); else el.gobjs.appendChild(n);
      nodes.set(id, n);
    }
    if (doc.objs.some((o) => o.type === `legend` || o.type === `table`) && !(drag && drag.fast)) refreshLegends();
    renderOverlay();
  }
  function refreshLegends() {
    for (const o of doc.objs) if (o.type === `legend` || o.type === `table`) {
      const old = nodes.get(o.id), n = makeNode(objMarkup(o));
      if (old) old.replaceWith(n); nodes.set(o.id, n);
    }
  }
  function renderJunctions() { el.gjunc.innerHTML = M.shapesSvg(M.junctionShapes(doc)); }
  function renderSheet() {
    el.gsheet.innerHTML = M.shapesSvg(M.sheetShapes(doc));
    el.gtb.innerHTML = `<g data-tb="1">${M.shapesSvg(M.tbShapes(doc, true))}<path class="hit" d="${S.cmdsToD(M.rectCmds(M.tbLayout(doc).x0, M.tbLayout(doc).y0, M.tbLayout(doc).W, M.tbLayout(doc).H))}"/></g>`;
    el.gtb.style.display = doc.tb.show ? `` : `none`;
    updateGrid();
  }

  /* ---------- Surcouche : selection, poignees, aides ---------- */
  function renderOverlay() {
    const z = view.z, h = 4.5 / z;
    let s = ``;
    if (tool === `line` || (drag && drag.kind === `moveSel`)) {
      for (const o of doc.objs) if (o.type === `symbol`) {
        const d = S.byId[o.sym]; if (!d) continue;
        d.ports.forEach((_, i) => { const p = M.portWorld(o, i); s += `<circle class="port" cx="${r2(p[0])}" cy="${r2(p[1])}" r="${3.5 / z}"/>`; });
      }
    }
    for (const id of sel) {
      const o = byId(id); if (!o) continue;
      const b = M.bboxObj(o, doc), pad = 1.2;
      if (o.type === `text`) {
        const t = M.textInfo(o), af = o.align === `middle` ? 0.5 : (o.align === `end` ? 1 : 0);
        s += `<rect class="selbox" x="${r2(o.x - t.w * af - pad)}" y="${r2(o.y - pad)}" width="${r2(t.w + 2 * pad)}" height="${r2(t.h + 2 * pad)}" transform="rotate(${o.rot || 0} ${o.x} ${o.y})"/>`;
      } else s += `<rect class="selbox" x="${b[0] - pad}" y="${b[1] - pad}" width="${b[2] - b[0] + 2 * pad}" height="${b[3] - b[1] + 2 * pad}"/>`;
      if (sel.size === 1 && tool === `select`) {
        if (o.type === `line`) o.pts.forEach((p, i) => { s += `<rect class="hnd" data-h="v${i}" x="${p[0] - h}" y="${p[1] - h}" width="${2 * h}" height="${2 * h}"/>`; });
        if (o.type === `symbol` || o.type === `text`) {
          const A = M.rotAnchor(o), g = 20 / z, hx = A.bx + A.ux * g, hy = A.by + A.uy * g;
          s += `<line class="rotln" x1="${r2(A.bx)}" y1="${r2(A.by)}" x2="${r2(hx)}" y2="${r2(hy)}"/>` +
            `<g class="rot" data-h="rot" transform="translate(${r2(hx)} ${r2(hy)}) scale(${r2(1.25 / z * 1000) / 1000})"><title>Rotation : attrapez et tournez (Alt : angle libre)</title><circle r="11"/><path d="M-4.300 -2.500A5 5 0 1 0 4.300 -2.500"/><path class="hd" d="M6.400 -3.700L2.200 -1.300L2.800 -5.100Z"/></g>`;
        }
        if (o.type === `rect`) [[o.x, o.y, `nw`], [o.x + o.rw, o.y, `ne`], [o.x + o.rw, o.y + o.rh, `se`], [o.x, o.y + o.rh, `sw`]].forEach((c) => { s += `<rect class="hnd" data-h="${c[2]}" x="${c[0] - h}" y="${c[1] - h}" width="${2 * h}" height="${2 * h}"/>`; });
      }
    }
    if (draft) {
      const pts = draft.pts.concat(draft.cursor ? [draft.cursor] : []);
      s += `<path class="draft" d="${pts.map((p, i) => (i ? `L` : `M`) + r2(p[0]) + ` ` + r2(p[1])).join(``)}" stroke="${cur.color}" stroke-width="${cur.w}" ${M.dashArr(cur.dash, cur.w) ? `stroke-dasharray="${M.dashArr(cur.dash, cur.w).join(` `)}"` : ``}/>`;
    }
    if (drag && drag.kind === `band`) {
      const b = drag.rect; s += `<rect class="band" x="${b[0]}" y="${b[1]}" width="${b[2] - b[0]}" height="${b[3] - b[1]}"/>`;
    }
    if (drag && drag.kind === `newrect`) {
      const b = drag.rect; s += `<rect class="band" x="${b[0]}" y="${b[1]}" width="${b[2] - b[0]}" height="${b[3] - b[1]}"/>`;
    }
    if (snapMark) s += `<circle class="snap" cx="${snapMark[0]}" cy="${snapMark[1]}" r="${5 / z}"/>`;
    el.govl.innerHTML = s;
  }

  /* ============================================================
     Aimantation
     ============================================================ */
  const thr = () => 9 / view.z;
  function snapGrid(v) { const g = doc.grid.size; return Math.round(v / g) * g; }

  function findPort(x, y, exclude, radius) {
    let best = null, bd = radius;
    for (const o of doc.objs) {
      if (o.type !== `symbol` || (exclude && exclude.has(o.id))) continue;
      const d = S.byId[o.sym]; if (!d) continue;
      d.ports.forEach((_, i) => {
        const p = M.portWorld(o, i), dd = Math.hypot(p[0] - x, p[1] - y);
        if (dd < bd) { bd = dd; best = { x: p[0], y: p[1], att: { o: o.id, p: i } }; }
      });
    }
    return best;
  }
  function findVertex(x, y, exclude, radius) {
    let best = null, bd = radius;
    for (const o of doc.objs) {
      if (o.type !== `line` || (exclude && exclude.has(o.id))) continue;
      for (const p of o.pts) { const dd = Math.hypot(p[0] - x, p[1] - y); if (dd < bd) { bd = dd; best = { x: p[0], y: p[1] }; } }
    }
    return best;
  }
  function findSegment(x, y, exclude, radius) {
    let best = null, bd = radius;
    for (const o of doc.objs) {
      if (o.type !== `line` || (exclude && exclude.has(o.id))) continue;
      for (let i = 0; i < o.pts.length - 1; i++) {
        const a = o.pts[i], b = o.pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy;
        if (l2 < 1e-9) continue;
        let t = ((x - a[0]) * dx + (y - a[1]) * dy) / l2; t = Math.max(0, Math.min(1, t));
        const px = a[0] + t * dx, py = a[1] + t * dy, dd = Math.hypot(px - x, py - y);
        if (dd < bd) { bd = dd; best = { x: px, y: py, h: Math.abs(dy) < 1e-6, v: Math.abs(dx) < 1e-6 }; }
      }
    }
    return best;
  }

  /* Point aimante pour le trace : retourne {x,y,att} */
  function snapPoint(x, y, o) {
    o = o || {};
    const ex = o.exclude || null;
    let px = x, py = y;
    if (o.from && (opts.ortho !== !!o.invert)) {
      if (Math.abs(x - o.from[0]) >= Math.abs(y - o.from[1])) py = o.from[1]; else px = o.from[0];
    }
    if (opts.magnet) {
      const p = findPort(x, y, ex, thr());
      if (p) { snapMark = [p.x, p.y]; return p; }
      const v = findVertex(x, y, ex, thr());
      if (v) { snapMark = [v.x, v.y]; return { x: v.x, y: v.y, att: null }; }
    }
    if (doc.grid.snap) { px = snapGrid(px); py = snapGrid(py); }
    if (opts.magnet) {
      const sg = findSegment(px, py, ex, thr() * 0.6);
      if (sg) {
        let sx = sg.x, sy = sg.y;
        if (doc.grid.snap) { if (sg.h) sx = snapGrid(sx); else if (sg.v) sy = snapGrid(sy); }
        snapMark = [sx, sy]; return { x: sx, y: sy, att: null };
      }
    }
    snapMark = null;
    return { x: px, y: py, att: null };
  }

  /* ============================================================
     Objets : creation, suppression, selection
     ============================================================ */
  function addObj(o) { o.id = `o` + (doc.seq++); doc.objs.push(o); return o; }
  function selectIds(ids, add) {
    if (!add) sel = new Set();
    for (const id of ids) {
      const o = byId(id); if (!o) continue;
      if (o.g) doc.objs.filter((x) => x.g === o.g).forEach((x) => sel.add(x.id)); else sel.add(id);
    }
    renderOverlay(); renderProps(); syncToolbar();
  }

  function newSymbol(id, x, y) {
    const d = S.byId[id];
    return { type: `symbol`, sym: id, x, y, rot: 0, fx: false, s: 1, color: `#000000`, lw: 0.35, p: {}, sh: {}, ls: 0, lp: d && d.lab ? d.lab.pos : `bas`, ldx: 0, ldy: 0 };
  }
  function placeSymbol(id, wx, wy) {
    const o = newSymbol(id, doc.grid.snap ? snapGrid(wx) : wx, doc.grid.snap ? snapGrid(wy) : wy);
    if (opts.magnet) magnetSymbol(o);
    addObj(o); pushRecent(id);
    sel = new Set([o.id]);
    commit(); renderAll(); renderProps(); syncToolbar();
  }
  /* Colle les ports d un symbole sur les ports voisins */
  function magnetSymbol(o, ignore) {
    const d = S.byId[o.sym]; if (!d) return;
    let best = null, bd = thr() * 1.2;
    d.ports.forEach((_, i) => {
      const p = M.portWorld(o, i), q = findPort(p[0], p[1], ignore || new Set([o.id]), bd);
      if (q) { const dd = Math.hypot(q.x - p[0], q.y - p[1]); if (dd < bd) { bd = dd; best = [q.x - p[0], q.y - p[1]]; } }
    });
    if (best) { o.x += best[0]; o.y += best[1]; }
  }

  function deleteIds(ids) {
    const set = new Set(ids);
    doc.objs = doc.objs.filter((o) => !set.has(o.id));
    for (const o of doc.objs) if (o.type === `line` && o.att) o.att = o.att.map((a) => (a && set.has(a.o) ? null : a));
    for (const id of set) sel.delete(id);
  }
  function deleteSel() {
    if (!sel.size) return;
    deleteIds(Array.from(sel)); commit(); renderAll(); renderProps(); syncToolbar();
  }

  /* ---------- Lignes accrochees aux symboles ---------- */
  function attachedLines(ids) {
    const set = new Set(ids);
    return doc.objs.filter((o) => o.type === `line` && !set.has(o.id) && o.att && o.att.some((a) => a && set.has(a.o)));
  }
  function fixLine(l, orig) {
    const n = orig.pts.length;
    const pts = orig.pts.map((p) => p.slice());
    const ends = [0, n - 1];
    for (let k = 0; k < 2; k++) {
      const a = l.att && l.att[k]; if (!a) continue;
      const so = byId(a.o); if (!so) { l.att[k] = null; continue; }
      const idx = ends[k], np = M.portWorld(so, a.p);
      const nb = k === 0 ? 1 : n - 2;
      const attNb = n === 2;
      const op = orig.pts[idx], on = orig.pts[nb];
      pts[idx] = [np[0], np[1]];
      if (!attNb) {
        if (Math.abs(op[1] - on[1]) < 1e-6) pts[nb] = [pts[nb][0], np[1]];
        else if (Math.abs(op[0] - on[0]) < 1e-6) pts[nb] = [np[0], pts[nb][1]];
      }
    }
    if (n === 2) {
      const a = pts[0], b = pts[1];
      const oh = Math.abs(orig.pts[0][1] - orig.pts[1][1]) < 1e-6, ov = Math.abs(orig.pts[0][0] - orig.pts[1][0]) < 1e-6;
      if ((oh || ov) && Math.abs(a[0] - b[0]) > 1e-6 && Math.abs(a[1] - b[1]) > 1e-6) {
        if (oh) { const mx = (a[0] + b[0]) / 2; l.pts = [a, [mx, a[1]], [mx, b[1]], b]; return; }
        const my = (a[1] + b[1]) / 2; l.pts = [a, [a[0], my], [b[0], my], b]; return;
      }
    }
    l.pts = pts;
  }

  /* ============================================================
     Transformations : rotation, miroir, alignement, ordre
     ============================================================ */
  function selObjs() { return Array.from(sel).map(byId).filter(Boolean); }
  function selBox(list) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const o of list) { const b = M.bboxObj(o, doc); x0 = Math.min(x0, b[0]); y0 = Math.min(y0, b[1]); x1 = Math.max(x1, b[2]); y1 = Math.max(y1, b[3]); }
    return [x0, y0, x1, y1];
  }
  function withFix(ids, fn) {
    const lines = attachedLines(ids), origs = new Map(lines.map((l) => [l.id, clone(l)]));
    fn();
    for (const l of lines) fixLine(l, origs.get(l.id));
    return lines.map((l) => l.id);
  }
  function rotateSel(deg) {
    const list = selObjs(); if (!list.length) return;
    let cx, cy;
    if (list.length === 1 && list[0].type === `symbol`) { cx = list[0].x; cy = list[0].y; }
    else { const b = selBox(list); cx = (b[0] + b[2]) / 2; cy = (b[1] + b[3]) / 2; if (doc.grid.snap) { cx = snapGrid(cx); cy = snapGrid(cy); } }
    const t = M.trig(deg), c = t[0], s = t[1];
    const rp = (x, y) => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c];
    const ids = list.map((o) => o.id);
    const extra = withFix(ids, () => {
      for (const o of list) {
        if (o.type === `symbol`) { const p = rp(o.x, o.y); o.x = r2(p[0]); o.y = r2(p[1]); o.rot = (((o.rot || 0) + deg) % 360 + 360) % 360; }
        else if (o.type === `line`) { o.pts = o.pts.map((q) => { const p = rp(q[0], q[1]); return [r2(p[0]), r2(p[1])]; }); if (o.att) o.att = o.att.map((a) => (a && sel.has(a.o) ? a : null)); }
        else if (o.type === `rect`) {
          const a = rp(o.x, o.y), b = rp(o.x + o.rw, o.y + o.rh);
          o.x = r2(Math.min(a[0], b[0])); o.y = r2(Math.min(a[1], b[1])); o.rw = r2(Math.abs(b[0] - a[0])); o.rh = r2(Math.abs(b[1] - a[1]));
        } else if (o.type === `text`) { const p = rp(o.x, o.y); o.x = r2(p[0]); o.y = r2(p[1]); o.rot = (((o.rot || 0) + deg) % 360 + 360) % 360; }
        else if (o.type === `legend` || o.type === `table`) { /* non pivote */ }
      }
    });
    commit(); renderAll(); renderProps();
  }
  function mirrorSel() {
    const list = selObjs().filter((o) => o.type === `symbol`);
    if (!list.length) return;
    withFix(list.map((o) => o.id), () => { for (const o of list) { o.fx = !o.fx; o.rot = (360 - (o.rot || 0)) % 360; } });
    commit(); renderAll(); renderProps();
  }
  function alignSel(mode) {
    const list = selObjs(); if (list.length < 2) return;
    const b = selBox(list);
    const ids = list.map((o) => o.id);
    withFix(ids, () => {
      for (const o of list) {
        const ob = M.bboxObj(o, doc);
        let dx = 0, dy = 0;
        if (mode === `l`) dx = b[0] - ob[0]; else if (mode === `r`) dx = b[2] - ob[2]; else if (mode === `c`) dx = (b[0] + b[2]) / 2 - (ob[0] + ob[2]) / 2;
        else if (mode === `t`) dy = b[1] - ob[1]; else if (mode === `b`) dy = b[3] - ob[3]; else if (mode === `m`) dy = (b[1] + b[3]) / 2 - (ob[1] + ob[3]) / 2;
        translateObj(o, dx, dy);
      }
    });
    commit(); renderAll(); renderProps();
  }
  function distributeSel(axis) {
    const list = selObjs(); if (list.length < 3) return;
    const i0 = axis === `x` ? 0 : 1, i1 = axis === `x` ? 2 : 3;
    const items = list.map((o) => ({ o, b: M.bboxObj(o, doc) })).sort((a, b) => a.b[i0] - b.b[i0]);
    const first = items[0].b[i0], last = items[items.length - 1].b[i1];
    const total = items.reduce((a, it) => a + (it.b[i1] - it.b[i0]), 0);
    const gap = (last - first - total) / (items.length - 1);
    let pos = first;
    withFix(list.map((o) => o.id), () => {
      for (const it of items) {
        const d = pos - it.b[i0];
        translateObj(it.o, axis === `x` ? d : 0, axis === `y` ? d : 0);
        pos += (it.b[i1] - it.b[i0]) + gap;
      }
    });
    commit(); renderAll();
  }
  function translateObj(o, dx, dy) {
    if (o.type === `line`) o.pts = o.pts.map((p) => [r2(p[0] + dx), r2(p[1] + dy)]);
    else { o.x = r2(o.x + dx); o.y = r2(o.y + dy); }
  }
  function reorder(mode) {
    const ids = new Set(sel);
    const keep = doc.objs.filter((o) => !ids.has(o.id)), mv = doc.objs.filter((o) => ids.has(o.id));
    doc.objs = mode === `front` ? keep.concat(mv) : mv.concat(keep);
    commit(); renderAll();
  }
  function duplicateSel(offset) {
    const list = selObjs(); if (!list.length) return;
    const map = new Map(), gmap = new Map(), out = [];
    for (const o of list) {
      const n = clone(o); n.id = `o` + (doc.seq++); map.set(o.id, n.id);
      if (n.g) { if (!gmap.has(n.g)) gmap.set(n.g, `g` + (doc.seq++)); n.g = gmap.get(n.g); }
      out.push(n);
    }
    const off = offset || 5;
    for (const n of out) {
      translateObj(n, off, off);
      if (n.att) n.att = n.att.map((a) => (a && map.has(a.o) ? { o: map.get(a.o), p: a.p } : null));
      doc.objs.push(n);
    }
    sel = new Set(out.map((n) => n.id));
    commit(); renderAll(); renderProps();
  }
  function copySel() {
    clip = selObjs().map(clone); pasteN = 0;
    if (clip.length) toast(clip.length + ` élément(s) copié(s).`);
  }
  function pasteClip() {
    if (!clip.length) return;
    pasteN++;
    const map = new Map(), gmap = new Map(), out = [];
    for (const o of clip) {
      const n = clone(o); n.id = `o` + (doc.seq++); map.set(o.id, n.id);
      if (n.g) { if (!gmap.has(n.g)) gmap.set(n.g, `g` + (doc.seq++)); n.g = gmap.get(n.g); }
      out.push(n);
    }
    for (const n of out) {
      translateObj(n, 5 * pasteN, 5 * pasteN);
      if (n.att) n.att = n.att.map((a) => (a && map.has(a.o) ? { o: map.get(a.o), p: a.p } : null));
      if ((n.type === `legend` || n.type === `table`) && doc.objs.some((x) => x.type === n.type)) continue;
      doc.objs.push(n);
    }
    sel = new Set(out.map((n) => n.id));
    commit(); renderAll(); renderProps();
  }
  function groupSel() {
    const list = selObjs(); if (list.length < 2) return;
    const g = `g` + (doc.seq++); list.forEach((o) => { o.g = g; });
    commit(); renderProps(); toast(`Éléments groupés.`);
  }
  function ungroupSel() {
    selObjs().forEach((o) => { delete o.g; });
    commit(); renderProps(); toast(`Groupe dissocié.`);
  }
  function moveBy(dx, dy) {
    const list = selObjs(); if (!list.length) return;
    const ids = list.map((o) => o.id);
    const extra = withFix(ids, () => {
      list.forEach((o) => {
        translateObj(o, dx, dy);
        if (o.type === `line` && o.att) o.att = o.att.map((a) => (a && sel.has(a.o) ? a : null));
      });
    });
    renderIds(ids.concat(extra)); renderJunctions();
  }

  /* ============================================================
     Legende
     ============================================================ */
  function toggleOff(ex) {
    ex.off = !ex.off;
    if (ex.off) sel.delete(ex.id); else sel = new Set([ex.id]);
    commit(); renderIds([ex.id]); renderProps(); syncToolbar();
  }
  function editObjOf(type) {
    const ex = doc.objs.find((o) => o.type === type);
    if (!ex) { type === `legend` ? toggleLegend() : toggleTable(); return; }
    if (ex.off) { ex.off = false; commit(); renderIds([ex.id]); }
    selectIds([ex.id]); syncToolbar();
  }
  function deleteObjOf(type) {
    const ex = doc.objs.find((o) => o.type === type);
    if (!ex) return;
    deleteIds([ex.id]); commit(); renderAll(); renderProps(); syncToolbar();
  }
  function toggleLegend() {
    const ex = doc.objs.find((o) => o.type === `legend`);
    if (ex) { toggleOff(ex); return; }
    const [pw, ph] = M.sheetSize(doc), m = doc.sheet.margin;
    const o = addObj({ type: `legend`, x: m + 4, y: m + 4, cols: 1, colw: 80, size: 2.6, notes: {}, hidden: {}, title: `LÉGENDE` });
    const b = M.bboxObj(o, doc);
    o.y = r2(Math.max(m + 2, ph - m - (b[3] - b[1]) - 4)); o.x = m + 4;
    sel = new Set([o.id]);
    commit(); renderAll(); renderProps();
    toast(`Légende créée. Renseignez le texte de chaque ligne dans le panneau de gauche.`);
  }

  /* ============================================================
     Tableau recapitulatif des equipements
     ============================================================ */
  function toggleTable() {
    const ex = doc.objs.find((o) => o.type === `table`);
    if (ex) { toggleOff(ex); return; }
    const m = doc.sheet.margin;
    const o = addObj({ type: `table`, x: m + 4, y: m + 4, title: `TABLEAU RÉCAPITULATIF DES ÉQUIPEMENTS`, size: 2.6, cols: M.TCOLS_DEFAULT.slice(), scope: `page`, onlyFilled: true });
    sel = new Set([o.id]);
    commit(); renderAll(); renderProps();
    toast(`Tableau créé. Il liste les pictos dont l'étiquette ou la désignation est renseignée.`);
  }
  function exportCsv(o) {
    const cols = (o.cols && o.cols.length ? o.cols : M.TCOLS_DEFAULT).filter((k) => M.TCOLS[k]);
    const q = (v) => `"` + String(v === undefined || v === null ? `` : v).replace(/"/g, `""`) + `"`;
    const rows = M.tableRows(doc, o);
    const txt = `\uFEFF` + [cols.map((k) => q(M.TCOLS[k])).join(`;`)].concat(rows.map((r) => cols.map((k) => q(r[k])).join(`;`))).join(`\r\n`);
    download(new Blob([txt], { type: `text/csv;charset=utf-8` }), baseName() + `-equipements.csv`);
    toast(`Tableau exporté en CSV (` + rows.length + ` ligne(s)).`);
  }

  /* ============================================================
     Feuilles multiples
     ============================================================ */
  function renderTabs() {
    const box = $(`#tablist`); if (!box) return;
    box.innerHTML = doc.pages.map((p, i) => `<button class="tab${i === doc.cur ? ` on` : ``}" data-i="${i}" title="Clic : afficher. Glisser : déplacer. Double-clic : renommer. Clic droit : menu">${M.esc(p.name)}</button>`).join(``);
    const on = box.querySelector(`.tab.on`); if (on && on.scrollIntoView) on.scrollIntoView({ block: `nearest`, inline: `nearest` });
  }
  function switchPage(i) {
    if (i === doc.cur || i < 0 || i >= doc.pages.length) return;
    if (draft) finishDraft();
    M.flush(doc); M.activate(doc, i);
    sel = new Set();
    renderAll(); renderSheet(); fitSheet(); syncToolbar(); renderProps(); renderTabs();
  }
  function addPage() {
    if (draft) finishDraft();
    M.flush(doc);
    const pg = M.newPage(`Feuille ` + (doc.pages.length + 1));
    pg.sheet = clone(doc.sheet); pg.tb = clone(doc.tb);
    pg.tb.f.titre = ``; pg.tb.f.numero = ``;
    doc.pages.push(pg);
    M.activate(doc, doc.pages.length - 1);
    sel = new Set();
    commit(); renderAll(); renderSheet(); fitSheet(); syncToolbar(); renderProps(); renderTabs();
    toast(`Feuille ajoutée. Double-clic sur l'onglet pour la renommer.`);
  }
  function dupPage(i) {
    M.flush(doc);
    const pg = clone(doc.pages[i]); pg.name += ` (copie)`;
    doc.pages.splice(i + 1, 0, pg);
    M.activate(doc, i + 1);
    sel = new Set();
    commit(); renderAll(); renderSheet(); fitSheet(); syncToolbar(); renderProps(); renderTabs();
  }
  function delPage(i) {
    if (doc.pages.length < 2) { toast(`Un fichier doit contenir au moins une feuille.`); return; }
    if (!confirm(`Supprimer la feuille « ` + doc.pages[i].name + ` » et tout son contenu ?`)) return;
    M.flush(doc);
    doc.pages.splice(i, 1);
    M.activate(doc, Math.min(doc.cur >= i ? Math.max(0, doc.cur - (doc.cur === i ? 0 : 1)) : doc.cur, doc.pages.length - 1));
    sel = new Set();
    commit(); renderAll(); renderSheet(); fitSheet(); syncToolbar(); renderProps(); renderTabs();
  }
  function movePage(i, j) {
    if (j === i || j < 0 || j >= doc.pages.length) return;
    M.flush(doc);
    const curPg = doc.pages[doc.cur];
    const pg = doc.pages.splice(i, 1)[0];
    doc.pages.splice(j, 0, pg);
    M.activate(doc, doc.pages.indexOf(curPg));
    commit(); renderTabs(); renderAll();
  }
  function renamePage(i) {
    const n = prompt(`Nom de la feuille :`, doc.pages[i].name);
    if (n === null) return;
    doc.pages[i].name = n.trim() || doc.pages[i].name;
    commit(); renderTabs(); renderAll();
  }
  function tabMenu(i, x, y) {
    closeMenu();
    pop = document.createElement(`div`);
    pop.className = `pop`; pop.dataset.id = `tab`;
    const mi = (a, label) => `<button class="menu-item" data-a="${a}">${label}</button>`;
    pop.innerHTML = mi(`rename`, `Renommer…`) + mi(`dup`, `Dupliquer`) + mi(`del`, `Supprimer…`);
    pop.addEventListener(`click`, (e) => {
      const b = e.target.closest(`[data-a]`); if (!b) return;
      const a = b.dataset.a; closeMenu();
      if (a === `rename`) renamePage(i); else if (a === `dup`) dupPage(i); else if (a === `del`) delPage(i);
    });
    document.body.appendChild(pop);
    pop.style.left = Math.max(8, Math.min(x, window.innerWidth - pop.offsetWidth - 8)) + `px`;
    pop.style.top = Math.max(8, y - pop.offsetHeight - 6) + `px`;
  }
  function bindTabs() {
    const list = $(`#tablist`);
    let td = null, tabMoved = false;
    list.addEventListener(`pointerdown`, (e) => {
      const t = e.target.closest(`.tab`); if (!t || e.button !== 0) return;
      td = { i: parseInt(t.dataset.i, 10), x: e.clientX, to: -1, active: false };
    });
    window.addEventListener(`pointermove`, (e) => {
      if (!td) return;
      if (!td.active && Math.abs(e.clientX - td.x) < 6) return;
      td.active = true; tabMoved = true;
      const tabs = $$(`.tab`, list);
      let to = tabs.length - 1;
      for (let k = 0; k < tabs.length; k++) { const r = tabs[k].getBoundingClientRect(); if (e.clientX < r.left + r.width / 2) { to = k; break; } }
      td.to = to;
      tabs.forEach((t, k) => { t.classList.toggle(`dragging`, k === td.i); t.classList.toggle(`dropl`, k === to && to < td.i); t.classList.toggle(`dropr`, k === to && to > td.i); });
    });
    window.addEventListener(`pointerup`, () => {
      if (!td) return;
      const d = td; td = null;
      if (d.active && d.to >= 0 && d.to !== d.i) movePage(d.i, d.to); else if (d.active) renderTabs();
      setTimeout(() => { tabMoved = false; }, 0);
    });
    list.addEventListener(`click`, (e) => { if (tabMoved) return; const t = e.target.closest(`.tab`); if (t) switchPage(parseInt(t.dataset.i, 10)); });
    list.addEventListener(`dblclick`, (e) => { const t = e.target.closest(`.tab`); if (t) renamePage(parseInt(t.dataset.i, 10)); });
    list.addEventListener(`contextmenu`, (e) => { const t = e.target.closest(`.tab`); if (!t) return; e.preventDefault(); tabMenu(parseInt(t.dataset.i, 10), e.clientX, e.clientY); });
    $(`#tabadd`).addEventListener(`click`, addPage);
    $(`#savestate`).addEventListener(`click`, () => {
      if (!hasFS()) return saveFile();
      if (!FS.handle) return chooseFile();
      if (FS.state === `reconnect`) return reconnectFile();
      doSave(); toast(`Fichier enregistré : ` + FS.name);
    });
  }

  /* ---------- Palette de droite repliable ---------- */
  function togglePalette(force) {
    const closed = typeof force === `boolean` ? force : !document.body.classList.contains(`pal-closed`);
    document.body.classList.toggle(`pal-closed`, closed);
    safeSet(`cvc_pal_closed`, closed ? `1` : `0`);
    const b = $(`#paltoggle`); if (b) { b.title = closed ? `Afficher la bibliothèque (P)` : `Masquer la bibliothèque (P)`; b.setAttribute(`aria-expanded`, String(!closed)); }
    requestAnimationFrame(() => { updateView(); });
  }
  function bindPaletteToggle() {
    const b = $(`#paltoggle`);
    b.innerHTML = icon(`arr`);
    b.addEventListener(`click`, () => togglePalette());
    togglePalette(safeGet(`cvc_pal_closed`) === `1`);
  }

  /* ============================================================
     Pointeur sur la zone de dessin
     ============================================================ */
  function bindCanvas() {
    const cv = el.cv;
    cv.addEventListener(`wheel`, (e) => {
      e.preventDefault();
      const r = cv.getBoundingClientRect();
      zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)));
    }, { passive: false });
    cv.addEventListener(`contextmenu`, (e) => { e.preventDefault(); if (draft) finishDraft(); });
    cv.addEventListener(`pointerdown`, onDown);
    cv.addEventListener(`pointermove`, onMove);
    cv.addEventListener(`pointerup`, onUp);
    cv.addEventListener(`pointercancel`, onUp);
    cv.addEventListener(`dblclick`, onDbl);
    cv.addEventListener(`dragover`, (e) => { if (e.dataTransfer && Array.from(e.dataTransfer.types).includes(`text/plain`)) { e.preventDefault(); e.dataTransfer.dropEffect = `copy`; } });
    cv.addEventListener(`drop`, (e) => {
      e.preventDefault();
      const f = e.dataTransfer.files && e.dataTransfer.files[0];
      if (f && /\.json$/i.test(f.name)) return readFile(f, (t) => loadDoc(JSON.parse(t)));
      if (f && /\.svg$/i.test(f.name)) return importSvgFiles([f]);
      const t = e.dataTransfer.getData(`text/plain`) || ``;
      if (t.indexOf(`sym:`) !== 0) return;
      const w = toWorld(e.clientX, e.clientY);
      placeSymbol(t.slice(4), w[0], w[1]);
    });
  }

  function hitTarget(e) {
    const t = (e.type === `dblclick` || e.type === `pointerdown`) ? e.target : document.elementFromPoint(e.clientX, e.clientY);
    const g = t && t.closest && t.closest(`#gobjs [data-id]`);
    return g ? g.dataset.id : null;
  }

  function onDown(e) {
    closeMenu();
    el.cv.focus({ preventScroll: true });
    const w = toWorld(e.clientX, e.clientY);
    if (e.button === 1 || (e.button === 0 && (spaceDown || tool === `hand`))) {
      drag = { kind: `pan`, sx: e.clientX, sy: e.clientY, vx: view.x, vy: view.y };
      el.cv.classList.add(`panning`); el.cv.setPointerCapture(e.pointerId); return;
    }
    if (e.button !== 0) return;
    el.cv.setPointerCapture(e.pointerId);
    if (tool === `line`) return downLine(e, w);
    if (tool === `rect`) { const p = snapPoint(w[0], w[1]); drag = { kind: `newrect`, a: [p.x, p.y], rect: [p.x, p.y, p.x, p.y] }; return; }
    if (tool === `text`) { return placeText(w); }
    if (tool === `erase`) { drag = { kind: `erase` }; eraseAt(e); return; }
    /* outil de selection */
    const h = e.target.closest && e.target.closest(`[data-h]`);
    if (h) return startHandle(h.dataset.h, w);
    const id = hitTarget(e);
    if (id) {
      const o = byId(id);
      if (e.shiftKey) { if (sel.has(id)) { sel.delete(id); } else selectIds([id], true); renderOverlay(); renderProps(); return; }
      if (!sel.has(id)) selectIds([id], false);
      startMove(w, e);
    } else {
      if (!e.shiftKey) { sel = new Set(); renderProps(); }
      drag = { kind: `band`, a: w, rect: [w[0], w[1], w[0], w[1]], add: e.shiftKey, base: new Set(sel) };
      renderOverlay();
    }
  }

  function onMove(e) {
    const w = toWorld(e.clientX, e.clientY);
    el.status.textContent = `x ${r2(w[0]).toFixed(1)} mm   y ${r2(w[1]).toFixed(1)} mm`;
    if (drag) {
      if (drag.kind === `pan`) { view.x = drag.vx + e.clientX - drag.sx; view.y = drag.vy + e.clientY - drag.sy; updateView(); return; }
      if (drag.kind === `band`) { drag.rect = [Math.min(drag.a[0], w[0]), Math.min(drag.a[1], w[1]), Math.max(drag.a[0], w[0]), Math.max(drag.a[1], w[1])]; renderOverlay(); return; }
      if (drag.kind === `newrect`) { const p = snapPoint(w[0], w[1]); drag.rect = [Math.min(drag.a[0], p.x), Math.min(drag.a[1], p.y), Math.max(drag.a[0], p.x), Math.max(drag.a[1], p.y)]; renderOverlay(); return; }
      if (drag.kind === `moveSel`) return moveDrag(w, e);
      if (drag.kind === `handle`) return handleDrag(w, e);
      if (drag.kind === `erase`) return eraseAt(e);
    }
    if (tool === `line` && draft) {
      const last = draft.pts[draft.pts.length - 1];
      const p = snapPoint(w[0], w[1], { from: last, invert: e.shiftKey });
      draft.cursor = [p.x, p.y]; renderOverlay();
    } else if (tool === `line`) {
      const p = snapPoint(w[0], w[1], {}); renderOverlay();
    }
  }

  function onUp(e) {
    if (!drag) return;
    const d = drag; drag = null;
    el.cv.classList.remove(`panning`);
    try { el.cv.releasePointerCapture(e.pointerId); } catch (x) { /* deja libere */ }
    if (d.kind === `band`) {
      const b = d.rect, hit = [];
      if (b[2] - b[0] > 0.5 || b[3] - b[1] > 0.5) {
        for (const o of doc.objs) { if (o.off) continue; const ob = M.bboxObj(o, doc); if (ob[0] >= b[0] && ob[1] >= b[1] && ob[2] <= b[2] && ob[3] <= b[3]) hit.push(o.id); }
      }
      sel = d.add ? new Set(d.base) : new Set(); selectIds(hit, true); return;
    }
    if (d.kind === `newrect`) {
      const b = d.rect;
      if (b[2] - b[0] > 1 && b[3] - b[1] > 1) {
        const o = addObj({ type: `rect`, x: r2(b[0]), y: r2(b[1]), rw: r2(b[2] - b[0]), rh: r2(b[3] - b[1]), color: cur.color, w: Math.min(cur.w, 0.5) || 0.5, dash: `dash`, fill: ``, title: ``, ts: 3.5 });
        sel = new Set([o.id]); commit(); renderAll(); renderProps(); setTool(`select`);
      } else renderOverlay();
      return;
    }
    if (d.kind === `moveSel` || d.kind === `handle`) {
      snapMark = null;
      if (d.moved) { commit(); renderAll(); renderProps(); } else renderOverlay();
      return;
    }
    if (d.kind === `erase`) { if (d.did) { commit(); renderAll(); renderProps(); } return; }
    if (d.kind === `pan`) renderOverlay();
  }

  function onDbl(e) {
    if (tool !== `select`) { if (tool === `line` && draft) finishDraft(); return; }
    if (e.target.closest(`[data-tb]`) && !hitTarget(e)) return openTitleBlock();
    const h = e.target.closest(`[data-h]`);
    if (h && h.dataset.h[0] === `v`) {
      const o = firstSel();
      if (o && o.type === `line` && o.pts.length > 2) { o.pts.splice(parseInt(h.dataset.h.slice(1), 10), 1); fixAttIdx(o); commit(); renderAll(); }
      return;
    }
    const id = hitTarget(e); if (!id) return;
    const o = byId(id);
    if (o.type === `text`) return editText(o);
    if (o.type === `line`) {
      const w = toWorld(e.clientX, e.clientY);
      for (let i = 0; i < o.pts.length - 1; i++) {
        const a = o.pts[i], b = o.pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1;
        const t = Math.max(0, Math.min(1, ((w[0] - a[0]) * dx + (w[1] - a[1]) * dy) / l2));
        if (Math.hypot(a[0] + t * dx - w[0], a[1] + t * dy - w[1]) < thr() * 1.5) {
          const p = doc.grid.snap ? [snapGrid(a[0] + t * dx), snapGrid(a[1] + t * dy)] : [r2(a[0] + t * dx), r2(a[1] + t * dy)];
          o.pts.splice(i + 1, 0, p); fixAttIdx(o, i + 1); commit(); renderAll(); return;
        }
      }
    }
  }
  /* Apres insertion ou retrait de sommet, l accroche reste sur les extremites */
  function fixAttIdx(o) { if (o.att) o.att = [o.att[0] || null, o.att[1] || null]; }

  /* ---------- Trace de lignes ---------- */
  function downLine(e, w) {
    const p = snapPoint(w[0], w[1], draft ? { from: draft.pts[draft.pts.length - 1], invert: e.shiftKey } : {});
    if (!draft) { draft = { pts: [[p.x, p.y]], att: [p.att || null, null], cursor: null }; return renderOverlay(); }
    const last = draft.pts[draft.pts.length - 1];
    if (Math.hypot(last[0] - p.x, last[1] - p.y) < 0.05) return;
    draft.pts.push([p.x, p.y]);
    if (p.att) { draft.att[1] = p.att; finishDraft(); return; }
    renderOverlay();
  }
  function finishDraft() {
    const d = draft; draft = null; snapMark = null;
    if (d && d.pts.length >= 2) {
      const o = addObj({ type: `line`, pts: d.pts.map((p) => [r2(p[0]), r2(p[1])]), color: cur.color, w: cur.w, dash: cur.dash, arrow: cur.arrow, att: [d.att[0], d.att[1]] });
      sel = new Set([o.id]); commit(); renderAll(); renderProps();
    } else renderOverlay();
  }

  function eraseAt(e) {
    const id = hitTarget(e);
    if (!id) return;
    if (drag) drag.did = true;
    deleteIds([id]); renderAll();
  }

  /* ---------- Deplacement ---------- */
  function startMove(w, e) {
    const ids = Array.from(sel);
    const orig = new Map();
    ids.forEach((id) => orig.set(id, clone(byId(id))));
    const lines = attachedLines(ids);
    lines.forEach((l) => orig.set(l.id, clone(l)));
    const anchorObj = byId(ids.find((id) => byId(id).type === `symbol`) || ids[0]);
    const anchor = anchorObj.type === `line` ? anchorObj.pts[0].slice() : [anchorObj.x, anchorObj.y];
    drag = { kind: `moveSel`, start: w, orig, ids, lines: lines.map((l) => l.id), anchor, moved: false, fast: true };
    el.gjunc.style.display = `none`;
  }
  function moveDrag(w, e) {
    const d = drag;
    let dx = w[0] - d.start[0], dy = w[1] - d.start[1];
    if (!d.moved && Math.hypot(dx, dy) * view.z < 3) return;
    d.moved = true;
    if (doc.grid.snap) { dx = snapGrid(d.anchor[0] + dx) - d.anchor[0]; dy = snapGrid(d.anchor[1] + dy) - d.anchor[1]; }
    if (e.shiftKey) { if (Math.abs(dx) > Math.abs(dy)) dy = 0; else dx = 0; }
    for (const id of d.ids) {
      const o = byId(id), og = d.orig.get(id);
      if (o.type === `line`) { o.pts = og.pts.map((p) => [r2(p[0] + dx), r2(p[1] + dy)]); }
      else { o.x = r2(og.x + dx); o.y = r2(og.y + dy); }
    }
    if (opts.magnet) {
      const syms = d.ids.map(byId).filter((o) => o.type === `symbol`);
      const ign = new Set(d.ids);
      let best = null, bd = thr() * 1.2;
      for (const o of syms) {
        const df = S.byId[o.sym]; if (!df) continue;
        df.ports.forEach((_, i) => {
          const p = M.portWorld(o, i), q = findPort(p[0], p[1], ign, bd);
          if (q) { const dd = Math.hypot(q.x - p[0], q.y - p[1]); if (dd < bd) { bd = dd; best = [q.x - p[0], q.y - p[1]]; } }
        });
      }
      snapMark = null;
      if (best) for (const id of d.ids) { const o = byId(id); if (o.type === `line`) o.pts = o.pts.map((p) => [r2(p[0] + best[0]), r2(p[1] + best[1])]); else { o.x = r2(o.x + best[0]); o.y = r2(o.y + best[1]); } }
    }
    const idSet = new Set(d.ids);
    for (const id of d.ids) { const o = byId(id); if (o.type === `line` && o.att) o.att = o.att.map((a) => (a && idSet.has(a.o) ? a : null)); }
    for (const lid of d.lines) { const l = byId(lid); fixLine(l, d.orig.get(lid)); }
    renderIds(d.ids.concat(d.lines));
  }

  /* ---------- Poignees (sommets de ligne, coins de cadre) ---------- */
  function startHandle(hid, w) {
    const o = firstSel(); if (!o) return;
    if (hid === `rot`) {
      const lines = attachedLines([o.id]);
      drag = { kind: `handle`, h: `rot`, id: o.id, orig: clone(o), lorig: new Map(lines.map((l) => [l.id, clone(l)])), lines: lines.map((l) => l.id), a0: Math.atan2(w[1] - o.y, w[0] - o.x), moved: false, fast: true };
      el.gjunc.style.display = `none`;
      return;
    }
    drag = { kind: `handle`, h: hid, id: o.id, orig: clone(o), moved: false, fast: true };
    el.gjunc.style.display = `none`;
  }
  function handleDrag(w, e) {
    const d = drag, o = byId(d.id); if (!o) return;
    if (d.h === `rot`) {
      let r = (d.orig.rot || 0) + (Math.atan2(w[1] - o.y, w[0] - o.x) - d.a0) * 180 / Math.PI;
      r = e.altKey ? Math.round(r * 10) / 10 : Math.round(r / 15) * 15;
      r = ((r % 360) + 360) % 360;
      if (r !== (o.rot || 0)) {
        d.moved = true; o.rot = r;
        for (const lid of d.lines) { const l = byId(lid); if (l) fixLine(l, d.lorig.get(lid)); }
        renderIds([o.id].concat(d.lines));
      }
      el.status.textContent = `Rotation : ` + r + ` °`;
      return;
    }
    d.moved = true;
    if (o.type === `line` && d.h[0] === `v`) {
      const i = parseInt(d.h.slice(1), 10), n = o.pts.length;
      const from = i > 0 ? o.pts[i - 1] : (n > 1 ? o.pts[1] : null);
      const p = snapPoint(w[0], w[1], { from: (e.altKey ? null : from), invert: e.shiftKey, exclude: new Set([o.id]) });
      o.pts[i] = [r2(p.x), r2(p.y)];
      if (!o.att) o.att = [null, null];
      if (i === 0) o.att[0] = p.att || null; else if (i === n - 1) o.att[1] = p.att || null;
    } else if (o.type === `rect`) {
      const p = snapPoint(w[0], w[1], {}), og = d.orig;
      let x0 = og.x, y0 = og.y, x1 = og.x + og.rw, y1 = og.y + og.rh;
      if (d.h.indexOf(`n`) >= 0) y0 = p.y; else y1 = p.y;
      if (d.h.indexOf(`w`) >= 0) x0 = p.x; else x1 = p.x;
      o.x = r2(Math.min(x0, x1)); o.y = r2(Math.min(y0, y1)); o.rw = r2(Math.abs(x1 - x0)); o.rh = r2(Math.abs(y1 - y0));
    }
    renderIds([o.id]);
  }

  /* ---------- Texte ---------- */
  function placeText(w) {
    const p = snapPoint(w[0], w[1], {});
    const o = addObj({ type: `text`, x: r2(p.x), y: r2(p.y), text: ``, size: 3.5, color: cur.color, bold: false, align: `start`, rot: 0 });
    sel = new Set([o.id]); renderAll(); renderProps(); editText(o, true);
  }
  function editText(o, isNew) {
    const box = $(`#edtext`), ta = $(`textarea`, box);
    const b = M.bboxObj(o, doc);
    box.style.left = Math.max(4, view.x + b[0] * view.z) + `px`; box.style.top = Math.max(4, view.y + b[1] * view.z - 4) + `px`;
    box.hidden = false; ta.value = o.text || ``; ta.style.fontSize = Math.max(12, Math.min(28, (o.size || 3.5) * view.z)) + `px`;
    const done = (ok) => {
      ta.onblur = null; ta.onkeydown = null; box.hidden = true;
      if (ok) o.text = ta.value;
      if (!o.text) { deleteIds([o.id]); }
      commit(); renderAll(); renderProps(); setTool(`select`);
    };
    ta.onkeydown = (e) => { if (e.key === `Escape`) { e.preventDefault(); done(false); } else if (e.key === `Enter` && (e.ctrlKey || e.metaKey)) { e.preventDefault(); done(true); } e.stopPropagation(); };
    ta.onblur = () => done(true);
    setTimeout(() => { ta.focus(); ta.select(); }, 0);
  }

  /* ============================================================
     Clavier
     ============================================================ */
  function bindKeys() {
    window.addEventListener(`keydown`, (e) => {
      const tag = (e.target.tagName || ``).toLowerCase();
      if (tag === `input` || tag === `textarea` || tag === `select`) return;
      if (e.code === `Space` && !spaceDown) { spaceDown = true; el.cv.classList.add(`hand`); e.preventDefault(); return; }
      const k = e.key.toLowerCase(), ctrl = e.ctrlKey || e.metaKey;
      if (ctrl) {
        if (k === `z`) { e.preventDefault(); e.shiftKey ? redo() : undo(); }
        else if (k === `y`) { e.preventDefault(); redo(); }
        else if (k === `s`) { e.preventDefault(); saveCmd(); }
        else if (k === `o`) { e.preventDefault(); openFile(); }
        else if (k === `c`) { e.preventDefault(); copySel(); }
        else if (k === `v`) { e.preventDefault(); pasteClip(); }
        else if (k === `d`) { e.preventDefault(); duplicateSel(); }
        else if (k === `g`) { e.preventDefault(); e.shiftKey ? ungroupSel() : groupSel(); }
        else if (k === `a`) { e.preventDefault(); selectIds(doc.objs.map((o) => o.id)); }
        return;
      }
      if (k === `escape`) { if (draft) { finishDraft(); } else if (tool !== `select`) setTool(`select`); else { sel = new Set(); renderOverlay(); renderProps(); } return; }
      if (k === `enter` && draft) { finishDraft(); return; }
      if (k === `delete` || k === `backspace`) { e.preventDefault(); deleteSel(); return; }
      if (k.startsWith(`arrow`)) {
        e.preventDefault();
        const st = e.shiftKey ? doc.grid.size : 1;
        moveBy(k === `arrowleft` ? -st : k === `arrowright` ? st : 0, k === `arrowup` ? -st : k === `arrowdown` ? st : 0);
        clearTimeout(moveBy.t); moveBy.t = setTimeout(() => { commit(); renderAll(); }, 350);
        return;
      }
      const map = { v: `select`, h: `hand`, l: `line`, b: `rect`, t: `text`, e: `erase` };
      if (map[k]) setTool(map[k]);
      else if (k === `r`) rotateSel(e.shiftKey ? -90 : 90);
      else if (k === `m`) mirrorSel();
      else if (k === `g`) cycleGrid();
      else if (k === `p`) togglePalette();
      else if (k === `o`) { opts.ortho = !opts.ortho; syncToolbar(); }
    });
    window.addEventListener(`keyup`, (e) => { if (e.code === `Space`) { spaceDown = false; if (tool !== `hand`) el.cv.classList.remove(`hand`); } });
  }

  /* ============================================================
     Fichiers
     ============================================================ */
  function readFile(f, cb, asDataUrl) {
    const r = new FileReader();
    r.onload = () => { try { cb(r.result); } catch (e) { toast(`Erreur : ` + e.message); } };
    r.onerror = () => toast(`Lecture du fichier impossible.`);
    asDataUrl ? r.readAsDataURL(f) : r.readAsText(f);
  }
  function bindFiles() {
    $(`#fileOpen`).addEventListener(`change`, (e) => { const f = e.target.files[0]; e.target.value = ``; if (f) readFile(f, (t) => loadDoc(JSON.parse(t))); });
    $(`#fileSvg`).addEventListener(`change`, (e) => { const fs = Array.from(e.target.files); e.target.value = ``; importSvgFiles(fs); });
    $(`#btnImportSvg`).addEventListener(`click`, () => $(`#fileSvg`).click());
    $(`#btnLibExport`).addEventListener(`click`, exportLib);
    $(`#btnLibImport`).addEventListener(`click`, () => $(`#fileLib`).click());
    $(`#fileLib`).addEventListener(`change`, (e) => { const f = e.target.files[0]; e.target.value = ``; if (f) readFile(f, (t) => importLib(t)); });
    $(`#fileLogo`).addEventListener(`change`, (e) => {
      const f = e.target.files[0]; e.target.value = ``;
      if (!f) return;
      readFile(f, async (data) => {
        const im = await M.loadImage(data);
        doc.logo = { data, w: im.naturalWidth || im.width || 100, h: im.naturalHeight || im.height || 100 };
        M.RT.logoSrc = null; commit(); renderSheet();
        const prev = $(`#logoPrev`); if (prev) prev.innerHTML = `<img src="${data}" alt="Logo">`;
      }, true);
    });
    window.addEventListener(`dragover`, (e) => e.preventDefault());
    window.addEventListener(`drop`, (e) => e.preventDefault());
  }
  function importSvgFiles(files) {
    let n = 0;
    files.forEach((f) => readFile(f, (t) => {
      const d = S.fromSvg(t, f.name.replace(/\.svg$/i, ``));
      S.addCustom(d); n++; saveCustomLibrary(); refreshPalette();
      toast(`Picto « ` + d.name + ` » ajouté dans « Mes pictos (SVG) ».`);
      openCat(`custom`);
    }));
  }

  /* ============================================================
     Palette de pictogrammes
     ============================================================ */
  function tileSvg(d) {
    const b = d.bb, pad = 1.5;
    const w = b[2] - b[0] + 2 * pad, h = b[3] - b[1] + 2 * pad;
    const shapes = M.symShapes({ sym: d.id, x: 0, y: 0, rot: 0, s: 1, color: `#1c2630`, lw: 0.35, p: {}, sh: {} }, {});
    const k = Math.min(78 / w, 38 / h);
    const inner = shapes.map((s) => (s.k === `p` ? M.shapeSvg(Object.assign({}, s, { w: Math.max(s.w, 1.15 / k) })) : M.shapeSvg(s))).join(``);
    return `<svg viewBox="${r2(b[0] - pad)} ${r2(b[1] - pad)} ${r2(w)} ${r2(h)}" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><g stroke-linecap="round">${inner}</g></svg>`;
  }
  const openState = new Set([`__fav`, `__rec`, `prod`]);
  const lib = { fav: readArr(`cvc_fav`), rec: readArr(`cvc_recent`), view: safeGet(`cvc_pview`) === `list` ? `list` : `grid` };
  function readArr(k) {
    try { const a = JSON.parse(safeGet(k) || `[]`); return Array.isArray(a) ? a.filter((x) => typeof x === `string`) : []; } catch (e) { return []; }
  }
  const tileCache = new Map();
  function tileCached(d) {
    let t = tileCache.get(d.id);
    if (!t) { t = tileSvg(d); tileCache.set(d.id, t); }
    return t;
  }
  function pushRecent(id) {
    lib.rec = [id].concat(lib.rec.filter((x) => x !== id)).slice(0, 8);
    safeSet(`cvc_recent`, JSON.stringify(lib.rec));
    clearTimeout(pushRecent.t);
    pushRecent.t = setTimeout(refreshPalette, 60);
  }
  function toggleFav(id) {
    const i = lib.fav.indexOf(id);
    if (i >= 0) lib.fav.splice(i, 1); else lib.fav.unshift(id);
    safeSet(`cvc_fav`, JSON.stringify(lib.fav));
    refreshPalette();
  }

  function buildPalette() {
    $(`#pfold`).innerHTML = icon(`fold`);
    $(`#q`).addEventListener(`input`, refreshPalette);
    $(`#pview`).addEventListener(`click`, () => { lib.view = lib.view === `list` ? `grid` : `list`; safeSet(`cvc_pview`, lib.view); refreshPalette(); });
    $(`#pfold`).addEventListener(`click`, () => {
      if (openState.size) openState.clear();
      else { openState.add(`__fav`); openState.add(`__rec`); S.cats.forEach((c) => openState.add(c[0])); }
      refreshPalette();
    });
    $(`#plist`).addEventListener(`toggle`, (e) => { const d = e.target; if (d.dataset && d.dataset.cat && !$(`#q`).value) { d.open ? openState.add(d.dataset.cat) : openState.delete(d.dataset.cat); } }, true);
    $(`#plist`).addEventListener(`dragstart`, (e) => {
      hidePreview();
      const t = e.target.closest(`.tile`); if (!t) return;
      e.dataTransfer.setData(`text/plain`, `sym:` + t.dataset.sym); e.dataTransfer.effectAllowed = `copy`;
      const dd = t.querySelector(`svg:not(.ic)`); if (dd) e.dataTransfer.setDragImage(dd, 20, 15);
    });
    $(`#plist`).addEventListener(`click`, (e) => {
      const st = e.target.closest(`.star`);
      if (st) { e.preventDefault(); e.stopPropagation(); toggleFav(st.dataset.id); return; }
      const rn = e.target.closest(`.ren`);
      if (rn) {
        e.preventDefault(); e.stopPropagation();
        const d = S.byId[rn.dataset.id]; if (!d) return;
        const n = prompt(`Nom du picto :`, d.name);
        if (n && n.trim()) { d.name = n.trim().slice(0, 80); d.search = S.norm(d.name + ` ` + (d.kw || ``)); saveCustomLibrary(); refreshPalette(); }
        return;
      }
      const x = e.target.closest(`.del`);
      if (x) {
        e.preventDefault(); e.stopPropagation();
        const id = x.dataset.id, used = doc.pages.some((pg, i) => (i === doc.cur ? doc.objs : pg.objs).some((o) => o.type === `symbol` && o.sym === id));
        if (confirm(used ? `Ce picto est utilisé dans le dessin. Le supprimer de la bibliothèque ?` : `Supprimer ce picto de la bibliothèque ?`)) {
          S.removeCustom(id); tileCache.delete(id);
          lib.fav = lib.fav.filter((f) => f !== id); lib.rec = lib.rec.filter((f) => f !== id);
          safeSet(`cvc_fav`, JSON.stringify(lib.fav)); safeSet(`cvc_recent`, JSON.stringify(lib.rec));
          saveCustomLibrary(); refreshPalette();
        }
      }
    });
    $(`#plist`).addEventListener(`dblclick`, (e) => {
      if (e.target.closest(`button`)) return;
      const t = e.target.closest(`.tile`); if (!t) return;
      const c = toWorld(el.cv.getBoundingClientRect().left + workW() / 2, el.cv.getBoundingClientRect().top + workH() / 2);
      placeSymbol(t.dataset.sym, c[0], c[1]);
    });
    /* Apercu agrandi au survol */
    $(`#plist`).addEventListener(`mouseover`, (e) => {
      const t = e.target.closest(`.tile`);
      if (!t || t === pv.cur) return;
      hidePreview(); pv.cur = t;
      pv.t = setTimeout(() => showPreview(t), 450);
    });
    $(`#plist`).addEventListener(`mouseout`, (e) => { const t = e.target.closest(`.tile`); if (t && !t.contains(e.relatedTarget)) hidePreview(); });
    $(`#plist`).addEventListener(`scroll`, hidePreview);
    $(`#plist`).addEventListener(`mousedown`, hidePreview);
    refreshPalette();
  }

  const pv = { t: null, cur: null };
  function hidePreview() { clearTimeout(pv.t); pv.cur = null; const c = $(`#ppreview`); if (c) c.hidden = true; }
  function showPreview(t) {
    const d = S.byId[t.dataset.sym], card = $(`#ppreview`); if (!d) return;
    const cat = S.cats.find((c) => c[0] === d.cat);
    card.innerHTML = `<div class="pvsvg">${tileSvg(d)}</div><b>${M.esc(d.name)}</b><small>Thème : ${M.esc(cat ? cat[1] : ``)}</small><small>Points de raccordement : ${d.ports.length}</small>`;
    card.hidden = false;
    const r = t.getBoundingClientRect(), pr = $(`#palette`).getBoundingClientRect();
    card.style.left = Math.max(8, pr.left - card.offsetWidth - 12) + `px`;
    card.style.top = Math.max(8, Math.min(r.top, window.innerHeight - card.offsetHeight - 8)) + `px`;
  }

  function openCat(id) { openState.add(id); refreshPalette(); }
  function tile(d) {
    const fav = lib.fav.indexOf(d.id) >= 0, ft = fav ? `Retirer des favoris` : `Ajouter aux favoris`;
    return `<div class="tile" draggable="true" data-sym="${d.id}" title="${M.esc(d.name)} (glisser sur le dessin ou double-clic)">` +
      `<button class="star${fav ? ` on` : ``}" data-id="${d.id}" title="${ft}" aria-label="${ft}">${icon(`star`, `ic`)}</button>` +
      tileCached(d) + `<span>${M.esc(d.name)}</span>` +
      (d.custom ? `<button class="ren" data-id="${d.id}" title="Renommer ce picto" aria-label="Renommer">${icon(`edit`, `ic`)}</button><button class="del" data-id="${d.id}" title="Supprimer ce picto">×</button>` : ``) + `</div>`;
  }
  function section(key, title, list, forceOpen) {
    const open = forceOpen || openState.has(key);
    return `<details data-cat="${key}"${open ? ` open` : ``}><summary>${icon(`arr`, `arr`)}${M.esc(title)}<span class="cnt">${list.length}</span></summary><div class="grid">` +
      (list.length ? list.map(tile).join(``) : `<div class="empty" style="grid-column:1/4">Aucun picto. Utilisez « Importer un picto SVG » ou « Importer une bibliothèque ».</div>`) + `</div></details>`;
  }
  function refreshPalette() {
    hidePreview();
    const box = $(`#plist`), st = box.scrollTop;
    const q = S.norm($(`#q`).value.trim());
    const words = q.split(/\s+/).filter(Boolean);
    let html = ``, total = 0;
    if (!q) {
      const fav = lib.fav.map((id) => S.byId[id]).filter(Boolean);
      const rec = lib.rec.map((id) => S.byId[id]).filter(Boolean);
      if (fav.length) html += section(`__fav`, `Favoris`, fav);
      if (rec.length) html += section(`__rec`, `Récemment utilisés`, rec);
    }
    for (const c of S.cats) {
      const list = S.list.filter((d) => d.cat === c[0] && words.every((w) => d.search.indexOf(w) >= 0 || d.id.indexOf(w) >= 0));
      if (!list.length && (q || c[0] !== `custom`)) continue;
      total += list.length;
      html += section(c[0], c[1], list, !!q);
    }
    if (q) html = `<div class="rescount">` + total + ` résultat(s)</div>` + html;
    box.innerHTML = html || `<div class="empty">Aucun picto ne correspond à la recherche.</div>`;
    box.classList.toggle(`list`, lib.view === `list`);
    box.scrollTop = st;
    const vb = $(`#pview`);
    if (vb) { vb.innerHTML = icon(lib.view === `list` ? `gridv` : `list`); vb.title = lib.view === `list` ? `Afficher en vignettes` : `Afficher en liste`; }
    const eb = $(`#btnLibExport`); if (eb) eb.disabled = !S.list.some((d) => d.custom);
  }

  /* ---------- Bibliotheque personnelle : export et import ---------- */
  function exportLib() {
    const list = S.list.filter((d) => d.custom).map((d) => ({ id: d.id, cat: d.cat, name: d.name, kw: d.kw, shapes: d.shapes, ports: d.ports, custom: true }));
    if (!list.length) { toast(`Aucun picto personnalisé à exporter.`); return; }
    download(new Blob([JSON.stringify({ app: `synoptique-cvc-lib`, v: 1, syms: list })], { type: `application/json` }), `bibliotheque-pictos.cvclib.json`);
    toast(list.length + ` picto(s) exporté(s).`);
  }
  function importLib(text) {
    const d = JSON.parse(text);
    const arr = Array.isArray(d) ? d : (d && d.syms);
    if (!Array.isArray(arr)) throw new Error(`Fichier de bibliothèque non reconnu`);
    let n = 0, dup = 0, bad = 0;
    arr.forEach((c) => {
      const k = S.clean(c);
      if (!k) { bad++; return; }
      if (S.byId[k.id]) { dup++; return; }
      S.addCustom(k); n++;
    });
    saveCustomLibrary(); openCat(`custom`);
    toast(n + ` picto(s) importé(s)` + (dup ? `, ` + dup + ` déjà présent(s)` : ``) + (bad ? `, ` + bad + ` ignoré(s) car invalide(s)` : ``) + `.`);
  }

  /* ============================================================
     Panneau des proprietes
     ============================================================ */
  function renderProps() {
    const list = selObjs();
    if (!list.length || (tool !== `select` && tool !== `hand`)) { el.props.hidden = true; el.props.innerHTML = ``; return; }
    el.props.hidden = false;
    const min = el.props.classList.contains(`min`);
    let title = ``, body = ``;
    const f = (label, inner) => `<div class="f"><label>${label}</label>${inner}</div>`;
    const inp = (path, val, type, extra) => `<input type="${type || `text`}" data-p="${path}" data-ty="${type === `number` ? `n` : `s`}" value="${M.esc(val === undefined || val === null ? `` : val)}" ${extra || ``}>`;
    const col = (path, val) => `<input type="color" data-p="${path}" data-ty="s" value="${val || `#000000`}">`;
    const sele = (path, val, arr, ty) => `<select data-p="${path}" data-ty="${ty || `s`}">${arr.map((a) => `<option value="${a[0]}"${String(a[0]) === String(val) ? ` selected` : ``}>${a[1]}</option>`).join(``)}</select>`;
    const o = list[0];
    if (list.length === 1) {
      if (o.type === `symbol`) {
        const d = S.byId[o.sym], p = o.p || {}, sh = o.sh || {};
        title = d ? d.name : `Symbole`;
        const ck = (k, lab) => `<div class="f ck"><input type="checkbox" data-p="sh.${k}" data-ty="b"${sh[k] !== false ? ` checked` : ``} title="Afficher sur le dessin"><label>${lab}</label>${inp(`p.` + k, p[k])}</div>`;
        body = `<h5>Étiquette</h5>` + ck(`ref`, `Réf.`) + ck(`dn`, `DN`) + ck(`debit`, `Débit`) + ck(`puiss`, `Puiss.`) + ck(`modele`, `Modèle`) +
          `<div class="f ck"><input type="checkbox" data-p="sh.note" data-ty="b"${sh.note !== false ? ` checked` : ``}><label>Note</label><input type="text" data-p="p.note" data-ty="s" value="${M.esc(p.note || ``)}"></div>` +
          f(`Désignation`, inp(`p.desig`, p.desig, `text`, `placeholder="pour le tableau"`)) +
          f(`Position`, sele(`lp`, o.lp || `bas`, [[`bas`, `Sous le picto`], [`haut`, `Au-dessus`], [`droite`, `À droite`], [`gauche`, `À gauche`], [`centre`, `Au centre`]])) +
          f(`Taille texte`, inp(`ls`, o.ls || ``, `number`, `step="0.1" min="0" placeholder="auto"`)) +
          f(`Décalage`, `<div style="display:flex;gap:4px">${inp(`ldx`, o.ldx || 0, `number`, `step="0.5"`)}${inp(`ldy`, o.ldy || 0, `number`, `step="0.5"`)}</div>`) +
          `<h5>Symbole</h5>` + f(`Angle (°)`, inp(`rot`, o.rot || 0, `number`, `step="15"`)) + f(`Échelle`, inp(`s`, o.s || 1, `number`, `step="0.1" min="0.2" max="5"`)) +
          f(`Couleur`, col(`color`, o.color)) + f(`Trait (mm)`, inp(`lw`, o.lw || 0.35, `number`, `step="0.05" min="0.1" max="1.5"`));
      } else if (o.type === `line`) {
        title = `Trait`;
        body = f(`Couleur`, col(`color`, o.color)) + f(`Épaisseur`, inp(`w`, o.w || 0.7, `number`, `step="0.1" min="0.1" max="6"`)) +
          f(`Style`, sele(`dash`, o.dash || `solid`, [[`solid`, `Continu`], [`dash`, `Tirets`], [`dot`, `Pointillé`], [`dashdot`, `Tiret-point`]])) +
          f(`Flèche`, sele(`arrow`, o.arrow || `none`, [[`none`, `Aucune`], [`end`, `À la fin`], [`start`, `Au début`], [`both`, `Aux deux bouts`], [`mid`, `Au milieu`]])) +
          `<p style="color:var(--muted);font-size:11.5px;margin:8px 0 0">Glissez les carrés bleus pour modifier le tracé. Double-clic sur un segment : ajoute un sommet. Double-clic sur un sommet : le supprime.</p>`;
      } else if (o.type === `rect`) {
        title = `Cadre / zone`;
        body = f(`Titre`, inp(`title`, o.title || ``)) + f(`Taille titre`, inp(`ts`, o.ts || 3.5, `number`, `step="0.5" min="1"`)) + f(`Couleur`, col(`color`, o.color)) +
          f(`Épaisseur`, inp(`w`, o.w || 0.5, `number`, `step="0.1" min="0.1"`)) +
          f(`Style`, sele(`dash`, o.dash || `solid`, [[`solid`, `Continu`], [`dash`, `Tirets`], [`dot`, `Pointillé`], [`dashdot`, `Tiret-point`]])) +
          `<div class="f ck"><input type="checkbox" id="fillck"${o.fill ? ` checked` : ``}><label>Remplir</label>${col(`fill`, o.fill || `#e8eef7`)}</div>`;
      } else if (o.type === `text`) {
        title = `Texte`;
        body = `<div class="f" style="grid-template-columns:1fr"><textarea data-p="text" data-ty="s">${M.esc(o.text || ``)}</textarea></div>` +
          f(`Taille (mm)`, inp(`size`, o.size || 3.5, `number`, `step="0.5" min="1"`)) + f(`Couleur`, col(`color`, o.color)) +
          f(`Alignement`, sele(`align`, o.align || `start`, [[`start`, `Gauche`], [`middle`, `Centré`], [`end`, `Droite`]])) +
          f(`Angle (°)`, inp(`rot`, o.rot || 0, `number`, `step="15"`)) +
          `<div class="f ck"><input type="checkbox" data-p="bold" data-ty="b"${o.bold ? ` checked` : ``}><label style="grid-column:2/4">Gras</label></div>`;
      } else if (o.type === `table`) {
        title = `Tableau récapitulatif`;
        const cols = o.cols || M.TCOLS_DEFAULT, n = M.tableRows(doc, o).length;
        body = f(`Titre`, inp(`title`, o.title || ``)) + f(`Taille texte`, inp(`size`, o.size || 2.6, `number`, `min="1.5" max="6" step="0.1"`)) +
          f(`Équipements`, sele(`scope`, o.scope || `page`, [[`page`, `Cette feuille`], [`all`, `Toutes les feuilles`]])) +
          `<div class="f ck"><input type="checkbox" data-p="onlyFilled" data-ty="b"${o.onlyFilled !== false ? ` checked` : ``}><label style="grid-column:2/4">Seulement les pictos renseignés</label></div>` +
          `<h5>Colonnes</h5>` + Object.keys(M.TCOLS).map((k) => `<div class="f ck"><input type="checkbox" data-col="${k}"${cols.indexOf(k) >= 0 ? ` checked` : ``}><label style="grid-column:2/4">${M.esc(M.TCOLS[k])}</label></div>`).join(``) +
          `<p style="color:var(--muted);font-size:11.5px;margin:8px 0 0">` + n + ` ligne(s). Le tableau se met à jour avec les étiquettes des pictos (Réf., DN, Débit, Puissance, Modèle, Désignation).</p>` +
          `<div class="acts"><button data-ac="csv">Exporter en CSV</button></div>`;
      } else if (o.type === `legend`) {
        title = `Légende automatique`;
        const E = M.legendEntries(doc, o);
        const row = (r, nm) => `<div class="lg"><input type="checkbox" data-hid="${M.esc(r.key)}"${o.hidden && o.hidden[r.key] ? `` : ` checked`} title="Afficher dans la légende"><input type="text" data-note="${M.esc(r.key)}" value="${M.esc(r.text)}" placeholder="Texte de la légende"><span class="nm">${M.esc(nm)}</span></div>`;
        body = f(`Titre`, inp(`title`, o.title || ``)) + f(`Colonnes`, inp(`cols`, o.cols || 1, `number`, `min="1" max="4" step="1"`)) +
          f(`Largeur col.`, inp(`colw`, o.colw || 80, `number`, `min="40" max="200" step="5"`)) + f(`Taille texte`, inp(`size`, o.size || 2.6, `number`, `min="1.5" max="6" step="0.1"`)) +
          `<h5>Réseaux (traits utilisés)</h5>` + (E.lrows.length ? E.lrows.map((r) => row(r, `Trait ` + r.color + `, ` + r.w + ` mm`)).join(``) : `<p style="color:var(--muted);font-size:12px">Aucun trait dans le dessin.</p>`) +
          `<h5>Équipements (pictos utilisés)</h5>` + (E.srows.length ? E.srows.map((r) => row(r, S.byId[r.id].name)).join(``) : `<p style="color:var(--muted);font-size:12px">Aucun picto dans le dessin.</p>`);
      }
    } else {
      title = list.length + ` éléments sélectionnés`;
      body = `<h5>Alignement</h5><div class="acts">` +
        [[`l`, `Gauche`], [`c`, `Centre`], [`r`, `Droite`], [`t`, `Haut`], [`m`, `Milieu`], [`b`, `Bas`]].map((a) => `<button data-al="${a[0]}">${a[1]}</button>`).join(``) +
        `</div><h5>Répartition</h5><div class="acts"><button data-ds="x">Horizontale</button><button data-ds="y">Verticale</button></div>`;
    }
    body += `<h5>Actions</h5><div class="acts"><button data-ac="dup">Dupliquer</button><button data-ac="front">Premier plan</button><button data-ac="back">Arrière-plan</button>` +
      (list.length > 1 ? `<button data-ac="group">Grouper</button>` : ``) + (list.some((x) => x.g) ? `<button data-ac="ungroup">Dégrouper</button>` : ``) +
      `<button class="danger" data-ac="del">Supprimer</button></div>`;
    el.props.innerHTML = `<div class="ph2"><b>${M.esc(title)}</b><button class="minbtn" data-ac="min" title="Réduire ou agrandir">${min ? `+` : `–`}</button></div><div class="body">${body}</div>`;
    el.props.classList.toggle(`min`, min);
  }

  function setPath(o, path, val) {
    const parts = path.split(`.`);
    let t = o;
    for (let i = 0; i < parts.length - 1; i++) { if (typeof t[parts[i]] !== `object` || t[parts[i]] === null) t[parts[i]] = {}; t = t[parts[i]]; }
    t[parts[parts.length - 1]] = val;
  }
  function bindProps() {
    const p = el.props;
    const apply = (e, final) => {
      const t = e.target, o = firstSel(); if (!o) return;
      if (t.id === `fillck`) { o.fill = t.checked ? ($(`[data-p=fill]`, p).value) : ``; renderIds([o.id]); if (final) commit(); return; }
      if (t.dataset.col !== undefined) {
        if (o.type !== `table`) return;
        const cur2 = new Set(o.cols || M.TCOLS_DEFAULT);
        if (t.checked) cur2.add(t.dataset.col); else cur2.delete(t.dataset.col);
        o.cols = Object.keys(M.TCOLS).filter((k) => cur2.has(k));
        if (!o.cols.length) { o.cols = [t.dataset.col]; t.checked = true; }
        renderIds([o.id]); if (final) { commit(); renderProps(); } return;
      }
      if (t.dataset.hid !== undefined) { o.hidden = o.hidden || {}; o.hidden[t.dataset.hid] = !t.checked; renderIds([o.id]); if (final) commit(); return; }
      if (t.dataset.note !== undefined) { o.notes = o.notes || {}; o.notes[t.dataset.note] = t.value; renderIds([o.id]); if (final) commit(); return; }
      if (!t.dataset.p) return;
      let v = t.value;
      if (t.dataset.ty === `n`) { v = parseFloat(v); if (isNaN(v)) v = t.dataset.p === `ls` ? 0 : 0; }
      if (t.dataset.ty === `b`) v = t.checked;
      setPath(o, t.dataset.p, v);
      if (o.type === `rect` && t.dataset.p === `fill`) { const ck = $(`#fillck`, p); if (ck) ck.checked = true; }
      const ids = [o.id];
      if (o.type === `symbol` && (t.dataset.p === `rot` || t.dataset.p === `s`)) {
        const lines = attachedLines([o.id]);
        const origs = lines.map((l) => [l, clone(l)]);
        origs.forEach(([l, og]) => { fixLine(l, og); ids.push(l.id); });
      }
      renderIds(ids);
      if (final) { commit(); if (t.dataset.p === `cols` || t.dataset.p === `colw`) renderProps(); }
    };
    p.addEventListener(`input`, (e) => { if (e.target.type === `checkbox` || e.target.tagName === `SELECT`) return; apply(e, false); });
    p.addEventListener(`change`, (e) => { apply(e, true); if (e.target.id === `fillck` || e.target.dataset.hid !== undefined || e.target.dataset.p === `scope` || e.target.dataset.p === `onlyFilled`) renderProps(); });
    p.addEventListener(`click`, (e) => {
      const b = e.target.closest(`button`); if (!b) return;
      if (b.dataset.al) return alignSel(b.dataset.al);
      if (b.dataset.ds) return distributeSel(b.dataset.ds);
      const a = b.dataset.ac;
      if (a === `min`) { p.classList.toggle(`min`); return renderProps(); }
      if (a === `csv`) { const o = firstSel(); if (o && o.type === `table`) exportCsv(o); return; }
      if (a === `dup`) duplicateSel(); else if (a === `front`) reorder(`front`); else if (a === `back`) reorder(`back`);
      else if (a === `group`) groupSel(); else if (a === `ungroup`) ungroupSel(); else if (a === `del`) deleteSel();
    });
  }

  /* ============================================================
     Cartouche
     ============================================================ */
  function openModal(title, bodyHtml, onOk, okLabel) {
    el.modal.hidden = false;
    el.modal.innerHTML = `<div class="box" role="dialog" aria-modal="true" aria-label="${M.esc(title)}"><h3>${M.esc(title)}</h3><div class="mb">${bodyHtml}</div><div class="mf"><button data-m="cancel">Annuler</button><button class="pri" data-m="ok">${okLabel || `Valider`}</button></div></div>`;
    el.modal.onclick = (e) => {
      const b = e.target.closest(`[data-m]`);
      if (e.target === el.modal || (b && b.dataset.m === `cancel`)) { el.modal.hidden = true; el.modal.innerHTML = ``; }
      else if (b && b.dataset.m === `ok`) { onOk(); el.modal.hidden = true; el.modal.innerHTML = ``; }
    };
  }
  function openTitleBlock() {
    closeMenu();
    const f = doc.tb.f;
    const fld = (k, lab, full, ta) => `<div class="fld${full ? ` full` : ``}"><label>${lab}</label>${ta ? `<textarea rows="2" data-tf="${k}">${M.esc(f[k] || ``)}</textarea>` : `<input type="text" data-tf="${k}" value="${M.esc(f[k] || ``)}">`}</div>`;
    openModal(`Cartouche`, `<p class="help">Le cartouche est placé automatiquement en bas à droite du cadre, quelle que soit la taille de la feuille.</p>
      <div class="g2">
        <div class="fld full"><label>Logo</label><div class="logo"><span id="logoPrev">${doc.logo ? `<img src="${doc.logo.data}" alt="Logo">` : ``}</span><button type="button" id="btnLogo">Importer un logo…</button><button type="button" id="btnLogoDel">Retirer</button></div></div>
        ${fld(`client`, `Maître d'ouvrage`, true, true)}${fld(`operation`, `Opération`, true)}${fld(`titre`, `Titre du plan`, true)}
        ${fld(`lot`, `Lot / complément`)}${fld(`auteur`, `Dessiné par`)}${fld(`phase`, `Phase`)}${fld(`date`, `Date`)}${fld(`echelle`, `Échelle`)}${fld(`numero`, `N° de plan`)}${fld(`indice`, `Indice`)}
        <div class="fld"><label>Affichage</label><label style="color:var(--text);font-size:13px"><input type="checkbox" id="tbshow"${doc.tb.show ? ` checked` : ``}> Afficher le cartouche</label></div>
        ${doc.pages.length > 1 ? `<div class="fld full"><label style="color:var(--text);font-size:13px"><input type="checkbox" id="tball" checked> Appliquer à toutes les feuilles : maître d'ouvrage, opération, lot, dessiné par, phase, date</label></div>` : ``}
      </div>`, () => {
      $$(`[data-tf]`, el.modal).forEach((i) => { doc.tb.f[i.dataset.tf] = i.value; });
      doc.tb.show = $(`#tbshow`, el.modal).checked;
      const all = $(`#tball`, el.modal);
      if (all && all.checked) {
        M.flush(doc);
        doc.pages.forEach((pg) => { [`client`, `operation`, `lot`, `auteur`, `phase`, `date`].forEach((k) => { pg.tb.f[k] = doc.tb.f[k]; }); });
      }
      commit(); renderSheet();
    });
    $(`#btnLogo`).onclick = () => $(`#fileLogo`).click();
    $(`#btnLogoDel`).onclick = () => { doc.logo = null; commit(); M.RT.logoSrc = null; M.RT.logoJpeg = null; $(`#logoPrev`).innerHTML = ``; renderSheet(); };
  }

  /* ============================================================
     Divers
     ============================================================ */
  let toastT = null;
  function toast(msg) {
    const t = $(`#toast`);
    t.textContent = msg; t.hidden = false;
    clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 3800);
  }

  window.CVC = {
    get doc() { return doc; }, get sel() { return sel; }, get view() { return view; },
    addObj, renderAll, commit, placeSymbol, fitSheet, fitDrawing, setTool, newDocument, loadDoc, undo, redo,
    exportPdf, snapPoint, selectIds, deleteSel, rotateSel, mirrorSel, toggleLegend, toggleTable, byId,
    addPage, switchPage, delPage, dupPage, movePage, renamePage, togglePalette, saveCmd, chooseFile, openFile, newProject, get FS() { return FS; }, doSave
  };

  init();
})();
