// TEST COPY ONLY: walks the game and measures every one-line text that sits in a small box of its own
import { S, P, save } from "./js/core.js";
const q = new URLSearchParams(location.search);
if (q.has("audit")) {
  const $ = s => document.querySelector(s), wait = ms => new Promise(r => setTimeout(r, ms));
  const cv = document.createElement("canvas").getContext("2d"), rows = new Map();
  let where = "";
  const boxed = c => c.backgroundImage !== "none" || !/rgba\(0, 0, 0, 0\)|transparent/.test(c.backgroundColor) || parseFloat(c.borderTopWidth) > 0 || /inset/.test(c.boxShadow);
  const path = e => { const f = x => x.tagName.toLowerCase() + (x.id ? "#" + x.id : "") + [...x.classList].slice(0, 3).map(k => "." + k).join(""); return (e.parentElement ? f(e.parentElement) + ">" : "") + f(e); };
  const off = document.createElement("style"); off.textContent = "*,*::before,*::after{transform:none!important;rotate:none!important;scale:none!important;animation:none!important;transition:none!important}";
  const scan = () => {
    document.head.append(off);
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), seen = new Set(), list = [];
    while (walk.nextNode()) { const n = walk.currentNode; if (n.textContent.trim() && !n.parentElement.closest("svg,script,style,#auditOut")) list.push(n); }
    for (const n of list) {
      const el = n.parentElement; if (seen.has(el)) continue; seen.add(el);
      const cs = getComputedStyle(el); if (cs.visibility !== "visible" || el.offsetParent === null && cs.position !== "fixed") continue;
      const r = document.createRange(); r.selectNodeContents(n); const rs = [...r.getClientRects()].filter(x => x.width > 1); if (rs.length !== 1) continue;
      let b = el, bc = cs, d = 0; while (b && !boxed(bc) && d < 1) { b = b.parentElement; bc = b && getComputedStyle(b); d++; }
      if (!b || !boxed(bc)) continue;
      const br = b.getBoundingClientRect(); if (br.height > 50 || br.height < 6 || br.width < 6) continue;
      // other text above or under it: a stack, not a label
      if ([...b.querySelectorAll("*")].some(x => x !== el && x.childNodes.length && [...x.childNodes].some(y => y.nodeType === 3 && y.textContent.trim()) && (x.getBoundingClientRect().top >= rs[0].bottom - 3 || x.getBoundingClientRect().bottom <= rs[0].top + 3) && x.getBoundingClientRect().height)) continue;
      let t = n.textContent.trim(); if (cs.textTransform === "uppercase") t = t.toUpperCase();
      const wrap = document.createElement("span"), probe = document.createElement("span"); probe.style.cssText = "display:inline-block;width:0;height:0;padding:0;margin:0;border:0;min-width:0;min-height:0;box-shadow:none;background:none;vertical-align:baseline"; wrap.style.cssText = "all:unset"; n.before(wrap); wrap.append(n, probe); const base = probe.getBoundingClientRect().bottom; probe.remove(); wrap.replaceWith(n);
      cv.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; const z = 1;
      const m = cv.measureText(t), cap = cv.measureText(/[A-Z0-9bdfhkl]/.test(t) ? "H" : "x").actualBoundingBoxAscent * z, dn = Math.max(0, m.actualBoundingBoxDescent) * z;
      const ls = parseFloat(cs.letterSpacing) || 0, bt = parseFloat(bc.borderTopWidth) || 0, bb = parseFloat(bc.borderBottomWidth) || 0, bl = parseFloat(bc.borderLeftWidth) || 0, brr = parseFloat(bc.borderRightWidth) || 0;
      const top = base - cap - br.top - bt, bot = br.bottom - bb - base, lt = rs[0].left - br.left - bl, rt = br.right - brr - rs[0].right + ls;
      const k = path(el) + (b !== el ? " in " + path(b) : ""), f = x => Math.round(x * 10) / 10, v = { k, where, t: t.slice(0, 18), h: f(br.height), top: f(top), bot: f(bot), d: f((top - bot) / 2), under: f(bot - dn), lt: f(lt), rt: f(rt), fs: cs.fontSize + " " + cs.fontFamily.split(",")[0].replace(/"/g, "") + " " + cs.fontWeight };
      const o = rows.get(k); if (Math.abs(v.lt - v.rt) > 9 && b !== el) continue; if (!o || Math.abs(v.d) > Math.abs(o.d) || v.under < o.under) rows.set(k, v);
    }
    off.remove();
  };
  const go = async (h, ms = 700) => { location.hash = h; await wait(ms); where = h; scan(); };
  const hit = async (s, ms = 700) => { const e = typeof s === "string" ? $(s) : s; if (!e) return void (miss.push(s)); e.click(); await wait(ms); where = location.hash + " " + s; scan(); };
  const miss = [];
  const main = async () => {
    S.mute = true; S.parts = 60000; S.packs = 5; S.owned = {};
    P.pedals.forEach((p, i) => { if (i % 3) S.owned[p.id] = { n: 1 + (i % 5), foil: i % 7 === 0, at: 1 }; }); save();
    await document.fonts.ready; await wait(900);
    const steps = {
      home: async () => { await go("#packs"); await hit("#gear"); $("#gear") && document.querySelectorAll("dialog[open]").forEach(d => d.close()); await hit("#openBtn", 3200); await hit("#revealAll", 4500); await hit("#rDone", 900); },
      col: async () => {
        await go("#collection", 1500); await go("#families", 900); await hit("#fams [data-f]", 900); await go("#collection", 1200);
        for (const t of [0, 1, 2, 3, 4]) { const c = document.querySelector(`#grid [data-id] .t${t}`)?.closest("[data-id]") || document.querySelector(`#grid .t${t}[data-id]`); if (c) { await hit(c, 900); await hit("#iRead", 900); document.querySelectorAll("dialog[open]").forEach(d => d.close()); $("#iClose")?.click(); await wait(700); } else miss.push("t" + t); }
      },
      page: async () => { const { openEntry } = await import("./js/pedal-page.js"); for (const p of ["ts808", "klon-gold", "ch-ce2", "rat-rat2", "wah-gcb95", "rv-bigsky"]) { openEntry(p); await wait(500); where = "page " + p; scan(); for (const t of document.querySelectorAll("#entry [role=tab]")) await hit(t, 450); await hit("#entry .ppfoot button", 500); } $("#entry").close(); },
      play: async () => {
        await go("#challenges", 900); await hit("#quiz [data-o]", 700); await go("#board", 1000); await go("#play", 900);
        await go("#gigs", 900); await hit('[data-gig="0"]', 800); await hit('[data-fam="all"]', 500); for (let i = 0; i < 4; i++) await hit(".gtile:not(.used)", 400); await hit("#gPlay", 5000);
        await go("#crate", 900); await hit("#cdGo", 1200); await hit("#cdArena .cdslot", 1600); await go("#mystery", 900); await hit("#mpGo", 1500); await hit("#mpClue", 1000); await hit("#mpArena [data-guess]", 1500);
        await go("#battle", 1000); for (let i = 0; i < 8 && $("#bbGuideNext"); i++) await hit("#bbGuideNext", 200); await hit("[data-band]", 600); for (let i = 0; i < 8 && $("#bbGuideNext"); i++) await hit("#bbGuideNext", 200); await hit("#bbStart", 3500); for (let i = 0; i < 3; i++) { await hit("#bbArena [data-card]:not([aria-disabled])", 400); await hit("#bbPlay", 3000); }
      }
    };
    for (const k of (q.get("audit") || Object.keys(steps).join()).split(",")) try { await steps[k](); } catch (e) { miss.push(k + ": " + e.message); }
    const all = [...rows.values()], lim = +(q.get("lim") || 0.45), bad = q.has("all") ? all : all.filter(v => Math.abs(v.d) >= lim || v.under < 1 || (Math.abs(v.lt - v.rt) > 1.5 && Math.abs(v.lt - v.rt) < 9));
    bad.sort((a, b) => Math.abs(b.d) - Math.abs(a.d));
    const o = document.createElement("pre"); o.id = "auditOut"; o.textContent = `AUDITED ${all.length}, listed ${bad.length}; not found: ${miss.map(String).join(" | ").slice(0, 600)}\n` + bad.map(v => `${v.k} | ${v.t} | h${v.h} top ${v.top} bot ${v.bot} (${v.d > 0 ? "low" : "high"} ${Math.abs(v.d)}) under ${v.under} L${v.lt} R${v.rt} | ${v.fs} | ${v.where}`).join("\n");
    document.body.replaceChildren(o); document.body.style.cssText = "display:block;overflow:auto;height:auto"; document.title = "audit done";
  };
  main();
}
