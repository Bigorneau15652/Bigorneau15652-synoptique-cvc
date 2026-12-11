/* ============================================================
   Generateur PDF vectoriel minimal (sans bibliotheque externe)
   Polices Helvetica et Helvetica-Bold (standard PDF), encodage WinAnsi.
   ============================================================ */
(function () {
  const MM = 72 / 25.4;

  /* Largeurs Helvetica (en 1/1000 em) pour les codes 32 a 126 */
  const W = [278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278,
    556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556,
    1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778,
    667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556,
    333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556,
    556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584];

  function charW(ch) {
    let c = ch.charCodeAt(0);
    if (c < 32 || c > 126) {
      const b = ch.normalize(`NFD`).charCodeAt(0);
      c = (b >= 32 && b <= 126) ? b : 0;
      if (!c) return 556;
    }
    return W[c - 32];
  }
  function textWidth(str, size, bold) {
    let w = 0;
    for (const ch of String(str)) w += charW(ch);
    return w * size / 1000 * (bold ? 1.06 : 1);
  }

  const CP1252 = { 8364: 128, 8218: 130, 402: 131, 8222: 132, 8230: 133, 8224: 134, 8225: 135, 710: 136, 8240: 137, 352: 138, 8249: 139, 338: 140, 381: 142, 8216: 145, 8217: 146, 8220: 147, 8221: 148, 8226: 149, 8211: 150, 8212: 151, 732: 152, 8482: 153, 353: 154, 8250: 155, 339: 156, 382: 158, 376: 159 };
  function pdfStr(s) {
    let o = `(`;
    for (const ch of String(s)) {
      let c = ch.codePointAt(0);
      if (c > 255) c = CP1252[c] || 63;
      if (c === 40 || c === 41 || c === 92) o += `\\` + ch;
      else if (c < 32 || c > 126) o += `\\` + (`00` + c.toString(8)).slice(-3);
      else o += ch;
    }
    return o + `)`;
  }

  const num = (n) => { const v = Math.round(n * 1000) / 1000; return String(Object.is(v, -0) ? 0 : v); };
  function rgb(hex) {
    let h = String(hex || `#000000`).replace(`#`, ``);
    if (h.length === 3) h = h.split(``).map((c) => c + c).join(``);
    const n = parseInt(h, 16) || 0;
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255].map((v) => num(v)).join(` `);
  }

  function pathOps(c) {
    let o = ``;
    for (const a of c) {
      if (a[0] === `M`) o += num(a[1]) + ` ` + num(a[2]) + ` m\n`;
      else if (a[0] === `L`) o += num(a[1]) + ` ` + num(a[2]) + ` l\n`;
      else if (a[0] === `C`) o += a.slice(1).map(num).join(` `) + ` c\n`;
      else if (a[0] === `Z`) o += `h\n`;
    }
    return o;
  }

  function contentStream(shapes, H) {
    let s = `${num(MM)} 0 0 ${num(-MM)} 0 ${num(H * MM)} cm\n1 j 0 J\n`;
    for (const sh of shapes) {
      if (sh.k === `p`) {
        const hasS = !!sh.s && sh.w > 0, hasF = !!sh.f;
        if (!hasS && !hasF) continue;
        s += `q\n`;
        if (hasS) { s += rgb(sh.s) + ` RG\n` + num(sh.w) + ` w\n`; s += sh.d && sh.d.length ? `[${sh.d.map(num).join(` `)}] 0 d\n` : `[] 0 d\n`; }
        if (hasF) s += rgb(sh.f) + ` rg\n`;
        s += pathOps(sh.c);
        s += hasS && hasF ? `B\n` : (hasF ? `f\n` : `S\n`);
        s += `Q\n`;
      } else if (sh.k === `t`) {
        if (!sh.tx) continue;
        const w = textWidth(sh.tx, sh.sz, sh.b);
        const af = sh.a === `middle` ? 0.5 : (sh.a === `end` ? 1 : 0);
        const th = (sh.r || 0) * Math.PI / 180, c = Math.cos(th), sn = Math.sin(th);
        const x0 = sh.x - w * af * c, y0 = sh.y - w * af * sn;
        s += `q\nBT\n` + rgb(sh.col) + ` rg\n/${sh.b ? `F2` : `F1`} ${num(sh.sz)} Tf\n`;
        s += `${num(c)} ${num(sn)} ${num(sn)} ${num(-c)} ${num(x0)} ${num(y0)} Tm\n${pdfStr(sh.tx)} Tj\nET\nQ\n`;
      } else if (sh.k === `i` && sh.jpeg) {
        s += `q\n${num(sh.w)} 0 0 ${num(-sh.h)} ${num(sh.x)} ${num(sh.y + sh.h)} cm\n/Im1 Do\nQ\n`;
      }
    }
    return s;
  }

  function latin1(str) {
    const b = new Uint8Array(str.length);
    for (let i = 0; i < str.length; i++) b[i] = str.charCodeAt(i) & 255;
    return b;
  }
  function concat(parts) {
    let n = 0;
    for (const p of parts) n += p.length;
    const o = new Uint8Array(n);
    let k = 0;
    for (const p of parts) { o.set(p, k); k += p.length; }
    return o;
  }
  async function deflate(bytes) {
    if (typeof CompressionStream === `undefined`) return null;
    const cs = new CompressionStream(`deflate`);
    const w = cs.writable.getWriter();
    w.write(bytes); w.close();
    return new Uint8Array(await new Response(cs.readable).arrayBuffer());
  }

  async function build(pages, title) {
    let img = null;
    for (const pg of pages) { const f = pg.shapes.find((x) => x.k === `i` && x.jpeg); if (f) { img = f; break; } }
    const objs = [];
    const add = (head, stream) => { objs.push({ head, stream }); return objs.length; };
    add(`<< /Type /Catalog /Pages 2 0 R >>`);
    add(``);
    add(`<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>`);
    add(`<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>`);
    if (img) add(`<< /Type /XObject /Subtype /Image /Width ${img.jpeg.w} /Height ${img.jpeg.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${img.jpeg.bytes.length} >>`, img.jpeg.bytes);
    const kids = [];
    for (const pg of pages) {
      const raw = latin1(contentStream(pg.shapes, pg.h));
      const packed = await deflate(raw);
      const pageId = objs.length + 1;
      kids.push(`${pageId} 0 R`);
      add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${num(pg.w * MM)} ${num(pg.h * MM)}] /Contents ${pageId + 1} 0 R /Resources << /Font << /F1 3 0 R /F2 4 0 R >>${img ? ` /XObject << /Im1 5 0 R >>` : ``} >> >>`);
      add(`<< /Length ${(packed || raw).length}${packed ? ` /Filter /FlateDecode` : ``} >>`, packed || raw);
    }
    objs[1].head = `<< /Type /Pages /Kids [${kids.join(` `)}] /Count ${kids.length} >>`;
    const infoId = add(`<< /Title ${pdfStr(title || `Synoptique CVC`)} /Producer (Synoptique CVC) >>`);

    const parts = [latin1(`%PDF-1.4\n%\xE2\xE3\xCF\xD3\n`)];
    const offsets = [];
    let pos = parts[0].length;
    objs.forEach((o, i) => {
      offsets.push(pos);
      const a = latin1(`${i + 1} 0 obj\n${o.head}\n`);
      const parts2 = [a];
      if (o.stream) { parts2.push(latin1(`stream\n`), o.stream, latin1(`\nendstream\n`)); }
      parts2.push(latin1(`endobj\n`));
      const b2 = concat(parts2);
      parts.push(b2); pos += b2.length;
    });
    let xref = `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
    for (const o of offsets) xref += (`0000000000` + o).slice(-10) + ` 00000 n \n`;
    xref += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R /Info ${infoId} 0 R >>\nstartxref\n${pos}\n%%EOF\n`;
    parts.push(latin1(xref));
    return new Blob([concat(parts)], { type: `application/pdf` });
  }

  window.PDFW = { build, textWidth };
})();
