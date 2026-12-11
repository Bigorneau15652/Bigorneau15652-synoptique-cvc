/* ============================================================
   Bibliotheque de symboles CVC et outils geometriques
   Toutes les chaines sont ecrites avec des backticks.
   Repere local des symboles : millimetres, origine au centre,
   axe x vers la droite, axe y vers le bas.
   ============================================================ */
(function () {
  const K = 0.5522847498;

  /* ---------- Outils de matrices (a b c d e f) ---------- */
  const mul = (a, b) => [
    a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1],
    a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3],
    a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]
  ];
  const ap = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];

  function xfCmds(c, m) {
    return c.map((a) => {
      if (a[0] === `Z`) return a;
      if (a[0] === `C`) {
        const p1 = ap(m, a[1], a[2]), p2 = ap(m, a[3], a[4]), p3 = ap(m, a[5], a[6]);
        return [`C`, p1[0], p1[1], p2[0], p2[1], p3[0], p3[1]];
      }
      const p = ap(m, a[1], a[2]);
      return [a[0], p[0], p[1]];
    });
  }

  const r3 = (n) => Math.round(n * 1000) / 1000;
  function cmdsToD(c) {
    let s = ``;
    for (const a of c) {
      s += a[0];
      for (let i = 1; i < a.length; i++) s += (i > 1 ? ` ` : ``) + r3(a[i]);
    }
    return s;
  }

  /* ---------- Arc elliptique SVG vers courbes de Bezier ---------- */
  function arcToC(x1, y1, rx, ry, phiDeg, fa, fs, x2, y2) {
    if (rx === 0 || ry === 0) return [[`L`, x2, y2]];
    const phi = phiDeg * Math.PI / 180, cp = Math.cos(phi), sp = Math.sin(phi);
    const dx = (x1 - x2) / 2, dy = (y1 - y2) / 2;
    const x1p = cp * dx + sp * dy, y1p = -sp * dx + cp * dy;
    rx = Math.abs(rx); ry = Math.abs(ry);
    const lam = (x1p * x1p) / (rx * rx) + (y1p * y1p) / (ry * ry);
    if (lam > 1) { const s = Math.sqrt(lam); rx *= s; ry *= s; }
    const num = rx * rx * ry * ry - rx * rx * y1p * y1p - ry * ry * x1p * x1p;
    const den = rx * rx * y1p * y1p + ry * ry * x1p * x1p;
    let co = Math.sqrt(Math.max(0, num / den));
    if (fa === fs) co = -co;
    const cxp = co * rx * y1p / ry, cyp = -co * ry * x1p / rx;
    const cx = cp * cxp - sp * cyp + (x1 + x2) / 2;
    const cy = sp * cxp + cp * cyp + (y1 + y2) / 2;
    const th1 = Math.atan2((y1p - cyp) / ry, (x1p - cxp) / rx);
    const ux = (x1p - cxp) / rx, uy = (y1p - cyp) / ry;
    const vx = (-x1p - cxp) / rx, vy = (-y1p - cyp) / ry;
    let dth = Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy);
    if (!fs && dth > 0) dth -= 2 * Math.PI;
    if (fs && dth < 0) dth += 2 * Math.PI;
    const n = Math.max(1, Math.ceil(Math.abs(dth) / (Math.PI / 2) - 1e-9));
    const d = dth / n, t = 4 / 3 * Math.tan(d / 4), out = [];
    const tr = (px, py) => [cp * rx * px - sp * ry * py + cx, sp * rx * px + cp * ry * py + cy];
    for (let i = 0; i < n; i++) {
      const a1 = th1 + i * d, a2 = a1 + d;
      const c1 = Math.cos(a1), s1 = Math.sin(a1), c2 = Math.cos(a2), s2 = Math.sin(a2);
      const q1 = tr(c1 - t * s1, s1 + t * c1), q2 = tr(c2 + t * s2, s2 - t * c2), q3 = tr(c2, s2);
      out.push([`C`, q1[0], q1[1], q2[0], q2[1], q3[0], q3[1]]);
    }
    return out;
  }

  /* ---------- Analyse d une chaine de chemin SVG ---------- */
  function parsePath(d) {
    const tk = d.match(/[a-zA-Z]|[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g) || [];
    const out = [];
    let i = 0, cmd = ``, x = 0, y = 0, sx = 0, sy = 0, lcx = 0, lcy = 0, lastC = ``;
    const num = () => parseFloat(tk[i++]);
    while (i < tk.length) {
      if (/[a-zA-Z]/.test(tk[i])) cmd = tk[i++];
      else if (cmd === `M`) cmd = `L`;
      else if (cmd === `m`) cmd = `l`;
      const rel = cmd === cmd.toLowerCase();
      const C0 = cmd.toUpperCase();
      if (C0 === `Z`) { out.push([`Z`]); x = sx; y = sy; lastC = `Z`; continue; }
      if (C0 === `M`) {
        let nx = num(), ny = num();
        if (rel) { nx += x; ny += y; }
        x = nx; y = ny; sx = x; sy = y; out.push([`M`, x, y]); lastC = `M`;
      } else if (C0 === `L`) {
        let nx = num(), ny = num();
        if (rel) { nx += x; ny += y; }
        x = nx; y = ny; out.push([`L`, x, y]); lastC = `L`;
      } else if (C0 === `H`) {
        let nx = num(); if (rel) nx += x; x = nx; out.push([`L`, x, y]); lastC = `L`;
      } else if (C0 === `V`) {
        let ny = num(); if (rel) ny += y; y = ny; out.push([`L`, x, y]); lastC = `L`;
      } else if (C0 === `C`) {
        let a = num(), b = num(), c = num(), dd = num(), e = num(), f = num();
        if (rel) { a += x; b += y; c += x; dd += y; e += x; f += y; }
        out.push([`C`, a, b, c, dd, e, f]); lcx = c; lcy = dd; x = e; y = f; lastC = `C`;
      } else if (C0 === `S`) {
        let c = num(), dd = num(), e = num(), f = num();
        if (rel) { c += x; dd += y; e += x; f += y; }
        const a = lastC === `C` ? 2 * x - lcx : x, b = lastC === `C` ? 2 * y - lcy : y;
        out.push([`C`, a, b, c, dd, e, f]); lcx = c; lcy = dd; x = e; y = f; lastC = `C`;
      } else if (C0 === `Q` || C0 === `T`) {
        let qx, qy;
        if (C0 === `Q`) { qx = num(); qy = num(); if (rel) { qx += x; qy += y; } }
        else { qx = lastC === `Q` ? 2 * x - lcx : x; qy = lastC === `Q` ? 2 * y - lcy : y; }
        let e = num(), f = num();
        if (rel) { e += x; f += y; }
        out.push([`C`, x + 2 / 3 * (qx - x), y + 2 / 3 * (qy - y), e + 2 / 3 * (qx - e), f + 2 / 3 * (qy - f), e, f]);
        lcx = qx; lcy = qy; x = e; y = f; lastC = `Q`;
      } else if (C0 === `A`) {
        const rx = num(), ry = num(), rot = num(), fa = num(), fs = num();
        let e = num(), f = num();
        if (rel) { e += x; f += y; }
        for (const s of arcToC(x, y, rx, ry, rot, fa ? 1 : 0, fs ? 1 : 0, e, f)) out.push(s);
        x = e; y = f; lastC = `A`;
      } else { i++; }
    }
    return out;
  }

  /* ---------- Constructeurs de formes (reperes locaux) ---------- */
  const L = (pts, o) => Object.assign({ k: `L`, pts }, o || {});
  const Pg = (pts, o) => Object.assign({ k: `L`, pts, close: true }, o || {});
  const Ci = (cx, cy, r, o) => Object.assign({ k: `C`, cx, cy, r }, o || {});
  const Re = (x, y, w, h, o) => Object.assign({ k: `R`, x, y, rw: w, rh: h }, o || {});
  const Ar = (cx, cy, r, a0, a1, o) => Object.assign({ k: `A`, cx, cy, r, a0, a1 }, o || {});
  const Tx = (txt, x, y, s, o) => Object.assign({ k: `T`, txt, x, y, s }, o || {});
  const Pa = (d, o) => Object.assign({ k: `P`, d }, o || {});
  const PAP = { f: `paper` }, INK = { f: `ink` }, DSH = { dash: `d` };

  function ellipseCmds(cx, cy, rx, ry) {
    return [
      [`M`, cx + rx, cy],
      [`C`, cx + rx, cy + K * ry, cx + K * rx, cy + ry, cx, cy + ry],
      [`C`, cx - K * rx, cy + ry, cx - rx, cy + K * ry, cx - rx, cy],
      [`C`, cx - rx, cy - K * ry, cx - K * rx, cy - ry, cx, cy - ry],
      [`C`, cx + K * rx, cy - ry, cx + rx, cy - K * ry, cx + rx, cy],
      [`Z`]
    ];
  }

  function compile(shapes) {
    const out = [];
    for (const s of shapes.flat(Infinity)) {
      if (s.k === `T`) { out.push({ t: 1, txt: s.txt, x: s.x, y: s.y, s: s.s, b: !!s.b }); continue; }
      let c;
      if (s.k === `L`) {
        c = s.pts.map((p, i) => [i ? `L` : `M`, p[0], p[1]]);
        if (s.close) c.push([`Z`]);
      } else if (s.k === `C`) c = ellipseCmds(s.cx, s.cy, s.r, s.r);
      else if (s.k === `E`) c = ellipseCmds(s.cx, s.cy, s.rx, s.ry);
      else if (s.k === `R`) {
        c = [[`M`, s.x, s.y], [`L`, s.x + s.rw, s.y], [`L`, s.x + s.rw, s.y + s.rh], [`L`, s.x, s.y + s.rh], [`Z`]];
      } else if (s.k === `A`) {
        const a0 = s.a0 * Math.PI / 180, a1 = s.a1 * Math.PI / 180;
        const x1 = s.cx + s.r * Math.cos(a0), y1 = s.cy + s.r * Math.sin(a0);
        const x2 = s.cx + s.r * Math.cos(a1), y2 = s.cy + s.r * Math.sin(a1);
        c = [[`M`, x1, y1]].concat(arcToC(x1, y1, s.r, s.r, 0, Math.abs(s.a1 - s.a0) > 180 ? 1 : 0, s.a1 > s.a0 ? 1 : 0, x2, y2));
      } else if (s.k === `P`) c = parsePath(s.d);
      else continue;
      out.push({ c, f: s.f || null, m: s.m || 1, dash: s.dash || null });
    }
    return out;
  }

  function bboxOf(shapes) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    const add = (x, y) => { if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y; };
    for (const s of shapes) {
      if (s.t) { const w = s.txt.length * 0.55 * s.s / 2; add(s.x - w, s.y - s.s / 2); add(s.x + w, s.y + s.s / 2); continue; }
      for (const a of s.c) for (let i = 1; i < a.length; i += 2) add(a[i], a[i + 1]);
    }
    if (x0 > x1) return [-5, -5, 5, 5];
    return [x0, y0, x1, y1];
  }

  /* ---------- Registre ---------- */
  const CATS = [
    [`prod`, `Production`],
    [`stock`, `Stockage, expansion et traitement de l'eau`],
    [`pompes`, `Pompes et circulateurs`],
    [`vannes`, `Robinetterie`],
    [`acc`, `Accessoires hydrauliques`],
    [`reg`, `Vannes motorisées et régulation`],
    [`mesure`, `Sondes, mesure et comptage`],
    [`emis`, `Émission et distribution`],
    [`air`, `Aéraulique et traitement d'air`],
    [`frigo`, `Circuit frigorifique`],
    [`sanit`, `Sanitaire et incendie`],
    [`elec`, `Électricité et GTB`],
    [`div`, `Repères et divers`],
    [`custom`, `Mes pictos (SVG)`]
  ];
  const norm = (s) => String(s).toLowerCase().normalize(`NFD`).replace(/[̀-ͯ]/g, ``);
  const SYM = { cats: CATS, list: [], byId: {}, norm, mul, ap, xfCmds, cmdsToD, parsePath, arcToC, ellipseCmds, r3 };

  function register(d) {
    d.bb = d.bb || bboxOf(d.shapes);
    d.search = norm(d.name + ` ` + (d.kw || ``));
    if (SYM.byId[d.id]) SYM.list.splice(SYM.list.indexOf(SYM.byId[d.id]), 1);
    SYM.byId[d.id] = d;
    SYM.list.push(d);
    return d;
  }
  function def(id, cat, name, kw, shapes, ports, extra) {
    return register(Object.assign({ id, cat, name, kw, shapes: compile(shapes), ports: ports || [] }, extra || {}));
  }

  /* ---------- Briques communes ---------- */
  const bow = (h) => { h = h || 3; return [Pg([[-5, -h], [0, 0], [-5, h]], PAP), Pg([[5, -h], [0, 0], [5, h]], PAP)]; };
  const tri3 = () => [Pg([[-5, -3], [0, 0], [-5, 3]], PAP), Pg([[5, -3], [0, 0], [5, 3]], PAP), Pg([[-3, 5], [0, 0], [3, 5]], PAP)];
  const motor = () => [L([[0, 0], [0, -5]]), Ci(0, -8, 3, PAP), Tx(`M`, 0, -8, 3.2)];
  const spokes = (cx, cy, r) => [-90, 30, 150].map((a) => {
    const t = a * Math.PI / 180;
    return L([[cx, cy], [r3(cx + 0.85 * r * Math.cos(t)), r3(cy + 0.85 * r * Math.sin(t))]]);
  });
  const fan = (cx, cy, r) => [Ci(cx, cy, r, PAP), spokes(cx, cy, r)];
  const cross = (cx, cy, r) => [L([[cx - r, cy - r], [cx + r, cy + r]]), L([[cx - r, cy + r], [cx + r, cy - r]])];
  const pumpBase = (dx, dy) => [Ci(dx, dy, 5, PAP), Pg([[dx - 3, dy - 3], [dx + 3.5, dy], [dx - 3, dy + 3]])];
  const arrowDiag = (x1, y1, x2, y2) => {
    const a = Math.atan2(y2 - y1, x2 - x1), s = 2.2;
    const p = (da, d) => [r3(x2 - d * Math.cos(a + da)), r3(y2 - d * Math.sin(a + da))];
    return [L([[x1, y1], [x2, y2]]), Pg([[x2, y2], p(0.4, s), p(-0.4, s)], INK)];
  };
  const sensor = (txt) => {
    const s = txt.length === 1 ? 3.6 : (txt.length === 2 ? 2.8 : 2.1);
    return [L([[0, 4], [0, 5]]), Ci(0, 0, 4, PAP), Tx(txt, 0, 0, s)];
  };
  const cyl = () => Pa(`M-10 -10 A10 5 0 0 1 10 -10 L10 10 A10 5 0 0 1 -10 10 Z`, PAP);
  const cylPorts = [[0, -15], [0, 15], [-10, -5], [-10, 5], [10, -5], [10, 5]];
  const clapetShapes = () => [Pg([[-4, -4], [4, 0], [-4, 4]], PAP), L([[4, -4], [4, 4]]), L([[-5, 0], [-4, 0]]), L([[4, 0], [5, 0]])];
  const LR = [[-5, 0], [5, 0]];
  const box4 = (w, h) => [[-w, -h], [-w, h], [w, -h], [w, h]];

  /* ============ PRODUCTION ============ */
  const flame = Pa(`M0 -6 C3 -3 5 0 5 3 A5 5 0 0 1 -5 3 C-5 0 -3 -3 0 -6 Z`);
  const P4 = [[-10, -5], [-10, 5], [10, -5], [10, 5], [0, 10]];
  def(`chaudiere`, `prod`, `Chaudière (gaz, fioul)`, `generateur chaleur chauffage brûleur`, [Re(-10, -10, 20, 20, PAP), flame], P4);
  def(`chaudiere_cond`, `prod`, `Chaudière à condensation`, `generateur chaleur condensation`, [Re(-10, -10, 20, 20, PAP), flame, Tx(`CD`, -6.5, -7, 2.6, { b: 1 })], P4);
  def(`chaudiere_bois`, `prod`, `Chaudière biomasse (bois)`, `granules plaquettes bois`, [Re(-10, -10, 20, 20, PAP), Tx(`BOIS`, 0, 0, 3.6, { b: 1 })], P4);
  def(`chaudiere_elec`, `prod`, `Chaudière électrique`, `resistance`, [Re(-10, -10, 20, 20, PAP), L([[-6, 0], [-4, -4], [-2, 4], [0, -4], [2, 4], [4, -4], [6, 0]])], P4);
  def(`pac_air_eau`, `prod`, `Pompe à chaleur air/eau`, `pac thermodynamique`, [Re(-15, -10, 30, 20, PAP), Tx(`PAC`, 0, -2, 5, { b: 1 }), Tx(`air / eau`, 0, 5, 2.8)], box4(15, 5));
  def(`pac_eau_eau`, `prod`, `Pompe à chaleur eau/eau`, `pac geothermie sol`, [Re(-15, -10, 30, 20, PAP), Tx(`PAC`, 0, -2, 5, { b: 1 }), Tx(`eau / eau`, 0, 5, 2.8)], box4(15, 5));
  def(`groupe_froid`, `prod`, `Groupe froid (production d'eau glacée)`, `geg refroidisseur chiller`, [Re(-15, -10, 30, 20, PAP), Tx(`GEG`, 0, -2, 5, { b: 1 }), Tx(`eau glacée`, 0, 5, 2.8)], box4(15, 5));
  def(`aerocond`, `prod`, `Aérocondenseur / aéroréfrigérant`, `dry cooler condenseur toiture ventilateur`, [Re(-15, -10, 30, 20, PAP), fan(0, 0, 7)], [[-5, 10], [5, 10], [-15, 0], [15, 0]]);
  def(`tour_aero`, `prod`, `Tour aéroréfrigérante`, `tar refroidissement evaporatif`, [Re(-10, -15, 20, 30, PAP), fan(0, -8, 6), L([[-10, 2], [-5, 6], [0, 2], [5, 6], [10, 2]]), L([[-10, 8], [-5, 12], [0, 8], [5, 12], [10, 8]])], [[-5, 15], [5, 15], [-10, 5], [10, 5]]);
  def(`echangeur_plaques`, `prod`, `Échangeur à plaques`, `sous station echangeur`, [Re(-5, -10, 10, 20, PAP), L([[0, -10], [-3, -6], [3, -2], [-3, 2], [3, 6], [0, 10]])], [[-5, -5], [-5, 5], [5, -5], [5, 5]]);
  def(`capteur_solaire`, `prod`, `Capteur solaire thermique`, `solaire panneau`, [Re(-10, -5, 20, 10, PAP), L([[-5, 5], [0, -5]]), L([[0, 5], [5, -5]])], [[-10, 0], [10, 0]]);
  def(`cogeneration`, `prod`, `Cogénération`, `chp moteur generateur`, [Re(-15, -10, 30, 20, PAP), Ci(-6, 0, 5, PAP), Tx(`M`, -6, 0, 4), Ci(6, 0, 5, PAP), Tx(`G`, 6, 0, 4), L([[-1, 0], [1, 0]])], box4(15, 5));
  def(`rcu`, `prod`, `Raccordement réseau de chaleur`, `rcu urbain sous station`, [Re(-10, -10, 20, 20, PAP), Tx(`RCU`, 0, 0, 4.5, { b: 1 })], [[-10, -5], [-10, 5], [10, -5], [10, 5]]);

  /* ============ STOCKAGE ============ */
  def(`ballon_ecs`, `stock`, `Ballon ECS (stockage)`, `eau chaude sanitaire ballon`, [cyl(), Tx(`ECS`, 0, 0, 4, { b: 1 })], cylPorts);
  def(`prep_ecs`, `stock`, `Préparateur ECS à serpentin`, `eau chaude sanitaire ballon echangeur`, [cyl(), L([[-6, -3], [6, -1], [-6, 1], [6, 3], [-6, 5]])], cylPorts);
  def(`ballon_tampon`, `stock`, `Ballon tampon`, `inertie stockage`, [cyl(), Tx(`BT`, 0, 0, 4, { b: 1 })], cylPorts);
  def(`ballon_elec`, `stock`, `Chauffe-eau électrique`, `resistance cumulus`, [cyl(), L([[-6, 2], [-4, -2], [-2, 2], [0, -2], [2, 2], [4, -2], [6, 2]])], cylPorts);
  def(`bouteille`, `stock`, `Bouteille de découplage`, `casse pression decouplage`, [Re(-5, -15, 10, 30, PAP), L([[-5, -3], [5, -3]]), L([[-5, 3], [5, 3]])], [[-5, -10], [-5, 10], [5, -10], [5, 10], [0, -15], [0, 15]]);
  def(`vase_membrane`, `stock`, `Vase d'expansion à membrane`, `vase expansion`, [Ci(0, 0, 10, PAP), Pa(`M-10 0 A10 10 0 0 1 10 0 Z`, INK)], [[0, 10]]);
  def(`vase_ouvert`, `stock`, `Vase d'expansion ouvert`, `vase expansion`, [L([[-10, -10], [-10, 10], [10, 10], [10, -10]]), L([[-10, -3], [10, -3]], DSH)], [[0, 10], [-10, 5]]);
  def(`maintien_pression`, `stock`, `Maintien de pression (station)`, `compresso transfero pressurisation`, [Re(-10, -10, 20, 20, PAP), Tx(`MP`, 0, -2, 5, { b: 1 }), Tx(`pression`, 0, 5, 2.6)], [[0, 10], [-10, 0]]);
  def(`adoucisseur`, `stock`, `Adoucisseur`, `traitement eau durete`, [Re(-10, -10, 20, 20, PAP), Tx(`ADOU`, 0, 0, 3.6, { b: 1 })], [[-10, 5], [10, 5]]);
  def(`cuve`, `stock`, `Réservoir / cuve (bâche)`, `bache stockage eau`, [Re(-10, -10, 20, 20, PAP), Pa(`M-10 -3 Q-5 -6 0 -3 T10 -3`)], [[0, 10], [-10, 5], [10, 5], [0, -10]]);

  /* ============ POMPES ============ */
  def(`circ_simple`, `pompes`, `Circulateur / pompe simple (débit fixe)`, `pompe circulateur`, pumpBase(0, 0), LR);
  def(`circ_var`, `pompes`, `Circulateur à débit variable`, `pompe vitesse variable electronique`, [pumpBase(0, 0), arrowDiag(-6, 6, 6, -6)], LR);
  def(`pompe_double`, `pompes`, `Pompe double (jumelée, débit fixe)`, `circulateur double`, [pumpBase(0, -6), pumpBase(0, 6), L([[-10, -6], [-5, -6]]), L([[5, -6], [10, -6]]), L([[-10, 6], [-5, 6]]), L([[5, 6], [10, 6]]), L([[-10, -6], [-10, 6]]), L([[10, -6], [10, 6]]), L([[-10, 0], [-5, 0]]), L([[5, 0], [10, 0]])], [[-10, 0], [10, 0]]);
  def(`pompe_double_var`, `pompes`, `Pompe double à débit variable`, `circulateur double variable`, [pumpBase(0, -6), pumpBase(0, 6), L([[-10, -6], [-5, -6]]), L([[5, -6], [10, -6]]), L([[-10, 6], [-5, 6]]), L([[5, 6], [10, 6]]), L([[-10, -6], [-10, 6]]), L([[10, -6], [10, 6]]), L([[-10, 0], [-5, 0]]), L([[5, 0], [10, 0]]), arrowDiag(-8, 12, 8, -12)], [[-10, 0], [10, 0]]);
  def(`circ_bouclage`, `pompes`, `Circulateur de bouclage ECS`, `bouclage eau chaude sanitaire`, [pumpBase(0, 0), Tx(`ECS`, 0, -7.5, 2.4)], LR);
  def(`surpresseur`, `pompes`, `Surpresseur (groupe de pompes)`, `incendie ria arrosage pression`, [Re(-15, -10, 30, 20, PAP), pumpBase(-6, 0), pumpBase(6, 0)], [[-15, 0], [15, 0]]);

  /* ============ ROBINETTERIE ============ */
  def(`v_arret`, `vannes`, `Vanne d'arrêt (robinet-vanne)`, `isolement fermeture`, bow(), LR);
  def(`v_bille`, `vannes`, `Vanne à bille`, `isolement quart de tour`, [bow(), Ci(0, 0, 1.8, PAP)], LR);
  def(`v_soupape`, `vannes`, `Robinet à soupape`, `globe`, [bow(), Ci(0, 0, 1.2, INK)], LR);
  def(`v_papillon`, `vannes`, `Vanne papillon`, `isolement`, [bow(), L([[0, -4], [0, 4]], { m: 2 })], LR);
  const balance = (flanged) => [bow(), L([[0, 0], [0, -5]]), L([[-2.5, -5], [2.5, -5]]), arrowDiag(-3.5, 3.5, 3.5, -3.5), flanged ? [L([[-5, -4], [-5, 4]], { m: 2 }), L([[5, -4], [5, 4]], { m: 2 })] : []];
  def(`v_equil`, `vannes`, `Vanne d'équilibrage / de réglage (type STAD)`, `reglage equilibrage ta hydronic`, balance(false), LR);
  def(`v_equil_bride`, `vannes`, `Vanne d'équilibrage à brides (type STAF)`, `reglage equilibrage ta flasque`, balance(true), LR);
  def(`clapet`, `vannes`, `Clapet anti-retour`, `non retour`, clapetShapes(), LR);
  def(`v_3voies`, `vannes`, `Vanne 3 voies manuelle`, `melange deviation`, tri3(), [[-5, 0], [5, 0], [0, 5]]);
  def(`v_vidange`, `vannes`, `Robinet de vidange`, `purge vidange`, [Pg([[-3, -5], [0, 0], [3, -5]], PAP), Pg([[-3, 5], [0, 0], [3, 5]], PAP), L([[0, 5], [0, 10]]), L([[-3, 10], [3, 10]], { m: 2 })], [[0, -5], [0, 10]]);
  def(`v_poignee`, `vannes`, `Vanne poignée déposée (condamnée)`, `condamne verrouillee`, [bow(), L([[0, 0], [0, -5]]), L([[-2.5, -5], [2.5, -5]], DSH)], LR);
  def(`reducteur`, `vannes`, `Détendeur (réducteur de pression)`, `reducteur pression`, [bow(), L([[0, 0], [0, -5]]), Pa(`M-3 -5 A3 3 0 0 1 3 -5 Z`, PAP)], LR);
  def(`reg_dp`, `vannes`, `Régulateur de pression différentielle (type STAP)`, `delta p stap pression differentielle`, [bow(), L([[0, 0], [0, -5]]), Pa(`M-3 -5 A3 3 0 0 1 3 -5 Z`, PAP), L([[3, -5], [10, -5]], DSH)], [[-5, 0], [5, 0], [10, -5]]);
  def(`v_thermo_rad`, `vannes`, `Robinet thermostatique de radiateur`, `thermostatique tete`, [bow(), L([[0, 0], [0, -4]]), Re(-2.5, -8, 5, 4, PAP), Tx(`T`, 0, -6, 2.8)], LR);
  def(`soupape_surete`, `vannes`, `Soupape de sécurité`, `securite tarage`, [L([[0, 10], [0, 5]]), Pg([[-4, 5], [4, 5], [0, -1]], PAP), L([[0, -1], [-2.5, -3], [2.5, -5], [-2.5, -7], [2.5, -9], [0, -11]])], [[0, 10]]);
  def(`purgeur_auto`, `vannes`, `Purgeur d'air automatique`, `purge air degazage`, [Ci(0, -4, 4, PAP), L([[0, 0], [0, 5]]), arrowDiag(0, -1.5, 0, -6.5)], [[0, 5]]);
  def(`purgeur_man`, `vannes`, `Purgeur d'air manuel`, `purge air`, [L([[0, 5], [0, 2]]), Pg([[-2.5, -3], [0, -0.5], [2.5, -3]], PAP), Pg([[-2.5, 2], [0, -0.5], [2.5, 2]], PAP), L([[0, -3], [0, -6]]), L([[-1.5, -6], [1.5, -6]])], [[0, 5]]);

  /* ============ ACCESSOIRES HYDRAULIQUES ============ */
  def(`filtre_tamis`, `acc`, `Filtre à tamis`, `filtre y crepine`, [Pg([[-5, 0], [0, -4], [5, 0], [0, 4]], PAP), L([[0, -4], [0, 4]], DSH)], LR);
  def(`disconnecteur`, `acc`, `Disconnecteur`, `ba protection retour eau`, [Re(-5, -4, 10, 8, PAP), Pg([[-3, -2], [-0.5, 0], [-3, 2]]), Pg([[3, -2], [0.5, 0], [3, 2]]), L([[0, 4], [0, 8]]), L([[-2, 8], [2, 8]])], LR);
  def(`clapet_ea`, `acc`, `Clapet anti-pollution (EA)`, `ea anti pollution`, [clapetShapes(), Tx(`EA`, 0, -7, 2.6)], LR);
  def(`flexible`, `acc`, `Flexible / manchette souple`, `raccord souple`, [L([[-5, 0], [-4, 0]]), Re(-4, -2.5, 8, 5, PAP), Pa(`M-4 0 Q-2 -2.5 0 0 T4 0`), L([[4, 0], [5, 0]])], LR);
  def(`compensateur`, `acc`, `Compensateur de dilatation`, `soufflet lyre`, [L([[-5, 0], [-3, 0]]), L([[3, 0], [5, 0]]), L([[-3, -3], [-1.5, 3], [0, -3], [1.5, 3], [3, -3]])], LR);
  def(`reduction`, `acc`, `Réduction (cône)`, `diametre`, [Pg([[-5, -4], [5, -2], [5, 2], [-5, 4]], PAP)], LR);
  def(`bride`, `acc`, `Joint à brides`, `raccord`, [L([[-5, 0], [-1, 0]]), L([[1, 0], [5, 0]]), L([[-1, -3.5], [-1, 3.5]], { m: 2 }), L([[1, -3.5], [1, 3.5]], { m: 2 })], LR);
  def(`bouchon`, `acc`, `Bouchon / obturateur`, `fond`, [L([[-5, 0], [2, 0]]), L([[2, -3], [2, 3]], { m: 2 })], [[-5, 0]]);
  def(`pot_boues`, `acc`, `Pot à boues (désemboueur)`, `desemboueur filtre magnetique`, [L([[-5, 0], [-4, 0]]), L([[4, 0], [5, 0]]), Pg([[-4, -5], [4, -5], [4, 3], [0, 7], [-4, 3]], PAP)], LR);
  def(`degazeur`, `acc`, `Dégazeur`, `air purge`, [Ci(0, 0, 5, PAP), Tx(`DG`, 0, 0, 3.4, { b: 1 })], LR);

  /* ============ VANNES MOTORISEES ============ */
  def(`v2v_motor`, `reg`, `Vanne 2 voies motorisée`, `regulation servomoteur`, [bow(), motor()], LR);
  def(`v3v_motor`, `reg`, `Vanne 3 voies motorisée`, `melange deviation regulation servomoteur`, [tri3(), motor()], [[-5, 0], [5, 0], [0, 5]]);
  def(`v_equil_motor`, `reg`, `Vanne d'équilibrage et de régulation motorisée (type Modulator)`, `modulator ta pici regulation`, [bow(), arrowDiag(-3.5, 3.5, 3.5, -3.5), motor()], LR);
  def(`v_papillon_motor`, `reg`, `Vanne papillon motorisée`, `servomoteur`, [bow(), L([[0, -4], [0, 4]], { m: 2 }), motor()], LR);
  def(`vanne_pici`, `reg`, `Vanne à pression indépendante (PICV)`, `pici debit constant regulation`, [bow(), motor(), Pa(`M-3 3 A3 3 0 0 0 3 3`)], LR);
  def(`electrovanne`, `reg`, `Électrovanne`, `solenoide tout ou rien`, [bow(), L([[0, 0], [0, -4]]), Re(-3, -8, 6, 4, PAP), L([[-3, -4], [3, -8]])], LR);
  def(`actionneur`, `reg`, `Servomoteur / actionneur`, `moteur vanne registre`, [L([[0, 4], [0, 5]]), Ci(0, 0, 4, PAP), Tx(`M`, 0, 0, 3.6)], [[0, 5]]);

  /* ============ MESURE ============ */
  def(`sonde_temp`, `mesure`, `Sonde de température (immersion)`, `tt temperature depart retour`, sensor(`TT`), [[0, 5]]);
  def(`thermometre`, `mesure`, `Thermomètre (TH)`, `th temperature`, sensor(`TH`), [[0, 5]]);
  def(`sonde_ext`, `mesure`, `Sonde de température extérieure`, `te exterieur loi eau`, sensor(`TE`), [[0, 5]]);
  def(`sonde_amb`, `mesure`, `Sonde de température d'ambiance`, `ambiance s amb ta`, sensor(`TA`), [[0, 5]]);
  def(`sonde_gaine`, `mesure`, `Sonde de température de gaine`, `air gaine`, sensor(`TG`), [[0, 5]]);
  def(`thermostat_ant`, `mesure`, `Thermostat antigel / de sécurité`, `antigel securite tag`, sensor(`TAG`), [[0, 5]]);
  def(`sonde_hum`, `mesure`, `Sonde d'humidité`, `hygrometrie`, sensor(`HR`), [[0, 5]]);
  def(`sonde_co2`, `mesure`, `Sonde CO2 / qualité d'air`, `qualite air`, sensor(`CO2`), [[0, 5]]);
  def(`sonde_pres`, `mesure`, `Capteur de pression`, `transmetteur pression`, sensor(`PT`), [[0, 5]]);
  def(`pressostat_diff`, `mesure`, `Pressostat différentiel`, `filtre encrasse delta p`, sensor(`PD`), [[0, 5]]);
  def(`manometre`, `mesure`, `Manomètre`, `pression`, [L([[0, 4], [0, 5]]), Ci(0, 0, 4, PAP), Ar(0, 0, 2.8, 180, 360), L([[0, 0], [2.4, -2.4]])], [[0, 5]]);
  def(`doigt_gant`, `mesure`, `Doigt de gant`, `sonde thermometre`, [L([[0, 5], [0, 0]]), Re(-1.2, -4, 2.4, 4, PAP)], [[0, 5]]);
  def(`prise_pression`, `mesure`, `Prise de pression (point de mesure)`, `piquage mesure`, [L([[0, 5], [0, 1.5]]), Ci(0, 0.5, 1.2, INK)], [[0, 5]]);
  def(`debitmetre`, `mesure`, `Débitmètre`, `debit mesure`, [Ci(0, 0, 5, PAP), Tx(`Q`, 0, 0, 4)], LR);
  def(`cpt_energie`, `mesure`, `Compteur d'énergie thermique`, `calorimetre kwh sharky`, [Ci(0, 0, 5, PAP), Tx(`kWh`, 0, 0, 2.6)], LR);
  def(`cpt_eau`, `mesure`, `Compteur d'eau (à impulsion)`, `m3 eau impulsion`, [Ci(0, 0, 5, PAP), Tx(`m³`, 0, 0, 3.2)], LR);
  def(`cpt_gaz`, `mesure`, `Compteur de gaz`, `gaz m3`, [Re(-5, -5, 10, 10, PAP), Tx(`GAZ`, 0, 0, 3)], LR);
  def(`cpt_elec`, `mesure`, `Compteur électrique`, `kwh socomec diris countis`, [Re(-5, -5, 10, 10, PAP), Tx(`kWh`, 0, 0, 2.6)], [[0, -5], [0, 5]]);

  /* ============ EMISSION ET DISTRIBUTION ============ */
  def(`radiateur`, `emis`, `Radiateur`, `emetteur chauffage`, [Re(-10, -5, 20, 10, PAP), L([[-5, -5], [-5, 5]]), L([[0, -5], [0, 5]]), L([[5, -5], [5, 5]])], [[-10, 0], [10, 0], [-5, 5], [5, 5]]);
  def(`seche_serv`, `emis`, `Sèche-serviettes`, `radiateur salle de bain`, [Re(-5, -10, 10, 20, PAP), L([[-5, -5], [5, -5]]), L([[-5, 0], [5, 0]]), L([[-5, 5], [5, 5]])], [[-5, -10], [-5, 10], [5, -10], [5, 10]]);
  def(`vc`, `emis`, `Ventilo-convecteur`, `vc terminal`, [Re(-10, -5, 20, 10, PAP), Ci(-4, 0, 3.5), cross(-4, 0, 2.5), L([[3, -3], [5, 3], [7, -3], [9, 3]])], [[-5, 5], [5, 5]]);
  def(`vc_gainable`, `emis`, `Ventilo-convecteur gainable`, `vc gainable terminal`, [Re(-10, -5, 20, 10, PAP), Ci(0, 0, 3.5), cross(0, 0, 2.5), L([[-14, 0], [-10, 0]]), L([[10, 0], [14, 0]])], [[-5, 5], [5, 5]]);
  def(`cassette`, `emis`, `Cassette 4 voies`, `ventilo convecteur plafond`, [Re(-10, -10, 20, 20, PAP), cross(0, 0, 10), Ci(0, 0, 3, PAP)], [[-5, 10], [5, 10]]);
  def(`split_int`, `emis`, `Unité intérieure (split, DRV)`, `climatisation mural`, [Re(-10, -4, 20, 8, PAP), L([[-8, 2], [8, 2]])], [[-5, 4], [5, 4]]);
  def(`split_ext`, `emis`, `Unité extérieure (split, DRV)`, `groupe exterieur condensation`, [Re(-10, -10, 20, 20, PAP), fan(0, 0, 7)], [[-10, -5], [-10, 5]]);
  def(`poutre`, `emis`, `Poutre froide / plafond rayonnant`, `plafond`, [Re(-15, -5, 30, 10, PAP), L([[-13, 0], [-10, -3], [-7, 3], [-4, -3], [-1, 3], [2, -3], [5, 3], [8, -3], [11, 3], [13, 0]])], [[-15, 0], [15, 0]]);
  def(`dalle`, `emis`, `Dalle active / plancher chauffant`, `plancher chauffant rafraichissant serpentin`, [Re(-10, -10, 20, 20, PAP), L([[-10, -5], [7, -5], [7, -1.667], [-7, -1.667], [-7, 1.667], [7, 1.667], [7, 5], [-10, 5]])], [[-10, -5], [-10, 5]]);
  def(`collecteur`, `emis`, `Collecteur / nourrice`, `distribution departs`, [Re(-20, -5, 40, 10, PAP)], [[-20, 0], [20, 0], [-15, 5], [-5, 5], [5, 5], [15, 5], [-15, -5], [-5, -5], [5, -5], [15, -5]]);

  /* ============ AERAULIQUE ============ */
  const ctaBox = () => [Re(-30, -10, 60, 20, PAP), L([[-15, -10], [-15, 10]]), L([[0, -10], [0, 10]]), L([[15, -10], [15, 10]])];
  def(`cta_vide`, `air`, `Caisson de CTA (4 sections vides)`, `centrale traitement air`, ctaBox(), [[-30, 0], [30, 0]]);
  def(`cta`, `air`, `CTA simple flux (filtre, batterie chaude, batterie froide, ventilateur)`, `centrale traitement air armoire`, [ctaBox(), L([[-26, -8], [-19, 8]], DSH), L([[-23, -8], [-16, 8]], DSH), L([[-13, -6], [-2, -3], [-13, 0], [-2, 3], [-13, 6]]), Tx(`BC`, -7.5, 8, 2.2), L([[2, -6], [13, -3], [2, 0], [13, 3], [2, 6]]), Tx(`BF`, 7.5, 8, 2.2), fan(22.5, 0, 6.5)], [[-30, 0], [30, 0], [-10, 10], [-5, 10], [5, 10], [10, 10]]);
  const batt = (txt) => [Re(-5, -10, 10, 20, PAP), L([[-5, -6], [5, -3], [-5, 0], [5, 3], [-5, 6]]), Tx(txt, 0, 8, 2.6, { b: 1 })];
  const battPorts = [[-5, 0], [5, 0], [-5, 10], [5, 10]];
  def(`batt_chaude`, `air`, `Batterie chaude (air)`, `batterie eau chaude chauffage`, batt(`C`), battPorts);
  def(`batt_froide`, `air`, `Batterie froide (air)`, `batterie eau glacee refroidissement`, batt(`F`), battPorts);
  def(`batt_elec`, `air`, `Batterie électrique`, `resistance appoint`, batt(`E`), [[-5, 0], [5, 0]]);
  def(`filtre_air`, `air`, `Filtre à air`, `filtration`, [Re(-5, -8, 10, 16, PAP), L([[-5, 8], [5, -8]], DSH), L([[-5, 0], [0, -8]], DSH), L([[0, 8], [5, 0]], DSH)], LR);
  def(`ventilateur`, `air`, `Ventilateur`, `soufflage extraction moto ventilateur`, fan(0, 0, 5), LR);
  def(`extracteur_toit`, `air`, `Extracteur de toiture`, `tourelle`, [fan(0, 0, 5), L([[0, -5], [0, -8]]), Pg([[0, -10], [-1.5, -7.5], [1.5, -7.5]], INK)], LR);
  def(`recup_plaques`, `air`, `Récupérateur de chaleur à plaques`, `echangeur air air double flux`, [Re(-10, -10, 20, 20, PAP), cross(0, 0, 10)], [[-10, -5], [-10, 5], [10, -5], [10, 5]]);
  def(`recup_rotatif`, `air`, `Récupérateur rotatif`, `roue echangeur`, [Re(-10, -10, 20, 20, PAP), Ci(0, 0, 7), L([[-7, 0], [7, 0]])], [[-10, -5], [-10, 5], [10, -5], [10, 5]]);
  def(`humidificateur`, `air`, `Humidificateur`, `vapeur`, [Re(-5, -10, 10, 20, PAP), Pa(`M-3 -3 Q-1.5 -5 0 -3 T3 -3`), Pa(`M-3 2 Q-1.5 0 0 2 T3 2`)], [[-5, 0], [5, 0], [0, 10]]);
  def(`registre`, `air`, `Registre / volet de réglage`, `clapet`, [Re(-5, -5, 10, 10, PAP), L([[-3.5, -3.5], [3.5, 3.5]])], LR);
  def(`clapet_cf`, `air`, `Clapet coupe-feu`, `cf`, [Re(-5, -5, 10, 10, PAP), L([[-3.5, -3.5], [3.5, 3.5]]), Tx(`CF`, 0, -7.5, 2.4)], LR);
  def(`volet_motor`, `air`, `Registre motorisé`, `servomoteur volet`, [Re(-5, -5, 10, 10, PAP), L([[-3.5, -3.5], [3.5, 3.5]]), L([[0, -5], [0, -6]]), Ci(0, -9, 3, PAP), Tx(`M`, 0, -9, 3.2)], LR);
  def(`silencieux`, `air`, `Silencieux`, `piege a son`, [Re(-10, -5, 20, 10, PAP), L([[-5, -5], [-5, 5]]), L([[0, -5], [0, 5]]), L([[5, -5], [5, 5]])], [[-10, 0], [10, 0]]);
  def(`diffuseur`, `air`, `Diffuseur de soufflage`, `bouche`, [Re(-5, -5, 10, 10, PAP), cross(0, 0, 5)], [[0, -5]]);
  def(`bouche_extr`, `air`, `Bouche d'extraction`, `reprise`, [Ci(0, 0, 5, PAP), cross(0, 0, 3.5)], [[0, -5]]);
  def(`grille_pan`, `air`, `Prise d'air neuf`, `pan grille`, [Re(-5, -8, 10, 16, PAP), L([[-5, -4], [5, -4]]), L([[-5, 0], [5, 0]]), L([[-5, 4], [5, 4]]), L([[-11, 0], [-6, 0]]), Pg([[-5.5, 0], [-8, -1.5], [-8, 1.5]], INK)], [[5, 0]]);
  def(`rejet_air`, `air`, `Rejet d'air`, `grille extraction`, [Re(-5, -8, 10, 16, PAP), L([[-5, -4], [5, -4]]), L([[-5, 0], [5, 0]]), L([[-5, 4], [5, 4]]), L([[-5.5, 0], [-11, 0]]), Pg([[-12, 0], [-9.5, -1.5], [-9.5, 1.5]], INK)], [[5, 0]]);
  def(`caisson_vmc`, `air`, `Caisson de ventilation (VMC)`, `extraction vmc`, [Re(-10, -10, 20, 20, PAP), fan(0, 0, 6)], [[-10, 0], [10, 0]]);
  def(`fleche_air`, `air`, `Sens de l'air`, `fleche`, [Pg([[-5, -2], [1, -2], [1, -4], [5, 0], [1, 4], [1, 2], [-5, 2]], PAP)], LR);

  /* ============ FRIGORIFIQUE ============ */
  def(`compresseur`, `frigo`, `Compresseur`, `frigorifique`, [Ci(0, 0, 5, PAP), L([[-4, -3], [4.5, -1.5]]), L([[-4, 3], [4.5, 1.5]])], LR);
  def(`condenseur`, `frigo`, `Condenseur`, `frigorifique`, [Re(-10, -5, 20, 10, PAP), L([[-10, 0], [-7, -3], [-3, 3], [1, -3], [5, 3], [8, -3], [10, 0]]), Tx(`COND`, 0, 8, 2.4)], [[-10, 0], [10, 0]]);
  def(`evaporateur`, `frigo`, `Évaporateur`, `frigorifique`, [Re(-10, -5, 20, 10, PAP), L([[-10, 0], [-7, -3], [-3, 3], [1, -3], [5, 3], [8, -3], [10, 0]]), Tx(`EVAP`, 0, 8, 2.4)], [[-10, 0], [10, 0]]);
  def(`detendeur`, `frigo`, `Détendeur thermostatique`, `frigorifique bulbe`, [bow(), L([[0, 0], [0, -5]]), Pa(`M-3 -5 A3 3 0 0 1 3 -5 Z`, PAP), L([[3, -5], [9.5, -5]], DSH), Ci(11, -5, 1.5, PAP)], LR);
  def(`bouteille_liq`, `frigo`, `Bouteille de liquide`, `reservoir frigorifique`, [Pa(`M-5 -7.5 A5 2.5 0 0 1 5 -7.5 L5 7.5 A5 2.5 0 0 1 -5 7.5 Z`, PAP)], [[0, -10], [0, 10]]);
  def(`deshydrateur`, `frigo`, `Filtre déshydrateur`, `frigorifique`, [Re(-5, -3.5, 10, 7, PAP), L([[-5, 3.5], [5, -3.5]])], LR);
  def(`voyant`, `frigo`, `Voyant liquide`, `frigorifique`, [L([[-5, 0], [-4, 0]]), L([[4, 0], [5, 0]]), Ci(0, 0, 4, PAP), Ci(0, 0, 1.2, INK)], LR);
  def(`pressostat_hp`, `frigo`, `Pressostat haute pression`, `hp securite`, sensor(`HP`), [[0, 5]]);
  def(`pressostat_bp`, `frigo`, `Pressostat basse pression`, `bp`, sensor(`BP`), [[0, 5]]);

  /* ============ SANITAIRE ET INCENDIE ============ */
  def(`puisage`, `sanit`, `Robinet de puisage`, `point d eau robinet`, [L([[0, 5], [0, -2]]), L([[0, -2], [3, -2], [3, 0]]), L([[0, -2], [0, -4]]), L([[-2, -4], [2, -4]])], [[0, 5]]);
  def(`lavabo`, `sanit`, `Point d'eau (lavabo, évier)`, `appareil sanitaire`, [Re(-8, -5, 16, 10, PAP), Ci(0, 0, 3.5)], [[0, -5]]);
  def(`mitigeur`, `sanit`, `Mitigeur thermostatique (ECS)`, `limiteur temperature legionelle`, [tri3(), L([[0, 0], [0, -4]]), Ci(0, -7, 3, PAP), Tx(`T`, 0, -7, 3.2)], [[-5, 0], [5, 0], [0, 5]]);
  def(`ria`, `sanit`, `Robinet d'incendie armé (RIA)`, `incendie`, [Ci(0, 0, 5, PAP), Ci(0, 0, 2), Tx(`RIA`, 0, 8.4, 2.4)], [[-5, 0]]);
  def(`poteau_inc`, `sanit`, `Poteau / bouche d'incendie`, `pi incendie`, [Ci(0, 0, 5, PAP), Tx(`PI`, 0, 0, 3.2, { b: 1 })], [[0, 5]]);
  def(`siphon`, `sanit`, `Évacuation (siphon de sol)`, `eaux usees`, [L([[0, 4], [0, 5]]), Re(-4, -4, 8, 8, PAP), cross(0, 0, 4)], [[0, 5]]);

  /* ============ ELECTRICITE ET GTB ============ */
  def(`armoire`, `elec`, `Coffret / armoire électrique`, `tgbt tableau`, [Re(-8, -10, 16, 20, PAP), Pa(`M1 -7 L-3 1 L0 1 L-1 7 L3 -1 L0 -1 Z`)], [[0, 10]]);
  def(`ddc`, `elec`, `Contrôleur de régulation (DDC)`, `automate gtb distech regulateur`, [Re(-8, -5, 16, 10, PAP), Tx(`DDC`, 0, 0, 3.6, { b: 1 })], [[0, -5], [0, 5]]);
  def(`superviseur`, `elec`, `Superviseur / poste GTB`, `niagara supervision`, [Re(-8, -8, 16, 10, PAP), L([[0, 2], [0, 5]]), L([[-4, 5], [4, 5]]), Tx(`SUP`, 0, -3, 3.2, { b: 1 })], [[0, 5]]);
  def(`variateur`, `elec`, `Variateur de fréquence`, `vfd`, [Re(-5, -5, 10, 10, PAP), Tx(`VFD`, 0, 0, 2.6, { b: 1 })], [[0, -5], [0, 5]]);
  def(`moteur`, `elec`, `Moteur électrique`, `m`, [Ci(0, 0, 5, PAP), Tx(`M`, 0, 0, 5)], LR);

  /* ============ REPERES ET DIVERS ============ */
  def(`bulle`, `div`, `Repère numéroté (bulle)`, `repere compteur c1 numero`, [Ci(0, 0, 4, PAP)], [[0, 4], [0, -4], [-4, 0], [4, 0]], { lab: { pos: `centre`, size: 3 } });
  def(`fleche_flux`, `div`, `Sens d'écoulement`, `fleche debit`, [L([[-5, 0], [5, 0]]), Pg([[5, 0], [1.5, -2], [1.5, 2]], INK)], LR);
  def(`repere_flux`, `div`, `Départ / arrivée (continuité)`, `limite prestation raccordement origine`, [Pg([[-10, -4], [5, -4], [10, 0], [5, 4], [-10, 4]], PAP)], [[-10, 0], [10, 0]], { lab: { pos: `centre`, size: 2.4 } });
  def(`jonction`, `div`, `Point de jonction`, `te`, [Ci(0, 0, 1, INK)], [[0, 0]]);

  /* ============ COMPLEMENTS ============ */
  const El = (cx, cy, rx, ry, o) => Object.assign({ k: `E`, cx, cy, rx, ry }, o || {});
  const zig = (x0, x1, y, h, n) => {
    const pts = [[x0, y]];
    const st = (x1 - x0) / n;
    for (let i = 0; i < n; i++) pts.push([x0 + st * (i + 0.5), y + (i % 2 ? h : -h)]);
    pts.push([x1, y]);
    return L(pts);
  };
  const diamond = () => [Pg([[-5, 0], [0, -5], [5, 0], [0, 5]], PAP), L([[-2.5, -2.5], [2.5, 2.5]]), L([[2.5, -2.5], [-2.5, 2.5]])];
  const D4 = [[-5, 0], [5, 0], [0, -5], [0, 5]];
  const capsuleV = () => Pa(`M-5 -7.5 A5 2.5 0 0 1 5 -7.5 L5 7.5 A5 2.5 0 0 1 -5 7.5 Z`, PAP);

  /* Production */
  def(`geo_sondes`, `prod`, `Champ de sondes géothermiques`, `geothermie forage sol vertical sonde`, [Re(-10, -10, 20, 20, PAP), L([[-6, -7], [-6, 2]]), L([[-2, -7], [-2, 2]]), L([[2, -7], [2, 2]]), L([[6, -7], [6, 2]]), Tx(`GEO`, 0, 6.5, 3, { b: 1 })], [[-5, -10], [5, -10]]);
  def(`cheminee`, `prod`, `Conduit de fumée / cheminée`, `evacuation fumees ventouse conduit`, [Re(-3, -10, 6, 20, PAP), Pg([[0, -8], [-2, -4], [2, -4]], INK)], [[0, 10]]);

  /* Stockage */
  def(`citerne`, `stock`, `Cuve / citerne (fioul, gaz)`, `fioul gaz propane stockage combustible`, [Pa(`M-8 -5 H8 A5 5 0 0 1 8 5 H-8 A5 5 0 0 1 -8 -5 Z`, PAP)], [[0, -5], [0, 5], [-13, 0], [13, 0]]);
  def(`ballon_solaire`, `stock`, `Ballon solaire (bi-serpentin)`, `eau chaude sanitaire solaire ballon`, [cyl(), Tx(`SOL`, 0, -4, 3.2, { b: 1 }), L([[-6, 0], [6, 2], [-6, 4], [6, 6], [-6, 8]])], cylPorts);
  def(`ballon_froid`, `stock`, `Ballon tampon eau glacée`, `inertie froid stockage eau glacee`, [cyl(), Tx(`BTF`, 0, 0, 3.4, { b: 1 })], cylPorts);
  def(`vase_sanitaire`, `stock`, `Vase d'expansion sanitaire`, `vase expansion eau chaude sanitaire ecs`, [Ci(0, 0, 8, PAP), Pa(`M-8 0 A8 8 0 0 1 8 0 Z`, INK), Tx(`S`, 0, 4, 3.2, { b: 1 })], [[0, 8]]);
  def(`dosage`, `stock`, `Pot de dosage / traitement d'eau`, `inhibiteur dosage traitement chimique pot a bouchon`, [Re(-7, -6, 14, 12, PAP), Tx(`DOS`, 0, 0, 3.4, { b: 1 })], [[-7, 0], [7, 0]]);
  def(`osmoseur`, `stock`, `Osmoseur / déminéralisation`, `osmose demineralisation traitement eau`, [Re(-8, -8, 16, 16, PAP), Tx(`OSM`, 0, 0, 3.6, { b: 1 })], [[-8, 0], [8, 0]]);

  /* Pompes */
  def(`pompe_relevage`, `pompes`, `Pompe de relevage / immergée`, `eaux usees condensats puisard immergee`, [Ci(0, 0, 5, PAP), Pg([[-3, 3], [0, -3.5], [3, 3]])], [[0, 5], [0, -5]]);
  def(`pompe_doseuse`, `pompes`, `Pompe doseuse`, `dosage injection produit traitement`, [L([[-5, 0], [-3.5, 0]]), L([[3.5, 0], [5, 0]]), Ci(0, 0, 3.5, PAP), Tx(`D`, 0, 0, 3.6)], LR);

  /* Robinetterie */
  def(`v_4voies`, `vannes`, `Vanne 4 voies manuelle`, `melange repartition quatre voies`, diamond(), D4);
  def(`v_flotteur`, `vannes`, `Robinet à flotteur`, `niveau cuve bache remplissage`, [bow(), L([[0, 0], [0, -4]]), L([[0, -4], [7, -7]]), Ci(9, -7.5, 2.2, PAP)], LR);
  def(`groupe_secu`, `vannes`, `Groupe de sécurité (chauffe-eau)`, `soupape clapet ballon eau chaude sanitaire securite`, [bow(), L([[0, 0], [0, 5]]), Pg([[-3, 5], [3, 5], [0, 9]], PAP), L([[0, 9], [0, 12]])], [[-5, 0], [5, 0], [0, 12]]);

  /* Accessoires */
  def(`piquage_te`, `acc`, `Té / piquage`, `tuyauterie derivation raccord`, [L([[-5, 0], [5, 0]]), L([[0, 0], [0, 5]])], [[-5, 0], [5, 0], [0, 5]]);
  def(`coude`, `acc`, `Coude 90°`, `tuyauterie changement direction raccord`, [L([[-5, 0], [0, 0], [0, 5]])], [[-5, 0], [0, 5]]);
  def(`point_fixe`, `acc`, `Point fixe (tuyauterie)`, `ancrage dilatation support`, [L([[-5, 0], [5, 0]]), L([[-1.5, -4], [-1.5, 4]]), L([[1.5, -4], [1.5, 4]]), Ci(0, 0, 1.4, INK)], LR);
  def(`point_coulissant`, `acc`, `Support coulissant (guidage)`, `guide dilatation support patin`, [L([[-5, 0], [5, 0]]), Re(-2, -3, 4, 6)], LR);

  /* Vannes motorisees et regulation */
  def(`v4v_motor`, `reg`, `Vanne 4 voies motorisée`, `melange repartition regulation servomoteur quatre voies`, [diamond(), L([[0, -5], [0, -7]]), Ci(0, -10, 3, PAP), Tx(`M`, 0, -10, 3.2)], D4);
  def(`limiteur_debit`, `reg`, `Limiteur / régulateur de débit`, `debit constant autoflow regulation`, [bow(), L([[0, 0], [0, -4]]), Re(-3, -8, 6, 4, PAP), Tx(`Q`, 0, -6, 2.8)], LR);

  /* Mesure */
  def(`thermostat_amb`, `mesure`, `Thermostat d'ambiance`, `consigne ambiance regulation locale`, [Re(-4, -4, 8, 8, PAP), Tx(`T`, 0, 0, 3.6), L([[0, 4], [0, 5]])], [[0, 5]]);
  def(`sonde_reprise`, `mesure`, `Sonde de température de reprise (air)`, `tr reprise air extrait`, sensor(`TR`), [[0, 5]]);
  def(`sonde_soufflage`, `mesure`, `Sonde de température de soufflage (air)`, `ts soufflage air neuf`, sensor(`TS`), [[0, 5]]);
  def(`detecteur_presence`, `mesure`, `Détecteur de présence`, `pir mouvement occupation`, sensor(`PIR`), [[0, 5]]);
  def(`detecteur_fumee`, `mesure`, `Détecteur de fumée`, `incendie ssi`, sensor(`DF`), [[0, 5]]);
  def(`contacteur_niveau`, `mesure`, `Contrôleur de niveau`, `niveau bas haut flotteur`, sensor(`LS`), [[0, 5]]);
  def(`sonde_vitesse_air`, `mesure`, `Sonde de débit / vitesse d'air`, `anemometre debit air`, sensor(`QT`), [[0, 5]]);
  def(`sonde_lux`, `mesure`, `Sonde de luminosité`, `eclairement lumiere`, sensor(`LUX`), [[0, 5]]);
  def(`contact_fenetre`, `mesure`, `Contact d'ouverture de fenêtre`, `ouvrant detecteur fenetre`, sensor(`FEN`), [[0, 5]]);
  def(`cpt_froid`, `mesure`, `Compteur d'énergie frigorifique`, `calorimetre froid kwh eau glacee`, [Ci(0, 0, 5, PAP), Tx(`kWh`, 0, 0, 2.6), Tx(`FROID`, 0, -7.5, 2.2)], LR);
  def(`cpt_eau_chaude`, `mesure`, `Compteur d'eau chaude sanitaire`, `ecs m3 impulsion divisionnaire`, [Ci(0, 0, 5, PAP), Tx(`m³`, 0, 0, 3.2), Tx(`ECS`, 0, -7.5, 2.2)], LR);
  def(`cpt_eau_froide`, `mesure`, `Compteur d'eau froide`, `ef m3 impulsion divisionnaire`, [Ci(0, 0, 5, PAP), Tx(`m³`, 0, 0, 3.2), Tx(`EF`, 0, -7.5, 2.2)], LR);
  def(`cpt_elec_tri`, `mesure`, `Compteur électrique triphasé (modulaire)`, `countis divisionnaire kwh impulsion`, [Re(-5, -5, 10, 10, PAP), Tx(`kWh`, 0, -1, 2.6), Tx(`3~`, 0, 2.6, 2.2)], [[0, -5], [0, 5]]);

  /* Emission */
  def(`aerotherme`, `emis`, `Aérotherme`, `chauffage air chaud atelier gaz eau`, [Re(-10, -8, 20, 16, PAP), zig(-8, 8, -5, 2, 8), fan(0, 2.5, 4.5)], [[-5, 8], [5, 8]]);
  def(`rideau_air`, `emis`, `Rideau d'air`, `porte entree air chaud`, [Re(-12, -4, 24, 8, PAP), Ci(-7, 0, 2.5), Ci(0, 0, 2.5), Ci(7, 0, 2.5)], [[-12, 0], [12, 0]]);
  def(`radiateur_elec`, `emis`, `Radiateur électrique / convecteur`, `emetteur electrique resistance`, [Re(-10, -5, 20, 10, PAP), zig(-7, 7, 0, 3, 6)], [[0, 5]]);

  /* Aeraulique */
  def(`vav`, `air`, `Boîte à débit variable (VAV)`, `vav terminal debit air variable`, [Re(-8, -5, 16, 10, PAP), L([[-4, -3.5], [4, 3.5]]), Tx(`VAV`, 0, -7.5, 2.4)], [[-8, 0], [8, 0]]);
  def(`cav`, `air`, `Boîte à débit constant (CAV)`, `cav terminal debit air constant`, [Re(-8, -5, 16, 10, PAP), L([[-4, -3.5], [4, 3.5]]), Tx(`CAV`, 0, -7.5, 2.4)], [[-8, 0], [8, 0]]);
  def(`vent_axial`, `air`, `Ventilateur hélicoïde (axial)`, `helicoide soufflage extraction en gaine`, [Re(-7, -5, 14, 10, PAP), El(0, 0, 2.2, 4.2), L([[-7, 0], [-2.2, 0]]), L([[2.2, 0], [7, 0]])], [[-7, 0], [7, 0]]);
  def(`vent_desenfumage`, `air`, `Ventilateur de désenfumage`, `desenfumage ssi extraction fumees`, [fan(0, 0, 5), Tx(`DES`, 0, -7.5, 2.2)], LR);
  def(`melange`, `air`, `Caisson de mélange d'air`, `air neuf recycle melange registres`, [Re(-10, -8, 20, 16, PAP), L([[-7, -6], [0, 0]]), L([[7, -6], [0, 0]]), L([[0, 0], [0, 6]])], [[-5, -8], [5, -8], [0, 8]]);
  def(`clapet_air_retour`, `air`, `Clapet anti-retour d'air`, `non retour gaine`, [Re(-5, -5, 10, 10, PAP), Pg([[-3, -3], [3, 0], [-3, 3]]), L([[3, -3.5], [3, 3.5]])], LR);
  def(`volet_desenf`, `air`, `Volet de désenfumage`, `desenfumage ssi vd`, [Re(-5, -5, 10, 10, PAP), L([[-3.5, -3.5], [3.5, 3.5]]), Tx(`VD`, 0, -7.5, 2.4)], LR);
  def(`gaine_souple`, `air`, `Gaine souple`, `conduit flexible raccordement`, [Pa(`M-8 0 Q-6.5 -3 -5 0 T-2 0 T1 0 T4 0 T7 0 L8 0`)], [[-8, 0], [8, 0]]);
  def(`deshumidificateur`, `air`, `Déshumidificateur`, `assechement dh condensation`, [Re(-5, -10, 10, 20, PAP), Tx(`DH`, 0, 0, 3.4, { b: 1 })], [[-5, 0], [5, 0]]);
  def(`batt_dx`, `air`, `Batterie à détente directe`, `dx drv frigorifique batterie`, batt(`DX`), battPorts);
  def(`hotte`, `air`, `Hotte`, `extraction cuisine laboratoire`, [Pg([[-8, 4], [8, 4], [4, -4], [-4, -4]], PAP), L([[0, -4], [0, -8]])], [[0, -8]]);
  def(`grille_transfert`, `air`, `Grille de transfert / de reprise`, `porte mur transfert air`, [Re(-6, -4, 12, 8, PAP), L([[-6, -1.3], [6, -1.3]]), L([[-6, 1.3], [6, 1.3]])], [[0, -4], [0, 4]]);

  /* Frigorifique */
  def(`v4v_frigo`, `frigo`, `Vanne 4 voies (inversion de cycle)`, `inversion cycle pac reversible chaud froid`, [Re(-6, -5, 12, 10, PAP), L([[-3, -5], [3, 5]]), L([[3, -5], [-3, 5]], DSH)], [[-3, -5], [3, -5], [-3, 5], [3, 5]]);
  def(`ev_frigo`, `frigo`, `Électrovanne frigorifique`, `solenoide liquide frigorifique`, [bow(), L([[0, 0], [0, -4]]), Re(-3, -8, 6, 4, PAP), L([[-3, -4], [3, -8]])], LR);
  def(`detendeur_elec`, `frigo`, `Détendeur électronique`, `eev frigorifique moteur pas a pas`, [bow(), motor()], LR);
  def(`sep_huile`, `frigo`, `Séparateur d'huile`, `frigorifique huile compresseur`, [capsuleV(), Tx(`SH`, 0, 0, 3, { b: 1 })], [[0, -10], [0, 10]]);
  def(`accumulateur`, `frigo`, `Bouteille anti-coup de liquide (accumulateur)`, `frigorifique aspiration`, [capsuleV(), Tx(`AC`, 0, 0, 3, { b: 1 })], [[0, -10], [0, 10]]);
  def(`pressostat_hpbp`, `frigo`, `Pressostat HP/BP combiné`, `hp bp securite frigorifique`, sensor(`HP/BP`), [[0, 5]]);

  /* Sanitaire et incendie */
  def(`wc`, `sanit`, `WC`, `cuvette toilettes appareil sanitaire`, [Re(-4, -8, 8, 4, PAP), El(0, 0, 4, 5, PAP)], [[0, -8]]);
  def(`douche`, `sanit`, `Douche`, `appareil sanitaire pomme`, [L([[0, -6], [0, -4]]), Pg([[-4, -4], [4, -4], [2, 0], [-2, 0]], PAP), L([[-2, 2], [-2, 4]]), L([[0, 2], [0, 4]]), L([[2, 2], [2, 4]])], [[0, -6]]);
  def(`sprinkler`, `sanit`, `Tête de sprinkler`, `incendie extinction automatique`, [L([[0, -6], [0, -3.5]]), Ci(0, 0, 3.5, PAP), L([[-2, 0], [2, 0]]), L([[0, -2], [0, 2]])], [[0, -6]]);
  def(`station_relevage`, `sanit`, `Station de relevage (eaux usées)`, `eaux usees refoulement poste`, [Re(-8, -8, 16, 16, PAP), Tx(`SR`, 0, -1.5, 4.5, { b: 1 }), Tx(`relevage`, 0, 5, 2.4)], [[-8, 0], [8, 0]]);

  /* Electricite et GTB */
  def(`passerelle`, `elec`, `Passerelle / concentrateur (M-Bus, Modbus)`, `gateway mbus modbus bacnet lon`, [Re(-8, -5, 16, 10, PAP), Tx(`GW`, 0, 0, 3.6, { b: 1 })], [[0, -5], [0, 5]]);
  def(`module_es`, `elec`, `Module d'entrées / sorties`, `io entrees sorties extension`, [Re(-8, -5, 16, 10, PAP), Tx(`E/S`, 0, 0, 3.4, { b: 1 })], [[0, -5], [0, 5]]);
  def(`switch_reseau`, `elec`, `Commutateur réseau (switch)`, `ethernet reseau ip`, [Re(-8, -4, 16, 8, PAP), Tx(`SW`, 0, 0, 3.4, { b: 1 })], [[-8, 0], [8, 0]]);
  def(`centrale_mesure`, `elec`, `Centrale de mesure électrique`, `diris socomec multimetre puissance`, [Re(-8, -5, 16, 10, PAP), Tx(`CM`, 0, 0, 3.6, { b: 1 })], [[0, -5], [0, 5]]);
  def(`armoire_gtb`, `elec`, `Armoire GTB`, `automates coffret supervision gtb`, [Re(-8, -10, 16, 20, PAP), Tx(`GTB`, 0, 0, 3.6, { b: 1 })], [[0, 10]]);
  def(`panneau_pv`, `elec`, `Panneau photovoltaïque`, `solaire pv photovoltaique production electricite`, [Re(-10, -6, 20, 12, PAP), L([[-3.33, -6], [-3.33, 6]]), L([[3.33, -6], [3.33, 6]]), L([[-10, 0], [10, 0]])], [[0, 6]]);
  def(`transfo`, `elec`, `Transformateur`, `tension poste`, [Ci(-3, 0, 4.5, PAP), Ci(3, 0, 4.5)], [[-7.5, 0], [7.5, 0]]);
  def(`disjoncteur`, `elec`, `Disjoncteur / interrupteur`, `protection coupure sectionneur`, [L([[-5, 0], [-2, 0]]), L([[-2, 0], [3, -4]]), L([[3, 0], [5, 0]])], LR);

  /* Corrections de libelles et mots cles de recherche (abreviations courantes) */
  const KW_EXTRA = {
    chaudiere: `chaudiere murale gaz naturel`, pac_air_eau: `aerothermie pompe a chaleur air eau`, pac_eau_eau: `geothermie pompe a chaleur eau eau`,
    groupe_froid: `eau glacee production froid`, rcu: `reseau urbain sous station primaire`, ballon_ecs: `ecs`, circ_bouclage: `ecs boucle`,
    echangeur_plaques: `sous station primaire secondaire`, vase_membrane: `vase expansion chauffage`, cta: `cta double flux`,
    vc: `ventilo convecteur`, split_int: `drv vrv climatisation`, split_ext: `drv vrv climatisation`,
    ddc: `ecy eclypse controleur automate distech`, superviseur: `niagara n3 n4 distech supervision`,
    cpt_elec: `countis e43 e44 diris g30 a10 a30 m70`, cpt_energie: `compteur chaleur calories`, cpt_eau: `compteur eau froide`,
    v_equil: `stad`, v_equil_bride: `staf`, reg_dp: `stap`, repere_flux: `renvoi feuille suite continuite`, bulle: `numero repere compteur`,
    sonde_gaine: `tg conduit`, filtre_tamis: `y tamis`, disconnecteur: `ba anti retour sanitaire`
  };
  for (const id in KW_EXTRA) { const d = SYM.byId[id]; if (d) { d.kw = d.kw + ` ` + KW_EXTRA[id]; d.search = norm(d.name + ` ` + d.kw); } }

  /* ---------- Pictos importes depuis un fichier SVG ---------- */
  function parseTransform(t) {
    let m = [1, 0, 0, 1, 0, 0];
    const re = /(\w+)\s*\(([^)]*)\)/g;
    let r;
    while ((r = re.exec(t))) {
      const a = r[2].split(/[\s,]+/).filter(Boolean).map(parseFloat);
      let n = [1, 0, 0, 1, 0, 0];
      if (r[1] === `matrix` && a.length === 6) n = a;
      else if (r[1] === `translate`) n = [1, 0, 0, 1, a[0] || 0, a[1] || 0];
      else if (r[1] === `scale`) n = [a[0], 0, 0, a.length > 1 ? a[1] : a[0], 0, 0];
      else if (r[1] === `rotate`) {
        const c = Math.cos((a[0] || 0) * Math.PI / 180), s = Math.sin((a[0] || 0) * Math.PI / 180);
        n = [c, s, -s, c, 0, 0];
        if (a.length === 3) n = mul(mul([1, 0, 0, 1, a[1], a[2]], n), [1, 0, 0, 1, -a[1], -a[2]]);
      }
      m = mul(m, n);
    }
    return m;
  }

  function fromSvg(text, name) {
    const dom = new DOMParser().parseFromString(text, `image/svg+xml`);
    if (!dom.documentElement || dom.querySelector(`parsererror`)) throw new Error(`Fichier SVG invalide`);
    const raw = [];
    const styleOf = (el, inh) => {
      const st = Object.assign({}, inh);
      for (const k of [`fill`, `stroke`, `stroke-width`]) { const v = el.getAttribute(k); if (v !== null) st[k] = v; }
      const css = el.getAttribute(`style`);
      if (css) css.split(`;`).forEach((p) => { const kv = p.split(`:`); if (kv.length === 2) st[kv[0].trim()] = kv[1].trim(); });
      return st;
    };
    const walk = (el, m, inh) => {
      if (el.nodeType !== 1) return;
      const tag = el.localName;
      if ([`defs`, `style`, `metadata`, `title`, `desc`, `clipPath`, `mask`, `text`, `image`].indexOf(tag) >= 0) return;
      let mm = m;
      const tr = el.getAttribute(`transform`);
      if (tr) mm = mul(m, parseTransform(tr));
      const st = styleOf(el, inh);
      const g = (a) => parseFloat(el.getAttribute(a) || 0);
      let c = null;
      if (tag === `path`) c = parsePath(el.getAttribute(`d`) || ``);
      else if (tag === `line`) c = [[`M`, g(`x1`), g(`y1`)], [`L`, g(`x2`), g(`y2`)]];
      else if (tag === `polyline` || tag === `polygon`) {
        const n = (el.getAttribute(`points`) || ``).split(/[\s,]+/).filter(Boolean).map(parseFloat);
        c = [];
        for (let i = 0; i + 1 < n.length; i += 2) c.push([i ? `L` : `M`, n[i], n[i + 1]]);
        if (tag === `polygon`) c.push([`Z`]);
      } else if (tag === `rect`) {
        const x = g(`x`), y = g(`y`), w = g(`width`), h = g(`height`);
        c = [[`M`, x, y], [`L`, x + w, y], [`L`, x + w, y + h], [`L`, x, y + h], [`Z`]];
      } else if (tag === `circle`) c = ellipseCmds(g(`cx`), g(`cy`), g(`r`), g(`r`));
      else if (tag === `ellipse`) c = ellipseCmds(g(`cx`), g(`cy`), g(`rx`), g(`ry`));
      if (c && c.length) {
        const fillRaw = (st.fill === undefined ? `#000` : st.fill).toLowerCase();
        const strokeRaw = (st.stroke === undefined ? `none` : st.stroke).toLowerCase();
        let f = null;
        if (fillRaw !== `none` && fillRaw !== `transparent`) f = (fillRaw === `#fff` || fillRaw === `#ffffff` || fillRaw === `white`) ? `paper` : `ink`;
        const hasStroke = strokeRaw !== `none` && strokeRaw !== `transparent`;
        if (f || hasStroke) raw.push({ c: xfCmds(c, mm), f, sw: hasStroke ? (parseFloat(st[`stroke-width`]) || 1) : 0 });
      }
      for (const ch of el.children) walk(ch, mm, st);
    };
    walk(dom.documentElement, [1, 0, 0, 1, 0, 0], {});
    if (!raw.length) throw new Error(`Aucune forme exploitable dans ce SVG`);
    const tmp = raw.map((s) => ({ c: s.c }));
    const bb = bboxOf(tmp);
    const bw = Math.max(bb[2] - bb[0], 0.001), bh = Math.max(bb[3] - bb[1], 0.001);
    const sc = 10 / Math.max(bw, bh);
    const cx = (bb[0] + bb[2]) / 2, cy = (bb[1] + bb[3]) / 2;
    const mt = [sc, 0, 0, sc, -cx * sc, -cy * sc];
    const shapes = raw.map((s) => ({
      c: xfCmds(s.c, mt).map((a) => a.map((v, i) => (i ? r3(v) : v))),
      f: s.f, m: Math.max(0.4, Math.min(4, s.sw ? s.sw * sc / 0.35 : 1)), dash: null
    }));
    const hw = r3(bw * sc / 2), hh = r3(bh * sc / 2);
    const id = `c_` + norm(name).replace(/[^a-z0-9]+/g, `_`).slice(0, 24) + `_` + Math.random().toString(36).slice(2, 6);
    return { id, cat: `custom`, name, kw: `svg importe personnalise`, shapes, ports: [[-hw, 0], [hw, 0], [0, -hh], [0, hh]], custom: true };
  }

  /* Verifie et nettoie la definition d un picto personnalise lue dans un fichier
     (bibliotheque importee, dessin enregistre) avant de l enregistrer. */
  function cleanSym(c) {
    if (!c || typeof c !== `object`) return null;
    const id = String(c.id || ``);
    if (!/^[A-Za-z0-9_]{1,60}$/.test(id)) return null;
    const num = (v) => (typeof v === `number` && isFinite(v) ? v : null);
    const shapes = [];
    for (const sh of (Array.isArray(c.shapes) ? c.shapes : [])) {
      if (sh && sh.t) {
        const x = num(sh.x), y = num(sh.y), sz = num(sh.s);
        if (x === null || y === null || sz === null) continue;
        shapes.push({ t: 1, txt: String(sh.txt || ``).slice(0, 40), x, y, s: sz, b: !!sh.b });
        continue;
      }
      if (!sh || !Array.isArray(sh.c)) continue;
      const cmds = [];
      let ok = true;
      for (const a of sh.c) {
        if (!Array.isArray(a) || !/^[MLCZ]$/.test(a[0])) { ok = false; break; }
        const need = a[0] === `C` ? 7 : (a[0] === `Z` ? 1 : 3);
        if (a.length !== need) { ok = false; break; }
        for (let i = 1; i < a.length; i++) if (num(a[i]) === null) ok = false;
        if (!ok) break;
        cmds.push(a.slice());
      }
      if (!ok || !cmds.length) continue;
      shapes.push({ c: cmds, f: sh.f === `paper` || sh.f === `ink` ? sh.f : null, m: Math.max(0.2, Math.min(6, num(sh.m) || 1)), dash: sh.dash === `d` ? `d` : null });
    }
    if (!shapes.length) return null;
    const ports = (Array.isArray(c.ports) ? c.ports : []).filter((q) => Array.isArray(q) && num(q[0]) !== null && num(q[1]) !== null).slice(0, 24).map((q) => [q[0], q[1]]);
    return { id, cat: `custom`, name: String(c.name || id).slice(0, 80), kw: String(c.kw || ``).slice(0, 200), shapes, ports, custom: true };
  }

  SYM.clean = cleanSym;
  SYM.fromSvg = fromSvg;
  SYM.addCustom = (d) => register(d);
  SYM.removeCustom = (id) => {
    const d = SYM.byId[id];
    if (d) { SYM.list.splice(SYM.list.indexOf(d), 1); delete SYM.byId[id]; }
  };
  SYM.catIndex = (id) => CATS.findIndex((c) => c[0] === id);
  window.SYM = SYM;
})();
