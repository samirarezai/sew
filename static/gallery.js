// Display choices are independent of the dimensions returned by /examples.
const featuredLooks = new Map([
  ['selene-prairie', ['women-tall', '#476f78', 'leaf']],
  ['bay-boat-tee', ['men-short', '#c77c58', 'pinstripe']],
  ['jasmine-tiered-midi', ['women-broad', '#b56879', 'flower']],
  ['zinnia-empire', ['women-curvy', '#deb055', 'solid']],
  ['alder-longline', ['men-slim', '#6488a8', 'diamond']],
  ['saffron-tiered-maxi', ['women', '#b46343', 'leaf']],
  ['lilac-ballet-tee', ['women-petite', '#9687b5', 'pinstripe']],
  ['peony-swing-mini', ['women-broad', '#649781', 'dot']],
  ['dahlia-ruffle-midi', ['women', '#b25947', 'flower']],
  ['cedar-longline', ['men-tall', '#77a29a', 'solid']],
  ['meadow-midi', ['women-curvy', '#dcaa56', 'check']],
  ['iris-swing-mini', ['women-petite', '#809fc5', 'solid']],
  ['atlas-box-tee', ['men-broad', '#b67562', 'stripe']],
  ['willow-prairie', ['women-curvy', '#6a947b', 'flower']],
  ['wren-crop-tee', ['women-petite', '#b58cac', 'solid']],
  ['harbor-crew', ['men', '#7798b1', 'stripe']],
  ['hazel-ruffle-midi', ['women-petite', '#d78365', 'solid']],
  ['fern-ballet-tee', ['women', '#e4b35a', 'dot']],
  ['summit-long-sleeve', ['men', '#75918c', 'solid']],
  ['sunset-maxi', ['women-curvy', '#a95150', 'flower']],
  ['sage-swing-tee', ['women-curvy', '#97ac8b', 'solid']],
  ['marina-flared-maxi', ['women', '#7084ad', 'check']],
  ['ridge-v-neck', ['men', '#b99372', 'solid']],
  ['clover-gathered-maxi', ['women', '#a07c99', 'dot']]
]);

// Pick a swatch from the cut and finish, so reordering or adding a preset never
// changes another garment. Prints with small repeats leave short tiers legible.
const dressPalettes = {
  shift:           ['#426d69','#9b644e','#596e98','#9c5864','#658989'],
  trapeze:         ['#3b7384','#c47c55','#678a74','#95576b','#bb8a4c'],
  'column-maxi':   ['#454a6d','#777250','#885063','#406b66','#a3553e'],
  empire:          ['#b95659','#8a78a1','#668681','#cf9048','#6577a0'],
  'tea-dress':     ['#567563','#a9637d','#6d7da2','#bc7155','#527f89'],
  'drop-waist':    ['#648998','#98534d','#b88e57','#688369','#8a7591'],
  prairie:         ['#a66649','#3c6767','#8d5265','#526c90','#817d4d'],
  'two-tier-mini': ['#bb6f64','#7e759c','#608376','#568099','#b48644'],
  'swing-mini':    ['#d48667','#65967b','#9d6385','#bf8c49','#596d9e'],
  'flared-maxi':   ['#af5953','#576294','#44827a','#ad7541','#735778'],
  'gathered-maxi': ['#547769','#a66070','#70648f','#577391','#b57045'],
  'ruffle-midi':   ['#b35b45','#7d83a0','#9e5e6d','#62816a','#ac7a46']
};

function galleryLook(item) {
  const featured = featuredLooks.get(item.id);
  if (featured) return featured;
  const {measurements:m, attributes:a} = item;
  const men = item.model === 'men' || (!item.model && a.garment === 't_shirt' && m.shoulder_span >= 45);
  let model;
  if (men) {
    model = m.shoulder_span >= 50 ? 'men-broad' : m.shirt_length > 74 ? 'men-tall'
      : m.shirt_length < 68 ? 'men-short' : m.body_chest < 99 ? 'men-slim' : 'men';
  } else {
    model = m.shoulder_span >= 47 ? 'women-broad' : m.hip >= 112 || m.body_chest >= 106 ? 'women-curvy'
      : (m.hip < 94 || m.body_chest < 90) && !(m.shirt_length > 126) ? 'women-petite'
      : m.shirt_length >= 120 || m.skirt_length >= 90 ? 'women-tall' : 'women';
  }
  const palette = dressPalettes[item.id.slice(item.id.indexOf('-')+1)] ||
    (a.garment === 'skirt' ? ['#486b82','#6e8760','#b56b4a','#a25f71','#937e55'] :
      men ? ['#996546','#3e607b','#617f73','#a25245','#686381'] :
      ['#b65e62','#6375a3','#49827c','#967492','#bc814d']);
  const prints = a.garment === 't_shirt' ? ['stripe','solid','pinstripe','solid','diamond','dot','solid'] :
    m.upper_tier_length ? ['flower','solid','dot','leaf','solid','check','solid'] :
    ['leaf','solid','diamond','flower','pinstripe','solid','dot','check','solid'];
  // Cycle finishes within a cut using the neckline and sleeve length.
  const neck = ['crew','scoop','boat','ballet','v_neck'].indexOf(a.neckline);
  const sleeve = ['short_set_in','three_quarter_set_in','long_set_in'].indexOf(a.sleeve);
  const tone = m.waist ? (m.waist + m.skirt_length) : neck + 2*sleeve + Math.floor(m.shirt_length/8);
  const pattern = m.waist ? m.hip + m.flat_hem : 3*neck + sleeve + Math.floor(m.shirt_length/5);
  return [model, palette[tone % palette.length], prints[pattern % prints.length]];
}

