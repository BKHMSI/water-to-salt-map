/* Interface: names on the map, the reading leaf, search, journeys, spoiler guard, two languages. */
(function () {
  'use strict';
  const D = NOVEL, $ = s => document.querySelector(s), mapEl = $('#map'), box = $('#labels'), leaf = $('#leaf'), page = $('#page'), q = $('#q'), hits = $('#hits'), ch = $('#ch');
  const by = Object.fromEntries(D.places.map(p => [p.id, p])), store = { get(k) { try { return localStorage.getItem('novelmap.' + k); } catch { return null; } }, set(k, v) { try { localStorage.setItem('novelmap.' + k, v); } catch { /* private mode */ } } };
  const T = {
    ar: { title: 'آخر الماء أول الملح', by: 'رواية خالد الخميسي', places: 'الأماكن', journeys: 'الرحلات', about: 'عن الخريطة', other: 'English', search: 'ابحث عن مكان', read: 'قرأتُ حتى', none: 'لم أبدأ بعد', all: 'أتممتُ الرواية', chap: 'الفصل', pg: 'ص', close: 'إغلاق', zin: 'تقريب', zout: 'إبعاد', zall: 'العالم كله', map: 'خريطة عالم الرواية: اسحب للتنقل، واستعمل العجلة أو + و − للتقريب', slide: 'الفصل الذي بلغتَه في القراءة',
      s: 'موضعه منصوص عليه', i: 'موضعه مستنتج', f: 'موضعه متخيَّل', happen: 'ما جرى هنا', who: 'من مرّ من هنا', inside: 'أماكن بداخله', why: 'لماذا وُضع هنا؟', veil: n => `حدث من الفصل ${n}: أظهره`, nohit: 'لا مكان بهذا الاسم.', hidden: n => `${n} من الأماكن تظهر كلما تقدمتَ في القراءة.`, every: 'الكل', rveil: n => `رحلة من الفصل ${n}: أظهرها`, stops: 'المحطات', back: 'كل الرحلات', where: n => `أماكن ${n}`, allp: 'كل الأماكن', jintro: 'اختر رحلة لتُرسم على الخريطة محطة بعد محطة.', still: 'ما زال مستورا؛ يظهر حين تبلغ الفصل ', noev: '', on: 'صفحات الرواية' },
    en: { title: 'The Last of the Water, the First of the Salt', by: 'A novel by Khaled AlKhamissi', places: 'Places', journeys: 'Journeys', about: 'About', other: 'العربية', search: 'Find a place', read: 'I have read up to', none: 'not started', all: 'the end', chap: 'chapter', pg: 'p.', close: 'Close', zin: 'Zoom in', zout: 'Zoom out', zall: 'Whole world', map: 'Map of the novel’s world. Drag to move; use the wheel or + and − to zoom', slide: 'The chapter you have reached',
      s: 'Position stated in the novel', i: 'Position inferred', f: 'Position imagined', happen: 'What happened here', who: 'Who passed through', inside: 'Places inside', why: 'Why is it here?', veil: n => `An event from chapter ${n}: show it`, nohit: 'No place by that name.', hidden: n => `${n} more places appear as you read on.`, every: 'All', rveil: n => `A journey from chapter ${n}: show it`, stops: 'Stops', back: 'All journeys', where: n => `Where ${n} appears`, allp: 'All places', jintro: 'Choose a journey to see it drawn on the map, stop by stop.', still: 'Still hidden. It appears once you reach chapter ', noev: '', on: 'Pages in the novel' },
  };
  const TYPE = { kingdom: ['مملكة', 'Kingdom'], region: ['إقليم', 'Region'], emirate: ['إمارة', 'Emirate'], city: ['مدينة', 'City'], palace: ['قصر', 'Palace'], tomb: ['قبور ومقامات', 'Burial place'], road: ['طريق', 'Road'], river: ['نهر', 'River'], mountain: ['جبل', 'Mountain'], cave: ['كهف', 'Cave'], village: ['قرية', 'Village'], battlefield: ['ساحة حرب', 'Battlefield'], fort: ['حصون', 'Forts'], house: ['دار', 'House'], temple: ['معبد', 'Temple'], other: ['موضع', 'Place'], hills: ['تلال', 'Hills'], forest: ['أشجار وأدغال', 'Woodland'], valley: ['وادٍ', 'Valley'], wall: ['سور', 'Wall'], garden: ['حديقة', 'Garden'], square: ['ساحة', 'Square'], bridge: ['هوّة وجسور', 'Chasm and bridges'], prison: ['شرطة وسجون', 'Police and prisons'], market: ['سوق', 'Market'], inn: ['خان', 'Inn'], quarter: ['حي', 'Quarter'], camp: ['معسكر', 'Camp'], gate: ['باب', 'Gate'], marsh: ['مستنقعات', 'Marsh'], harbour: ['مرسى', 'Mooring'], legendary: ['أسطورة', 'Legend'], field: ['حقول', 'Fields'], school: ['مدرسة', 'School'], desert: ['رمال', 'Sands'], maze: ['متاهة', 'Maze'] };
  const CAT = [['realm', ['الممالك والأقاليم', 'Realms'], 'kingdom region emirate'], ['town', ['المدن والقرى', 'Towns and quarters'], 'city village quarter square market road'], ['build', ['القصور والدور', 'Buildings'], 'palace house temple school inn prison gate wall bridge garden'], ['nature', ['الجبال والمياه', 'Land and water'], 'mountain hills cave forest river marsh valley field desert harbour other'], ['war', ['الحرب والموت', 'War and burial'], 'battlefield fort camp tomb'], ['wonder', ['العجائب', 'Wonders'], 'legendary maze']];
  const FIX = { theatre: 'build', mint: 'build', beasts: 'build', fruitstore: 'build', mill: 'build', mirage: 'build', threshold: 'town', devils: 'wonder', saint: 'build', walnut: 'build' };
  const catOf = p => FIX[p.id] || CAT.find(c => c[2].split(' ').includes(p.t))[0];
  let lang = new URLSearchParams(location.search).get('lang') || store.get('lang') || 'ar'; if (!T[lang]) lang = 'ar';
  let prog = Math.min(130, Math.max(0, +store.get('chapter') || 0)), view = null, filter = null, opened = null, stops = [], shown = new Set();
  const t = k => T[lang][k], L = (a, e) => lang === 'ar' ? a : e, nm = p => L(p.a, p.e), num = n => lang === 'ar' ? String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]) : String(n), who = c => L(c, D.names[c] || c);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), pgs = n => `${t('pg')} ${num(n)}`, open = p => !p.g || p.g <= prog || shown.has(p.id);
  const fold = s => s.toLowerCase().normalize('NFKD').replace(/[\u064B-\u065F\u0670\u0300-\u036f\u0640'’‘]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/\bال|\bal-|\bthe /g, '').trim();

  const map = window.novelMap = new NovelMap(mapEl, WORLD); map.progress = prog;

  /* ---------- names on the map ---------- */
  const ART = new Set('city_east city_west city_exile town village palace temple jazia elia damzan school camp fort hanging cow walnut shrine mill hut cave devils battle vanishing sidr maze prison police theatre masarra salah well tombs observatory gate heavens isles bridge domed'.split(' '));
  const LOW = [0, 0.45, 1.1, 4, 10], WATER = new Set(['river', 'afrariver', 'sunsetsea']), isRegion = p => /^(kingdom|region|emirate)$/.test(p.t) && !['hidden'].includes(p.id);
  const claims = []; for (const p of D.places) if (!isRegion(p) && !WATER.has(p.id)) for (const s of map.symbols) if (ART.has(s.n) && Math.abs(s.x - p.x) < s.hw * 0.75 && p.y <= s.y + 2 && p.y >= s.y - s.h - 2) claims.push([Math.hypot(s.x - p.x, s.y - p.y) / s.h + p.z * 0.6, p, s]);
  claims.sort((a, b) => a[0] - b[0]); const used = new Set(), base = {}; for (const [, p, s] of claims) if (!base[p.id] && !used.has(s)) { base[p.id] = s; used.add(s); }
  const tags = D.places.map((p, n) => {
    const el = document.createElement('button'); el.tabIndex = -1; el.innerHTML = '<i></i><b></b>'; el.className = `lb ${p.k}` + (isRegion(p) ? ' region ' + p.t : '') + (p.t === 'city' ? ' city' : '') + (['rayy', 'eastcap', 'westcap'].includes(p.id) ? ' big' : '') + (WATER.has(p.id) ? ' water' : '');
    el.addEventListener('click', () => { if (map.moved < 6) go(p.id); }); el.addEventListener('focus', () => el.classList.contains('on') || el.blur()); box.append(el);
    return { p, el, n, region: isRegion(p), water: WATER.has(p.id), w: 60, h: 20 };
  });
  const high = p => p.t === 'kingdom' ? 1.5 : p.t === 'emirate' ? 2.4 : p.t === 'region' ? 3 : p.id === 'rayy' ? 6 : 1e9;
  const spot = (g, k) => { const p = g.p; if (p.id === 'rayy') return k < 1.4 ? [p.x, 1470] : [p.x, 1352]; const s = base[p.id]; return s ? [s.x, s.y + 1 / k] : [p.x, p.y]; };
  function measure() { for (const g of tags) { const b = g.el.querySelector('b'); b.textContent = nm(g.p); g.el.setAttribute('aria-label', nm(g.p)); } for (const g of tags) { const b = g.el.querySelector('b'); g.w = b.offsetWidth + 4; g.h = b.offsetHeight + 2; } map.draw(); }
  const rank = g => (view && view.id === g.p.id ? -20 : 0) + (inFilter(g.p) ? -10 : 0) + g.p.z + (g.p.t === 'kingdom' ? -0.5 : 0) + (g.p.id === 'rayy' ? -0.6 : 0);
  const inFilter = p => !!filter && filter(p);
  map.on(m => {
    const k = m.cam.k, taken = [], dots = []; for (const g of [...tags].sort((a, b) => rank(a) - rank(b) || a.n - b.n)) {
      const { p, el } = g, sel = view && view.id === p.id, hit = inFilter(p); let [x, y] = m.toScreen(...spot(g, k)), on = open(p) && (sel || hit || (k >= LOW[p.z] && k < high(p))) && x > -140 && y > -40 && x < m.W + 140 && y < m.H + 40, mute = false;
      if (on) {
        const mid = g.region || g.water; if (mid && x > -60 && x < m.W + 60) x = Math.max(g.w / 2 + 22, Math.min(m.W - g.w / 2 - 22, x)); const b = [x - g.w / 2 - 3, mid ? y - g.h / 2 : y - 6, x + g.w / 2 + 3, mid ? y + g.h / 2 : y + g.h + 8], hitBox = taken.some(o => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]);
        if (hitBox && !sel) { if (mid) on = false; else { mute = true; if (dots.some(d => Math.hypot(d[0] - x, d[1] - y) < 13)) on = false; } } else taken.push(b); if (on && !mid) dots.push([x, y]);
      }
      if (on) el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
      el.classList.toggle('on', !!on); el.classList.toggle('mute', mute); el.classList.toggle('sel', !!sel); el.classList.toggle('hit', hit); el.tabIndex = on ? 0 : -1;
    }
    for (const s of stops) { const [x, y] = m.toScreen(s.x, s.y); s.el.style.transform = `translate(${x}px,${y}px)`; }
  });

  /* ---------- camera ---------- */
  function pads() {
    const wide = innerWidth > 760, on = !leaf.hidden, rtl = lang === 'ar', h = $('#head').getBoundingClientRect(), l = leaf.getBoundingClientRect(), z = { l: 0, r: 0, t: 0, b: 0 }, p = { ...z }, e = { ...z, home: 0 };
    if (wide) { e.home = e[rtl ? 'r' : 'l'] = p[rtl ? 'r' : 'l'] = h.width + 26; if (on) e[rtl ? 'l' : 'r'] = p[rtl ? 'l' : 'r'] = l.width + 26; } else { p.t = h.bottom; if (on) e.b = p.b = l.height; else p.b = 60; }
    map.pad = p; map.edge = e; map.limits();
  }
  const nearCity = p => Math.hypot(p.x - 3150, p.y - 1420) < 240;
  const home = () => { pads(); innerWidth > 760 ? map.fly(2300, 1600, map.kMin) : map.fly(3080, 1430, 0.42); };
  function flyTo(p) { const k = p.id === 'rayy' ? 5 : { kingdom: 0.42, region: 0.8, emirate: 0.75 }[p.t] || [1, 1.7, nearCity(p) ? 8 : 3.4, 9, 20][p.z], s = base[p.id], small = innerWidth <= 760 ? 0.8 : 1; map.fly(p.x, s ? s.y - s.h * 0.35 : p.y, Math.max(k * small, map.cam.k > k && map.cam.k < k * 2.2 && nearCity(p) ? map.cam.k : 0)); }

  /* ---------- the leaf ---------- */
  function show(html, v, keep) { view = v; if (leaf.hidden) opened = document.activeElement; leaf.hidden = false; document.body.classList.add('open'); const y = page.scrollTop; page.innerHTML = html; page.scrollTop = keep ? y : 0; if (!keep) page.focus({ preventScroll: true }); for (const b of document.querySelectorAll('nav [data-open]')) b.setAttribute('aria-pressed', String(v.kind === b.dataset.open)); pads(); map.draw(); }
  function shut() { leaf.hidden = true; view = null; filter = null; route(null); document.body.classList.remove('open'); for (const b of document.querySelectorAll('nav [data-open]')) b.setAttribute('aria-pressed', 'false'); pads(); map.clamp(); map.draw(); hash(''); if (opened && opened.isConnected) opened.focus({ preventScroll: true }); }
  const hash = h => { const u = h ? '#' + h : location.pathname + location.search; if (location.hash !== (h ? '#' + h : '')) history.replaceState(null, '', u); };
  const cert = k => `<span class="cert"><span class="dia ${k}"></span>${t(k)}</span>`;
  function go(id, o = {}) {
    const p = by[id]; if (!p) return; if (!o.keep) filter = o.filter || null; if (!o.keep) route(null);
    if (!open(p)) return show(`<p class="kind">${L(...TYPE[p.t])}</p><h2>${L('مكان مستور', 'A hidden place')}</h2><p class="desc">${t('still')}${num(p.g)}.</p><div class="chips"><button class="chip" data-unveil="${id}">${L('أظهره الآن', 'Show it now')}</button></div>`, { kind: 'place', id });
    const up = []; for (let u = by[p.up]; u; u = by[u.up]) up.unshift(u); const kids = D.places.filter(c => c.up === id && open(c)), ev = p.ev.map((e, i) => ({ ...e, i })).sort((a, b) => (a.c || 0) - (b.c || 0));
    let h = `<p class="kind">${L(...TYPE[p.t])}</p><h2>${esc(nm(p))}</h2><p class="alt" lang="${L('en', 'ar')}" dir="auto">${esc(L(p.e, p.a))}</p>`;
    if (up.length) h += `<div class="up">${up.map(u => `<button class="link" data-go="${u.id}">${esc(nm(u))}</button>`).join('<span aria-hidden="true">›</span>')}</div>`;
    h += `<p class="desc">${esc(L(p.da, p.de))}</p>`;
    if (p.q) h += `<blockquote><p lang="ar" dir="rtl">«${esc(p.q.a)}»</p>${lang === 'en' ? `<p class="tr">“${esc(p.q.e)}”</p>` : ''}<footer>${pgs(p.q.p)}</footer></blockquote>`;
    if (ev.length) h += `<h3>${t('happen')}</h3><ul class="ev">${ev.map(e => { const ok = e.c <= prog || (!e.s && e.c <= 12) || shown.has(id + e.i); return `<li><span class="n" title="${t('chap')}">${num(e.c || '·')}</span>${ok ? `<span>${esc(L(e.a, e.e))} <small>${pgs(e.p)}</small></span>` : `<button class="veil" data-veil="${id + e.i}">${t('veil')(num(e.c))}</button>`}</li>`; }).join('')}</ul>`;
    if (kids.length) h += `<h3>${t('inside')}</h3><div class="chips">${kids.map(c => `<button class="chip" data-go="${c.id}">${esc(nm(c))}</button>`).join('')}</div>`;
    h += `<details${o.why ? ' open' : ''}><summary>${t('why')}</summary><p>${cert(p.k)}</p><p>${esc(L(p.wa, p.we))}</p></details>`;
    if (p.ch.length) h += `<details><summary>${t('who')}</summary><div class="chips">${p.ch.map(c => `<button class="chip" data-who="${esc(c)}">${esc(who(c))}</button>`).join('')}</div></details>`;
    show(h, { kind: 'place', id }, o.keep); hash(id); if (!o.keep) flyTo(p);
  }
  function index(o = {}) {
    route(null); const c = o.cat || null, w = o.who || null; filter = c ? p => catOf(p) === c : w ? p => p.ch.includes(w) : null; const list = D.places.filter(p => open(p) && (!filter || filter(p))), left = D.places.filter(p => !open(p)).length;
    let h = `<h2>${w ? t('where')(esc(who(w))) : t('places')}</h2><div class="chips"><button class="chip" data-cat="" aria-pressed="${!c && !w}">${w ? t('allp') : t('every')}</button>${w ? '' : CAT.map(x => `<button class="chip" data-cat="${x[0]}" aria-pressed="${c === x[0]}">${L(...x[1])}</button>`).join('')}</div>`;
    const li = p => `<li><button data-go="${p.id}"><span class="dia ${p.k}"></span>${esc(nm(p))}<small>${L(...TYPE[p.t])}</small></button></li>`, sort = a => a.sort((x, y) => x.z - y.z || nm(x).localeCompare(nm(y), lang));
    h += c || w ? `<ul class="list">${sort(list).map(li).join('')}</ul>` : CAT.map(x => `<h3>${L(...x[1])}</h3><ul class="list">${sort(list.filter(p => catOf(p) === x[0])).map(li).join('')}</ul>`).join(''); if (left && !w) h += `<p class="note">${t('hidden')(num(left))}</p>`;
    show(h, { kind: 'index', o }, o.keep); hash(''); if (filter && !o.keep && list.length) { const b = NovelMap.bbox(list.filter(p => !/^(blessed|sunsetsea|heavens)$/.test(p.id) || list.length < 8).map(p => [p.x, p.y])); map.fit([b[0] - 40, b[1] - 40, b[2] + 40, b[3] + 40], 1.15); }
  }
  function routes(o = {}) {
    filter = null; const r = D.routes.find(x => x.id === o.id);
    if (!r) { route(null); hash(''); return show(`<h2>${t('journeys')}</h2><p class="desc">${t('jintro')}</p><ul class="list">${D.routes.map(x => x.g <= prog || shown.has(x.id) ? `<li><button data-route="${x.id}"><span class="dot" style="--c:${x.c}"></span>${esc(L(x.a, x.e))}<small>${esc(L(x.wa, x.we))}</small></button></li>` : `<li style="padding:6px 0"><button class="veil" style="display:block;border:0" data-veil="${x.id}">${t('rveil')(num(x.g))}</button></li>`).join('')}</ul>`, { kind: 'routes', o }, o.keep); }
    const st = r.s.filter(s => L(s.a, s.e));
    show(`<p class="kind"><button class="link" data-route="">${t('back')}</button></p><h2>${esc(L(r.a, r.e))}</h2><p class="alt">${esc(L(r.wa, r.we))} · ${esc(L(r.da, r.de))}</p><p class="desc">${esc(L(r.ia, r.ie))}</p><h3>${t('stops')}</h3><ul class="ev">${st.map((s, i) => { const p = by[s.at]; return `<li><span class="n">${num(i + 1)}</span><span>${p ? `<button class="link" data-stop="${p.id}"><b>${esc(nm(p))}</b></button><br>` : ''}${esc(L(s.a, s.e))}</span></li>`; }).join('')}</ul>`, { kind: 'routes', o }, o.keep);
    hash('route-' + r.id); if (!o.keep) route(r);
  }
  function route(r) {
    for (const s of stops) s.el.remove(); stops = []; if (!r) { if (map.route) map.setRoute(null); return; } let n = 0; const at = s => by[s.at] ? [by[s.at].x, by[s.at].y] : s.at;
    for (const s of r.s) if (s.a) { const [x, y] = at(s), el = document.createElement('div'); el.className = 'stop'; el.style.setProperty('--c', r.c); el.textContent = num(++n); el.setAttribute('aria-hidden', 'true'); box.append(el); stops.push({ x, y, el }); }
    map.setRoute(r.s.map(at), r.c);
  }
  function about(o = {}) {
    route(null); filter = null; const n = D.places.length, c = k => num(D.places.filter(p => p.k === k).length);
    show(L(`<h2>عن الخريطة</h2><p class="desc">رُسمت هذه الخريطة من نص الرواية نفسه: قُرئت الفصول المئة والثلاثون بحثا عن كل مكان تذكره، ثم رُتبت الأماكن بحسب ما يقوله النص عن الجهات والمسافات والطرق. فيها ${num(n)} مكانا و${num(D.routes.length)} رحلة.</p>`, `<h2>About this map</h2><p class="desc">This map was drawn from the text of the novel. All 130 chapters were read for every place they mention, and the places were arranged by what the text says about directions, distances and roads. It holds ${n} places and ${D.routes.length} journeys.</p>`)
      + `<h3>${L('ما النص وما التخمين؟', 'What is text and what is guesswork?')}</h3><div class="key"><span class="dia s"></span><span><b>${t('s')}</b> (${c('s')}). ${L('تذكر الرواية جهته أو ما يجاوره.', 'The novel gives its direction or what it stands beside.')}</span><span class="dia i"></span><span><b>${t('i')}</b> (${c('i')}). ${L('جُمع موضعه من إشارات متفرقة.', 'Pieced together from scattered hints.')}</span><span class="dia f"></span><span><b>${t('f')}</b> (${c('f')}). ${L('لا يذكر النص موضعه، فاختير له ما لا يخالف الرواية.', 'The text is silent, so a spot was chosen that contradicts nothing.')}</span></div><p class="note">${L('في صفحة كل مكان فقرة «لماذا وُضع هنا؟» بأرقام الصفحات. المسافات تقريبية، لأن الرواية تقيس الطريق بالأيام.', 'Every place has a “Why is it here?” note with page numbers. Distances are approximate, because the novel measures roads in days.')}</p>`
      + `<h3>${L('حتى لا تُفسد الخريطة القراءة', 'Reading without spoilers')}</h3><p>${L('حرّك الشريط إلى الفصل الذي بلغته. ما بعده من أحداث وأماكن ورحلات يبقى مستورا، ويمكنك إظهار أي حدث بالضغط عليه.', 'Move the slider to the chapter you have reached. Later events, places and journeys stay hidden, and you can reveal any single event by pressing it.')}</p>`
      + `<h3>${L('التنقل', 'Getting around')}</h3><p>${L('اسحب لتتحرك، وقرّب بالعجلة أو بإصبعين. كلما اقتربت من الريّ ظهرت شوارعها وأسواقها ودورها.', 'Drag to move, and zoom with the wheel or two fingers. The closer you come to al-Rayy, the more of its streets, markets and houses appear.')}</p>`, { kind: 'about', o }, o.keep); hash('');
  }
  const again = () => { if (!view) return; const v = view; if (v.kind === 'place') go(v.id, { keep: true }); else ({ index, routes, about })[v.kind]({ ...v.o, keep: true }); };
  page.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.go) go(d.go); else if (d.stop) { const p = by[d.stop]; flyTo(p); } else if (d.veil) { shown.add(d.veil); again(); } else if (d.unveil) { shown.add(d.unveil); go(d.unveil); } else if ('cat' in d) index({ cat: d.cat }); else if (d.who) index({ who: d.who }); else if ('route' in d) routes({ id: d.route });
  });

  /* ---------- search ---------- */
  let found = [], cur = -1; const keys = D.places.map(p => [p, fold(p.a), fold(p.e)]);
  function search() {
    const s = fold(q.value); cur = -1; found = !s ? [] : keys.filter(([p, a, e]) => open(p) && (a.includes(s) || e.includes(s))).sort((x, y) => (y[1].startsWith(s) || y[2].startsWith(s)) - (x[1].startsWith(s) || x[2].startsWith(s)) || x[0].z - y[0].z).slice(0, 8).map(x => x[0]);
    hits.hidden = !s; q.setAttribute('aria-expanded', String(!!s)); hits.innerHTML = found.map((p, i) => `<li role="option" id="h${i}" data-i="${i}" aria-selected="false">${esc(nm(p))}<small>${L(...TYPE[p.t])}</small></li>`).join('') || `<li>${t('nohit')}</li>`;
  }
  const pick = i => { const p = found[i]; if (!p) return; q.value = ''; search(); q.blur(); go(p.id); };
  q.addEventListener('input', search); q.addEventListener('focus', search); q.addEventListener('blur', () => setTimeout(() => { hits.hidden = true; q.setAttribute('aria-expanded', 'false'); }, 150)); hits.addEventListener('pointerdown', e => { const l = e.target.closest('[data-i]'); e.preventDefault(); if (l) pick(+l.dataset.i); });
  q.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); pick(cur < 0 ? 0 : cur); } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!found.length) return; cur = (cur + (e.key === 'ArrowDown' ? 1 : cur < 0 ? 0 : -1) + found.length) % found.length; hits.querySelectorAll('li').forEach((l, i) => l.setAttribute('aria-selected', String(i === cur))); q.setAttribute('aria-activedescendant', 'h' + cur); hits.children[cur].scrollIntoView({ block: 'nearest' }); } else if (e.key === 'Escape') { e.stopPropagation(); q.value = ''; search(); q.blur(); } });

  /* ---------- controls ---------- */
  function setProg(v) { prog = v; map.progress = v; store.set('chapter', v); $('#chv').textContent = !v ? t('none') : v === 130 ? t('all') : `${t('chap')} ${num(v)}`; ch.setAttribute('aria-valuetext', $('#chv').textContent); map.draw(); }
  ch.addEventListener('input', () => { setProg(+ch.value); again(); });
  function setLang(l) {
    lang = l; store.set('lang', l); const h = document.documentElement; h.lang = l; h.dir = l === 'ar' ? 'rtl' : 'ltr'; document.title = L('آخر الماء أول الملح: خريطة العالم', 'The Last of the Water, the First of the Salt: a map of its world');
    document.querySelectorAll('[data-t]').forEach(e => { e.textContent = t(e.dataset.t); }); $('#lang').textContent = t('other'); $('#lang').lang = L('en', 'ar'); q.placeholder = t('search'); q.setAttribute('aria-label', t('search')); ch.setAttribute('aria-label', t('slide')); mapEl.setAttribute('aria-label', t('map')); $('#shut').textContent = '×'; $('#shut').setAttribute('aria-label', t('close'));
    for (const [k, v] of [['in', 'zin'], ['out', 'zout'], ['all', 'zall']]) { const b = $(`[data-z=${k}]`); b.title = t(v); b.setAttribute('aria-label', t(v)); } stops.forEach((s, i) => { s.el.textContent = num(i + 1); }); setProg(prog); measure(); pads(); again();
  }
  $('#lang').addEventListener('click', () => setLang(lang === 'ar' ? 'en' : 'ar')); $('#shut').addEventListener('click', shut);
  $('nav').addEventListener('click', e => { const o = e.target.dataset.open; if (!o) return; if (view && view.kind === o) shut(); else ({ index, routes, about })[o]({}); });
  $('#zoom').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; pads(); b.dataset.z === 'all' ? home() : map.zoomBy(b.dataset.z === 'in' ? 2 : 0.5); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !leaf.hidden) shut(); else if (e.key === '/' && document.activeElement !== q) { e.preventDefault(); q.focus(); } });
  addEventListener('resize', pads);
  const fromHash = () => { const h = decodeURIComponent(location.hash.slice(1)); if (h.startsWith('route-')) { const r = D.routes.find(x => x.id === h.slice(6)); if (r) r.g <= prog ? routes({ id: r.id }) : routes({}); } else if (by[h] && !(view && view.id === h)) go(h); };
  addEventListener('hashchange', fromHash);
  ch.value = prog; setLang(lang); pads(); { const m = map; if (innerWidth > 760) m.cam = { x: 2300 - (m.pad.l - m.pad.r) / 2 / m.kMin, y: 1600, k: m.kMin }; else m.cam = { x: 3080, y: 1430, k: 0.42 }; m.clamp(); m.draw(); } fromHash();
  if (document.fonts) document.fonts.ready.then(measure);
})();
