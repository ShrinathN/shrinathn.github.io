(function () {
  const P = window.PROJECTS.filter(p => !p.misc);
  const MISC = window.PROJECTS.filter(p => p.misc);
  const byId = Object.fromEntries(P.map(p => [p.id, p]));
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  const MADE = {
    human: ['human', '100% human made'],
    mix: ['mix', 'Human hardware · AI software'],
    ai: ['ai', 'AI-made'],
  };
  const badge = p => `<span class="badge ${MADE[p.made][0]}">${MADE[p.made][1]}</span>` +
    (p.flag ? ` <span class="badge wip">${esc(p.flag)}</span>` : p.status === 'wip' ? ' <span class="badge wip">work in progress</span>' : '');
  const yearOf = p => p.date.slice(0, 4);
  const img = f => 'img/' + f;

  /* model name -> poster image */
  const WIP_RENDERS = ['lora_satellite', 'musicchanger', 'security2_node', 'spotwelder', 'macropad_avr'];
  const NO_POSTER = ['cad_goodtorch_enc'];
  const poster = m => NO_POSTER.includes(m) ? '' :
    m.startsWith('cad_') ? img('cad/' + m.slice(4) + '.webp') :
    WIP_RENDERS.includes(m) ? img('p/wip/' + m + '.webp') : img('p/' + m + '.webp');
  const modelsOf = p => p.models ? p.models : p.model ? [[p.model.startsWith('cad_') ? '3D model' : 'Board', p.model]] : [];

  /* ── stats ── */
  const boards = new Set(), cads = new Set();
  P.forEach(p => modelsOf(p).forEach(([, m]) => (m.startsWith('cad_') ? cads : boards).add(m)));
  const human = P.filter(p => p.made === 'human').length;
  $('#stats').innerHTML = [
    ['projects', P.length], ['100% human', human], ['3D models', boards.size + cads.size],
    ['years', new Date().getFullYear() - 2015 + '+'],
  ].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');

  /* ── featured ── */
  const FEATURED_ORDER = ['thunderpad', 'asus', 'thermalsampler', 'sippy', 'goodtorch', 'ps1', 'macropad', 'security2', 'pagerapp', 'matx', 'svm', 'mocap', 'cadtranslate', 'current_sim', 'wayfarer'];
  $('#featured').innerHTML = FEATURED_ORDER.map(id => byId[id]).filter(Boolean).map(p => {
    const m = modelsOf(p);
    const pic = p.img ? p.img[0] : m.length ? poster(m[0][1]).slice(4) : null;
    const isPhoto = pic && pic.startsWith('ph/');
    return `<article class="fcard" data-id="${p.id}" tabindex="0">
      <div class="thumb">${pic ? `<img class="${isPhoto ? 'photo' : ''}" src="${img(pic)}" alt="${esc(p.title)}" loading="lazy">` : ''}
        ${m.length ? '<span class="badge model spin">↻ 3D</span>' : ''}</div>
      <div class="body"><div class="meta"><span class="year">${yearOf(p)}</span>${badge(p)}</div>
        <h3>${esc(p.title)}</h3><p>${esc(p.summary)}</p>
        <div class="tags">${p.tech.slice(0, 5).map(t => `<span class="tag">${esc(t)}</span>`).join('')}</div></div></article>`;
  }).join('');

  /* ── timeline with filters ── */
  const CATS = ['All', 'Embedded', 'PCB', 'CAD', 'Software', 'Android', 'Web', 'Tools'];
  const MADES = [['all', 'Any author'], ['human', '100% human made'], ['mix', 'Human HW · AI SW'], ['ai', 'AI-made']];
  const state = { cat: 'All', made: 'all', q: '', newest: false };
  $('#catChips').innerHTML = CATS.map(c => `<button class="chip${c === 'All' ? ' on' : ''}" data-cat="${c}">${c}</button>`).join('') +
    `<button class="chip" id="sortBtn" title="Change sort order">↑ Oldest first</button>`;
  $('#madeChips').innerHTML = MADES.map(([k, l]) => `<button class="chip ${k}${k === 'all' ? ' on' : ''}" data-made="${k}">${l}</button>`).join('');

  const thumbFor = p => {
    if (p.img) return `<img class="${p.img[0].startsWith('ph/') ? '' : 'render'}" src="${img(p.img[0])}" alt="" loading="lazy">`;
    const m = modelsOf(p)[0];
    if (m && poster(m[1])) return `<img class="render" src="${poster(m[1])}" alt="" loading="lazy">`;
    if (p.mock) return `<span class="glyph">▤</span>`;
    const g = { Embedded: '⌁', PCB: '▦', CAD: '◩', Software: '{ }', Android: '▯', Web: '◎', Tools: '⚙' }[p.cats[0]] || '•';
    return `<span class="glyph">${g}</span>`;
  };

  function renderTimeline() {
    const q = state.q.trim().toLowerCase();
    const list = P.filter(p =>
      (state.cat === 'All' || p.cats.includes(state.cat)) &&
      (state.made === 'all' || p.made === state.made) &&
      (!q || (p.title + ' ' + p.summary + ' ' + p.tech.join(' ') + ' ' + p.cats.join(' ')).toLowerCase().includes(q)));
    const years = {};
    list.forEach(p => (years[yearOf(p)] = years[yearOf(p)] || []).push(p));
    const ys = Object.keys(years).sort();
    if (state.newest) ys.reverse();
    $('#count').textContent = `${list.length} of ${P.length} projects`;
    $('#timelineList').innerHTML = ys.length ? ys.map(y => {
      const items = years[y].sort((a, b) => state.newest ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date));
      return `<div class="year-block"><div class="year-label">${y}<small>${items.length} project${items.length > 1 ? 's' : ''}</small></div>
        <div class="year-items">${items.map(p => `<article class="tcard" data-id="${p.id}" tabindex="0">
          <div class="tthumb">${thumbFor(p)}</div>
          <div class="ttext"><h4>${esc(p.title)}</h4><div class="meta">${badge(p)}${modelsOf(p).length ? '<span class="badge model">↻ 3D</span>' : ''}</div>
          <p>${esc(p.summary)}</p></div></article>`).join('')}</div></div>`;
    }).join('') : '<p class="empty">Nothing matches. Try another filter.</p>';
  }
  $('#catChips').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'sortBtn') { state.newest = !state.newest; b.textContent = state.newest ? '↓ Newest first' : '↑ Oldest first'; return renderTimeline(); }
    state.cat = b.dataset.cat; document.querySelectorAll('#catChips [data-cat]').forEach(x => x.classList.toggle('on', x === b)); renderTimeline();
  });
  $('#madeChips').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    state.made = b.dataset.made; document.querySelectorAll('#madeChips button').forEach(x => x.classList.toggle('on', x === b)); renderTimeline();
  });
  $('#search').addEventListener('input', e => { state.q = e.target.value; renderTimeline(); });
  renderTimeline();

  /* ── boards ── */
  const boardOwner = {}, cadOwner = {};
  P.forEach(p => modelsOf(p).forEach(([label, m]) => {
    if (m.startsWith('cad_')) cadOwner[m] = cadOwner[m] || [p, label]; else boardOwner[m] = boardOwner[m] || [p, label];
  }));
  $('#boardGrid').innerHTML = Object.entries(boardOwner).filter(([, [p]]) => p.status !== 'wip')
    .sort((a, b) => b[1][0].date.localeCompare(a[1][0].date))
    .map(([m, [p]]) => `<article class="bcard" data-id="${p.id}" data-model="${m}" tabindex="0">
      <img src="${poster(m)}" alt="${esc(p.title)} PCB render" loading="lazy">
      <div class="cap"><b>${esc(p.title)}</b><span class="mono">${yearOf(p)} ↻</span></div></article>`).join('');
  $('#wipList').innerHTML = P.filter(p => p.status === 'wip').sort((a, b) => b.date.localeCompare(a.date))
    .map(p => `<li data-id="${p.id}"><span>${esc(p.title)}</span><span class="mono">${esc(p.flag ? p.flag.toLowerCase() : modelsOf(p).length ? 'placed, unrouted' : 'schematic')}</span></li>`).join('');

  /* ── CAD models ── */
  $('#modelGrid').innerHTML = Object.entries(cadOwner).map(([m, [p, label]]) => {
    const pos = poster(m);
    const name = (p.models && p.models.length > 1) ? `${p.title}: ${label}` : p.title;
    return `<article class="mcard" data-id="${p.id}" data-model="${m}" tabindex="0">
      ${pos ? `<img src="${pos}" alt="${esc(name)}" loading="lazy">` : `<div class="noimg">click to load 3D ↻</div>`}
      <div class="cap"><b>${esc(name)}</b><span class="mono">${yearOf(p)} ↻</span></div></article>`;
  }).join('');

  /* ── misc: small things, one line each ── */
  $('#miscList').innerHTML = MISC.slice().sort((a, b) => a.date.localeCompare(b.date)).map(p =>
    `<li><span class="mono">${yearOf(p)}</span><b>${esc(p.title)}</b><span>${esc(p.summary)}${p.made === 'ai' ? ' <em class="ai-tag">AI-made</em>' : ''}${p.link ? ` <a href="${p.link}">try it →</a>` : ''}</span></li>`).join('');

  /* ── journey ── */
  $('#journey').innerHTML = window.JOURNEY.map(j => `<li><div class="age">${j.age}</div><div><b>${esc(j.label)}</b><span>${esc(j.note)}</span></div></li>`).join('');
  $('#year').textContent = new Date().getFullYear();

  /* ── modal ── */
  const modal = $('#modal'), viewer = $('#viewer'), wrap = $('#viewerWrap');
  let stillEl = null;
  viewer.addEventListener('progress', e => { $('#progressBar').style.width = (e.detail.totalProgress * 100) + '%'; if (e.detail.totalProgress === 1) setTimeout(() => $('#progressBar').style.width = 0, 300); });

  function showModel(m) {
    if (stillEl) { stillEl.remove(); stillEl = null; }
    wrap.classList.remove('hidden');
    wrap.classList.toggle('light', m.startsWith('cad_'));
    viewer.poster = poster(m);
    viewer.src = 'models/' + m + '.glb';
    viewer.cameraOrbit = m.startsWith('cad_') ? '45deg 65deg auto' : '-25deg 55deg auto';
    viewer.autoRotate = true;
    document.querySelectorAll('#viewerTabs button').forEach(b => b.classList.toggle('on', b.dataset.model === m));
    document.querySelectorAll('#gallery button').forEach(b => b.classList.toggle('on', b.dataset.model === m));
  }
  function showStill(html, key) {
    wrap.classList.add('hidden');
    viewer.src = null;
    if (!stillEl) { stillEl = document.createElement('div'); stillEl.className = 'still'; wrap.after(stillEl); }
    stillEl.innerHTML = html;
    document.querySelectorAll('#gallery button').forEach(b => b.classList.toggle('on', b.dataset.key === key));
  }

  function open(id, model) {
    const p = byId[id]; if (!p) return;
    const ms = modelsOf(p);
    $('#viewerTabs').innerHTML = ms.length > 1 ? ms.map(([l, m]) => `<button data-model="${m}">${esc(l)}</button>`).join('') : '';
    const stills = [];
    if (p.mock && window.MOCKS[p.mock]) stills.push(['mock', window.MOCKS[p.mock](), '<span class="g3d">mock-up</span>']);
    (p.img || []).forEach((f, i) => stills.push(['img' + i, `<img src="${img(f)}" alt="${esc(p.title)}">`, `<img src="${img(f)}" alt="" loading="lazy">`]));
    (p.vid || []).forEach((v, i) => stills.push(['vid' + i,
      `<video src="img/vid/${v}.mp4" poster="img/vid/${v}.jpg" autoplay muted loop playsinline controls></video>`,
      `<img src="img/vid/${v}.jpg" alt="" loading="lazy"><span class="play">▶</span>`]));
    $('#gallery').innerHTML = (ms.length ? `<button data-model="${(model || ms[0][1])}" class="on"><span class="g3d">↻ 3D</span></button>` : '') +
      (stills.length > (ms.length ? 0 : 1) ? stills.map(([k, , t]) => `<button data-key="${k}">${t}</button>`).join('') : '');
    $('#gallery').onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.model) showModel(b.dataset.model);
      else { const s = stills.find(x => x[0] === b.dataset.key); showStill(s[1], s[0]); }
    };
    $('#viewerTabs').onclick = e => { const b = e.target.closest('button'); if (b) { showModel(b.dataset.model); const g = $('#gallery [data-model]'); if (g) g.dataset.model = b.dataset.model; } };

    if (ms.length) showModel(model || ms[0][1]);
    else if (stills.length) showStill(stills[0][1], stills[0][0]);
    else showStill(`<div class="glyph" style="font-size:64px">${thumbFor(p).replace(/<[^>]+>/g, '') || '•'}</div>`, '');

    const links = [];
    if (p.link) links.push(`<a class="btn" href="${p.link}">Try it →</a>`);
    if (p.blog) links.push(`<a class="btn ghost" href="${window.BLOG + p.blog}" target="_blank" rel="noopener">Blog write-up ↗</a>`);
    (p.ext || []).forEach(([l, u]) => links.push(`<a class="btn ghost" href="${u}" target="_blank" rel="noopener">${esc(l)} ↗</a>`));
    if (p.gh) links.push(`<a class="btn ghost" href="${window.GH}/${p.gh}" target="_blank" rel="noopener">GitHub ↗</a>`);
    if (p.id === 'wol') links.push(`<a class="btn ghost" href="projects/wake_on_lan/">Project page →</a>`);
    $('#modalInfo').innerHTML = `<div class="meta"><span class="year">${p.date}</span>${badge(p)}</div>
      <h3>${esc(p.title)}</h3><p>${esc(p.summary)}</p>
      <div class="tags">${p.tech.map(t => `<span class="tag">${esc(t)}</span>`).join('')}</div>
      <div class="tags" style="margin-top:10px">${p.cats.map(c => `<span class="tag">#${c.toLowerCase()}</span>`).join('')}</div>
      ${p.note ? `<p class="note status-note">${esc(p.note)}</p>` : ''}
      ${p.mock ? '<p class="note">Personal details are withheld. The screenshot is a mock-up with fake data.</p>' : ''}
      ${ms.length ? '<p class="note">The 3D model is exported from my own ' + (ms.some(([, m]) => !m.startsWith('cad_')) ? 'KiCad' : 'FreeCAD') + ' files. Drag to orbit, scroll to zoom.</p>' : ''}
      <div class="links">${links.join('')}</div>`;
    if (!modal.open) modal.showModal();
    history.replaceState(null, '', '#p/' + id);
  }
  function close() { modal.close(); }
  modal.addEventListener('close', () => { viewer.src = null; if (location.hash.startsWith('#p/')) history.replaceState(null, '', location.pathname); });
  $('#modalClose').onclick = close;
  modal.addEventListener('click', e => { if (e.target === modal) close(); });

  document.addEventListener('click', e => {
    const c = e.target.closest('[data-id]');
    if (c && !modal.contains(c)) open(c.dataset.id, c.dataset.model);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.matches('[data-id]')) open(e.target.dataset.id, e.target.dataset.model);
  });
  if (location.hash.startsWith('#p/')) open(location.hash.slice(3));
})();
