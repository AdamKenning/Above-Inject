const VERSION = "4.3.2";

function extra2(){
// =====================================================================
// Core: shared by every module below
// =====================================================================
const W = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window;
const sleep = ms => new Promise(r => setTimeout(r, ms));

// run fn every `every` ms until it returns true (gives up after `timeout`)
function whenReady(fn, every = 100, timeout = 30000){
    if (fn()) return;
    const t = setInterval(() => { if (fn()) clearInterval(t); }, every);
    setTimeout(() => clearInterval(t), timeout);
}

// defect type id -> the page's own colour for it (copied from its private table in analystAutoMapV2.js)
const DEFECT_TYPE_COLOURS = {1:"#9400D3",2:"#6B7280",3:"#1F2937",4:"#DC2626",5:"#EA580C",6:"#F59E0B",7:"#2563EB",8:"#E11D48",9:"#EC4899",
    10:"#A16207",11:"#0891B2",12:"#84CC16",13:"#9400D3",14:"#7E22CE",15:"#D946EF",16:"#FBBF24",17:"#92400E",18:"#EA580C",19:"#DC2626",
    20:"#6B7280",21:"#BE123C",22:"#6B7280",23:"#1F2937",24:"#DB2777",25:"#7C3AED",26:"#0891B2",27:"#6B7280",31:"#DC2626",32:"#EA580C",
    33:"#F59E0B",34:"#2563EB",35:"#E11D48",36:"#7C3AED",37:"#EC4899",38:"#A16207",39:"#2563EB",40:"#0891B2",41:"#0EA5E9",42:"#0284C7",
    43:"#84CC16",44:"#9CA3AF",45:"#22C55E",46:"#D97706",47:"#4B5563",48:"#EF4444",49:"#003300",50:"#7E22CE",51:"#D946EF",52:"#FBBF24",
    53:"#f54242",54:"#78350F",55:"#DC2626",56:"#6B7280",57:"#BE123C",58:"#EC4899",59:"#06B6D4",60:"#38BDF8",61:"#84CC16",62:"#9CA3AF",
    63:"#4ADE80",64:"#F97316",65:"#4B5563",66:"#EF4444",67:"#D97706",68:"#CA8A04",69:"#3B82F6",70:"#4F46E5",71:"#C026D3",72:"#44403C",
    73:"#166534",74:"#5B21B6",75:"#F59E0B",76:"#DC2626",77:"#BE123C",78:"#991B1B",79:"#7C3AED",80:"#F472B6",81:"#14B8A6",82:"#F59E0B",
    83:"#5B21B6",84:"#7C3AED",85:"#475569"};
// page keybinds: key -> id of the page's own button
const KEYBINDS = { s: 'Save', d: 'Delete', r: 'OpenCause', t: 'OpenType', f: 'Edit', x: 'Move', c: 'GroupMove', q: 'PrevAnomaly', e: 'NextAnomaly', tab: 'CycleDefect', k: 'ShowKeys', z: 'ColourCycle', w: 'ToggleLayer' };
// display names; PrevAnomaly / NextAnomaly / CycleDefect are ours (no page button)
const KEY_LABELS = { Edit: 'Fix (Edit)', GroupMove: 'Group Move', PrevAnomaly: 'Previous anomaly (List Check order)', NextAnomaly: 'Next anomaly (List Check order)',
    CycleDefect: 'Cycle defects on this module', OpenCause: 'Root cause (then number, S)', OpenType: 'Defect type (then number, S)', ShowKeys: 'Show keybinds on screen', ColourCycle: 'Colouring: type / root cause (hold Z + number: by List Check row)', ToggleLayer: 'Toggle the last switched map layer' };
const OWN_ACTIONS = { PrevAnomaly: () => stepAnomaly(-1), NextAnomaly: () => stepAnomaly(1), CycleDefect: () => cycleDefect('Next Defect'),
    OpenCause: () => W.akOpenList?.('rootCause'), OpenType: () => W.akOpenList?.('defectType'), ShowKeys: () => keyHints(), ColourCycle: () => W.akColourZ?.(), ToggleLayer: () => W.akLastLayer?.() };   // R / T: open the list, then type its number   // display names for page buttons

// K: show every keybind as a small label on its button / box, all at once (K again, Esc, any click or scroll hides them)
let keyHintEls = [];
function keyHints(){
    if (keyHintEls.length) return hideKeyHints();
    const q = s => document.querySelector(s);
    const targets = [
        ...[...document.querySelectorAll('.ak-panel [data-btn]')].map(b => [b, keyFor(b.dataset.btn)]),
        [q('.ak-panel .ak-counter'), 'Tab'],
        [q('.ak-panel select[data-k="defectType"]'), 'T'],
        [q('.ak-panel select[data-k="rootCause"]'), 'R'],
        [q('.ak-panel [data-act="block"]'), 'B'],
        [q('.ak-panel [data-act="colour"]'), 'Z'],
        [q('.ak-panel [data-act="info"]'), 'I'],
        [q('.ak-panel [data-act="keys"]'), 'K'],
        [q('.ak-imgs [data-act="fit"]'), 'A'],
        [q('.leaflet-control-layers-panel > h4'), 'W'],   // last switched layer
        [q('#findDefectNum input[name="defectNum"]'), '0–9'],
        // images: the zoom keys, centred on each image (their tooltips are off: the mouse sits on them while zooming)
        ...[...document.querySelectorAll('.ak-imgs .ak-izoom')].map(z => [z, 'Shift : zoom in under the mouse\nShift + mouse wheel : change zoom level', 'center']),
    ];
    for (const [el, key, at] of targets) {
        if (!el || !key || !el.offsetParent) continue;
        const r = el.getBoundingClientRect(), h = document.createElement('div');
        h.className = 'ak-keyhint' + (at === 'center' ? ' ak-keyhint-c' : '');
        h.textContent = key;
        Object.assign(h.style, at === 'center'
            ? { left: (r.left + r.width / 2) + 'px', top: (r.top + r.height / 2) + 'px' }
            : { left: r.right + 'px', top: r.top + 'px' });
        document.body.appendChild(h);
        keyHintEls.push(h);
    }
    setTimeout(() => {   // next interaction hides them
        addEventListener('mousedown', hideKeyHints, { once: true, capture: true });
        addEventListener('wheel', hideKeyHints, { once: true, capture: true });
    }, 0);
}
function hideKeyHints(){ keyHintEls.forEach(h => h.remove()); keyHintEls = []; }
document.addEventListener('keydown', e => { if (e.key === 'Escape' && keyHintEls.length) { e.preventDefault(); hideKeyHints(); } }, true);
const keyFor = id => { const k = Object.keys(KEYBINDS).find(k => KEYBINDS[k] === id) || ''; return k === 'tab' ? 'Tab' : id === 'Reset' ? 'Esc' : k.toUpperCase(); };   // Esc = Reset (keybinds())

// Prev / Next cycle through a module's defects: at the end, wrap round to the other end
const pageBtn = id => document.querySelector(`[id="${id}"]`);
function cycleDefect(id){
    const btn = pageBtn(id), other = pageBtn(id === 'Next Defect' ? 'Previous Defect' : 'Next Defect');
    if (!btn) return false;
    if (!btn.disabled) { btn.click(); return true; }
    if (!other || other.disabled) return false;                         // single defect, or move mode
    for (let i = 0; i < 100 && !other.disabled; i++) other.click();     // walk to the other end
    return true;
}
const cycleDisabled = () => { const a = pageBtn('Previous Defect'), b = pageBtn('Next Defect'); return !a || !b || (a.disabled && b.disabled); };

// ---- the Leaflet map instance (captured once, shared) ----
let akMap = null;
const mapWaiters = [];
function setMap(m){
    if (akMap || !m) return;
    akMap = m; W.__akMap = m;
    mapWaiters.splice(0).forEach(fn => fn(m));
}
const onMap = fn => (akMap ? fn(akMap) : mapWaiters.push(fn));
async function getMap(){
    if (!akMap) { W.dispatchEvent(new Event('resize')); await sleep(150); } // makes Leaflet call getSize
    if (!akMap) throw new Error('map not found');
    return akMap;
}
whenReady(() => {
    const L = W.L;
    if (!L || !L.Map) return false;
    if (L.Map.prototype._akCore) return true;
    L.Map.prototype._akCore = true;
    const origGetSize = L.Map.prototype.getSize;
    L.Map.prototype.getSize = function(){ setMap(this); return origGetSize.call(this); };
    setTimeout(() => W.dispatchEvent(new Event('resize')), 0); // if the map already exists, make it call getSize now
    return true;
});

// ---- geometry (layer px) ----
const ringPx = layer => layer.getLatLngs().flat(3).map(ll => akMap.latLngToLayerPoint(ll));
function pointInRing(p, ring){
    let inside = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const a = ring[i], b = ring[j];
        if ((a.y > p.y) !== (b.y > p.y) && p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x) inside = !inside;
    }
    return inside;
}

// ---- toasts: makeToast(class, ms) -> show(msg, background?) ----
// one quick spin of a button's icon: "that just happened" (cache reload, block move start / undo)
// the windows' layout changed (moved, switched layout, shown / hidden, resized, browser resized): spin the magnet once,
// a reminder that its drone spot may want re-placing. Several changes close together = one spin.
let magnetTimer = null;
function magnetNudge(){
    clearTimeout(magnetTimer);
    magnetTimer = setTimeout(() => akSpin(document.getElementById('flyByTrack')), 350);
}
addEventListener('resize', magnetNudge);
document.addEventListener('click', e => {   // layout / show-hide buttons on any of the windows
    if (e.target.closest?.('.ak-panel [data-act="layout"], .ak-panel [data-act="images"], .ak-panel [data-act="tools"], .ak-panel [data-act="qa"], .ak-imgs [data-act="layout"], .ak-tools [data-act="layout"]')) magnetNudge();
}, true);
// X in a window's title bar: close it through its opener button in the anomaly panel (same as clicking that), and spin the opener
document.addEventListener('click', e => {
    const x = e.target.closest?.('.ak-imgs [data-act="close"], .ak-tools [data-act="close"], .ak-qaw [data-act="close"]');
    if (!x) return;
    e.stopImmediatePropagation(); e.preventDefault();
    const act = x.closest('.ak-imgs') ? 'images' : x.closest('.ak-tools') ? 'tools' : 'qa';
    const opener = document.querySelector(`.ak-panel [data-act="${act}"]`);
    if (opener) { opener.click(); akSpin(opener); }
}, true);
function akSpin(btn){
    const i = btn?.querySelector('i') || btn;
    if (!i) return;
    i.classList.remove('ak-spin'); void i.offsetWidth; i.classList.add('ak-spin');
    i.addEventListener('animationend', () => i.classList.remove('ak-spin'), { once: true });
}
// the biggest MAXIMAL empty rectangles inside `area` (overlay px) that overlap none of `blocks`: each one can't
// grow in any direction without hitting a window or the edge. They may overlap each other (an L-shaped gap is two
// rectangles sharing the corner). Too thin to be useful (under MIN_SIDE px either way) is skipped.
// Few windows, so every candidate made from the edges of the area and the windows is tried.
const MIN_SIDE = 80;
const ALIGN_TOL = 12;   // px: window edges closer than this count as lined up
function cluster(vals){   // value -> the middle of its group of values within ALIGN_TOL of each other
    const v = [...new Set(vals)].sort((a, b) => a - b), rep = new Map();
    for (let i = 0; i < v.length;) {
        let j = i; while (j + 1 < v.length && v[j + 1] - v[j] <= ALIGN_TOL) j++;
        const mid = (v[i] + v[j]) / 2;
        for (let k = i; k <= j; k++) rep.set(v[k], mid);
        i = j + 1;
    }
    return x => rep.get(x) ?? x;
}
function freeRects(area, blocks, n){
    // edges within ALIGN_TOL px of each other count as the same line (windows a few px off still line up),
    // so tiny steps don't split a free area into near-identical slivers
    const snapX = cluster([area.x0, area.x1, ...blocks.flatMap(b => [b.x0, b.x1])]), snapY = cluster([area.y0, area.y1, ...blocks.flatMap(b => [b.y0, b.y1])]);
    area = { x0: snapX(area.x0), x1: snapX(area.x1), y0: snapY(area.y0), y1: snapY(area.y1) };
    blocks = blocks.map(b => ({ x0: snapX(b.x0), x1: snapX(b.x1), y0: snapY(b.y0), y1: snapY(b.y1) }));
    const xs = [...new Set([area.x0, area.x1, ...blocks.flatMap(b => [b.x0, b.x1])])].filter(v => v >= area.x0 && v <= area.x1).sort((a, b) => a - b);
    const ys = [...new Set([area.y0, area.y1, ...blocks.flatMap(b => [b.y0, b.y1])])].filter(v => v >= area.y0 && v <= area.y1).sort((a, b) => a - b);
    const free = (i, j, k, l) => i >= 0 && j < xs.length && k >= 0 && l < ys.length
        && !blocks.some(b => b.x0 < xs[j] && b.x1 > xs[i] && b.y0 < ys[l] && b.y1 > ys[k]);
    const all = [];
    for (let i = 0; i < xs.length; i++) for (let j = i + 1; j < xs.length; j++)
        for (let k = 0; k < ys.length; k++) for (let l = k + 1; l < ys.length; l++) {
            if (!free(i, j, k, l)) continue;
            // maximal: every side is stopped by a window or the edge
            if (free(i - 1, j, k, l) || free(i, j + 1, k, l) || free(i, j, k - 1, l) || free(i, j, k, l + 1)) continue;
            const r = { x0: xs[i], x1: xs[j], y0: ys[k], y1: ys[l] };
            if (r.x1 - r.x0 < MIN_SIDE || r.y1 - r.y0 < MIN_SIDE) continue;
            r.a = (r.x1 - r.x0) * (r.y1 - r.y0); all.push(r);
        }
    return all.sort((p, q) => q.a - p.a).slice(0, n);
}

// toasts all look the same. Where (worked out again for every toast): top centre (under the navbar), else bottom
// centre, else screen centre - the first where the toast plus TOAST_BUF px clears every window / navbar / map control.
// If all three are covered: the middle of the biggest empty stretch of the screen (as the magnet's suggested spots).
const TOAST_BLOCKS = '.ak-panel, .ak-imgs, .ak-tools, .ak-qaw, .ak-fpick, #navigation, .leaflet-control-container .leaflet-control';
const TOAST_BUF = 12, TOAST_EDGE = 16;   // px: clearance round the toast / gap from the navbar and the bottom edge
function toastSpot(w = 0, h = 0){
    const vw = innerWidth, vh = innerHeight, blocks = [];
    for (const el of document.querySelectorAll(TOAST_BLOCKS)) {
        if (!el.offsetParent && getComputedStyle(el).position !== 'fixed') continue;
        const r = el.getBoundingClientRect();
        if (r.width && r.height) blocks.push({ x0: Math.max(0, r.left), x1: Math.min(vw, r.right), y0: Math.max(0, r.top), y1: Math.min(vh, r.bottom) });
    }
    const navB = document.getElementById('navigation')?.getBoundingClientRect().bottom || 0;
    const clear = p => !blocks.some(b => b.x0 < p.x + w / 2 + TOAST_BUF && b.x1 > p.x - w / 2 - TOAST_BUF && b.y0 < p.y + h / 2 + TOAST_BUF && b.y1 > p.y - h / 2 - TOAST_BUF);
    const tries = [{ x: vw / 2, y: navB + TOAST_EDGE + h / 2 }, { x: vw / 2, y: vh - TOAST_EDGE - 24 - h / 2 }, { x: vw / 2, y: vh / 2 }];
    const ok = tries.find(clear); if (ok) return ok;
    const best = freeRects({ x0: 0, x1: vw, y0: 0, y1: vh }, blocks.filter(b => b.x1 > b.x0 && b.y1 > b.y0), 1)[0];
    return best ? { x: (best.x0 + best.x1) / 2, y: (best.y0 + best.y1) / 2 } : { x: vw / 2, y: vh - 60 };
}
function makeToast(cls, ms){
    let el = null, timer = null;
    return (msg, bg) => {
        if (!el) { el = document.createElement('div'); el.className = 'ak-toast'; document.body.appendChild(el); }   // (cls: old placement names, unused)
        el.textContent = msg;
        el.style.background = bg || '';
        try { const p = toastSpot(el.offsetWidth, el.offsetHeight); el.style.left = p.x + 'px'; el.style.top = p.y + 'px'; } catch (_) {}
        el.classList.add('show');
        clearTimeout(timer);
        timer = setTimeout(() => el.classList.remove('show'), ms);
    };
}

// ---- frame number from image file names ----
// File name split into blocks on any non-letter/digit (space - _ . etc). The rule is "the Nth all-digit block",
// saved per survey (akFrameRule:<surveyId>). Default: first 4-digit block.  W.akFrame.of(src) -> '0069'
const FRAME = (() => {
    const survey = new URLSearchParams(location.search).get('surveyId') || location.pathname;
    const KEY = 'akFrameRule:' + survey;
    const listeners = [];
    function blocks(src){ // [{ t: text, num: index among numeric blocks, or -1 }]
        if (!src || src.startsWith('data:')) return [];
        let file = src.split('?')[0].split('/').pop();
        try { file = decodeURIComponent(file); } catch (_) {}
        let n = 0;
        return file.replace(/\.[a-z0-9]+$/i, '').split(/[^A-Za-z0-9]+/).filter(Boolean)
            .map(t => ({ t, num: /^\d+$/.test(t) ? n++ : -1 }));
    }
    // rule: null = auto (database if it looks right), 'db' = database no matter what (user said so), number = file-name block
    const rule = () => { const s = localStorage.getItem(KEY); if (s === 'db') return 'db'; const v = parseInt(s, 10); return Number.isFinite(v) ? v : null; };
    const defaultIdx = bs => { const b = bs.find(b => b.num >= 0 && b.t.length === 4); return b ? b.num : null; };
    const indexFor = bs => { const r = rule(); return typeof r === 'number' ? r : defaultIdx(bs); };
    function of(src){
        const bs = blocks(src), i = indexFor(bs);
        return i === null ? '' : (bs.find(b => b.num === i)?.t || '');
    }
    function set(i){ // null = back to auto, 'db' = use the database, number = file-name block
        if (i === null) localStorage.removeItem(KEY); else localStorage.setItem(KEY, String(i));
        listeners.forEach(f => f());
    }
    return { survey, blocks, of, rule, set, defaultIdx, indexFor, onChange: f => listeners.push(f) };
})();
W.akFrame = FRAME;

// ---- the page's own anomaly data (no clicking) ----
// The page's solarGain object is private, but every anomaly layer's click listener is bound to it. Its modules.dbIndex
// holds every module; modules with anomalies carry properties.defects[] ({ defectNum, thermoImagePath, rgbImagePath,
// properties: '{"zoneId":..}', ... }) and properties.layer (the drawn polygon).
function pageSolarGain(){
    if (!akMap) return null;
    for (const l of Object.values(akMap._layers))
        for (const h of l._events?.click || []) if (h.ctx?.modules?.dbIndex) return h.ctx;
    return null;
}
// a defect's properties JSON, parsed once per record (re-parsed only if the page replaces the string, e.g. after a save)
const propsCache = new WeakMap();
function defectProps(d){
    const raw = d?.properties;
    if (!raw) return {};
    if (typeof raw !== 'string') return raw;
    const c = propsCache.get(d);
    if (c && c.raw === raw) return c.p;
    let p = {};
    try { p = JSON.parse(raw) || {}; } catch (_) {}
    propsCache.set(d, { raw, p });
    return p;
}
// frame of a defect, by the survey's frame rule (FRAME.rule):
//   block chosen  -> that file-name block
//   'db'          -> the database frameIndex, whatever it is (the user chose it)
//   auto          -> the database frameIndex only if the database looks right, else unknown (null = "Frame ?")
const dbFrameRaw = d => { const p = defectProps(d); return String(p.frameIndex ?? p.flyby?.FrameIndex ?? '').trim(); };
let dbCheck = { at: 0, ok: false };
function dbFramesTrusted(){   // all present, whole numbers >= 0, and not all the same (e.g. every one -1 / 0 / 1)
    if (Date.now() - dbCheck.at < 5000) return dbCheck.ok;
    const vals = pageDefects().map(e => dbFrameRaw(e.defect));
    const ok = vals.length > 0 && vals.every(v => /^\d+$/.test(v)) && (vals.length <= 3 || new Set(vals.map(Number)).size > 1);
    dbCheck = { at: Date.now(), ok };
    return ok;
}
function defectFrame(d){
    const r = FRAME.rule();
    if (typeof r === 'number') { const g = parseInt(FRAME.of(d.thermoImagePath || d.rgbImagePath || ''), 10); return Number.isFinite(g) ? g : null; }
    const raw = dbFrameRaw(d), f = parseInt(raw, 10);
    if (r === 'db') return Number.isFinite(f) ? f : null;
    return dbFramesTrusted() && /^\d+$/.test(raw) ? f : null;
}
const frameUnknown = () => FRAME.rule() === null && !dbFramesTrusted();   // nothing usable until the user picks
// root cause id -> name (causes are per defect type, so the same name appears under several ids)
let causeNames = null;
function causeName(id){
    if (!causeNames) {
        const list = pageSolarGain()?.rootCauses || W.rootCauses;
        if (!list) return id ? 'Cause ' + id : 'Unknown';
        causeNames = { 0: 'Unknown' };
        list.forEach(c => { causeNames[c.rootCauseId] = c.rootCause; });
    }
    return causeNames[id || 0] || 'Cause ' + id;
}
// every anomaly on every module: [{ num, zone, src, ll, layer, module, defect }] (a group gives one entry per module)
// every anomaly on the loaded site. Walking all modules is heavy on big sites (All Zones), and many timers ask for it,
// so the list is reused for PD_TTL_MS; each entry's centre (ll) is only worked out when something reads it.
const PD_TTL_MS = 400;
let pdCache = null, pdAt = 0, pdIdx = null;
function pageDefects(){
    const idx = pageSolarGain()?.modules.dbIndex;
    if (pdCache && idx === pdIdx && performance.now() - pdAt < PD_TTL_MS) return pdCache;
    const out = [];
    for (const m of Object.values(idx || {})) {
        const p = m.properties, layer = p?.layer;
        if (!p?.defects?.length || !layer?.getBounds) continue;
        let ll;
        for (const d of p.defects)
            out.push({ num: String(d.defectNum ?? ''), zone: String(defectProps(d).zoneId ?? ''),
                src: d.thermoImagePath || d.rgbImagePath || '', get ll(){ return ll || (ll = layer.getBounds().getCenter()); }, layer, module: m, defect: d });
    }
    pdCache = out; pdAt = performance.now(); pdIdx = idx;
    return out;
}
W.akPageDefectsFresh = () => { pdCache = null; };   // after a save / delete, if something needs it straight away
// Prev / Next anomaly: step to the previous / next anomaly number in the current zone (stops at the ends) and open it like a
// click. A group goes to its first module. Not while moving.
// last focused anomaly, kept after deselecting so Next carries on from there (updated by the panel sync too)
let lastFocus = null, saveSnap = null;   // saveSnap: defectId -> modified/created time when lastFocus was set
const savedStamp = d => String(d.modifiedDate || d.createdDate || '');
function setLastFocus(d){
    if (d === lastFocus) return;
    lastFocus = d;
    saveSnap = new Map(pageDefects().map(e => [e.defect.defectId, savedStamp(e.defect)]));
}
function rememberFocus(){
    const form = pageSolarGain()?.anomalyForm, d = form?.highlightedDefect && form.defects?.[form.defectIndex];
    if (d) setLastFocus(d);
    return d || null;
}
// anomaly saved (new, or edited) since lastFocus was set: the page only shows it for a moment after saving,
// so it's found by comparing save stamps instead. Newest one wins.
function savedSinceFocus(){
    if (!saveSnap) return null;
    let best = null;
    for (const e of pageDefects()) {
        const d = e.defect, s = savedStamp(d);
        if (saveSnap.get(d.defectId) === s) continue;
        if (!best || s > savedStamp(best) || (s === savedStamp(best) && +d.defectId > +best.defectId)) best = d;
    }
    return best;
}
// the Q / E order around an anomaly: one entry per anomaly number in its zone (first module of a group), following
// the filters when any are set. { first: Map(num -> pageDefects entry), nums: ascending numbers }
function qeOrder(cur){
    const zone = cur ? String(defectProps(cur).zoneId ?? '') : (document.getElementById('zoneId')?.textContent || '').trim();
    const filtered = !!W.akFilter?.active();
    const first = firstByNum(pageDefects().filter(e => !(zone && e.zone && e.zone !== zone) && (!filtered || W.akFilter.match(e.defect))));   // filters set: only matching anomalies
    return { first, nums: [...first.keys()].sort((a, b) => a - b) };
}
// anomaly number -> its first module (lowest sub-ref)
function firstByNum(list){
    const first = new Map();
    for (const e of list) {
        const n = +e.num; if (!Number.isFinite(n)) continue;
        const b = first.get(n);
        if (!b || (+e.defect.defectNumSubRef || 0) < (+b.defect.defectNumSubRef || 0)) first.set(n, e);
    }
    return first;
}
// the signed-in user's id: from the page (globals / inline scripts) if it says, else learned from your own saves
// (an anomaly saved this session carries your id as its modifiedBy / createdBy). Kept in localStorage.
let meCache = null;
function meId(){
    if (meCache) return meCache;
    const cand = [W.userId, W.currentUserId, W.currentUser?.id, W.currentUser?.userId, W.user?.id, W.user?.userId, pageSolarGain()?.userId, pageSolarGain()?.user?.id];
    let id = cand.find(x => x != null && /^\d+$/.test(String(x)));
    if (!id) for (const s of document.querySelectorAll('script:not([src])')) {
        const m = s.textContent.match(/(?:current_?user_?id|user_?id|userid)["']?\s*[:=]\s*["']?(\d+)/i);
        if (m) { id = m[1]; break; }
    }
    if (!id) { const s = savedSinceFocus(); if (s) id = s.modifiedBy || s.createdBy; }
    if (id) { meCache = String(id); try { localStorage.setItem('akMeId', meCache); } catch (_) {} return meCache; }
    try { return localStorage.getItem('akMeId'); } catch (_) { return null; }
}
// thermal-image boxes (FlyBy MeasureConfig shapes: [id, flag, kind, x1,y1, x2,y2, x3,y3, x4,y4]):
//   kind 3 = normal box (module sized), kind 0 = reference box (about half size, on a healthy module next to it),
//   kind 2 = measure box (smallest, inside the normal box; only there once used)
// cached per record (keyed on its properties text, so an edited anomaly is read again)
const boxCache = new WeakMap();
function thermalBoxes(d){
    const raw = d?.properties, c = d && boxCache.get(d);
    if (c && c.raw === raw) return c.v;
    const v = thermalBoxesRaw(d); if (d) boxCache.set(d, { raw, v }); return v;
}
function thermalBoxesRaw(d){
    const fb = defectProps(d)?.flyby; if (!fb) return { regular: [], ref: null };
    const parse = x => { if (typeof x !== 'string') return x; try { return JSON.parse(x); } catch (_) { return null; } };
    const lc = parse(fb.LayoutConfig) || {};
    const mc = parse(lc.MeasureConfig ?? lc['MeasureConfig.shapes'] ?? fb.MeasureConfig) || {};
    const shapes = parse(Array.isArray(mc) ? mc : (mc.shapes ?? lc['MeasureConfig.shapes'])) || [];
    const geom = s => {
        const xs = [s[3], s[5], s[7], s[9]].map(Number), ys = [s[4], s[6], s[8], s[10]].map(Number);
        if (![...xs, ...ys].every(Number.isFinite)) return null;
        const x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0;
        return w > 0 && h > 0 ? { w, h, area: w * h, cx: x0 + w / 2, cy: y0 + h / 2 } : null;
    };
    const all = kind => (Array.isArray(shapes) ? shapes : []).filter(x => Array.isArray(x) && String(x[2]) === kind).map(geom).filter(Boolean);
    const regular = all('3');   // kind 0 = ref, 2 = measure (unused), 3 = regular
    const any = (Array.isArray(shapes) ? shapes : []).filter(x => Array.isArray(x)).map(geom).filter(Boolean);   // every box, any kind
    return { regular, ref: all('0')[0] || null, measure: all('2')[0] || null, any };   // any (incl. measure) = A zoom area
}
// thermal frame size from the drone in the file name (box coordinates are in original-frame pixels)
function frameSize(d){
    const p = defectProps(d), s = String(p?.flyby?.SeqFile || p?.seqFileName || '');
    return /H30T/i.test(s) ? { w: 1280, h: 1024 } : { w: 640, h: 512 };   // M3T / H20T / XT2: 640 x 512
}
// box geometry (thermal px): ref box centre; every regular box centre; the regular centre nearest the ref (RefDist);
// the regular boxes' average centre; the image centre, and its distance to that average (SnipDist).
// size: image size if known, else from the drone. Each part is null if its boxes are missing.
function snipGeom(d, size){
    const tb = thermalBoxes(d), r = tb.ref, g = tb.regular || [];
    const fs = size || frameSize(d), centre = { x: fs.w / 2, y: fs.h / 2 };
    const ref = r ? { x: r.cx, y: r.cy } : null, regs = g.map(b => ({ x: b.cx, y: b.cy }));
    const reg = regs.length ? { x: regs.reduce((s, p) => s + p.x, 0) / regs.length, y: regs.reduce((s, p) => s + p.y, 0) / regs.length } : null;
    let near = null, refDist = null;
    if (ref) for (const p of regs) { const dd = Math.hypot(p.x - ref.x, p.y - ref.y); if (refDist === null || dd < refDist) { refDist = dd; near = p; } }
    return { ref, regs, near, refDist, reg, centre, size: fs, dist: reg ? Math.hypot(reg.x - centre.x, reg.y - centre.y) : null };
}
// Q / E order = the List Check's column order, open or not (sorting, errors only, hidden columns, filters:
// filtered-out anomalies are skipped whether the list hides or dims them). Number order only if the list isn't there.
function qeSeq(cur){
    const lo = W.akQA?.order?.();
    if (!lo) return { ...qeOrder(cur), listed: false };
    const first = firstByNum(pageDefects());
    return { first, nums: lo.map(Number).filter(n => first.has(n)), listed: true };
}
// the next / previous `count` anomalies Q / E would reach from the one in focus (or the last one)
function qeNeighbours(count){
    const cur = rememberFocus() || lastFocus;
    if (!cur) return [];
    const { first, nums, listed } = qeSeq(cur), c = +cur.defectNum;
    let after, before;
    if (listed) { const i = nums.indexOf(c); if (i < 0) return []; after = nums.slice(i + 1, i + 1 + count); before = nums.slice(Math.max(0, i - count), i); }
    else { after = nums.filter(x => x > c).slice(0, count); before = nums.filter(x => x < c).slice(-count); }
    return [...after, ...before.reverse()].map(n => first.get(n));   // nearest first
}
function stepAnomaly(dir){
    const sg = pageSolarGain(), form = sg?.anomalyForm;
    if (!form || /move/i.test(form.mode || '')) return false;
    const focused = rememberFocus();
    // nothing in focus: first press goes back to where you were (the anomaly you last saved, else the last focused one)
    if (!focused) {
        const back = savedSinceFocus() || lastFocus;
        const e = back && pageDefects().find(x => x.defect.defectId === back.defectId)
            || back && pageDefects().find(x => x.num === String(back.defectNum));
        if (e) { openAnomaly(form, e); return true; }
    }
    const cur = focused || lastFocus;
    const { first, nums, listed } = qeSeq(cur);
    if (!nums.length) return false;
    const c = cur ? +cur.defectNum : null, i = c === null ? -1 : nums.indexOf(c);
    let n;   // no wrap: at the first / last anomaly, stay put
    if (listed && c !== null && i < 0) {   // current one filtered out: from where it would sit, the nearest listed one that way
        const all = (W.akQA.orderAll?.() || []).map(Number), set = new Set(nums);
        for (let k = all.indexOf(c) + dir; k >= 0 && k < all.length; k += dir) if (set.has(all[k])) { n = all[k]; break; }
        if (all.indexOf(c) < 0) n = dir > 0 ? nums[0] : nums[nums.length - 1];
    }
    else if (c === null) n = dir > 0 ? nums[0] : nums[nums.length - 1];
    else if (listed) n = nums[i + dir];
    else if (dir > 0) n = nums.find(x => x > c);
    else n = [...nums].reverse().find(x => x < c);
    if (n === undefined) return false;
    openAnomaly(form, first.get(n));
    return true;
}
// open a pageDefects() entry like a click, and put it where the magnet spot is (screen centre if none is set)
function openAnomaly(form, t){
    const idx = t.module.properties.defects.indexOf(t.defect);
    form.clickDefect(t.module, Math.max(0, idx));
    setLastFocus(t.defect);
    try { W.akQASync?.(); } catch (_) {}   // List Check follows at once
    if (akMap) {
        const a = W.akAnchor?.() || { x: 0, y: 0 }, z = akMap.getZoom();
        akMap.panTo(akMap.unproject(akMap.project(t.ll, z).subtract([a.x, a.y]), z), { duration: 0.2 });
    }
}

W.akPage = { solarGain: pageSolarGain, defects: pageDefects, props: defectProps, frame: defectFrame };   // console: akPage.defects()

// ---- icons (block move markers + cursors) ----
const RED = '#dc2626', GREEN = '#16a34a';
const svgCursor = (body, hx, hy) =>
    `url("data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='28' height='28' viewBox='0 0 28 28'>${body}</svg>`)}") ${hx} ${hy}, crosshair`;
const anchorSvg = col => `<g fill='none' stroke='${col}' stroke-width='2.4' stroke-linecap='round'><circle cx='14' cy='5' r='2.6'/><line x1='14' y1='7.6' x2='14' y2='24'/><line x1='9' y1='11' x2='19' y2='11'/><path d='M5 17 Q6 24 14 24 Q22 24 23 17'/></g>`;
const ICON = {
    anchor: anchorSvg(RED),
    anchorGreen: anchorSvg(GREEN),
    dot: `<circle cx='14' cy='14' r='6' fill='${GREEN}' stroke='#fff' stroke-width='1.5'/>`,
    x: `<g stroke='${RED}' stroke-width='3.2' stroke-linecap='round'><line x1='7' y1='7' x2='21' y2='21'/><line x1='21' y1='7' x2='7' y2='21'/></g>`,
    xFaint: `<g stroke='${RED}' stroke-opacity='.55' stroke-width='2.6' stroke-linecap='round'><line x1='8' y1='8' x2='20' y2='20'/><line x1='20' y1='8' x2='8' y2='20'/></g>`,
    bad: `<circle cx='14' cy='14' r='6' fill='#f59e0b'/>`,
};


// =====================================================================
// All CSS
// =====================================================================
function css(){
    const style = document.createElement('style');
    style.textContent = `
/* ================= dark mode: map + page ================= */

body.anomaly-darkmode #ak-menu, body.anomaly-darkmode .map { filter: invert(1); }
body.anomaly-darkmode #map-init .leaflet-map-pane > .leaflet-sgTable-pane > canvas,
body.anomaly-darkmode #map-init .leaflet-map-pane > .leaflet-sgTableline-pane > canvas { filter: brightness(8); }
body.anomaly-darkmode #map-init .leaflet-map-pane > .leaflet-sgRegister-pane > canvas { filter: invert(1) opacity(0.7); }
body.anomaly-darkmode #map-init .leaflet-map-pane > .leaflet-tile-pane > div:nth-child(1) { filter: invert(1); }
body.anomaly-darkmode #map-init .leaflet-map-pane > .leaflet-overlay-pane { filter: invert(1) opacity(0.2) saturate(3); }

/* un-invert modules, clearer module colours */
body.anomaly-darkmode path[fill-rule="evenodd"] { filter: invert(1); }
body.anomaly-darkmode path[fill-opacity="0.2"] { fill-opacity: 0.4; }
body.anomaly-darkmode path[fill-opacity="0.4"] { fill-opacity: 0.6; }
body.anomaly-darkmode path[fill-opacity="0.8"] { fill-opacity: 1; }
body.anomaly-darkmode path[stroke="#ffeb3b"] { fill-opacity: 0.8; }   /* selected (yellow outline) */
body.anomaly-darkmode path[fill="#ffeb3b"] { fill-opacity: 0.4; }
body.anomaly-darkmode path[fill="#1F2937"] { filter: invert(1) brightness(1.5); } /* missing modules */
body.anomaly-darkmode .ak-block-mark { filter: invert(1); }           /* block move markers */
/* defect colouring (type / root cause / age) is more opaque in light mode, where it blended into the tables */
body:not(.anomaly-darkmode) .leaflet-sgDefect-pane path { fill-opacity: .8; }
body.ak-age .leaflet-sgDefect-pane path { fill-opacity: .95; }
/* age mode: newest module per zone blinks for a few seconds */
@keyframes ak-blink { 0%, 100% { fill-opacity: .95; stroke-width: 2px; } 50% { fill-opacity: .1; stroke-width: 5px; } }
body.ak-age .leaflet-sgDefect-pane path.ak-newest { animation: ak-blink .6s ease-in-out 6; }
body.ak-age .leaflet-sgDefect-pane path.ak-lo { stroke: #ff0000 !important; stroke-opacity: 1 !important; stroke-width: var(--ak-multi-w, 2px); }   /* row colouring: lowest */
body.ak-age .leaflet-sgDefect-pane path.ak-hi { stroke: #00e5ff !important; stroke-opacity: 1 !important; stroke-width: var(--ak-multi-w, 2px); }   /* highest */
.leaflet-sgDefect-pane path.ak-dim { opacity: .15; }                    /* defect filter: not selected */
/* filter list hover preview: everything dark except the hovered entry's matches (shown even if filtered out) */
body.ak-preview .leaflet-sgDefect-pane path { opacity: .12; }
body.ak-preview .leaflet-sgDefect-pane path.ak-pshow { opacity: 1 !important; fill-opacity: .95 !important; }
/* filter dropdown rows: [swatch] name ........ count, row tinted with the colour (fills the whole option) */
.ak-opt { display: flex; align-items: center; gap: 8px; white-space: nowrap; margin: -6px; padding: 6px; border-radius: 2px; }
.ak-opt > span:nth-child(2) { flex: 1; padding-right: 8px; }
.ak-opt > span:last-child { opacity: .65; font-variant-numeric: tabular-nums; }
.ak-sw { width: 10px; height: 10px; border-radius: 2px; flex: none; transition: transform .1s ease; }
/* the open filter lists can be wider than their 200px boxes (counts + colour keys) */
.select2-dropdown:has(#select2-defectTypeFilter-results, #select2-akRootCauseFilter-results) { width: max-content !important; min-width: 300px; max-width: 90vw; }
/* "several anomalies on this module" red outline: the page draws it 2px at every zoom, which hides the module colour
   when zoomed out. Width follows the zoom instead (set on the map container below) */
.leaflet-sgDefect-pane path[stroke="#ff0000"] { stroke-width: var(--ak-multi-w, 2px); }
/* zone picker: same box as the filter dropdowns (native select, or its select2 box) */
select#selectedZone { -webkit-appearance: none; appearance: none; height: 28px; min-width: 140px; padding: 0 26px 0 8px; font: inherit; font-size: 14px;
    color: #444; background: #fff url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6'%3E%3Cpath d='M0 0h10L5 6z' fill='%23888'/%3E%3C/svg%3E") no-repeat right 9px center;
    border: 1px solid #aaa; border-radius: 4px; cursor: pointer; outline: none; }
select#selectedZone:hover, select#selectedZone:focus { border-color: #5897fb; }
select#selectedZone option { background: #fff; color: #444; }
#selectedZone + .select2-container .select2-selection { height: 28px; border: 1px solid #aaa; border-radius: 4px; background: #fff; }
#selectedZone + .select2-container .select2-selection__rendered { line-height: 26px; color: #444; }
/* dark mode: the navbar is inverted, so the light box above already shows dark there */
body.anomaly-darkmode select#selectedZone option { background: #1f1f1f; color: #e5e5e5; }
/* loading veil (zone change / All Zones): page blurred, spinner on top */
.ak-veil { position: fixed; inset: 0; z-index: 2147483000; display: flex; align-items: center; justify-content: center;
  background: rgba(0,0,0,.25); backdrop-filter: blur(6px); opacity: 0; pointer-events: none; transition: opacity .2s; }
.ak-veil.ak-on { opacity: 1; pointer-events: auto; }
.ak-veil-box { display: flex; align-items: center; gap: 12px; padding: 14px 20px; border-radius: 6px; background: #fff; color: #222; box-shadow: 0 4px 24px rgba(0,0,0,.35); font: 700 13px Arial, sans-serif; }
.ak-veil-spin { width: 22px; height: 22px; border-radius: 50%; border: 3px solid #ddd; border-top-color: #3498db; animation: ak-veil-spin .8s linear infinite; }
@keyframes ak-veil-spin { to { transform: rotate(360deg); } }
body.anomaly-darkmode .ak-veil-box { background: #1e1e1e; color: #e5e5e5; } body.anomaly-darkmode .ak-veil-spin { border-color: #333; border-top-color: #cb6724; }
/* Layers list: our extra pane switches sit under the page's layers, in its own row style */
.ak-panes .layer-option { white-space: nowrap; }
.layers-list .ak-lgrp { font-weight: bold; font-size: 12px; opacity: .7; margin: 6px 0 2px; }
.layers-list > .ak-lgrp:first-child { margin-top: 0; }
/* filter dropdowns in dark mode (select2 opens them outside the inverted navbar) */
body.anomaly-darkmode .select2-dropdown { background: #1f1f1f; color: #e5e5e5; border-color: #444; }
body.anomaly-darkmode .select2-results__option { color: #e5e5e5; }
body.anomaly-darkmode .select2-results__group { color: #9ca3af; }
body.anomaly-darkmode .select2-results__option--selected { background: #333 !important; }
body.anomaly-darkmode .select2-results__option--highlighted { background: #2c4a63 !important; color: #fff !important; }
body.anomaly-darkmode .select2-search__field { background: #2b2b2b; color: #e5e5e5; }
/* hover on our colour-coded rows: no select2 shading or text colour change (light or dark); the swatch grows instead.
   after the dark rules + body prefixes so these win */
body .select2-results__option.select2-results__option--highlighted:has(.ak-opt),
body.anomaly-darkmode .select2-results__option.select2-results__option--highlighted:has(.ak-opt) { background: transparent !important; color: inherit !important; }
body.anomaly-darkmode .select2-results__option.select2-results__option--highlighted:has(.ak-opt) { color: #e5e5e5 !important; }
body .select2-results__option--highlighted .ak-opt .ak-sw,
body .select2-results__option[aria-selected="true"] .ak-opt .ak-sw, body .select2-results__option--selected .ak-opt .ak-sw { transform: scale(1.7); box-shadow: 0 0 0 1px rgba(0,0,0,.35); }   /* hovered + selected (what to unclick) */
/* zone outlines: name sits centred on top of the outline; keeps its colours in dark mode */
.ak-zone-label span { position: absolute; transform: translate(-50%, -100%); padding-bottom: 2px; white-space: nowrap;
  font: 700 12px/1 Arial, sans-serif; text-shadow: 0 0 3px #fff, 0 0 3px #fff; }
body.anomaly-darkmode .leaflet-akZone-pane { filter: invert(1); }
body.anomaly-darkmode .leaflet-akZone-pane path { filter: none !important; }   /* not the modules' un-invert rule (hit the filled current zone) */
body.anomaly-darkmode .ak-zone-label span { text-shadow: 0 0 3px #000, 0 0 3px #000; }
body.anomaly-darkmode .leaflet-akOrder-pane { filter: invert(1); }     /* frame order lines keep their colours */

body.anomaly-darkmode #navigation,
body.anomaly-darkmode #navigation > div > div.navbar-header > a > img,
body.anomaly-darkmode #ak-menu > div:nth-child(2) > div:nth-child(1) > button,
body.anomaly-darkmode #ak-menu > div:nth-child(2) > div:nth-child(2) > button,
body.anomaly-darkmode #map-init .leaflet-control-legend > div > i { filter: invert(1); }

body.anomaly-darkmode #map-init .leaflet-top.leaflet-left > div,
body.anomaly-darkmode #map-init .leaflet-control-hierarchy.collapsed,
body.anomaly-darkmode #map-init .leaflet-control-flyByToolbar,
body.anomaly-darkmode #map-init .leaflet-control-analystLayer,
body.anomaly-darkmode #map-init .leaflet-control-legend.collapsed,
body.anomaly-darkmode #map-init .leaflet-control-layers-panel.collapsed,
body.anomaly-darkmode #map-init .leaflet-control-module-counter { box-shadow: 0 2px 10px rgba(255,255,255,.9); }

/* coloured page buttons */
body.anomaly-darkmode #showBounds.btn-success,
body.anomaly-darkmode #usePolygonBounds.btn-success,
body.anomaly-darkmode #showRowCol.btn-success,
body.anomaly-darkmode #findDefectNum > div.form-group > button,
body.anomaly-darkmode #flyByConnect,
body.anomaly-darkmode #flyByTrack,
body.anomaly-darkmode #flyBySelect { filter: invert(1) brightness(1.2) saturate(0.8); color: black; font-weight: 600; }

/* ================= anomaly panel + image floater: shared ================= */
.leaflet-control-anomalyForm { display: none !important; } /* replaced by .ak-panel */
.ak-hide { display: none !important; }

.ak-panel, .ak-imgs, .ak-fpick, .ak-tools, .ak-qaw {
  --bg: rgba(255,255,255,.6); --fg: #333; --field: rgba(255,255,255,.85); --line: #ccc;
  --btn: #fff; --btn-line: #ccc; --btn-fg: #333; --btn-hover: #e6e6e6;
  position: fixed; z-index: 1001; background: var(--bg); color: var(--fg);
  backdrop-filter: blur(2px); -webkit-backdrop-filter: blur(2px);
  border-radius: 4px; box-shadow: 0 2px 10px rgba(255,255,255,.9); font: 12px/1.35 Arial,sans-serif;
}
body.anomaly-darkmode .ak-panel, body.anomaly-darkmode .ak-imgs, body.anomaly-darkmode .ak-fpick, body.anomaly-darkmode .ak-tools, body.anomaly-darkmode .ak-qaw {
  --bg: rgba(0,0,0,.6); --fg: #e5e5e5; --field: rgba(20,20,20,.85); --line: #444;
  --btn: #1e1e1e; --btn-line: #444; --btn-fg: #ddd; --btn-hover: #2c2c2c;
  box-shadow: 0 2px 10px rgba(0,0,0,.3);
}

/* title bars: the page's blue in light mode, its inverse (orange) in dark mode */
.ak-head, .ak-ihead { padding: 4px 6px; background: #3498db; color: #fff; border-radius: 4px 4px 0 0;
  cursor: grab; user-select: none; transition: background-color .1s ease; }
.ak-head:hover, .ak-ihead:hover { background: #1f6fb2; }
body.anomaly-darkmode .ak-head, body.anomaly-darkmode .ak-ihead { background: #cb6724; color: #000; }
body.anomaly-darkmode .ak-head:hover, body.anomaly-darkmode .ak-ihead:hover { background: #e0904d; }
.ak-head button, .ak-ihead button { width: 24px; height: 24px; padding: 0; border: 1px solid var(--btn-line); border-radius: 3px;
  background: var(--btn); color: var(--btn-fg); cursor: pointer; font-size: 13px; }
.ak-head button:hover, .ak-ihead button:hover { background: var(--btn-hover); }
/* toggle on: darker than the button in light mode, lighter in dark mode */
/* colouring button: new icon pops in when the mode changes */
@keyframes ak-spin { from { transform: rotate(0); } to { transform: rotate(360deg); } }
.ak-spin { display: inline-block; animation: ak-spin .45s ease-in-out; }
@keyframes ak-iconswap { from { transform: scale(.3) rotate(-90deg); opacity: 0; } to { transform: none; opacity: 1; } }
.ak-head .ak-iconswap { display: inline-block; animation: ak-iconswap .18s ease-out; }
.ak-head button.ak-on, .ak-ihead button.ak-on { background: #bdbdbd; border-color: #8f8f8f; color: #111; }
.ak-head button.ak-opener[data-act="qa"] { margin-right: 6px; }
body.anomaly-darkmode .ak-head button.ak-on, body.anomaly-darkmode .ak-ihead button.ak-on { background: #5a5a5a; border-color: #8a8a8a; color: #fff; }
body.anomaly-darkmode .ak-title, body.anomaly-darkmode .ak-ihead span { color: #000; font-weight: 600; }

/* ================= anomaly panel ================= */
.ak-panel { width: 230px; }
.ak-panel.ak-h { width: min(var(--pw, 760px), calc(100vw - 20px)); }   /* --pw: dragged width */

.ak-head { display: flex; gap: 4px; align-items: center; }
.ak-title { flex: 1; min-width: 0; font-size: 14px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ak-pub { background: #16a34a; border-radius: 3px; padding: 1px 5px; font-size: 11px; font-weight: 600; }
body.anomaly-darkmode .ak-pub { color: #000; filter: brightness(.9); }
/* header button groups: GT (core) always on the title line, right-aligned; GB (features) */
.ak-gt, .ak-gb { display: flex; gap: 4px; align-items: center; }
/* horizontal: title, Pub, GB, GT all on one line */
/* vertical: title + Pub + GT on the first row, GB spread evenly on its own row underneath */
.ak-panel:not(.ak-h) .ak-head { flex-wrap: wrap; row-gap: 4px; }
.ak-panel:not(.ak-h) .ak-title { flex: 1 1 0; }
.ak-panel:not(.ak-h) .ak-gb { order: 1; flex: 1 1 100%; }
.ak-panel:not(.ak-h) .ak-gb button { flex: 1 1 0; }

/* vertical: one column. horizontal: 3 sections x 3 rows of 24px + actions row */
.ak-body { display: grid; gap: 6px; padding: 6px 8px 8px; grid-template-areas: "status" "temps" "defect" "qa" "actions"; }
.ak-h .ak-body { grid-template-columns: var(--s1, 180px) var(--s2, 200px) minmax(0, 1fr); grid-template-areas: "status defect qa" "temps defect qa" "actions actions actions"; row-gap: 4px; }
/* section 3 (QA status / note) folded away: by dragging the panel narrower (wide layout) or shorter (narrow layout) */
.ak-panel.ak-noqa .ak-qa { display: none !important; }
.ak-h.ak-noqa .ak-body { grid-template-columns: var(--s1, 180px) var(--s2, 200px); grid-template-areas: "status defect" "temps defect" "actions actions"; }
.ak-h.ak-iconbtns .ak-blabel { display: none; }   /* wide layout, panel too narrow for button words (or section 3 folded): icons only */
/* drag handle (orange bar like the QA window): right edge in the wide layout, bottom edge in the narrow one */
.ak-presize { position: absolute; border-radius: 3px; background: #3498db; opacity: .85; z-index: 2; }
body.anomaly-darkmode .ak-presize { background: #cb6724; }   /* title-bar colours: blue light, orange dark */
.ak-presize:hover { opacity: 1; }
/* drag feedback: dashed ghost of section 3 growing out of the edge before it snaps open */
:root { --ak-acc: #3498db; } body.anomaly-darkmode { --ak-acc: #cb6724; }   /* ghost outlines: title-bar blue (light) / orange (dark) */
.ak-pghost { position: absolute; display: none; box-sizing: border-box; pointer-events: none; border: 2px dashed var(--ak-acc); border-radius: 4px;
  background: color-mix(in srgb, var(--ak-acc) 8%, transparent); display: none; align-items: center; justify-content: center; overflow: hidden; }
.ak-pghost span { font: 700 11px Arial,sans-serif; color: var(--ak-acc); }
.ak-panel .ak-qa { transition: opacity .1s ease; }
.ak-panel.ak-psizeanim { transition: width .3s cubic-bezier(.2,.8,.2,1); }
.ak-panel.ak-psizeanim textarea { transition: height .3s cubic-bezier(.2,.8,.2,1); }
body.anomaly-darkmode .ak-presize { background: #e0904d; }
.ak-panel.ak-h .ak-presize { right: 1px; top: 50%; width: 5px; height: 36px; transform: translateY(-50%); cursor: ew-resize; }
.ak-panel:not(.ak-h) .ak-presize { bottom: 1px; left: 50%; height: 5px; width: 36px; transform: translateX(-50%); cursor: ns-resize; }

.ak-status { grid-area: status; display: flex; justify-content: space-between; gap: 6px; height: 18px; align-items: center; min-width: 0; }   /* spread out; shrinks to the 6px gap when tight */
.ak-status span { flex: 0 1 auto; min-width: 0; }
.ak-h .ak-status { height: 24px; }
.ak-status span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ak-status span:nth-child(1) { font-weight: 700; }
.ak-status span:nth-child(2) { text-align: center; }
.ak-status span:nth-child(3) { text-align: right; }

.ak-temps { grid-area: temps; display: grid; grid-template-columns: 1fr 1fr; gap: 4px 8px; }
.ak-temps label { display: grid; grid-template-columns: 16px 1fr; align-items: center; gap: 3px; margin: 0; font-weight: 600; }
.ak-grad { height: 24px; line-height: 22px; padding: 0 4px; border: 1px solid var(--line); border-radius: 3px; background: var(--field); }
.ak-grad.warn { color: #d97706; font-weight: 700; }
.ak-grad.bad { color: #dc2626; font-weight: 700; }
/* hover: the gradient box turns into a ZERO button (click = peak + ref to 0) */
.ak-grad { cursor: pointer; position: relative; }
.ak-grad { transition: color .15s; } .ak-grad:hover { color: transparent !important; }
.ak-grad::after { content: "ZERO"; position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 11px;
  color: #fff; background: #FF2020; border-radius: 2px; opacity: 0; transition: opacity .15s; pointer-events: none; }
.ak-grad:hover::after { opacity: 1; }
.ak-grad.ak-zeroed::after { opacity: 1; background: #2ecc40; color: #000; }   /* clicked: flashes green */
.ak-ihead button[data-act="sd"] { font-weight: 900 !important; font-size: 13px !important; }   /* σ reads light otherwise */

.ak-defect, .ak-qa { display: flex; flex-direction: column; gap: 4px; }
.ak-defect { grid-area: defect; }
.ak-qa { grid-area: qa; }
.ak-zoneapply { display: flex; justify-content: center; align-items: center; gap: 6px; margin: 0; height: 24px; font-weight: normal; font-style: italic; }
.ak-zoneapply input { margin: 0; }
.ak-off { opacity: .5; }

/* number boxes: no up / down arrows (values are typed or pasted) */.ak-panel input[type=number] { -moz-appearance: textfield; appearance: textfield; }.ak-panel input[type=number]::-webkit-inner-spin-button, .ak-panel input[type=number]::-webkit-outer-spin-button { -webkit-appearance: none; margin: 0; }
.ak-panel input[type=number], .ak-panel select, .ak-panel textarea {
  width: 100%; box-sizing: border-box; height: 24px; padding: 1px 4px; font-size: 12px;
  border: 1px solid var(--line); border-radius: 3px; background: var(--field); color: var(--fg); }
/* lists: 1 line tall, multi-selects expand on hover over everything, toward the screen centre */
.ak-panel { overflow: visible; }
.ak-sel { position: relative; height: 24px; flex: none; }
.ak-sel select { position: absolute; left: 0; right: 0; top: 0; }
.ak-sel select[multiple] { height: 24px; overflow: hidden; z-index: 5; }
/* defect type / root cause: colour square (box height) left of the box, box tinted with the same colour */
.ak-sel.ak-col::before { content: ''; position: absolute; left: 0; top: 0; width: 24px; height: 24px; box-sizing: border-box;
  border-radius: 3px; background: var(--c); border: 1px solid rgba(0,0,0,.25); }
.ak-sel.ak-col select { left: 28px; width: calc(100% - 28px) !important; }   /* the panel gives selects width 100% */
.ak-sel.ak-col:not(.ak-open):not(.ak-colnone) select { background: color-mix(in srgb, var(--c) 22%, var(--field)); }   /* expanded list stays plain */
.ak-sel.ak-colnone::before { border-color: var(--line); }   /* empty: outline only, no fill */
/* number typed: a shade fills the square bottom-up over the cooldown (another digit still adds to the number until it is full),
   then vanishes */
.ak-sel.ak-col::after { content: ""; position: absolute; left: 0; top: 0; width: 24px; height: 24px; border-radius: 3px; pointer-events: none;
  background: rgba(0,0,0,.45); transform: scaleY(0); transform-origin: bottom; }
body.anomaly-darkmode .ak-sel.ak-col::after { background: rgba(255,255,255,.5); }
@keyframes ak-cool { from { transform: scaleY(0); } to { transform: scaleY(1); } }
.ak-sel.ak-numwait::after { animation: ak-cool var(--numms, 800ms) linear forwards; }
/* our reference list for type / root cause (the native one swallows keys) */
.ak-dd { position: absolute; left: 28px; right: 0; top: calc(100% + 2px); z-index: 30; max-height: 50vh; overflow-y: auto;
  background: var(--field); color: var(--fg); border: 1px solid var(--line); border-radius: 3px; box-shadow: 0 4px 14px rgba(0,0,0,.35);
  backdrop-filter: blur(4px); -webkit-backdrop-filter: blur(4px); font-size: 12px; }
.ak-dd.ak-up { top: auto; bottom: calc(100% + 2px); }
.ak-dd > div { padding: 2px 6px; cursor: pointer; white-space: nowrap; }
.ak-dd > div:hover { background: var(--btn-hover); }
.ak-dd > div.ak-cur { background: rgba(52,152,219,.35); font-weight: 600; }
body.anomaly-darkmode .ak-dd > div.ak-cur { background: rgba(224,144,77,.4); }
.ak-sel.ak-open select[multiple] { height: auto; overflow-y: auto; z-index: 20; box-shadow: 0 4px 14px rgba(0,0,0,.35); }
.ak-sel.ak-up select[multiple] { top: auto; bottom: 0; }
body.anomaly-darkmode .ak-panel select option { background: #1e1e1e; color: #e5e5e5; }
/* QA note grows to ~3 lines then scrolls; horizontal: fills exactly the two rows under QA status */
.ak-panel textarea { resize: none; overflow-y: auto; line-height: 16px; padding: 2px 4px; min-height: 22px; max-height: 54px; }
.ak-panel.ak-h textarea { height: 52px !important; min-height: 52px; max-height: 52px; }
.ak-panel :disabled { opacity: .55; }

/* actions, vertical: 2 columns */
.ak-actions { grid-area: actions; display: grid; grid-template-columns: 1fr 1fr; gap: 3px; }
.ak-actions .btn { padding: 3px 2px; font-size: 12px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
/* defect counter: always there (fixed layout), click = Next (Tab); greyed when the module has one defect */
.ak-counter { font-weight: 600; }
/* Prev / Next: hollow triangles, a bit bigger than the icons so they read as left / right at a glance */
.ak-glyph { display: inline-block; width: 1.28571429em; text-align: center; font-size: 15px; line-height: 1; transform: scaleX(1.25); vertical-align: -1px; }
/* actions, horizontal: 10 units, every button x1 */
.ak-panel.ak-h .ak-actions { grid-template-columns: repeat(10,1fr); }
.ak-panel.ak-h .ak-actions .btn { grid-column: span 1; }

/* plain buttons (Prev / Next / New / counter) follow the theme */
.ak-panel .btn-default { background: var(--btn) !important; border-color: var(--btn-line) !important; color: var(--btn-fg) !important; }
.ak-panel .btn-default:hover:not(:disabled) { background: var(--btn-hover) !important; }
/* coloured buttons, dark mode: black bold text, slightly darker */
body.anomaly-darkmode .ak-panel :is(.btn-success,.btn-warning,.btn-primary,.btn-info,.btn-danger) {
  filter: brightness(.85) saturate(.9); color: #000 !important; font-weight: 600 !important; }
/* hover + keybind press flash (.ak-press, shown even if the button is disabled so the key press is acknowledged) */
.ak-panel .ak-actions .btn:hover:not(:disabled), .ak-panel .ak-actions .btn.ak-press {
  filter: brightness(.85); box-shadow: inset 0 0 0 2px rgba(255,255,255,.75); opacity: 1; }
.ak-panel .ak-actions .btn { transition: filter .12s ease, box-shadow .12s ease, background-color .12s ease; }
.ak-panel .ak-actions .btn-default:hover:not(:disabled), .ak-panel .ak-actions .btn-default.ak-press { background: #d0d0d0 !important; }
body.anomaly-darkmode .ak-panel .ak-actions .btn:hover:not(:disabled), body.anomaly-darkmode .ak-panel .ak-actions .btn.ak-press {
  filter: brightness(1.25); box-shadow: inset 0 0 0 2px rgba(0,0,0,.6); }
body.anomaly-darkmode .ak-panel .ak-actions .btn-default:hover:not(:disabled), body.anomaly-darkmode .ak-panel .ak-actions .btn-default.ak-press { background: #4a4a4a !important; }

/* ================= image floater ================= */
.ak-imgs { --w: 320px; --h: 240px; overflow: hidden; }
.ak-ihead { display: grid; grid-template-columns: 1fr auto 1fr; gap: 6px; align-items: center; }
/* image window title bar: frame label left, buttons right (like the other windows) */
.ak-imgs > .ak-ihead { display: flex; align-items: flex-start; flex-wrap: nowrap; gap: 6px;
  width: 0; min-width: 100%; box-sizing: border-box; }   /* takes the images' width, never widens the panel */
.ak-imgs > .ak-ihead > span { flex: none; line-height: 24px; }   /* frame number: left, on the first button line */
/* buttons: right-aligned; when the title line is too full, the LEFT-most buttons drop to a second line (right-aligned,
   same order), so close / layout stay top right. row-reverse fills from the right, wrapping the leftover start below. */
.ak-imgs > .ak-ihead > .ak-ibtns { flex: 1 1 0; min-width: 0; flex-direction: row-reverse; flex-wrap: wrap; justify-content: flex-start; row-gap: 4px; margin-left: 0; }
.ak-ihead span { font-size: 14px; white-space: nowrap; }
.ak-ihead button { justify-self: end; }
.ak-iframe { font-variant-numeric: tabular-nums; cursor: pointer; text-decoration: underline dotted; text-underline-offset: 3px; }
.ak-iframe:hover { text-decoration-style: solid; }
/* frame unknown: label shakes every few seconds (and once on demand) until a frame source is chosen */
@keyframes ak-fshake { 0%,100% { transform: none; } 15%,45%,75% { transform: translateX(-3px) rotate(-3deg); } 30%,60%,90% { transform: translateX(3px) rotate(3deg); } }
@keyframes ak-fshake-every { 0%,8%,100% { transform: none; } 1%,3%,5% { transform: translateX(-3px) rotate(-3deg); } 2%,4%,6% { transform: translateX(3px) rotate(3deg); } }
.ak-iframe.ak-fneed { display: inline-block; font-weight: 700; animation: ak-fshake-every 6s ease-in-out infinite; }
.ak-iframe.ak-fshake { display: inline-block; animation: ak-fshake .5s ease-in-out; }

/* frame picker */
.ak-fpick { z-index: 1002; padding: 8px; max-width: min(520px, calc(100vw - 16px)); }
.ak-fpick-h { font-weight: 600; margin-bottom: 6px; }
.ak-fpick-file { font-family: Consolas, monospace; font-size: 11px; opacity: .8; margin-bottom: 6px; word-break: break-all; user-select: text; }
.ak-fpick-b { display: flex; flex-wrap: wrap; gap: 4px; }
.ak-fblk { padding: 2px 6px; border: 1px solid var(--btn-line); border-radius: 3px; background: var(--btn); color: var(--btn-fg);
  cursor: pointer; font-variant-numeric: tabular-nums; }
.ak-fblk:hover { background: var(--btn-hover); }
.ak-fblk.ak-fdim { opacity: .4; cursor: default; pointer-events: none; }
.ak-fblk.ak-fsel { background: #7b7b7b; border-color: #5b5b5b; color: #fff; font-weight: 700; }
.ak-fpick-f { display: flex; align-items: center; gap: 8px; margin-top: 8px; font-size: 11px; opacity: .85; }
.ak-fpick-note { flex: 1; }
.ak-fpick-f button { border: 1px solid var(--btn-line); border-radius: 3px; background: var(--btn); color: var(--btn-fg); cursor: pointer; padding: 1px 6px; }
.ak-fpick-f button:disabled { opacity: .4; cursor: default; }
/* measure box drift popup (image window) */
.ak-mspick { width: 250px; }
.ak-mspick-row { display: flex; align-items: center; justify-content: center; gap: 8px; margin: 6px 0; }
.ak-mspick-row button { width: 26px; height: 24px; border: 1px solid var(--btn-line); border-radius: 3px; background: var(--btn); color: var(--btn-fg); cursor: pointer; font-weight: 700; }
.ak-mspick-row button:disabled { opacity: .4; cursor: default; }
.ak-mspick-row button.ak-msreset { width: auto; padding: 0 8px; font-weight: 600; }
.ak-mspick-row button.ak-msreset.ak-on { background: #bdbdbd; border-color: #8f8f8f; color: #111; }   /* default in use */
body.anomaly-darkmode .ak-mspick-row button.ak-msreset.ak-on { background: #5a5a5a; border-color: #8a8a8a; color: #fff; }
.ak-mspick.ak-msoff .ak-mspick-row { opacity: .4; pointer-events: none; }   /* no anomaly open: greyed, can't be changed */
.ak-mspick-v { min-width: 52px; text-align: center; font: 700 15px Consolas, monospace; }
.ak-mspick-n { font-size: 11px; opacity: .8; line-height: 1.35; }
.ak-ibody { display: grid; gap: 6px; padding: 6px 8px 14px; grid-template-columns: var(--w); }
.ak-imgs.ak-h .ak-ibody { grid-template-columns: repeat(var(--n), var(--w)); }
.ak-ibody img { display: block; width: var(--w); height: var(--h); object-fit: contain; box-sizing: border-box;
  background: var(--field); border: 1px solid var(--line); border-radius: 3px; }
.ak-ibody img.ak-none { opacity: .3; }
.ak-izoom { overflow: hidden; border-radius: 3px; position: relative; }
/* A mode edge arrows: left + down in the bottom-left corner, up + right in the top-right, distance written inside */
.ak-edges { position: absolute; inset: 0; pointer-events: none; z-index: 2; }
/* "house" shape: a 32px square with a 12px point towards its edge; black outer shape (2px outline), coloured inner,
   black text centred on the square */
.ak-edge { --ec: #000; --ebg: #3498db; position: absolute; width: 44px; height: 32px; box-sizing: border-box; display: flex; align-items: center; justify-content: center;
  pointer-events: none; background: var(--ec); color: var(--ec); font: 700 11px Arial, sans-serif; }
.ak-edge::before { content: ""; position: absolute; inset: 2px; background: var(--ebg); clip-path: inherit; }
.ak-edge > span { position: relative; }
.ak-edge { transition: opacity .15s; } .ak-edge.ak-near, .ak-edges.ak-zoomed .ak-edge { opacity: 0; }   /* see under them: mouse near (NEAR_PX) or Shift zoom */
/* fill: green = centred (40-60 %), yellow = a bit out (25-75 %), red = far out */
/* same shades as the panel's Save / Reset / Delete buttons; light: white outline + text, dark: black (and dimmed like those buttons) */
body .ak-edge.ak-ok { --ebg: #5cb85c; } body .ak-edge.ak-warn { --ebg: #f0ad4e; } body .ak-edge.ak-err { --ebg: #d9534f; }
.ak-edge { --ec: #fff; }
body.anomaly-darkmode .ak-edge { --ec: #000; filter: brightness(.85) saturate(.9); }
.ak-edge-l, .ak-edge-r { width: 44px; height: 32px; } .ak-edge-t, .ak-edge-b { width: 32px; height: 44px; }
/* small images: half size, no text (just the coloured arrows) */
.ak-edges.ak-small .ak-edge { zoom: .5; } .ak-edges.ak-small .ak-edge > span { display: none; }
/* pairs swapped: each square sits flush on the edge beside its corner, points nearly meeting in the corner */
.ak-edge-l { left: 26px; bottom: 4px; padding-left: 12px; clip-path: polygon(0 50%, 12px 0, 100% 0, 100% 100%, 12px 100%); }
.ak-edge-r { right: 26px; top: 4px; padding-right: 12px; clip-path: polygon(100% 50%, calc(100% - 12px) 0, 0 0, 0 100%, calc(100% - 12px) 100%); }
.ak-edge-b { left: 4px; bottom: 26px; padding-bottom: 12px; clip-path: polygon(50% 100%, 0 calc(100% - 12px), 0 0, 100% 0, 100% calc(100% - 12px)); }
.ak-edge-t { right: 4px; top: 26px; padding-top: 12px; clip-path: polygon(50% 0, 100% 12px, 100% 100%, 0 100%, 0 12px); }
/* inner (fill) shape: same house, 2px in */
.ak-edge-l::before { clip-path: polygon(0 50%, 11px 0, 100% 0, 100% 100%, 11px 100%); }
.ak-edge-r::before { clip-path: polygon(100% 50%, calc(100% - 11px) 0, 0 0, 0 100%, calc(100% - 11px) 100%); }
.ak-edge-b::before { clip-path: polygon(50% 100%, 0 calc(100% - 11px), 0 0, 100% 0, 100% calc(100% - 11px)); }
.ak-edge-t::before { clip-path: polygon(50% 0, 100% 11px, 100% 100%, 0 100%, 0 11px); }
.ak-measwrap { position: absolute; inset: 0; pointer-events: none; transition: transform .4s ease; z-index: 1; }
.ak-measbox { position: absolute; box-sizing: border-box; border: 1px solid #0b2a80; opacity: .5; pointer-events: none; transition: opacity .15s; }   /* measure box: hover hides it */
.ak-measbox.ak-near, .ak-measwrap.ak-zoomed .ak-measbox { opacity: 0; }
.ak-ifit { position: relative; transform-origin: 0 0; }   /* fit-to-boxes (A) layer: instant, Shift zoom works inside it */
.ak-izoom .ak-ghost { position: absolute; inset: 0; pointer-events: none; }
.ak-izoom .ak-boxov { position: absolute; left: 0; top: 0; width: var(--w); height: var(--h); pointer-events: none; transition: transform .4s ease; }   /* box centres overlay, same box as the image */
.ak-ibody .ak-izoom img { transition: transform .4s ease; transform-origin: center center; will-change: transform; }
.ak-ibtns { display: flex; gap: 4px; justify-self: end; }
.ak-ihead button[data-act="thinfilm"], .ak-ihead button[data-act="sd"], .ak-ihead button[data-act="short"],
.ak-ihead button[data-act="zoom"] { width: auto; min-width: 24px; padding: 0 4px; font-size: 11px; font-weight: 600; }
.ak-iresize { position: absolute; right: 0; bottom: 0; width: 16px; height: 16px; cursor: nwse-resize;
  background: linear-gradient(135deg, transparent 50%, #3498db 50%); border-bottom-right-radius: 4px; }
body.anomaly-darkmode .ak-iresize { background: linear-gradient(135deg, transparent 50%, #cb6724 50%); }

/* ================= map tools floater (the page's own controls, moved in and restyled) ================= */
/* vertical: [4 analyst] / [3 FlyBy + module counter] / Hierarchy / Layers / Anomaly key
   horizontal: everything on one row. Lists open as popovers on top (floater never changes size),
   toward the screen centre: .ak-up = open upward, .ak-left = align to the right edge */
.ak-tools { overflow: visible; }
.ak-tbody { display: flex; flex-direction: column; gap: 4px; padding: 6px 8px 8px; }
.ak-tslot { display: flex; flex-direction: column; gap: 4px; }
.ak-tslot[data-slot="buttons"] { flex-direction: row; flex-wrap: wrap; gap: 4px 3px; }
/* vertical buttons: a grid, so the floater is only as wide as the widest row (flex-wrap measured as one long row) */
.ak-tools:not(.ak-h) .ak-tslot[data-slot="buttons"] { display: grid; grid-template-columns: auto auto; justify-content: start; }
.ak-tools:not(.ak-h) .ak-tslot[data-slot="buttons"] > .leaflet-control-analystLayer { grid-column: 1 / -1; }
/* horizontal: row 1 = all 8 buttons, row 2 = Hierarchy / Layers / Anomaly Key side by side, equal widths */
.ak-tools.ak-h .ak-tslot[data-slot="sections"] > .info { min-width: 0; }
.ak-tools.ak-h .info > h4 { text-align: center !important; padding: 3px 4px !important; }
.ak-tools.ak-h .ak-tslot { flex-direction: row; flex-wrap: nowrap; align-items: center; }
/* horizontal sections: 2 per row (Hierarchy | Layers, Anomaly Key | Root Cause Key), equal widths */
.ak-tools.ak-h .ak-tslot[data-slot="sections"] { display: grid; grid-template-columns: 1fr 1fr; gap: 4px; }
/* key rows (Anomaly + Root Cause): [swatch] name ...... count (right-aligned) */
.ak-tools .ak-krow { display: flex; align-items: center; gap: 8px; line-height: 20px; white-space: nowrap; }
.ak-tools .ak-krow i { float: none !important; flex: none; width: 14px; height: 14px; margin: 0 !important; border-radius: 3px; opacity: .9; }
.ak-tools .ak-krow .ak-kname { flex: 1; padding-right: 12px; }
.ak-tools .ak-krow .ak-rcn { opacity: .65; font-variant-numeric: tabular-nums; text-align: right; }
.ak-tools .ak-knote { font-size: 10px; line-height: 1.3; color: #888; margin-bottom: 4px; white-space: nowrap; }
/* strip the page's leaflet-bar look */
.ak-tools .leaflet-control { float: none !important; clear: none !important; margin: 0 !important; position: relative !important;
  box-shadow: none !important; border: none !important; background: transparent !important; color: inherit !important;
  filter: none !important; overflow: visible !important; padding: 0 !important; }
/* icon buttons */
.ak-tools .btn-group-vertical { display: flex !important; flex-direction: row; gap: 3px; }
.ak-tools .btn-group-vertical > .btn, .ak-tools .module-counter-toggle {
  float: none; margin: 0 !important; width: 28px !important; height: 26px !important; padding: 0 !important; border-radius: 3px !important;
  display: flex !important; align-items: center; justify-content: center; box-sizing: border-box;
  background: var(--btn) !important; color: var(--btn-fg) !important; border: 1px solid var(--btn-line) !important;
  filter: none !important; font-weight: normal !important; box-shadow: none !important; transition: background-color .12s ease; }
.ak-tools .btn-group-vertical > .btn:hover:not(:disabled), .ak-tools .module-counter-toggle:hover { background: var(--btn-hover) !important; }
.ak-tools .btn-group-vertical > .btn:disabled { opacity: .45; }
/* "on": page's btn-success / counter open */
.ak-tools .btn-group-vertical > .btn.btn-success, .ak-tools .btn-group-vertical > .btn.ak-on, .ak-tools .leaflet-control-module-counter.expanded .module-counter-toggle,
.ak-tools .info:not(.collapsed):not(.ak-hoveropen) > h4 {
  background: #bdbdbd !important; border-color: #8f8f8f !important; color: #111 !important; }
body.anomaly-darkmode .ak-tools .btn-group-vertical > .btn.btn-success, body.anomaly-darkmode .ak-tools .btn-group-vertical > .btn.ak-on,
body.anomaly-darkmode .ak-tools .info:not(.collapsed):not(.ak-hoveropen) > h4,
body.anomaly-darkmode .ak-tools .leaflet-control-module-counter.expanded .module-counter-toggle {
  background: #5a5a5a !important; border-color: #8a8a8a !important; color: #fff !important; }
.ak-tools #flyByConnect.btn-danger { color: #dc2626 !important; }   /* FlyBy not connected (track / select off use btn-danger too: plain) */
.ak-tools .module-counter-icon { width: 16px; height: 16px; margin: 0; }
body.anomaly-darkmode .ak-tools .module-counter-icon { filter: invert(.9); }
.ak-tools .module-counter-label { display: none !important; }
/* module counter in the title bar (next to the layout switch): header-button size, its panel opens below, right-aligned */.ak-tools .ak-ihead .module-counter-toggle { width: 24px !important; height: 24px !important; }.ak-tools .ak-ihead .leaflet-control-module-counter { display: inline-block; vertical-align: middle; }.ak-tools .ak-ihead .module-counter-panel { left: auto !important; right: 0; top: calc(100% + 6px) !important; bottom: auto !important; cursor: default; }.ak-tools .ak-ihead .ak-ibtns { display: flex; gap: 4px; align-items: center; }
/* section headers */
.ak-tools .info { font: inherit !important; width: auto !important; min-width: 0 !important; max-width: none !important; }
/* leaflet gives every control z-index 800-1000 (own stacking context), which put later controls over earlier popovers */
.ak-tools .leaflet-control { z-index: auto !important; }
/* title bar: "Map tools" left, layout switch right, gap shrinks (not the image window's 3-column grid, which doubled the width) */
.ak-tools > .ak-ihead { display: flex; justify-content: space-between; align-items: center; gap: 6px; }
.ak-tools > .ak-ihead > span:empty { display: none; }
/* the sections never set the width (width 0 + min-width 100%): the button rows decide it, headers fill it */
.ak-tools .ak-tslot[data-slot="sections"] { width: 0; min-width: 100%; }
.ak-tools .info > h4 { overflow: hidden; text-overflow: ellipsis; }
.ak-tools .info > h4 { margin: 0 !important; padding: 3px 6px !important; font: 600 12px/1.4 Arial,sans-serif !important; cursor: pointer; text-align: left !important;
  background: var(--btn); border: 1px solid var(--btn-line); border-radius: 3px; color: var(--btn-fg) !important; user-select: none; white-space: nowrap; }
.ak-tools .info > h4:hover { background: var(--btn-hover); }
/* popovers: section lists + the counter's panel */
.ak-tools .info > div, .ak-tools .module-counter-panel {
  position: absolute; z-index: 5; top: calc(100% + 4px); left: 0; min-width: 190px; max-height: 45vh; overflow: auto;
  padding: 6px 8px !important; border-radius: 4px; background: var(--field); color: var(--fg); border: 1px solid var(--line);
  box-shadow: 0 4px 14px rgba(0,0,0,.25); backdrop-filter: blur(4px); -webkit-backdrop-filter: blur(4px); }
.ak-tools.ak-up .info > div, .ak-tools.ak-up .module-counter-panel { top: auto; bottom: calc(100% + 4px); }
.ak-tools.ak-left .info > div, .ak-tools.ak-left .module-counter-panel { left: auto; right: 0; }
.ak-tools .info label { color: inherit; }
/* anomaly key: plain list, swatch + name per line */
.ak-tools .legend-list { line-height: 20px; white-space: nowrap; }
.ak-tools .legend-list i { float: none !important; display: inline-block; vertical-align: middle; width: 14px; height: 14px; margin: 0 8px 0 0; opacity: .9; border-radius: 3px; }
.ak-tools .module-counter-count span { color: inherit; }

/* window layouts (bottom of Map tools): stacked when narrow, side by side when wide */
.ak-tlayout { display: flex; flex-direction: column; gap: 4px; width: 0; min-width: 100%; }   /* never widens the window (like the sections) */
.ak-tools.ak-h .ak-tlayout { flex-direction: row; }
/* same look as the section headings above (Hierarchy / Layers / keys) */
.ak-tlayout button { flex: none; min-width: 0; margin: 0 !important; padding: 3px 6px !important; font: 600 12px/1.4 Arial,sans-serif !important;
  text-align: left; cursor: pointer; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; box-shadow: none !important;
  background: var(--btn); border: 1px solid var(--btn-line); border-radius: 3px; color: var(--btn-fg) !important; user-select: none; }
.ak-tools.ak-h .ak-tlayout button { flex: 1 1 0; text-align: center; padding: 3px 4px !important; }   /* side by side: equal widths (column: natural height) */
.ak-tlayout button:hover { background: var(--btn-hover); }
.ak-layoutghost { position: fixed; z-index: 2147483600; margin: 0; padding: 3px 6px; cursor: pointer; white-space: nowrap; overflow: hidden; box-sizing: border-box;
  font: 700 12px/1.2 Arial,sans-serif; text-align: left; color: var(--ak-acc); background: color-mix(in srgb, var(--ak-acc) 18%, transparent); border: 2px dashed var(--ak-acc); border-radius: 4px; }
.ak-layoutghost:hover { background: color-mix(in srgb, var(--ak-acc) 30%, transparent); }   /* stand-in Layout button where it was clicked (title colour, like the drag ghost) */
.ak-tlayout button.ak-empty { opacity: .6; }
/* drag resistance: where the window would be if it weren't stopped at another window's edge (fades in fast, out slower) */
.ak-dragghost { position: fixed; z-index: 2147482000; pointer-events: none; box-sizing: border-box; border: 2px dashed var(--ak-acc);
  border-radius: 4px; background: color-mix(in srgb, var(--ak-acc) 8%, transparent); opacity: 0; transition: opacity .3s ease; }
.ak-dragghost.on { opacity: 1; transition: opacity .08s ease; }
/* while a window is dragged: the other windows and the map ignore the mouse (no hover menus opening on the way past) */body.ak-dragging :is(.ak-panel, .ak-imgs, .ak-tools, .ak-qaw, .leaflet-container):not(.ak-dragsrc) { pointer-events: none !important; }body.ak-dragging :is(.ak-panel, .ak-imgs, .ak-tools, .ak-qaw):not(.ak-dragsrc) * { pointer-events: none !important; }
/* compass (map rotation) */
.ak-compass { position: fixed; z-index: 2147481000; display: none; width: 520px; height: 520px; user-select: none;
  --cc: #3498db; --cfg: #222; --cbg: rgba(255,255,255,.55); }
body.anomaly-darkmode .ak-compass { --cc: #e0904d; --cfg: #eee; --cbg: rgba(0,0,0,.5); }
.ak-compass svg { position: absolute; inset: 0; overflow: visible; cursor: grab; touch-action: none; }
.ak-cring { fill: var(--cbg); stroke: var(--cfg); stroke-width: 3; opacity: .9; }
.ak-ctick { stroke: var(--cfg); stroke-width: 1.5; opacity: .7; }
.ak-clbl { fill: var(--cfg); font: 700 17px Arial, sans-serif; text-anchor: middle; }
.ak-carc { fill: none; stroke: var(--cc); stroke-width: 10; stroke-linecap: round; opacity: .85; }
.ak-cspoke { stroke: var(--cc); stroke-width: 3; }
.ak-cknob { fill: var(--cc); stroke: #fff; stroke-width: 3; cursor: grab; }
.ak-cok { position: absolute; left: 50%; top: 50%; transform: translate(-50%,-50%); width: 96px; height: 96px; border-radius: 50%;
  border: 3px solid var(--cc); background: var(--cbg); color: var(--cfg); font: 700 22px Arial, sans-serif; cursor: pointer;
  font-variant-numeric: tabular-nums; transition: background-color .15s ease, border-color .15s ease, color .15s ease; }
/* middle circle at a right angle (0 / 90 / 180 / -90): green */
.ak-cok.ak-cright { background: #16a34a; border-color: #16a34a; color: #fff; }
.ak-chelp { position: absolute; left: -40px; right: -40px; top: 100%; margin-top: 10px; text-align: center; font: 600 13px Arial, sans-serif;
  color: var(--cfg); text-shadow: 0 0 4px var(--cbg), 0 0 8px var(--cbg); }
/* the map rotates smoothly to each new angle (one transform on one layer) */
.ak-rotor { transition: transform .2s cubic-bezier(.2,.8,.2,1); }
.ak-cok:hover { background: var(--cc); color: #fff; }
.ak-cdeg { position: absolute; left: 0; right: 0; top: 100%; margin-top: 8px; text-align: center; font: 700 15px Arial, sans-serif; color: var(--cfg);
  text-shadow: 0 0 4px var(--cbg); }
/* while the compass is open the windows go see-through (the map stays as is) */
body.ak-compassing :is(.ak-panel, .ak-imgs, .ak-tools, .ak-qaw) { opacity: .3; transition: opacity .15s ease; }
/* ================= QA window ================= */
.ak-qaw { display: flex; flex-direction: column; min-width: 160px; overflow: hidden; }
.ak-qaw > .ak-ihead { display: flex; align-items: center; justify-content: space-between; gap: 6px; flex: none; }
/* grid scrolls inside the window (window never goes off screen); header row + first column stay put */
.ak-qagrid { flex: 1 1 auto; min-height: 0; overflow-x: hidden; overflow-y: auto; scrollbar-width: none; padding: 0 8px 8px 0; transition: max-height .14s ease-out; user-select: none; }   /* row-count snaps glide */   /* no top padding: the header row sits right under the title, nothing shows above it */
.ak-qagrid table { table-layout: fixed; width: max-content; border-collapse: separate; border-spacing: 0; font: 12px/1.3 Arial,sans-serif; font-variant-numeric: tabular-nums; }
.ak-qagrid th, .ak-qagrid td { height: 22px; padding: 2px 4px; overflow: hidden; text-overflow: ellipsis; text-align: center; white-space: nowrap;
  border-right: 1px solid var(--line); border-bottom: 1px solid var(--line); }
.ak-qagrid tr > :first-child { border-left: 1px solid var(--line); }
.ak-qagrid thead th { border-top: 1px solid var(--line); }
.ak-qagrid th { background: var(--btn); color: var(--btn-fg); font-weight: 600; position: sticky; z-index: 1; }
.ak-qagrid thead th { top: 0; z-index: 8; border-bottom: 2px solid #3498db; }   /* line between the ID row and the rest: title blue (orange in dark) */   /* header row above everything (rows scroll under it, circles included) */
body.anomaly-darkmode .ak-qagrid thead th { border-bottom-color: #cb6724; }
.ak-qagrid tbody th { left: 0; z-index: 4; }   /* row labels (and their circles) above the cells */
.ak-qagrid thead .ak-qacorner { left: 0; z-index: 9; text-align: left; padding-left: 6px; }   /* "Defect ID": left, like the row labels */
.ak-qagrid thead th[data-col]:not(.ak-qaph) { cursor: pointer; }
.ak-qagrid thead th[data-col]:not(.ak-qaph):hover { text-decoration: underline; }   /* no colour change on hover anywhere in the grid */
.ak-qagrid td { background: var(--field); }
.ak-qagrid .ak-qaph { opacity: .55; }   /* placeholder columns (window wider than the data) */
/* text cells (type / root cause names): left aligned, cut off with … ; row labels left aligned */
.ak-qagrid td.ak-qatxt { text-align: left; padding-left: 6px; }       /* words: left */
.ak-qagrid td.ak-qanum { text-align: right; padding-right: 6px; }     /* numbers: right */
/* broken QA rule: the cell is tinted red (inline style, like the type / cause colours); its column number too */
.ak-qagrid thead th.ak-qaerrcol { background: #FF0000 !important; color: #000 !important; }   /* anomaly has an error */
.ak-qagrid thead th.ak-qawarncol { background: #FFA000 !important; color: #000 !important; }   /* warnings only */
.ak-qagrid td.ak-qaflag { cursor: pointer; }   /* red / amber / green cell: click to mark okay / undo */
.ak-qagrid tbody th { text-align: left; padding-left: 6px; }
/* sort column: square buttons left of the row labels (pinned like the labels; sorting not wired up yet) */
.ak-qagrid tbody th:not(.ak-qasort), .ak-qagrid thead .ak-qacorner { left: 27px; }
.ak-qagrid th.ak-qasort { left: 0; padding: 0 !important; text-align: center; }
.ak-qagrid thead th.ak-qasort { z-index: 9; }
.ak-qagrid tbody tr[data-row] > th.ak-qasort, .ak-qagrid th.ak-qasortclear { cursor: pointer; transition: background-color .15s ease; }
.ak-qagrid tbody tr[data-row] > th.ak-qasort:hover { background: color-mix(in srgb, var(--qacur) 25%, var(--btn)); }
.ak-qagrid tbody tr[data-row] > th.ak-qasort.ak-on { background: color-mix(in srgb, var(--qacur) 70%, var(--btn)); }
.ak-qagrid tbody tr[data-row] > th.ak-qasort.ak-on:hover { background: color-mix(in srgb, var(--qacur) 55%, var(--btn)); }
.ak-qagrid tbody tr[data-row] > th.ak-qasort.ak-on.ak-idle { background: color-mix(in srgb, #888 55%, var(--btn)); }   /* selected but changes nothing */
.ak-qagrid tbody tr[data-row] > th.ak-qasort.ak-on.ak-idle:hover { background: color-mix(in srgb, #888 40%, var(--btn)); }
.ak-qagrid th.ak-qasortclear { font-size: 12px; opacity: .8; }
.ak-qagrid th.ak-qasortclear:hover { opacity: 1; background: var(--btn-hover); }
/* collapse / expand button: small circle at the right edge of each row label (half a row tall) */
/* the label text trims itself; the cell lets the button sit on its right border */
.ak-qagrid tbody tr[data-row] > th, .ak-qagrid tbody tr.ak-qarowc > th { overflow: visible; }
.ak-qalbl { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ak-qacoll { position: absolute; right: -9px; top: 50%; width: 17px; height: 17px; transform: translateY(-50%); border-radius: 50%; z-index: 5; background: var(--btn);   /* centred on the label's right border */
  border: 2px solid var(--qa-dot, #222); cursor: pointer; box-sizing: border-box; }
body.anomaly-darkmode .ak-qagrid { --qa-dot: #e5e5e5; --qaheatL: 60%; }
/* a row with a red (rule-breaking) cell: its circle goes red */
.ak-qacoll.ak-err { border-color: #FF0000; background: color-mix(in srgb, #FF0000 25%, var(--btn)); }
.ak-qacoll, .ak-qaexp { transition: background-color .15s ease; }
.ak-qaerrup path, .ak-qaerrdn path { transition: fill .15s ease; }
.ak-qagrid tbody th.ak-err:hover:not(:has(.ak-qacoll:hover, .ak-qaexp:hover)) .ak-qalbl { text-decoration: underline; }   /* red label = clickable (jump to first error) */
.ak-qacoll:hover, .ak-qaexp:hover { background: var(--qa-dot, #222) !important; }   /* hover: fills with the outline colour */
.ak-qacoll.ak-err:hover, .ak-qaexp.ak-err:hover { background: #FF0000 !important; }
/* expand button for collapsed rows: on the border where they were, between the buttons of the rows above / below;
   red if any of those rows has a red cell */
.ak-qaexp { position: absolute; right: -21px; width: 17px; height: 17px; border-radius: 50%; z-index: 6; cursor: pointer; box-sizing: border-box;  background: var(--btn); border: 2px solid var(--qa-dot, #222); }   /* same look as the collapse circles */
.ak-qaexp.ak-err { border-color: #FF0000; background: color-mix(in srgb, #FF0000 25%, var(--btn)); }
.ak-qaexp.top { top: 0; transform: translateY(-50%); }
.ak-qaexp.bottom { bottom: 0; transform: translateY(50%); }
.ak-qaexp.mid { top: 50%; transform: translateY(-50%); }
/* row label of a row with a red cell: tinted red; clicking it opens the first anomaly with that problem */
.ak-qagrid tbody th.ak-err { background: color-mix(in srgb, #FF0000 40%, var(--btn)) !important; cursor: pointer; }
.ak-qagrid tbody tr[data-row] > th:not(.ak-qasort) { cursor: grab !important; }   /* row labels drag to reorder */
.ak-qagrid tbody th .ak-qacoll, .ak-qagrid tbody th .ak-qaexp { cursor: pointer !important; }
.ak-qarowdrag, .ak-qarowdrag * { cursor: grabbing !important; }   /* while dragging a row: closed hand everywhere in the window */
tr.ak-qarowc .ak-qacoll { width: 8px; height: 8px; background: var(--btn-fg); }   /* collapsed: filled *//* collapsed row: half height, greyed, no text; the fill row takes up the space they gave up */.ak-qagrid tr.ak-qarowc > *, .ak-qagrid tr.ak-qafill > * { height: 11px; padding: 0 !important; font-size: 0; background: var(--line) !important; }
.ak-qagrid tr.ak-qarowc > td, .ak-qagrid tr.ak-qafill > * { opacity: .45; }   /* (not the label cell: its circle keeps full colour) */.ak-qagrid tr.ak-qafill > * { height: auto; opacity: .2; }
/* expanded copy of a cut-off cell (hover) */
.ak-qapop { position: fixed; z-index: 1000004; pointer-events: none; box-sizing: border-box; white-space: nowrap; overflow: hidden;
  border-radius: 3px; box-shadow: 0 2px 10px rgba(0,0,0,.35); transition: width .14s ease-out, left .14s ease-out, opacity .14s ease; }
/* focused column outline: drawn on top of the cell content and colours */
/* anomaly in another zone, or left out by the filters: dimmed (title buttons hide them instead) */
.ak-qagrid .ak-qadim { opacity: .35; }
.ak-qagrid tr.ak-qarowdim > * { opacity: .35; }   /* ! mode: row with nothing of that kind */
.ak-qagrid thead th.ak-qadim { font-weight: normal; opacity: 1; color: color-mix(in srgb, currentColor 40%, transparent); }   /* header stays opaque: rows scroll under it */
.ak-qagrid thead tr.ak-qarowdim > * { opacity: 1; }
/* column shift animation (row labels stay put) */
.ak-qagrid td, .ak-qagrid thead th:not(.ak-qacorner):not(.ak-qasort) { transform: translateX(calc(var(--qs, 0px) - var(--qpeek, 0px))); }   /* --qpeek: only a sliver of the column before shows */
.ak-qagrid.ak-qaslide td, .ak-qagrid.ak-qaslide thead th:not(.ak-qacorner) { transition: transform .18s ease-out; }
/* focused anomaly: its column outlined (blue light / orange dark, like the title bars) */
.ak-qaw { --qacur: #3498db; }
body.anomaly-darkmode .ak-qaw { --qacur: #e0904d; }
/* focus outline: its own element over the grid, so columns glide through it (Q / E) and it glides with them (wheel) */
.ak-qaoutline { position: absolute; pointer-events: none; z-index: 6; border-left: 2px solid var(--qacur); border-right: 2px solid var(--qacur); box-sizing: border-box;   /* two lines, full visible grid height */
  transition: left .18s ease-out, width .18s ease-out, opacity .12s ease; }
.ak-qaoutline.ak-qanoanim { transition: none; }
/* while wheel-scrolling: the outline is drawn on the focused column's own cells instead (moves with them), then swaps back */
.ak-qagrid.ak-qacellmode td.ak-qacur { position: relative; }
.ak-qagrid.ak-qacellmode .ak-qacur::after { content: ""; position: absolute; inset: 0; pointer-events: none; border-left: 2px solid var(--qacur); border-right: 2px solid var(--qacur); }
.ak-qaw.ak-qascrolling .ak-qaoutline { display: none; }
.ak-qagrid thead .ak-qacur { font-weight: 700; }
/* the extra column past the window width fades out, so a width between whole columns has no hard edge or gap */
.ak-qagrid table { -webkit-mask-image: linear-gradient(to right, #000 calc(100% - 44px), transparent calc(100% - 4px));
  mask-image: linear-gradient(to right, #000 calc(100% - 44px), transparent calc(100% - 4px)); }
.ak-qaw { position: fixed; }
.ak-qaw .ak-qacornr { z-index: 12; }   /* size handle: bottom-right corner, same look as the image panel */
/* column position: a line with end bars (start .. end) and a dot you can drag. Light: blue / white, dark: orange */
.ak-qaw { --qasb: #3498db; --qasdot: #fff; }
body.anomaly-darkmode .ak-qaw { --qasb: #cb6724; --qasdot: var(--btn); }
/* the bar: a stretched-out dot (same height and outline), padded by half a dot so the dot stays inside at the ends */
.ak-qascroll { position: absolute; height: 11px; z-index: 11; transform: translateY(-50%); }
.ak-qascroll::before { content: ""; position: absolute; top: 0; bottom: 0; left: -5.5px; right: -5.5px; box-sizing: border-box;
  background: var(--qasdot); border: 2px solid var(--qasb); border-radius: 6px; }
body.anomaly-darkmode .ak-qaw { --qasdot: #000; }
.ak-qasdot { position: absolute; top: 50%; width: 11px; height: 11px; border-radius: 50%; box-sizing: border-box; transform: translate(-50%, -50%);
  background: var(--qasb); border: 2px solid var(--qasb); cursor: grab; transition: left .18s ease-out, background-color .15s ease; }
.ak-qasdot::before { content: ""; position: absolute; inset: -6px; }   /* easier to grab */
.ak-qasdot:hover, .ak-qasdrag .ak-qasdot { filter: brightness(1.25); transform: translate(-50%, -50%) scale(1.15); }
.ak-qasdrag .ak-qasdot { transition: background-color .15s ease; }   /* follows the mouse while dragging */
/* red triangles: error rows scrolled out of view above / below */
.ak-qaerrup, .ak-qaerrdn { position: absolute; width: 17px; height: 15px; z-index: 11; cursor: pointer; }   /* same size / look as the red circles */
.ak-qaerrup svg, .ak-qaerrdn svg { display: block; width: 100%; height: 100%; overflow: visible; }
.ak-qaerrup path, .ak-qaerrdn path { fill: color-mix(in srgb, #FF0000 25%, var(--btn)); stroke: #FF0000; stroke-width: 2; stroke-linejoin: round; }
.ak-qaerrup:hover path, .ak-qaerrdn:hover path { fill: #FF0000; }
/* amber: the same marks for warnings (only where there's no error: red always wins) */
.ak-qacoll.ak-warn, .ak-qaexp.ak-warn { border-color: #FFA000; background: color-mix(in srgb, #FFA000 25%, var(--btn)); }
.ak-qacoll.ak-warn:hover, .ak-qaexp.ak-warn:hover { background: #FFA000 !important; }
.ak-qagrid tbody th.ak-warn { background: color-mix(in srgb, #FFA000 40%, var(--btn)) !important; cursor: pointer; }
.ak-qagrid tbody th.ak-warn:hover:not(:has(.ak-qacoll:hover, .ak-qaexp:hover)) .ak-qalbl { text-decoration: underline; }
.ak-qaerrup.ak-warn path, .ak-qaerrdn.ak-warn path { fill: color-mix(in srgb, #FFA000 25%, var(--btn)); stroke: #FFA000; }
.ak-qaerrup.ak-warn:hover path, .ak-qaerrdn.ak-warn:hover path { fill: #FFA000; }
.ak-qaerrup::before, .ak-qaerrdn::before { content: ""; position: absolute; inset: -12px -14px -12px -14px; }   /* easier to click */
/* ================= toasts ================= */
.ak-toast { position: fixed; pointer-events: none; color: #fff; background: rgba(0,0,0,.75); transform: translate(-50%,-50%); z-index: 1000003; max-width: 80vw;
  font: 600 14px/1.3 Arial,sans-serif;
  border-radius: 6px; padding: 8px 16px; opacity: 0; transition: opacity .15s ease; text-align: center; }
.ak-toast.show { opacity: 1; }

/* ================= block move ================= */
.ak-block-anchor, .ak-block-anchor * { cursor: ${svgCursor(ICON.anchor, 14, 14)} !important; }
.ak-block-extent, .ak-block-extent * { cursor: ${svgCursor(ICON.x, 14, 14)} !important; }
.ak-block-dest, .ak-block-dest * { cursor: ${svgCursor(ICON.anchorGreen, 14, 14)} !important; }
.ak-block-mark { pointer-events: none; }

/* ================= remember view ================= */
.ak-zone-arrow { position: absolute; z-index: 1000; width: 34px; height: 34px; margin: -17px 0 0 -17px;
  display: none; cursor: pointer; pointer-events: auto; border-radius: 50%; background: rgba(52,152,219,.9);
  box-shadow: 0 2px 8px rgba(0,0,0,.4); color: #fff; font: 700 20px/34px Arial,sans-serif; text-align: center; user-select: none; }
.ak-view-warn { position: fixed; inset: 0; z-index: 1000002; pointer-events: none; box-sizing: border-box;
  border: 3px solid rgba(230,81,0,.85); display: none; }   /* view won't be remembered */

/* ================= info popup ================= */
#ak-info { position: fixed; inset: 0; z-index: 1000001; display: flex; align-items: center; justify-content: center; background: rgba(0,0,0,.35); }
#ak-info .ak-info-card { background: #fff; color: #222; border-radius: 6px; box-shadow: 0 4px 24px rgba(0,0,0,.35);
  padding: 12px 16px 14px; max-width: 96vw !important;   /* something else on the page caps .ak-info-card at 520px */ max-height: 92vh; overflow: auto; font: 13px/1.45 Arial,sans-serif; }
/* three columns so everything shows at once; descriptions wrap inside their column */
#ak-info .ak-info-cols { display: grid; grid-template-columns: repeat(3, min(380px, 30vw)); column-gap: 28px; align-items: start; }   /* 3 columns; long lines wrap */
#ak-info td { white-space: normal; }
#ak-info .ak-info-head { font-weight: 700; font-size: 15px; color: #fff; background: #3498db; margin: -12px -16px 8px; padding: 8px 16px;
  border-radius: 6px 6px 0 0; display: flex; justify-content: space-between; align-items: center; }
#ak-info .ak-info-x { cursor: pointer; padding: 0 4px; }
#ak-info .ak-info-sec { font-weight: 700; margin: 10px 0 4px; color: #1f6fb2; }
#ak-info .ak-info-gap { height: 8px; }
#ak-info table { border-collapse: collapse; width: 100%; }
#ak-info td { padding: 2px 6px; vertical-align: top; }
#ak-info td:first-child { white-space: nowrap; width: 1%; }
#ak-info kbd { display: inline-block; min-width: 18px; text-align: center; padding: 1px 5px; border: 1px solid #bbb;
  border-bottom-width: 2px; border-radius: 3px; background: #f6f6f6; font: 600 11px/1.4 Arial,sans-serif; color: #333; }
/* K: keybind labels on their buttons */
.ak-keyhint { position: fixed; z-index: 1000002; transform: translate(-70%,-45%); pointer-events: none; padding: 0 4px; min-width: 14px;
  text-align: center; font: 700 10px/15px Arial,sans-serif; color: #fff; background: #3498db; border-radius: 3px; box-shadow: 0 1px 4px rgba(0,0,0,.4); }
body.anomaly-darkmode .ak-keyhint { background: #cb6724; color: #000; }
.ak-keyhint.ak-keyhint-c { transform: translate(-50%,-50%); white-space: pre; text-align: left; padding: 4px 8px; line-height: 16px; font-size: 11px; }
body.anomaly-darkmode #ak-info .ak-info-card { background: #1e1e1e; color: #e5e5e5; }
body.anomaly-darkmode #ak-info .ak-info-head { background: #cb6724; color: #000; }
body.anomaly-darkmode #ak-info .ak-info-sec { color: #e0904d; }
body.anomaly-darkmode #ak-info kbd { background: #2d2d2d; border-color: #555; color: #e5e5e5; }
`;
    document.head.appendChild(style);
}
css();


// =====================================================================
// Keybinds: page buttons (KEYBINDS) + type digits to search a defect number
// =====================================================================
function keybinds(){
    const searchInput = () => document.querySelector('#findDefectNum input[name="defectNum"]');
    const isTyping = el => el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable);
    let searching = false;

    function submitSearch(input){
        const form = input.closest('form');
        if (!form) return;
        const btn = form.querySelector('button[type="submit"]');
        if (btn) btn.click(); else form.requestSubmit?.();
        searching = false;
        input.blur();
    }

    // keys that are ours (Q / E / Tab / R / T / K / Z ...): taken first (window capture) and kept from the page, whose own
    // old keybinds would otherwise also fire (E = its Fix). Page-button keys (S, D, F ...) and Esc go the normal way below.
    W.addEventListener('keydown', e => {
        if (!OWN_ACTIONS[KEYBINDS[e.key?.toLowerCase()]]) return;
        onKey(e);
        if (e._akDone) e.stopImmediatePropagation();
    }, true);
    document.addEventListener('keydown', onKey);
    function onKey(e){
        if (e._akSeen) return; e._akSeen = true;
        // held keys only repeat for Q / E (keep stepping through anomalies)
        if ((e.repeat && !/^[qe]$/i.test(e.key)) || e.ctrlKey || e.altKey || e.shiftKey || e.metaKey) return;
        const input = searchInput(), active = document.activeElement;

        if (input && active === input) {                       // typing in the search box: digits only
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); submitSearch(input); }
            else if (e.key.length === 1 && !/[0-9]/.test(e.key)) e.preventDefault();
            return;
        }
        // panel lists (type / root cause / QA) don't swallow letter keys: those still go to the keybinds (S = save etc.)
        // panel number boxes (peak / ref / Ec): letters still reach the keybinds (S saves straight from the box)
        const numBox = active?.matches?.('.ak-panel input[type=number]');
        if (numBox && !/^[a-z]$/i.test(e.key)) return;
        if (!active || (isTyping(active) && !numBox && !active.closest?.('.ak-panel .ak-sel'))) return;

        if (/^[0-9]$/.test(e.key)) {                            // a digit anywhere starts a search
            if (!input) return;
            e.preventDefault();
            input.focus();
            if (!searching) { input.value = ''; searching = true; }
            input.value += e.key;
            input.dispatchEvent(new Event('input', { bubbles: true }));
            return;
        }

        let id = KEYBINDS[e.key.toLowerCase()];
        // Esc = Reset, only with a defect selected and nothing else using Esc (help, frame picker, block move, magnet placing)
        if (e.key === 'Escape') {
            const helpOpen = document.getElementById('ak-info')?.style.display === 'flex';
            if (e.defaultPrevented || helpOpen || document.querySelector('.ak-fpick') || !pageSolarGain()?.anomalyForm?.highlightedDefect) return;
            id = 'Reset';
        }
        if (id) {   // flash the matching panel button so the key press is visible, even if it does nothing
            const pb = document.querySelector(id === 'CycleDefect' ? '.ak-panel .ak-counter' : `.ak-panel [data-btn="${id}"]`);
            if (pb) { pb.classList.add('ak-press'); clearTimeout(pb._akPress); pb._akPress = setTimeout(() => pb.classList.remove('ak-press'), 150); }
        }
        if (OWN_ACTIONS[id]) { e.preventDefault(); e._akDone = true; OWN_ACTIONS[id](); return; }
        const btn = document.getElementById(id);
        if (!btn || btn.disabled) return;
        e.preventDefault();
        btn.click();
        if (id === 'Save' || id === 'Reset') { W.akCloseList?.(); document.activeElement?.closest?.('.ak-sel')?.querySelector('select')?.blur(); }   // done with the R / T list
    }

    document.addEventListener('input', e => {                   // strip pasted non-digits
        const input = searchInput();
        if (e.target !== input) return;
        const v = input.value.replace(/\D+/g, '');
        if (v !== input.value) input.value = v;
    });
}
keybinds();

// on page load: a short reminder of the two help keys, once the anomaly panel is up
whenReady(() => {
    if (!document.querySelector('.ak-panel')) return false;
    setTimeout(() => makeToast('ak-toast-bottom', 6000)('Press I for Info, K for keybinds'), 1500);
    return true;
}, 300, 60000);


// =====================================================================
// Anomaly panel: own UI, mirrors the page's (hidden) anomaly form both ways
// =====================================================================
function anomalyPanel(){
    // ---- settings ----
    const SYNC_MS = 120;          // how often the panel re-reads the hidden original form
    const EDGE_MARGIN = 8;        // px the panel always keeps from the window edges
    const TOP_OFFSET = 'auto';    // 'auto' = stay below #navigation, or a number of px e.g. 60
    // (sizes are in css())
    // ------------------

    // [original button id, label, icon, bootstrap class]
    const BTNS = [
        ['Save', 'Save', 'fa-save', 'btn-success'],
        ['Reset', 'Reset', 'fa-refresh', 'btn-warning'],
        ['Edit', 'Fix', 'fa-edit', 'btn-primary'],
        ['Move', 'Move', 'fa-arrows', 'btn-info'],
        ['GroupMove', 'Group', 'fa-external-link', 'btn-info'],
        ['Delete', 'Delete', 'fa-trash', 'btn-danger'],
        ['PrevAnomaly', 'Prev', '◁', 'btn-default'],    // ours: previous anomaly number in the zone
        ['NextAnomaly', 'Next', '▷', 'btn-default'],
        ['Add New Defect', 'New', 'fa-plus', 'btn-default'],
    ];

    // two-way fields: panel key -> original form selector
    const FIELDS = {
        peak: '[name="peakTemp"]', ref: '[name="refTemp"]', ec: '[name="ec"]',
        defectType: '[name="defectTypeId"], [name="defectTypeId[]"]', rootCause: '[name="rootCauseId"]',
        zoneCheck: '[name="applyToZone"]', qaStatus: '[name="qaStatus"]', qaNote: '[name="qaNote"]',
    };

    const HTML = `
<div class="ak-panel">
  <div class="ak-head">
    <span class="ak-title" data-k="title"></span>
    <span class="ak-pub" data-k="published" title="Published to client">Pub</span>
    <!-- GB: feature toggles (own row in vertical layout) -->
    <div class="ak-gb">
      <button type="button" class="ak-opener" data-act="images" title="Image window"><i class="fa fa-eye"></i></button>
      <button type="button" class="ak-opener" data-act="tools" title="Map tools window"><i class="fa fa-wrench"></i></button>
      <button type="button" class="ak-opener" data-act="qa" title="List Check window"><i class="fa fa-check"></i></button>
      <button type="button" data-act="dark" title="Dark mode"><i class="fa fa-sun-o"></i></button>
      <button type="button" data-act="block" title="Block move (B)"><i class="fa fa-th"></i></button>
      <button type="button" data-act="order" title="Frame order lines"><i class="fa fa-long-arrow-right"></i></button>
      <button type="button" data-act="colour" title="Colouring: click / Z to cycle (defect type > root cause > modification age)"><i class="fa fa-paint-brush"></i></button>
    </div>
    <!-- GT: core, always on the title line, right-aligned -->
    <div class="ak-gt">
      <button type="button" data-act="info" title="Info (I)"><i class="fa fa-info"></i></button>
      <button type="button" data-act="keys" title="Show keybinds on screen (K)"><i class="fa fa-keyboard-o"></i></button>
      <button type="button" data-act="layout" title="Wide / narrow layout"><i class="fa fa-exchange"></i></button>
    </div>
  </div>
  <div class="ak-body">
    <div class="ak-status"><span data-k="zone"></span><span data-k="mods"></span><span data-k="group"></span></div>
    <div class="ak-temps" data-k="temps">
      <label>P <input type="number" data-k="peak" placeholder="Peak"></label>
      <label>R <input type="number" data-k="ref" placeholder="Ref"></label>
      <label>Δ <span class="ak-grad" data-k="gradient"></span></label>
      <label>Ec <input type="number" data-k="ec" placeholder="Ec"></label>
    </div>
    <div class="ak-defect">
      <label class="ak-zoneapply" data-k="zoneGroup"><input type="checkbox" data-k="zoneCheck"><span data-k="zoneText"></span></label>
      <div class="ak-sel"><select data-k="defectType" title="T : Defect type"></select></div>
      <div class="ak-sel"><select data-k="rootCause" title="R : Root cause"></select></div>
    </div>
    <div class="ak-qa">
      <div class="ak-sel"><select data-k="qaStatus" title="QA status"></select></div>
      <textarea data-k="qaNote" rows="1" maxlength="255" placeholder="QA note (optional)"></textarea>
    </div>
    <div class="ak-actions">
      ${BTNS.map(([id, label, icon, cls]) => {
        const key = keyFor(id);
        return (id === 'Add New Defect' ? '<button type="button" class="btn btn-default ak-counter" data-k="counter" title="Tab : cycle through this module\'s defects"></button>' : '') +
            `<button type="button" class="btn ${cls}" data-btn="${id}" title="${key ? key + ' : ' : ''}${KEY_LABELS[id] || id}">${icon.startsWith("fa-") ? `<i class="fa fa-fw ${icon}"></i>` : `<span class="ak-glyph">${icon}</span>`}<span class="ak-blabel"> ${label}</span></button>`;
      }).join('')}
    </div>
  </div>
</div>`;

    function start(){
        const orig = document.querySelector('.leaflet-control-anomalyForm');
        if (!orig?.querySelector('form')) return false;
        if (document.querySelector('.ak-panel')) return true;

        document.body.insertAdjacentHTML('beforeend', HTML);
        const panel = document.body.lastElementChild;
        const E = {};
        panel.querySelectorAll('[data-k]').forEach(el => E[el.dataset.k] = el);

        const q = s => orig.querySelector(s);
        const S = {};
        for (const k in FIELDS) S[k] = q(FIELDS[k]);
        ['peak', 'ref', 'ec'].forEach(k => S[k] && ['min', 'max', 'step'].forEach(a => E[k].setAttribute(a, S[k].getAttribute(a))));

        // ---------- helpers ----------
        const shown = el => !!el && el.style.display !== 'none';
        const fire = (el, t) => el.dispatchEvent(new Event(t, { bubbles: true }));
        const count = sel => { const w = q(sel), n = w?.querySelector('em')?.textContent.trim(); return shown(w) && n && n !== '0' ? n : ''; };
        const fitNote = () => { // grow the QA note up to its CSS max-height
            const t = E.qaNote;
            if (!panel.classList.contains('ak-h') && panel._akNoteH) { t.style.height = panel._akNoteH + 'px'; return; }   // dragged size wins
            const max = parseFloat(getComputedStyle(t).maxHeight) || 54;
            t.style.height = 'auto';
            t.style.height = Math.min(t.scrollHeight + 2, max) + 'px';
        };

        // defect type / root cause boxes: square swatch left of the box + tinted box, in the selected value's colour
        // (same colours as the filter lists; the dropdown lists themselves stay plain)
        let sitePal = {}, sitePalAt = 0;
        function causeColour(name){
            if (Date.now() - sitePalAt > 5000 || !(name in sitePal)) {   // site palette, refreshed now and then
                sitePal = causePalette([...pageDefects().map(e => causeName(e.defect.rootCauseId)), name]);
                sitePalAt = Date.now();
            }
            return sitePal[name];
        }
        function colourBox(k){
            const sel = E[k], wrap = sel.parentElement, o = sel.selectedOptions[0];
            // empty until a defect type is set (no anomaly in focus / new one not started); Unknown cause has a colour too
            const typeSet = +(E.defectType.selectedOptions[0]?.value || 0) > 0;
            const c = !o || !typeSet ? '' : k === 'defectType' ? DEFECT_TYPE_COLOURS[o.value] || '' : causeColour(causeName(+o.value));   // by id: option text carries a number
            wrap.classList.add('ak-col');                  // square always there (fixed layout)
            wrap.classList.toggle('ak-colnone', !c);
            wrap.style.setProperty('--c', c || 'transparent');
        }
        // defect type / root cause: normal dropdowns, entries numbered "1. Hot Spot" (the open list is just a reference).
        // Digits set the box itself: 1 -> entry 1, then 2 within NUM_MS -> entry 12 (past the end: starts again from that
        // digit). Letters never pick an entry (type-ahead off), so S saves straight away, even with the list still open.
        const NUM_KEYS = ['defectType', 'rootCause'], NUM_MS = 800;
        const numbered = sel => [...sel.options].filter(o => !(sel === E.defectType && o.value === '0'));   // not "please select"
        function numberOptions(k, sel){
            if (!NUM_KEYS.includes(k)) return;
            numbered(sel).forEach((o, i) => { o.text = `${i + 1}. ${o.text.trim()}`; });
        }
        // The browser's own dropdown keeps key presses to itself while open (its type-ahead made "1" again jump to 10.),
        // so these two open our own reference list instead: same entries, click one to pick, the box keeps keyboard focus.
        let numBuf = '', numTimer = null, dd = null;
        // while an R / T list is open: the anomaly's module(s) show the picked value's colour straight away (not saved yet)
        let pvPaths = [];
        function previewClear(){ pvPaths.forEach(p => { p.style.fill = ''; p.style.fillOpacity = ''; }); pvPaths = []; }
        function previewMods(sel){
            previewClear();
            const form = pageSolarGain()?.anomalyForm, d = form?.highlightedDefect && form.defects?.[form.defectIndex];
            const o = sel.selectedOptions[0];
            if (!d || !o) return;
            const c = sel.dataset.k === 'defectType' ? DEFECT_TYPE_COLOURS[o.value] : causeColour(causeName(+o.value));
            if (!c) return;
            const mods = pageSolarGain().modules.getModulesByDefectNum?.(d.defectNum) || [form.highlightedDefect];
            for (const m of Object.values(mods)) { const p = (m.properties?.layer || m)?._path; if (p) { p.style.fill = c; p.style.fillOpacity = '.95'; pvPaths.push(p); } }
        }
        const setPick = (sel, o) => { sel.value = o.value; sel.dispatchEvent(new Event('change', { bubbles: true })); };   // -> page form + colour square
        function ddClose(){ if (!dd) return; dd.el.remove(); dd.sel.parentElement.classList.remove('ak-ddopen'); dd = null; previewClear(); W.akColourTemp?.restore(); }
        W.akCloseList = ddClose;
        function ddMark(){ if (dd) dd.el.querySelectorAll('[data-i]').forEach(r => r.classList.toggle('ak-cur', +r.dataset.i === dd.sel.selectedIndex)); }
        function ddOpen(sel){
            ddClose();
            // (no temporary map colouring while the list is open: it flicked on / off on every change)
            const w = sel.parentElement, el = document.createElement('div');
            el.className = 'ak-dd';
            el.innerHTML = [...sel.options].map((o, i) => `<div data-i="${i}">${o.text.replace(/[&<>]/g, c => `&#${c.charCodeAt(0)};`)}</div>`).join('');
            const r = w.getBoundingClientRect();
            el.classList.toggle('ak-up', r.top + r.height / 2 > innerHeight / 2);   // toward the screen centre
            w.appendChild(el); w.classList.add('ak-ddopen');
            dd = { sel, el };
            ddMark();
            el.querySelector('.ak-cur')?.scrollIntoView({ block: 'nearest' });
            el.addEventListener('mousedown', e => {                            // keep focus on the box
                e.preventDefault();
                const row = e.target.closest('[data-i]');
                if (row) { setPick(sel, sel.options[+row.dataset.i]); ddClose(); }
            });
        }
        document.addEventListener('mousedown', e => { if (dd && !dd.sel.parentElement.contains(e.target)) ddClose(); }, true);
        // R / T keybinds: focus the list and open it, ready for a number
        W.akOpenList = k => {
            const sel = E[k];
            if (!sel || sel.disabled) return false;
            sel.focus({ preventScroll: true });
            if (!sel.multiple && dd?.sel !== sel) ddOpen(sel);
            return true;
        };
        // cooldown shade on the colour square: restarts from empty on every digit, full = cooldown over, then removed
        function numWait(sel, on){
            const w = sel.parentElement;
            w.classList.remove('ak-numwait');
            if (!on) return;
            void w.offsetWidth;                                   // restart the animation
            w.style.setProperty('--numms', NUM_MS + 'ms');
            w.classList.add('ak-numwait');
        }
        // number boxes: letters (incl. the 'e' number inputs accept) never go into the box, they go on to the keybinds;
        // Esc leaves the box (first press; a second Esc resets as usual)
        panel.querySelectorAll('input[type=number]').forEach(inp => inp.addEventListener('keydown', e => {
            if (e.ctrlKey || e.altKey || e.metaKey) return;
            if (/^[a-z]$/i.test(e.key)) e.preventDefault();
            else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); inp.blur(); }
        }, true));
        // gradient box (read-only): hover shows ZERO; click sets peak and ref to 0 (missing modules, visuals, tracker ...),
        // through the boxes as if typed, so S then saves it. Leaving shows the gradient again.
        if (E.gradient) {
            E.gradient.title = 'Click to zero values (peak and ref = 0)';
            // straight into the page's form (and every event it may listen to), then re-read; checked again a few times,
            // in case the page re-filled the boxes in between (it updates them on its own timer)
            const zero = () => { for (const k of ['peak', 'ref']) { if (!E[k] || !S[k] || E[k].disabled) continue;
                E[k].value = '0'; copyOut(k); for (const t of ['keyup', 'blur']) fire(S[k], t); } sync(); };
            const isZero = () => ['peak', 'ref'].every(k => !S[k] || parseFloat(S[k].value) === 0);
            E.gradient.addEventListener('click', () => {
                zero();
                let n = 0; const check = () => { if (isZero() || ++n > 5) return; zero(); setTimeout(check, 120); };
                setTimeout(check, 120);
                E.gradient.classList.add('ak-zeroed'); setTimeout(() => E.gradient.classList.remove('ak-zeroed'), 400);
            });
        }
        panel.querySelectorAll('.ak-sel select').forEach(sel => {
            const k = sel.dataset.k;
            if (NUM_KEYS.includes(k)) {
                sel.addEventListener('mousedown', e => {                       // our list, not the native popup
                    if (sel.multiple || sel.disabled || e.button) return;
                    e.preventDefault(); sel.focus();
                    dd?.sel === sel ? ddClose() : ddOpen(sel);
                });
                sel.addEventListener('change', () => { ddMark(); if (dd?.sel === sel) previewMods(sel); });   // module shows the new pick
                sel.addEventListener('blur', () => { ddClose(); clearTimeout(numTimer); numBuf = ''; numWait(sel, false); });
            }
            sel.addEventListener('keydown', e => {
                if (e.ctrlKey || e.altKey || e.metaKey) return;
                if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') {    // close our list; Esc also goes on to Reset (clears everything)
                    if (dd?.sel === sel) { ddClose(); if (e.key !== 'Enter') sel.blur(); if (e.key !== 'Escape') { e.preventDefault(); e.stopPropagation(); } return; }
                    if (e.key === ' ') { e.preventDefault(); e.stopPropagation(); }   // no native popup, nothing else (Space = search elsewhere)
                    return;
                }
                if (/^[a-z]$/i.test(e.key)) { e.preventDefault(); return; }      // no type-ahead; keybinds still get it (S saves)
                if (!/^[0-9]$/.test(e.key) || !NUM_KEYS.includes(k)) return;
                e.preventDefault(); e.stopPropagation();                         // not the defect-number search
                clearTimeout(numTimer);
                numBuf += e.key;
                numWait(sel, true);
                numTimer = setTimeout(() => { numBuf = ''; numWait(sel, false); }, NUM_MS);
                let o = numbered(sel)[+numBuf - 1];
                if (!o) { numBuf = e.key; o = numbered(sel)[+numBuf - 1]; }      // e.g. "1" then "1" with no 11: stays on 1
                if (!o) { numBuf = ''; return; }
                if (sel.value !== o.value) setPick(sel, o);
                dd?.el.querySelector(`[data-i="${o.index}"]`)?.scrollIntoView({ block: 'nearest' });
            }, true);
        });
        function copyIn(k){ // original -> panel
            const mine = E[k], o = S[k];
            if (!o) return;
            mine.disabled = o.disabled;
            if (document.activeElement === mine) return;
            if (o.tagName === 'SELECT') {
                if (mine._html !== o.innerHTML) { mine.multiple = o.multiple; mine.innerHTML = mine._html = o.innerHTML; if (o.multiple) mine.size = Math.min(o.options.length, 12); numberOptions(k, mine); }
                Array.from(o.options).forEach((x, i) => { if (mine.options[i]) mine.options[i].selected = x.selected; });
                if (k === 'defectType' || k === 'rootCause') colourBox(k);
            } else if (o.type === 'checkbox') mine.checked = o.checked;
            else if (mine.value !== o.value) { mine.value = o.value; if (k === 'qaNote') fitNote(); }
        }

        function copyOut(k){ // panel -> original
            const mine = E[k], o = S[k];
            if (!o) return;
            if (o.tagName === 'SELECT') Array.from(mine.options).forEach((x, i) => { if (o.options[i]) o.options[i].selected = x.selected; });
            else if (o.type === 'checkbox') o.checked = mine.checked;
            else o.value = mine.value;
            if (k === 'qaNote') fitNote();
            fire(o, 'input'); fire(o, 'change');
            setTimeout(sync, 30);
        }

        // ---------- original -> panel ----------
        function sync(){
            // (the page hides its own form in hierarchy views; our panel stays up, its fields just aren't in use there)

            E.title.textContent = (q('h3.mode')?.textContent || '').replace('Anomaly', 'Anom');
            E.published.classList.toggle('ak-hide', !shown(q('.published-notice')));
            E.zone.textContent = shown(q('.zone-display')) ? q('.zone-display').textContent : '';
            E.mods.textContent = count('.selected-modules-count') && 'Mods: ' + count('.selected-modules-count');
            E.group.textContent = count('.group-size-count') && 'Group: ' + count('.group-size-count');
            rememberFocus();   // map clicks change focus too: Prev / Next continue from the last one
            const cnt = shown(q('.defect-counter-wrapper')) ? (q('.defect-counter')?.textContent || '').trim() : '';
            // icon-only buttons (narrow wide-layout panel): just '1/2'
            E.counter.textContent = cnt ? (panel.classList.contains('ak-iconbtns') ? cnt.replace(/^\s*defect\s*/i, '') : cnt) : (panel.classList.contains('ak-iconbtns') ? '–' : 'Defect –');
            E.counter.disabled = !cnt || cycleDisabled();

            E.temps.classList.toggle('ak-hide', !S.peak);
            const g = q('.gradient');
            E.gradient.textContent = g?.textContent || '';
            E.gradient.className = 'ak-grad' + ({ orange: ' warn', red: ' bad' }[g?.style.color] || '');

            Object.keys(FIELDS).forEach(copyIn);
            collapse(E.defectType); // keep the selected defect type visible in the 1-line list

            // zone checkbox: always shown (thermal), greyed when not applicable
            const zoneOn = shown(q('.zone-application-group'));
            E.zoneGroup.classList.toggle('ak-hide', !S.zoneCheck);
            E.zoneGroup.classList.toggle('ak-off', !zoneOn);
            E.zoneText.textContent = zoneOn ? q('.zone-text')?.textContent.trim() : 'Apply to entire zone';
            if (!zoneOn) { E.zoneCheck.checked = false; E.zoneCheck.disabled = true; }

            // QA: always shown, disabled when no defect is being edited
            if (!shown(S.qaStatus?.closest('.qa-section'))) E.qaStatus.disabled = E.qaNote.disabled = true;

            panel.querySelectorAll('[data-btn]').forEach(b => { const id = b.dataset.btn;
                b.disabled = OWN_ACTIONS[id] ? /move/i.test(pageSolarGain()?.anomalyForm?.mode || '') : !!q(`[id="${id}"]`)?.disabled; });
            syncToggles();
        }

        // ---------- panel -> original ----------
        for (const k in FIELDS) {
            const el = E[k];
            el.addEventListener(el.tagName === 'SELECT' || el.type === 'checkbox' ? 'change' : 'input', () => {
                copyOut(k);
                if (k === 'defectType' || k === 'rootCause') { colourBox('defectType'); colourBox('rootCause'); }   // recolour straight away
            });
        }
        panel.querySelector('.ak-actions').addEventListener('click', e => {
            if (e.target.closest('.ak-counter')) { if (cycleDefect('Next Defect')) setTimeout(sync, 30); return; }   // = Tab
            const b = e.target.closest('[data-btn]');
            if (!b) return;
            const id = b.dataset.btn;
            if (OWN_ACTIONS[id]) { if (OWN_ACTIONS[id]()) setTimeout(sync, 30); return; }
            const o = q(`[id="${id}"]`);
            if (o && !o.disabled) { o.click(); setTimeout(sync, 30); }
        });

        // ---------- header buttons ----------
        const setLayout = h => { panel.classList.toggle('ak-h', h); localStorage.setItem('akPanelLayout', h ? 'h' : 'v'); applySize?.(); requestAnimationFrame(clamp); };
        const setDark = on => { localStorage.setItem('anomalyPanelDarkMode', String(on)); document.body.classList.toggle('anomaly-darkmode', on); };
        const head = panel.querySelector('.ak-head');
        head.addEventListener('click', e => {
            const act = e.target.closest('[data-act]')?.dataset.act;
            if (act === 'layout') setLayout(!panel.classList.contains('ak-h'));
            if (act === 'dark') setDark(!document.body.classList.contains('anomaly-darkmode'));
            if (act === 'block') W.akBlockMove?.start();
            if (act === 'images') W.akImageFloater?.toggle();
            if (act === 'order') W.akFrameOrder?.toggle().then(syncToggles);
            if (act === 'colour') W.akColourCycle?.();
            if (act === 'tools') W.akTools?.toggle();
            if (act === 'qa') W.akQA?.toggle();
            if (act === 'info') W.akInfo?.toggle();
            if (act === 'keys') keyHints();
            syncToggles();
        });
        // toggle buttons show their state (ak-on); re-checked on every sync since keys (e.g. B) can change them too
        function syncToggles(){
            const state = {
                layout: panel.classList.contains('ak-h'),
                dark: document.body.classList.contains('anomaly-darkmode'),
                block: !!W.akBlockMove && W.akBlockMove.mode() !== 'off',
                images: !!W.akImageFloater && !W.akImageFloater.isHidden(),
                order: !!W.akFrameOrder?.isOn(),
                colour: !!W.akColourMode && W.akColourMode().id !== 'off',
                tools: !!W.akTools && !W.akTools.isHidden(),
                qa: !!W.akQA && !W.akQA.isHidden(),
            };
            head.querySelectorAll('[data-act]').forEach(b => b.classList.toggle('ak-on', !!state[b.dataset.act]));
            const cm = W.akColourMode?.(), ci = head.querySelector('[data-act="colour"] i');   // icon of the current colouring
            if (cm && ci && !ci.classList.contains(cm.icon)) { ci.className = 'fa ' + cm.icon; void ci.offsetWidth; ci.classList.add('ak-iconswap'); }   // restart the short pop-in
            const cb = head.querySelector('[data-act="colour"]'), ct = W.akColourTitle?.();
            if (cb && ct && cb.title !== ct) cb.title = ct;   // multiline: Z cycle + the modes
        }

        // ---------- multi-select lists: 1 line, expand on hover toward the screen centre ----------
        function collapse(s){ // collapsed view shows the first selected item
            if (!s.multiple || s.parentNode.classList.contains('ak-open')) return;
            const i = s.selectedIndex;
            s.scrollTop = i > 0 ? i * (s.scrollHeight / s.options.length) : 0;
        }
        panel.querySelectorAll('.ak-sel').forEach(w => {
            const s = w.querySelector('select');
            w.addEventListener('mouseenter', () => {
                if (!s.multiple || s.disabled) return;
                const r = w.getBoundingClientRect();
                const up = r.top + r.height / 2 > innerHeight / 2;   // bottom half of screen -> open upwards
                const room = up ? r.bottom - place.topLimit() : innerHeight - r.top - EDGE_MARGIN;
                s.style.maxHeight = Math.max(48, room) + 'px';
                w.classList.toggle('ak-up', up);
                w.classList.add('ak-open');
            });
            w.addEventListener('mouseleave', () => {
                w.classList.remove('ak-open');
                s.style.maxHeight = '';
                collapse(s);
            });
        });

        // ---------- dragging + position (always fully on screen) ----------
        const place = makePlacer(panel, EDGE_MARGIN, TOP_OFFSET, false);
        const clamp = () => localStorage.setItem('akPanelPos', JSON.stringify(place(panel.offsetLeft, panel.offsetTop)));
        makeDraggable(head, panel, place, clamp);
        addEventListener('resize', clamp);
        new ResizeObserver(clamp).observe(panel); // layout switch / content changes height

        // ---------- size: drag the orange bar ----------
        // wide layout: sections 1 (temps) and 2 (type / cause) keep their width; dragging changes section 3 (QA). Below
        // QA_MIN it folds away (buttons go icon-only); dragging back out past the fold brings it back.
        // narrow layout: dragging down / up sizes the QA note; under 2 lines section 3 folds away (buttons move up).
        const S1 = 180, S2 = 200, QA_MIN = 140, GAP = 6, PAD = 16, FOLD_SLACK = 24, NOTE_MIN = 36;
        const ICON_ONLY_BELOW = 740;   // wide layout narrower than this: the action buttons show icons only
        const FULL_MIN = PAD + S1 + GAP + S2 + GAP + QA_MIN, FOLDED_W = PAD + S1 + GAP + S2;
        const sz = { w: +localStorage.getItem('akPanelW') || 760, noteH: +localStorage.getItem('akPanelNoteH') || 0,
            foldH: localStorage.getItem('akPanelFoldH') === 'true', foldV: localStorage.getItem('akPanelFoldV') === 'true' };
        const saveSz = () => { localStorage.setItem('akPanelW', sz.w); localStorage.setItem('akPanelNoteH', sz.noteH);
            localStorage.setItem('akPanelFoldH', sz.foldH); localStorage.setItem('akPanelFoldV', sz.foldV); };
        function applySize(){
            const h = panel.classList.contains('ak-h');
            panel._akNoteH = sz.noteH;
            panel.style.setProperty('--s1', S1 + 'px'); panel.style.setProperty('--s2', S2 + 'px');
            panel.style.setProperty('--pw', (h && sz.foldH ? FOLDED_W : sz.w) + 'px');
            panel.classList.toggle('ak-noqa', h ? sz.foldH : sz.foldV);
            panel.classList.toggle('ak-iconbtns', h && (sz.foldH || sz.w < ICON_ONLY_BELOW));   // words would be cut off
            const t = E.qaNote;
            if (!h && sz.noteH) { t.style.maxHeight = 'none'; t.style.height = sz.noteH + 'px'; }   // narrow: dragged note height
            else if (!h) { t.style.maxHeight = ''; fitNote(); }
        }
        const bar = document.createElement('div');
        bar.className = 'ak-presize'; bar.title = 'Drag to resize';
        panel.appendChild(bar);
        let drag2 = null;
        // feedback while dragging toward a fold / unfold: a dashed "section 3" ghost grows out of the edge until it snaps
        // open; when about to fold, section 3 fades
        const ghost = document.createElement('div');
        ghost.className = 'ak-pghost'; ghost.innerHTML = '<span>QA</span>';
        panel.appendChild(ghost);
        const UNFOLD_V_RUN = 60;   // px to drag down from folded before the narrow layout's section 3 opens
        function feedback(p, fading){   // p: 0..1 progress of the ghost (0 = none), fading: 0..1 for section 3
            ghost.style.display = p > 0 ? 'flex' : 'none';
            if (p > 0) {
                const h = drag2?.h;
                Object.assign(ghost.style, h
                    ? { left: '100%', top: '0', width: Math.round(p * (FULL_MIN - FOLDED_W)) + 'px', height: '100%' }
                    : { left: '0', top: '100%', width: '100%', height: Math.round(p * UNFOLD_V_RUN) + 'px' });
                ghost.style.opacity = String(.25 + p * .6);
            }
            panel.querySelector('.ak-qa').style.opacity = fading ? String(1 - fading * .75) : '';
        }
        bar.addEventListener('mousedown', e => {
            if (e.button) return;
            e.preventDefault(); e.stopPropagation();
            const h = panel.classList.contains('ak-h');
            drag2 = { h, x: e.clientX, y: e.clientY, w: sz.foldH ? FOLDED_W : sz.w,
                note: sz.foldV ? NOTE_MIN - UNFOLD_V_RUN : (sz.noteH || E.qaNote.offsetHeight || NOTE_MIN) };
            document.body.style.cursor = h ? 'ew-resize' : 'ns-resize';
        });
        document.addEventListener('mousemove', e => {
            if (!drag2) return;
            let p = 0, fade = 0;
            const was = { fh: sz.foldH, fv: sz.foldV, w: panel.offsetWidth, h: panel.offsetHeight };
            if (drag2.h) {
                const w = drag2.w + e.clientX - drag2.x;
                if (sz.foldH) {
                    if (w >= FULL_MIN) { sz.foldH = false; sz.w = Math.min(w, innerWidth - panel.offsetLeft - EDGE_MARGIN); }   // snaps open
                    else p = Math.max(0, (w - FOLDED_W) / (FULL_MIN - FOLDED_W));
                } else if (w < FULL_MIN - FOLD_SLACK) sz.foldH = true;                                // fold section 3
                else if (w < FULL_MIN) { sz.w = FULL_MIN; fade = (FULL_MIN - w) / FOLD_SLACK; }   // about to fold
                else sz.w = Math.min(w, innerWidth - panel.offsetLeft - EDGE_MARGIN);
            } else {
                const nh = drag2.note + e.clientY - drag2.y;
                if (sz.foldV) {
                    if (nh >= NOTE_MIN) { sz.foldV = false; sz.noteH = Math.min(nh, 400); }        // snaps open
                    else p = Math.max(0, (nh - (NOTE_MIN - UNFOLD_V_RUN)) / UNFOLD_V_RUN);
                } else if (nh < NOTE_MIN - FOLD_SLACK) sz.foldV = true;                               // fold section 3
                else if (nh < NOTE_MIN) { sz.noteH = NOTE_MIN; fade = (NOTE_MIN - nh) / FOLD_SLACK; }
                else sz.noteH = Math.min(nh, 400);
            }
            applySize();
            // section 3 snapped open / shut: ease the panel from its old size to the new one (instead of jumping)
            if ((was.fh !== sz.foldH || was.fv !== sz.foldV) && panel.animate) {
                const now = { w: panel.offsetWidth, h: panel.offsetHeight };
                panel.animate([{ width: was.w + 'px', height: was.h + 'px' }, { width: now.w + 'px', height: now.h + 'px' }],
                    { duration: 220, easing: 'cubic-bezier(.2,.8,.2,1)' });
            }
            feedback(p, fade);
        });
        document.addEventListener('mouseup', () => { if (!drag2) return; drag2 = null; feedback(0, 0); document.body.style.cursor = ''; saveSz(); clamp(); magnetNudge(); });
        // window layouts save / restore the panel size too (eased into place)
        W.akPanelSize = {
            get: () => ({ ...sz }),
            set: v => {
                if (!v) return;
                panel.classList.add('ak-psizeanim');
                Object.assign(sz, v); applySize(); saveSz();
                clearTimeout(panel._akSizeT); panel._akSizeT = setTimeout(() => { panel.classList.remove('ak-psizeanim'); clamp(); }, 350);
            },
        };

        // ---------- go ----------
        let pos = { x: 10, y: 60 };
        try { pos = JSON.parse(localStorage.getItem('akPanelPos')) || pos; } catch (_) {}
        Object.assign(panel.style, { left: pos.x + 'px', top: pos.y + 'px' });
        setLayout(localStorage.getItem('akPanelLayout') === 'h');
        setDark(localStorage.getItem('anomalyPanelDarkMode') === 'true');
        sync(); fitNote(); applySize();
        setInterval(sync, SYNC_MS);
        return true;
    }

    whenReady(start, 200);
}

// ---- shared by the panel and the image floater ----
// returns place(x, y): clamps an element fully on screen (below #navigation when topOffset is 'auto')
function makePlacer(el, margin, topOffset, limitHeight){
    const topLimit = () => {
        if (typeof topOffset === 'number') return topOffset + margin;
        const nav = document.getElementById('navigation');
        return (nav ? Math.max(0, nav.getBoundingClientRect().bottom) : 0) + margin;
    };
    const place = (x, y) => {
        const top = topLimit();
        if (limitHeight) el.style.maxHeight = (innerHeight - top - margin) + 'px'; // tall panel scrolls instead of overflowing
        x = Math.max(margin, Math.min(x, innerWidth - el.offsetWidth - margin));
        y = Math.max(top, Math.min(y, innerHeight - el.offsetHeight - margin));
        Object.assign(el.style, { left: x + 'px', top: y + 'px' });
        return { x, y };
    };
    place.topLimit = topLimit;
    return place;
}
// ---- window animations: slide in / out from the nearest screen edge, glide to a new spot ----
// Nearest edge decides the direction; in a corner (both edges about as close) a tall window slides sideways and a
// wide one up / down. Uses the browser's animation API on transform + opacity only (no layout work).
const SLIDE_IN_MS = 260, SLIDE_OUT_MS = 200, GLIDE_MS_WIN = 300, EASE_OUT = 'cubic-bezier(.2,.8,.2,1)';
const SLIDE_SCALE = .85;   // windows also shrink a little as they slide out / grow as they slide in
function slideVec(el){
    const r = el.getBoundingClientRect();
    const dl = r.left, dr = innerWidth - r.right, dt = r.top, db = innerHeight - r.bottom;
    const h = Math.min(dl, dr), v = Math.min(dt, db);
    const sideways = Math.abs(h - v) < 60 ? r.height >= r.width : h < v;
    return sideways ? [dl <= dr ? -(r.right + 12) : innerWidth - r.left + 12, 0] : [0, dt <= db ? -(r.bottom + 12) : innerHeight - r.top + 12];
}
function akSlideIn(el){
    if (!el?.animate || !el.offsetWidth) return;
    const [x, y] = slideVec(el);
    el.animate([{ transform: `translate(${x}px,${y}px) scale(${SLIDE_SCALE})`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: SLIDE_IN_MS, easing: EASE_OUT });
}
function akSlideOut(el, done){
    if (!el?.animate || !el.offsetWidth || getComputedStyle(el).display === 'none') return done();
    const [x, y] = slideVec(el);
    const a = el.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${x}px,${y}px) scale(${SLIDE_SCALE})`, opacity: 0 }], { duration: SLIDE_OUT_MS, easing: 'ease-in' });
    a.onfinish = a.oncancel = () => done();
}
function akGlideTo(el, x, y){   // move to (x, y) and animate from where it was
    const a = el.getBoundingClientRect();
    Object.assign(el.style, { left: x + 'px', top: y + 'px' });
    const b = el.getBoundingClientRect(), dx = a.left - b.left, dy = a.top - b.top;
    if (el.animate && (dx || dy)) el.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], { duration: GLIDE_MS_WIN, easing: EASE_OUT });
}

// ---- stacking: windows (anomaly panel included) stack by which was dragged last; the one being dragged is on top ----
const FLOAT_SEL = '.ak-panel, .ak-imgs, .ak-tools, .ak-qaw';
const stackOrder = [];   // windows, bottom -> top
function raiseWindow(el){

    const i = stackOrder.indexOf(el); if (i >= 0) stackOrder.splice(i, 1);
    stackOrder.push(el);
    stackOrder.forEach((w, k) => { w.style.zIndex = String(1001 + k); });   // last dragged on top (panel included)
}

// ---- drag resistance: a window being dragged stops at the edge of another one; keep pushing and a dashed outline
// shows where it would land; past PUSH_THROUGH px it jumps there and drags on as normal. The other windows are held
// where they are while dragging (positions read once, at the start).
const PUSH_THROUGH = 70;
const WIN_GAP = 4;        // px kept between windows (half the gap kept from the screen edges)
const JUMP_MS = 280;      // the push-through jump eases over this
let dragGhost = null, ghostTimer = null;
// dashed outline of where the window would be: fades in quickly, fades out more slowly
function ghostAt(x, y, w, h, fadeAfter = 0){
    if (!dragGhost) { dragGhost = document.createElement('div'); dragGhost.className = 'ak-dragghost'; document.body.appendChild(dragGhost); }
    clearTimeout(ghostTimer);
    if (x === null) { ghostTimer = setTimeout(() => dragGhost.classList.remove('on'), fadeAfter); return; }
    Object.assign(dragGhost.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' });
    dragGhost.classList.add('on');
}
// push rect r out of obstacle o along the shortest way; returns the moved rect
function pushOut(r, o){
    const moves = [[o.left - r.right, 0], [o.right - r.left, 0], [0, o.top - r.bottom], [0, o.bottom - r.top]];
    const [dx, dy] = moves.reduce((a, b) => Math.hypot(...b) < Math.hypot(...a) ? b : a);
    return { left: r.left + dx, right: r.right + dx, top: r.top + dy, bottom: r.bottom + dy };
}
const overlaps = (a, b) => a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1;
const padRect = (o, g) => ({ left: o.left - g, right: o.right + g, top: o.top - g, bottom: o.bottom + g });   // obstacle + the gap

// drag `el` by `handle` (buttons in the handle still click)
function makeDraggable(handle, el, place, onDrop){
    let drag = null;
    handle.addEventListener('mousedown', e => {
        if (e.button || e.target.closest('button, .ak-nodrag')) return;
        raiseWindow(el);
        // the other windows, fixed for this drag; any already overlapping is not an obstacle
        const me = el.getBoundingClientRect();
        const others = [...document.querySelectorAll(FLOAT_SEL)]
            .filter(o => o !== el && getComputedStyle(o).display !== 'none' && o.offsetWidth)
            .map(o => o.getBoundingClientRect()).map(r => ({ left: r.left, right: r.right, top: r.top, bottom: r.bottom }))
            .map(o => padRect(o, WIN_GAP)).filter(o => !overlaps(me, o));   // stopped WIN_GAP px short of each window
        drag = { dx: e.clientX - el.offsetLeft, dy: e.clientY - el.offsetTop, others, passed: new Set() };
        document.body.classList.add('ak-dragging'); el.classList.add('ak-dragsrc');   // nothing else reacts to the mouse meanwhile
        e.preventDefault();
    });
    document.addEventListener('mousemove', e => {
        if (!drag) return;
        const x = e.clientX - drag.dx, y = e.clientY - drag.dy, w = el.offsetWidth, h = el.offsetHeight;
        let r = { left: x, right: x + w, top: y, bottom: y + h }, held = false, jumped = false;
        for (const o of drag.others) {
            if (drag.passed.has(o) || !overlaps(r, o)) continue;
            const out = pushOut(r, o), push = Math.hypot(out.left - r.left, out.top - r.top);
            if (push > PUSH_THROUGH) { drag.passed.add(o); jumped = true; continue; }   // pushed hard enough: jump through
            r = out; held = true;
        }
        for (const o of drag.passed) if (!overlaps({ left: x, right: x + w, top: y, bottom: y + h }, o)) drag.passed.delete(o);   // clear of it again
        const before = { x: el.offsetLeft, y: el.offsetTop };
        place(r.left, r.top);
        if (jumped && el.animate) {   // the jump through: eased, from where it was held to where it lands
            const dx = before.x - el.offsetLeft, dy = before.y - el.offsetTop;
            if (dx || dy) el.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], { duration: JUMP_MS, easing: 'cubic-bezier(.2,.8,.2,1)' });
        }
        if (held) ghostAt(x, y, w, h);                                  // where it would be without the resistance
        else ghostAt(null, 0, 0, 0, jumped ? JUMP_MS : 0);              // jumped: fade once the window has caught up
    });
    document.addEventListener('mouseup', () => { if (drag) { drag = null; document.body.classList.remove('ak-dragging'); el.classList.remove('ak-dragsrc'); ghostAt(null); onDrop(); magnetNudge(); } });   // window moved
}
anomalyPanel();

// multi-anomaly red outline width by zoom: thin when modules are small on screen, the page's 2px when zoomed in
onMap(map => map.doubleClickZoom?.disable());   // no double-click zoom: the wheel does it, and it fights other clicks

onMap(map => {
    const MULTI_W = z => z >= 22 ? 2 : z >= 20 ? 1 : 0.5;   // px at each zoom (page allows 12-26)
    const set = () => map.getContainer().style.setProperty('--ak-multi-w', MULTI_W(map.getZoom()) + 'px');
    map.on('zoomend', set);
    set();
});

// cut-off text (ends in …) in the panel / image window shows in full as a tooltip on hover
document.addEventListener('mouseover', e => {
    const el = e.target.closest?.('.ak-panel span, .ak-imgs span, .ak-panel label');
    if (!el) return;
    if (el.scrollWidth > el.clientWidth + 1) { el.title = el.textContent.trim(); el.dataset.akTip = '1'; }
    else if (el.dataset.akTip) { el.removeAttribute('title'); delete el.dataset.akTip; }   // only remove titles we added
});


// =====================================================================
// Image floater: thermal + RGB previews in their own draggable, resizable window
// =====================================================================
function imageFloater(){
    // ---- settings ----
    const DEFAULT_IMG_W = 320;    // px, starting width of each image box
    const MIN_IMG_W = 136;        // px, smallest the corner handle can shrink images to
    const PANEL_V_W = 230;        // px, the anomaly panel's narrow-layout width (.ak-panel css): stacked images are at least this wide
    const ASPECT = 3 / 4;         // image box height / width
    const MATCH_PANEL_H = true;   // horizontal: never shorter than the (horizontal) anomaly panel
    const EDGE_MARGIN = 8;        // px kept from the window edges
    const TOP_OFFSET = 'auto';    // 'auto' = stay below #navigation, or a number of px e.g. 60
    const NO_IMAGE = 'no-image.png';
    // ------------------

    const POS_KEY = 'akImgPos', LAYOUT_KEY = 'akImgLayout', SIZE_KEY = 'akImgW', HIDDEN_KEY = 'akImgHidden';

    function start(){
        const orig = document.querySelector('.leaflet-control-anomalyForm');
        if (!orig) return false;
        const srcs = [['Thermal', orig.querySelector('img.thermalPreview')], ['RGB', orig.querySelector('img.rgbPreview')]]
            .filter(([, img]) => img);                       // non-thermal surveys only have RGB
        if (!srcs.length) return false;
        if (document.querySelector('.ak-imgs')) return true;

        const box = document.createElement('div');
        box.className = 'ak-imgs';
        box.innerHTML = `
          <div class="ak-ihead">
            <span class="ak-iframe ak-nodrag" title="Frame from the anomaly record. Click to set the file-name backup rule (used only when a record has no frame number)"></span>
            <div class="ak-ibtns">
              <button type="button" data-act="preload" title="Preload the next and previous 5 anomalies' images (Q / E flip faster)&#10;For faster image loading, close other tabs using the same images (e.g. AutoMap, Analyst Survey)"><i class="fa fa-forward"></i></button>
              <button type="button" data-act="nocache" title="ON: always skip browser cache (always hard reload)&#10;OFF: use cache on unmodified images (smart cache)"><i class="fa fa-trash"></i></button>
              <button type="button" data-act="fade" title="Soft fade between images"><i class="fa fa-adjust"></i></button>
              <button type="button" data-act="zoom" title="Image zoom level (click to change)&#10;(RGB / thermal image zoom)&#10;Shift : zoom in under the mouse&#10;Shift + mouse wheel : change zoom level"></button>
              <button type="button" data-act="meas" title="Measure box drift: scale the drawn measure box out from the image centre (saved per survey)"><i class="fa fa-arrows-alt"></i></button>
              <button type="button" data-act="fit" title="Zoom both images to the boxes (A)&#10;smallest area holding every thermal box, plus a margin, same shape as the image"><i class="fa fa-search-plus"></i></button>
              <button type="button" data-act="boxes" title="Show box centres on the thermal image:&#10;blue = ref box centre, black crosses = regular box centres&#10;blue line to the nearest one = RefDist&#10;red = regular boxes' average, white = image centre, white line = SnipDist"><i class="fa fa-crosshairs"></i></button>
              <button type="button" data-act="layout" title="Side by side / stacked"><i class="fa fa-exchange"></i></button>
              <button type="button" class="ak-nodrag" data-act="close" title="Close window"><i class="fa fa-times"></i></button>
            </div>
          </div>
          <div class="ak-ibody" style="--n:${srcs.length}">
            ${srcs.map(([name]) => `<div class="ak-izoom"><div class="ak-ifit"><img alt="${name}"></div></div>`).join('')}
          </div>
          <div class="ak-iresize" title="Drag to resize images"></div>`;
        document.body.appendChild(box);
        // title-bar buttons in reverse DOM order: the css lays them out row-reverse (fills from the right, overflow wraps
        // below), so this puts them back in reading order with close far right and layout next to it
        { const b = box.querySelector('.ak-ihead > .ak-ibtns'); [...b.children].reverse().forEach(c => b.appendChild(c)); }
        const mine = [...box.querySelectorAll('img')];
        const frameEl = box.querySelector('.ak-iframe');
        let hidden = localStorage.getItem(HIDDEN_KEY) === 'true';   // open unless closed (matches the default layout)

        // ---------- box centres overlay (crosshairs button): ref centre (blue), regular boxes' centre (red), the line
        // between them with its midpoint (white), the image centre (white) and a white line between the two whites ----------
        const BOXES_KEY = 'akImgBoxes';
        let boxesOn = localStorage.getItem(BOXES_KEY) === 'true', ovSig = '';
        const ti = srcs.findIndex(([n]) => n === 'Thermal'), timg = ti >= 0 ? mine[ti] : null;
        const ov = timg && document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        if (ov) { ov.setAttribute('class', 'ak-boxov'); ov.setAttribute('preserveAspectRatio', 'xMidYMid meet'); timg.parentElement.appendChild(ov); }
        function drawOv(){
            if (!ov) return;
            const s = srcs[ti][1].getAttribute('src') || '';
            const rec = s && pageDefects().find(e => e.defect.thermoImagePath === s);
            const nw = timg.naturalWidth, nh = timg.naturalHeight;
            const g = boxesOn && rec && nw && !timg.classList.contains('ak-none') ? snipGeom(rec.defect, { w: nw, h: nh }) : null;
            const k = nw ? 1 / Math.min(timg.clientWidth / nw, timg.clientHeight / nh || 1) : 1;   // image px per screen px (object-fit: contain)
            const sig = g ? JSON.stringify([g.ref, g.regs, nw, nh, Math.round(k * 100)]) : '';
            ov.style.display = g ? '' : 'none';
            if (sig === ovSig) return; ovSig = sig; if (!g) return;
            ov.setAttribute('viewBox', `0 0 ${nw} ${nh}`);
            const R = 4.5 * k, SW = 1.5 * k, X = 4 * k;
            const dot = (p, fill) => `<circle cx="${p.x}" cy="${p.y}" r="${R}" fill="${fill}" stroke="#000" stroke-width="${SW}"/>`;
            const line = (a, b, col) => `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="#000" stroke-width="${SW * 3}" stroke-linecap="round"/>`
                + `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${col}" stroke-width="${SW}" stroke-linecap="round"/>`;
            const cross = p => { const d = `M${p.x - X} ${p.y - X}L${p.x + X} ${p.y + X}M${p.x + X} ${p.y - X}L${p.x - X} ${p.y + X}`;
                return `<path d="${d}" stroke="#fff" stroke-width="${SW * 3}" stroke-linecap="round"/><path d="${d}" stroke="#000" stroke-width="${SW * 1.4}" stroke-linecap="round"/>`; };
            // text on a dark see-through backing: line letters at each line's middle, and the values in the top-left corner
            const FS = 11 * k, BG = 'rgba(30,30,30,.72)';
            const lineTag = (a, b, t) => { if (!a || !b) return ''; const x = (a.x + b.x) / 2, y = (a.y + b.y) / 2, h = FS + 4 * k, w = FS * .8 + 6 * k;
                return `<rect x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="${3 * k}" fill="${BG}"/>`
                    + `<text x="${x}" y="${y}" fill="#fff" font-size="${FS}" font-weight="700" font-family="Arial,sans-serif" text-anchor="middle" dominant-baseline="central">${t}</text>`; };
            const infoBox = lines => { const pad = 4 * k, lh = FS * 1.3, w = Math.max(...lines.map(s => s.length)) * FS * .56 + 2 * pad, h = lines.length * lh + 2 * pad;
                return `<rect x="${3 * k}" y="${3 * k}" width="${w}" height="${h}" rx="${3 * k}" fill="${BG}"/>`
                    + lines.map((s, i) => `<text x="${3 * k + pad}" y="${3 * k + pad + lh * (i + .5)}" fill="#fff" font-size="${FS}" font-family="Arial,sans-serif" dominant-baseline="central">${s}</text>`).join(''); };
            // lines first (under the markers): white = SnipDist (image centre to the boxes' average), blue = RefDist (ref to nearest box)
            ov.innerHTML = (g.reg ? line(g.centre, g.reg, '#fff') : '') + (g.near ? line(g.ref, g.near, '#1e6bff') : '')
                + g.regs.map(cross).join('')                     // black crosses: every regular box centre
                + (g.ref ? dot(g.ref, '#1e6bff') : '')            // blue: ref box centre
                + (g.near ? dot(g.near, '#000') : '')             // black: the nearest regular box (RefDist end)
                + (g.reg ? dot(g.reg, '#ff2020') : '')            // red: regular boxes' average centre
                + dot(g.centre, '#fff')                           // white: image centre
                + lineTag(g.ref, g.near, 'R') + lineTag(g.reg, g.centre, 'S')
                + infoBox([`R: Ref Box Dist = ${g.refDist === null ? 'None' : Math.round(g.refDist)}`, `S: Snip to Centre = ${g.dist === null ? 'None' : Math.round(g.dist)}`]);
        }
        if (timg) { timg.addEventListener('load', drawOv); setInterval(drawOv, 300); }
        // buttons that only do something with an anomaly open (box centres, measure drift, A zoom): a toast when there isn't
        // one, so the click visibly registered. (They still switch on / off.)
        const noAnomToast = makeToast('ak-toast-bottom', 1800);
        const needAnom = () => { if (measRec) return false; noAnomToast('Please open a defect first'); return true; };
        const bxBtn = box.querySelector('[data-act="boxes"]');
        if (!ov) bxBtn.style.display = 'none';   // RGB-only survey
        bxBtn.classList.toggle('ak-on', boxesOn);
        bxBtn.addEventListener('click', () => { needAnom(); boxesOn = !boxesOn; localStorage.setItem(BOXES_KEY, String(boxesOn)); bxBtn.classList.toggle('ak-on', boxesOn); ovSig = '-'; drawOv(); });

        // ---------- original -> floater ----------
        // soft image change: the old image stays on top as a copy until the new one has loaded (max HOLD_MS), then fades + blurs out
        const FADE_MS = 160, HOLD_MS = 300, FADE_KEY = 'akImgFade';
        let fadeOn = localStorage.getItem(FADE_KEY) !== 'false';   // title-bar button, on by default
        function swapSrc(img, s){
            const wrap = img.parentElement, old = img.getAttribute('src');
            wrap.querySelectorAll('.ak-ghost').forEach(g => g.remove());
            if (fadeOn && old && img.complete && img.naturalWidth) {
                const g = img.cloneNode();
                g.className = 'ak-ghost' + (img.classList.contains('ak-none') ? ' ak-none' : '');
                g.removeAttribute('style');
                g.style.transition = `opacity ${FADE_MS}ms ease, filter ${FADE_MS}ms ease`;
                wrap.appendChild(g);
                let done = false;
                const fade = () => { if (done) return; done = true;
                    requestAnimationFrame(() => { g.style.opacity = '0'; g.style.filter = 'blur(4px)'; });
                    setTimeout(() => g.remove(), FADE_MS + 50); };
                img.addEventListener('load', fade, { once: true });
                img.addEventListener('error', fade, { once: true });
                setTimeout(fade, HOLD_MS);
            }
            img.setAttribute('src', s);
        }

        // stale images: an anomaly's image file can be replaced under the same URL while the browser keeps the old one.
        // The URL carries the anomaly's last modification time, so the cached copy is only reused while it is at least
        // as new as the anomaly; after a re-save (or with no date to go on: once per page load) it is fetched fresh.
        // Bin button on: every image is fetched fresh, every time.
        const NOCACHE_KEY = 'akImgNoCache', PAGE_LOAD = String(Date.now());
        const seenStamp = new Map();   // image url -> modification stamp it was last shown with (this page load)
        let noCache = localStorage.getItem(NOCACHE_KEY) === 'true';
        const imgStamp = s => { const rec = pageDefects().find(e => e.defect.thermoImagePath === s || e.defect.rgbImagePath === s);
            return rec ? String(rec.defect.modifiedDate || rec.defect.createdDate || '').replace(/\D/g, '') : ''; };
        // bin on + preload on: the fresh (hard reload) address is made when the image enters the preload window, and the
        // flip reuses it, so the preloaded copy is what shows (a new address on the flip would throw the preload away)
        const fresh = new Map();   // image path -> fresh address made at preload time
        function versioned(s){
            if (!/^https?:/i.test(s) || s.endsWith(NO_IMAGE)) return s;
            if (noCache && fresh.has(s)) return fresh.get(s);
            const v = noCache ? `${Date.now()}${Math.random().toString(36).slice(2, 6)}` : imgStamp(s) || PAGE_LOAD;
            try { const u = new URL(s); u.searchParams.set('_akv', v); return u.href; } catch (_) { return s; }
        }

        let frameSrc = ''; // first real image: what the frame picker shows
        function sync(){
            box.style.display = hidden ? 'none' : '';   // stays up in hierarchy views too
            frameSrc = '';
            srcs.forEach(([, o], i) => {
                const s = o.getAttribute('src') || '';
                const key = s + '|' + imgStamp(s);   // same URL but re-saved anomaly = new key = reload
                if (mine[i].dataset.akSrc !== key) {
                    mine[i].dataset.akSrc = key;
                    // fetched fresh (not from the cache)? bin on, the anomaly was modified since, or undated + first time this load
                    const st = imgStamp(s), was = seenStamp.get(s);
                    if (/^https?:/i.test(s) && !s.endsWith(NO_IMAGE) && (noCache || (was !== undefined && was !== st) || (!st && was === undefined)))
                        akSpin(box.querySelector('[data-act="nocache"]'));
                    seenStamp.set(s, st);
                    swapSrc(mine[i], versioned(s));
                }
                const none = !s || s.endsWith(NO_IMAGE);
                mine[i].classList.toggle('ak-none', none);
                if (!frameSrc && !none && !s.startsWith('data:')) frameSrc = s;
            });
            // frame of the anomaly showing these images, by the survey's rule (database / chosen block / unknown)
            const rec = frameSrc && pageDefects().find(e => e.defect.thermoImagePath === frameSrc || e.defect.rgbImagePath === frameSrc);
            const frame = rec ? defectFrame(rec.defect) : (typeof FRAME.rule() === 'number' ? FRAME.of(frameSrc) || null : null);
            frameEl.textContent = frameSrc ? `Frame ${frame ?? '?'}` : 'Frame ----';   // keeps its place with no anomaly open
            // frame unknown (database frames look wrong, no block chosen): nudge the user to pick one
            const need = !!frameSrc && frameUnknown();
            frameEl.classList.toggle('ak-fneed', need);
            frameEl.title = need ? 'Frame unknown: the database frames look wrong. Click to choose the frame block'
                : 'Click to choose where the frame number comes from';
        }
        W.akFrameNudge = () => { frameEl.classList.remove('ak-fshake'); void frameEl.offsetWidth; frameEl.classList.add('ak-fshake');
            frameEl.addEventListener('animationend', () => frameEl.classList.remove('ak-fshake'), { once: true }); };
        FRAME.onChange(sync);

        // ---------- frame picker: click the frame -> choose which numeric block of the file name is the frame ----------
        let pick = null;
        const closePick = () => { if (pick) { pick.remove(); pick = null; } };
        function openPick(){
            closePick();
            const bs = FRAME.blocks(frameSrc);
            if (!bs.length) return;
            const rule = FRAME.rule(), cur = typeof rule === 'number' ? rule : null;
            const rec = pageDefects().find(e => e.defect.thermoImagePath === frameSrc || e.defect.rgbImagePath === frameSrc);
            const dbVal = rec ? dbFrameRaw(rec.defect) || 'nothing' : '?';
            pick = document.createElement('div');
            pick.className = 'ak-fpick';
            pick.innerHTML = `
              <div class="ak-fpick-h">Which block is the frame number?</div>
              <div class="ak-fpick-file"></div>
              <div class="ak-fpick-b">${bs.map(b =>
                `<span class="ak-fblk${b.num < 0 ? ' ak-fdim' : ''}${b.num >= 0 && b.num === cur ? ' ak-fsel' : ''}" data-n="${b.num}">${b.t}</span>`).join('')}</div>
              <div class="ak-fpick-f">
                <span class="ak-fpick-note"></span>
                <button type="button" data-act="db"${rule === 'db' || (rule === null && !frameUnknown()) ? ' disabled' : ''}></button>
              </div>`;
            let file = frameSrc.split('?')[0].split('/').pop();
            try { file = decodeURIComponent(file); } catch (_) {}
            pick.querySelector('.ak-fpick-file').textContent = file;
            pick.querySelector('[data-act="db"]').textContent = `Use database (reads ${dbVal})`;
            pick.querySelector('.ak-fpick-note').textContent = `Saved for survey ${FRAME.survey}` + (
                typeof rule === 'number' ? '' : rule === 'db' ? ' (using the database)'
                : frameUnknown() ? ' (database frames look wrong: pick a block, or use them anyway)' : ' (using the database)');
            pick.addEventListener('click', e => {
                const blk = e.target.closest('.ak-fblk');
                if (blk && +blk.dataset.n >= 0) { FRAME.set(+blk.dataset.n); closePick(); }
                if (e.target.closest('[data-act="db"]')) { FRAME.set('db'); closePick(); }   // trust the user
            });
            document.body.appendChild(pick);
            // below the frame label, or above it if there's no room; always on screen
            const r = frameEl.getBoundingClientRect(), w = pick.offsetWidth, h = pick.offsetHeight;
            const x = Math.max(EDGE_MARGIN, Math.min(r.left + r.width / 2 - w / 2, innerWidth - w - EDGE_MARGIN));
            const y = r.bottom + 6 + h > innerHeight - EDGE_MARGIN ? r.top - 6 - h : r.bottom + 6;
            Object.assign(pick.style, { left: x + 'px', top: Math.max(EDGE_MARGIN, y) + 'px' });
        }
        frameEl.addEventListener('click', e => { e.stopPropagation(); pick ? closePick() : openPick(); });
        document.addEventListener('mousedown', e => { if (pick && !pick.contains(e.target) && e.target !== frameEl) closePick(); });
        document.addEventListener('keydown', e => { if (e.key === 'Escape' && pick) { e.preventDefault(); closePick(); } }, true);
        const mo = new MutationObserver(sync);
        srcs.forEach(([, o]) => mo.observe(o, { attributes: true, attributeFilter: ['src'] }));
        mo.observe(orig, { attributes: true, attributeFilter: ['style'] });

        // ---------- show / hide (the panel's I button) ----------
        function setHidden(h){
            if (h === hidden) return;
            localStorage.setItem(HIDDEN_KEY, String(h));
            if (h) { akSlideOut(box, () => { hidden = true; sync(); }); return; }   // slide out, then hide
            hidden = false;
            sync();
            requestAnimationFrame(() => { setImgW(imgW); akSlideIn(box); });
        }
        W.akImageFloater = { toggle: () => setHidden(!hidden), show: () => setHidden(false), hide: () => setHidden(true), isHidden: () => hidden, setW: w => setImgW(w), getW: () => imgW };

        // ---------- layout ----------
        const isH = () => box.classList.contains('ak-h');
        const cells = () => isH() ? { cols: srcs.length, rows: 1 } : { cols: 1, rows: srcs.length };
        const setLayout = h => {
            box.classList.toggle('ak-h', h);
            box.querySelector('[data-act="layout"]').classList.toggle('ak-on', h);
            localStorage.setItem(LAYOUT_KEY, h ? 'h' : 'v');
            setImgW(imgW);
        };
        box.querySelector('[data-act="layout"]').addEventListener('click', () => setLayout(!isH()));

        // preload (fast-forward button): keep the images of the next / previous PRELOAD_N anomalies (Q / E order) loading in
        // the background, at the exact addresses the window will use, so flipping to them hits the cache. Only that
        // window of anomalies is held; the rest are dropped as you move. Off = load on arrival (as before).
        const PRELOAD_N = 5, PRE_KEY = 'akImgPreload';
        let preloadOn = localStorage.getItem(PRE_KEY) === 'true';
        const held = new Map();   // address -> Image
        function preload(){
            const want = new Set();
            const keep = new Set();   // image paths in the window
            if (preloadOn)
                for (const e of qeNeighbours(PRELOAD_N))
                    for (const s of [e.defect.thermoImagePath, e.defect.rgbImagePath]) if (s && /^https?:/i.test(s)) {
                        keep.add(s);
                        if (noCache && !fresh.has(s)) fresh.set(s, versioned(s));   // hard reload happens HERE (entering the window)
                        want.add(versioned(s));
                    }
            const shown = new Set(mine.map(m => (m.dataset.akSrc || '').split('|')[0]));
            for (const s of [...fresh.keys()]) if (!keep.has(s) && !shown.has(s)) fresh.delete(s);   // left the window
            for (const [u, im] of held) if (!want.has(u)) { im.src = ''; held.delete(u); }   // left the window: drop
            for (const u of want) if (!held.has(u)) { const im = new Image(); im.decoding = 'async'; im.src = u; held.set(u, im); }
        }
        const preBtn = box.querySelector('[data-act="preload"]');
        preBtn.classList.toggle('ak-on', preloadOn);
        preBtn.addEventListener('click', () => {
            preloadOn = !preloadOn;
            localStorage.setItem(PRE_KEY, String(preloadOn));
            preBtn.classList.toggle('ak-on', preloadOn);
            preload();
        });
        let preTimer = null;
        const schedulePreload = () => { clearTimeout(preTimer); preTimer = setTimeout(preload, 250); };   // after the shown images start
        FRAME.onChange(schedulePreload);
        new MutationObserver(schedulePreload).observe(mine[0], { attributes: true, attributeFilter: ['src'] });   // anomaly changed
        const binBtn = box.querySelector('[data-act="nocache"]');
        binBtn.classList.toggle('ak-on', noCache);
        binBtn.addEventListener('click', () => {
            noCache = !noCache;
            localStorage.setItem(NOCACHE_KEY, String(noCache));
            binBtn.classList.toggle('ak-on', noCache);
            if (noCache) { mine.forEach(m => { delete m.dataset.akSrc; }); sync(); }   // reload what's showing now
        });
        const fadeBtn = box.querySelector('[data-act="fade"]');
        fadeBtn.classList.toggle('ak-on', fadeOn);
        fadeBtn.addEventListener('click', () => {
            fadeOn = !fadeOn;
            localStorage.setItem(FADE_KEY, String(fadeOn));
            fadeBtn.classList.toggle('ak-on', fadeOn);
            if (!fadeOn) box.querySelectorAll('.ak-ghost').forEach(g => g.remove());
        });

        // ---------- zoom: hold Shift over an image to magnify under the mouse; Shift + wheel / button = level ----------
        const ZOOMS = [2, 4, 8], ZOOM_KEY = 'akImgZoom';
        let zi = Math.max(0, ZOOMS.indexOf(+localStorage.getItem(ZOOM_KEY)));
        const zoomBtn = box.querySelector('[data-act="zoom"]');
        let shift = false;
        const at = new Map();                                  // img -> [x%, y%] last mouse spot
        function applyZoom(){
            // linked: the image under the mouse sets the spot, every image zooms to that same spot (as a fraction of the image)
            // :hover, not the last mousemove, so pressing Shift over a still mouse zooms straight away
            const src = mine.find(i => i.parentElement.matches(':hover') && !i.classList.contains('ak-none'));
            const [x, y] = (src && at.get(src)) || [50, 50];
            for (const img of mine) {
                const over = !!src;
                const on = shift && over && !img.classList.contains('ak-none');
                clearTimeout(img._akOrigin);
                if (on || over) img.style.transformOrigin = `${x}% ${y}%`;
                else img._akOrigin = setTimeout(() => { if (!img.parentElement.matches(':hover')) img.style.transformOrigin = ''; }, 450);   // after the zoom-out
                img.style.transform = on ? `scale(${ZOOMS[zi]})` : '';
                const mw = img.parentElement.querySelector('.ak-measwrap'); if (mw) { mw.style.transformOrigin = img.style.transformOrigin; mw.style.transform = img.style.transform; mw.classList.toggle('ak-zoomed', on); }
                img.parentElement.parentElement.querySelector('.ak-edges')?.classList.toggle('ak-zoomed', on);   // edge arrows fade while Shift zooms
                const o = img.parentElement.querySelector('.ak-boxov'); if (o) { o.style.transformOrigin = img.style.transformOrigin; o.style.transform = img.style.transform; }   // overlay zooms with it
            }
        }
        // ---------- fit to boxes (A / magnifier button): every thermal box, plus FIT_PAD of their size on each side (RGB and
        // thermal don't line up exactly), widened to the image's shape and kept inside it. Same area (as fractions) on both images.
        const FIT_KEY = 'akImgFit', FIT_PAD = 0.35, FIT_MIN = 0.15;   // margin; smallest area = 15% of the image (max ~6.7x)
        let fitOn = localStorage.getItem(FIT_KEY) === 'true', fitSig = '', fitVal = null, fitM = null;
        // edge arrows (thermal image): how the free space around the boxes splits. Wiggle room = image width - boxes' width;
        // left % = share of it on the left (left + right = 100), same for top / bottom. Whole %: GREEN_LO-(100-GREEN_LO) green,
        // YELLOW_LO-(100-YELLOW_LO) yellow, beyond that red
        const GREEN_LO = 40, YELLOW_LO = 25, EDGE_SMALL_W = 300;   // image narrower than EDGE_SMALL_W px: small arrows, no text
        const arrows = timg ? (() => { const d = document.createElement('div'); d.className = 'ak-edges';
            d.innerHTML = ['l', 'b', 't', 'r'].map(k => `<div class="ak-edge ak-edge-${k}"><span></span></div>`).join('');
            timg.parentElement.parentElement.appendChild(d); return d; })() : null;   // outside the fit layer: stays put
        // mouse near an edge arrow or the measure box (within NEAR_PX of it): that one fades, so you can see under it
        const NEAR_PX = 24;
        if (timg) {
            const zw = timg.parentElement.parentElement;
            const marks = () => zw.querySelectorAll('.ak-edge, .ak-measbox');
            zw.addEventListener('mousemove', e => { for (const el of marks()) { const r = el.getBoundingClientRect();
                el.classList.toggle('ak-near', e.clientX > r.left - NEAR_PX && e.clientX < r.right + NEAR_PX && e.clientY > r.top - NEAR_PX && e.clientY < r.bottom + NEAR_PX); } });
            zw.addEventListener('mouseleave', () => marks().forEach(el => el.classList.remove('ak-near')));
        }
        function drawArrows(){
            if (!arrows) return;
            const m = fitM; arrows.style.display = m && !timg.classList.contains('ak-none') ? '' : 'none'; if (!m) return;   // always (A on or off)
            arrows.classList.toggle('ak-small', timg.clientWidth < EDGE_SMALL_W);
            const pct = (a, b) => { const w = Math.max(0, a) + Math.max(0, b); return w ? Math.round(Math.max(0, a) / w * 100) : 50; };
            const P = { l: pct(m.l, m.r), t: pct(m.t, m.b) }; P.r = 100 - P.l; P.b = 100 - P.t;
            const lvl = p => { const lo = Math.min(p, 100 - p); return lo >= GREEN_LO ? 'ak-ok' : lo >= YELLOW_LO ? 'ak-warn' : 'ak-err'; };
            for (const k of ['l', 'r', 't', 'b']) {
                const el = arrows.querySelector('.ak-edge-' + k);
                el.className = `ak-edge ak-edge-${k} ${lvl(P[k])}`;   // a pair always shares a colour (p and 100 - p)
                el.firstChild.textContent = P[k] + '%';
            }
        }
        // worked out whether A is on or not (the edge arrows always show); only applied when it is
        function fitBox(){ const v = fitCalc(); return fitOn ? v : null; }
        function fitCalc(){
            if (ti < 0) return null;
            const s = srcs[ti][1].getAttribute('src') || '', nw = timg.naturalWidth, nh = timg.naturalHeight;
            const sig = s + '|' + nw + 'x' + nh; if (sig === fitSig) return fitVal; fitSig = sig; fitVal = null; fitM = null;
            const rec = s && nw && pageDefects().find(e => e.defect.thermoImagePath === s);
            const bs = rec ? thermalBoxes(rec.defect).any : [];
            if (!bs.length) return null;
            // the boxes' own edges to the image edges (thermal px), for the A-mode arrows
            fitM = { l: Math.min(...bs.map(b => b.cx - b.w / 2)), r: nw - Math.max(...bs.map(b => b.cx + b.w / 2)),
                     t: Math.min(...bs.map(b => b.cy - b.h / 2)), b: nh - Math.max(...bs.map(b => b.cy + b.h / 2)) };
            let x0 = Math.min(...bs.map(b => b.cx - b.w / 2)) / nw, x1 = Math.max(...bs.map(b => b.cx + b.w / 2)) / nw;
            let y0 = Math.min(...bs.map(b => b.cy - b.h / 2)) / nh, y1 = Math.max(...bs.map(b => b.cy + b.h / 2)) / nh;
            const px = (x1 - x0) * FIT_PAD + .02, py = (y1 - y0) * FIT_PAD + .02;
            x0 -= px; x1 += px; y0 -= py; y1 += py;
            const size = Math.min(1, Math.max(FIT_MIN, x1 - x0, y1 - y0));   // same fraction both ways = same shape as the image
            const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
            const x = Math.min(1 - size, Math.max(0, cx - size / 2)), y = Math.min(1 - size, Math.max(0, cy - size / 2));
            return fitVal = size < 1 ? { s: 1 / size, x, y } : null;
        }
        // ---------- measure box: thin dark blue outline on the thermal image, always on; hides on hover / Shift zoom ----------
        const measOn = true; let measSig = '';   // always shown (thermal only), half see-through; hides on hover / Shift zoom
        // each in a full-image layer that copies the image's Shift zoom (like the centres overlay)
        const measEls = (timg ? [timg] : []).map(img => { const w = document.createElement('div'); w.className = 'ak-measwrap'; w.innerHTML = '<div class="ak-measbox"></div>'; img.parentElement.appendChild(w); return w.firstChild; });
        // default: FlyBy draws its boxes on a view 18px narrower than the image (640 / 622 on M3T frames, lined up Dec 2026)
        // width from the last real anomaly image only (the no-anomaly placeholder is tiny and would give nonsense)
        let measRec = false, msW = 640;
        const MS_KEY = 'akMeasScale:' + FRAME.survey, msCalc = () => msW / (msW - 18);
        const measScale = () => +localStorage.getItem(MS_KEY) || msCalc();   // set for this survey, else the calculation
        function drawMeasure(){
            const s = ti >= 0 ? srcs[ti][1].getAttribute('src') || '' : '', nw = timg?.naturalWidth, nh = timg?.naturalHeight;
            const cw = timg?.clientWidth, ch = timg?.clientHeight;   // the image box: the picture is fitted inside it (object-fit: contain)
            // FlyBy's box coordinates sit slightly closer to the centre than the burned-in boxes on the saved JPG: scale
            // them out from the image centre. Set with the arrows button (per survey; console: akMeasScale(1.03))
            const rec = measOn && s && nw && timg.complete && pageDefects().find(e => e.defect.thermoImagePath === s);
            measRec = !!rec; if (rec) msW = nw;
            msShow?.();   // popup open: greyed out while no anomaly is open
            const S = measScale();
            const sig = [measOn, s, nw, nh, cw, ch, S].join('|'); if (sig === measSig) return; measSig = sig;
            const m = rec ? thermalBoxes(rec.defect).measure : null;
            for (const d of measEls) {
                d.style.display = m ? '' : 'none'; if (!m) continue;
                // picture px -> box px, allowing for the bars contain leaves when the box isn't the picture's shape
                const k = Math.min(cw / nw, ch / nh), ox = timg.clientLeft + (cw - nw * k) / 2, oy = timg.clientTop + (ch - nh * k) / 2;   // + the 1px border
                const cx = nw / 2 + (m.cx - nw / 2) * S, cy = nh / 2 + (m.cy - nh / 2) * S, w = m.w * S, h = m.h * S;
                Object.assign(d.style, { left: ox + (cx - w / 2) * k + 'px', top: oy + (cy - h / 2) * k + 'px', width: w * k + 'px', height: h * k + 'px' });
            }
        }
        if (timg) { timg.addEventListener('load', drawMeasure); setInterval(drawMeasure, 300); }
        // ---------- measure box drift (the arrows button): small popup, - / + in 0.005 steps, 1.00 - 1.10 ----------
        const MS_MIN = 1, MS_MAX = 1.1, MS_STEP = 0.005;
        const setMeasScale = v => {
            v = Math.round(Math.min(MS_MAX, Math.max(MS_MIN, v)) / MS_STEP) * MS_STEP;
            localStorage.setItem(MS_KEY, v.toFixed(3));   // this survey
            drawMeasure(); return v;
        };
        const resetMeasScale = () => { localStorage.removeItem(MS_KEY); drawMeasure(); return measScale(); };   // back to the calculation
        W.akMeasScale = v => v === undefined ? measScale() : setMeasScale(v);
        const msBtn = box.querySelector('[data-act="meas"]');
        if (ti < 0) msBtn.style.display = 'none';   // RGB-only survey: no measure box
        let msPop = null, msShow = null;
        const closeMs = () => { if (msPop) { msPop.remove(); msPop = null; msShow = null; msBtn.classList.remove('ak-on'); } };
        function openMs(){
            msPop = document.createElement('div'); msPop.className = 'ak-fpick ak-mspick';
            msPop.innerHTML = `<div class="ak-fpick-h">Measure box drift</div>
              <div class="ak-mspick-row"><button type="button" data-d="-1">−</button><span class="ak-mspick-v"></span><button type="button" data-d="1">+</button><button type="button" class="ak-msreset" data-act="msreset" title="Use the calculated value: image width / (width - 18) = 640 / 622 on M3T (highlighted = in use)">Default</button></div>
              <div class="ak-mspick-n">FlyBy's measure box coordinates sit a little towards the image centre. This scales the drawn box out from the centre to line up with the image (1.00 = raw; Default = width / (width - 18), 640 / 622 on M3T). Saved for survey ${FRAME.survey}.</div>`;
            const show = msShow = () => { const v = measScale();
                msPop.classList.toggle('ak-msoff', !measRec);   // no anomaly open: greyed out, can't be changed
                msPop.querySelector('.ak-mspick-v').textContent = measRec ? v.toFixed(3) : 'None';
                msPop.querySelector('.ak-msreset').classList.toggle('ak-on', !localStorage.getItem(MS_KEY));
                msPop.querySelector('[data-d="-1"]').disabled = v <= MS_MIN + 1e-9; msPop.querySelector('[data-d="1"]').disabled = v >= MS_MAX - 1e-9; };
            msPop.addEventListener('click', e => { if (e.target.closest('[data-act="msreset"]')) { resetMeasScale(); show(); return; } const b = e.target.closest('[data-d]'); if (b) { setMeasScale(measScale() + +b.dataset.d * MS_STEP); show(); } });
            msPop.addEventListener('wheel', e => { e.preventDefault(); if (!measRec) return; setMeasScale(measScale() - Math.sign(e.deltaY) * MS_STEP); show(); }, { passive: false });
            show(); document.body.appendChild(msPop); msBtn.classList.add('ak-on');
            // outside the image window so the image and measure box stay visible: above, right, left, below (first that fits)
            const r = msBtn.getBoundingClientRect(), b = box.getBoundingClientRect(), w = msPop.offsetWidth, h = msPop.offsetHeight, G = 6;
            const cx = v => Math.max(EDGE_MARGIN, Math.min(v, innerWidth - w - EDGE_MARGIN)), cy = v => Math.max(EDGE_MARGIN, Math.min(v, innerHeight - h - EDGE_MARGIN));
            const spots = [
                [b.top - G - h >= EDGE_MARGIN, cx(r.left + r.width / 2 - w / 2), b.top - G - h],
                [b.right + G + w <= innerWidth - EDGE_MARGIN, b.right + G, cy(r.top)],
                [b.left - G - w >= EDGE_MARGIN, b.left - G - w, cy(r.top)],
                [b.bottom + G + h <= innerHeight - EDGE_MARGIN, cx(r.left + r.width / 2 - w / 2), b.bottom + G]];
            const s = spots.find(p => p[0]) || [0, cx(r.left + r.width / 2 - w / 2), cy(r.bottom + G)];   // nowhere free: under the button as before
            Object.assign(msPop.style, { left: s[1] + 'px', top: s[2] + 'px' });
        }
        msBtn.addEventListener('click', e => { e.stopPropagation(); if (msPop) return closeMs(); needAnom(); openMs(); });
        document.addEventListener('mousedown', e => { if (msPop && !msPop.contains(e.target) && !msBtn.contains(e.target)) closeMs(); });
        document.addEventListener('keydown', e => { if (e.key === 'Escape' && msPop) { e.preventDefault(); closeMs(); } }, true);

        const fitBtn = box.querySelector('[data-act="fit"]');
        if (ti < 0) fitBtn.style.display = 'none';   // RGB-only survey: no boxes
        // on its own layer (.ak-ifit, around the image + overlay), no transition; Shift zoom works inside it as usual
        function applyFit(){
            const f = fitBox(), t = f ? `scale(${f.s}) translate(${-f.x * 100}%, ${-f.y * 100}%)` : '';
            for (const img of mine) if (img.parentElement.style.transform !== t) {
                img.parentElement.style.transform = t;
                // the img's own layer (will-change) keeps its old bitmap and just stretches it: drop the layer for a frame
                // so it re-renders sharp at the new scale (what pressing Shift did by accident)
                img.style.willChange = 'auto';
                requestAnimationFrame(() => requestAnimationFrame(() => { img.style.willChange = ''; }));
            }
            drawArrows();
        }
        const setFit = v => { fitOn = v; localStorage.setItem(FIT_KEY, String(v)); fitBtn.classList.toggle('ak-on', v); fitSig = '-'; applyFit(); };
        fitBtn.classList.toggle('ak-on', fitOn);
        fitBtn.addEventListener('click', () => { needAnom(); setFit(!fitOn); });
        document.addEventListener('keydown', e => {
            const a = document.activeElement, typing = a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.tagName === 'SELECT' || a.isContentEditable);
            if (typing || e.repeat || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.code !== 'KeyA' || ti < 0) return;
            e.preventDefault(); e.stopPropagation(); needAnom(); setFit(!fitOn);
        }, true);
        if (timg) { timg.addEventListener('load', () => { fitSig = '-'; applyFit(); }); setInterval(applyFit, 300); }   // new anomaly
        applyFit();
        const setZoom = i => {
            zi = (i + ZOOMS.length) % ZOOMS.length;
            zoomBtn.textContent = ZOOMS[zi] + 'x';
            localStorage.setItem(ZOOM_KEY, ZOOMS[zi]);
            applyZoom();
        };
        setZoom(zi);
        zoomBtn.addEventListener('click', () => setZoom(zi + 1));
        for (const img of mine) {
            const wrap = img.parentElement;
            wrap.addEventListener('mousemove', e => {
                const r = wrap.getBoundingClientRect();
                at.set(img, [(e.clientX - r.left) / r.width * 100, (e.clientY - r.top) / r.height * 100]);
                shift = e.shiftKey; applyZoom();
            });
            wrap.addEventListener('mouseleave', () => applyZoom());
            wrap.addEventListener('wheel', e => {
                if (!e.shiftKey) return;
                e.preventDefault();
                const d = e.deltaY || e.deltaX;                  // Shift turns vertical wheel into deltaX on some browsers
                setZoom(Math.max(0, Math.min(ZOOMS.length - 1, zi + (d < 0 ? 1 : -1))));
            }, { passive: false });
        }
        // capture on window so page handlers that stop key events can't swallow Shift
        W.addEventListener('keydown', e => { if (e.key === 'Shift' && !shift) { shift = true; applyZoom(); } }, true);
        W.addEventListener('keyup', e => { if (e.key === 'Shift') { shift = false; applyZoom(); } }, true);
        W.addEventListener('blur', () => { shift = false; applyZoom(); });

        // ---------- image size (corner handle) ----------
        let imgW = parseFloat(localStorage.getItem(SIZE_KEY)) || DEFAULT_IMG_W;

        function chrome(){ // floater size minus the images themselves (header, padding, gaps)
            const { cols, rows } = cells();
            if (!box.offsetWidth) return { w: 16 + 6 * (cols - 1), h: 52 + 6 * (rows - 1) };
            return { w: box.offsetWidth - cols * imgW, h: box.offsetHeight - rows * Math.round(imgW * ASPECT) };
        }

        let panelWatched = false;
        function minImgW(){
            const panel = document.querySelector('.ak-panel');
            if (panel && !panelWatched) { new ResizeObserver(() => setImgW(imgW)).observe(panel); panelWatched = true; }
            // stacked (vertical): never narrower than the anomaly panel in its narrow layout (the title-bar buttons wrap to fit)
            if (!isH()) return Math.max(MIN_IMG_W, PANEL_V_W - chrome().w);
            if (!MATCH_PANEL_H || !panel || !panel.classList.contains('ak-h') || !panel.offsetHeight) return MIN_IMG_W;
            return Math.max(MIN_IMG_W, (panel.offsetHeight - chrome().h) / ASPECT);   // floater height = panel height
        }
        function maxImgW(){ // biggest size that still fits the window in the current layout
            const { cols, rows } = cells(), c = chrome();
            const byW = (innerWidth - 2 * EDGE_MARGIN - c.w) / cols;
            const byH = (innerHeight - place.topLimit() - EDGE_MARGIN - c.h) / rows / ASPECT;
            return Math.min(byW, byH);
        }
        function setImgW(w){
            const lo = minImgW(), hi = Math.max(lo, maxImgW());
            imgW = Math.round(Math.max(lo, Math.min(w, hi)));
            box.style.setProperty('--w', imgW + 'px');
            box.style.setProperty('--h', Math.round(imgW * ASPECT) + 'px');
            localStorage.setItem(SIZE_KEY, imgW);
            requestAnimationFrame(clamp);
        }

        let resize = null;
        box.querySelector('.ak-iresize').addEventListener('mousedown', e => {
            if (e.button) return;
            resize = { x: e.clientX, y: e.clientY, w: imgW };
            e.preventDefault(); e.stopPropagation();
        });
        document.addEventListener('mousemove', e => {
            if (!resize) return;
            const { cols, rows } = cells();
            const byX = resize.w + (e.clientX - resize.x) / cols;
            const byY = resize.w + (e.clientY - resize.y) / rows / ASPECT;
            setImgW((byX + byY) / 2);   // diagonal drag: average of both directions
        });
        document.addEventListener('mouseup', () => { if (resize) { resize = null; clamp(); magnetNudge(); } });

        // ---------- dragging + position ----------
        const place = makePlacer(box, EDGE_MARGIN, TOP_OFFSET, false);
        const clamp = () => { if (box.style.display !== 'none') localStorage.setItem(POS_KEY, JSON.stringify(place(box.offsetLeft, box.offsetTop))); };
        makeDraggable(box.querySelector('.ak-ihead'), box, place, clamp);
        addEventListener('resize', () => setImgW(imgW));
        new ResizeObserver(clamp).observe(box);

        // ---------- go ----------
        let pos = null;
        try { pos = JSON.parse(localStorage.getItem(POS_KEY)); } catch (_) {}
        Object.assign(box.style, pos ? { left: pos.x + 'px', top: pos.y + 'px' } : { left: innerWidth + 'px', top: '0px' }); // first run: top-right
        setLayout(localStorage.getItem(LAYOUT_KEY) === 'h');
        sync();
        return true;
    }

    whenReady(start, 200);
}
imageFloater();


// =====================================================================
// Window layouts (Map tools: "Layout n" + "Overwrite Layout"): 3 slots, each a saved arrangement of the windows
// (position, size, wide / narrow, shown / hidden) plus the browser size and zoom it was saved at. Empty slots do nothing.
// "Layout n" moves to the next saved slot and applies it; "Overwrite Layout" saves the current arrangement into the slot.
// =====================================================================
function windowLayouts(host){
    if (!host) return;
    const KEY = 'akLayouts', CUR_KEY = 'akLayoutCur', N = 3, NAMES = ['Alpha', 'Beta', 'Gamma'];
    const toast = makeToast('ak-toast-bottom', 3500);
    // default slots for a fresh browser (paste the output of akExportLayouts() here)
    // first-time default (all three slots): narrow anomaly panel top left, image window under it, map tools top right, List Check bottom right (all open).
    // Saved layouts (localStorage) are never replaced by this.
    const DEFAULT_LAYOUT = { wins: { panel: { x: 8, y: 59, h: false, hidden: false }, images: { x: 8, y: 553, h: false, hidden: false, imgW: 214 },
                  tools: { x: 1504, y: 59, h: true, hidden: false }, qa: { x: 1235, y: 760, h: false, hidden: false, width: 530 } },   // bottom right (the copy had no qa position)
          stack: ['images'], panelSize: { w: 548, noteH: 68, foldH: true, foldV: false }, anchor: { x: 315, y: -20 },
          vw: 1773, vh: 1036, zoom: 100, at: '2026-12-10T15:26:25.247Z' };
    const DEFAULT_SLOTS = [0, 1, 2].map(() => JSON.parse(JSON.stringify(DEFAULT_LAYOUT)));   // Alpha in all three
    let slots = []; try { slots = JSON.parse(localStorage.getItem(KEY)) || DEFAULT_SLOTS.slice(); } catch (_) { slots = DEFAULT_SLOTS.slice(); }
    let cur = Math.min(N, Math.max(1, +localStorage.getItem(CUR_KEY) || 1));
    const [cyc, save] = [host.querySelector('[data-act="layoutcycle"]'), host.querySelector('[data-act="layoutsave"]')];
    const label = () => {
        cyc.textContent = `Layout ${NAMES[cur - 1]}${slots[cur - 1] ? '' : ' (empty)'}`; cyc.classList.toggle('ak-empty', !slots[cur - 1]);
        cyc.title = `Change to layout ${NAMES[cur % N]}`;
        save.title = `Overwrite ${NAMES[cur - 1]} with the current layout`;
    };

    // the windows: element, wide / narrow, shown / hidden, size
    const WINS = [
        { id: 'panel',  sel: '.ak-panel', pos: 'akPanelPos' },
        { id: 'images', sel: '.ak-imgs',  pos: 'akImgPos',   api: () => W.akImageFloater },
        { id: 'tools',  sel: '.ak-tools', pos: 'akToolsPos', api: () => W.akTools },
        { id: 'qa',     sel: '.ak-qaw',   pos: 'akQAPos',    api: () => W.akQA },
    ];
    function snapshot(){
        const wins = {};
        for (const w of WINS) {
            const el = document.querySelector(w.sel);
            if (!el) continue;
            wins[w.id] = { x: el.offsetLeft, y: el.offsetTop, h: el.classList.contains('ak-h'),
                hidden: w.api ? !!w.api()?.isHidden() : false,
                imgW: w.id === 'images' ? W.akImageFloater?.getW?.() : undefined,
                width: w.id === 'qa' ? el.offsetWidth : undefined };
        }
        // stacking order (bottom -> top) as window ids
        const stack = stackOrder.map(el => WINS.find(w => el.matches(w.sel))?.id).filter(Boolean);
        return { wins, stack, panelSize: W.akPanelSize?.get(), anchor: W.akAnchor?.() || null, vw: innerWidth, vh: innerHeight, zoom: Math.round(devicePixelRatio * 100), at: new Date().toISOString() };
    }
    function apply(s){
        for (const w of WINS) {
            const v = s.wins[w.id], el = document.querySelector(w.sel);
            if (!v || !el) continue;
            const api = w.api?.(), wasHidden = !!api?.isHidden();
            localStorage.setItem(w.pos, JSON.stringify({ x: v.x, y: v.y }));
            if (api && !wasHidden && v.hidden) { api.toggle(); continue; }                         // going: slides out from where it is
            if (el.classList.contains('ak-h') !== v.h) el.querySelector('[data-act="layout"]')?.click();   // wide / narrow
            if (v.imgW) W.akImageFloater?.setW?.(v.imgW);                                           // image size
            if (v.width) { el.style.width = v.width + 'px'; localStorage.setItem('akQAW', String(v.width)); }   // QA width
            if (api && wasHidden && !v.hidden) {                                                     // coming: placed, then slides in
                Object.assign(el.style, { left: v.x + 'px', top: v.y + 'px' });
                api.toggle();
            } else if (!v.hidden) akGlideTo(el, v.x, v.y);                                           // staying: glides to its spot
            else Object.assign(el.style, { left: v.x + 'px', top: v.y + 'px' });
        }
        if ('anchor' in s) W.akSetAnchor?.(s.anchor);   // the magnet's drone spot
        if (s.panelSize) W.akPanelSize?.set(s.panelSize);   // panel width / note height / folded section 3 (eased)
        for (const id of s.stack || []) { const sel = WINS.find(w => w.id === id)?.sel, el = sel && document.querySelector(sel); if (el) raiseWindow(el); }   // which window is in front
        dispatchEvent(new Event('resize'));   // every window re-checks it's on screen
    }
    function mismatch(s){
        const z = Math.round(devicePixelRatio * 100), diffs = [];
        if (Math.abs(s.vw - innerWidth) > 20 || Math.abs(s.vh - innerHeight) > 20) diffs.push(`window ${s.vw}×${s.vh} (now ${innerWidth}×${innerHeight})`);
        if (s.zoom !== z) diffs.push(`zoom ${s.zoom}% (now ${z}%)`);
        return diffs;
    }

    // stand-in button: after a layout change moves the Layout button away, a see-through copy stays where it was clicked
    // (in front of everything), so you can keep clicking through layouts without chasing the button. Clicking the copy
    // = clicking the real one. It's put down on the click (so it's under the mouse) and stays until the mouse leaves it;
    // if the new layout puts the real button back in the same place, it isn't needed and goes.
    let ghost = null, ghostAt = null;
    const dropGhost = () => { ghost?.remove(); ghost = null; ghostAt = null; };
    function showGhost(){
        if (!ghost) {
            ghost = document.createElement('button'); ghost.type = 'button'; ghost.className = 'ak-layoutghost';
            ghost.addEventListener('click', e => { e.stopPropagation(); cyc.click(); });
            ghost.addEventListener('mouseleave', dropGhost);
            document.body.appendChild(ghost);
            Object.assign(ghost.style, { left: ghostAt.left + 'px', top: ghostAt.top + 'px', width: ghostAt.width + 'px', height: ghostAt.height + 'px' });
        }
        ghost.textContent = cyc.textContent; ghost.title = cyc.title;
    }
    function checkGhost(){   // after the windows have moved: real button back under it -> not needed
        if (!ghostAt) return;
        const r = cyc.getBoundingClientRect();
        if (Math.abs(r.left - ghostAt.left) < 2 && Math.abs(r.top - ghostAt.top) < 2) dropGhost();
        else showGhost();   // text of the new layout
    }
    cyc.addEventListener('click', () => {
        if (!ghostAt) { const r = cyc.getBoundingClientRect(); ghostAt = { left: r.left, top: r.top, width: r.width, height: r.height }; }   // the spot it was clicked at
        setTimeout(() => requestAnimationFrame(checkGhost), 200);
        // always step 1 -> 2 -> 3 -> 1; a saved slot is applied, an empty one changes nothing
        cur = cur % N + 1; localStorage.setItem(CUR_KEY, String(cur)); label();
        showGhost();   // right away, under the mouse
        const s = slots[cur - 1];
        if (!s) { toast(`Layout ${NAMES[cur - 1]} is empty - arrange the windows, then Overwrite Layout`); return; }
        apply(s);
        const d = mismatch(s);
        // no toast for a plain change (you see the windows move); only the warning when it was saved at another screen size / zoom
        if (d.length) toast(`Layout ${NAMES[cur - 1]} - saved at ${d.join(', ')}: things may not line up`, RED);
    });
    save.addEventListener('click', () => {
        slots[cur - 1] = snapshot();
        localStorage.setItem(KEY, JSON.stringify(slots));
        label();
        toast(`Saved the current windows to Layout ${NAMES[cur - 1]}`);
    });
    // console: akExportLayouts() copies the three saved slots (Alpha, Beta, Gamma) as JSON to the clipboard
    W.akExportLayouts = () => {
        const json = JSON.stringify(slots, null, 2);
        try { copy(json); console.log('Layouts copied to the clipboard'); } catch (_) {
            navigator.clipboard?.writeText(json).then(() => console.log('Layouts copied to the clipboard'), () => console.log(json));
        }
        return json;
    };
    label();
}

// =====================================================================
// Map tools floater: the page's loose map controls (analyst toggles, FlyBy, Hierarchy, Layers, Anomaly Key,
//   Module Counter) are MOVED into one draggable window. The page's own elements and click handlers are kept,
//   so everything works as before (incl. our zone-bounds / magnet hooks). Anything not found stays where it was.
// =====================================================================
function mapTools(){
    // ---- settings ----
    const EDGE_MARGIN = 8, TOP_OFFSET = 'auto';
    const POS_KEY = 'akToolsPos', LAYOUT_KEY = 'akToolsLayout', HIDDEN_KEY = 'akToolsHidden';
    // [selector, slot]  buttons = icon rows, sections = collapsible panels
    const PARTS = [
        ['.leaflet-control-analystLayer', 'buttons'],
        ['.leaflet-control-flyByToolbar', 'buttons'],
        ['.leaflet-control-hierarchy', 'sections'],
        ['.leaflet-control-layers-panel', 'sections'],
        ['.leaflet-control-legend', 'sections'],
        ['.leaflet-control-module-counter', 'head'],        // title bar, next to the layout switch
    ];
    // ------------------

    let box = null, hidden = localStorage.getItem(HIDDEN_KEY) === 'true';   // open unless closed (matches the default layout)

    function build(){
        box = document.createElement('div');
        box.className = 'ak-tools';
        box.innerHTML = `
          <div class="ak-ihead">
            <span>Map tools</span><span></span>
            <div class="ak-ibtns"><button type="button" data-act="layout" title="Stacked / side by side"><i class="fa fa-exchange"></i></button><button type="button" class="ak-nodrag" data-act="close" title="Close window"><i class="fa fa-times"></i></button></div>
          </div>
          <div class="ak-tbody"><div class="ak-tslot" data-slot="buttons"></div><div class="ak-tslot" data-slot="sections"></div>
            <div class="ak-tlayout"><button type="button" data-act="layoutcycle"></button><button type="button" data-act="layoutsave">Overwrite Layout</button></div></div>`;
        document.body.appendChild(box);

        const setLayout = h => {
            box.classList.toggle('ak-h', h);
            box.querySelector('[data-act="layout"]').classList.toggle('ak-on', h);
            localStorage.setItem(LAYOUT_KEY, h ? 'h' : 'v');
            requestAnimationFrame(clamp);
        };
        box.querySelector('[data-act="layout"]').addEventListener('click', () => setLayout(!box.classList.contains('ak-h')));
        box.querySelector('[data-act="compass"]')?.addEventListener('click', () => W.akCompass?.open());

        // base layer: the page just cycles layers (no on/off class); shade it when a non-default base is showing
        const syncBase = () => { const b = document.getElementById('baseLayer'), lc = pageSolarGain()?.layerControl;
            if (b && lc) b.classList.toggle('ak-on', (lc._currentBase || 0) !== 0); };
        box.addEventListener('click', () => setTimeout(syncBase, 0));
        setInterval(syncBase, 2000);   // restored preferences on load
        // ---- popovers ----
        // Hierarchy / Layers open on hover and close when the mouse leaves (header + list). Clicking the header pins it
        // open (highlighted) until clicked again. One popover at a time. All open / close goes through the page's toggles.
        const HOVER_SEL = '.leaflet-control-hierarchy, .leaflet-control-layers-panel, .leaflet-control-legend, .ak-rckey';
        const LEAVE_MS = 250;                                  // grace to cross the gap between header and list
        let internal = false;
        const toggleSec = sec => { internal = true; try { sec.querySelector(':scope > h4')?.click(); } finally { internal = false; } };
        const closeSec = sec => { if (!sec.classList.contains('collapsed')) toggleSec(sec); sec.classList.remove('ak-hoveropen', 'ak-pinned'); };
        function closeOthers(mine){
            for (const c of box.querySelectorAll('.info')) if (c !== mine) closeSec(c);
            const mc = box.querySelector('.leaflet-control-module-counter.expanded');
            if (mc && mc !== mine) mc.querySelector('.module-counter-close-btn')?.click();
        }
        box.addEventListener('click', e => {
            if (internal) return;
            const opener = e.target.closest('.info > h4, .module-counter-toggle');
            if (!opener) return;
            const mine = opener.closest('.leaflet-control');
            if (mine.matches('.info')) {
                if (mine.classList.contains('ak-hoveropen')) {          // open from hover: click pins it (don't toggle shut)
                    e.preventDefault(); e.stopImmediatePropagation();
                    mine.classList.remove('ak-hoveropen'); mine.classList.add('ak-pinned');
                    return;
                }
                if (mine.classList.contains('collapsed')) { closeOthers(mine); mine.classList.add('ak-pinned'); }   // page opens it
                else mine.classList.remove('ak-pinned');                                                       // page closes it
                return;
            }
            closeOthers(mine);                                        // module counter
        }, true);
        box.addEventListener('mouseover', e => {
            const sec = e.target.closest?.(HOVER_SEL);
            if (!sec || sec.contains(e.relatedTarget)) return;
            clearTimeout(sec._akLeave);
            if (!sec.classList.contains('collapsed')) return;          // already open (pinned or hover)
            // something is clicked open (a pinned list or the module counter): it wins, hovering doesn't open others
            if (box.querySelector('.info.ak-pinned, .leaflet-control-module-counter.expanded')) return;
            closeOthers(sec);
            toggleSec(sec);
            sec.classList.add('ak-hoveropen');
        });
        box.addEventListener('mouseout', e => {
            const sec = e.target.closest?.(HOVER_SEL);
            if (!sec || sec.contains(e.relatedTarget) || !sec.classList.contains('ak-hoveropen')) return;
            clearTimeout(sec._akLeave);
            sec._akLeave = setTimeout(() => { if (sec.classList.contains('ak-hoveropen') && !sec.matches(':hover')) closeSec(sec); }, LEAVE_MS);
        });

        const place = makePlacer(box, EDGE_MARGIN, TOP_OFFSET, false);
        // popovers open toward the screen centre: upward if the floater sits in the lower half, right-aligned in the right half
        const aim = () => { const r = box.getBoundingClientRect();
            box.classList.toggle('ak-up', r.top + r.height / 2 > innerHeight / 2);
            box.classList.toggle('ak-left', r.left + r.width / 2 > innerWidth / 2); };
        const clamp = () => { if (box.style.display !== 'none') { localStorage.setItem(POS_KEY, JSON.stringify(place(box.offsetLeft, box.offsetTop))); aim(); } };
        makeDraggable(box.querySelector('.ak-ihead'), box, place, clamp);
        addEventListener('resize', clamp);
        new ResizeObserver(clamp).observe(box);   // sections expanding

        let pos = null;
        try { pos = JSON.parse(localStorage.getItem(POS_KEY)); } catch (_) {}
        Object.assign(box.style, pos ? { left: pos.x + 'px', top: pos.y + 'px' } : { left: EDGE_MARGIN + 'px', top: '0px' });   // first run: top-left
        setLayout(localStorage.getItem(LAYOUT_KEY) === 'h');
        box.style.display = hidden ? 'none' : '';
    }

    // move any part that isn't in the floater yet (also picks up controls the page re-creates later)
    function adopt(){
        let found = 0;
        for (const [sel, slot] of PARTS) {
            const el = document.querySelector(sel);
            if (!el) continue;
            found++;
            if (box.contains(el)) continue;
            if (slot === 'head') { el.classList.add('ak-nodrag'); box.querySelector('.ak-ihead .ak-ibtns').insertBefore(el, box.querySelector('.ak-ihead [data-act="layout"]')); }   // (clicks don't drag the window)
            else box.querySelector(`[data-slot="${slot}"]`).appendChild(el);
        }
        // rotate button: in the FlyBy row, right after the magnet (they're alike)
        const track = box.querySelector('#flyByTrack');
        if (track && !box.querySelector('.btn[data-act="compass"]')) {
            const rb = document.createElement('button');
            rb.type = 'button'; rb.className = 'btn btn-default'; rb.dataset.act = 'compass'; rb.title = 'Rotate the map';
            rb.innerHTML = '<i class="fa fa-repeat fa-fw"></i>';
            rb.addEventListener('click', e => { e.preventDefault(); W.akCompass?.open(); });
            track.after(rb);
        }
        const secs = box.querySelector('[data-slot="sections"]');
        if (rcKey && secs.lastElementChild !== rcKey) secs.appendChild(rcKey);   // always last (below / next to Anomaly Key)
        hookLegend();
        return found;
    }

    // key rows (both keys): [swatch] name ............ count
    const escK = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
    const keyRow = (style, cls, name, count) =>
        `<div class="ak-krow"><i class="${cls}" style="${style}"></i><span class="ak-kname">${escK(name)}</span><span class="ak-rcn">${count ?? ''}</span></div>`;

    // Anomaly Key (the page's legend): renamed, rows rebuilt with counts each time it opens.
    // The page's rows are read once: <i style=colour> Name<br>
    let legendRows = null;
    function fillLegend(lg){
        const list = lg.querySelector('.legend-list');
        if (!list) return;
        if (!legendRows) {
            legendRows = [];
            for (const i of list.querySelectorAll('i')) {
                let name = '', n = i.nextSibling;
                while (n && n.nodeName !== 'BR' && n.nodeName !== 'I') { name += n.textContent; n = n.nextSibling; }
                legendRows.push({ style: i.getAttribute('style') || '', cls: i.className, name: name.trim() });
            }
        }
        // counts: unique anomalies per defect type name; modules with more than one anomaly for the multi-defect row
        const typeName = {};
        for (const o of document.getElementById('defectTypeFilter')?.options || []) if (!o.value.startsWith('status:')) typeName[o.value] = o.text.trim();
        const byName = new Map(); let multi = 0;
        for (const e of pageDefects()) {
            const n = typeName[e.defect.defectTypeId];
            if (n) { if (!byName.has(n)) byName.set(n, new Set()); byName.get(n).add(e.num); }
        }
        for (const m of Object.values(pageSolarGain()?.modules.dbIndex || {})) if (m.properties?.defects?.length > 1) multi++;
        list.innerHTML = legendRows.map(r => keyRow(r.style, r.cls, r.name,
            r.cls.includes('multi-defect') ? multi : (byName.get(r.name)?.size || 0))).join('');
    }
    function hookLegend(){
        const lg = box.querySelector('.leaflet-control-legend');
        if (!lg || lg._akHooked) return;
        lg._akHooked = true;
        const h = lg.querySelector(':scope > h4'); if (h) h.textContent = 'Key : Anomaly';
        new MutationObserver(() => { if (!lg.classList.contains('collapsed')) fillLegend(lg); })
            .observe(lg, { attributes: true, attributeFilter: ['class'] });
    }

    // Root Cause Key: our own section, same behaviour as the page's (hover / pin), built like the Anomaly Key.
    // Root causes used on this site, in the same colours as the leaf mode / root cause filter, with anomaly counts.
    let rcKey = null;
    function buildRcKey(){
        rcKey = document.createElement('div');
        rcKey.className = 'ak-rckey info leaflet-control collapsed';
        rcKey.innerHTML = '<h4>Key : Root Cause</h4><div class="ak-rckey-list" style="display: none;"></div>';
        const list = rcKey.querySelector('.ak-rckey-list');
        const fill = () => {
            const groups = new Map();   // cause -> anomaly numbers (a group counts once)
            for (const e of pageDefects()) {
                const n = causeName(e.defect.rootCauseId);
                if (!groups.has(n)) groups.set(n, new Set());
                groups.get(n).add(e.num || e.ll.toString());
            }
            const names = [...groups.keys()].sort((a, b) => a.localeCompare(b));
            const pal = causePalette(names);
            list.innerHTML = names.length
                ? '<div class="ak-knote" title="Root cause colours are spread apart per site, so they can differ between sites">(site specific)</div>'
                  + names.map(n => keyRow(`background:${pal[n]}`, '', n, groups.get(n).size)).join('')
                : '<span style="opacity:.6">No anomalies loaded</span>';
        };
        rcKey.querySelector('h4').addEventListener('click', () => {   // same toggle as the page's sections
            const open = rcKey.classList.contains('collapsed');
            if (open) fill();
            rcKey.classList.toggle('collapsed', !open);
            list.style.display = open ? 'block' : 'none';
        });
    }

    function setHidden(h){
        hidden = h;
        localStorage.setItem(HIDDEN_KEY, String(h));
        if (!box) return;
        if (h) akSlideOut(box, () => { box.style.display = 'none'; });   // slide out, then hide
        else { box.style.display = ''; akSlideIn(box); }
    }
    W.akTools = { toggle: () => setHidden(!hidden), isHidden: () => hidden };

    whenReady(() => {
        if (!document.querySelector(PARTS[0][0])) return false;
        build();
        buildRcKey();
        windowLayouts(box.querySelector('.ak-tlayout'));
        adopt();
        setInterval(adopt, 2000);   // late / re-created controls
        return true;
    }, 300, 60000);
}
mapTools();
paneToggles();
loadVeil();

// =====================================================================
// Loading veil: while the page fetches the site data (getDataForBounds: zone change, All Zones) the page is blurred with
//   a progress bar, and comes back as soon as that data has been taken in by the page (the electrical hierarchy keeps
//   loading in the background: it's only needed for the hierarchy views).
//   Shows a spinner: most of the wait is the server preparing the data, so there is no real progress to show.
// =====================================================================
function loadVeil(){
    const WATCH = /\/analystAutoMapV2\/getDataForBounds\.php/;
    const SHOW_AFTER_MS = 300;   // quick loads: no veil at all
    let job = null, veil = null, showTimer = null;

    function show(){
        showTimer = null; if (!job) return;
        if (!veil) {
            veil = document.createElement('div'); veil.className = 'ak-veil';
            veil.innerHTML = '<div class="ak-veil-box"><i class="ak-veil-spin"></i>Loading site data…</div>';
            document.body.appendChild(veil);
        }
        veil.classList.add('ak-on');
    }
    function hide(){ clearTimeout(showTimer); showTimer = null; veil?.classList.remove('ak-on'); }

    const XHR = W.XMLHttpRequest?.prototype; if (!XHR || XHR._akVeil) return; XHR._akVeil = true;
    const open = XHR.open, send = XHR.send;
    XHR.open = function(method, url){ this._akUrl = String(url || ''); return open.apply(this, arguments); };
    XHR.send = function(){
        if (WATCH.test(this._akUrl)) {
            const me = {}; job = me;
            if (!showTimer && !veil?.classList.contains('ak-on')) showTimer = setTimeout(show, SHOW_AFTER_MS);
            // loadend comes after the page's own load handler (which takes the data in); one frame later it's drawn
            this.addEventListener('loadend', () => requestAnimationFrame(() => requestAnimationFrame(() => {
                if (job !== me) return;   // a newer load took over
                job = null; hide();
            })));
        }
        return send.apply(this, arguments);
    };
}

// =====================================================================
// Layers panel: extra on / off switches at the bottom for every map pane the page doesn't let you toggle
//   (SolarGain table / defect panes, our own block / zone / order panes ...). Found at run time, so new panes
//   show up by themselves. Off = hidden (display: none), remembered in localStorage.
// =====================================================================
function paneToggles(){
    const KEY = 'akPaneOff', SKIP = new Set(['mapPane', 'tilePane', 'popupPane', 'tooltipPane', 'shadowPane', 'markerPane', 'overlayPane']);
    const NAMES = { akBlockPane: 'Block move marks', akZonePane: 'Zone outlines', akOrderPane: 'Anomaly order', sgDefectPane: 'Defects',
        sgTablePane: 'Tables', sgTablelinePane: 'TableLines', sgRegisterPane: 'TableRegister' };
    const USEFUL = ['sgTablePane', 'sgTablelinePane', 'sgRegisterPane', 'sgDefectPane', 'sgSelectionPane'];   // in this order
    let off; try { off = new Set(JSON.parse(localStorage.getItem(KEY) || '[]')); } catch (_) { off = new Set(); }
    const save = () => { try { localStorage.setItem(KEY, JSON.stringify([...off])); } catch (_) {} };
    const label = n => NAMES[n] || n.replace(/Pane$/, '').replace(/^(sg|ak)(?=[A-Z])/, '').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, c => c.toUpperCase());
    const panes = () => Object.entries(akMap?.getPanes?.() || {}).filter(([n]) => !SKIP.has(n));
    const apply = () => { for (const [n, el] of panes()) el.style.display = off.has(n) ? 'none' : ''; };
    function draw(){
        // inside the page's own layers list, under its layers (same row markup); re-added if the page redraws the list
        const host = document.querySelector('.leaflet-control-layers-panel .layers-list'); if (!host || !akMap) return;
        document.querySelectorAll('.ak-panes').forEach(s => { if (s.parentNode !== host) s.remove(); });
        let sec = host.querySelector('.ak-panes');
        if (!sec) {
            sec = document.createElement('div'); sec.className = 'ak-panes';
            sec.addEventListener('change', e => { const n = e.target.dataset.pane; if (!n) return; e.stopPropagation(); e.target.checked ? off.delete(n) : off.add(n); save(); apply(); });
            host.appendChild(sec);
        }
        const list = panes(), key = list.map(([n]) => n).join(',');
        if (sec.dataset.key !== key) {
            sec.dataset.key = key;
            const row = ([n]) => `<label class="layer-option" title="${n}"><input type="checkbox" data-pane="${n}"${off.has(n) ? '' : ' checked'}> <span>${label(n)}</span></label>`;
            const useful = USEFUL.map(n => list.find(([m]) => m === n)).filter(Boolean), extra = list.filter(([n]) => !USEFUL.includes(n));
            sec.innerHTML = (useful.length ? '<div class="ak-lgrp">Useful</div>' + useful.map(row).join('') : '')
                + (extra.length ? '<div class="ak-lgrp">Extra</div>' + extra.map(row).join('') : '');
        }
        if (!host.querySelector(':scope > .ak-lgrp')) host.insertAdjacentHTML('afterbegin', '<div class="ak-lgrp">Default</div>');   // the page's own layers
        if (sec !== host.lastElementChild) host.appendChild(sec);
        apply();
    }
    whenReady(() => { if (!akMap || !document.querySelector('.leaflet-control-layers-panel')) return false; draw(); setInterval(draw, 3000); return true; }, 300, 60000);
    // W: switch the last layer you switched (any box in the Layers list, page's or ours) again. Saved; until you
    // switch one, it's the first of the page's own layers.
    const LAST_KEY = 'akLastLayer', layerToast = makeToast('ak-toast-bottom', 1500);
    const boxKey = cb => cb.dataset.pane ? 'pane:' + cb.dataset.pane : cb.dataset.layerBasename ? 'layer:' + cb.dataset.layerBasename : null;
    document.addEventListener('change', e => {
        const cb = e.target; if (!cb.matches?.('.leaflet-control-layers-panel .layers-list input[type=checkbox]')) return;
        const k = boxKey(cb); if (k) try { localStorage.setItem(LAST_KEY, k); } catch (_) {}
    }, true);
    W.akLastLayer = () => {
        const list = document.querySelector('.leaflet-control-layers-panel .layers-list'); if (!list) return;
        let k = null; try { k = localStorage.getItem(LAST_KEY); } catch (_) {}
        const all = [...list.querySelectorAll('input[type=checkbox]')];
        const cb = all.find(c => boxKey(c) === k) || all.find(c => !c.closest('.ak-panes'));   // default: the page's first layer
        if (!cb) return;
        cb.click();   // same as clicking it: the page / our handler does the switching
        layerToast(`${cb.closest('label')?.textContent.trim() || 'Layer'}: ${cb.checked ? 'on' : 'off'}`);
    };
}

// both the anomaly panel and Map tools wide: they're nearly the same height, so the panel is stretched to match exactly
// (only ever made taller, by the few px it's short)
function matchPanelHeight(){
    const MAX_STRETCH = 40;   // px: bigger differences are real layout differences, leave them
    whenReady(() => {
        const panel = document.querySelector('.ak-panel'), tools = document.querySelector('.ak-tools');
        if (!panel || !tools) return false;
        const fit = () => {
            panel.style.minHeight = '';
            const both = panel.classList.contains('ak-h') && tools.classList.contains('ak-h') && tools.offsetHeight;
            const d = both ? tools.offsetHeight - panel.offsetHeight : 0;
            if (d > 0 && d <= MAX_STRETCH) panel.style.minHeight = tools.offsetHeight + 'px';
        };
        const ro = new ResizeObserver(() => requestAnimationFrame(fit));
        ro.observe(tools);
        new MutationObserver(fit).observe(panel, { attributes: true, attributeFilter: ['class'] });
        new MutationObserver(fit).observe(tools, { attributes: true, attributeFilter: ['class', 'style'] });
        fit();
        return true;
    }, 500, 60000);
}
matchPanelHeight();


// =====================================================================
// QA window (tick button on the panel): a floater holding a grid. The grid is drawn from a model, so rows / columns
// can later be added, hidden, collapsed or grown without touching the DOM code:
//   model = { cols: [{ id, label, hidden? }], rows: [{ id, label, hidden?, cells: { colId: text | { text, cls, title } } }] }
// Console / later features: akQA.setModel(model), akQA.model(), akQA.render()
// =====================================================================
function qaWindow(){
    // ---- settings ----
    const EDGE_MARGIN = 8, TOP_OFFSET = 'auto';
    const POS_KEY = 'akQAPos', HIDDEN_KEY = 'akQAHidden', WIDTH_KEY = 'akQAW';
    let COL_W = 84, ROWHEAD_W = 87;     // px per anomaly column / row-label column (narrower in shorthand mode)
    const COL_W_LONG = 84, ROWHEAD_LONG = 87, COL_W_SHORT = 42, ROWHEAD_SHORT = 56;   // 12px text
    const GRID_PAD = 8 + 2;             // grid's right padding (no left padding: nothing shows beside the row labels), plus borders
    const PEEK = 14;                    // px of the previous / next anomaly shown at each edge
    const SORT_W = 27;                  // sort-button column (left of the row labels): square, one row high
    const DEFAULT_W = SORT_W + ROWHEAD_W + 6 * COL_W + GRID_PAD + 4, MIN_W = SORT_W + ROWHEAD_W + COL_W + 2 * PEEK + GRID_PAD + 4;   // min: one long-hand column (= two in shorthand); COL_W is the long width here
    // ------------------

    // grid: one column per anomaly number on the site (from the page's data), rows a-f, cells empty for now
    let model = {
        cols: [],
        rows: [['a', 'Defect Type', 'Type'], ['b', 'Root Cause', 'RC'], ['c', 'Peak Temp', 'Peak'], ['d', 'Ref Temp', 'Ref'], ['e', 'Gradient', 'Grad'], ['f', 'Irradiance', 'EC'],
               ['g', 'Age', 'Age'],   // last modified (or created) time
               ['h', 'Modified By', 'By'],   // user id of that change; "(you)" for the signed-in user
               ['i', 'Ref Box Size', 'RefS'],   // reference measure box on the thermal image: w x h px (None = no box)
               ['j', 'Box Size (Avg)', 'BoxS'],   // regular (snip) boxes on the thermal image: average w x h px
               ['k', 'Box Count Diff', 'BoxDiff'],   // AutoMap modules in the group - thermal regular boxes (0 = good)
               ['l', 'Reference box distance', 'RefDist'],   // px from the ref box centre to the regular boxes' average centre (thermal)
               ['m', 'Snip To Screen Centre Distance', 'SnipDist'],   // px from the ref / boxes midpoint to the image centre (thermal)
              ]
            .map(([id, label, short]) => ({ id, label, short, cells: {} })),
    };
    // rows in the order last dragged into (any rows not in the saved list keep their place at the end)
    const ROW_ORDER_KEY = 'akQARowOrder';
    try { const ord = JSON.parse(localStorage.getItem(ROW_ORDER_KEY) || '[]'), at = id => { const i = ord.indexOf(id); return i < 0 ? 1e9 : i; };
        model.rows.sort((x, y) => at(x.id) - at(y.id)); } catch (_) {}
    let box = null, hidden = localStorage.getItem(HIDDEN_KEY) === 'true';   // open unless closed (matches the default layout)
    let offset = 0;   // first column shown (the mouse wheel moves it)
    let focusId = null;   // anomaly number of the focused / last focused anomaly: its column is outlined
    let keepPlace = null;  // anomaly opened by clicking its number: keep its column where it is
    const esc = s => String(s ?? '').replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);

    // columns from the site's anomalies (unique anomaly numbers, ascending); rebuilt when the set changes
    let colSig = '';
    function loadCols(){
        const nums = [...new Set(pageDefects().map(e => +e.num).filter(Number.isFinite))].sort((a, b) => a - b);
        const sig = nums.join(',');
        if (sig === colSig) return false;
        colSig = sig;
        const old = new Map(model.cols.map(c => [c.id, c]));
        model.cols = nums.map(n => old.get(String(n)) || { id: String(n), label: String(n) });   // keep per-column state
        return true;
    }


    // per column: in another zone than the selected one? left out by the filters? (dimmed, or hidden by the title buttons)
    let hideFilt = localStorage.getItem('akQAHideFilt') === 'true';
    let sortSel = new Set(); try { sortSel = new Set(JSON.parse(localStorage.getItem('akQASort')) || []); } catch (_) {}   // rows picked in the sort column
    let sortDesc = new Set(); try { sortDesc = new Set(JSON.parse(localStorage.getItem('akQASortDesc')) || []); } catch (_) {}   // of those, the reversed ones
    let heatMode =localStorage.getItem('akQAHeat') === 'true';      // colour numbers per row (cyan -> green)
    let flagMode = +localStorage.getItem('akQAFlagMode') || (localStorage.getItem('akQAErrsOnly') === 'true' ? 1 : 0);   // ! button: 0 all, 1 errors, 2 errors + warnings
    let errNums = new Set(), warnNums = new Set(), okNums = new Set(), okErrNums = new Set(), okWarnNums = new Set();   // anomaly numbers: open error / warning / marked okay (from an error / a warning)
    const OK_KEY = 'akQAOk:' + FRAME.survey;   // cells marked okay (click), per survey: "num|row|value" (a changed value is checked again)
    let okSet = new Set(); try { okSet = new Set(JSON.parse(localStorage.getItem(OK_KEY)) || []); } catch (_) {}
    const okKey = (num, rid, c) => `${num}|${rid}|${c.full ?? c.text}`;
    let flags = new Map(), flagsAt = 0;
    let rowsSig = '';
    function colFlags(){
        if (flagsAt && Date.now() - flagsAt < 500) return flags;
        const zoneSel = document.getElementById('selectedZone')?.value;
        const zone = zoneSel && zoneSel !== '-1' ? (document.getElementById('zoneId')?.textContent || '').trim() : '';
        const filt = !!W.akFilter?.active();
        const f = new Map();   // num -> { other, out, d }  (a group counts as in the zone / matching if any of its modules is)
        const all = pageDefects();
        for (const e of all) {
            const x = f.get(e.num) || { other: true, out: true, d: e.defect };
            if (!zone || !e.zone || e.zone === zone) x.other = false;
            if (!filt || W.akFilter.match(e.defect)) x.out = false;
            if ((+e.defect.defectNumSubRef || 0) < (+x.d.defectNumSubRef || 0)) x.d = e.defect;   // group: its first module
            f.set(e.num, x);
        }
        // rows are only worked out again when something they show changed (data, zone, filters, settings) or a refresh was
        // asked for (flagsAt = 0): on All Zones that's thousands of anomalies, too much to redo every second
        const forced = flagsAt === 0;
        flags = f; flagsAt = Date.now();
        let sig = [all.length, zone, filt, shortMode, thinFilm, sdOn, okSet.size, flagMode].join('|');
        for (const [k, v] of f) { const d = v.d; sig += `,${k}${v.other ? 'z' : ''}${v.out ? 'f' : ''}:${d.defectTypeId}/${d.rootCauseId}/${d.peakTemp}/${d.refTemp}/${d.ec}/${d.modifiedDate}/${d.modifiedBy}`; }
        if (forced || sig !== rowsSig) {
            rowsSig = sig;
            try { fillRows(f, all); } catch (e) { console.warn('[ak] List Check: rows failed', e); }   // the list still draws with what it has
        }
        return f;
    }



    // ---- shorthand (the ab button): long names -> the team's shorthand; hover a cell for the full name ----
    const SHORTHAND = {
        'Hot Spot': 'HS', 'Multiple Hot Cells': 'MHC', 'Heated Substring': 'HSS', 'Heated Substring x2': 'HSSx2', 'Heated Substring * 2': 'HSSx2',
        'Heated Junction Box': 'HJB', 'Heated Module': 'HM', 'Heated Modules': 'HM', 'Missing Module': 'MM', 'Missing Modules': 'MM',
        'Root Cause': 'RC', 'Arboreal Shading': 'Arb', 'Permanent Shading': 'Perm', 'Inter-Row Shading': 'IRS',
        'Potential-Induced Degradation': 'PID', 'Last Known Reference': 'LKR', 'Electrical Hierarchy': 'EH', 'Overview Flight': 'OV',
        'Visual Footage': 'RGB', 'Ground Sampling Distance': 'GSD', 'SolarGain': 'SG', 'Client Layout Drawing': 'CAD', 'Double Analysis': 'DA',
        'Combiner Box': 'CB', 'Inverter': 'INV', 'Junction Box': 'JB', 'Non-Identifiable Cause': 'NIC',
        'Delamination': 'Delam', 'Damaged Module': 'Dmg', 'Damaged Modules': 'Dmg', 'Visual': 'VIS',   // "String - X" -> "Str-" + X's shorthand (shortName)
        'Combiner Box-Level Anomaly': 'CB Anomaly', 'Combiner box-level anomaly': 'CB Anomaly', 'Inverter-Level Anomaly': 'INV Anomaly',
        'Inverter-level anomaly': 'INV Anomaly', 'String-Level Anomaly': 'String Anomaly', 'String-level Anomaly': 'String Anomaly',
        'Missing By Design': 'MBD', 'Unknown': 'Unk', 'Visual Anomaly': 'VIS', 'Tracker Failure': 'Tracker', 'Soiling': 'Soil',
        'Edge of Frame Potential PID': 'Edge PID', 'Spotty Patterned Potential PID': 'Spotty PID', 'Three-Pronged Potential PID': 'Three-Pronged PID',
    };
    const SHORT_LC = Object.fromEntries(Object.entries(SHORTHAND).map(([k, v]) => [k.toLowerCase(), v]));   // match regardless of case
    const shortName = s => { const t = String(s || '').trim(), m = t.match(/^String\s*-\s*(.+)$/i);
        return SHORT_LC[t.toLowerCase()] || (m ? 'Str-' + shortName(m[1]) : s); };   // String - Damaged Module -> Str-Dmg
    let shortMode = localStorage.getItem('akQAShort') === 'true';
    // collapsed rows (click a row label); saved
    let visRows = +localStorage.getItem('akQARows') || 6;   // rows shown before the list scrolls (bottom drag bar)
    const ROW_H = 27;   // starting guess for a normal row's height; measured after each draw
    let rowH = ROW_H, rowsCollapsed = 0, runsCollapsed = 0;
    let collapsed = new Set(); try { collapsed = new Set(JSON.parse(localStorage.getItem('akQACollapsed')) || []); } catch (_) {}
    // ---- QA rules ----
    // test(values) -> the row ids to flag, or nothing if the anomaly passes. values: { type, cause, peak, ref, grad, ec }
    // (rows: a type, b cause, c peak, d ref, e gradient, f irradiance)
    const has = x => !isNaN(x);
    // thin film sites (TF button, saved per survey): Hot Spot / MHC minimum gradient is 3 instead of 4
    const TF_KEY = 'akQAThinFilm:' + FRAME.survey;
    let thinFilm = localStorage.getItem(TF_KEY) === 'true';
    let sdOn = localStorage.getItem('akQASD') !== 'false';   // SD button: outlier warnings (on by default)
    const hsMin = () => thinFilm ? 3 : 4;
    const QA_RULES = [
        { msg: 'No reference box (only Visual / Missing Module go without one)',
          test: v => v.type && !/visual|missing module/i.test(v.type) && !v.refBox && ['i'] },
        { get msg(){ return `Hot Spot / Multiple Hot Cells: gradient under ${hsMin()}${thinFilm ? ' (thin film)' : ''}`; },
          test: v => (v.type === 'Hot Spot' || v.type === 'Multiple Hot Cells') && has(v.grad) && v.grad < hsMin() && ['e'] },
        { msg: 'Heated Junction Box: gradient under 7',
          test: v => v.type === 'Heated Junction Box' && has(v.grad) && v.grad < 7 && ['e'] },
        { msg: 'Missing Module / Tracker / Visual: peak and ref should be 0',
          test: v => ['Missing Module', 'Tracker', 'Visual'].includes(v.type)
              && [has(v.peak) && v.peak !== 0 && 'c', has(v.ref) && v.ref !== 0 && 'd'].filter(Boolean) },
    ];
    // rows filled from each anomaly's record: a = defect type, b = root cause, in the same colours as the map / filters
    // RGB-only survey: the anomaly panel has no thermal preview, or no anomaly on the site has a thermal image / temperature
    const qaRgbOnly = all => {
        const form = document.querySelector('.leaflet-control-anomalyForm');
        if (form && !form.querySelector('img.thermalPreview') && form.querySelector('img.rgbPreview')) return true;
        return all.length > 0 && !all.some(e => e.defect.thermoImagePath || parseFloat(e.defect.peakTemp));
    };
    function fillRows(f, all){
        // RGB-only survey (UHD: no thermal image): only Type, Root Cause, Age and Modified By make sense; the rest are hidden and skipped
        const rgbOnly = qaRgbOnly(all);
        for (const r of model.rows) r.hidden = rgbOnly && !['a', 'b', 'g', 'h'].includes(r.id);
        const typeName = {};
        for (const o of document.getElementById('defectTypeFilter')?.options || []) if (!o.value.startsWith('status:')) typeName[o.value] = o.text.trim();
        const pal = causePalette(all.map(e => causeName(e.defect.rootCauseId)));
        const tint = c => c ? `background: color-mix(in srgb, ${c} 45%, var(--field));` : '';
        const ERR_COLOUR = '#FF0000', WARN_COLOUR = '#FFA000', OK_COLOUR = '#00FF00';   // reserved, vivid in light and dark; never used by the heat colours
        const solid = c => `background: ${c} !important; color: #000 !important;`;
        // Modified By: who made the change Age shows (modifiedBy if the modified time is the later one, else createdBy)
        const byCell = (d, me) => {
            const mod = /^\d{4}/.test(d.modifiedDate || '') && !/^0000/.test(d.modifiedDate) && String(d.modifiedDate) >= String(d.createdDate || '');
            const id = String((mod && d.modifiedBy) || d.createdBy || '');
            if (!id) return { text: '', cls: 'ak-qanum' };
            const you = me && id === me;
            return { text: you ? (shortMode ? 'You' : `${id} (you)`) : id, full: you ? `${id} (you)` : id, cls: 'ak-qanum' };
        };
        // Age: the later of modified / created ("YYYY-MM-DD HH:MM:SS"). DD/MM/YY (HH:MM); shorthand: HH:MM today, else DD/MM
        const ageCell = d => {
            const t = [d.modifiedDate, d.createdDate].filter(s => /^\d{4}-\d\d-\d\d/.test(s || '') && !/^0000/.test(s)).sort().pop();
            if (!t) return { text: '', cls: 'ak-qanum' };
            const [, Y, M, D, h = '00', m = '00'] = t.match(/^\d\d(\d\d)-(\d\d)-(\d\d)(?:[ T](\d\d):(\d\d))?/);
            const now = new Date(), today = String(now.getFullYear()).slice(2) === Y && +M === now.getMonth() + 1 && +D === now.getDate();
            const full = `${D}/${M}/${Y} (${h}:${m})`;
            return { text: shortMode ? (today ? `${h}:${m}` : `${D}/${M}`) : full, full, sort: t, cls: 'ak-qanum' };
        };
        const row = id => model.rows.find(r => r.id === id);
        const [ra, rb, rc, rd, re, rf, rg, rh, ri, rj, rk, rl, rm] = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k', 'l', 'm'].map(row);
        const groupN = new Map(); for (const e of all) groupN.set(e.num, (groupN.get(e.num) || 0) + 1);   // modules per anomaly number
        const num_ = (v, dp) => { const x = parseFloat(v); return { text: Number.isFinite(x) ? x.toFixed(dp) : '', cls: 'ak-qanum' }; };   // plain number, right aligned
        ra.cells = {}; rb.cells = {}; rc.cells = {}; rd.cells = {}; re.cells = {}; rf.cells = {}; rg.cells = {}; rh.cells = {}; ri.cells = {}; rj.cells = {}; rk.cells = {}; rl.cells = {}; rm.cells = {}; const me = meId();
        const errs = new Set();
        // every cell is worked out on its own: if one throws (odd / missing data), only that cell shows "?" (reason on
        // hover, details in the console) and the rest carry on. A row that takes over ROW_BUDGET_MS in total this pass
        // is skipped for the remaining anomalies ("?": too slow), so one bad calculation can't freeze the page.
        const ROW_BUDGET_MS = 250, rowMs = {}, rowOff = new Set();
        const badCell = msg => ({ text: '?', title: msg, cls: 'ak-qanum' });
        const guard = (r, num, fn) => {
            if (r.hidden) return;   // row not shown (RGB-only survey): not worked out
            if (rowOff.has(r.id)) { r.cells[num] = badCell('Skipped: this row took too long to work out'); return; }
            const t0 = performance.now();
            try { const c = fn(); if (c) r.cells[num] = c; }
            catch (e) { r.cells[num] = badCell('Couldn\'t work this out: ' + (e?.message || e)); console.warn('[ak] List Check:', r.label, 'anomaly', num, e); }
            if ((rowMs[r.id] = (rowMs[r.id] || 0) + performance.now() - t0) > ROW_BUDGET_MS) rowOff.add(r.id);
        };
        const tryOr = (fn, dflt) => { try { return fn(); } catch (e) { console.warn('[ak] List Check:', e); return dflt; } };
        // BoxDiff for string root causes: the most common diff among them (ties: the smaller)
        const isStr = name => /^\s*string\b/i.test(name || '');
        const strMode = rgbOnly ? null : tryOr(() => {
            const n = new Map();
            for (const [num, { d }] of f) if (isStr(causeName(d.rootCauseId))) { const v = (groupN.get(num) || 1) - thermalBoxes(d).regular.length; n.set(v, (n.get(v) || 0) + 1); }
            let best = null; for (const [v, c] of n) if (best === null || c > n.get(best) || (c === n.get(best) && v < best)) best = v;
            return best;
        }, null);
        for (const [num, { d }] of f) {
            const tn = tryOr(() => typeName[d.defectTypeId] || (d.defectTypeId ? 'Type ' + d.defectTypeId : ''), '');
            guard(ra, num, () => ({ text: shortMode ? shortName(tn) : tn, full: tn, style: tint(DEFECT_TYPE_COLOURS[d.defectTypeId]), cls: 'ak-qatxt' }));
            const cn = tryOr(() => causeName(d.rootCauseId), '');
            guard(rb, num, () => ({ text: shortMode ? shortName(cn) : cn, full: cn, style: tint(pal[cn]), cls: 'ak-qatxt' }));
            // temperatures (°C) / gradient = peak - ref (the recorded deltaTm) / irradiance Ec (W/m²)
            guard(rc, num, () => num_(d.peakTemp, 1));
            guard(rd, num, () => num_(d.refTemp, 1));
            guard(re, num, () => num_(d.deltaTm ?? (parseFloat(d.peakTemp) - parseFloat(d.refTemp)), 1));
            guard(rf, num, () => num_(d.ec, 0));
            guard(rg, num, () => ageCell(d));
            guard(rh, num, () => byCell(d, me));
            // box sizes: cell = area (px), hover = width x height; None sorts before 0
            const tb = rgbOnly ? { regular: [], ref: null } : tryOr(() => thermalBoxes(d), { regular: [], ref: null }), rb_ = tb.ref;
            guard(ri, num, () => rb_ ? { text: String(rb_.area), full: `${rb_.w}w*${rb_.h}h`, sort: String(rb_.area), cls: 'ak-qanum' } : { text: 'None', sort: '-1', cls: 'ak-qanum' });
            guard(rj, num, () => { const rg_ = tb.regular, n_ = rg_.length, avg = k => Math.round(rg_.reduce((s, b) => s + b[k], 0) / n_);
                return !n_ ? { text: 'None', sort: '-1', cls: 'ak-qanum' } : { text: String(avg('area')), full: `${avg('w')}w*${avg('h')}h`, sort: String(avg('area')), cls: 'ak-qanum' }; });
            // RefDist: ref box centre to the nearest regular box centre. SnipDist: regular boxes' average centre to the image centre (px)
            const sg = rgbOnly ? null : tryOr(() => snipGeom(d), null), R = Math.round, none = () => ({ text: 'None', sort: '-1', cls: 'ak-qanum' });
            guard(rl, num, () => sg && sg.refDist !== null ? { text: String(R(sg.refDist)), full: `${R(sg.refDist)}px (ref ${R(sg.ref.x)},${R(sg.ref.y)} to box ${R(sg.near.x)},${R(sg.near.y)})`, sort: String(R(sg.refDist)), cls: 'ak-qanum' } : none());
            guard(rm, num, () => sg && sg.dist !== null ? { text: String(R(sg.dist)), full: `${R(sg.dist)}px (boxes ${R(sg.reg.x)},${R(sg.reg.y)} to centre ${sg.centre.x},${sg.centre.y})`, sort: String(R(sg.dist)), cls: 'ak-qanum' } : none());
            // box count diff: AutoMap modules in the group - thermal regular boxes.
            //   String root causes (String, String - NIC ...): whole strings, one fixed size per site, so the diff should
            //   match the other strings: anything other than the strings' most common diff (mode) is a warning.
            //   Everything else: 0 good, negative error, positive warning.
            guard(rk, num, () => { const ca = groupN.get(num) || 1, ct = tb.regular.length, diff = ca - ct;
                const c = { text: String(diff), full: `${diff ? 'Mismatch' : 'Match'}: Automap=${ca}, Thermal=${ct}`, cls: 'ak-qanum' };
                if (isStr(cn)) {
                    if (strMode !== null && diff !== strMode) { c.warn = true; c.style = solid(WARN_COLOUR); c.title = `String: diff ${diff}, most strings are ${strMode} (Automap=${ca}, Thermal=${ct})`; }
                    else c.full = `String (usual diff ${strMode}): Automap=${ca}, Thermal=${ct}`;
                }
                else if (diff < 0) { c.err = true; c.style = solid(ERR_COLOUR); c.title = `More thermal boxes than modules in the group (Automap=${ca}, Thermal=${ct})`; }
                else if (diff > 0) { c.warn = true; c.style = solid(WARN_COLOUR); c.title = `Fewer thermal boxes than modules in the group (Automap=${ca}, Thermal=${ct})`; }
                return c; });
            // QA rules: flag the cells that break one (red; the reason is the cell's tooltip). Each rule on its own too.
            const v = { type: tn, cause: cn, peak: parseFloat(d.peakTemp), ref: parseFloat(d.refTemp),
                grad: parseFloat(d.deltaTm ?? (parseFloat(d.peakTemp) - parseFloat(d.refTemp))), ec: parseFloat(d.ec), refBox: rb_ };
            for (const rule of QA_RULES) {
                const bad = tryOr(() => rule.test(v), null);
                if (!bad) continue;
                for (const rid of bad) {
                    const c = row(rid)?.cells[num];
                    if (!c) continue;
                    c.err = true; errs.add(num);
                    c.style = solid(ERR_COLOUR);   // red, in the same style as the type / cause colours
                    c.title = (c.title ? c.title + '\n' : '') + tryOr(() => rule.msg, 'QA rule');
                }
            }
        }
        // outliers: for each numeric row, min / max / avg / SD over the anomalies in the list (this zone, not filtered
        // out); a value more than OUTLIER_SIGMA SDs from the average is a warning (unless already red / yellow)
        const OUTLIER_SIGMA = 3, OUTLIER_MIN_N = 5;
        const numOf = (rid, c) => {
            if (rid === 'g') { const t = Date.parse(String(c.sort || '').replace(' ', 'T')); return Number.isFinite(t) ? t : null; }   // Age: by time
            const t = c.sort ?? c.text, n = parseFloat(t); return t !== '' && t !== '-1' && Number.isFinite(n) ? n : null;
        };
        const fmt = (rid, v) => rid === 'g' ? new Date(v).toLocaleString('en-GB', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' }) : (Math.round(v * 100) / 100).toString();
        for (const r of [rc, rd, re, rf, rg, ri, rj, rl, rm]) try {   // one row's stats failing doesn't stop the others
            const vals = [];
            for (const [num, x] of f) { if (x.other || x.out) continue; const c = r.cells[num]; const v = c && numOf(r.id, c); if (v !== null && v !== undefined) vals.push([num, v]); }
            r.stats = null;
            if (vals.length < OUTLIER_MIN_N) continue;
            const ns = vals.map(v => v[1]), avg = ns.reduce((a, b) => a + b, 0) / ns.length;
            const sd = Math.sqrt(ns.reduce((a, b) => a + (b - avg) ** 2, 0) / ns.length);
            r.stats = { min: Math.min(...ns), max: Math.max(...ns), avg, sd, fmt: v => fmt(r.id, v) };
            if (!sd) continue;
            for (const [num, v] of vals) {
                const z = (v - avg) / sd, c = r.cells[num];
                if (!sdOn || r.id === 'g' || Math.abs(z) <= OUTLIER_SIGMA || c.err || c.warn) continue;   // SD button off: stats only, no warnings. Age (admin) never warns; By has no stats
                c.warn = true; c.style = solid(WARN_COLOUR);
                c.title = (c.title ? c.title + '\n' : '') + `Outlier: ${Math.abs(z).toFixed(1)} SD ${z > 0 ? 'above' : 'below'} the average (${fmt(r.id, avg)})`;
            }
        } catch (e) { r.stats = null; console.warn('[ak] List Check stats:', r.label, e); }
        // marked okay (click a red / amber cell): green, no longer an error / warning. Tooltip: action, then the reason
        const eN = new Set(), wN = new Set(), oeN = new Set(), owN = new Set();
        for (const r of model.rows) for (const [num, c] of Object.entries(r.cells || {})) {
            if (!c || !(c.err || c.warn)) continue;
            const reason = c.title || '';
            c.flag = true;
            if (okSet.has(okKey(num, r.id, c))) { c.okFrom = c.err ? 'err' : 'warn'; (c.err ? oeN : owN).add(num); c.err = c.warn = false; c.ok = true; c.style = solid(OK_COLOUR); c.title = 'Marked okay : click to undo\n' + reason; }
            else { c.title = 'Click to mark as okay\n' + reason; (c.err ? eN : wN).add(num); }
        }
        errNums = eN; warnNums = wN; okErrNums = oeN; okWarnNums = owN; okNums = new Set([...oeN, ...owN]);
    }
    const colOther = c => !!colFlags().get(c.id)?.other, colOut = c => !!colFlags().get(c.id)?.out;
    // ! button modes: 0 all, 1 errors, 2 errors + warnings. Open flags of the mode keep an anomaly in the list; ones
    // whose flags (of the mode) were all marked okay stay too, greyed (in case of a misclick). Q / E skip the greyed ones.
    const flagOpen = id => errNums.has(id) || (flagMode === 2 && warnNums.has(id));
    const flagOk = id => okErrNums.has(id) || (flagMode === 2 && okWarnNums.has(id));
    const okOnly = c => flagMode && !flagOpen(c.id) && flagOk(c.id);
    // does a cell count in the current mode? (open, or marked okay from that kind)
    const cellInMode = c => !!c && (c.err || (flagMode === 2 && c.warn) || (c.ok && (c.okFrom === 'err' || flagMode === 2)));
    // the columns in play: not hidden, and not removed by the title buttons
    // the page only loads the current zone's anomalies, so other zones are left out entirely (they'd be incomplete)
    const visCols = () => sortCols(model.cols.filter(c => !c.hidden && !colOther(c) && !(hideFilt && colOut(c)) && !(flagMode && !(colFlags(), flagOpen(c.id) || flagOk(c.id)))));
    // sort column: columns ordered by the selected rows' values, in click order (1st = main key, 2nd breaks ties ...).
    // Natural order: numbers by value, then text 0-9 before a-z, case-insensitive; empty cells last; ties keep anomaly order.
    const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
    const sortVal = (row, id) => { const v = row?.cells?.[id]; const t = v && typeof v === 'object' ? (v.sort ?? v.full ?? v.text) : v; return t == null ? '' : String(t).trim(); };
    const isNum = s => /^-?\d+(\.\d+)?$/.test(s);
    function natCmp(a, b){
        if (a === b) return 0;
        if (a === '') return 1; if (b === '') return -1;
        if (isNum(a) && isNum(b)) return parseFloat(a) - parseFloat(b);
        if (isNum(a)) return -1; if (isNum(b)) return 1;
        return collator.compare(a, b);
    }
    function sortCols(cols){
        if (!sortSel.size) return cols;
        const keys = [...sortSel].map(id => model.rows.find(r => r.id === id)).filter(Boolean);
        return cols.map((c, i) => ({ c, i })).sort((x, y) => {
            if (x.c.ph || y.c.ph) return (x.c.ph ? 1 : 0) - (y.c.ph ? 1 : 0) || x.i - y.i;
            for (const r of keys) {
                const a = sortVal(r, x.c.id), b = sortVal(r, y.c.id);
                if (a === '' || b === '') { if (a !== b) return a === '' ? 1 : -1; continue; }   // empty cells last either way
                const d = natCmp(a, b); if (d) return sortDesc.has(r.id) ? -d : d;
            }
            return x.i - y.i;
        }).map(x => x.c);
    }
    // how many columns the window's width holds, starting at `offset`: past the end = empty placeholder columns
    const fitCount = () => Math.max(1, Math.floor((box.querySelector('.ak-qagrid').clientWidth - GRID_PAD - SORT_W - ROWHEAD_W - 2 * PEEK) / COL_W));   // full columns between the peeks
    function fitCols(cols, lead = 0, trail = 0){   // lead / trail: extra columns kept while they slide out (left / right)
        const n = fitCount();
        // scroll range: one empty column before the first anomaly, up to the last anomaly sitting 2nd (empty columns
        // after it), so the focused one can always be 2nd and the empty columns show "nothing more this way"
        offset = Math.max(0, Math.min(offset, Math.max(0, cols.length - 1)));   // focused = first full column
        const out = [];
        for (let i = offset - 1 - lead; i <= offset + n + 1 + trail; i++)   // +1: one spare on the right so none vanish in view   // one before (peeking) ... one after (peeking / fading)
            out.push(i >= 0 && i < cols.length ? cols[i] : { id: '_ph' + i, label: '', ph: true });
        return out;
    }

    function render(lead = 0, trail = 0){
        if (!box) return;
        const cols = fitCols(visCols(), lead, trail), rows = model.rows.filter(r => !r.hidden);
        // classes per column: placeholder, and the focused anomaly's column (outlined)
        const ccls = c => [c.ph && 'ak-qaph', c.id === focusId && 'ak-qacur', !c.ph && (colOut(c) || okOnly(c)) && 'ak-qadim'].filter(Boolean).join(' ');
        const hcls = c => [ccls(c), !c.ph && (errNums.has(c.id) ? 'ak-qaerrcol' : warnNums.has(c.id) ? 'ak-qawarncol' : '')].filter(Boolean).join(' ');   // header: red = open error, amber = open warning, plain = nothing open (all marked okay = plain too)
        // heat colours (button): per row min..max over the anomalies left in the list (not filtered / greyed), green (low) -> violet (high)
        const num = v => { const t = v && typeof v === 'object' ? v.text : v; const n = parseFloat(t); return t !== '' && t != null && isFinite(n) && /^\s*-?[\d.]+/.test(String(t)) ? n : null; };
        const ranges = new Map();
        const shownIds = heatMode ? visCols().filter(c => !c.ph && !colOut(c)).map(c => c.id) : [];   // every column in the list, minus filtered-out / greyed ones (scroll doesn't change it)
        if (heatMode) for (const r of rows) {
            const ns = shownIds.map(id => num(r.cells?.[id])).filter(n => n !== null);
            if (ns.length) ranges.set(r.id, [Math.min(...ns), Math.max(...ns)]);
        }
        const heat = (v, r) => {
            const rg = ranges.get(r.id), n = num(v); if (!rg || n === null) return '';
            const t = rg[1] > rg[0] ? (n - rg[0]) / (rg[1] - rg[0]) : 0.5;
            // cool gradient green (low) -> teal -> blue -> violet (high), clear of the error red / warning yellow; tinted over the cell colour
            const S = [[65, 184, 131], [47, 174, 156], [35, 162, 176], [43, 143, 192], [58, 120, 196], [76, 96, 188], [91, 74, 174]];
            const p = t * (S.length - 1), i = Math.min(S.length - 2, Math.floor(p)), f = p - i;
            const [cr, cg, cb] = S[i].map((a, k) => Math.round(a + (S[i + 1][k] - a) * f));
            return `background: color-mix(in srgb, rgb(${cr} ${cg} ${cb}) 55%, var(--btn)) !important;`;
        };
        // sort keys that change nothing (every group of anomalies tied on the keys before it has one value here): grey
        const sortIdle = new Set();
        if (sortSel.size > 1) {
            const pool = visCols().filter(c => !c.ph);
            const keyRows = [...sortSel].map(id => model.rows.find(r => r.id === id)).filter(Boolean);
            keyRows.forEach((kr, k) => {
                if (!k) return;   // the 1st key always sorts
                const groups = new Map();
                for (const c of pool) {
                    const g = keyRows.slice(0, k).map(r => sortVal(r, c.id)).join('\u0001');
                    (groups.get(g) || groups.set(g, new Set()).get(g)).add(sortVal(kr, c.id));
                }
                if (![...groups.values()].some(s => s.size > 1)) sortIdle.add(kr.id);
            });
        }
        const cell = (v, c, r) => {
            const o = v && typeof v === 'object' ? v : { text: v };
            const cls = [o.cls, ccls(c), o.err && 'ak-qaerr', o.flag && 'ak-qaflag'].filter(Boolean).join(' ');
            const st = [o.style, !o.err && !o.warn && !o.ok && !c.ph && !colOut(c) && r ? heat(v, r) : ''].filter(Boolean).join(' ');   // greyed columns stay uncoloured
            return `<td${c.ph ? "" : ` data-col="${esc(c.id)}"`}${cls ? ` class="${esc(cls)}"` : ''}${st ? ` style="${esc(st)}"` : ''}${o.title ? ` title="${esc(o.title)}"` : ''}${o.full && o.full !== o.text ? ` data-full="${esc(o.full)}"` : ''}>${esc(o.text)}</td>`;   // cut-off text: hover expands the cell (tooltip only for rule reasons)
        };
        box.querySelector('.ak-qagrid').innerHTML = `
          <table style="width:${SORT_W + ROWHEAD_W + cols.length * COL_W}px">
            <colgroup><col style="width:${SORT_W}px"><col style="width:${ROWHEAD_W}px">${cols.map(() => `<col style="width:${COL_W}px">`).join('')}</colgroup>
            <thead><tr><th class="ak-qasort ak-qasortclear" title="Clear sort selection"><i class="fa fa-trash"></i></th><th class="ak-qacorner">${shortMode ? 'ID' : 'Defect ID'}</th>${cols.map(c => `<th data-col="${esc(c.id)}"${hcls(c) ? ` class="${hcls(c)}"` : ''}>${esc(c.label)}</th>`).join('')}</tr></thead>
            <tbody>${(() => {
                // collapsed rows take no height at all. Each run of collapsed rows leaves one expand button on the border
                // where it was (between the buttons of the rows above and below); clicking it brings the whole run back.
                const vis = rows.filter(r => !collapsed.has(r.id));
                const runBefore = new Map(); let tail = [], run = [];
                for (const r of rows) { if (collapsed.has(r.id)) run.push(r.id); else { if (run.length) runBefore.set(r.id, run); run = []; } }
                tail = run;
                // red circle: the row (or any row in a collapsed run) has a red cell among the anomalies in play
                const inPlay = new Set(visCols().map(c => c.id));
                // ! mode on: rows with nothing of that kind (among the anomalies in play) are greyed; Type / Root Cause always on
                const rowDim = id => flagMode && !['a', 'b'].includes(id) && !Object.entries(model.rows.find(x => x.id === id)?.cells || {}).some(([k, v]) => inPlay.has(k) && cellInMode(v));
                const cnt = (id, k) => Object.entries(model.rows.find(x => x.id === id)?.cells || {}).filter(([c, v]) => v?.[k] && inPlay.has(c)).length;
                const errCount = id => cnt(id, 'err'), warnCount = id => cnt(id, 'warn');
                // red / amber: errors always win over warnings (circles, labels, expand buttons)
                const rowLvl = id => errCount(id) ? 'ak-err' : warnCount(id) ? 'ak-warn' : '';
                const runLvl = ids => ids.some(id => errCount(id)) ? 'ak-err' : ids.some(id => warnCount(id)) ? 'ak-warn' : '';
                const lblTitle = id => { const n = errCount(id), w = warnCount(id), r = model.rows.find(x => x.id === id), full = r?.label || id, s = r?.stats;
                    const st = s ? `\nMin ${s.fmt(s.min)} · Max ${s.fmt(s.max)} · Avg ${s.fmt(s.avg)} · SD ${id === 'g' ? (Math.round(s.sd / 36e5 * 10) / 10) + ' h' : s.fmt(s.sd)}` : '';
                    return `${full} : ${n} error${n === 1 ? '' : 's'}` + (w ? `, ${w} warning${w === 1 ? '' : 's'}` : '') + (n || w ? ` : Click to jump to first ${n ? 'error' : 'warning'}` : '') + st; };
                const rowName = id => { const r = model.rows.find(x => x.id === id); return r ? (shortMode && r.short ? r.short : r.label) : id; };
                const expTitle = ids => `Expand ${ids.map(rowName).join(', ')} row${ids.length > 1 ? 's' : ''}`;
                const exp = (ids, where) => `<span class="ak-qaexp ${where}${runLvl(ids) ? ' ' + runLvl(ids) : ''}" data-run="${esc(ids.join(','))}" title="${esc(expTitle(ids))}"></span>`;
                if (!vis.length)   // everything collapsed: one thin row to hold the button
                    return `<tr class="ak-qarowc"><th class="ak-qasort"></th><th>${exp(tail, 'mid')}</th>${cols.map(() => '<td></td>').join('')}</tr>`;
                return vis.map((r, k) => {
                    const name = shortMode && r.short ? r.short : r.label;
                    const before = runBefore.get(r.id), after = k === vis.length - 1 && tail.length ? tail : null;
                    return `<tr data-row="${esc(r.id)}"${rowDim(r.id) ? ' class="ak-qarowdim"' : ''}><th class="ak-qasort${sortSel.has(r.id) ? ' ak-on' : ''}${sortIdle.has(r.id) ? ' ak-idle' : ''}"${sortIdle.has(r.id) ? ' title="No effect: the keys above already decide the order"' : ''}>${sortSel.has(r.id) ? [...sortSel].indexOf(r.id) + 1 + (sortDesc.has(r.id) ? '↓' : '↑') : ''}</th><th${rowLvl(r.id) ? ` class="${rowLvl(r.id)}"` : ''} title="${esc(lblTitle(r.id))}"><span class="ak-qalbl">${esc(name)}</span><span class="ak-qacoll${rowLvl(r.id) ? ' ' + rowLvl(r.id) : ''}" title="Collapse ${esc(name)} row"></span>`
                        + (before ? exp(before, 'top') : '') + (after ? exp(after, 'bottom') : '')
                        + `</th>${cols.map(c => cell(c.ph ? '' : r.cells?.[c.id], c, r)).join('')}</tr>`;
                }).join('');
            })()}${(() => {   // the space collapsed rows gave up, filled with empty grey cells (window keeps its height)
                rowsCollapsed = rows.filter(r => collapsed.has(r.id)).length;
                runsCollapsed = rows.every(r => collapsed.has(r.id)) ? 1 : 0;   // only the all-collapsed case keeps a thin row
                return rowsCollapsed ? `<tr class="ak-qafill" style="height:${rowsCollapsed * ROW_H}px"><th class="ak-qasort"></th><th></th>${cols.map(() => '<td></td>').join('')}</tr>` : '';
            })()}</tbody>
          </table>`;
        // filler exactly the height the collapsed rows gave up (measured, so it matches whatever the rows really are)
        const fill = box.querySelector('.ak-qagrid tr.ak-qafill');
        if (fill) {
            const normal = box.querySelector('.ak-qagrid tbody tr[data-row]:not(.ak-qarowc)'), small = box.querySelector('.ak-qagrid tr.ak-qarowc');
            if (normal) rowH = normal.offsetHeight;
            fill.style.height = Math.max(0, rowsCollapsed * rowH - runsCollapsed * (small?.offsetHeight || 11)) + 'px';   // rows hidden - half rows shown
        }
        // window shows the header + VISIBLE_ROWS rows; the rest scroll (wheel over the row labels)
        { const normal = box.querySelector('.ak-qagrid tbody tr[data-row]'); if (normal) rowH = normal.offsetHeight;
          setGridH(); updErrArrows(); updScrollbar(); }
        placeOutline(lead);
    }
    // focus outline: placed where the focused column ENDS UP (with `lead` columns about to slide off the left).
    // Q / E keep the focus 2nd, so the outline stays still and the columns glide through it; the wheel moves the
    // column, and the outline glides with it (css transition, same timing as the slide).
    // scrollbar along the bottom (where the height bar was): how far along the columns we are, start to end
    function updScrollbar(){
        const grid = box?.querySelector('.ak-qagrid'), sb = box?.querySelector('.ak-qascroll'); if (!grid || !sb) return;
        const total = visCols().length, n = fitCount();
        const avail = grid.clientWidth - 8 - SORT_W - ROWHEAD_W - 14 - 30, w = avail * 0.8;   // clear of the labels' circles and the corner handle, then 80% of that, centred
        const x0 = grid.offsetLeft + SORT_W + ROWHEAD_W + 14 + (avail - w) / 2;
        Object.assign(sb.style, { left: x0 + 'px', width: Math.max(0, w) + 'px', top: grid.offsetTop + grid.clientHeight - 14 + 'px', display: total > n && w > 20 ? '' : 'none' });
        const pos = total > 1 ? offset / (total - 1) : 0;   // offset runs 0 .. last anomaly
        sb.querySelector('.ak-qasdot').style.left = pos * 100 + '%';
    }
    function setGridH(){   // grid height = header + visRows whole rows
        const grid = box?.querySelector('.ak-qagrid'); if (!grid) return;
        const head = grid.querySelector('thead tr')?.offsetHeight || rowH;
        grid.style.maxHeight = (head + visRows * rowH + 8) + 'px';
    }
    // red triangles over the row labels: an error row (or a red collapsed run) is scrolled out of view above / below
    function errTargets(){
        const grid = box?.querySelector('.ak-qagrid'); if (!grid) return {};
        const head = grid.querySelector('thead tr')?.offsetHeight || rowH;
        const g = grid.getBoundingClientRect(), top = g.top + head, bot = g.top + grid.clientHeight - 8;
        const scan = lvl => {
            let up = null, down = null;
            for (const el of grid.querySelectorAll(`tbody th.${lvl}, tbody .ak-qaexp.${lvl}`)) {
                const r = el.getBoundingClientRect(), tr = el.closest('tr');
                if (r.bottom <= top + 1) up = tr;                       // last one above = nearest
                else if (r.top >= bot - 1 && !down) down = tr;          // first one below = nearest
            }
            return { up, down };
        };
        // errors win: a warning row is only the target when there's no error row that way
        const e = scan('ak-err'), w = scan('ak-warn');
        return { grid, head, up: e.up || w.up, down: e.down || w.down, upWarn: !e.up && !!w.up, downWarn: !e.down && !!w.down };
    }
    function updErrArrows(){
        const { grid, head, up, down, upWarn, downWarn } = errTargets(); if (!grid) return;
        box.querySelector('.ak-qaerrup').classList.toggle('ak-warn', !!upWarn); box.querySelector('.ak-qaerrdn').classList.toggle('ak-warn', !!downWarn);
        const a = box.querySelector('.ak-qaerrup'), b = box.querySelector('.ak-qaerrdn');
        const left = grid.offsetLeft + SORT_W + ROWHEAD_W / 2 - 8.5 + 'px';
        Object.assign(a.style, { left, top: grid.offsetTop + head + 3 + 'px', display: up ? 'block' : 'none' });
        Object.assign(b.style, { left, top: grid.offsetTop + grid.clientHeight - 8 - 18 + 'px', display: down ? 'block' : 'none' });
    }
    function jumpErr(dir){
        const { grid, head, up, down } = errTargets(), tr = dir < 0 ? up : down; if (!tr) return;
        const view = grid.clientHeight - 8 - head;
        const top = dir < 0 ? Math.floor(tr.offsetTop - head) : Math.ceil(tr.offsetTop + tr.offsetHeight - head - view);
        const snapped = dir < 0 ? Math.floor(top / rowH) * rowH : Math.ceil(top / rowH) * rowH;   // whole rows, row just in view
        grid.scrollTo({ top: Math.max(0, Math.min(grid.scrollHeight - grid.clientHeight, snapped + dir * rowH)), behavior: 'smooth' });   // one row further in
    }
    function placeOutline(lead = 0){
        const o = box.querySelector('.ak-qaoutline'), th = box.querySelector('.ak-qagrid thead th.ak-qacur');
        const tbl = box.querySelector('.ak-qagrid table'), grid = box.querySelector('.ak-qagrid');
        if (!o || !th || !tbl) { if (o) o.style.opacity = '0'; return; }
        const left = th.offsetLeft - lead * COL_W - (COL_W - PEEK), labels = grid.offsetLeft + parseFloat(getComputedStyle(grid).paddingLeft) + SORT_W + ROWHEAD_W;
        const visible = left >= labels - 1 && left + th.offsetWidth <= grid.offsetLeft + grid.clientWidth + 1;
        const wasHidden = o.style.opacity === '0';
        o.classList.toggle('ak-qanoanim', wasHidden);           // appearing: jump into place, don't fly in
        Object.assign(o.style, { left: left + 'px', top: grid.offsetTop + 'px', width: th.offsetWidth + 'px',
            height: Math.min(grid.clientHeight, tbl.offsetHeight) + 'px', opacity: visible ? '1' : '0' });
    }
    // shift animation: the columns start where they were and glide into place (numbers already changed).
    // Q / E = one column; a far jump glides SLIDE_MAX columns, which reads as "moved that way" instead of a jump.
    const SLIDE_MAX = 3, SLIDE_MS = 180;
    function slide(delta){
        if (!delta || !box) return;
        W.akQABlockPop?.();   // table moving under the mouse: no cell pop until it moves
        const g = box.querySelector('.ak-qagrid'), k = Math.min(SLIDE_MAX, Math.abs(delta));
        clearTimeout(g._akSlide);
        g.classList.remove('ak-qaslide');
        let to = '0px';
        if (delta > 0) {
            // forward: keep the leaving columns on the left and slide everything left, so they pass under the row
            // labels (which cover them) instead of vanishing; then drop them
            const before = offset; render(k);
            const shown = k;   // leading columns drawn (empty ones before the start included)
            g.style.setProperty('--qs', '0px');
            to = -shown * COL_W + 'px';
        } else {
            render(0, k);   // back: keep the leaving right columns until they've slid past the edge
            g.style.setProperty('--qs', -k * COL_W + 'px');   // new columns come in from under the row labels
        }
        void g.offsetWidth;                                   // start from there...
        g.classList.add('ak-qaslide');
        g.style.setProperty('--qs', to);                      // ...and glide
        g._akSlide = setTimeout(() => {
            g.classList.remove('ak-qaslide');
            render(); g.style.setProperty('--qs', '0px');   // settle: leaving columns (either side) gone
        }, SLIDE_MS + 30);
    }
    let lastFit = -1;
    const fitTitle = () => {   // title bar too tight for "List Check": show "LC"
        const head = box.querySelector('.ak-ihead'), t = head?.querySelector('span'); if (!t) return;
        t.textContent = 'List Check';
        const next = t.nextElementSibling?.getBoundingClientRect();
        if (head.scrollWidth > head.clientWidth + 1 || (next && t.getBoundingClientRect().right > next.left - 4)) t.textContent = 'LC';
    };
    const refit = () => { if (!box || box.style.display === 'none') return;
        fitTitle();
        const n = Math.floor((box.querySelector('.ak-qagrid').clientWidth - GRID_PAD - SORT_W - ROWHEAD_W - 2 * PEEK) / COL_W);
        if (n !== lastFit) { lastFit = n; render(); } };

    function build(){
        box = document.createElement('div');
        box.className = 'ak-qaw';
        box.innerHTML = `
          <div class="ak-ihead"><span>List Check</span>
            <div class="ak-ibtns">
              <button type="button" data-act="short" title="Shorthand names (HS, MHC, Arb ...) and narrower columns. Hover a cell for the full name">ab</button>
              <button type="button" data-act="heat" title="Colour number cells per row: lowest green, highest violet (error cells stay red)"><i class="fa fa-tint"></i></button>
              <button type="button" data-act="thinfilm" title="Thin film site: Hot Spot / Multiple Hot Cells minimum gradient 3 (not 4). Saved for this survey">TF</button>
              <button type="button" data-act="sd" title="SD (σ) warnings: amber when a value is over 3 SD from its row average">σ</button>
              <button type="button" data-act="errsonly" title="Only anomalies with an error (red) or warning (amber) still open. Cells marked okay (green) don't count"><i class="fa fa-exclamation"></i></button>
              <button type="button" data-act="hidefilt" title="Hide anomalies the filters leave out (shown dimmed when off)"><i class="fa fa-filter"></i></button>
              <button type="button" class="ak-nodrag" data-act="close" title="Close window"><i class="fa fa-times"></i></button>
            </div>
          </div>
          <div class="ak-qagrid" style="--qpeek: ${COL_W - PEEK}px"></div>
          <div class="ak-qaoutline" style="opacity:0"></div>
          <div class="ak-qascroll"><div class="ak-qasdot" title="Drag to scroll the anomalies"></div></div>
          <div class="ak-iresize ak-qacornr" title="Drag to resize (width, and rows shown)"></div>
          <div class="ak-qaerrup" title="Error (red) or warning (amber) row above: click to scroll to it" style="display:none"><svg viewBox="0 0 17 15"><path d="M8.5 1.5 L15.8 13.8 H1.2 Z"/></svg></div>
          <div class="ak-qaerrdn" title="Error (red) or warning (amber) row below: click to scroll to it" style="display:none"><svg viewBox="0 0 17 15"><path d="M1.2 1.2 H15.8 L8.5 13.5 Z"/></svg></div>`;
        document.body.appendChild(box);
        box.style.width = (parseFloat(localStorage.getItem(WIDTH_KEY)) || DEFAULT_W) + 'px';

        // size: drag the corner handle (like the image panel): width freely, height in whole rows
        const bar = box.querySelector('.ak-qacornr'), vbar = bar;
        let rs = null;
        document.addEventListener('mousemove', e => {
            if (!rs) return;
            const max = innerWidth - box.offsetLeft - EDGE_MARGIN;
            box.style.width = Math.max(MIN_W, Math.min(max, rs.w + e.clientX - rs.x)) + 'px';
            refit();
        });
        document.addEventListener('mouseup', () => { if (!rs) return; rs = null; document.body.style.cursor = ''; localStorage.setItem(WIDTH_KEY, String(box.offsetWidth)); clamp(); magnetNudge(); });
        box.querySelector('.ak-qagrid').addEventListener('transitionend', e => { if (e.propertyName === 'max-height') { placeOutline(); updErrArrows(); updScrollbar(); } });
        // height part of the corner drag: whole rows
        box.querySelector('.ak-qagrid').addEventListener('scroll', updErrArrows, { passive: true });
        box.querySelector('.ak-qaerrup').addEventListener('click', () => jumpErr(-1));
        box.querySelector('.ak-qaerrdn').addEventListener('click', () => jumpErr(1));   // outline lines match the final height
        // position dot: drag it along the line to scroll the columns
        let sd = null;
        box.querySelector('.ak-qasdot').addEventListener('mousedown', e => { if (e.button) return; e.preventDefault(); e.stopPropagation(); sd = true; box.classList.add('ak-qasdrag'); document.body.style.cursor = 'grabbing'; });
        document.addEventListener('mousemove', e => {
            if (!sd) return;
            const r = box.querySelector('.ak-qascroll').getBoundingClientRect(), total = visCols().length;
            const o = Math.round(Math.max(0, Math.min(1, (e.clientX - r.left) / Math.max(1, r.width))) * Math.max(0, total - 1));
            if (o !== offset) { const before = offset; offset = o; W.akQABlockPop?.(); render(); slide(offset - before); }
        });
        document.addEventListener('mouseup', () => { if (!sd) return; sd = null; box.classList.remove('ak-qasdrag'); document.body.style.cursor = ''; });
        let vs = null;
        vbar.addEventListener('mousedown', e => { if (e.button) return; e.preventDefault(); e.stopPropagation(); rs = { x: e.clientX, w: box.offsetWidth }; vs = { y: e.clientY, n: visRows }; document.body.style.cursor = 'nwse-resize'; });
        document.addEventListener('mousemove', e => {
            if (!vs) return;
            const maxN = Math.max(1, model.rows.filter(r => !r.hidden).length);
            const roomN = Math.floor((innerHeight - box.getBoundingClientRect().bottom - EDGE_MARGIN) / rowH) + visRows;   // don't run off screen
            const n = Math.max(1, Math.min(maxN, roomN, vs.n + Math.round((e.clientY - vs.y) / rowH)));
            if (n !== visRows) { visRows = n; setGridH(); placeOutline(); }
        });
        document.addEventListener('mouseup', () => { if (!vs) return; vs = null; document.body.style.cursor = ''; localStorage.setItem('akQARows', String(visRows)); clamp(); magnetNudge(); });

        const place = makePlacer(box, EDGE_MARGIN, TOP_OFFSET, true);   // tall grid: scrolls inside, never off screen
        const clamp = () => { if (box.style.display !== 'none') localStorage.setItem(POS_KEY, JSON.stringify(place(box.offsetLeft, box.offsetTop))); };
        makeDraggable(box.querySelector('.ak-ihead'), box, place, clamp);
        addEventListener('resize', clamp);
        new ResizeObserver(() => { clamp(); refit(); }).observe(box);   // grid grows / shrinks, width changes

        let pos = null;
        try { pos = JSON.parse(localStorage.getItem(POS_KEY)); } catch (_) {}
        Object.assign(box.style, pos ? { left: pos.x + 'px', top: pos.y + 'px' } : { left: (innerWidth / 2 - 150) + 'px', top: '0px' });
        box.style.display = hidden ? 'none' : '';
        // title button: hide filtered-out columns (on = hidden, off = shown dimmed)
        const hf = box.querySelector('[data-act="hidefilt"]');
        const he = box.querySelector('[data-act="errsonly"]');
        const FLAG_TITLES = ['Show only anomalies with errors (click again: errors + warnings)', 'Errors only (red), incl. ones marked okay (green, greyed). Click: errors + warnings', 'Errors + warnings (red / amber), incl. ones marked okay (green, greyed). Click: show all'];
        const syncBtns = () => { hf.classList.toggle('ak-on', hideFilt); he.classList.toggle('ak-on', flagMode > 0);
            he.querySelector('i').className = flagMode === 2 ? 'fa fa-question' : 'fa fa-exclamation'; he.title = FLAG_TITLES[flagMode]; };
        he.addEventListener('click', () => { flagMode = (flagMode + 1) % 3; localStorage.setItem('akQAFlagMode', String(flagMode)); syncBtns(); reflow(); });   // off -> errors -> errors + warnings
        const reflow = () => {   // keep the focused anomaly in 2nd place if it's still shown
            const i = visCols().findIndex(c => c.id === focusId);
            if (i >= 0) offset = i;   // first full column (the peek before it shows what's before)
            render();
        };
        hf.addEventListener('click', () => { hideFilt = !hideFilt; localStorage.setItem('akQAHideFilt', String(hideFilt)); syncBtns(); reflow(); });
        syncBtns();
        // shorthand: short names + narrower columns (row labels shortened too)
        const sh = box.querySelector('[data-act="short"]');
        const applyShort = () => {
            COL_W = shortMode ? COL_W_SHORT : COL_W_LONG; ROWHEAD_W = shortMode ? ROWHEAD_SHORT : ROWHEAD_LONG;
            box.querySelector('.ak-qagrid').style.setProperty('--qpeek', `${COL_W - PEEK}px`);
            sh.classList.toggle('ak-on', shortMode);
            flagsAt = 0; lastFit = -1; refit(); render();
        };
        sh.addEventListener('click', () => { shortMode = !shortMode; localStorage.setItem('akQAShort', String(shortMode)); applyShort(); });
        const hb = box.querySelector('[data-act="heat"]');
        hb.classList.toggle('ak-on', heatMode);
        hb.addEventListener('click', () => { heatMode = !heatMode; localStorage.setItem('akQAHeat', String(heatMode)); hb.classList.toggle('ak-on', heatMode); render(); });
        applyShort();
        const tf = box.querySelector('[data-act="thinfilm"]'), tfToast = makeToast('ak-toast-bottom', 2200);
        tf.classList.toggle('ak-on', thinFilm);
        // reminder: TF spins, pauses, spins when the QA window opens (page load / opened), in case it needs changing
        W.akQATFNudge = () => { akSpin(tf); setTimeout(() => akSpin(tf), 900); };
        if (!hidden) setTimeout(W.akQATFNudge, 600);
        const sdBtn = box.querySelector('[data-act="sd"]');
        sdBtn.classList.toggle('ak-on', sdOn);
        sdBtn.addEventListener('click', () => {
            sdOn = !sdOn; localStorage.setItem('akQASD', String(sdOn)); sdBtn.classList.toggle('ak-on', sdOn);
            tfToast(sdOn ? 'QA: SD outlier warnings on' : 'QA: SD outlier warnings off');
            flagsAt = 0; render();
        });
        tf.addEventListener('click', () => {
            thinFilm = !thinFilm;
            localStorage.setItem(TF_KEY, String(thinFilm));
            tf.classList.toggle('ak-on', thinFilm);
            tfToast(thinFilm ? 'QA: thin film site - Hot Spot / MHC minimum gradient 3' : 'QA: standard site - Hot Spot / MHC minimum gradient 4');
            flagsAt = 0; render();   // re-check the rules now
        });
        // hovering a cell shows a copy on top that grows rightward to fit its text (start stays put; no tooltip).
        // Any data cell, cut off or not, so it always behaves the same. Not the row labels / column numbers.
        let pop = null;
        const popClose = () => { if (pop) { const p = pop; pop = null; p.style.width = p._w0 + 'px'; p.style.left = p._l0 + 'px'; p.style.opacity = '0'; setTimeout(() => p.remove(), 140); } };
        // the table moving under a still mouse (wheel, Q / E, focus change) mustn't pop cells: blocked until the mouse moves
        let popBlocked = false;
        W.akQABlockPop = () => { popBlocked = true; popClose(); };
        box.querySelector('.ak-qagrid').addEventListener('mousemove', e => { if (popBlocked) { popBlocked = false; onHover(e); } });
        box.querySelector('.ak-qagrid').addEventListener('mouseover', e => { if (!popBlocked) onHover(e); });
        function onHover(e){
            let td = e.target.closest('td:not(.ak-qaph)');
            if (td && td.getBoundingClientRect().left < td.parentElement.children[1].getBoundingClientRect().right - 1) td = null;   // the half-cell peeking out on the left: no pop
            if (td && td.getBoundingClientRect().right > box.querySelector('.ak-qagrid').getBoundingClientRect().right - 8 - 44 + 1) td = null;   // (incl. the 44px fade at the right edge)   // the cut-off column on the right (near the drag bar): no pop
            if (!td) { popClose(); return; }
            if (td && !td.textContent.trim() && !td.classList.contains('ak-qaerr')) { popClose(); return; }    // empty cell: nothing to show
            if (!td || td === pop?._src) return;
            popClose();
            const r = td.getBoundingClientRect(), cs = getComputedStyle(td);
            const p = document.createElement('div');
            p.className = 'ak-qapop';
            if (td.dataset.full) p.textContent = td.dataset.full;   // shorthand cell: the full name
            else p.innerHTML = td.innerHTML;
            Object.assign(p.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px',
                background: cs.backgroundColor, color: cs.color, font: cs.font, paddingLeft: cs.paddingLeft, paddingRight: cs.paddingRight,
                lineHeight: (r.height - 2) + 'px' });
            document.body.appendChild(p);
            const full = Math.ceil(p.scrollWidth) + 2;                     // natural width of the text
            p._w0 = r.width; p._l0 = r.left; p._src = td;
            void p.offsetWidth;
            // words grow rightward (start stays put); numbers grow leftward, right aligned (end stays put)
            const w = Math.max(r.width, full), right = td.classList.contains('ak-qanum');
            if (right) p.style.textAlign = 'right';
            p.style.width = w + 'px';
            if (right) p.style.left = (r.right - w) + 'px';
            pop = p;
        }
        box.querySelector('.ak-qagrid').addEventListener('mouseout', e => { if (pop && !pop._src.contains(e.relatedTarget)) popClose(); });
        // wheel: switch to the cell-drawn outline for the scroll (+ a short cooldown), then back to the overlay
        let scrollTimer = null;
        box.querySelector('.ak-qagrid').addEventListener('wheel', () => {
            W.akQABlockPop();
            box.classList.add('ak-qascrolling'); box.querySelector('.ak-qagrid').classList.add('ak-qacellmode');
            clearTimeout(scrollTimer);
            scrollTimer = setTimeout(() => {
                box.classList.remove('ak-qascrolling'); box.querySelector('.ak-qagrid').classList.remove('ak-qacellmode');
                const o = box.querySelector('.ak-qaoutline'); if (o) o.style.opacity = '0';   // reappear in place, no fly-in
                placeOutline();
            }, SLIDE_MS + 250);
        }, { passive: true });
        // click a red row label (not its circle): open the first anomaly (left to right) with a red cell in that row
        // sort column: click a row's cell to select / unselect it; the bin at the top clears them all
        box.querySelector('.ak-qagrid').addEventListener('click', e => {
            const s = e.target.closest('th.ak-qasort'); if (!s) return;
            if (s.classList.contains('ak-qasortclear')) sortSel.clear();
            else {   // 1st click: sort ascending, 2nd: reverse, 3rd: off
                const id = s.parentElement.dataset.row; if (!id) return;
                if (!sortSel.has(id)) sortSel.add(id);
                else if (!sortDesc.has(id)) sortDesc.add(id);
                else { sortSel.delete(id); sortDesc.delete(id); }
            }
            if (!sortSel.size) sortDesc.clear();
            localStorage.setItem('akQASort', JSON.stringify([...sortSel]));
            localStorage.setItem('akQASortDesc', JSON.stringify([...sortDesc]));
            const i = visCols().findIndex(c => c.id === focusId);   // new order: keep the focused anomaly in its place
            if (i >= 0) offset = Math.max(0, i - 1);
            render();
        });
        // drag a row label up / down to reorder the rows: it swaps with each row it passes. Saved. (A drag isn't a click.)
        let rowDrag = null;
        box.querySelector('.ak-qagrid').addEventListener('mousedown', e => {
            const th = e.target.closest('tbody tr[data-row] > th:not(.ak-qasort)');
            if (e.button || !th || e.target.closest('.ak-qacoll, .ak-qaexp')) return;
            e.preventDefault();   // no text selection while dragging
            rowDrag = { id: th.parentElement.dataset.row, y: e.clientY, on: false };
        });
        addEventListener('mousemove', e => {
            if (!rowDrag) return;
            if (!rowDrag.on) { if (Math.abs(e.clientY - rowDrag.y) < 5) return; rowDrag.on = true; document.body.style.cursor = 'grabbing'; box.classList.add('ak-qarowdrag'); }
            const tr = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('.ak-qagrid tbody tr[data-row]');
            const to = tr?.dataset.row; if (!to || to === rowDrag.id) return;
            const a = model.rows.findIndex(r => r.id === rowDrag.id), b = model.rows.findIndex(r => r.id === to);
            if (a < 0 || b < 0) return;
            model.rows.splice(b, 0, model.rows.splice(a, 1)[0]);
            try { localStorage.setItem(ROW_ORDER_KEY, JSON.stringify(model.rows.map(r => r.id))); } catch (_) {}
            render();
        });
        addEventListener('mouseup', () => {
            if (!rowDrag) return;
            if (rowDrag.on) { document.body.style.cursor = ''; box.classList.remove('ak-qarowdrag'); addEventListener('click', ev => ev.stopPropagation(), { capture: true, once: true }); }   // no jump-to-error after a drag
            rowDrag = null;
        });
        box.querySelector('.ak-qagrid').addEventListener('click', e => {
            const th = e.target.closest('tbody tr[data-row] > th.ak-err, tbody tr[data-row] > th.ak-warn');
            if (!th || e.target.closest('.ak-qacoll, .ak-qaexp')) return;
            const row = model.rows.find(x => x.id === th.parentElement.dataset.row);
            const col = visCols().find(c => row?.cells?.[c.id]?.err) || visCols().find(c => row?.cells?.[c.id]?.warn);   // first error, else first warning
            const form = pageSolarGain()?.anomalyForm;
            if (!col || !form || /move/i.test(form.mode || '')) return;
            let best = null;
            for (const x of pageDefects()) if (x.num === col.id && (!best || (+x.defect.defectNumSubRef || 0) < (+best.defect.defectNumSubRef || 0))) best = x;
            if (best) openAnomaly(form, best);   // the grid then aligns to it like Q / E
        });
        // click a row label: collapse / expand that row
        box.querySelector('.ak-qagrid').addEventListener('click', e => {
            const xb = e.target.closest('.ak-qaexp');   // expand button between rows: the whole run comes back
            const grid = box.querySelector('.ak-qagrid');
            const ROW_MS = 200;
            // squash a row's cells to 0 height (or grow them from 0); the label circle sits at 50% so it slides by half a row
            const animRow = (tr, closing) => {
                const zero = { height: '0px', paddingTop: '0px', paddingBottom: '0px', fontSize: '0px', lineHeight: '0px' };
                return Promise.all([...tr.children].map(c => {
                    const cs = getComputedStyle(c);
                    const full = { height: cs.height, paddingTop: cs.paddingTop, paddingBottom: cs.paddingBottom, fontSize: cs.fontSize, lineHeight: cs.lineHeight };
                    return c.animate(closing ? [full, zero] : [zero, full], { duration: ROW_MS, easing: 'ease-in-out', fill: closing ? 'forwards' : 'none' }).finished.catch(() => {});
                }).concat([...tr.querySelectorAll('.ak-qacoll')].map(dot => {   // circle slides sideways to / from the expand-circle line
                    const a = 'translateY(-50%) translateX(0)', b = 'translateY(-50%) translateX(12px)';
                    return dot.animate([{ transform: closing ? a : b }, { transform: closing ? b : a }], { duration: ROW_MS, easing: 'ease-in-out', fill: closing ? 'forwards' : 'none' }).finished.catch(() => {});
                })));
            };
            const hold = () => { grid.style.minHeight = grid.offsetHeight + 'px'; };
            const release = () => { grid.style.minHeight = ''; };
            const save = () => localStorage.setItem('akQACollapsed', JSON.stringify([...collapsed]));
            const expand = ids => {
                hold();
                ids.forEach(x => collapsed.delete(x)); save(); render();
                Promise.all(ids.map(x => grid.querySelector(`tbody tr[data-row="${x}"]`)).filter(Boolean).map(tr => animRow(tr, false))).then(release);
            };
            if (xb) { expand(xb.dataset.run.split(',')); return; }
            const btn = e.target.closest('tbody tr[data-row] > th > .ak-qacoll'), th = btn?.parentElement;   // the small button on the label's right
            if (!th) return;
            const tr = th.parentElement, id = tr.dataset.row;
            const run = tr.dataset.run;   // a collapsed run: expand all of it
            if (run) { expand(run.split(',')); return; }
            if (tr.dataset.closing) return;
            tr.dataset.closing = '1';
            hold();
            animRow(tr, true).then(() => { collapsed.add(id); save(); render(); release(); });
        });
        // click a red / amber cell: mark it okay (green, no longer an error / warning; saved per survey). Green: undo
        box.querySelector('.ak-qagrid').addEventListener('click', e => {
            const td = e.target.closest('td.ak-qaflag[data-col]'); if (!td) return;
            const rid = td.parentElement.dataset.row, num = td.dataset.col;
            const c = model.rows.find(x => x.id === rid)?.cells?.[num]; if (!c) return;
            const k = okKey(num, rid, c);
            okSet.has(k) ? okSet.delete(k) : okSet.add(k);
            try { localStorage.setItem(OK_KEY, JSON.stringify([...okSet])); } catch (_) {}
            W.akQABlockPop?.(); flagsAt = 0; colFlags(); render();
        });
        // click an anomaly number: open that anomaly (first module of a group), like Q / E, and centre on it
        box.querySelector('.ak-qagrid').addEventListener('click', e => {
            const th = e.target.closest('thead th[data-col]');
            if (!th || th.classList.contains('ak-qaph')) return;
            const form = pageSolarGain()?.anomalyForm;
            if (!form || /move/i.test(form.mode || '')) return;
            let best = null;
            for (const x of pageDefects()) if (x.num === th.dataset.col && (!best || (+x.defect.defectNumSubRef || 0) < (+best.defect.defectNumSubRef || 0))) best = x;
            if (best) { keepPlace = best.num; openAnomaly(form, best); }   // stays under the mouse: no re-align
        });
        let vRow = 0, vLast = 0, vRaf = 0; const V_MS = 120;   // vertical scroll target (whole rows) and last wheel time
        // mouse wheel over the grid: scroll the columns left / right, one per notch (either wheel direction)
        box.querySelector('.ak-qagrid').addEventListener('wheel', e => {
            const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;   // (Shift turns the wheel into deltaX: covered)
            if (!d) return;
            e.preventDefault();
            // over the row labels (1st column): scroll the rows up / down, one row per notch; the Defect ID row stays pinned
            // default: columns left / right (below). Shift + wheel, or over the sort / label columns: rows up / down
            if (e.shiftKey || e.target.closest('tbody th')) {
                const g = e.currentTarget, now = performance.now();
                const maxRow = Math.max(0, Math.round((g.scrollHeight - g.clientHeight) / rowH));
                if (now - vLast > 450) vRow = Math.round(g.scrollTop / rowH);   // settled: start from where it is
                vLast = now;
                vRow = Math.min(maxRow, Math.max(0, vRow + (d > 0 ? 1 : -1)));   // whole rows only
                // own short glide (the browser's smooth scroll restarts slowly on each notch and feels laggy)
                cancelAnimationFrame(vRaf);
                const from = g.scrollTop, to = vRow * rowH, t0 = now;
                const step = t => { const k = Math.min(1, (t - t0) / V_MS); g.scrollTop = from + (to - from) * (1 - (1 - k) ** 3); if (k < 1) vRaf = requestAnimationFrame(step); };
                vRaf = requestAnimationFrame(step);
                return;
            }
            const before = offset;
            offset += d > 0 ? 1 : -1;
            fitCols(visCols());   // clamps offset
            if (offset !== before) { render(); slide(offset - before); }
        }, { passive: false });
        loadCols();
        render();
        // site data changes (zone load, save, delete): refresh the columns
        // site data / zone / filters change: refresh columns and their dimming
        let flagSig = '';
        setInterval(() => {
            if (hidden) return;
            const changed = loadCols();
            colFlags(); const sig = rowsSig;   // what the rows show (data, zone, filters, settings): built once in colFlags
            if (changed || sig !== flagSig) { flagSig = sig; render(); }
        }, 1000);
        // focus follows the panel: a new anomaly in focus (click, Q / E, save) -> refresh columns (a just-saved anomaly
        // is a new column), outline it, and scroll so it is the 2nd column (one to look back at). Scroll freely between.
        const syncFocus = () => {
            if (hidden) return;
            const d = rememberFocus() || savedSinceFocus() || lastFocus;
            const id = d ? String(d.defectNum ?? '') : null;
            if (id === focusId) return;
            focusId = id;
            loadCols();
            const i = visCols().findIndex(c => c.id === id);
            const before = offset;
            if (i >= 0 && keepPlace !== id) offset = i;   // first full column (the peek before it shows what's before)
            keepPlace = null;
            W.akQABlockPop?.();   // focus moved: the table changes under the mouse
            render();
            slide(offset - before);
        };
        setInterval(syncFocus, 250);   // map clicks etc.
        W.akQASync = syncFocus;        // Q / E / jumps call this straight away (no wait for the poll)
    }

    function setHidden(h){
        hidden = h;
        localStorage.setItem(HIDDEN_KEY, String(h));
        if (!box) build();
        if (h) { akSlideOut(box, () => { box.style.display = 'none'; }); return; }   // slide out, then hide
        box.style.display = '';
        loadCols(); lastFit = -1; refit(); W.akQATFNudge?.(); akSlideIn(box);   // width is only measurable while shown
    }
    W.akQA = {
        toggle: () => setHidden(!hidden), isHidden: () => hidden,
        model: () => model, setModel: m => { model = m; render(); }, render,
        order: () => { loadCols(); return visCols().filter(c => !colOut(c) && !okOnly(c)).map(c => c.id); },   // Q / E order (open or not)
        // map colouring by a row (Z + number): that row's cells for every anomaly on the site (worked out even while closed)
        row: id => { colFlags(); return model.rows.find(r => r.id === id) || null; },
        orderAll: () => sortCols(model.cols.filter(c => !colOther(c))).map(c => c.id),   // same sort, nothing filtered out (to find where a filtered-out anomaly sits)
    };
    whenReady(() => { if (!document.body || !pageSolarGain()) return false; build(); return true; }, 300, 60000);
}
qaWindow();


// =====================================================================
// SpeedUp: time-sliced, visible-first redraw + merged module blocks + pan cache
// =====================================================================
function speedup(){
    // ---- settings ----
    const BUDGET_MS = 0.05; // drawing time per frame
    const VIEW_PAD = 0.25; // extra margin treated as on-screen (covers rotation)
    const SPLIT_RINGS = 200; // big layers get split into on-screen / off-screen rings
    const MERGE_PANES = ['sgRegisterPane']; // module quads merged into blocks, drawn fill-only ([] = off)
    const CACHE_PANES = ['sgRegisterPane', 'sgTablePane', 'sgTablelinePane', 'akOrderPane']; // on pan: reuse old pixels, draw only the new strip ([] = off)
    const FAILSAFE_MS = 1000; // a draw setup slower than this is logged; one that throws falls back to Leaflet until reload
    // ------------------

    const mergePanes = new Set(MERGE_PANES), cachePanes = new Set(CACHE_PANES);

    // ---- merge grid quads [a,b,c,d] sharing exact edges: rows -> strips -> blocks ----
    const k = p => p.x + ',' + p.y;
    const same = (p, q) => p.x === q.x && p.y === q.y;
    const degenerate = q => same(q[0], q[1]) || same(q[0], q[3]) || same(q[1], q[2]) || same(q[2], q[3]);

    function chain(items, startKey, nextKey, join){
        const byStart = new Map();
        for (const it of items) { const s = startKey(it); if (!byStart.has(s)) byStart.set(s, it); }
        const hasPrev = new Set();
        for (const it of items) { const n = byStart.get(nextKey(it)); if (n && n !== it) hasPrev.add(n); }
        const used = new Set(), out = [];
        const run = first => {
            let last = first, next;
            used.add(first);
            while ((next = byStart.get(nextKey(last))) && !used.has(next)) { used.add(next); last = next; }
            out.push(join(first, last));
        };
        for (const it of items) if (!hasPrev.has(it) && !used.has(it)) run(it);
        for (const it of items) if (!used.has(it)) run(it);
        return out;
    }
    function mergeQuads(quads){
        const strips = chain(quads, q => k(q[0]) + '|' + k(q[3]), q => k(q[1]) + '|' + k(q[2]), (f, l) => [f[0], l[1], l[2], f[3]]);
        return chain(strips, s => k(s[0]) + '|' + k(s[1]), s => k(s[3]) + '|' + k(s[2]), (f, l) => [f[0], f[1], l[2], l[3]]);
    }
    function mergedRings(L, layer){
        const src = layer._rings;
        if (layer._akMerge && layer._akMerge.src === src) return layer._akMerge.rings;
        const quads = [], other = [];
        for (const r of src) (r.length === 4 && !degenerate(r) ? quads : other).push(r);
        const rings = mergeQuads(quads).concat(other).map(r => { r._akB = L.bounds(r); return r; });
        layer._akMerge = { src, rings };
        return rings;
    }
    // ring fully inside bounds b?
    const inside = (r, b) => { for (const p of r) if (p.x < b.min.x || p.y < b.min.y || p.x > b.max.x || p.y > b.max.y) return false; return true; };

    function apply(){
        const L = W.L;
        if (!L || !L.Canvas) return false;
        const P = L.Canvas.prototype;
        if (P._akChunked) return true;
        P._akChunked = true;

        const origDraw = P._draw, origUpdate = P._update;
        let disabled = false;

        const keyOf = (l, closed) => { const o = l.options;
            return `${closed}|${o.stroke}|${o.color}|${o.weight}|${o.opacity}|${o.dashArray}|${o.fill}|${o.fillColor}|${o.fillOpacity}|${o.fillRule}`; };

        function fillOnly(renderer, ctx, layer){
            const o = layer.options;
            if (o.stroke && mergePanes.has(o.pane)) { o.stroke = false; renderer._fillStroke(ctx, layer); o.stroke = true; }
            else renderer._fillStroke(ctx, layer);
        }

        function disable(renderer, reason){
            disabled = true;
            P._draw = origDraw; P._update = origUpdate;
            if (renderer._akJob) renderer._akJob.cancelled = true;
            console.warn('[ak] speedup disabled until reload:', reason);
        }

        // pan cache: snapshot the finished canvas just before Leaflet resizes (= wipes) it
        P._update = function(){
            const c = this._container, map = this._map;
            const ok = !disabled && cachePanes.has(this.options.pane) && map && !map._animatingZoom
                && this._bounds && this._akDone && !this._akJob && c.width && c.height
                && this._akOrigin && this._akOrigin.equals(map.getPixelOrigin());
            if (ok) {
                const s = this._akSnap || (this._akSnap = document.createElement('canvas'));
                s.width = c.width; s.height = c.height;
                s.getContext('2d').drawImage(c, 0, 0);
                this._akSnapB = this._bounds;
            }
            this._akUseSnap = ok;
            return origUpdate.apply(this, arguments);
        };

        P._draw = function(){
            if (disabled) return origDraw.call(this);
            const t0 = performance.now();
            try { return chunkedDraw.call(this, L); }
            catch (err) { disable(this, err); return origDraw.call(this); }
            finally {
                const took = performance.now() - t0;
                // slow (huge sites, All Zones): just note it. Only a real error turns the speedup off; turning it off for
                // being slow made every later pan a full redraw
                if (!disabled && took > FAILSAFE_MS && !this._akSlowLogged) { this._akSlowLogged = true; console.warn(`[ak] speedup: draw setup took ${Math.round(took)} ms (kept on)`); }
            }
        };

        function chunkedDraw(L){
            const ctx = this._ctx, map = this._map;
            if (this._akJob) this._akJob.cancelled = true;
            this._akDone = false;
            this._akOrigin = map.getPixelOrigin();

            if (this._redrawBounds) {
                ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
                ctx.clearRect(0, 0, this._container.width, this._container.height);
                ctx.restore();
            }

            let keep = null;
            if (this._akUseSnap) {
                this._akUseSnap = false;
                const ob = this._akSnapB, sz = ob.getSize();
                if (ob.intersects(this._bounds)) {
                    ctx.drawImage(this._akSnap, ob.min.x, ob.min.y, sz.x, sz.y);
                    keep = ob;
                }
            }

            const tl = map.containerPointToLayerPoint([0, 0]);
            const br = map.containerPointToLayerPoint(map.getSize());
            const pad = br.subtract(tl).multiplyBy(VIEW_PAD);
            const vp = L.bounds(tl.subtract(pad), br.add(pad));
            const draw = this._bounds;

            const now = [], later = [];
            for (let o = this._drawFirst; o; o = o.next) {
                const l = o.layer;
                if (mergePanes.has(l.options.pane) && l._rings && l._rings.length) {
                    const a = [], b = [];
                    for (const r of mergedRings(L, l)) {
                        if (!r._akB.intersects(draw)) continue;
                        if (keep && keep.contains(r._akB)) continue;
                        (r._akB.intersects(vp) ? a : b).push(r);
                    }
                    if (a.length) now.push({ l, rings: a });
                    if (b.length) later.push({ l, rings: b });
                    continue;
                }
                let parts = l._parts;
                if (!parts || !parts.length) continue;
                if (keep) {
                    if (l._pxBounds && keep.contains(l._pxBounds)) continue;
                    parts = parts.filter(r => r.length && !inside(r, keep));
                    if (!parts.length) continue;
                }
                if (parts.length > SPLIT_RINGS) {
                    const a = [], b = [];
                    for (const r of parts) if (r.length) (vp.contains(r[0]) ? a : b).push(r);
                    if (a.length) now.push({ l, rings: a });
                    if (b.length) later.push({ l, rings: b });
                } else {
                    ((l._pxBounds && l._pxBounds.intersects(vp)) ? now : later).push({ l, rings: parts });
                }
            }
            const work = now.concat(later);

            const job = { cancelled: false };
            this._akJob = job;
            let wi = 0, ri = 0;

            // draws until budget runs out; returns true when finished
            const run = () => {
                const t0 = performance.now();
                let curKey = null, curLayer = null;
                while (wi < work.length) {
                    const { l, rings } = work[wi];
                    const closed = l instanceof L.Polygon;
                    const key = keyOf(l, closed);
                    if (key !== curKey) {
                        if (curLayer) fillOnly(this, ctx, curLayer);
                        ctx.beginPath(); curKey = key; curLayer = l;
                    }
                    for (; ri < rings.length; ri++) {
                        const ring = rings[ri];
                        ctx.moveTo(ring[0].x, ring[0].y);
                        for (let j = 1; j < ring.length; j++) ctx.lineTo(ring[j].x, ring[j].y);
                        if (closed) ctx.lineTo(ring[0].x, ring[0].y);
                        if ((ri & 63) === 63 && performance.now() - t0 > BUDGET_MS) {
                            ri++; fillOnly(this, ctx, curLayer); return false;
                        }
                    }
                    wi++; ri = 0;
                    if (performance.now() - t0 > BUDGET_MS && wi < work.length) {
                        fillOnly(this, ctx, curLayer); return false;
                    }
                }
                if (curLayer) fillOnly(this, ctx, curLayer);
                return true;
            };

            const step = () => {
                if (job.cancelled || !this._map || disabled) return;
                ctx.save();
                if (keep) { // only paint outside the pasted area (no double-blended fills)
                    ctx.beginPath();
                    ctx.rect(draw.min.x, draw.min.y, draw.max.x - draw.min.x, draw.max.y - draw.min.y);
                    ctx.rect(keep.min.x, keep.min.y, keep.max.x - keep.min.x, keep.max.y - keep.min.y);
                    ctx.clip('evenodd');
                }
                let finished = false;
                try { finished = run(); }
                catch (err) { ctx.restore(); disable(this, err); this._redraw(); return; }
                ctx.restore();
                if (finished) { if (this._akJob === job) { this._akJob = null; this._akDone = true; } }
                else W.requestAnimationFrame(step);
            };
            step();
        }
        return true;
    }

    whenReady(apply);
}
speedup();


// =====================================================================
// Rotate map: Alt+wheel = 1°, Alt+Shift+wheel = 10°
// =====================================================================
function rotateMap(){
    // ---- settings ----
    const STEP_DEG = 1;          // degrees per Alt+wheel notch
    const BIG_STEP_DEG = 10;     // degrees per Alt+Shift+wheel notch
    const DEFAULT_DEG = 0;       // starting angle
    const REMEMBER_ANGLE = true; // false = always start at DEFAULT_DEG
    // ------------------

    const KEY = 'akMapAngle:' + location.pathname + location.search;
    const saved = REMEMBER_ANGLE ? parseFloat(localStorage.getItem(KEY)) : NaN;
    let angle = Number.isFinite(saved) ? saved : DEFAULT_DEG;
    let cssDeg = 0;   // the angle as written to css: unwrapped (may run past ±180) so transitions never go the long way
    let rotor = null, redrawTimer = null;
    const toast = makeToast('ak-toast-center', 900);

    const rad = () => angle * Math.PI / 180;
    const rot = (x, y, a) => ({ x: x * Math.cos(a) - y * Math.sin(a), y: x * Math.sin(a) + y * Math.cos(a) });

    function apply(){
        const L = W.L;
        const pane = document.querySelector('.leaflet-map-pane');
        if (!L || !L.Map || !pane) return false;
        if (L.Map.prototype._akRot) return true;
        L.Map.prototype._akRot = true;

        // 1. wrapper that rotates around the container centre
        rotor = document.createElement('div');
        rotor.className = 'ak-rotor';
        rotor.style.cssText = 'position:absolute;inset:0;transform-origin:50% 50%;z-index:400;';
        pane.parentNode.insertBefore(rotor, pane);
        rotor.appendChild(pane);

        // 2. un-rotate mouse positions (clicks, hover, canvas hit-test, wheel zoom anchor)
        const origM2C = L.Map.prototype.mouseEventToContainerPoint;
        L.Map.prototype.mouseEventToContainerPoint = function(e){
            const p = origM2C.call(this, e);
            if (!angle) return p;
            const s = this.getSize(), cx = s.x / 2, cy = s.y / 2;
            const r = rot(p.x - cx, p.y - cy, -rad());
            return L.point(r.x + cx, r.y + cy);
        };

        // 3. un-rotate drag deltas (map pan + marker drag inside the rotated pane)
        const origOnMove = L.Draggable.prototype._onMove;
        L.Draggable.prototype._onMove = function(e){
            if (!angle || !rotor.contains(this._element)) return origOnMove.call(this, e);
            if (e._simulated || !this._enabled) return;
            if (e.touches && e.touches.length > 1) { this._moved = true; return; }
            const first = (e.touches && e.touches.length === 1) ? e.touches[0] : e;
            const dx = first.clientX - this._startPoint.x, dy = first.clientY - this._startPoint.y;
            if (!dx && !dy) return;
            if (Math.abs(dx) + Math.abs(dy) < this.options.clickTolerance) return;
            const r = rot(dx, dy, -rad());
            const offset = L.point(r.x, r.y); // ignore _parentScale: Leaflet measures it from the rotated box, so it's wrong when rotated
            L.DomEvent.preventDefault(e);
            if (!this._moved) {
                this.fire('dragstart');
                this._moved = true;
                this._startPos = L.DomUtil.getPosition(this._element).subtract(offset);
                L.DomUtil.addClass(document.body, 'leaflet-dragging');
                this._lastTarget = e.target || e.srcElement;
                if (W.SVGElementInstance && this._lastTarget instanceof W.SVGElementInstance) {
                    this._lastTarget = this._lastTarget.correspondingUseElement;
                }
                L.DomUtil.addClass(this._lastTarget, 'leaflet-drag-target');
            }
            this._newPos = this._startPos.add(offset);
            this._moving = true;
            L.Util.cancelAnimFrame(this._animRequest);
            this._lastEvent = e;
            this._animRequest = L.Util.requestAnimFrame(this._updatePosition, this, true);
        };

        // 4. load tiles for the rotated corners
        const origTiled = L.GridLayer.prototype._getTiledPixelBounds;
        L.GridLayer.prototype._getTiledPixelBounds = function(center){
            const b = origTiled.call(this, center);
            if (!angle) return b;
            const s = this._map.getSize(), d = Math.hypot(s.x, s.y);
            const px = (d - s.x) / 2, py = (d - s.y) / 2;
            return L.bounds(b.min.subtract([px, py]), b.max.add([px, py]));
        };

        setAngle(angle, true);
        return true;
    }

    // canvas/SVG renderers: enlarge their drawn area while rotated (only redraw if padding changed)
    let lastPad = null;
    function updateRenderers(){
        const map = akMap;
        if (!map) return;
        const s = map.getSize(), d = Math.hypot(s.x, s.y);
        const pad = angle ? Math.max(0.1, (d / Math.min(s.x, s.y) - 1) / 2) : 0.1;
        if (pad === lastPad) return; // same padding: the rotated pixels are still valid
        lastPad = pad;
        Object.values(map._layers).forEach(l => { if (l instanceof W.L.Renderer) l.options.padding = pad; });
        map.fire('moveend'); // redraw tiles + renderers once
    }

    function setAngle(a, immediate, quiet){
        a = Math.round(a);                                   // whole degrees
        angle = ((a % 360) + 540) % 360 - 180;               // -180..180
        if (angle === -180) angle = 180;
        if (Object.is(angle, -0)) angle = 0;
        // css angle kept continuous (179 -> -179 is +2°, not -358°), so the smooth transition takes the short way round
        cssDeg += ((angle - cssDeg) % 360 + 540) % 360 - 180;
        rotor.style.transform = cssDeg ? `rotate(${cssDeg}deg)` : '';
        localStorage.setItem(KEY, angle);
        clearTimeout(redrawTimer);
        redrawTimer = setTimeout(updateRenderers, immediate ? 0 : 200); // redraw after the wheel stops
        if (!immediate && !quiet) toast(`${angle}°`, angle === 0 ? 'rgba(22,163,74,0.85)' : '');
    }

    // rotation now comes from the compass (Map tools); Alt+wheel is off
    W.akRotate = { get: () => angle, set: a => { if (rotor) setAngle(a, false, true); } };
    const ALT_WHEEL = false;
    let altUsedForRotate = false;
    document.addEventListener('wheel', e => {
        if (!ALT_WHEEL || !rotor || !e.altKey || e.ctrlKey || e.metaKey) return;
        if (!rotor.parentNode.contains(e.target)) return;
        e.preventDefault(); e.stopPropagation();
        const delta = e.deltaY || e.deltaX; // Shift+wheel often reports deltaX
        if (!delta) return;
        altUsedForRotate = true;
        setAngle(angle + Math.sign(delta) * (e.shiftKey ? BIG_STEP_DEG : STEP_DEG));
    }, { capture: true, passive: false });

    // On Windows, releasing Alt on its own focuses the browser menu; suppress that after rotating
    document.addEventListener('keyup', e => {
        if (e.key === 'Alt' && altUsedForRotate) { e.preventDefault(); altUsedForRotate = false; }
    }, true);

    whenReady(apply);
}
rotateMap();


// =====================================================================
// Compass (Map tools button): rotates the map. 0° right, 90° up, 180° left (counter-clockwise, like a protractor).
// Drag the knob round the ring, or wheel over the dial (1° steps; Shift + wheel 10°). The arc from 0° to the knob is
// highlighted, a line joins the knob to OK, the exact angle shows underneath. The windows go see-through while it's open.
// =====================================================================
function compass(){
    // ---- settings ----
    const R = 200, SIZE = 520;              // ring radius / dial size (px)
    // ------------------
    const NS = 'http://www.w3.org/2000/svg';
    let box = null, svg, knob, arc, spoke, label, deg = 0;
    const mk = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent?.appendChild(e); return e; };
    const C = SIZE / 2;
    const pt = d => { const r = d * Math.PI / 180; return [C + R * Math.cos(r), C - R * Math.sin(r)]; };   // compass deg -> svg xy
    // the map's rotation is clockwise-positive (css); the compass reads counter-clockwise
    const fromMap = () => -(W.akRotate?.get() || 0);
    function drawAt(a){
        const [x, y] = pt(a);
        knob.setAttribute('cx', x); knob.setAttribute('cy', y);
        spoke.setAttribute('x2', x); spoke.setAttribute('y2', y);
        if (Math.abs(a) < 0.01) arc.setAttribute('d', '');
        else {
            const [x0, y0] = pt(0), large = Math.abs(a) > 180 ? 1 : 0, sweep = a > 0 ? 0 : 1;
            arc.setAttribute('d', `M ${x0} ${y0} A ${R} ${R} 0 ${large} ${sweep} ${x} ${y}`);
        }
    }
    function draw(){
        drawAt(deg);
        label.textContent = `${deg}°`;
        label.classList.toggle('ak-cright', deg % 90 === 0);   // 0 / 90 / 180 / -90: green
    }
    function set(d){
        d = Math.round(d);
        d = ((d % 360) + 540) % 360 - 180; if (d === -180) d = 180;   // -179..180
        if (Object.is(d, -0)) d = 0;
        deg = d; draw();
        W.akRotate?.set(-deg);
    }
    function build(){
        box = document.createElement('div');
        box.className = 'ak-compass';
        svg = mk('svg', { width: SIZE, height: SIZE, viewBox: `0 0 ${SIZE} ${SIZE}` }, box);
        mk('circle', { cx: C, cy: C, r: R, class: 'ak-cring' }, svg);
        for (let a = 0; a < 360; a += 10) {   // ticks every 10° (= one Shift + wheel step): long every 90°, medium every 30°, labels every 90°
            const r0 = R - (a % 90 === 0 ? 22 : a % 30 === 0 ? 16 : 10), rr = a * Math.PI / 180;
            mk('line', { x1: C + r0 * Math.cos(rr), y1: C - r0 * Math.sin(rr), x2: C + R * Math.cos(rr), y2: C - R * Math.sin(rr), class: 'ak-ctick' }, svg);
            if (a % 90 === 0) { const t = mk('text', { x: C + (R + 24) * Math.cos(rr), y: C - (R + 24) * Math.sin(rr) + 6, class: 'ak-clbl' }, svg); t.textContent = a > 180 ? a - 360 : a; }
        }
        arc = mk('path', { class: 'ak-carc' }, svg);
        spoke = mk('line', { x1: C, y1: C, class: 'ak-cspoke' }, svg);
        knob = mk('circle', { r: 16, class: 'ak-cknob' }, svg);
        // the middle circle shows the angle (and closes the dial when clicked)
        const ok = document.createElement('button'); ok.type = 'button'; ok.className = 'ak-cok'; ok.title = 'Done';
        label = ok;
        const help = document.createElement('div'); help.className = 'ak-chelp';
        help.textContent = 'Drag the knob round · Wheel 1° · Shift + wheel 10° · Click anywhere to close';
        box.append(ok, help);
        document.body.appendChild(box);

        // drag the knob (or anywhere on the ring) round
        let dragging = false;
        const toDeg = e => { const r = svg.getBoundingClientRect(); return Math.atan2(-(e.clientY - r.top - C), e.clientX - r.left - C) * 180 / Math.PI; };
        svg.addEventListener('pointerdown', e => { if (e.button) return; dragging = true; svg.setPointerCapture(e.pointerId); set(toDeg(e)); e.preventDefault(); });
        svg.addEventListener('pointermove', e => { if (dragging) set(toDeg(e)); });
        svg.addEventListener('pointerup', () => { dragging = false; });
        // wheel: 1° per notch, Shift 10°
        box.addEventListener('wheel', e => {
            e.preventDefault(); e.stopPropagation();
            const d = e.deltaY || e.deltaX; if (!d) return;
            set(deg + (d < 0 ? 1 : -1) * (e.shiftKey ? 10 : 1));
        }, { passive: false });
        ok.addEventListener('click', close);
    }
    function open(){
        if (!box) build();
        const m = document.querySelector('.leaflet-container')?.getBoundingClientRect();   // centred on the map
        Object.assign(box.style, m ? { left: (m.left + m.width / 2 - SIZE / 2) + 'px', top: (m.top + m.height / 2 - SIZE / 2) + 'px' } : {});
        deg = Math.round(fromMap()); draw();
        box.style.display = 'block';
        document.body.classList.add('ak-compassing');
    }
    function close(){ if (!box) return; box.style.display = 'none'; document.body.classList.remove('ak-compassing'); }
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && box?.style.display === 'block') { e.preventDefault(); e.stopImmediatePropagation(); close(); } }, true);
    // clicking anywhere away from the dial closes it too
    document.addEventListener('pointerdown', e => { if (box?.style.display === 'block' && !box.contains(e.target) && !e.target.closest?.('[data-act="compass"]')) close(); }, true);
    W.akCompass = { open, close };
}
compass();


// =====================================================================
// Info popup: the (i) button in the anomaly panel toggles a quick overview of the injected features
// =====================================================================
function infoPopup(){

    const label = id => id.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase().replace(/^./, c => c.toUpperCase());
    const COLS = [[0, 3], [3, 5], [5, 8]];   // section ranges per column: Keybinds Map Filters / Appearance Panel / Images List Check Map tools
    // first column: 'fa-xxx' = that button's icon, otherwise keys (split on ' + ')
    const SECTIONS = [
        ['Keybinds (when not typing in a field)', [
            ...Object.entries(KEYBINDS).map(([k, id]) => [keyFor(id), KEY_LABELS[id] || label(id)]),
            ['Esc', 'Reset (also closes an open list)'],
            ['Space', 'Close an open R / T list'],
            ['B', 'Block move'],
            ['A', 'Image window: zoom to the boxes'],
            ['0–9', 'Jump to defect number (Enter / Space)'],
        ]],
        ['Map', [
            ['fa-repeat', 'Rotate map: drag the knob or wheel (Shift = 10°); in Map tools'],
            ['Edge arrow', 'Back to the zone'],
            ['fa-magnet', 'Track FlyBy: click where the drone sits (red circle = centre)'],
            ['fa-square-o', 'Zone bounds: all zones; off = current zone only'],
        ]],
        ['Filters', [
            ['Defect / status', 'Dim non-matching anomalies'],
            ['Root cause', 'Same, by root cause'],
            ['Hover entry', 'Preview that entry alone'],
            ['Q / E', 'Jump between matching anomalies'],
        ]],
        ['Appearance', [
            ['fa-sun-o', 'Light / dark mode'],
            ['fa-long-arrow-right', 'Frame order lines: green = next frame, grey = same frame, blue = group'],
            ['Z', 'Colouring: Z switches defect type / root cause (panel button shows the current mode)'],
            ['fa-list', 'Hold Z, type a List Check row number, let go: colour by that row (Z1 type, Z2 root cause, Z7 age ...; full list on the button tooltip). Numbers: red = lowest, cyan = highest, blink = lowest / highest; Modified By: a colour each'],
            ['fa-leaf', 'Root cause: colours spread per site'],
        ]],
        ['Anomaly panel', [
            ['fa-th', 'Block move'],
            ['fa-eye', 'Image window'],
            ['fa-wrench', 'Map tools window'],
            ['fa-check', 'List Check window'],
            ['fa-info', 'This help (I)'],
            ['fa-keyboard-o', 'Show keybinds on screen (K)'],
            ['fa-exchange', 'Wide / narrow layout'],
            ['Prev / Next', 'Previous / next anomaly in zone (Q / E, hold to repeat)'],
            ['Defect 1/2', 'Cycle defects on this module (Tab)'],
            ['0–9', 'Type / root cause: set by number (square filling = next digit adds)'],
        ]],
        ['Image window', [
            ['Shift', 'Zoom under the mouse'],
            ['Shift + wheel', 'Zoom level 2x / 4x / 8x'],
            ['fa-trash', 'Always reload images (off: only when modified)'],
            ['fa-forward', 'Preload the next / previous 5 anomalies (faster Q / E)'],
            ['fa-adjust', 'Fade between images'],
            ['fa-arrows-alt', 'Measure box drift: scales the drawn measure box out from the image centre to line up with the image (− / +, Default = width / (width − 18)), per survey'],
            ['fa-search-plus', 'Zoom both images to the boxes (A); corner arrows = gap to each edge, red pair = off-centre'],
            ['fa-crosshairs', 'Box centres on the thermal image: R = ref box to nearest box, S = boxes to image centre'],
            ['Frame label', 'Frame source: database or a file-name block (shakes when unknown)'],
        ]],
        ['List Check', [
            ['Rows', 'Per anomaly: type, root cause, temps, irradiance, age, editor, box sizes / count / distances'],
            ['Red / amber', 'Error / warning (amber also = over 3 SD from the row average); click a cell to mark okay'],
            ['!', 'Show errors / warnings only (okay-marked greyed)'],
            ['Wheel', 'Scroll anomalies; Shift or over the labels = rows'],
            ['Scrollbar', 'Drag the dot to move along the anomalies'],
            ['UHD', 'RGB-only surveys: type, root cause, age and editor only'],
        ]],
        ['Map tools', [
            ['Hover heading', 'Open list; click to pin'],
            ['Layers', 'Default / Useful / Extra: switch any map layer on or off'],
        ]],
    ];

    let box = null;

    function build(){
        box = document.createElement('div');
        box.id = 'ak-info';
        box.innerHTML = `
            <div class="ak-info-card">
                <div class="ak-info-head">Above.D.Inject: page features <span class="ak-info-x" title="Close (Esc)">✕</span></div>
                <div class="ak-info-cols">${COLS.map(([a, b]) => SECTIONS.slice(a, b)).map(col => `<div>${col.map(([title, rows]) => `
                  <div class="ak-info-block">
                    ${title ? `<div class="ak-info-sec">${title}</div>` : '<div class="ak-info-gap"></div>'}
                    <table>${rows.map(([k, v]) => `
                        <tr><td>${k.startsWith("fa-") ? `<kbd><i class="fa fa-fw ${k}"></i></kbd>` : k.split(" + ").map(x => `<kbd>${x}</kbd>`).join(" + ")}</td><td>${v}</td></tr>`).join('')}
                    </table>
                  </div>`).join('')}</div>`).join('')}
                </div>
            </div>`;
        box.addEventListener('mousedown', e => { if (e.target === box || e.target.classList.contains('ak-info-x')) hide(); });
        document.body.appendChild(box);
    }
    function show(){ if (!box) build(); box.style.display = 'flex'; }
    function hide(){ if (box) box.style.display = 'none'; }
    const isOpen = () => box && box.style.display !== 'none';


    // opened from the (i) button in the anomaly panel or the I key; Esc closes
    document.addEventListener('keydown', e => {
        const a = document.activeElement, typing = a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.tagName === 'SELECT' || a.isContentEditable);
        if (!typing && !e.repeat && !e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey && e.code === 'KeyI') { e.preventDefault(); e.stopPropagation(); isOpen() ? hide() : show(); }
        else if (e.key === 'Escape' && isOpen()) { e.preventDefault(); hide(); }   // preventDefault: don't also Reset
    }, true);
    W.akInfo = { toggle: () => isOpen() ? hide() : show(), isOpen: () => !!isOpen() };
}
infoPopup();


// =====================================================================
// Remember map view across reloads + arrow pointing back to the zone when it's off screen
// =====================================================================
function rememberView(){
    // ---- settings ----
    const MAX_AGE_MIN = 60;      // ignore saved views older than this
    const SAME_ZONE_ONLY = true; // only restore if the reloaded page opens the same zone
    const MIN_SAVE_ZOOM = 15;    // zoomed out further than this = view not saved (page allows 12)
    const MAX_SAVE_ZOOM = 24;    // zoomed in further than this  = view not saved (page allows 26)
    const MARGIN_VH = 1;         // zone counts as "lost" if no part is visible inside this margin (in vh)
    const ARROW_INSET_PX = 28;   // how far from the map edge the arrow sits
    // ------------------

    const KEY = 'akMapView:' + location.pathname + location.search;
    const zoneNow = () => (document.getElementById('zoneId')?.textContent || '').trim();
    const zoomOk = z => z >= MIN_SAVE_ZOOM && z <= MAX_SAVE_ZOOM;

    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(KEY)); } catch (_) {}
    let pending = saved && (Date.now() - saved.t) < MAX_AGE_MIN * 60000 && zoomOk(saved.zoom) ? saved : null;

    let saveTimer = null, zoneBounds = null, arrow = null, warnBox = null, rafQueued = false, offscreen = false;

    // ---------- unsafe-view warning (reloading now returns to the default view) ----------
    const isUnsafe = () => !!akMap && akMap._loaded && (!zoomOk(akMap.getZoom()) || offscreen);
    function updateWarning(){
        if (pending) return;                  // nothing restored yet: leave the saved view alone
        const unsafe = isUnsafe();
        if (unsafe) localStorage.removeItem(KEY);
        if (!warnBox) { warnBox = document.createElement('div'); warnBox.className = 'ak-view-warn'; document.body.appendChild(warnBox); }
        warnBox.style.display = unsafe ? 'block' : 'none';
    }

    // ---------- save ----------
    function save(){
        if (!akMap || !akMap._loaded || isUnsafe()) return;
        const c = akMap.getCenter();
        localStorage.setItem(KEY, JSON.stringify({ lat: c.lat, lng: c.lng, zoom: akMap.getZoom(), zone: zoneNow(), t: Date.now() }));
    }
    onMap(map => {
        map.on('moveend zoomend', () => {
            queueArrow();
            if (pending) return;               // don't overwrite the saved view before it's been restored
            clearTimeout(saveTimer);
            saveTimer = setTimeout(save, 300);
        });
        map.on('move zoom resize', queueArrow);
        W.addEventListener('pagehide', () => { if (!pending) save(); });
    });

    // ---------- off-screen arrow ----------
    function currentAngle(){
        const r = document.querySelector('.ak-rotor');
        const m = r && /rotate\((-?[\d.]+)deg\)/.exec(r.style.transform || '');
        return m ? parseFloat(m[1]) * Math.PI / 180 : 0;
    }
    function buildArrow(){
        arrow = document.createElement('div');
        arrow.className = 'ak-zone-arrow';
        arrow.title = 'Zone is off screen: click to zoom back to it';
        arrow.textContent = '➜';
        arrow.addEventListener('mousedown', e => e.stopPropagation());
        arrow.addEventListener('click', e => { e.stopPropagation(); if (zoneBounds) akMap.fitBounds(zoneBounds); });
        akMap.getContainer().appendChild(arrow);
    }
    function queueArrow(){
        if (rafQueued) return;
        rafQueued = true;
        requestAnimationFrame(() => { rafQueued = false; updateArrow(); updateWarning(); });
    }
    function updateArrow(){
        offscreen = false;
        const map = akMap;
        if (!map || !zoneBounds || !map._loaded) { if (arrow) arrow.style.display = 'none'; return; }
        if (!arrow) buildArrow();

        const size = map.getSize(), cx = size.x / 2, cy = size.y / 2;
        const a = currentAngle(), cos = Math.cos(a), sin = Math.sin(a);
        const toScreen = p => ({ x: cx + (p.x - cx) * cos - (p.y - cy) * sin, y: cy + (p.x - cx) * sin + (p.y - cy) * cos });
        const corners = [zoneBounds.getNorthWest(), zoneBounds.getNorthEast(), zoneBounds.getSouthEast(), zoneBounds.getSouthWest()]
            .map(ll => toScreen(map.latLngToContainerPoint(ll)));
        const xs = corners.map(p => p.x), ys = corners.map(p => p.y);
        const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);

        const m = innerHeight * MARGIN_VH / 100;
        if (maxX > m && minX < size.x - m && maxY > m && minY < size.y - m) { arrow.style.display = 'none'; return; }
        offscreen = true;

        const tx = (minX + maxX) / 2 - cx, ty = (minY + maxY) / 2 - cy;
        const k = Math.min((cx - ARROW_INSET_PX) / Math.abs(tx || 1e-9), (cy - ARROW_INSET_PX) / Math.abs(ty || 1e-9));
        Object.assign(arrow.style, { left: (cx + tx * k) + 'px', top: (cy + ty * k) + 'px', transform: `rotate(${Math.atan2(ty, tx)}rad)`, display: 'block' });
    }

    // ---------- restore: the page calls fitBounds(zone) on load; swap it for the saved view ----------
    whenReady(() => {
        const L = W.L;
        if (!L || !L.Map) return false;
        const P = L.Map.prototype;
        if (P._akRememberView) return true;
        P._akRememberView = true;

        const origFit = P.fitBounds;
        P.fitBounds = function(bounds, options){
            setMap(this);
            try { zoneBounds = L.latLngBounds(bounds); } catch (_) {}
            queueArrow();
            if (pending && (!SAME_ZONE_ONLY || !pending.zone || pending.zone === zoneNow())) {
                const v = pending;
                pending = null;
                return this.setView([v.lat, v.lng], v.zoom, { animate: false });
            }
            pending = null;
            return origFit.call(this, bounds, options);
        };
        return true;
    });
}
rememberView();


// =====================================================================
// FlyBy anchor: turning the magnet (Track FlyBy) on lets you click where on screen the drone is kept,
// instead of the screen centre. Esc while placing = back to the centre. Saved in localStorage.
// =====================================================================
function flyByAnchor(){
    const KEY = 'akFlyByAnchor';
    let anchor = null;                                   // {x, y} px from the map centre
    try { anchor = JSON.parse(localStorage.getItem(KEY)); } catch (_) {}
    let picking = false;
    W.akAnchor = () => anchor;   // Prev / Next anomaly also centres on this spot
    W.akSetAnchor = a => { anchor = a && (a.x || a.y) ? { x: a.x, y: a.y } : null;   // window layouts restore it
        try { anchor ? localStorage.setItem(KEY, JSON.stringify(anchor)) : localStorage.removeItem(KEY); } catch (_) {} };
    const btn = () => document.getElementById('flyByTrack');
    const tracked = () => !!btn()?.classList.contains('btn-success');

    whenReady(() => {
        const L = W.L, map = akMap;
        if (!L || !map) return false;
        if (map._akAnchor) return true;
        map._akAnchor = true;

        // the page re-centres on the drone (or the FlyBy-selected module) on every FlyBy message while tracking;
        // only those calls are shifted: the centre must be exactly where one of those markers is
        const fb = () => pageSolarGain()?.flyBy;
        const isFlyByCentre = c => { const f = fb(), ll = L.latLng(c);
            return [f?.droneMarker, f?.selectMarker].some(m => m?.getLatLng && ll.equals(m.getLatLng())); };
        const orig = map.setView;
        map.setView = function(center, zoom, options){
            if (anchor && tracked() && isFlyByCentre(center)) {
                const p = this.project(L.latLng(center), zoom).subtract(L.point(anchor.x, anchor.y));
                center = this.unproject(p, zoom);
            }
            return orig.call(this, center, zoom, options);
        };

        // ---- settings ----
        const SNAP_R = 14;          // px: clicking inside the red circle = true centre
        const BLUR = '1.5px';       // map blur while placing
        // ------------------
        const box = map.getContainer();
        const NS = 'http://www.w3.org/2000/svg';

        // overlay over the map while placing: blocks all map clicks, blurs it, shows centre + offset line
        const ov = document.createElement('div');
        ov.style.cssText = `position:fixed;z-index:10000;cursor:crosshair;display:none;backdrop-filter:blur(${BLUR});-webkit-backdrop-filter:blur(${BLUR});background:rgba(0,0,0,.08);`;
        const svg = document.createElementNS(NS, 'svg');
        svg.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:visible';
        const ring = document.createElementNS(NS, 'circle'), line = document.createElementNS(NS, 'line'), dot = document.createElementNS(NS, 'circle');
        ring.setAttribute('r', SNAP_R); ring.setAttribute('fill', 'rgba(239,68,68,.15)'); ring.setAttribute('stroke', '#ef4444'); ring.setAttribute('stroke-width', 2);
        line.setAttribute('stroke', '#ef4444'); line.setAttribute('stroke-width', 2); line.setAttribute('stroke-dasharray', '6 4');
        dot.setAttribute('r', 2.5); dot.setAttribute('fill', '#ef4444');
        // blue copy for the previous spot (hidden when that was the centre)
        const pRing = ring.cloneNode(), pLine = line.cloneNode(), pDot = dot.cloneNode();
        pRing.setAttribute('fill', 'rgba(59,130,246,.15)'); pRing.setAttribute('stroke', '#3b82f6');
        pLine.setAttribute('stroke', '#3b82f6'); pDot.setAttribute('fill', '#3b82f6');
        // labels above the two circles
        const label = (txt, col) => { const t = document.createElementNS(NS, 'text'); t.textContent = txt;
            Object.entries({ 'text-anchor': 'middle', fill: col, 'font-size': 15.5, 'font-weight': 700, 'font-family': 'Arial, sans-serif' }).forEach(([k, v]) => t.setAttribute(k, v));
            return t; };
        const cLabel = label('centre', '#ef4444'), pLabel = label('last', '#3b82f6');
        const prev = [pLine, pRing, pDot, pLabel];
        // recommended 1-3: the middles of the 3 biggest separate stretches of map not covered by our windows.
        // White circles; hovering one shows its stretch (outline, corner dots, lines from the corners to the middle).
        const REC_N = 3, recs = [];   // [{ g (box group), ring, dot, lbl, x, y }]
        for (let i = 0; i < REC_N; i++) {
            const g = document.createElementNS(NS, 'g'), rect = document.createElementNS(NS, 'rect');
            Object.entries({ fill: 'none', stroke: '#fff', 'stroke-width': 2, }).forEach(([k, v]) => rect.setAttribute(k, v));
            g.appendChild(rect); g.style.display = 'none';
            const corners = [0, 1, 2, 3].map(() => { const d = document.createElementNS(NS, 'circle'); d.setAttribute('r', 4); d.setAttribute('fill', '#fff'); g.appendChild(d); return d; });
            const spokes = [0, 1, 2, 3].map(() => { const l = document.createElementNS(NS, 'line'); l.setAttribute('stroke', '#fff'); l.setAttribute('stroke-width', 1.5); g.appendChild(l); return l; });
            const rr = ring.cloneNode(), rd = dot.cloneNode(), lbl = label(`suggested ${i + 1}`, '#fff');
            rr.setAttribute('fill', 'rgba(255,255,255,.15)'); rr.setAttribute('stroke', '#fff'); rd.setAttribute('fill', '#fff');
            recs.push({ g, rect, corners, spokes, ring: rr, dot: rd, lbl, x: 0, y: 0, on: false });
        }
        svg.append(...recs.map(r => r.g), pLine, line, pRing, pDot, ring, dot, ...recs.flatMap(r => [r.ring, r.dot]), pLabel, cLabel, ...recs.map(r => r.lbl));
        ov.appendChild(svg); document.body.appendChild(ov);


        // recommended boxes: always shown faint; hovered = bright outline + corner dots + lines to the middle (soft fade)
        let recRGB = '255,255,255';
        const recTint = a => `rgba(${recRGB},${a})`;
        const BOX_DIM = .18, BOX_LIT = .9, FADE = 'opacity .2s ease';
        function setBoxLit(r, lit){
            for (const el of [r.rect, ...r.corners]) { el.style.transition = FADE; el.style.opacity = lit ? BOX_LIT : BOX_DIM; }
            for (const el of r.spokes) { el.style.transition = FADE; el.style.opacity = lit ? .7 : 0; }
        }
        let c = { x: 0, y: 0 }, last = null;                      // centre / last spot in overlay px (last: null if it was the centre)
        // returns where the click would land: 'centre' / 'last' / 'rec0'..'rec2' (inside a circle: snaps to it) or null
        const setLine = (x, y) => {
            let snap = null;
            if (Math.hypot(x - c.x, y - c.y) <= SNAP_R) { snap = 'centre'; x = c.x; y = c.y; }
            else if (last && Math.hypot(x - last.x, y - last.y) <= SNAP_R) { snap = 'last'; x = last.x; y = last.y; }
            else recs.forEach((r, i) => { if (!snap && r.on && Math.hypot(x - r.x, y - r.y) <= SNAP_R) { snap = 'rec' + i; x = r.x; y = r.y; } });
            line.setAttribute('x2', x); line.setAttribute('y2', y);
            pLine.setAttribute('x2', x); pLine.setAttribute('y2', y);
            ring.setAttribute('fill', snap === 'centre' ? 'rgba(239,68,68,.45)' : 'rgba(239,68,68,.15)');
            pRing.setAttribute('fill', snap === 'last' ? 'rgba(59,130,246,.45)' : 'rgba(59,130,246,.15)');
            recs.forEach((r, i) => { const h = snap === 'rec' + i;
                r.ring.setAttribute('fill', h ? recTint(.45) : recTint(.15));
                setBoxLit(r, h); });   // all boxes faint; the hovered one bright, with its corner lines
            return snap;
        };
        const local = e => { const r = ov.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };

        const stop = () => { picking = false; ov.style.display = 'none'; };
        function startPick(){
            const r = box.getBoundingClientRect();
            Object.assign(ov.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', display: 'block' });
            c = { x: r.width / 2, y: r.height / 2 };
            for (const el of [ring, dot]) { el.setAttribute('cx', c.x); el.setAttribute('cy', c.y); }
            line.setAttribute('x1', c.x); line.setAttribute('y1', c.y);
            const has = !!anchor && (anchor.x || anchor.y), px = c.x + (anchor?.x || 0), py = c.y + (anchor?.y || 0);
            prev.forEach(el => el.style.display = has ? '' : 'none');
            for (const el of [pRing, pDot]) { el.setAttribute('cx', px); el.setAttribute('cy', py); }
            pLine.setAttribute('x1', px); pLine.setAttribute('y1', py);
            last = has ? { x: px, y: py } : null;
            cLabel.setAttribute('x', c.x); cLabel.setAttribute('y', c.y - SNAP_R - 5);
            pLabel.setAttribute('x', px); pLabel.setAttribute('y', py - SNAP_R - 5);
            // recommended: windows on screen -> the biggest separate free stretches of map -> their middles
            const blocks = [...document.querySelectorAll('.ak-panel, .ak-imgs, .ak-tools, .ak-qaw')]
                .filter(el => getComputedStyle(el).display !== 'none' && el.getBoundingClientRect().width > 0)   // (fixed windows have no offsetParent)
                .map(el => { const b = el.getBoundingClientRect(); return { x0: b.left - r.left, x1: b.right - r.left, y0: b.top - r.top, y1: b.bottom - r.top }; });
            const frs = blocks.length ? freeRects({ x0: 0, x1: r.width, y0: 0, y1: r.height }, blocks, REC_N) : [];   // no windows: centre already is
            recs.forEach((rc, i) => {
                const fr = frs[i];
                rc.on = !!fr;
                for (const el of [rc.ring, rc.dot, rc.lbl]) el.style.display = fr ? '' : 'none';
                rc.g.style.display = fr ? '' : 'none'; setBoxLit(rc, false);
                if (!fr) return;
                rc.x = (fr.x0 + fr.x1) / 2; rc.y = (fr.y0 + fr.y1) / 2;
                const x0 = fr.x0 + 4, y0 = fr.y0 + 4, x1 = fr.x1 - 4, y1 = fr.y1 - 4;
                Object.entries({ x: x0, y: y0, width: x1 - x0, height: y1 - y0 }).forEach(([k, v]) => rc.rect.setAttribute(k, v));
                [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].forEach(([x, y], k) => {
                    rc.corners[k].setAttribute('cx', x); rc.corners[k].setAttribute('cy', y);
                    Object.entries({ x1: x, y1: y, x2: rc.x, y2: rc.y }).forEach(([a, v]) => rc.spokes[k].setAttribute(a, v));
                });
                for (const el of [rc.ring, rc.dot]) { el.setAttribute('cx', rc.x); el.setAttribute('cy', rc.y); }
                rc.lbl.setAttribute('x', rc.x); rc.lbl.setAttribute('y', rc.y - SNAP_R - 5);
            });
            // suggested spots: dark on the light map, light on the dark one
            recRGB = document.body.classList.contains('anomaly-darkmode') ? '255,255,255' : '17,17,17';
            const rc0 = `rgb(${recRGB})`;
            for (const rc of recs) {
                rc.rect.setAttribute('stroke', rc0); rc.corners.forEach(d => d.setAttribute('fill', rc0)); rc.spokes.forEach(l => l.setAttribute('stroke', rc0));
                rc.ring.setAttribute('stroke', rc0); rc.ring.setAttribute('fill', recTint(.15)); rc.dot.setAttribute('fill', rc0); rc.lbl.setAttribute('fill', rc0);
            }
            // 'last' label always shown; when the last spot is on the centre or a suggested circle, it goes under that circle
            const onSpot = [c, ...recs.filter(q => q.on)].find(q => Math.hypot(q.x - px, q.y - py) <= SNAP_R);
            pLabel.style.display = '';
            if (onSpot) { pLabel.setAttribute('x', onSpot.x); pLabel.setAttribute('y', onSpot.y + SNAP_R + 17); }
            else { pLabel.setAttribute('x', px); pLabel.setAttribute('y', py - SNAP_R - 5); }
            setLine(c.x + (anchor?.x || 0), c.y + (anchor?.y || 0));      // start from the current spot
            picking = true;
            toast('Click to centre the drone under the mouse (Esc = cancel)');
        }
        const toast = makeToast('ak-anchor-toast', 3000);

        ov.addEventListener('mousemove', e => { const p = local(e); setLine(p.x, p.y); });
        ov.addEventListener('mousedown', e => {
            e.preventDefault(); e.stopPropagation();
            if (e.button !== 0) return;
            const p = local(e), old = anchor || { x: 0, y: 0 };
            const snapped = setLine(p.x, p.y);
            // centre circle = true centre; last circle = keep the last spot (and re-centre on it); else the clicked spot
            const next = snapped === 'centre' ? { x: 0, y: 0 } : snapped === 'last' ? { x: last.x - c.x, y: last.y - c.y }
                : /^rec/.test(snapped || '') ? { x: recs[+snapped.slice(3)].x - c.x, y: recs[+snapped.slice(3)].y - c.y } : { x: p.x - c.x, y: p.y - c.y };
            // move the map now so the drone sits at the new spot without waiting for the next FlyBy update.
            // from the drone's real position (cancels any manual pan); fall back to a relative nudge if it can't be found
            const drone = fb()?.droneMarker?.getLatLng?.();
            if (drone) {
                const pt = map.project(drone, map.getZoom()).subtract(L.point(next.x, next.y));
                map.panTo(map.unproject(pt, map.getZoom()));
            } else map.panBy(L.point(old.x - next.x, old.y - next.y));
            if (snapped === 'centre') { anchor = null; try { localStorage.removeItem(KEY); } catch (_) {} }
            else { anchor = { x: Math.round(next.x), y: Math.round(next.y) }; try { localStorage.setItem(KEY, JSON.stringify(anchor)); } catch (_) {} }
            stop();
        });
        ['click', 'dblclick', 'mouseup', 'contextmenu', 'wheel'].forEach(t => ov.addEventListener(t, e => { e.preventDefault(); e.stopPropagation(); }));

        whenReady(() => { const b = btn(); if (!b) return false; b.title = 'Track FlyBy: click to centre drone under mouse'; return true; });
        document.addEventListener('click', e => {
            if (e.target.closest?.('#flyByTrack')) setTimeout(() => { if (tracked()) startPick(); else stop(); }, 0);
        }, true);
        document.addEventListener('keydown', e => {
            if (picking && e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); stop(); }   // cancel: keep the previous spot
        }, true);
        return true;
    });
}
flyByAnchor();


// =====================================================================
// FlyBy smoothing: when the external program steps frames, the map pans smoothly but the drone icon jumped. It now
// glides with the same timing as the map pan, so it stays put on screen while tracking.
// =====================================================================
function flyBySmooth(){
    // ---- settings ----
    const GLIDE_MS = 250;        // Leaflet's pan time (setView animation)
    const EASE_POWER = 4;        // Leaflet's pan ease-out (1 / easeLinearity 0.25)

    const MAX_GLIDE_PX = 1500;   // jumps further than this on screen just snap
    // ------------------

    whenReady(() => {
        const sg = pageSolarGain(), L = W.L, m = sg?.flyBy?.droneMarker;
        if (!sg || !L || !m || !akMap) return false;

        // ---- drone: click-through (it has no click action; clicks go to the module / defect under it) ----
        if (!m._akNoHit) {
            m._akNoHit = true; m.options.interactive = false;
            const noHit = () => { for (const e of [m._icon, m._shadow, m._path]) if (e) { e.style.pointerEvents = 'none'; e.classList.remove('leaflet-interactive'); } };
            noHit(); m.on('add', noHit);
        }

        // ---- drone: glide to each new position ----
        if (!m._akGlide) {
            m._akGlide = true;
            const set = m.setLatLng.bind(m);
            let raf = 0;
            m.setLatLng = function(ll){
                const to = L.latLng(ll), from = this.getLatLng?.();
                cancelAnimationFrame(raf);
                if (!from || !this._map || akMap.latLngToContainerPoint(from).distanceTo(akMap.latLngToContainerPoint(to)) > MAX_GLIDE_PX) return set(to);
                const t0 = performance.now();
                const step = () => {
                    const t = Math.min(1, (performance.now() - t0) / GLIDE_MS), e = 1 - Math.pow(1 - t, EASE_POWER);
                    set(L.latLng(from.lat + (to.lat - from.lat) * e, from.lng + (to.lng - from.lng) * e));
                    if (t < 1) raf = requestAnimationFrame(step);
                };
                step();
                this._latlng = to;   // anything reading the position (e.g. the magnet) sees the target straight away
                return this;
            };
        }

        return true;
    }, 500, 120000);
}
flyBySmooth();


// =====================================================================
// Move module: move one defect using the page's own flow (select defect -> Move -> click target module)
// API on window.akMove (bottom). Console shortcut: akMoveModule(source, target, opts)
//   source: 'selected' | defect layer | L.LatLng / [lat, lng] (a point inside the defect)
//   target: 'left'|'right'|'up'|'down' | { dir, steps } | { cells: [dx, dy] } | { latlng } (module centre to drop on)
//   opts:   { dryRun } (only show the target ring), { quiet }
//   returns { ok, reason?, from, to, response? }   (never throws)
// =====================================================================
function moveModule(){
    // ---- settings ----
    const SELECT_TIMEOUT_MS = 3000; // wait for Move button to enable after selecting the defect
    const MOVE_MODE_DELAY_MS = 100; // pause after pressing Move before clicking the target
    const SAVE_TIMEOUT_MS = 8000;   // wait for moveDefect.php to answer
    const SETTLE_MS = 150;          // pause after a save so the page can redraw the moved defect
    const DEFECT_PANE = 'sgDefectPane';
    const TABLE_PANE = 'sgTablePane';
    // ------------------

    let marker = null, lastClicked = null, queue = Promise.resolve();

    const waitFor = async (fn, ms, step = 50) => {
        const t = Date.now();
        while (Date.now() - t < ms) { const v = fn(); if (v) return v; await sleep(step); }
        return null;
    };
    const log = (quiet, ...a) => { if (!quiet) console.log('[ak]', ...a); };

    // ---------- layers ----------
    const layersIn = pane => Object.values(akMap._layers).filter(l => l.options && l.options.pane === pane);
    const defectLayers = () => layersIn(DEFECT_PANE).filter(l => l.getLatLngs && !l._layers && l._map);
    const toLp = ll => akMap.latLngToLayerPoint(W.L.latLng(ll));

    // centre + module edge vectors of a single-module defect (layer px, rotation-independent)
    function cell(layer){
        const p = ringPx(layer);
        const c = p.reduce((a, b) => a.add(b), W.L.point(0, 0)).divideBy(p.length);
        const e1 = p[1].subtract(p[0]), e2 = p[p.length - 1].subtract(p[0]);
        let across = Math.abs(e1.x) > Math.abs(e1.y) ? e1 : e2, up = across === e1 ? e2 : e1;
        if (across.x < 0) across = across.multiplyBy(-1);
        if (up.y > 0) up = up.multiplyBy(-1);
        return { c, across, up, corners: p.length };
    }

    // every defect containing a lat/lng (a module can hold several; works off screen)
    const defectsAt = ll => { const p = toLp(ll); return defectLayers().filter(l => pointInRing(p, ringPx(l))); };
    // table under a layer point (Leaflet hit-test: must be on screen)
    const tableAt = lp => layersIn(TABLE_PANE).find(l => l._containsPoint && l._containsPoint(lp)) || null;

    const DIR = { left: [-1, 0], right: [1, 0], up: [0, 1], down: [0, -1] };
    function targetPoint(c, target){
        if (target && target.latlng) return toLp(target.latlng);
        let d;
        if (typeof target === 'string') d = DIR[target];
        else if (target && target.dir) d = DIR[target.dir] && DIR[target.dir].map(v => v * (target.steps || 1));
        else if (target && target.cells) d = target.cells;
        return d ? c.c.add(c.across.multiplyBy(d[0])).add(c.up.multiplyBy(d[1])) : null;
    }

    function resolveSource(src){
        if (src === 'selected') {
            if (lastClicked && !lastClicked._map) lastClicked = null; // moved defects get a new layer
            return lastClicked;
        }
        if (src && src.getLatLngs) return src._map ? src : null;
        try { return defectsAt(src)[0] || null; } catch (_) { return null; }
    }

    // ---------- page interaction ----------
    function fireClick(layer, latlng){
        const lp = akMap.latLngToLayerPoint(latlng), cp = akMap.layerPointToContainerPoint(lp);
        const r = akMap.getContainer().getBoundingClientRect();
        const oe = new W.MouseEvent('click', { bubbles: true, clientX: r.left + cp.x, clientY: r.top + cp.y });
        layer.fire('click', { latlng, layerPoint: lp, containerPoint: cp, originalEvent: oe }, true);
    }

    function waitForSave(){
        return new Promise(res => {
            const $ = W.jQuery;
            const t = setTimeout(() => { $(W.document).off('ajaxComplete', h); res(null); }, SAVE_TIMEOUT_MS);
            function h(e, xhr, s){
                if (!s || !/moveDefect\.php/.test(s.url)) return;
                clearTimeout(t); $(W.document).off('ajaxComplete', h);
                res({ status: xhr.status, body: xhr.responseJSON || xhr.responseText, sent: s.data });
            }
            $(W.document).on('ajaxComplete', h);
        });
    }

    function showRing(latlng, ok){
        clearRing();
        marker = W.L.circleMarker(latlng, { radius: 6, color: ok ? GREEN : RED, weight: 3, fill: false, interactive: false }).addTo(akMap);
    }
    function clearRing(){ if (marker) { marker.remove(); marker = null; } }

    // ---------- the move ----------
    async function moveOne(source, target, { dryRun = false, quiet = false } = {}){
        const fail = (reason, extra) => { log(quiet, 'move skipped:', reason); return { ok: false, reason, ...extra }; };
        try { await getMap(); } catch (e) { return fail('map not found'); }

        const layer = resolveSource(source);
        if (!layer) return fail(source === 'selected' ? 'no defect clicked' : 'no defect at source');
        const c = cell(layer);
        if (c.corners !== 4) return fail(`defect has ${c.corners} corners (multi-module): not supported`);

        const tLp = targetPoint(c, target);
        if (!tLp) return fail('bad target');
        const from = akMap.layerPointToLatLng(c.c), to = akMap.layerPointToLatLng(tLp);
        const table = tableAt(tLp);
        showRing(to, !!table);
        if (!table) return fail('no module under target (off screen or gap)', { from, to });
        if (dryRun) { log(quiet, 'dry run ok', { from, to }); return { ok: true, dryRun: true, from, to }; }

        // 1. select defect
        fireClick(layer, from);
        const moveBtn = await waitFor(() => { const b = W.document.getElementById('Move'); return b && !b.disabled && b; }, SELECT_TIMEOUT_MS);
        if (!moveBtn) { clearRing(); return fail('defect did not select (Move not enabled)', { from, to }); }

        // 2. move mode
        moveBtn.click();
        await sleep(MOVE_MODE_DELAY_MS);

        // 3. click target module, wait for the save
        const saved = waitForSave();
        fireClick(table, to);
        const r = await saved;
        clearRing();
        if (!r) return fail(`no moveDefect.php response within ${SAVE_TIMEOUT_MS / 1000} s`, { from, to });
        if (r.status !== 200) return fail(`server returned ${r.status}`, { from, to, response: r });

        if (layer === lastClicked) lastClicked = null;
        await sleep(SETTLE_MS);
        log(quiet, 'moved', { from, to, sent: r.sent });
        return { ok: true, from, to, response: r };
    }

    // calls are queued so two moves never overlap
    function moveDefect(source, target, opts){
        const run = queue.then(() => moveOne(source, target, opts));
        queue = run.catch(() => {});
        return run;
    }

    // record clicks on individual defect polygons (their LayerGroup doesn't propagate events)
    whenReady(() => {
        const L = W.L;
        if (!L || !L.Evented) return false;
        const E = L.Evented.prototype;
        if (E._akMoveModule) return true;
        E._akMoveModule = true;
        const origFire = E.fire;
        E.fire = function(type){
            if (type === 'click' && this.options && this.options.pane === DEFECT_PANE && this.getLatLngs && !this._layers) {
                lastClicked = this;
                setMap(this._map);
            }
            return origFire.apply(this, arguments);
        };
        return true;
    });

    // ---- API ----
    W.akMove = {
        moveDefect,                                          // (source, target, opts) -> Promise<result>
        defectAt: ll => (akMap ? defectsAt(ll)[0] || null : null), // first defect layer containing a lat/lng
        defectsAt: ll => (akMap ? defectsAt(ll) : []),       // all defect layers containing a lat/lng
        cell,                                                // { c, across, up, corners } in layer px
        defectLayers: () => (akMap ? defectLayers() : []),
        tableAt: ll => (akMap ? tableAt(toLp(ll)) : null),
        selected: () => resolveSource('selected'),
        getMap,
    };
    W.akMoveModule = moveDefect; // console shortcut
}
moveModule();


// =====================================================================
// Block move: move every defect in a block of modules by the same offset (uses window.akMove)
//   B (key or panel button)  enter block mode; press again to cancel
//   click 1  anchor module (stays put)
//   click 2  opposite corner, any direction: red outline, ✕ on modules holding a defect
//   click 3  destination anchor (green preview while hovering) -> confirm -> moves run -> keep / undo
//   Esc      cancel while picking; while moving, Esc/Space/Ctrl+R/F5 ask first
//   window.akBlockMove = { start, cancel, mode }   window.akBlockLast = record of the last run
// =====================================================================
function blockMove(){
    // ---- settings ----
    const KEY = 'b';
    const MAX_CELLS = 2000;          // refuse silly blocks
    const MAX_PREVIEW_X = 400;       // above this many cells the hover preview shows the outline only
    const TABLE_PANE = 'sgTablePane';
    const MARK_PANE = 'akBlockPane'; // our own pane above the defects
    // ------------------

    const toast = makeToast('ak-toast-bottom', 2200);
    const err = msg => toast(msg, 'rgba(220,38,38,.92)');
    const L = () => W.L;
    const dot = (a, b) => a.x * b.x + a.y * b.y;
    const len = a => Math.hypot(a.x, a.y);

    let map = null, marks = null, preview = null, lastPreviewKey = null;
    let mode = 'off';  // off | anchor | extent | dest | dest-set | running
    let block = null;  // filled by onFirstClick / onSecondClick / onDestClick

    function setMode(m){
        mode = m;
        const c = map && map.getContainer();
        if (!c) return;
        c.classList.toggle('ak-block-anchor', m === 'anchor');
        c.classList.toggle('ak-block-extent', m === 'extent');
        c.classList.toggle('ak-block-dest', m === 'dest');
        if (m !== 'extent' && m !== 'dest') clearPreview();
    }

    // ---------- geometry (layer px) ----------
    const tables = () => Object.values(map._layers).filter(l => l.options && l.options.pane === TABLE_PANE && l.getLatLngs && !l._layers);
    const tableAtPx = p => tables().find(t => pointInRing(p, ringPx(t))) || null;

    // module size/orientation: taken from the nearest single-module defect
    function moduleVectors(nearPx){
        const ds = W.akMove.defectLayers().map(l => W.akMove.cell(l)).filter(c => c.corners === 4);
        if (!ds.length) return null;
        ds.sort((a, b) => a.c.distanceTo(nearPx) - b.c.distanceTo(nearPx));
        return { across: ds[0].across, up: ds[0].up };
    }

    // table's bottom-left corner in module axes
    function tableOrigin(tbl, v){
        const ua = v.across.divideBy(len(v.across)), uu = v.up.divideBy(len(v.up));
        let best = null;
        for (const q of ringPx(tbl)) { const s = dot(q, ua) + dot(q, uu); if (!best || s < best.s) best = { q, s }; }
        return best.q;
    }

    // snap a layer-px point to the centre of the module it's on
    function snapModule(p, v){
        const tbl = tableAtPx(p);
        if (!tbl) return null;
        const o = tableOrigin(tbl, v), d = p.subtract(o);
        const i = Math.floor(dot(d, v.across) / dot(v.across, v.across));
        const j = Math.floor(dot(d, v.up) / dot(v.up, v.up));
        const c = o.add(v.across.multiplyBy(i + 0.5)).add(v.up.multiplyBy(j + 0.5));
        return pointInRing(c, ringPx(tbl)) ? { tbl, c } : null;
    }

    // module vectors at the current zoom (measured at block.z)
    function vecs(){
        const k = map.getZoomScale(map.getZoom(), block.z);
        return { across: block.across.multiplyBy(k), up: block.up.multiplyBy(k) };
    }

    // block between the anchor and point c (module centres); origin = bottom-left cell, (ai, aj) = anchor's cell
    function blockBetween(c){
        const { across, up } = vecs();
        const A = map.latLngToLayerPoint(block.first), d = c.subtract(A);
        const dx = Math.round(dot(d, across) / dot(across, across));
        const dy = Math.round(dot(d, up) / dot(up, up));
        const origin = A.add(across.multiplyBy(Math.min(0, dx))).add(up.multiplyBy(Math.min(0, dy)));
        return { origin, nx: Math.abs(dx) + 1, ny: Math.abs(dy) + 1, ai: Math.max(0, -dx), aj: Math.max(0, -dy), across, up };
    }
    // destination block whose anchor cell lands on point a
    function destBlock(a){
        const { across, up } = vecs();
        return { origin: a.subtract(across.multiplyBy(block.ai)).subtract(up.multiplyBy(block.aj)), nx: block.nx, ny: block.ny, across, up };
    }
    const cellPx = (b, i, j) => b.origin.add(b.across.multiplyBy(i)).add(b.up.multiplyBy(j));
    function outlineLatLngs(b){
        const h = (fi, fj) => map.layerPointToLatLng(cellPx(b, fi, fj));
        return [h(-0.5, -0.5), h(b.nx - 0.5, -0.5), h(b.nx - 0.5, b.ny - 0.5), h(-0.5, b.ny - 0.5)];
    }

    // ---------- markers ----------
    function ensureLayers(){
        if (!map.getPane(MARK_PANE)) {
            const p = map.createPane(MARK_PANE);
            p.style.zIndex = 690;
            p.style.pointerEvents = 'none';
        }
        if (!marks) marks = L().layerGroup().addTo(map);
        if (!preview) preview = L().layerGroup().addTo(map);
    }
    const iconCache = {};
    const icon = (svg, size) => iconCache[svg + size] || (iconCache[svg + size] = L().divIcon({
        className: 'ak-block-mark', iconSize: [size, size], iconAnchor: [size / 2, size / 2],
        html: `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 28 28">${svg}</svg>`,
    }));
    function mark(group, latlng, svg, size = 20){
        ensureLayers();
        L().marker(latlng, { icon: icon(svg, size), pane: MARK_PANE, interactive: false, keyboard: false }).addTo(group);
    }
    function polygon(group, latlngs, col, dashed){
        ensureLayers();
        L().polygon(latlngs, { pane: MARK_PANE, interactive: false, color: col, weight: 2.5, fillColor: col, fillOpacity: 0.06,
            dashArray: dashed ? '6 5' : null }).addTo(group);
    }
    const outline = (group, b, dashed, col = RED) => polygon(group, outlineLatLngs(b), col, dashed);
    const landMark = (group, p) => { const ok = tableAtPx(p); mark(group, map.layerPointToLatLng(p), ok ? ICON.dot : ICON.x, ok ? 14 : 18); return !!ok; };
    const clearMarks = () => { if (marks) marks.clearLayers(); };
    const clearPreview = () => { if (preview) preview.clearLayers(); lastPreviewKey = null; };

    // ---------- flow ----------
    function start(){
        if (mode === 'running') return;
        if (mode !== 'off') { cancel('Block move cancelled'); return; }
        if (!map) { err('Block move: map not ready'); return; }
        clearMarks(); clearPreview(); block = null;
        setMode('anchor');
        toast('Block move: click the anchor module');
    }

    function cancel(msg){
        setMode('off'); block = null; clearMarks(); clearPreview();
        W.akBlock = null;
        if (msg) toast(msg);
    }

    function onFirstClick(latlng){
        const p = map.latLngToLayerPoint(latlng);
        const v = moduleVectors(p);
        if (!v) { cancel(); err('Block move: no single-module defect on the map to measure module size from'); return; }
        const s = snapModule(p, v);
        if (!s) { cancel(); err('Block move: that isn\'t a module (cancelled)'); return; }
        block = { first: map.layerPointToLatLng(s.c), across: v.across, up: v.up, z: map.getZoom() };
        clearMarks();
        mark(marks, block.first, ICON.anchor, 24);
        setMode('extent');
        toast('Anchor set: click the opposite corner of the block');
    }

    // hover preview of the source block (UI only)
    function drawPreview(e){
        const s = snapModule(map.latLngToLayerPoint(map.mouseEventToLatLng(e)), vecs());
        if (!s) { if (lastPreviewKey) clearPreview(); return; }
        const b = blockBetween(s.c);
        const key = `${Math.round(b.origin.x)},${Math.round(b.origin.y)},${b.nx},${b.ny}`;
        if (key === lastPreviewKey) return;
        clearPreview();
        lastPreviewKey = key;
        outline(preview, b, true);
        if (b.nx * b.ny > MAX_PREVIEW_X) return;
        for (let j = 0; j < b.ny; j++) for (let i = 0; i < b.nx; i++)
            if (i !== b.ai || j !== b.aj) mark(preview, map.layerPointToLatLng(cellPx(b, i, j)), ICON.xFaint, 16);
    }

    function onSecondClick(latlng){
        const s = snapModule(map.latLngToLayerPoint(latlng), vecs());
        if (!s) { err('Block move: that isn\'t a module: pick the opposite corner again'); return; }
        const b = blockBetween(s.c);
        if (b.nx * b.ny > MAX_CELLS) { err(`Block move: too big (${b.nx * b.ny} modules)`); return; }

        // every cell centre must land on a module
        const cells = [], missing = [];
        for (let j = 0; j < b.ny; j++) for (let i = 0; i < b.nx; i++) {
            const c = cellPx(b, i, j);
            (tableAtPx(c) ? cells : missing).push({ i, j, ll: map.layerPointToLatLng(c) });
        }
        clearPreview();
        if (missing.length) {
            err(`Block move: ${missing.length} of ${b.nx * b.ny} cells have no module under them: pick a different corner`);
            missing.forEach(m => mark(preview, m.ll, ICON.bad, 12));
            setTimeout(() => { if (mode === 'extent') clearPreview(); }, 1500);
            return;
        }

        // every defect in the block (a module can hold several)
        const defects = [];
        for (const c of cells)
            for (const d of W.akMove.defectsAt(c.ll))
                if (W.akMove.cell(d).corners === 4 && !defects.some(x => x.layer === d)) defects.push({ ...c, layer: d });

        Object.assign(block, {
            origin: map.layerPointToLatLng(b.origin), ai: b.ai, aj: b.aj, nx: b.nx, ny: b.ny,
            defects, outline: outlineLatLngs(b),
        });

        clearMarks();
        outline(marks, b, false);
        defects.forEach(d => (d.i !== b.ai || d.j !== b.aj) && mark(marks, d.ll, ICON.x, 18)); // anchor cell keeps just the anchor
        mark(marks, block.first, ICON.anchor, 24);
        setMode('dest');
        toast(`Source block: ${b.nx} × ${b.ny} modules, ${defects.length} defect${defects.length === 1 ? '' : 's'}. Now click the destination anchor`);
        W.akBlock = block; // for console inspection
    }

    // hover preview of the destination (UI only): green dot = lands on a module, red ✕ = off a module
    function drawDestPreview(e){
        const raw = map.latLngToLayerPoint(map.mouseEventToLatLng(e));
        const s = snapModule(raw, vecs());
        const key = s ? `${Math.round(s.c.x)},${Math.round(s.c.y)}` : 'raw';
        if (s && key === lastPreviewKey) return;
        const a = s ? s.c : raw;
        const b = destBlock(a);
        clearPreview();
        lastPreviewKey = key;
        outline(preview, b, true, GREEN);
        mark(preview, map.layerPointToLatLng(a), ICON.anchorGreen, 24);
        if (s) block.defects.forEach(d => landMark(preview, cellPx(b, d.i, d.j)));
    }

    function onDestClick(latlng){
        const s = snapModule(map.latLngToLayerPoint(latlng), vecs());
        if (!s) { err('Block move: pick a module for the destination anchor'); return; }
        const { across, up } = vecs();
        const b = destBlock(s.c);
        // destination exactly on top of the source would move every defect onto itself forever
        if (b.origin.distanceTo(map.latLngToLayerPoint(block.origin)) < 0.5 * Math.min(len(across), len(up))) {
            err('Block move: destination is the same as the source: pick a different module'); return;
        }

        clearPreview();
        outline(marks, b, false, GREEN);
        mark(marks, map.layerPointToLatLng(s.c), ICON.anchorGreen, 24);
        const targets = block.defects.map(d => {
            const p = cellPx(b, d.i, d.j);
            return { ...d, to: map.layerPointToLatLng(p), ok: landMark(marks, p) };
        });
        block.dest = { anchor: map.layerPointToLatLng(s.c), outline: outlineLatLngs(b), targets };
        setMode('dest-set');

        const good = targets.filter(t => t.ok).length, bad = targets.length - good;
        if (!good) { cancel(); err('Block move: no defect would land on a module (cancelled)'); return; }
        setTimeout(() => { // let the markers paint before the blocking dialog
            if (mode !== 'dest-set') return;
            const ok = W.confirm(`Move ${good} defect${good === 1 ? '' : 's'} to the green block?` +
                (bad ? `\n\n${bad} defect${bad === 1 ? '' : 's'} would land off a module and will be skipped.` : '') +
                '\n\nThis saves each move to the database. When it finishes you can undo the whole move in one click.');
            if (ok) runMoves(b); else cancel('Block move cancelled');
        }, 50);
    }

    // ---------- run ----------
    let abort = false, guardOpen = false, passThrough = false;
    const plural = n => `${n} defect${n === 1 ? '' : 's'}`;
    const tail = r => (r.failed ? `, ${r.failed} failed (see console)` : '') + (r.stopped ? ', stopped early' : '');

    // plan: [{ from, to, n? }] (n = max defects to take from that module), run in order
    async function runPlan(plan, label){
        setMode('running'); abort = false;
        akSpin(document.querySelector('.ak-panel [data-act="block"]'));   // block move started
        W.addEventListener('beforeunload', onUnload);
        const done = [];   // what actually moved, per module (used for undo)
        let moved = 0, failed = 0, k = 0;
        for (const s of plan) {
            k++;
            let here = 0;
            // keep moving until the module is empty: stacked defects may only get their own layer after the one above moves
            for (let guard = 0; guard < 20 && !abort && (s.n === undefined || here < s.n); guard++) {
                const layer = W.akMove.defectsAt(s.from)[0];
                if (!layer) break;
                toast(`${label}: module ${k} of ${plan.length}, ${moved} moved…`);
                const r = await W.akMove.moveDefect(layer, { latlng: s.to }, { quiet: true });
                if (r.ok) { moved++; here++; }
                else { failed++; console.warn('[ak] block move skipped', r.reason, s); break; }
            }
            if (here) done.push({ from: s.from, to: s.to, n: here });
            if (abort) break;
        }
        W.removeEventListener('beforeunload', onUnload);
        return { moved, failed, stopped: abort, done };
    }

    async function runMoves(b){
        // furthest along the shift goes first, so a module is only moved into after it has been emptied
        const shift = b.origin.subtract(map.latLngToLayerPoint(block.origin));
        const along = t => dot(map.latLngToLayerPoint(t.ll), shift);
        const plan = [];  // one entry per module (stacked defects share a cell)
        for (const t of block.dest.targets.filter(t => t.ok).sort((a, c) => along(c) - along(a)))
            if (!plan.some(c => c.i === t.i && c.j === t.j)) plan.push({ i: t.i, j: t.j, from: t.ll, to: t.to });

        const r = await runPlan(plan, 'Moving');
        const record = { source: block.outline, dest: block.dest.outline, moves: r.done, at: new Date() };
        W.akBlockLast = record;
        cancel();
        if (!r.moved) { err(`Nothing moved${tail(r)}`); return; }
        keepOrUndo(record, `Moved ${plural(r.moved)}${tail(r)}.`);
    }

    // after a run: keep, or undo by replaying the record backwards (dest -> source, reverse order)
    async function keepOrUndo(record, summary){
        clearMarks();
        polygon(marks, record.source, RED);
        polygon(marks, record.dest, GREEN);
        await sleep(50);   // let the outlines paint before the blocking dialog
        if (W.confirm(`${summary}\n\nKeep these moves?\n\nOK = keep\nCancel = undo (move everything back)`)) {
            clearMarks(); toast(`Kept. ${summary}`); return;
        }
        akSpin(document.querySelector('.ak-panel [data-act="block"]'));   // undo started
        const r = await runPlan(record.moves.slice().reverse().map(m => ({ from: m.to, to: m.from, n: m.n })), 'Undoing');
        clearMarks(); setMode('off');
        (r.failed || r.stopped ? err : toast)(`Undone: ${plural(r.moved)} moved back${tail(r)}`);
    }

    // ---------- interruption guard (only while moving) ----------
    function onUnload(e){ e.preventDefault(); e.returnValue = ''; return ''; }
    const isReload = e => e.key === 'F5' || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'r');
    function guardKey(e){
        if (mode !== 'running' || passThrough || !(e.key === 'Escape' || e.key === ' ' || isReload(e))) return;
        e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
        if (e.type !== 'keydown' || e.repeat || guardOpen) return;
        guardOpen = true;
        const what = e.key === 'Escape' ? 'Stop' : e.key === ' ' ? 'Stop (Space)' : 'Reload';
        const copy = { key: e.key, code: e.code, keyCode: e.keyCode, which: e.which, bubbles: true, cancelable: true };
        const target = e.target;
        setTimeout(() => {   // out of the key handler so the dialog doesn't swallow the keyup oddly
            // OK (the default) is the safe choice: keep moving
            const stop = !W.confirm('Moving in progress.\n\nInterrupting now means you may not be able to undo. ' +
                'Let it finish and you can undo everything at the end.\n\n' +
                `OK = keep moving\nCancel = ${what.toLowerCase()} anyway`);
            guardOpen = false;
            if (!stop || mode !== 'running') return;
            abort = true;
            if (what === 'Reload') { W.removeEventListener('beforeunload', onUnload); W.location.reload(); return; }
            err('Stopping after the current move…');
            if (e.key === ' ') {   // hand the Space press on to the page
                passThrough = true;
                try { target.dispatchEvent(new KeyboardEvent('keydown', copy)); } finally { passThrough = false; }
            }
        });
    }

    // ---------- input ----------
    let downAt = null, rafPending = false, lastMove = null;
    const picking = () => mode === 'anchor' || mode === 'extent' || mode === 'dest';
    function inMap(e){
        const c = map.getContainer();
        return e.target && c.contains(e.target) && !e.target.closest?.('.leaflet-control-container');
    }

    function onMove(e){
        if ((mode !== 'extent' && mode !== 'dest') || !inMap(e)) return;
        lastMove = e;
        if (rafPending) return;
        rafPending = true;
        requestAnimationFrame(() => {
            rafPending = false;
            if (mode === 'extent') drawPreview(lastMove); else if (mode === 'dest') drawDestPreview(lastMove);
        });
    }

    function onClick(e){
        if (!picking() || !inMap(e)) return;
        e.stopPropagation(); e.preventDefault();            // keep the page from selecting things
        if (downAt && Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 5) return; // was a pan
        const ll = map.mouseEventToLatLng(e);               // rotation-aware (rotateMap patches this)
        if (mode === 'anchor') onFirstClick(ll);
        else if (mode === 'extent') onSecondClick(ll);
        else onDestClick(ll);
    }

    function onKey(e){
        if (mode === 'running') return;                     // handled by guardKey
        const a = document.activeElement;
        if (a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.tagName === 'SELECT' || a.isContentEditable)) return;
        if (e.key === 'Escape' && mode !== 'off') { e.preventDefault(); cancel('Block move cancelled'); return; }
        if (e.ctrlKey || e.altKey || e.metaKey || e.shiftKey || e.repeat || e.key.toLowerCase() !== KEY) return;
        e.preventDefault(); e.stopPropagation();
        start();
    }

    W.akBlockMove = { start, cancel: () => mode !== 'running' && cancel('Block move cancelled'), mode: () => mode };

    onMap(m => {
        map = m;
        document.addEventListener('keydown', onKey, true);
        ['keydown', 'keyup', 'keypress'].forEach(t => W.addEventListener(t, guardKey, true)); // window capture: before the page's handlers
        document.addEventListener('mousedown', e => { if (picking()) downAt = { x: e.clientX, y: e.clientY }; }, true);
        document.addEventListener('mousemove', onMove, true);
        document.addEventListener('click', onClick, true);
        document.addEventListener('dblclick', e => { if (picking() && inMap(e)) { e.stopPropagation(); e.preventDefault(); } }, true);
    });
}
blockMove();


// =====================================================================
// Defect filters: the page's "Filter by defect or status" box + our "Filter by root cause" box next to it.
//   Anything that doesn't match is dimmed (the page's own handler re-downloaded the zone with the filter and only ran
//   when a zone was picked in the navbar; it's replaced by this client-side dim).
//   Within a box: any of the picks. Across types / statuses / root causes: all must match.
//   Root cause list = causes present in the current zone (or site wide with "All Zones"), with counts.
// =====================================================================

function defectFilter(){
    const BOX_W = '200px';   // width of each filter box (the page's was 400px)
    let types = new Set(), statuses = new Set(), causes = new Set(), timer = null, causeEl = null;
    const typeEl = () => document.getElementById('defectTypeFilter');
    const picked = el => [...(el?.selectedOptions || [])].map(o => o.value);
    const active = () => types.size > 0 || statuses.size > 0 || causes.size > 0;
    // root causes are per defect type (Soiling is a different id under Hot Spot and under MHC), so they're matched by name
    const causeOf = d => causeName(d.rootCauseId);
    // QA status colours; any status not listed gets a hashed colour
    const STATUS_COLOURS = { ready: '#16a34a', review: '#dc2626' };
    const statusColour = s => STATUS_COLOURS[s] || causePalette([s])[s];
    const match = d => (!types.size || types.has(String(d.defectTypeId)))
        && (!statuses.size || statuses.has(d.qaStatus || 'ready'))
        && (!causes.size || causes.has(causeOf(d)));
    W.akFilter = { active: () => active(), match };   // Prev / Next skip anomalies the filters dim

    // anomalies in scope: the current zone, or everything loaded when "All Zones" (-1) / no zone is selected
    function inScope(){
        const all = pageDefects();
        const zoneSel = document.getElementById('selectedZone')?.value;
        const zone = (document.getElementById('zoneId')?.textContent || '').trim();
        return zoneSel && zoneSel !== '-1' && zone ? all.filter(e => !e.zone || e.zone === zone) : all;
    }

    function read(){
        const v = picked(typeEl());
        types = new Set(v.filter(x => !x.startsWith('status:')));
        statuses = new Set(v.filter(x => x.startsWith('status:')).map(x => x.slice(7)));
        causes = new Set(picked(causeEl));
    }
    function apply(){
        const ok = new Map();   // layer -> any anomaly on that module matches
        for (const e of pageDefects()) ok.set(e.layer, ok.get(e.layer) || match(e.defect));
        for (const [layer, m] of ok) layer._path?.classList.toggle('ak-dim', active() && !m);
    }

    // hover preview: hovering a list entry shows that entry as if it were the only filter. Matching modules light up
    // in that entry's colour (type / status / cause swatch), everything else is darkened, current filters ignored.
    let previewed = [], previewKey = null;   // previewKey: the entry currently shown (one for the whole list, not per row)
    function previewEnd(){
        previewKey = null;
        document.body.classList.remove('ak-preview');
        for (const p of previewed) { p.classList.remove('ak-pshow'); p.style.fill = ''; }
        previewed = [];
    }
    function preview(value, fromCause, colour){
        const k = previewKey;
        previewEnd();
        previewKey = k;
        const test = fromCause ? d => causeOf(d) === value
            : value.startsWith('status:') ? d => (d.qaStatus || 'ready') === value.slice(7)
            : d => String(d.defectTypeId) === value;
        const hit = new Set();
        for (const e of pageDefects()) if (test(e.defect)) hit.add(e.layer);
        for (const l of hit) { const p = l._path; if (!p) continue;
            p.classList.add('ak-pshow'); if (colour) p.style.fill = colour; previewed.push(p); }
        document.body.classList.add('ak-preview');
    }
    document.addEventListener('mouseover', e => {
        const li = e.target.closest?.('.select2-results__option');
        const ul = li?.closest('#select2-defectTypeFilter-results, #select2-akRootCauseFilter-results');
        if (!ul) { if (previewed.length || document.body.classList.contains('ak-preview')) previewEnd(); return; }
        // select2 doesn't keep the option in jQuery data; its li id is "select2-<select>-result-<rand>-<value>"
        const value = (/-result-[^-]+-(.*)$/.exec(li.id || '') || [])[1];
        const sel = document.getElementById(ul.id.includes('akRootCause') ? 'akRootCauseFilter' : 'defectTypeFilter');
        const opt = value != null && [...(sel?.options || [])].find(o => o.value === value);
        const key = ul.id + '|' + (opt && opt.value);
        if (!opt || key === previewKey) return;          // same entry still hovered
        previewKey = key;
        preview(opt.value, ul.id.includes('akRootCause'), opt.dataset.akColour);
    });
    W.jQuery?.(document).on('select2:close.akPreview', previewEnd);

    // counts per option: unique anomalies (a group counts once) in scope, "14 (13%)"
    function countBy(keyOf){
        const sets = {}, all = new Set();
        for (const e of inScope()) {
            const id = e.num || e.module?.id || e.ll.toString();
            all.add(id);
            (sets[keyOf(e.defect)] ||= new Set()).add(id);
        }
        const out = {};
        for (const k in sets) out[k] = `${sets[k].size} (${(sets[k].size / (all.size || 1) * 100).toFixed(1)}%)`;
        return out;
    }
    const zero = '0 (0.0%)';

    // the page's type / status options just get a count (their text is left alone)
    function countTypes(){
        const t = countBy(d => String(d.defectTypeId)), s = countBy(d => 'status:' + (d.qaStatus || 'ready'));
        for (const o of typeEl()?.options || []) {
            o.dataset.akCount = (o.value.startsWith('status:') ? s : t)[o.value] || zero;
            const col = o.value.startsWith('status:') ? statusColour(o.value.slice(7)) : DEFECT_TYPE_COLOURS[o.value];
            if (col) o.dataset.akColour = col;
        }
    }

    // root cause options: causes present in scope, most common first; keeps the current picks
    function fillCauses(){
        if (!causeEl) return;
        const counts = countBy(causeOf);   // keyed by cause name: "Soiling" under Hot Spot and under MHC is one option
        const pal = causePalette(pageDefects().map(e => causeOf(e.defect)));   // same colours as the leaf mode
        const keep = new Set(picked(causeEl));
        const esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
        const html = Object.keys(counts).sort((a, b) => parseFloat(counts[b]) - parseFloat(counts[a]))
            .map(n => `<option value="${esc(n)}" data-ak-count="${counts[n]}" data-ak-colour="${pal[n] || ''}"${keep.has(n) ? ' selected' : ''}>${esc(n)}</option>`).join('');
        if (html === causeEl._akHtml) return;
        causeEl._akHtml = html;
        causeEl.innerHTML = html;
        W.jQuery(causeEl).trigger('change.select2');   // redraw select2's chips only
    }

    const refresh = () => { clearTimeout(timer); timer = setTimeout(() => { countTypes(); fillCauses(); read(); if (active()) apply(); }, 100); };

    // dropdown rows: name left, count right (the chips in the box show the name only)
    const row = o => {
        if (!o.element) return o.text;
        const r = document.createElement('span'), sw = document.createElement('span'), n = document.createElement('span'), c = document.createElement('span');
        const col = o.element.dataset.akColour;
        r.className = 'ak-opt'; sw.className = 'ak-sw'; n.textContent = o.text; c.textContent = o.element.dataset.akCount || '';
        if (col) { sw.style.background = col; r.style.background = `color-mix(in srgb, ${col} 22%, transparent)`; }   // swatch + tinted row
        r.append(sw, n, c);
        return W.jQuery(r);
    };
    const s2 = placeholder => ({ closeOnSelect: false, multiple: true, placeholder, width: BOX_W, dropdownAutoWidth: true, templateResult: row });

    whenReady(() => {
        const $ = W.jQuery, el = typeEl();
        if (!$ || !el || !akMap || !$(el).data('select2')) return false;   // select2 is set up right after the page's handler
        ($._data(el, 'events')?.change || []).filter(h => !h.namespace).forEach(h => $(el).off('change', h.handler));
        $(el).select2('destroy').select2(s2('-- Filter by defect or status --'));   // same box, plus counts + our width
        $(el).on('change.akFilter', () => { read(); apply(); });

        causeEl = document.createElement('select');
        causeEl.id = 'akRootCauseFilter';
        causeEl.multiple = true;
        $(el).next('.select2-container').after(causeEl);
        $(causeEl).select2(s2('-- Filter by root cause --'));
        $(causeEl).on('change.akFilter', () => { read(); apply(); });

        // zone changes (navbar, hierarchy, flyby...) all end in the page writing the zone name into #zoneId
        akMap.on('layeradd layerremove', refresh);           // zone loads, new / moved anomalies
        $('#selectedZone').on('change.akFilter', refresh);
        const zoneEl = document.getElementById('zoneId');
        if (zoneEl) new MutationObserver(refresh).observe(zoneEl, { childList: true, characterData: true, subtree: true });
        countTypes(); fillCauses(); read(); apply();
        return true;
    }, 300, 60000);
}
defectFilter();


// =====================================================================
// Root cause colours: the leaf button on the panel colours anomalies by root cause instead of defect type.
//   Each cause's hue order comes from a hash of its name; the causes used on this site are then spaced evenly round
//   the colour wheel. Same set of causes = same colours on every site. Colours are fully saturated, with lightness
//   chosen so overall brightness stays away from white / black (so dark mode inverts cleanly).
// =====================================================================
function causePalette(names){
    // ---- settings ----
    const SAT = 95;                           // % saturation: vivid, not muddy
    const Y_MIN = 0.10, Y_MAX = 0.55;         // allowed perceived brightness (0 black .. 1 white), on the colour as a whole
    const SPLIT_AT = 7;                       // with this many causes or more, alternate light / dark between neighbours
    // ------------------
    const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h; };
    const list = [...new Set(names)].sort().map(n => ({ n, h: hash(n) % 360 }));
    const n = list.length;
    if (!n) return {};

    // hues: keep the hash order round the wheel, but space them EVENLY (max separation for this site's set).
    // the whole ring is rotated to sit as close as possible to the hashed hues, so colours stay stable per cause set.
    list.sort((a, b) => a.h - b.h || (a.n < b.n ? -1 : 1));
    const step = 360 / n;
    let sx = 0, sy = 0;
    list.forEach((x, i) => { const r = (x.h - i * step) * Math.PI / 180; sx += Math.cos(r); sy += Math.sin(r); });
    const base = Math.atan2(sy, sx) * 180 / Math.PI;
    list.forEach((x, i) => { x.h = ((base + i * step) % 360 + 360) % 360; });

    // lightness: fully saturated hue, then pick the lightness that puts its overall brightness (luminance) in range.
    // bright hues (yellow, cyan, green) get darkened a little, dark ones (blue, purple) lightened; red stays red.
    const lum = (h, l) => {
        const s = SAT / 100, L = l / 100, k = m => (m + h / 30) % 12, a = s * Math.min(L, 1 - L);
        const f = m => L - a * Math.max(-1, Math.min(k(m) - 3, 9 - k(m), 1));
        const lin = c => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        return 0.2126 * lin(f(0)) + 0.7152 * lin(f(8)) + 0.0722 * lin(f(4));
    };
    const lightFor = (h, yLo, yHi) => {
        const y = lum(h, 50);
        const target = Math.min(yHi, Math.max(yLo, y));
        if (target === y) return 50;
        let lo = target < y ? 15 : 50, hi = target < y ? 50 : 85;
        for (let i = 0; i < 20; i++) { const m = (lo + hi) / 2; lum(h, m) < target ? lo = m : hi = m; }
        return (lo + hi) / 2;
    };
    const mid = (Y_MIN + Y_MAX) / 2;
    return Object.fromEntries(list.map((x, i) => {
        // many causes: neighbours alternate between the darker and lighter half of the range
        const [yLo, yHi] = n >= SPLIT_AT ? (i % 2 ? [mid, Y_MAX] : [Y_MIN, mid * 0.8]) : [Y_MIN, Y_MAX];
        return [x.n, `hsl(${Math.round(x.h)}, ${SAT}%, ${Math.round(lightFor(x.h, yLo, yHi))}%)`];
    }));
}

// Module colour modes (only one at a time): 'cause' (leaf) = by root cause, 'modified' (clock) = by last modified time,
//   oldest red -> magenta -> blue -> cyan newest (ranked, so clustered times still spread out). Turning one on turns
//   the other off; turning it off goes back to the page's defect-type colours.
function causeColours(){
    const KEY = 'akColourMode';
    // age scale like star colours: old = red/orange -> magenta -> blue -> cyan = new (skips yellow / white, visible in light mode)
    const HUE_OLD = 0, HUE_NEW = 190 - 360;   // hue runs 0 (red) -> 300 -> 190 (cyan), i.e. the long way round, away from yellow/green
    let mode = localStorage.getItem(KEY) || (localStorage.getItem('akCauseColours') === 'true' ? 'cause' : 'off');
    if (mode === 'modified') mode = 'row:g';   // the old age mode is now just List Check row Z7 (Age)
    let on = mode !== 'off', colourOf = new WeakMap(), palette = {}, timer = null, extremes = [], loL = [], hiL = [];   // row modes: lowest / highest modules (outlined)
    const TEXT_ROWS = new Set(['h']);   // List Check rows coloured by hashed text, not by value
    const heat = t => {   // 0 = old .. 1 = new
        const h = HUE_OLD + (HUE_NEW - HUE_OLD) * Math.max(0, Math.min(1, t));
        return `hsl(${Math.round((h + 360) % 360)}, 85%, 48%)`;
    };
    const modTime = d => Date.parse(String(d.modifiedDate || d.createdDate || '').replace(' ', 'T')) || 0;

    // palette from the causes used on this site, then layer -> colour of its (first) anomaly's cause
    function index(){
        const all = pageDefects();
        colourOf = new WeakMap(); extremes = []; loL = []; hiL = [];
        if (mode.startsWith('row:')) {
            // a List Check row: numbers ranked lowest red -> highest cyan (like age); text (By) gets spread-out hashed colours
            const rid = mode.slice(4), r = W.akQA?.row?.(rid);
            if (!r) return;
            const val = c => {
                if (!c) return null;
                if (rid === 'g') { const t = Date.parse(String(c.sort || '').replace(' ', 'T')); return Number.isFinite(t) ? t : null; }
                const t = c.sort ?? c.text, n = parseFloat(t); return t !== '' && t !== '-1' && Number.isFinite(n) ? n : null;
            };
            if (TEXT_ROWS.has(rid)) {
                const txt = c => c ? String(c.full ?? c.text ?? '').trim() : '';
                const pal = causePalette(all.map(e => txt(r.cells[e.num])).filter(Boolean));
                for (const e of all) { const t = txt(r.cells[e.num]); if (t && !colourOf.has(e.layer)) colourOf.set(e.layer, pal[t]); }
                return;
            }
            const v = new Map();   // layer -> { v, zone }: the module's first anomaly's value
            for (const e of all) { const x = val(r.cells[e.num]); if (x !== null && !v.has(e.layer)) v.set(e.layer, { v: x, zone: e.zone }); }
            const ranks = [...new Set([...v.values()].map(x => x.v))].sort((a, b) => a - b), n = ranks.length;
            const rank = new Map(ranks.map((x, i) => [x, n > 1 ? i / (n - 1) : 1]));
            const lo = new Map(), hi = new Map();   // zone -> { v, layers }: lowest / highest, to blink
            const keep = (m, zone, x, layer, better) => { const b = m.get(zone); if (!b || better(x, b.v)) m.set(zone, { v: x, layers: [layer] }); else if (x === b.v) b.layers.push(layer); };
            for (const [layer, { v: x, zone }] of v) {
                colourOf.set(layer, heat(rank.get(x)));
                keep(lo, zone, x, layer, (a, b) => a < b); keep(hi, zone, x, layer, (a, b) => a > b);
            }
            loL = [...lo.values()].flatMap(x => x.layers); hiL = [...hi.values()].flatMap(x => x.layers); extremes = [...loL, ...hiL];
        } else if (mode === 'cause') {
            palette = causePalette(all.map(e => causeName(e.defect.rootCauseId)));
            for (const e of all) if (!colourOf.has(e.layer)) colourOf.set(e.layer, palette[causeName(e.defect.rootCauseId)]);
        } else if (mode === 'modified') {
            // module time = its most recently modified anomaly; colour by rank among the site's distinct times
            const t = new Map();
            for (const e of all) t.set(e.layer, Math.max(t.get(e.layer) || 0, modTime(e.defect)));
            const ranks = [...new Set(t.values())].sort((a, b) => a - b), n = ranks.length;
            const rank = new Map(ranks.map((v, i) => [v, n > 1 ? i / (n - 1) : 1]));
            for (const [layer, v] of t) colourOf.set(layer, heat(rank.get(v)));
        }
    }
    function restyle(){
        const sg = pageSolarGain();
        for (const e of pageDefects()) {
            if (on) e.layer.setStyle({});                                  // patched setStyle swaps the colour in
            else sg?.updateModuleStyle ? sg.updateModuleStyle(e.module) : e.layer.setStyle({});   // page's own type colour back
        }
        // row modes: lowest = red outline, highest = cyan outline (like the page's red multi-anomaly outline)
        for (const p of document.querySelectorAll('path.ak-lo, path.ak-hi')) p.classList.remove('ak-lo', 'ak-hi');
        if (on && mode.startsWith('row:')) { for (const l of loL) l._path?.classList.add('ak-lo'); for (const l of hiL) l._path?.classList.add('ak-hi'); }
    }
    // age mode: briefly blink the most recently modified module of each zone ("where you left off")
    function blink(layers){
        for (const l of layers) {
            const p = l._path;
            if (!p) continue;
            p.classList.remove('ak-newest'); void p.getBBox?.();   // restart the animation
            p.classList.add('ak-newest');
            p.addEventListener('animationend', () => p.classList.remove('ak-newest'), { once: true });
        }
    }
    function blinkNewest(){
        if (mode.startsWith('row:')) return blink(extremes);   // List Check row: lowest and highest of each zone
        if (mode !== 'modified') return;
        const best = new Map();   // zone -> { t, layers }
        for (const e of pageDefects()) {
            const t = modTime(e.defect), b = best.get(e.zone);
            if (!b || t > b.t) best.set(e.zone, { t, layers: new Set([e.layer]) });
            else if (t === b.t) b.layers.add(e.layer);
        }
        for (const { layers } of best.values()) for (const l of layers) {
            const p = l._path;
            if (!p) continue;
            p.classList.remove('ak-newest'); void p.getBBox?.();   // restart the animation
            p.classList.add('ak-newest');
            p.addEventListener('animationend', () => p.classList.remove('ak-newest'), { once: true });
        }
    }
    function setMode(m, temp){   // temp: not saved, no blink (R / T list preview)
        mode = m; on = m !== 'off';
        if (!temp) localStorage.setItem(KEY, mode);
        document.body.classList.toggle('ak-age', mode === 'modified' || mode.startsWith('row:'));   // age / row modes: fuller fill, blink (css)
        if (on) index();
        restyle();
        if (!temp) setTimeout(blinkNewest, 50);
        return mode;
    }
    // new zone loaded: blink its newest once it has drawn
    const onZone = () => setTimeout(blinkNewest, 1200);
    document.addEventListener('change', e => { if (e.target?.id === 'selectedZone') onZone(); }, true);
    whenReady(() => { const $ = W.jQuery; if (!$ || !$('#selectedZone').length) return false; $('#selectedZone').on('change.akBlink', onZone); return true; }, 300, 60000);   // select2 fires jQuery-only change
    whenReady(() => {
        const L = W.L;
        if (!L?.Path || !akMap || !pageSolarGain()) return false;
        const P = L.Path.prototype;
        if (!P._akCause) {
            P._akCause = true;
            const orig = P.setStyle;
            P.setStyle = function(style){   // every page restyle (select, highlight, QA...) keeps the cause colour
                const c = on && colourOf.get(this);
                return orig.call(this, c ? { ...style, fillColor: c } : style);
            };
        }
        akMap.on('layeradd', () => { if (on) { clearTimeout(timer); timer = setTimeout(() => { index(); restyle(); }, 100); } });   // zone loads, moves, edits
        if (on) setMode(mode);
        return true;
    }, 300, 60000);

    // toggling a mode on replaces the other; toggling it off goes to plain (doesn't bring the other back)
    const toggle = m => { saved = null; setMode(mode === m ? 'off' : m); };   // a real choice cancels any R / T preview
    W.akCauseColours = { toggle: () => toggle('cause'), isOn: () => mode === 'cause', palette: () => palette };   // console: akCauseColours.palette()
    W.akModColours = { toggle: () => toggle('modified'), isOn: () => mode === 'modified' };
    // colouring modes, in cycle order (panel button + Z). Add a mode here + in index() to extend; first = page default.
    // Z cycles type <-> root cause. Hold Z + type a number, then let go of Z: colour by that List Check row. The numbers
    // are fixed by row (a = 1, b = 2 ...), not by where the row was dragged to.
    const ROW_IDS = 'abcdefghijklm';
    const MODES = [
        { id: 'off',      icon: 'fa-paint-brush', name: 'defect type' },
        { id: 'cause',    icon: 'fa-leaf',        name: 'root cause' },
    ];
    const ROW_MODE = { a: 'off', b: 'cause' };   // rows that already have their own colouring
    const rowLabel = id => W.akQA?.model?.().rows.find(r => r.id === id)?.label || id;
    const cycleToast = makeToast('ak-toast-bottom', 1600);
    const curMode = () => MODES.find(x => x.id === mode)
        || (mode.startsWith('row:') ? { id: mode, icon: 'fa-list', name: rowLabel(mode.slice(4)) + (TEXT_ROWS.has(mode.slice(4)) ? '' : ': lowest = red, highest = cyan, blinking = lowest / highest') } : MODES[0]);
    const pickMode = id => { saved = null; setMode(id); cycleToast('Colouring: ' + curMode().name.split(':')[0]); return true; };
    W.akColourCycle = () => pickMode(mode === 'off' ? 'cause' : 'off');
    const pickRow = n => {
        const id = ROW_IDS[n - 1];
        if (!id) { cycleToast(`No List Check row Z${n}`); return; }
        if (W.akQA?.model?.().rows.find(r => r.id === id)?.hidden) { cycleToast(`${rowLabel(id)}: not available on this survey`); return; }
        pickMode(ROW_MODE[id] || 'row:' + id);
    };
    // Z down starts; digits typed while it's held are collected (and kept away from the anomaly search); Z up decides
    let zHeld = false, zDigits = '';
    W.akColourZ = () => { zHeld = true; zDigits = ''; return true; };
    W.addEventListener('keydown', e => {
        if (!zHeld || !/^[0-9]$/.test(e.key)) return;
        e.preventDefault(); e.stopImmediatePropagation(); zDigits += e.key;
    }, true);
    W.addEventListener('keyup', e => {
        if (!zHeld || e.key?.toLowerCase() !== 'z') return;
        zHeld = false;
        if (zDigits) pickRow(+zDigits); else W.akColourCycle();
    }, true);
    W.addEventListener('blur', () => { zHeld = false; });
    W.akColourMode = () => curMode();   // panel button: icon + highlighted when not the default
    // the panel button's tooltip: Z, then every Z + number by the rows' fixed numbers
    W.akColourTitle = () => ['Colouring (Z : type / root cause; hold Z + number : by List Check row)',
        ...[...ROW_IDS].map((id, i) => `Z${i + 1} : ${rowLabel(id)}`)].join('\n');
    // temporary mode while the R / T list is open, then back to whatever was on
    let saved = null;
    W.akColourTemp = {
        set: m => { if (saved === null) saved = mode; if (mode !== m) setMode(m, true); },
        restore: () => { if (saved === null) return; const m = saved; saved = null; if (mode !== m) setMode(m, true); },
    };
}
causeColours();


// =====================================================================
// Zone outlines: the page's "Toggle Zone Bounds" button now draws every zone's outline (from solarGain.flights:
//   polygon if the zone has one, else its GPS bounds box), each in its own colour (hash of the name) with the name
//   on top. The current zone is also filled. Drawn below the modules. On by default, remembered.
// =====================================================================
function zoneOutlines(){
    // ---- settings ----
    const WEIGHT = 2, CURRENT_WEIGHT = 3;
    const CURRENT_FILL = 0.12;      // fill opacity of the current zone
    const DIM_OPACITY = 0.5;        // other zones' outline + name while a zone is selected
    const KEY = 'akZoneOutlines';
    // ------------------

    let on = localStorage.getItem(KEY) !== 'false', group = null, zones = [];
    const btn = () => document.getElementById('showBounds');
    const hue = name => { let h = 0; for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h % 360; };
    // other zones while one is selected: darker, greyer and fainter, so the current one stands out
    const colour = (name, dim) => dim ? `hsl(${hue(name)}, 35%, 30%)` : `hsl(${hue(name)}, 75%, 45%)`;
    const currentZone = () => (document.getElementById('zoneId')?.textContent || '').trim();

    // [{ name, latlngs }] from the page's flights
    function readZones(sg){
        const out = [];
        for (const f of sg.flights || []) {
            const name = String(f.zone || '');
            if (!name || f.flightId === -1) continue;
            const poly = f.getPolygon?.();
            const b = f.getBounds?.();
            const latlngs = poly ? poly.coordinates[0].map(([lng, lat]) => [lat, lng])
                : b ? [[b[1], b[0]], [b[1], b[2]], [b[3], b[2]], [b[3], b[0]]] : null;
            if (latlngs) out.push({ name, latlngs });
        }
        return out;
    }

    function draw(){
        const L = W.L, map = akMap;
        if (!group) {
            const p = map.createPane('akZonePane');
            p.style.zIndex = 350; p.style.pointerEvents = 'none';   // above the base map tiles, below everything drawn by the page
            group = L.layerGroup().addTo(map);
        }
        group.clearLayers();
        const cur = currentZone();
        // off: only the current zone (if one is selected), faint outline + name, no fill
        for (const z of on ? zones : zones.filter(x => x.name === cur)) {
            const isCur = z.name === cur, dim = !!cur && !isCur && zones.some(x => x.name === cur);
            const c = colour(z.name, dim), op = dim || !on ? DIM_OPACITY : .9;
            L.polygon(z.latlngs, { pane: 'akZonePane', interactive: false, color: c, weight: on && isCur ? CURRENT_WEIGHT : WEIGHT,
                opacity: op, fill: on && isCur, fillColor: c, fillOpacity: CURRENT_FILL }).addTo(group);
            const b = L.latLngBounds(z.latlngs);
            L.marker([b.getNorth(), b.getCenter().lng], { pane: 'akZonePane', interactive: false, keyboard: false,
                icon: L.divIcon({ className: 'ak-zone-label', iconSize: [0, 0],
                    html: `<span style="color:${c};opacity:${op}">${z.name.replace(/</g, '&lt;')}</span>` }) }).addTo(group);
        }
    }

    function setOn(v){
        on = v;
        localStorage.setItem(KEY, String(on));
        btn()?.classList.toggle('btn-success', on);
        draw();
    }

    whenReady(() => {
        const sg = pageSolarGain();
        if (!sg?.flights?.length || !btn()) return false;
        zones = readZones(sg);
        // the page's own single-zone box: switch it off and keep it off (zone loads re-apply _showBounds)
        if (sg.layerControl) { sg.layerControl._showBounds = false; sg.layerControl._bbox?.removeFrom(akMap); }
        btn().addEventListener('click', e => { e.stopImmediatePropagation(); e.preventDefault(); setOn(!on); }, true);
        btn().removeAttribute('disabled');
        const zoneEl = document.getElementById('zoneId');   // current zone changed: move the fill
        if (zoneEl) new MutationObserver(() => draw()).observe(zoneEl, { childList: true, characterData: true, subtree: true });
        setOn(on);
        return true;
    }, 300, 60000);
}
zoneOutlines();


// =====================================================================
// Frame order: join-the-dots lines through every anomaly in frame order (O button on the panel)
//   Read instantly from the page's own module index (pageDefects), one chain per zone, ordered by frame then anomaly.
//   green = frame went up, grey = same frame, blue = next module of the same anomaly (group), ring = same module again.
// =====================================================================
function frameOrder(){
    // ---- settings ----
    const LOOP_R = 7;              // px, radius of the "same module" ring
    const WEIGHT = 2;              // px, line width
    const ARC_BEND = 0.2;          // how much lines curve (0 = straight; 0.2 = bulge of ~10% of the line length)
    const MAX_BOW_PX = 30;         // px on screen, most a line ever bows, however long it is
    const NEXT_COLOR = '#16a34a';  // frame went up
    const SAME_LIGHT = '#4b5563';  // same frame: dark grey in light mode
    const SAME_DARK = '#d1d5db';   // ...light grey in dark mode
    const GROUP_COLOR = '#2563eb'; // between modules of the same anomaly (a group)
    const START_COLOR = '#9333ea'; // ring on the first module of each zone
    // ------------------

    const toast = makeToast('ak-toast-bottom', 2500);
    const isDark = () => document.body.classList.contains('anomaly-darkmode');
    let on = false, group = null, entries = [];

    // anomalies with a frame, sorted: zone, then frame, then anomaly number
    function build(){
        const list = [];
        let noFrame = 0;
        for (const d of pageDefects()) {
            const frame = defectFrame(d.defect);
            if (frame === null) { noFrame++; continue; }
            // same module = same objectId (coordinates only as a fallback)
            list.push({ ...d, frame, key: d.defect.objectId ?? d.ll.lat.toFixed(7) + ',' + d.ll.lng.toFixed(7) });
        }
        list.sort((a, b) => a.zone.localeCompare(b.zone, undefined, { numeric: true }) || a.frame - b.frame || (+a.num || 0) - (+b.num || 0));
        return { list, noFrame };
    }

    // drawn in layer px and rebuilt on zoom, so line width / ring size stay the same on screen
    function draw(){
        const map = akMap, L = W.L;
        if (!group) {
            const p = map.createPane('akOrderPane');
            p.style.zIndex = 680; p.style.pointerEvents = 'none';
            group = L.layerGroup().addTo(map);
            group.renderer = L.canvas({ pane: 'akOrderPane' });   // canvas so speedup's pan cache covers it
        }
        group.clearLayers();
        const opts = { renderer: group.renderer, pane: 'akOrderPane', interactive: false };
        const toLL = p => map.layerPointToLatLng(p);
        // one multi-part polyline per colour (a handful of layers instead of one per arc: thousands of layers was the slow part)
        const parts = new Map();   // colour -> [latlng[] ...]
        const line = (pts, color) => { if (!parts.has(color)) parts.set(color, []); parts.get(color).push(pts.map(toLL)); };
        const startRing = e => L.circleMarker(e.ll, { ...opts, radius: 6, color: START_COLOR, weight: 3, fill: false }).addTo(group);
        // gentle arc, always bowing up / right on screen (whatever the direction of travel), so neighbouring rows bow the
        // same way and don't cross; the bow grows with the line but stops at MAX_BOW_PX
        const arc = (p, q) => {
            const d = q.subtract(p), len = Math.hypot(d.x, d.y) || 1;
            let n = L.point(d.y / len, -d.x / len);
            if (n.x - n.y < 0) n = n.multiplyBy(-1);   // screen y grows down: up/right = +x / -y
            const c = p.add(q).divideBy(2).add(n.multiplyBy(Math.min(len * ARC_BEND, MAX_BOW_PX)));
            return Array.from({ length: 17 }, (_, k) => { const t = k / 16, u = 1 - t;
                return L.point(u * u * p.x + 2 * u * t * c.x + t * t * q.x, u * u * p.y + 2 * u * t * c.y + t * t * q.y); });
        };
        const ring = c => Array.from({ length: 25 }, (_, k) => { const t = k / 24 * 2 * Math.PI;
            return c.add([Math.cos(t) * LOOP_R, Math.sin(t) * LOOP_R - LOOP_R]); });

        const pts = entries.map(e => map.latLngToLayerPoint(e.ll));
        const same = isDark() ? SAME_DARK : SAME_LIGHT;
        entries.forEach((b, i) => {
            const a = entries[i - 1];
            if (!a || a.zone !== b.zone) return startRing(b);   // first of a zone: new chain, no line across zones
            const color = a.num && a.num === b.num ? GROUP_COLOR : b.frame === a.frame ? same : NEXT_COLOR;
            line(a.key === b.key ? ring(pts[i]) : arc(pts[i - 1], pts[i]), color);
        });
        for (const [color, ls] of parts) L.polyline(ls, { ...opts, color, weight: WEIGHT, opacity: .9 }).addTo(group);
    }

    const redraw = () => { if (on && akMap) draw(); };
    function setOn(v){
        on = v;
        if (!on) { group?.clearLayers(); akMap?.off('zoomend', redraw); return false; }
        if (frameUnknown()) {   // database frames look wrong and no block chosen: ask instead of drawing nonsense
            on = false; W.akImageFloater?.show(); W.akFrameNudge?.();
            toast('Frame order: frame unknown. Click the frame label in the Images window to choose the frame block', RED);
            return false;
        }
        const { list, noFrame } = build();
        if (!list.length) { on = false; toast('Frame order: no anomalies with a frame found', RED); return false; }
        entries = list;
        draw();
        akMap.on('zoomend', redraw);
        toast(`Frame order: ${entries.length} anomalies` + (noFrame ? `, ${noFrame} with no frame (skipped)` : ''));
        return true;
    }
    FRAME.onChange(() => { if (on) setOn(true); });   // new frame rule: re-order
    let wasDark = isDark();
    new MutationObserver(() => { if (isDark() !== wasDark) { wasDark = isDark(); redraw(); } })   // grey flips with the theme
        .observe(document.body, { attributes: true, attributeFilter: ['class'] });

    // toggle() returns a promise of the new state (the panel's O button uses it)
    W.akFrameOrder = { toggle: async () => { await getMap(); return setOn(!on); }, isOn: () => on, entries: () => entries };
}
frameOrder();


}
extra2()