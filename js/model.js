/* ============================================================
   Modele du document, construction des formes (SVG et PDF),
   cartouche, legende automatique, exports.
   Les formes produites sont communes a l affichage et aux exports :
     {k:`p`, c:commandes, s:trait, f:remplissage, w:epaisseur, d:tirets}
     {k:`t`, x, y(ligne de base), sz, tx, a, b, col, r}
     {k:`i`, x, y, w, h, src}
     {k:`h`, c, open}   zone sensible (edition uniquement)
   ============================================================ */
(function () {
  const S = window.SYM, P = window.PDFW;
  const r3 = S.r3;
  const FORMATS = { A0: [841, 1189], A1: [594, 841], A2: [420, 594], A3: [297, 420], A4: [210, 297], A5: [148, 210] };
  const RT = { logoJpeg: null, logoSrc: null };

  const esc = (t) => String(t).replace(/&/g, `&amp;`).replace(/</g, `&lt;`).replace(/>/g, `&gt;`).replace(/"/g, `&quot;`);

  const TB_FIELDS = { client: ``, operation: ``, titre: ``, lot: ``, auteur: ``, phase: ``, date: ``, echelle: ``, numero: ``, indice: `` };
  function newPage(name) {
    return {
      name: name || `Feuille 1`,
      sheet: { format: `A3`, orient: `landscape`, cw: 210, ch: 297, margin: 10, frame: true },
      tb: { show: true, f: Object.assign({}, TB_FIELDS, { date: new Date().toLocaleDateString(`fr-FR`) }) },
      objs: []
    };
  }
  /* doc.sheet, doc.tb et doc.objs pointent sur la feuille active (doc.pages[doc.cur]) */
  function newDoc() {
    const pg = newPage(`Feuille 1`);
    return {
      app: `synoptique-cvc`, v: 2,
      grid: { show: true, size: 5, style: `dots`, snap: true, color: `#7b8794`, opacity: 0.8 },
      logo: null, pages: [pg], cur: 0, sheet: pg.sheet, tb: pg.tb, objs: pg.objs, customSyms: [], seq: 1
    };
  }
  function flush(doc) {
    if (!doc.pages) return;
    const p = doc.pages[doc.cur];
    if (p) { p.sheet = doc.sheet; p.tb = doc.tb; p.objs = doc.objs; }
  }
  function activate(doc, i) {
    doc.cur = Math.max(0, Math.min(i, doc.pages.length - 1));
    const p = doc.pages[doc.cur];
    doc.sheet = p.sheet; doc.tb = p.tb; doc.objs = p.objs;
  }
  function pageDoc(doc, i) {
    if (i === doc.cur) return doc;
    const p = doc.pages[i];
    return { grid: doc.grid, logo: doc.logo, sheet: p.sheet, tb: p.tb, objs: p.objs, pages: doc.pages, cur: i };
  }
  function pagesOf(doc) {
    if (!doc.pages) return [{ name: ``, objs: doc.objs }];
    return doc.pages.map((p, i) => ({ name: p.name, objs: i === doc.cur ? doc.objs : p.objs }));
  }

  function sheetSize(doc) {
    const s = doc.sheet;
    const f = s.format === `custom` ? [Math.max(50, s.cw || 210), Math.max(50, s.ch || 297)] : (FORMATS[s.format] || FORMATS.A3);
    const a = Math.min(f[0], f[1]), b = Math.max(f[0], f[1]);
    return s.orient === `portrait` ? [a, b] : [b, a];
  }

  function dashArr(name, w) {
    const k = Math.max(1, (w || 0.5) / 0.5);
    if (name === `dash` || name === `d`) return [3 * k, 1.5 * k];
    if (name === `dot`) return [0.5 * k, 1.2 * k];
    if (name === `dashdot`) return [3 * k, k, 0.5 * k, k];
    return null;
  }

  /* ---------- Symboles ---------- */
  function trig(deg) {
    const r = ((deg % 360) + 360) % 360;
    if (r === 0) return [1, 0];
    if (r === 90) return [0, 1];
    if (r === 180) return [-1, 0];
    if (r === 270) return [0, -1];
    const a = r * Math.PI / 180;
    return [Math.cos(a), Math.sin(a)];
  }
  function symM(o) {
    const s = o.s || 1, fx = o.fx ? -1 : 1, t = trig(o.rot || 0);
    return [t[0] * s * fx, t[1] * s * fx, -t[1] * s, t[0] * s, o.x, o.y];
  }
  function portWorld(o, i) {
    const d = S.byId[o.sym];
    if (!d || !d.ports[i]) return [o.x, o.y];
    return S.ap(symM(o), d.ports[i][0], d.ports[i][1]);
  }
  function symBBox(o) {
    const d = S.byId[o.sym];
    const b = d ? d.bb : [-5, -5, 5, 5];
    const m = symM(o);
    const cs = [[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]]].map((p) => S.ap(m, p[0], p[1]));
    return [Math.min(...cs.map((p) => p[0])), Math.min(...cs.map((p) => p[1])), Math.max(...cs.map((p) => p[0])), Math.max(...cs.map((p) => p[1]))];
  }

  function symShapes(o, opt) {
    opt = opt || {};
    const d = S.byId[o.sym];
    const out = [];
    const col = o.color || `#000000`, lw = o.lw || 0.35, sc = o.s || 1;
    if (!d) {
      out.push({ k: `p`, c: [[`M`, o.x - 5, o.y - 5], [`L`, o.x + 5, o.y - 5], [`L`, o.x + 5, o.y + 5], [`L`, o.x - 5, o.y + 5], [`Z`]], s: `#cc0000`, f: null, w: 0.3, d: [1, 1] });
      out.push({ k: `t`, x: o.x, y: o.y + 1.2, sz: 3.4, tx: `?`, a: `middle`, col: `#cc0000` });
    } else {
      const m = symM(o);
      for (const sh of d.shapes) {
        if (sh.t) {
          const p = S.ap(m, sh.x, sh.y), sz = sh.s * sc;
          out.push({ k: `t`, x: p[0], y: p[1] + 0.36 * sz, sz, tx: sh.txt, a: `middle`, b: sh.b, col });
        } else {
          const w = lw * sh.m;
          out.push({ k: `p`, c: S.xfCmds(sh.c, m), s: col, f: sh.f === `ink` ? col : (sh.f === `paper` ? `#ffffff` : null), w, d: dashArr(sh.dash, w) });
        }
      }
    }
    out.push.apply(out, labelShapes(o));
    if (opt.edit) {
      const b = symBBox(o);
      const pad = 1, w = b[2] - b[0], h = b[3] - b[1];
      const ex = Math.max(0, (4 - w) / 2), ey = Math.max(0, (4 - h) / 2);
      out.push({ k: `h`, c: [[`M`, b[0] - pad - ex, b[1] - pad - ey], [`L`, b[2] + pad + ex, b[1] - pad - ey], [`L`, b[2] + pad + ex, b[3] + pad + ey], [`L`, b[0] - pad - ex, b[3] + pad + ey], [`Z`]] });
    }
    return out;
  }

  function labelLines(o) {
    const p = o.p || {}, sh = o.sh || {};
    const on = (k) => sh[k] !== false && p[k];
    const out = [];
    let l1 = on(`ref`) ? p.ref : ``;
    if (on(`dn`)) l1 = (l1 ? l1 + ` - ` : ``) + `DN ` + p.dn;
    if (l1) out.push(l1);
    const l2 = [on(`debit`) ? p.debit : ``, on(`puiss`) ? p.puiss : ``].filter(Boolean).join(` - `);
    if (l2) out.push(l2);
    if (on(`modele`)) out.push(p.modele);
    if (on(`note`)) String(p.note).split(`\n`).forEach((l) => { if (l) out.push(l); });
    return out;
  }
  function labelBox(o) {
    const d = S.byId[o.sym] || {};
    const lines = labelLines(o);
    if (!lines.length) return null;
    const sz = o.ls || (d.lab && d.lab.size) || 2.5;
    const pos = o.lp || (d.lab && d.lab.pos) || `bas`;
    const b = symBBox(o), cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2;
    const n = lines.length, lh = sz * 1.2;
    let x, a, y0;
    if (pos === `haut`) { x = cx; a = `middle`; y0 = b[1] - 0.8 - (n - 1) * lh; }
    else if (pos === `droite`) { x = b[2] + 1.5; a = `start`; y0 = cy - (n - 1) * lh / 2 + sz * 0.35; }
    else if (pos === `gauche`) { x = b[0] - 1.5; a = `end`; y0 = cy - (n - 1) * lh / 2 + sz * 0.35; }
    else if (pos === `centre`) { x = cx; a = `middle`; y0 = cy - (n - 1) * lh / 2 + sz * 0.35; }
    else { x = cx; a = `middle`; y0 = b[3] + sz * 1.05; }
    x += o.ldx || 0; y0 += o.ldy || 0;
    return { lines, sz, lh, x, y0, a };
  }
  function labelShapes(o) {
    const L = labelBox(o);
    if (!L) return [];
    return L.lines.map((t, i) => ({ k: `t`, x: L.x, y: L.y0 + i * L.lh, sz: L.sz, tx: t, a: L.a, col: o.lcol || `#000000` }));
  }

  /* ---------- Traits ---------- */
  function arrowHead(tx, ty, dx, dy, sz, col) {
    const n = Math.hypot(dx, dy) || 1; dx /= n; dy /= n;
    const bx = tx - dx * sz, by = ty - dy * sz, px = -dy * sz * 0.38, py = dx * sz * 0.38;
    return { k: `p`, c: [[`M`, tx, ty], [`L`, bx + px, by + py], [`L`, bx - px, by - py], [`Z`]], s: col, f: col, w: 0.05, d: null };
  }
  function lineShapes(o, opt) {
    const pts = o.pts;
    if (!pts || pts.length < 2) return [];
    const w = o.w || 0.7, col = o.color || `#000000`;
    const c = pts.map((p, i) => [i ? `L` : `M`, p[0], p[1]]);
    const out = [{ k: `p`, c, s: col, f: null, w, d: dashArr(o.dash, w) }];
    const sz = Math.max(2.6, w * 4);
    const ar = o.arrow || `none`;
    const n = pts.length;
    if (ar === `end` || ar === `both`) out.push(arrowHead(pts[n - 1][0], pts[n - 1][1], pts[n - 1][0] - pts[n - 2][0], pts[n - 1][1] - pts[n - 2][1], sz, col));
    if (ar === `start` || ar === `both`) out.push(arrowHead(pts[0][0], pts[0][1], pts[0][0] - pts[1][0], pts[0][1] - pts[1][1], sz, col));
    if (ar === `mid`) {
      let best = 0, bi = 0;
      for (let i = 0; i < n - 1; i++) { const l = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]); if (l > best) { best = l; bi = i; } }
      const a = pts[bi], b = pts[bi + 1], dx = (b[0] - a[0]) / (best || 1), dy = (b[1] - a[1]) / (best || 1);
      const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
      out.push(arrowHead(mx + dx * sz / 2, my + dy * sz / 2, dx, dy, sz, col));
    }
    if (opt && opt.edit) out.push({ k: `h`, c, open: true });
    return out;
  }

  function rectCmds(x, y, w, h) {
    return [[`M`, x, y], [`L`, x + w, y], [`L`, x + w, y + h], [`L`, x, y + h], [`Z`]];
  }
  function rectShapes(o, opt) {
    const w = o.w || 0.5, c = rectCmds(o.x, o.y, o.rw, o.rh);
    const out = [{ k: `p`, c, s: o.color || `#000000`, f: o.fill || null, w, d: dashArr(o.dash, w) }];
    if (o.title) out.push({ k: `t`, x: o.x + 2, y: o.y + (o.ts || 3.5) + 1, sz: o.ts || 3.5, tx: o.title, a: `start`, b: true, col: o.color || `#000000` });
    if (opt && opt.edit) {
      if (o.fill) out.push({ k: `h`, c });
      else out.push({ k: `h`, c: c.concat([[`L`, o.x, o.y]]), open: true });
    }
    return out;
  }

  /* ---------- Textes libres ---------- */
  function textInfo(o) {
    const sz = o.size || 3.5, lines = String(o.text || ``).split(`\n`);
    let w = 0;
    for (const l of lines) w = Math.max(w, P.textWidth(l, sz, o.bold));
    return { sz, lines, w: Math.max(w, 2), h: lines.length * sz * 1.2 };
  }
  function textShapes(o, opt) {
    const t = textInfo(o), th = (o.rot || 0) * Math.PI / 180, c = Math.cos(th), s = Math.sin(th);
    const out = [];
    t.lines.forEach((l, i) => {
      const dy = t.sz * 0.85 + i * t.sz * 1.2;
      out.push({ k: `t`, x: o.x - dy * s, y: o.y + dy * c, sz: t.sz, tx: l, a: o.align || `start`, b: o.bold, col: o.color || `#000000`, r: o.rot || 0 });
    });
    if (opt && opt.edit) {
      const af = o.align === `middle` ? 0.5 : (o.align === `end` ? 1 : 0);
      const loc = [[-t.w * af, 0], [t.w * (1 - af), 0], [t.w * (1 - af), t.h], [-t.w * af, t.h]];
      const cc = loc.map((p, i) => [i ? `L` : `M`, o.x + p[0] * c - p[1] * s, o.y + p[0] * s + p[1] * c]);
      cc.push([`Z`]);
      out.push({ k: `h`, c: cc });
    }
    return out;
  }

  /* ---------- Legende automatique ---------- */
  function wrap(text, size, maxw, bold) {
    const out = [];
    for (const para of String(text).split(`\n`)) {
      const words = para.split(/\s+/).filter(Boolean);
      let cur = ``;
      for (const w of words) {
        const t = cur ? cur + ` ` + w : w;
        if (P.textWidth(t, size, bold) <= maxw || !cur) cur = t; else { out.push(cur); cur = w; }
      }
      out.push(cur);
    }
    return out.length ? out : [``];
  }
  const lineKey = (l) => `${l.color || `#000000`}|${l.w || 0.7}|${l.dash || `solid`}`;

  function legendEntries(doc, o) {
    const hidden = o.hidden || {}, notes = o.notes || {};
    const syms = [], seenS = new Set(), lines = [], seenL = new Set();
    for (const ob of doc.objs) {
      if (ob.type === `symbol` && !seenS.has(ob.sym) && S.byId[ob.sym]) { seenS.add(ob.sym); syms.push(ob.sym); }
      if (ob.type === `line`) { const k = lineKey(ob); if (!seenL.has(k)) { seenL.add(k); lines.push(ob); } }
    }
    syms.sort((a, b) => (S.catIndex(S.byId[a].cat) - S.catIndex(S.byId[b].cat)) || S.byId[a].name.localeCompare(S.byId[b].name, `fr`));
    const rows = [];
    const lrows = lines.map((l) => ({ k: `l`, key: `l:` + lineKey(l), color: l.color || `#000000`, w: l.w || 0.7, dash: l.dash, text: notes[`l:` + lineKey(l)] || `` }));
    const srows = syms.map((id) => ({ k: `s`, key: `s:` + id, id, text: notes[`s:` + id] || S.byId[id].name }));
    const all = lrows.concat(srows);
    return { lrows, srows, all, rows, hidden };
  }

  function legendBuild(doc, o, edit) {
    const size = o.size || 2.6, cols = Math.max(1, o.cols || 1), colw = o.colw || 80;
    const E = legendEntries(doc, o);
    const rows = [];
    const addGroup = (title, arr) => {
      const vis = arr.filter((r) => !E.hidden[r.key]);
      if (!vis.length) return;
      rows.push({ k: `h`, text: title, h: 6 });
      for (const r of vis) {
        const t = r.text || (edit && r.k === `l` ? `(texte à saisir)` : ``);
        const lines = wrap(t, size, colw - 20, false);
        rows.push(Object.assign({}, r, { lines, ph: !r.text, h: Math.max(7, lines.length * size * 1.2 + 2.4) }));
      }
    };
    addGroup(`Réseaux`, E.lrows);
    addGroup(`Équipements`, E.srows);
    const total = rows.reduce((a, r) => a + r.h, 0), target = total / cols;
    const colsArr = [[]]; let acc = 0, ci = 0, hs = [0];
    for (const r of rows) {
      if (acc + r.h / 2 > target && colsArr[ci].length && ci < cols - 1) { ci++; colsArr.push([]); hs.push(0); acc = 0; }
      colsArr[ci].push(r); acc += r.h; hs[ci] += r.h;
    }
    const titleH = 8;
    const W = colw * colsArr.length, H = titleH + Math.max(6, ...hs) + 2;
    const out = [];
    out.push({ k: `p`, c: rectCmds(o.x, o.y, W, H), s: `#000000`, f: `#ffffff`, w: 0.35, d: null });
    out.push({ k: `t`, x: o.x + 3, y: o.y + 5.4, sz: 3.4, tx: o.title || `LÉGENDE`, a: `start`, b: true, col: `#000000` });
    out.push({ k: `p`, c: [[`M`, o.x, o.y + titleH], [`L`, o.x + W, o.y + titleH]], s: `#000000`, f: null, w: 0.25, d: null });
    colsArr.forEach((col, i) => {
      let y = o.y + titleH + 1;
      const x = o.x + i * colw;
      for (const r of col) {
        if (r.k === `h`) {
          out.push({ k: `t`, x: x + 2, y: y + 4, sz: size * 0.95, tx: r.text, a: `start`, b: true, col: `#444444` });
        } else {
          const cy = y + r.h / 2;
          if (r.k === `l`) {
            out.push({ k: `p`, c: [[`M`, x + 2, cy], [`L`, x + 14, cy]], s: r.color, f: null, w: r.w, d: dashArr(r.dash, r.w) });
          } else {
            const d = S.byId[r.id], bw = d.bb[2] - d.bb[0], bh = d.bb[3] - d.bb[1];
            const sc = Math.min(12 / Math.max(bw, 0.1), 5.6 / Math.max(bh, 0.1), 1);
            const bx = (d.bb[0] + d.bb[2]) / 2, by = (d.bb[1] + d.bb[3]) / 2;
            const icon = symShapes({ sym: r.id, x: x + 8 - bx * sc, y: cy - by * sc, s: sc, lw: 0.25, rot: 0, p: {}, sh: {} }, {});
            icon.forEach((s) => out.push(s));
          }
          const n = r.lines.length;
          r.lines.forEach((l, j) => {
            out.push({ k: `t`, x: x + 17, y: cy - (n - 1) * size * 0.6 + j * size * 1.2 + size * 0.35, sz: size, tx: l, a: `start`, col: r.ph ? `#a0a7b0` : `#000000` });
          });
        }
        y += r.h;
      }
    });
    if (edit) out.push({ k: `h`, c: rectCmds(o.x, o.y, W, H) });
    return { shapes: out, w: W, h: H };
  }

  /* ---------- Tableau recapitulatif des equipements ---------- */
  const TCOLS = { ref: `Repère`, desig: `Désignation`, type: `Équipement`, dn: `DN`, debit: `Débit`, puiss: `Puissance`, modele: `Marque / modèle`, note: `Observations`, feuille: `Feuille` };
  const TCOLS_DEFAULT = [`ref`, `desig`, `type`, `dn`, `debit`, `puiss`, `modele`];
  function tableRows(doc, o) {
    const pgs = o.scope === `all` ? pagesOf(doc) : [{ name: doc.pages && doc.pages[doc.cur] ? doc.pages[doc.cur].name : ``, objs: doc.objs }];
    const rows = [];
    for (const pg of pgs) {
      for (const ob of pg.objs) {
        if (ob.type !== `symbol`) continue;
        const p = ob.p || {}, d = S.byId[ob.sym];
        if (o.onlyFilled !== false && !(p.ref || p.dn || p.debit || p.puiss || p.modele || p.desig || p.note)) continue;
        rows.push({ ref: p.ref || ``, desig: p.desig || ``, type: d ? d.name : ``, dn: p.dn || ``, debit: p.debit || ``, puiss: p.puiss || ``, modele: p.modele || ``, note: p.note || ``, feuille: pg.name || `` });
      }
    }
    const key = (r) => r.ref || `\uffff`;
    rows.sort((a, b) => key(a).localeCompare(key(b), `fr`, { numeric: true }) || a.type.localeCompare(b.type, `fr`));
    return rows;
  }
  function tableBuild(doc, o, edit) {
    const size = o.size || 2.6, pad = 1.5, maxw = 55;
    const cols = (o.cols && o.cols.length ? o.cols : TCOLS_DEFAULT).filter((k) => TCOLS[k]);
    const rows = tableRows(doc, o);
    const widths = cols.map((k) => {
      let w = P.textWidth(TCOLS[k], size, true);
      for (const r of rows) for (const l of wrap(r[k], size, maxw - 2 * pad, false)) w = Math.max(w, P.textWidth(l, size, false));
      return Math.min(w, maxw - 2 * pad) + 2 * pad;
    });
    let W = widths.reduce((a, b) => a + b, 0);
    if (W < 70) { const f = 70 / (W || 1); for (let i = 0; i < widths.length; i++) widths[i] *= f; W = 70; }
    const titleH = o.title ? 8 : 0, headH = size * 1.2 + 2.4;
    const cells = rows.map((r) => {
      const ls = cols.map((k, i) => wrap(r[k], size, widths[i] - 2 * pad, false));
      return { ls, h: Math.max(...ls.map((l) => l.length)) * size * 1.2 + 2 };
    });
    const bodyH = cells.reduce((a, c) => a + c.h, 0) + (rows.length ? 0 : (edit ? 7 : 0));
    const H = titleH + headH + bodyH;
    const out = [];
    out.push({ k: `p`, c: rectCmds(o.x, o.y, W, H), s: `#000000`, f: `#ffffff`, w: 0.35, d: null });
    if (o.title) {
      out.push({ k: `t`, x: o.x + 2, y: o.y + 5.4, sz: 3.4, tx: o.title, a: `start`, b: true, col: `#000000` });
      out.push({ k: `p`, c: [[`M`, o.x, o.y + titleH], [`L`, o.x + W, o.y + titleH]], s: `#000000`, f: null, w: 0.25, d: null });
    }
    const y0 = o.y + titleH;
    out.push({ k: `p`, c: rectCmds(o.x, y0, W, headH), s: `#000000`, f: `#eceff3`, w: 0.25, d: null });
    let x = o.x;
    cols.forEach((k, i) => {
      out.push({ k: `t`, x: x + pad, y: y0 + headH / 2 + size * 0.35, sz: size, tx: TCOLS[k], a: `start`, b: true, col: `#000000` });
      x += widths[i];
      if (i < cols.length - 1) out.push({ k: `p`, c: [[`M`, x, y0], [`L`, x, o.y + H]], s: `#000000`, f: null, w: 0.2, d: null });
    });
    let y = y0 + headH;
    cells.forEach((c) => {
      out.push({ k: `p`, c: [[`M`, o.x, y], [`L`, o.x + W, y]], s: `#000000`, f: null, w: 0.15, d: null });
      let cx = o.x;
      c.ls.forEach((ls, i) => {
        ls.forEach((l, j) => out.push({ k: `t`, x: cx + pad, y: y + 1 + size * 0.85 + j * size * 1.2, sz: size, tx: l, a: `start`, col: `#000000` }));
        cx += widths[i];
      });
      y += c.h;
    });
    if (!rows.length && edit) {
      out.push({ k: `p`, c: [[`M`, o.x, y], [`L`, o.x + W, y]], s: `#000000`, f: null, w: 0.15, d: null });
      out.push({ k: `t`, x: o.x + pad, y: y + 4.6, sz: size, tx: `(aucun équipement renseigné : saisissez les étiquettes des pictos)`, a: `start`, col: `#a0a7b0` });
    }
    if (edit) out.push({ k: `h`, c: rectCmds(o.x, o.y, W, H) });
    return { shapes: out, w: W, h: H, rows, cols };
  }

  /* ---------- Cartouche ---------- */
  function fitText(txt, maxw, size, maxLines, minSize, bold) {
    let sz = size;
    for (; ;) {
      const lines = wrap(txt, sz, maxw, bold);
      if (lines.length <= maxLines || sz <= minSize) return { sz, lines: lines.slice(0, maxLines) };
      sz -= 0.2;
    }
  }
  function tbLayout(doc) {
    const [pw, ph] = sheetSize(doc), m = doc.sheet.margin;
    const W = Math.min(180, pw - 2 * m), H = 60, x0 = pw - m - W, y0 = ph - m - H;
    const k = W / 180, cells = [];
    let y = y0;
    cells.push({ x: x0, y, w: 45 * k, h: 20, key: `logo` });
    cells.push({ x: x0 + 45 * k, y, w: W - 45 * k, h: 20, key: `client`, label: `MAÎTRE D'OUVRAGE`, sz: 3.4 }); y += 20;
    cells.push({ x: x0, y, w: W, h: 10, key: `operation`, label: `OPÉRATION`, sz: 3.6, b: true }); y += 10;
    cells.push({ x: x0, y, w: W, h: 12, key: `titre`, label: `TITRE DU PLAN`, sz: 5, b: true }); y += 12;
    cells.push({ x: x0, y, w: W * 2 / 3, h: 9, key: `lot`, label: `LOT / COMPLÉMENT`, sz: 3 });
    cells.push({ x: x0 + W * 2 / 3, y, w: W / 3, h: 9, key: `auteur`, label: `DESSINÉ PAR`, sz: 3 }); y += 9;
    const fr = [[`phase`, `PHASE`, 30], [`date`, `DATE`, 35], [`echelle`, `ÉCHELLE`, 30], [`numero`, `N° PLAN`, 55], [`indice`, `INDICE`, 30]];
    let x = x0;
    for (const f of fr) { const w = f[2] * k; cells.push({ x, y, w, h: 9, key: f[0], label: f[1], sz: 3.2 }); x += w; }
    return { x0, y0, W, H, cells };
  }
  function tbShapes(doc, edit) {
    if (!doc.tb.show) return [];
    const L = tbLayout(doc), out = [];
    out.push({ k: `p`, c: rectCmds(L.x0, L.y0, L.W, L.H), s: `#000000`, f: `#ffffff`, w: 0.5, d: null });
    for (const c of L.cells) {
      out.push({ k: `p`, c: rectCmds(c.x, c.y, c.w, c.h), s: `#000000`, f: null, w: 0.25, d: null });
      if (c.key === `logo`) {
        const lg = doc.logo;
        if (lg && lg.w && lg.h) {
          const aw = c.w - 4, ah = c.h - 4, sc = Math.min(aw / lg.w, ah / lg.h);
          const w = lg.w * sc, h = lg.h * sc;
          out.push({ k: `i`, x: c.x + (c.w - w) / 2, y: c.y + (c.h - h) / 2, w, h, src: lg.data, jpeg: RT.logoJpeg });
        } else if (edit) out.push({ k: `t`, x: c.x + c.w / 2, y: c.y + c.h / 2 + 1, sz: 3, tx: `Logo`, a: `middle`, col: `#b0b6bd` });
        continue;
      }
      out.push({ k: `t`, x: c.x + 1.2, y: c.y + 2.5, sz: 1.8, tx: c.label, a: `start`, col: `#555555` });
      const val = doc.tb.f[c.key] || ``;
      if (!val) continue;
      const maxLines = Math.max(1, Math.floor((c.h - 3.4) / (c.sz * 1.15)));
      const ft = fitText(val, c.w - 2.4, c.sz, maxLines, 1.8, c.b);
      const bh = ft.lines.length * ft.sz * 1.15, top = c.y + 3.2 + ((c.h - 3.2) - bh) / 2;
      ft.lines.forEach((l, i) => out.push({ k: `t`, x: c.x + 1.2, y: top + ft.sz * 0.85 + i * ft.sz * 1.15, sz: ft.sz, tx: l, a: `start`, b: c.b, col: `#000000` }));
    }
    return out;
  }

  /* ---------- Feuille ---------- */
  function sheetShapes(doc) {
    const [pw, ph] = sheetSize(doc), m = doc.sheet.margin;
    const out = [{ k: `p`, c: rectCmds(0, 0, pw, ph), s: null, f: `#ffffff`, w: 0, d: null }];
    if (doc.sheet.frame) out.push({ k: `p`, c: rectCmds(m, m, pw - 2 * m, ph - 2 * m), s: `#000000`, f: null, w: 0.5, d: null });
    return out;
  }

  /* ---------- Objets ---------- */
  function objShapes(o, doc, opt) {
    if (o.off) return [];
    if (o.type === `symbol`) return symShapes(o, opt);
    if (o.type === `line`) return lineShapes(o, opt);
    if (o.type === `rect`) return rectShapes(o, opt);
    if (o.type === `text`) return textShapes(o, opt);
    if (o.type === `legend`) return legendBuild(doc, o, opt && opt.edit).shapes;
    if (o.type === `table`) return tableBuild(doc, o, opt && opt.edit).shapes;
    return [];
  }

  function bboxObj(o, doc) {
    if (o.type === `symbol`) {
      const b = symBBox(o), L = labelBox(o);
      if (L) {
        let w = 0;
        for (const l of L.lines) w = Math.max(w, P.textWidth(l, L.sz, false));
        const af = L.a === `middle` ? 0.5 : (L.a === `end` ? 1 : 0);
        b[0] = Math.min(b[0], L.x - w * af); b[2] = Math.max(b[2], L.x + w * (1 - af));
        b[1] = Math.min(b[1], L.y0 - L.sz); b[3] = Math.max(b[3], L.y0 + (L.lines.length - 1) * L.lh + L.sz * 0.3);
      }
      return b;
    }
    if (o.type === `line`) {
      const xs = o.pts.map((p) => p[0]), ys = o.pts.map((p) => p[1]);
      return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
    }
    if (o.type === `rect`) return [o.x, o.y, o.x + o.rw, o.y + o.rh];
    if (o.type === `text`) {
      const t = textInfo(o), th = (o.rot || 0) * Math.PI / 180, c = Math.cos(th), s = Math.sin(th);
      const af = o.align === `middle` ? 0.5 : (o.align === `end` ? 1 : 0);
      const cs = [[-t.w * af, 0], [t.w * (1 - af), 0], [t.w * (1 - af), t.h], [-t.w * af, t.h]].map((p) => [o.x + p[0] * c - p[1] * s, o.y + p[0] * s + p[1] * c]);
      return [Math.min(...cs.map((p) => p[0])), Math.min(...cs.map((p) => p[1])), Math.max(...cs.map((p) => p[0])), Math.max(...cs.map((p) => p[1]))];
    }
    if (o.type === `legend`) { const L = legendBuild(doc, o, false); return [o.x, o.y, o.x + L.w, o.y + L.h]; }
    if (o.type === `table`) { const L = tableBuild(doc, o, false); return [o.x, o.y, o.x + L.w, o.y + L.h]; }
    return [0, 0, 0, 0];
  }

  /* Milieu du bord haut de la forme (avant rotation), ramene dans le plan.
     (ux, uy) est le vecteur unitaire qui pointe vers le haut de la forme tournee. */
  function rotAnchor(o) {
    let lx, ly;
    if (o.type === `text`) {
      const t = textInfo(o), af = o.align === `middle` ? 0.5 : (o.align === `end` ? 1 : 0);
      lx = t.w * (0.5 - af); ly = 0;
    } else {
      const b = symBBox(Object.assign({}, o, { rot: 0 }));
      lx = (b[0] + b[2]) / 2 - o.x; ly = b[1] - o.y;
    }
    const th = (o.rot || 0) * Math.PI / 180, c = Math.cos(th), s = Math.sin(th);
    return { bx: o.x + lx * c - ly * s, by: o.y + lx * s + ly * c, ux: s, uy: -c };
  }

  /* ---------- Jonctions (points sur les piquages en T) ----------
     Index spatial par cellules de 20 mm : cout proportionnel au nombre de traits. */
  function junctionShapes(doc) {
    const lines = doc.objs.filter((o) => o.type === `line` && o.pts.length >= 2);
    if (lines.length < 2) return [];
    const CELL = 20, cells = new Map(), epCount = new Map();
    const ck = (i, j) => i * 100003 + j;
    const pk = (p) => r3(p[0]) + `_` + r3(p[1]);
    lines.forEach((l, li) => {
      for (const e of [0, l.pts.length - 1]) { const k = pk(l.pts[e]); epCount.set(k, (epCount.get(k) || 0) + 1); }
      for (let i = 0; i < l.pts.length - 1; i++) {
        const a = l.pts[i], b = l.pts[i + 1];
        const i0 = Math.floor((Math.min(a[0], b[0]) - 0.1) / CELL), i1 = Math.floor((Math.max(a[0], b[0]) + 0.1) / CELL);
        const j0 = Math.floor((Math.min(a[1], b[1]) - 0.1) / CELL), j1 = Math.floor((Math.max(a[1], b[1]) + 0.1) / CELL);
        for (let x = i0; x <= i1; x++) for (let y = j0; y <= j1; y++) {
          const k = ck(x, y); let arr = cells.get(k);
          if (!arr) { arr = []; cells.set(k, arr); }
          arr.push([li, i]);
        }
      }
    });
    const onSeg = (p, a, b) => {
      const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy;
      if (l2 < 1e-9) return false;
      const t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2;
      if (t < -1e-6 || t > 1 + 1e-6) return false;
      return Math.hypot(a[0] + t * dx - p[0], a[1] + t * dy - p[1]) < 0.05;
    };
    const near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.05;
    const out = [], seen = new Set();
    lines.forEach((l, li) => {
      for (const idx of [0, l.pts.length - 1]) {
        const p = l.pts[idx], key = pk(p);
        if (seen.has(key)) continue;
        let inc = epCount.get(key) || 1, col = l.color || `#000000`, wmax = l.w || 0.7;
        const cand = cells.get(ck(Math.floor(p[0] / CELL), Math.floor(p[1] / CELL))) || [];
        const done = new Set();
        for (const [mi, si] of cand) {
          if (mi === li || done.has(mi)) continue;
          const m = lines[mi];
          if (near(p, m.pts[0]) || near(p, m.pts[m.pts.length - 1])) { wmax = Math.max(wmax, m.w || 0.7); continue; }
          if (onSeg(p, m.pts[si], m.pts[si + 1])) { done.add(mi); inc += 2; col = m.color || col; wmax = Math.max(wmax, m.w || 0.7); }
        }
        if (inc >= 3) {
          seen.add(key);
          const r = Math.max(0.9, wmax * 0.9);
          out.push({ k: `p`, c: S.ellipseCmds(p[0], p[1], r, r), s: col, f: col, w: 0.05, d: null });
        }
      }
    });
    return out;
  }

  /* ---------- Ensemble des formes pour l export ---------- */
  function exportShapes(doc) {
    let out = sheetShapes(doc);
    for (const o of doc.objs) out = out.concat(objShapes(o, doc, { edit: false }));
    out = out.concat(junctionShapes(doc));
    out = out.concat(tbShapes(doc, false));
    return out;
  }

  /* ---------- Rendu SVG ---------- */
  function shapeSvg(s) {
    if (s.k === `p`) {
      return `<path d="${S.cmdsToD(s.c)}" fill="${s.f || `none`}" stroke="${s.s || `none`}" stroke-width="${r3(s.w || 0)}"${s.d ? ` stroke-dasharray="${s.d.map(r3).join(` `)}"` : ``} stroke-linejoin="round"/>`;
    }
    if (s.k === `t`) {
      return `<text x="${r3(s.x)}" y="${r3(s.y)}" font-size="${r3(s.sz)}" font-family="Helvetica, Arial, sans-serif"${s.b ? ` font-weight="bold"` : ``} text-anchor="${s.a || `start`}" fill="${s.col || `#000000`}"${s.r ? ` transform="rotate(${r3(s.r)} ${r3(s.x)} ${r3(s.y)})"` : ``}>${esc(s.tx)}</text>`;
    }
    if (s.k === `i`) return `<image href="${s.src}" x="${r3(s.x)}" y="${r3(s.y)}" width="${r3(s.w)}" height="${r3(s.h)}" preserveAspectRatio="none"/>`;
    if (s.k === `h`) return `<path class="hit${s.open ? ` hl` : ``}" d="${S.cmdsToD(s.c)}"/>`;
    return ``;
  }
  const shapesSvg = (arr) => arr.map(shapeSvg).join(``);

  function exportSvgString(doc) {
    const [pw, ph] = sheetSize(doc);
    return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${pw}mm" height="${ph}mm" viewBox="0 0 ${pw} ${ph}">${shapesSvg(exportShapes(doc))}</svg>`;
  }

  /* ---------- Logo : conversion JPEG pour le PDF ---------- */
  function loadImage(src) {
    return new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error(`Image illisible`)); im.src = src; });
  }
  async function prepareLogo(doc) {
    const lg = doc.logo;
    if (!lg) { RT.logoJpeg = null; RT.logoSrc = null; return; }
    if (RT.logoSrc === lg.data && RT.logoJpeg) return;
    const im = await loadImage(lg.data);
    const sc = Math.min(1, 1600 / Math.max(im.width, im.height));
    const cv = document.createElement(`canvas`);
    cv.width = Math.max(1, Math.round(im.width * sc)); cv.height = Math.max(1, Math.round(im.height * sc));
    const cx = cv.getContext(`2d`);
    cx.fillStyle = `#ffffff`; cx.fillRect(0, 0, cv.width, cv.height);
    cx.drawImage(im, 0, 0, cv.width, cv.height);
    const b64 = cv.toDataURL(`image/jpeg`, 0.92).split(`,`)[1];
    const bin = atob(b64), bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    RT.logoJpeg = { bytes, w: cv.width, h: cv.height };
    RT.logoSrc = lg.data;
  }

  async function exportPdfBlob(doc, scope) {
    flush(doc);
    await prepareLogo(doc);
    const idx = scope === `current` || !doc.pages ? [doc.cur || 0] : doc.pages.map((_, i) => i);
    const pages = idx.map((i) => {
      const pd = pageDoc(doc, i), sz = sheetSize(pd);
      return { shapes: exportShapes(pd), w: sz[0], h: sz[1] };
    });
    return P.build(pages, doc.tb.f.titre || `Synoptique CVC`);
  }

  async function exportPngBlob(doc, dpi) {
    const [pw, ph] = sheetSize(doc);
    const px = dpi / 25.4;
    const url = `data:image/svg+xml;charset=utf-8,` + encodeURIComponent(exportSvgString(doc));
    const im = await loadImage(url);
    const cv = document.createElement(`canvas`);
    cv.width = Math.round(pw * px); cv.height = Math.round(ph * px);
    const cx = cv.getContext(`2d`);
    cx.fillStyle = `#ffffff`; cx.fillRect(0, 0, cv.width, cv.height);
    cx.drawImage(im, 0, 0, cv.width, cv.height);
    return new Promise((res) => cv.toBlob(res, `image/png`));
  }

  /* ---------- Sauvegarde ---------- */
  function snapshotJSON(doc) {
    flush(doc);
    return JSON.stringify({ grid: doc.grid, seq: doc.seq, pages: doc.pages });
  }
  function fullJSON(doc) {
    flush(doc);
    return JSON.stringify({ app: `synoptique-cvc`, v: 2, grid: doc.grid, seq: doc.seq, logo: doc.logo, customSyms: doc.customSyms, cur: doc.cur, pages: doc.pages });
  }

  window.MODEL = {
    FORMATS, RT, esc, newDoc, newPage, flush, activate, pageDoc, pagesOf, tableRows, tableBuild, TCOLS, TCOLS_DEFAULT, sheetSize, dashArr, symM, portWorld, symBBox, rotAnchor, symShapes, labelBox, labelLines,
    lineShapes, rectShapes, textShapes, textInfo, legendBuild, legendEntries, lineKey, tbShapes, tbLayout,
    sheetShapes, objShapes, bboxObj, junctionShapes, exportShapes, shapeSvg, shapesSvg, exportSvgString,
    exportPdfBlob, exportPngBlob, prepareLogo, loadImage, snapshotJSON, fullJSON, rectCmds, trig
  };
})();
