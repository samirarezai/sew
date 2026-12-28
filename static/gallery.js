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
  ['clover-gathered-maxi', ['women-petite', '#a07c99', 'dot']]
]);

function galleryLook(item, index) {
  const featured = featuredLooks.get(item.id);
  if (featured) return featured;
  const colors = ['#ce846c','#6d9f96','#dfa958','#849dc2','#c48798','#9aa979','#a995b9','#d7a478','#68a1ad','#ad6150'];
  const women = ['women', 'women-curvy', 'women-petite', 'women-tall', 'women-broad'];
  const men = ['men', 'men-tall', 'men-broad', 'men-short', 'men-slim'];
  const useMen = item.model === 'men' || (!item.model && item.attributes.garment === 't_shirt' && index%2);
  const models = useMen ? men : women;
  const model = models[index%models.length];
  const prints = ['solid','stripe','solid','dot','solid','check','flower','leaf','pinstripe','solid','diamond'];
  return [model, colors[index%colors.length], prints[index%prints.length]];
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
    note.textContent = text.note;
    const [model, color, print] = item.look;
    const art = document.createElement('div');
    art.className = 'sketch';
    art.setAttribute('aria-hidden', 'true');
    const id = 'swatch-' + index;
    art.innerHTML = garmentSVG(item, flat ? 'flat' : model, false, 'url(#'+id+')');
    art.firstElementChild.insertAdjacentHTML('afterbegin', fabricPattern(id, color, print));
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
    wrapper.append(button, favorite);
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
    const order = [...featuredLooks.keys()];
    const rank = item => featuredLooks.has(item.id) ? order.indexOf(item.id) : order.length;
    designs = items.map((item,index) => {
      const cut = item.attributes.garment === 'dress' ? construction(item.measurements) :
        item.attributes.garment === 'skirt' ? (item.measurements.upper_tier_length ? 'tiered-skirt' : 'single-skirt') : '';
      const search = searchKey([item.model,item.name,item.note,item.script,item.fa.name,item.fa.note,item.fa.script,cut].join(' '));
      return {...item, cut, search, look:galleryLook(item,index)};
    }).sort((a,b) => rank(a)-rank(b));
    readFavorites();
    chooseCategory(category);
  }

  return {
    load, render, updateSelection, updatePager, reset: () => chooseCategory('all', true),
    find(script) { return designs.find(item => item.script === script || item.fa.script === script); },
    get flat() { return flat; }
  };
}