function designStyle(item) {
  const {measurements:m, attributes:a} = item;
  if (m.skirt_length) return t(m.upper_tier_length ? 'Two-tier skirt' : 'Single-tier skirt');
  const neckline = {crew:'Crew neck', scoop:'Scoop neck', boat:'Boat neck', ballet:'Ballet neck', v_neck:'V-neck'};
  const sleeve = {short_set_in:'Short sleeve', three_quarter_set_in:'Three-quarter sleeve', long_set_in:'Long sleeve'};
  return [t(neckline[a.neckline]), t(sleeve[a.sleeve])].join(' · ');
}

function designArt(item, flat, back, id) {
  const [model, color, print] = item.look;
  const art = document.createElement('div');
  art.innerHTML = garmentSVG(item, flat ? 'flat' : model, back, 'url(#'+id+')');
  const svg = art.firstElementChild;
  svg.insertAdjacentHTML('afterbegin', fabricPattern(id, color, print));
  return svg;
}

function designNote(item) {
  const m = item.measurements;
  const cm = n => digits(Number(n.toFixed(2))) + (isFa() ? ' سانتی‌متر' : ' cm');
  if (m.upper_tier_length) {
    const start = m.skirt_length ? skirtClearance(m.waist,m.hip) : m.flat_chest;
    const join = cm(Math.sqrt(start*m.flat_hem));
    const top = m.skirt_length ? t('Sew the upper panels to the waistband without gathering.') :
      isFa() ? `عرض هر تکهٔ بالا را با چین دادن از ${join} به ${cm(start)} برسانید.` :
      `Gather each upper panel from ${join} to ${cm(start)} at the bodice.`;
    return top + ' ' + (isFa() ? `عرض هر تکهٔ پایین را با چین دادن از ${cm(m.flat_hem)} به ${join} برسانید.` :
      `Gather each lower panel from ${cm(m.flat_hem)} to ${join} at the tier seam.`);
  }
  if (m.bodice_length) {
    return isFa() ? `برای اتصال دامن به بالاتنه، عرض هر تکهٔ دامن را با چین دادن از ${cm(m.flat_hem)} به ${cm(m.flat_chest)} برسانید. چین‌ها را بین علامت‌ها پخش کنید.` :
      `Gather each ${cm(m.flat_hem)} skirt panel to fit the ${cm(m.flat_chest)} bodice. Spread the gathers evenly between the marks.`;
  }
  if (m.skirt_length) {
    return isFa() ? `قد هر تکهٔ دامن بدون کمری ${cm(m.skirt_length-3)} است. پیش از بستن کمری مطمئن شوید که کش ۲٫۵ سانتی‌متری از باسن رد می‌شود.` :
      `Each panel finishes at ${cm(m.skirt_length-3)} below the waistband. Check that the 2.5 cm elastic stretches over the hips before closing the casing.`;
  }
  const b = sketchBlock(m, item.attributes.neckline);
  return t({
    v_neck:'Mark the center front before sewing. Pivot at the point of the V to keep both sides even.',
    scoop:'Support the scoop as you sew. Stretch the band between the marks and keep the neckline relaxed.',
    crew:'Check the neck opening on a sample. The band should stretch over your head and lie flat afterward.',
    boat:'Check the position of both shoulder seams before attaching the wide, shallow neckband.',
    ballet:'Mark the front and back before joining the shoulders. The two necklines have similar depths.'
  }[item.attributes.neckline]) + ' ' + (isFa() ?
    `گودی جلو ${cm(b.frontDrop)} و پشت ${cm(b.backDrop)} است.` :
    `The front neck is ${cm(b.frontDrop)} deep and the back is ${cm(b.backDrop)}.`);
}

// Repeated cuts are interleaved so a page contains different silhouettes.
// Keep the featured designs together on the opening pages.
function browseOrder(items) {
  const byId = new Map(items.map(item => [item.id, item]));
  const ordered = [...featuredLooks.keys()].map(id => byId.get(id)).filter(Boolean);
  const groups = new Map();
  for (const item of items) {
    if (featuredLooks.has(item.id)) continue;
    const m = item.measurements;
    const key = item.attributes.garment === 'dress' ? 'dress-' + m.shirt_length :
      item.model || item.attributes.garment;
    if (!groups.has(key)) groups.set(key,[]);
    groups.get(key).push(item);
  }
  const rows = [...groups.values()];
  // Stagger the neckline and sleeve combinations shared by the dress cuts.
  rows.forEach((row,i) => {
    if (row[0].attributes.garment === 'dress') row.push(...row.splice(0, i*4 % row.length));
  });
  const depth = Math.max(0,...rows.map(row=>row.length));
  for (let i=0;i<depth;i++) {
    for (const row of rows) if (row[i]) ordered.push(row[i]);
  }
  return ordered;
}

function setupGallery(selectScript) {
  const pageSize = 8;
  const favoriteKey = 'sew.favorites.v1';
  const controls = ['search','sleeve-filter','neck-filter','cut-filter'].map($);
  const tabs = [...$('filters').querySelectorAll('[data-value]')];
  const heart = $('favorites').querySelector('svg');
  let category = 'all', page = 0, flat = false;
  let designs = [], matches = [], favorites = new Set();
  const copy = item => isFa() ? item.fa : item;

  // Inspect a preset without replacing any work in the sizing form.
  const dialog = $('design-details');
  const layout = dialog.querySelector('.detail-layout');
  let detailItem, view;
  const views = ['Front on model', 'Back on model', 'Front flat sketch', 'Back flat sketch'];
  function showView(index) {
    view = index;
    const image = designArt(detailItem, view >= 2, !!(view%2), 'detail-fabric');
    $('detail-art').replaceChildren(image);
    $('detail-art').setAttribute('aria-label', t(views[index]) + ' · ' + copy(detailItem).name);
    [...$('detail-views').children].forEach((button,i) => button.setAttribute('aria-pressed', i === index));
  }

  function displayDetails(item) {
    detailItem = item;
    const {measurements:m} = item;
    const pieces = (m.skirt_length ? 2 : 4) + Number(!!m.bodice_length) + Number(!!m.upper_tier_length);
    $('detail-meta').textContent = isFa() ? digits(`تریکوی نخی · ${pieces} قطعه الگو`) : `Cotton jersey · ${pieces} pattern pieces`;
    const [,color,print] = item.look;
    $('detail-swatch').innerHTML = `<svg viewBox="0 0 23 23">${fabricPattern('detail-sample',color,print)}<rect width="23" height="23" fill="url(#detail-sample)"/></svg>`;
    $('detail-title').textContent = copy(item).name;
    $('detail-style').textContent = designStyle(item);
    const sizes = m.skirt_length
      ? [['Skirt length',m.skirt_length],['Waist circumference',m.waist],['Hip circumference',m.hip]]
      : [['Shoulder to hem',m.shirt_length],['Body chest circumference',m.body_chest],
         ['Chest ease',m.flat_chest*2-m.body_chest],['Sleeve length',m.sleeve_length]];
    if (m.bodice_length) sizes.push(['Bodice length',m.bodice_length]);
    if (m.upper_tier_length) {
      sizes.push(['Upper tier length',m.upper_tier_length],
        ['Lower tier length',(m.skirt_length ? m.skirt_length-3 : m.shirt_length-m.bodice_length)-m.upper_tier_length]);
    }
    sizes.push(['Flat hem width',m.flat_hem]);
    $('detail-sizes').replaceChildren();
    for (const [label,size] of sizes) {
      const dt = document.createElement('dt'), dd = document.createElement('dd');
      dt.textContent = t(label);
      dd.textContent = digits(size) + (isFa() ? ' سانتی‌متر' : ' cm');
      $('detail-sizes').append(dt,dd);
    }
    $('detail-note').textContent = designNote(item);
    $('detail-views').replaceChildren(...views.map((label,i) => {
      const thumb = document.createElement('button');
      thumb.type = 'button';
      thumb.setAttribute('aria-label',t(label));
      thumb.title = t(label);
      thumb.append(designArt(item, i >= 2, !!(i%2), 'thumbnail-'+i));
      thumb.onclick = () => showView(i);
      return thumb;
    }));
    showView(view);
    $('detail-prev').hidden = $('detail-next').hidden = matches.length < 2;
  }
  function openDetails(item) {
    view = flat ? 2 : 0;
    displayDetails(item);
    dialog.showModal();
    layout.scrollTop = 0;
  }
  function stepDetails(direction) {
    if (matches.length < 2) return;
    const index = matches.indexOf(detailItem);
    displayDetails(matches[(index+direction+matches.length)%matches.length]);
    layout.scrollTop = 0;
  }
  $('detail-prev').onclick = () => stepDetails(-1);
  $('detail-next').onclick = () => stepDetails(1);
  dialog.addEventListener('keydown', event => {
    if (!['ArrowLeft','ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    stepDetails((event.key === 'ArrowRight') !== isFa() ? 1 : -1);
  });
  dialog.querySelector('.dismiss').onclick = () => dialog.close();
  dialog.onclick = event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  };
  $('detail-select').onclick = () => {
    dialog.close();
    page = Math.max(0, Math.floor(matches.indexOf(detailItem)/pageSize));
    changeView(view >= 2);
    selectScript(copy(detailItem));
    updateSelection();
    $('description').focus({preventScroll:true});
  };

  function updateSelection() {
    const script = $('description').value;
    for (const button of $('examples').querySelectorAll('.design')) {
      button.setAttribute('aria-pressed', button.dataset.script === script);
    }
  }

  function readFavorites() {
    try {
      const saved = JSON.parse(localStorage.getItem(favoriteKey) || '[]');
      if (Array.isArray(saved)) favorites = new Set(designs.filter(d => saved.includes(d.id)).map(d => d.id));
    } catch { /* Keep the current selection when storage is unavailable. */ }
  }

  function card(item, index) {
    const text = copy(item);
    const wrapper = document.createElement('div');
    wrapper.className = 'gallery-card';
    const button = document.createElement('button');
    button.className = 'design';
    button.type = 'button';
    button.dataset.script = text.script;
    const title = document.createElement('span'), note = document.createElement('small');
    title.textContent = text.name;
    const m = item.measurements;
    note.textContent = m.skirt_length ? text.note : designStyle(item);
    const art = document.createElement('div');
    art.className = 'sketch';
    art.setAttribute('aria-hidden', 'true');
    art.append(designArt(item, flat, false, 'swatch-' + index));
    button.append(art, title, note);
    button.onclick = event => {
      selectScript(text);
      updateSelection();
      if (event.detail === 0) $('description').focus({preventScroll:true});
    };

    const favorite = document.createElement('button');
    favorite.className = 'favorite';
    favorite.type = 'button';
    favorite.append(heart.cloneNode(true));
    favorite.setAttribute('aria-label', t('Favorite') + ' · ' + text.name);
    favorite.setAttribute('aria-pressed', favorites.has(item.id));
    favorite.onclick = () => {
      if (favorites.has(item.id)) favorites.delete(item.id);
      else favorites.add(item.id);
      try { localStorage.setItem(favoriteKey, JSON.stringify([...favorites])); }
      catch { $('status').textContent = t('Favorites are only available until you reload this page.'); }
      favorite.setAttribute('aria-pressed', favorites.has(item.id));
      $('favorite-count').textContent = digits(favorites.size);
      if (category === 'favorites') {
        filter(false);
        const buttons = $('examples').querySelectorAll('.favorite');
        (buttons[Math.min(index, buttons.length-1)] || $('favorites')).focus({preventScroll:true});
      }
    };
    const inspect = document.createElement('button');
    inspect.type = 'button';
    inspect.className = 'inspect';
    inspect.setAttribute('aria-label', t('View details') + ' · ' + text.name);
    inspect.setAttribute('aria-haspopup', 'dialog');
    inspect.title = t('View details');
    inspect.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.8"/><path d="m16 16 5 5M7.5 10.5h6M10.5 7.5v6"/></svg>';
    inspect.onclick = () => openDetails(item);
    wrapper.append(button, favorite, inspect);
    return wrapper;
  }

  function updatePager() {
    $('previous').disabled = page === 0;
    $('next').disabled = (page+1)*pageSize >= matches.length;
  }

  function showRanges(count) {
    const range = index => {
      const start = index*pageSize + 1, end = Math.min(count, start+pageSize-1);
      return isFa() ? digits(`${start} تا ${end} از ${count} مدل`) :
        `${start}–${end} of ${count} ${count===1?'design':'designs'}`;
    };
    $('results').textContent = count ? range(page) : t('No matches');
    $('jump').hidden = count <= pageSize;
    if (!$('jump').hidden) {
      const pages = Array.from({length:Math.ceil(count/pageSize)}, (_, i) => new Option(range(i), i));
      $('jump').replaceChildren(...pages);
      $('jump').value = page;
    }
  }

  function render() {
    if (!designs.length) return;
    const count = matches.length;
    page = Math.min(page, Math.max(0, Math.ceil(count/pageSize)-1));
    const start = page*pageSize, end = Math.min(count, start+pageSize);
    $('examples').replaceChildren(...matches.slice(start,end).map(card));
    updateSelection();
    $('favorite-count').textContent = digits(favorites.size);
    showRanges(count);
    $('empty-gallery').hidden = count !== 0;
    $('empty-message').textContent = category === 'favorites' && !favorites.size
      ? t('Use the heart on a design to save it here.') : t('No matches. Change your filters.');
    updatePager();
  }

  function filter(resetPage = true) {
    if (resetPage) page = 0;
    const words = searchKey($('search').value).split(/\s+/);
    const newOnly = $('new-only').getAttribute('aria-pressed') === 'true';
    matches = designs.filter(item =>
      (!newOnly || item.new) &&
      (category === 'all' || item.attributes.garment === category || item.model === category ||
        (category === 'favorites' && favorites.has(item.id))) &&
      (!$('sleeve-filter').value || item.attributes.sleeve === $('sleeve-filter').value) &&
      (!$('neck-filter').value || item.attributes.neckline === $('neck-filter').value) &&
      (!$('cut-filter').value || item.cut === $('cut-filter').value) &&
      words.every(word => item.search.includes(word)));
    render();
  }

  function chooseCategory(value, resetFilters = false) {
    category = value;
    for (const tab of tabs) tab.setAttribute('aria-pressed', tab.dataset.value === value);
    if (resetFilters) $('new-only').setAttribute('aria-pressed', 'false');
    for (const option of $('cut-filter').options) {
      option.hidden = Boolean(option.dataset.kind && ['dress','skirt'].includes(value) && option.dataset.kind !== value);
    }
    if ($('cut-filter').selectedOptions[0]?.hidden) $('cut-filter').value = '';
    for (const control of controls) {
      control.hidden = control.id === 'cut-filter' ? ['men','women','t_shirt'].includes(value)
        : value === 'skirt' && control.id !== 'search';
      if (control.hidden || resetFilters) control.value = '';
    }
    filter();
  }

  function changeView(showFlat) {
    flat = showFlat;
    $('show-flat').setAttribute('aria-pressed', flat);
    $('show-models').setAttribute('aria-pressed', !flat);
    render();
  }

  for (const tab of tabs) tab.onclick = () => chooseCategory(tab.dataset.value, ['all','favorites'].includes(tab.dataset.value));
  $('new-only').onclick = () => {
    const toggle = $('new-only');
    toggle.setAttribute('aria-pressed', toggle.getAttribute('aria-pressed') !== 'true');
    filter();
  };
  for (const control of controls) control.oninput = () => filter();
  $('search').onkeydown = event => { if (event.key === 'Enter') event.preventDefault(); };
  $('show-models').onclick = () => changeView(false);
  $('show-flat').onclick = () => changeView(true);
  $('reset-filters').onclick = () => { chooseCategory('all', true); tabs[0].focus(); };
  $('previous').onclick = () => { page--; render(); };
  $('next').onclick = () => { page++; render(); };
  $('jump').onchange = () => { page = Number($('jump').value); render(); };
  window.addEventListener('storage', event => {
    if (event.key !== favoriteKey && event.key !== null) return;
    readFavorites();
    filter(false);
  });

  function load(items) {
    designs = browseOrder(items).map(item => {
      const cut = item.attributes.garment === 'dress' ? construction(item.measurements) :
        item.attributes.garment === 'skirt' ? (item.measurements.upper_tier_length ? 'tiered-skirt' : 'single-skirt') : '';
      const search = searchKey([item.model,item.name,item.note,item.script,item.fa.name,item.fa.note,item.fa.script,cut].join(' '));
      return {...item, cut, search, look:galleryLook(item)};
    });
    readFavorites();
    chooseCategory(category);
  }

  return {
    load, render, updateSelection, updatePager, reset: () => chooseCategory('all', true),
    find(script) { return designs.find(item => item.script === script || item.fa.script === script); },
    get flat() { return flat; }
  };
}
