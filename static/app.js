const teeFields = {
  body_chest: ['Body chest circumference', 'Around the fullest chest, tape level.'],
  flat_chest: ['Flat chest width', 'Across the laid-flat shirt at the underarms.'],
  flat_hem: ['Flat hem width', 'Across the flat bottom edge.'],
  shirt_length: ['Shoulder to hem', 'High shoulder beside the neck to the hem.'],
  shoulder_span: ['Shoulder span', 'Across the back between shoulder seams.'],
  sleeve_length: ['Sleeve length', 'Shoulder seam to finished cuff.'],
  flat_sleeve_opening: ['Sleeve opening width', 'Across one flattened cuff.'],
  finished_band_width: ['Finished neckband width', 'Attachment seam to folded neck edge.']
};
const fitFields = {
  flat_bicep: ['Upper sleeve width', 'Across one sleeve laid flat at underarm level, including the desired ease.'],
  neck_width: ['Neck width', 'Across the neckline between the two shoulder seams, excluding the band.'],
  front_neck_depth: ['Front neck depth', 'From the high shoulder line vertically to the center front neckline seam.'],
  back_neck_depth: ['Back neck depth', 'From the high shoulder line vertically to the center back neckline seam.'],
  neckband_length: ['Neckband length', 'Relaxed length between joining seams on a tested band, before stretching.'],
  shoulder_drop: ['Shoulder drop', 'Vertical drop from the high shoulder to the outer shoulder seam.'],
  armhole_depth: ['Armhole depth', 'Vertical distance from the high shoulder to the underarm line.']
};
const fitNames = Object.keys(fitFields);
const fields = {...teeFields, ...fitFields,
  bodice_length: ['Bodice length', 'High shoulder to the gathered seam, above the hip.'],
  upper_tier_length: ['Upper tier length', 'From the bodice seam to the lower tier seam.'],
  waist: ['Waist circumference', 'Measure where the waistband will sit.'],
  hip: ['Hip circumference', 'Around the fullest part of the hips.'],
  hip_depth: ['Shoulder to hip', 'Vertical distance from high shoulder to fullest hip.'],
  skirt_length: ['Skirt length', 'From top of finished waistband to hem.']
};
const teeNames = Object.keys(teeFields);
const garmentFields = {
  t_shirt: teeNames,
  dress: [...teeNames, 'hip', 'hip_depth'],
  skirt: ['waist', 'hip', 'skirt_length', 'flat_hem']
};
const activeNames = () => {
  if ($('garment').value === 'dress' && $('cut').value !== 'plain') {
    return [...garmentFields.dress, 'bodice_length', ...($('cut').value === 'tiered' ? ['upper_tier_length'] : [])];
  }
  return garmentFields[$('garment').value] || teeNames;
};
const $ = id => document.getElementById(id);
const names = Object.keys(fields);
const everyday = {body_chest:92,flat_chest:50,flat_hem:50,shirt_length:64,shoulder_span:41,sleeve_length:19,flat_sleeve_opening:16,finished_band_width:1.5};
const exampleSizes = {
  t_shirt: everyday,
  dress: {...everyday, shirt_length:95, flat_hem:66, hip:98, hip_depth:60, bodice_length:42, upper_tier_length:27},
  skirt: {waist:72, hip:96, skirt_length:55, flat_hem:72}
};
let swatch = '';
let revision = 0, appliedScript = '', selectedScript = '', previewURL = null;
for (const [name, [title, hint]] of Object.entries(fields)) {
  const label = document.createElement('div');
  label.className = 'measure-field';
  label.innerHTML = `<label for="${name}">${title}</label><small id="hint-${name}">${hint}</small><input aria-describedby="hint-${name}" id="${name}" type="number" min="0.01" max="300" step="any" inputmode="decimal" required><small class="source" hidden></small>`;
  const optional = fitNames.includes(name);
  label.querySelector('input').required = !optional;
  $(optional ? 'fit-fields' : 'sizes').append(label);
}
const updateHelp = installMeasurementHelp(fields);
const renderCopy = bindCopy();
renderCopy();
const sizes = () => Object.fromEntries(activeNames().filter(key => $(key).value !== '').map(key => [key, Number($(key).value)]));
function clearPreview() {
  $('preview-panel').hidden = true;
  $('preview-image').removeAttribute('src');
  if (previewURL) URL.revokeObjectURL(previewURL);
  previewURL = null;
}
function changed() {
  revision++;
  $('status').textContent = '';
  $('reviewed').checked = false;
  clearPreview();
  renderMeasurements();
}
function renderMeasurements() {
  const skirt = $('garment').value === 'skirt';
  const dress = $('garment').value === 'dress';
  $('cut').parentElement.hidden = !dress;
  $('target-chest').parentElement.hidden = skirt;
  $('target-hip').parentElement.hidden = !dress && !skirt;
  $('target-waist').parentElement.hidden = !skirt;
  const visible = activeNames();
  $('fit-details').hidden = skirt;
  const estimate = v => v > 0 ? digits(v.toFixed(2)) : '—';
  for (const key of fitNames) $(key).placeholder = isFa() ? 'خودکار' : 'Auto';
  $('armhole_depth').placeholder = estimate(Number($('flat_chest').value)*.41);
  $('shoulder_drop').placeholder = estimate(Number($('shoulder_span').value)*.065);
  for (const key of names) {
    $(key).disabled = fitNames.includes(key) ? skirt : !visible.includes(key);
    $(key).parentElement.hidden = $(key).disabled;
  }
  for (const key of ['neckline','sleeve']) $(key).parentElement.hidden = skirt;
  $('style-tip').textContent = skirt ? t('Measure the hem flat before gathering. The 3 cm waistband holds 2.5 cm elastic.') : t('Choosing a sleeve fills an example length and cuff width. Adjust both to fit.');
  $('fit-tip').textContent = skirt ? t('Twice the flat hem width must exceed waist and hip by at least 4 cm. Check that the elastic stretches over your hips.') : t('Chest ease = twice the flat chest width minus body chest. Check the fit with a sample.');
  $('pieces').textContent = skirt ? t('Two pieces. Cut two panels on the fold and one waistband on the fold.') : t('Four pieces. Front, back, sleeve and neckband.');
  if (dress && $('cut').value !== 'plain') {
    $('pieces').textContent = $('cut').value === 'tiered' ? t('Six pieces. Bodice front and back, sleeve, neckband and two skirt tiers.') : t('Five pieces. Bodice front and back, sleeve, neckband and gathered skirt.');
  }
  const values = sizes();
  drawDesign(values);
  $('progress').textContent = isFa() ? digits(`${Object.keys(values).length} از ${visible.length} اندازه`) : `${Object.keys(values).length} of ${visible.length} measurements`;
  $('ease').textContent = skirt
    ? (values.flat_hem && values.hip ? isFa() ? digits(`آزادی باسن پیش از چین دادن: ${(2*values.flat_hem-values.hip).toFixed(1)} سانتی‌متر`) : `Hip ease before gathering: ${(2*values.flat_hem-values.hip).toFixed(1)} cm` : t('Hip ease appears here'))
    : values.flat_chest && values.body_chest
    ? isFa() ? digits(`آزادی سینه: ${(values.flat_chest*2-values.body_chest).toFixed(1)} سانتی‌متر`) : `Chest ease: ${(values.flat_chest * 2 - values.body_chest).toFixed(1)} cm`
    : t('Chest ease appears here');
  $('script-state').textContent = $('description').value.trim() !== appliedScript
    ? t('Script changed — apply it before preview or download.')
    : appliedScript ? t('Script applied. Review the measurements below.') : t('Or enter measurements manually below.');
}
function source(key, example = false) {
  const label = $(key).parentElement;
  label.classList.toggle('example-size', example);
  label.querySelector('.source').hidden = !example;
  label.querySelector('.source').textContent = t('Fictional example — replace for your fit');
}
$('form').addEventListener('input', event => {
  if (['search','neck-filter','cut-filter','target-chest','target-hip','target-waist'].includes(event.target.id)) return;
  if (event.target.id === 'swatch') return;
  if (event.target.id === 'print') clearSwatch();
  if (['color','print','model'].includes(event.target.id)) return drawDesign(sizes());
  if (event.target.id === 'sleeve' && sleeves.has(event.target.value)) {
    const [length, cuff] = {short_set_in:[19,16], three_quarter_set_in:[43,14], long_set_in:[59,10]}[event.target.value];
    $('sleeve_length').value = length;
    $('flat_sleeve_opening').value = cuff;
    source('sleeve_length',true);
    source('flat_sleeve_opening',true);
  }
  if (['reviewed','format','zoom'].includes(event.target.id)) return;
  if (event.target.id === 'cut') {
    const m = sizes();
    if (m.shirt_length && m.flat_chest && $('cut').value !== 'plain') {
      if (!m.bodice_length) $('bodice_length').value = Math.round(m.hip_depth * .68) || 42;
      if (!m.upper_tier_length) $('upper_tier_length').value = Math.round((m.shirt_length - Number($('bodice_length').value)) / 2);
      if (m.flat_hem < m.flat_chest*1.1) $('flat_hem').value = Math.ceil(m.flat_chest*1.5);
    }
  }
  if (event.target.id === 'garment') {
    for (const key of ['flat_hem','shirt_length']) {
      $(key).value = '';
      source(key);
    }
    $('interpretation').hidden = true;
  }
  if (names.includes(event.target.id)) source(event.target.id);
  if (event.target.id === 'description') {
    if (!event.target.value.trim()) appliedScript = '';
    $('interpretation').hidden = true;
    document.querySelectorAll('#examples button').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.script === event.target.value)));
  }
  changed();
});
async function request(url, options) {
  let response;
  try { response = await fetch(url, options); }
  catch { throw new Error(t('Could not reach the server. Check your connection and try again.')); }
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    if (isFa()) throw new Error(persianError(data.detail));
    throw new Error(Array.isArray(data.detail) ? data.detail.map(e => `${e.loc.join('.')}: ${e.msg}`).join('; ') : data.detail || `Request failed (${response.status}). Please try again.`);
  }
  return response;
}
const post = body => ({method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body)});
async function busy(message, action) {
  document.querySelectorAll('button').forEach(button => button.disabled = true);
  $('form').setAttribute('aria-busy', 'true');
  $('language').disabled = true;
  $('status').textContent = message;
  try { await action(); } catch (error) { $('status').textContent = error.message; }
  finally {
    document.querySelectorAll('button').forEach(button => button.disabled = false);
    $('language').disabled = false;
    showPage();
    $('form').removeAttribute('aria-busy');
  }
}
function patternBody(reviewRequired = false) {
  if ($('description').value.trim() !== appliedScript) throw new Error(t('Apply your changed script first, or clear it to use manual measurements.'));
  const overrides = {};
  for (const key of fitNames) {
    if ($(key).disabled || !$(key).value) continue;
    overrides[key] = Number($(key).value);
    $('fit-details').open = true;
  }
  for (const key of [...activeNames(), ...Object.keys(overrides)]) {
    if (!$(key).reportValidity() || !(Number($(key).value) >= .01 && Number($(key).value) <= 300)) throw new Error(isFa() ? `برای ${t(fields[key][0])} عددی بین ۰ و ۳۰۰ سانتی‌متر وارد کنید.` : `Enter a valid ${fields[key][0].toLowerCase()} in cm (up to 300).`);
  }
  const attributes = Object.fromEntries(['garment', 'neckline', 'sleeve'].map(key => [key, $(key).value]));
  if (attributes.garment === 'skirt') attributes.sleeve = attributes.neckline = 'none';
  else if (!['t_shirt','dress'].includes(attributes.garment) || !['crew','scoop','boat','ballet','v_neck'].includes(attributes.neckline) || !sleeves.has(attributes.sleeve)) throw new Error(t('Choose a gathered skirt or a supported tee or dress with set-in sleeves.'));
  if (reviewRequired && !$('reviewed').checked) throw new Error(t('Review the measurements and confirm cotton jersey before downloading.'));
  return {measurements:{unit:'cm', ...sizes(), ...overrides}, attributes, reviewed:$('reviewed').checked, fabric:'cotton_jersey'};
}
$('describe').onclick = () => busy(t('Reading your script…'), async () => {
  const version = revision, script = $('description').value.trim();
  const data = await (await request('/describe', post({description:script}))).json();
  if (version !== revision) throw new Error(t('The form changed. Apply the script again.'));
  if (data.attributes.garment !== $('garment').value) {
    for (const key of ['shirt_length','flat_hem']) {
      $(key).value = '';
      source(key);
    }
  }
  for (const [key, value] of Object.entries(data.attributes)) {
    if (value !== 'none') $(key).value = value;
  }
  const selected = catalog.find(item => item.script === script || item.fa.script === script);
  if (selected) for (const key of fitNames) $(key).value = '';
  if (fitNames.some(key=>data.measurements[key])) $('fit-details').open = true;
  if (selected?.model) $('model').value = selected.model;
  $('cut').value = construction(data.measurements);
  for (const [key, value] of Object.entries(data.measurements)) {
    $(key).value = value;
    source(key, script === selectedScript.trim());
  }
  appliedScript = script;
  changed();
  $('interpretation').hidden = false;
  $('interpretation').classList.toggle('error', !data.supported);
  $('interpretation').textContent = data.supported ? isFa() ? (data.warnings.length ? 'اندازه‌ای پیدا نشد. نام اندازه، عدد و واحد سانتی‌متر را بنویسید.' : 'مدل شناسایی شد. اندازه‌ها و جزئیات برش را پیش از چاپ بررسی کنید.') : [data.message, ...(data.warnings || [])].join(' ') : t('Unsupported or unclear style. Choose a gathered skirt, tee or T-shirt dress. Edit the script or review the style selections.');
  $('status').textContent = isFa() ? digits(`${Object.keys(data.measurements).length} اندازه اعمال شد. همهٔ اندازه‌ها و گزینه‌ها را بررسی کنید.`) : `${Object.keys(data.measurements).length} measurements applied. Review all sizes and style selections.`;
});
$('example').onclick = () => {
  for (const [key, value] of Object.entries(exampleSizes[$('garment').value] || everyday)) {
    if (!activeNames().includes(key) || $(key).value !== '') continue;
    $(key).value = value;
    source(key, true);
  }
  changed();
  $('status').textContent = t('Blank fields filled with fictional sample sizes. Replace them for your own fit.');
};
$('clear-form').onclick = () => {
  const format = $('format').value;
  $('form').reset();
  $('format').value = format;
  clearSwatch();
  filterGallery('all');
  appliedScript = selectedScript = '';
  names.forEach(key => source(key));
  document.querySelectorAll('#examples button').forEach(button => button.setAttribute('aria-pressed', 'false'));
  $('interpretation').hidden = true;
  changed();
  $('status').textContent = t('Form cleared.');
};
function showChecks(report, measurements) {
  const panel = $('checks');
  const title = document.createElement('strong');
  title.textContent = isFa()
    ? digits(`${report.checks} بررسی هندسی با خطای حداکثر ۰٫۰۱ میلی‌متر`)
    : `${report.checks} geometry checks passed within 0.01 mm`;
  const note = document.createElement('small');
  note.textContent = isFa() ? 'این بررسی برای مختصات الگو است. مقیاس چاپ و تن‌خور لباس را جداگانه آزمایش کنید.' :
    'Checks cover digital stitching lines. Verify printer scale and fit separately.';
  const list = document.createElement('dl');
  const keys = measurements.skirt_length ? ['skirt_length','flat_hem','waistband'] : [...fitNames,'neckline'];
  for (const key of keys) {
    const label = document.createElement('dt'), value = document.createElement('dd');
    label.textContent = t(fields[key]?.[0] || (key === 'waistband' ? 'Unfolded waistband' : 'Neckline seam'));
    const origin = measurements[key] ? t('Entered') : fields[key] ? t('Estimated') : t('Calculated');
    value.textContent = digits(report.actual[key].toFixed(2)) + (isFa() ? ' سانتی‌متر' : ' cm') + ' · ' + origin;
    list.append(label,value);
  }
  panel.replaceChildren(title,note,list);
}
$('preview').onclick = () => busy(t('Drawing your pattern…'), async () => {
  const body = patternBody(), version = revision;
  const response = await request('/preview?lang='+language, post({measurements:body.measurements, attributes:body.attributes}));
  const blob = await response.blob();
  if (version !== revision) throw new Error(t('The form changed. Preview again to see the current pattern.'));
  clearPreview();
  showChecks(JSON.parse(response.headers.get('X-Pattern-Checks')), body.measurements);
  previewURL = URL.createObjectURL(blob);
  $('preview-image').src = previewURL;
  $('preview-panel').hidden = false;
  $('zoom').value = 100;
  $('zoom').oninput();
  $('preview-image').parentElement.scrollTo(0, 0);
  $('status').textContent = t('Preview ready. Review the measurements before downloading.');
});
const formatHelp = {
  single: 'One large page at full scale, with cutting allowances. View it on screen or print on a wide-format printer.',
  pdf: 'Print at home on A4, then trim and tape the tiles using the assembly map.',
  plotter: 'Two guide pages followed by a separate full-size sheet for each pattern piece.',
  svg: 'Editable stitching lines at full scale. Add cutting allowances before cutting.'
};
function showFormat() {
  const format = $('format').value;
  $('format-help').textContent = t(formatHelp[format]);
  $('tile-tip').hidden = format !== 'pdf';
  $('scale-tip').hidden = $('allowance-tip').hidden = format === 'svg';
}
const formatKey = 'sew.download.format';
try {
  const saved = localStorage.getItem(formatKey);
  if (Object.hasOwn(formatHelp, saved)) $('format').value = saved;
} catch { /* Keep the default when storage is unavailable. */ }
$('format').onchange = () => {
  showFormat();
  try { localStorage.setItem(formatKey, $('format').value); } catch { /* Session only. */ }
};
showFormat();
$('form').onsubmit = event => {
  event.preventDefault();
  busy(t('Preparing your download…'), async () => {
    const body = patternBody(true), format = $('format').value, version = revision;
    const response = await request(`/pattern?format=${format}&lang=${language}`, post(body));
    const blob = await response.blob();
    if (version !== revision || !$('reviewed').checked) throw new Error(t('The form changed. Review it and download again.'));
    const url = URL.createObjectURL(blob), link = document.createElement('a');
    link.href = url; link.download = `sew-${body.attributes.garment === 't_shirt' ? 'shirt' : body.attributes.garment}.${format === 'svg' ? 'svg' : format === 'pdf' ? 'tiled.pdf' : format + '.pdf'}`;
    document.body.append(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    $('status').textContent = format === 'single' ? t('Single-page PDF ready. Print at 100% on a full-size sheet.') : format === 'plotter' ? t('Print-shop PDF ready. Use actual size for every sheet.') : format === 'pdf' ? t('PDF ready. Check the 10 cm calibration square before printing every tile.') : t('SVG ready. It contains stitching lines only; add cutting allowances before cutting.');
  });
};
const construction = m => m.upper_tier_length ? 'tiered' : m.bodice_length ? 'gathered' : 'plain';
let category = 'all', page = 0, matches = [];
const pageSize = 8;
function showPage() {
  const start = page * pageSize;
  for (const button of $('examples').children) button.hidden = true;
  for (const button of matches.slice(start, start + pageSize)) button.hidden = false;
  $('results').textContent = matches.length ? isFa() ? digits(`${start+1} تا ${Math.min(matches.length,start+pageSize)} از ${matches.length} مدل`) : `${start+1}–${Math.min(matches.length,start+pageSize)} of ${matches.length} designs` : t('No matches. Change your filters.');
  $('previous').disabled = !page;
  $('next').disabled = start + pageSize >= matches.length;
}
function filterGallery(value = category) {
  category = value;
  page = 0;
  const query = searchKey($('search').value);
  matches = [...$('examples').children].filter(({dataset:d}) =>
    (value === 'all' || d.sleeve === value || d.garment === value || d.model === value) &&
    (!$('neck-filter').value || d.neck === $('neck-filter').value) &&
    (!$('cut-filter').value || d.cut === $('cut-filter').value) &&
    query.split(/\s+/).every(word => d.search.includes(word)));
  for (const item of $('filters').children) item.setAttribute('aria-pressed', String(item.dataset.value === category));
  showPage();
}
for (const key of ['search','neck-filter','cut-filter']) $(key).oninput = () => filterGallery();
$('search').onkeydown = event => { if (event.key === 'Enter') event.preventDefault(); };
$('previous').onclick = () => { page--; showPage(); };
$('next').onclick = () => { page++; showPage(); };

let catalog = [];
async function loadExamples() {
  try {
    if (!catalog.length) catalog = await (await request('/examples')).json();
    const examples = catalog;
    $('filters').replaceChildren();
    $('examples').replaceChildren();
    for (const [value, label] of [['all', 'All designs'], ['men','Men'], ['women','Women'], ['skirt','Skirts'], ['dress','Dresses'], ['t_shirt','T-shirts'], ...sleeves]) {
      const filter = document.createElement('button');
      filter.type = 'button';
      filter.textContent = t(label);
      filter.setAttribute('aria-pressed', String(value === 'all'));
      filter.dataset.value = value;
      filter.onclick = () => {
        if (value === 'all') for (const key of ['search','neck-filter','cut-filter']) $(key).value = '';
        filterGallery(value);
      };
      $('filters').append(filter);
    }
    const featured = ['hazel-ruffle-midi','harbor-crew','fern-ballet-tee','iris-swing-mini',
                      'summit-long-sleeve','willow-prairie','olive-long-sleeve','gathered-midi',
                      'marina-flared-maxi','clover-gathered-maxi','iris-empire','marina-shift'];
    const rank = item => featured.includes(item.id) ? featured.indexOf(item.id) : featured.length;
    examples.sort((a,b) => rank(a)-rank(b));
    for (const example of examples) {
      const copy = isFa() ? example.fa : example;
      const button = document.createElement('button');
      button.type = 'button'; button.dataset.script = copy.script;
      button.setAttribute('aria-pressed', String($('description').value === copy.script));
      const title = document.createElement('span'), note = document.createElement('small');
      title.textContent = copy.name; note.textContent = copy.note;
      button.dataset.model = example.model || '';
      button.dataset.garment = example.attributes.garment;
      button.dataset.cut = example.attributes.garment === 'dress' ? construction(example.measurements) : '';
      button.dataset.neck = example.attributes.neckline;
      button.dataset.search = searchKey([example.model,example.name,example.note,example.script,example.fa.name,example.fa.note,example.fa.script, button.dataset.cut].join(' '));
      button.dataset.sleeve = example.attributes.sleeve;
      button.append(sketch(example, examples.indexOf(example)), title, note);
      button.onclick = () => {
        $('description').value = selectedScript = copy.script;
        document.querySelectorAll('#examples button').forEach(b => b.setAttribute('aria-pressed', String(b === button)));
        $('interpretation').hidden = true;
        $('description').scrollIntoView({block:'center'});
        changed();
        $('status').textContent = isFa() ? `مدل «${copy.name}» انتخاب شد. برای ثبت اندازه‌ها «اعمال توضیحات» را بزنید.` : `${copy.name} script loaded. Click Apply script to update measurements.`;
      };
      $('examples').append(button);
    }
    filterGallery();
  } catch { $('examples').textContent = t('Examples could not load. You can still write a script or enter sizes manually.'); }
}
const sleeves = new Map([['short_set_in','Short sleeve'], ['three_quarter_set_in','Three-quarter'], ['long_set_in','Long sleeve']]);
$('zoom').oninput = () => {
  $('scale').textContent = $('zoom').value + '%';
  $('preview-image').style.width = $('scale').textContent;
};

// Flat technical sketches use the example dimensions, independent of print scale.
function sketch(design, index, back=false) {
  const {measurements:m, attributes} = design;
  const art = document.createElement('div');
  art.className = 'sketch';
  const colors = ['#e1a27f','#90b8ae','#eac573','#9aafcd','#d99caa','#b1b99a','#bbabd0','#deb58e','#80b2b7','#d8a092','#9eabc0','#94ad91'];
  if (design.model) {
    art.classList.add('model-card');
    art.innerHTML = modelSketch(design,design.model,back,colors[index%colors.length]);
    return art;
  }
  if (attributes.garment === 'skirt') {
    const half = m.waist / 2, hem = m.flat_hem * .78, h = m.skirt_length;
    const folds = [-.8,-.52,-.24,.12,.4,.7].map(f =>
      `<path d="M${f*half} 8 Q${f*half} ${h*.4} ${f*hem} ${h-2}"/>`).join('');
    art.innerHTML = `<svg viewBox="-90 -6 180 116" aria-hidden="true" stroke="#30463f" stroke-width="1.1" fill="${colors[index%colors.length]}">
      <path d="M${-half} 0 H${half} V8 L${hem} ${h-3} Q0 ${h+4} ${-hem} ${h-3} L${-half} 8 Z"/>
      <g fill="none"><path d="M${-half} 8 H${half}"/><g opacity=".48">${folds}</g>
      <path stroke-dasharray="2 2" d="M${-hem+1} ${h-6} Q0 ${h+1} ${hem-1} ${h-6}"/></g></svg>`;
    return art;
  }
  const w = m.shoulder_span/2, h = m.shirt_length, c = m.flat_chest/2, hem = m.flat_hem/2;
  const neck = attributes.neckline;
  const n = w*({scoop:.46,boat:.59,ballet:.53,v_neck:.41}[neck] || .38);
  const front = {scoop:n*1.55,boat:w*.21,ballet:w*.54,v_neck:w*.73}[neck] || n;
  const d = back ? n*(neck === 'ballet' ? .88 : .3) : front;
  const angle = m.sleeve_length > 30 ? .53 : .84;
  const x = Math.max(w + m.sleeve_length*Math.sin(angle), c + 3 + m.flat_sleeve_opening*Math.cos(angle));
  const y = 3 + m.sleeve_length*Math.cos(angle);
  const a = x - m.flat_sleeve_opening*Math.cos(angle), b = y + m.flat_sleeve_opening*Math.sin(angle);
  const join = m.bodice_length, tier = join + m.upper_tier_length;
  const side = sign => `L${sign*w} 3 L${sign*x} ${y} L${sign*a} ${b} L${sign*c} ${c*.82} ${join ? 'L'+sign*c+' '+join : ''} L${sign*hem} ${h}`;
  const seams = `M${w} 3 Q${w-3} ${c*.68} ${c} ${c*.82} M${x-1} ${y-1.6} L${a-1} ${b-1.6}`;
  const collar = (r,drop) => neck === 'v_neck' && !back ? `L0 ${drop} L${-r} 0` : `C${r} ${drop*1.34} ${-r} ${drop*1.34} ${-r} 0`;
  function gathers(at,width) {
    let path = `M${-width} ${at} H${width}`;
    for(let i=-8;i<=8;i++) path += ` M${i*width/9} ${at} l${i/6} ${4+Math.abs(i%3)}`;
    return path;
  }
  const radius = Math.max(55, hem+5, x+4);
  const height = Math.max(h+10,b+10,attributes.garment === 'dress' ? 118 : 90);
  art.innerHTML = `<svg viewBox="${-radius} -5 ${2*radius} ${height}" aria-hidden="true" stroke="#30463f" stroke-width=".85" stroke-linejoin="round" fill="${colors[index%colors.length]}">
    <path d="M${-n} 0 ${side(-1)} H${hem} ${'L'+(join ? c+' '+join+' L' : '')+c+' '+c*.82} L${a} ${b} L${x} ${y} L${w} 3 L${n} 0 ${collar(n,d)} Z"/>
    <g fill="none" stroke-width=".55"><path d="${seams}"/><path transform="scale(-1 1)" d="${seams}"/>
    <path d="M${n+1.6} 0 ${collar(n+1.6,d+1.6)}"/>
    <path d="${join ? gathers(join,c) : ''} ${tier ? gathers(tier,c+(hem-c)*m.upper_tier_length/(h-join || 1)) : ''}"/>
    <path stroke-dasharray="1.4 1" d="M${-hem} ${h-2} H${hem}"/></g></svg>`;
  return art;
}
function drawDesign(values) {
  const garment = $('garment').value;
  const attrs = {garment, neckline:$('neckline').value};
  const sample = exampleSizes[garment] || everyday;
  const m = Object.fromEntries(activeNames().map(key => [key, values[key] || sample[key]]));
  const color = $('color').value;
  const motif = {
    stripe:'<path d="M0 2H8" stroke="white" stroke-width="1.2"/>',
    dot:'<circle cx="4" cy="4" r="1.3" fill="white"/>',
    check:'<path d="M0 2H8 M2 0V8" stroke="white" stroke-opacity=".4" stroke-width="4"/>'
  }[$('print').value] || '';
  const texture = swatch ? '<image width="8" height="8" preserveAspectRatio="xMidYMid slice" href="'+swatch+'"/>' : motif;
  const model = $('model').value;
  const label = model === 'men' ? 'Front and back on a man' : model === 'women' ? 'Front and back on a woman' : 'Front and back garment sketch';
  const sides = [false,true].map((back,i) => {
    const design = {measurements:m, attributes:attrs};
    const art = document.createElement('div');
    if (model !== 'flat') art.innerHTML = modelSketch(design,model,back,'url(#fabric)');
    const svg = model === 'flat' ? sketch(design,0,back).firstChild : art.firstElementChild;
    svg.setAttribute('fill','url(#fabric)');
    svg.setAttribute('x',i*210+5);
    svg.setAttribute('width',200);
    svg.setAttribute('height',245);
    return svg.outerHTML + `<text x="${105+i*210}" y="263">${back?t('Back'):t('Front')}</text>`;
  });
  $('drawing').innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 280" role="img" aria-label="${t(label)}" font-family="sans-serif" font-size="12" text-anchor="middle">
    <defs><pattern id="fabric" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="${color}" stroke="none"/>${texture}</pattern></defs>${sides.join('')}</svg>`;
  const caption = document.createElement('small');
  caption.textContent = activeNames().some(k=>!values[k]) ? t('Sketch fills blank dimensions with example sizes.') : t('Illustration only. Check the stitching preview for exact dimensions.');
  $('drawing').append(caption);
}
function clearSwatch() {
  swatch = '';
  $('swatch').value = '';
}
$('swatch').onchange = async () => {
  const file = $('swatch').files[0];
  if (!file) return;
  try {
    if (!['image/png','image/jpeg','image/webp'].includes(file.type) || file.size > 10000000) throw new Error();
    const photo = await createImageBitmap(file);
    if (file !== $('swatch').files[0]) { photo.close(); return; }
    const tile = document.createElement('canvas');
    tile.width = tile.height = 160;
    const side = Math.min(photo.width,photo.height);
    tile.getContext('2d').drawImage(photo,(photo.width-side)/2,(photo.height-side)/2,side,side,0,0,160,160);
    photo.close();
    swatch = tile.toDataURL('image/jpeg',.88);
    drawDesign(sizes());
    $('status').textContent = t('Swatch applied locally. Saved drafts and sketch downloads include the cropped fabric tile.');
  } catch {
    clearSwatch();
    drawDesign(sizes());
    $('status').textContent = t('Choose a JPG, PNG or WebP swatch up to 10 MB.');
  }
};
$('save-art').onclick = () => {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([$('drawing').firstChild.outerHTML],{type:'image/svg+xml'}));
  link.download = 'sew-sketch.svg';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href), 30000);
};
$('resize').onclick = () => {
  const m = sizes(), edits = {};
  if (activeNames().some(k=>!m[k])) return $('status').textContent = t('Apply a design or complete all measurements before resizing.');
  const targets = [...document.querySelectorAll('[id^=target-]')].filter(el => !el.parentElement.hidden);
  if (targets.some(el => el.value && (!el.checkValidity() || !(Number(el.value)>0 && Number(el.value)<=300)))) {
    $('status').textContent = isFa() ? 'اندازه‌ها باید مثبت و حداکثر ۳۰۰ سانتی‌متر باشند.' : 'Enter positive measurements up to 300 cm.';
    return;
  }
  const target = key => Number($('target-'+key).value);
  const chest = target('chest') || m.body_chest, hip = target('hip') || m.hip;
  if (m.waist) {
    edits.waist = target('waist') || m.waist;
    edits.flat_hem = Math.max(m.flat_hem*hip/m.hip, (Math.max(edits.waist,hip)+4)/2);
  } else {
    edits.body_chest = chest;
    edits.flat_chest = m.flat_chest + (chest-m.body_chest)/2;
    edits.flat_hem = m.flat_hem*edits.flat_chest/m.flat_chest;
    if (m.hip) {
      const depth = Number($('armhole_depth').value);
      const hipRatio = width => (m.hip_depth-(depth || width*.41))/(m.shirt_length-(depth || width*.41));
      const ratio = hipRatio(m.flat_chest);
      const ease = 2*(m.flat_chest+(m.flat_hem-m.flat_chest)*ratio)-m.hip;
      const newRatio = hipRatio(edits.flat_chest);
      const required = (hip+4)/2;
      if (!m.bodice_length) edits.flat_hem = Math.max(edits.flat_chest, edits.flat_chest + ((hip+Math.max(4,ease))/2-edits.flat_chest)/newRatio);
      else edits.flat_hem = Math.max(edits.flat_hem, m.upper_tier_length ? required**2/edits.flat_chest : required);
    }
  }
  if (m.hip) edits.hip = hip;
  if (Object.values(edits).some(v=>!(v>0 && v<=300)) || edits.flat_chest <= m.shoulder_span)
    return $('status').textContent = t('These sizes need manual adjustment. Check shoulder span and widths.');
  for (const [key,value] of Object.entries(edits)) {
    const next = Math.ceil(value*100)/100;
    if (next !== m[key]) { $(key).value = next; source(key); }
  }
  changed();
  $('status').textContent = t('Widths adjusted. Verify all measurements and preview the pattern.');
};

changed();
loadExamples();

const storageKey = 'sew.drafts.v1';
const draftFields = ['description','garment','neckline','sleeve','cut','color','print','model', ...names];
function readDrafts() {
  const drafts = JSON.parse(localStorage.getItem(storageKey) || '[]');
  if (!Array.isArray(drafts)) throw new Error();
  return drafts;
}
function storeDrafts(drafts) {
  localStorage.setItem(storageKey, JSON.stringify(drafts));
  renderDrafts();
}
function renderDrafts() {
  try {
    const drafts = readDrafts();
    $('count').textContent = drafts.length;
    $('saved').textContent = drafts.length ? '' : t('No saved drafts yet.');
    drafts.forEach(draft => {
      const row = document.createElement('div');
      const title = document.createElement('strong');
      title.textContent = draft.title;
      const open = document.createElement('button'), remove = document.createElement('button');
      open.textContent = t('Open');
      remove.textContent = t('Delete');
      remove.className = 'quiet';
      open.onclick = () => {
        if (($('description').value || Object.keys(sizes()).length) && !confirm(t('Replace the current form with this draft?'))) return;
        for (const key of draftFields) $(key).value = draft.values[key] ?? ({model:'flat',cut:'plain',color:'#90b8ae',print:'solid'}[key] || '');
        clearSwatch();
        if (/^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(draft.swatch)) swatch = draft.swatch;
        $('fit-details').open = fitNames.some(key=>$(key).value);
        appliedScript = draft.applied;
        selectedScript = draft.selected;
        translateSelectedExample();
        names.forEach(key => source(key, draft.examples.includes(key)));
        for (const item of $('examples').children) item.setAttribute('aria-pressed', String(item.dataset.script === $('description').value));
        $('interpretation').hidden = true;
        changed();
        $('description').focus();
        $('status').textContent = t('Draft opened. Review the form before downloading.');
      };
      remove.onclick = () => {
        if (!confirm(t('Delete this saved draft?'))) return;
        try { storeDrafts(readDrafts().filter(item => item.id !== draft.id)); }
        catch { $('status').textContent = t('Could not delete the draft.'); }
      };
      row.append(title, open, remove);
      $('saved').append(row);
    });
  } catch { $('saved').textContent = t('Browser storage unavailable. You can still preview and download patterns.'); }
}
$('save-form').onsubmit = event => {
  event.preventDefault();
  const title = $('draft-name').value.trim();
  if (!title || (!$('description').value.trim() && !Object.keys(sizes()).length)) {
    $('status').textContent = t('Enter a draft name and a script or measurements first.');
    return;
  }
  const values = Object.fromEntries(draftFields.map(key => [key, $(key).value]));
  const examples = names.filter(key => $(key).parentElement.classList.contains('example-size'));
  try {
    storeDrafts([{id:Date.now(), title, values, examples, swatch, applied:appliedScript, selected:selectedScript}, ...readDrafts()]);
    $('draft-name').value = '';
    $('status').textContent = t('Draft saved in this browser.');
  } catch { $('status').textContent = t('Could not save. Check available browser storage.'); }
};
window.addEventListener('storage', renderDrafts);
renderDrafts();

function translateSelectedExample() {
  const example = catalog.find(item => selectedScript && [item.script,item.fa.script].includes(selectedScript));
  if (!example || $('description').value !== selectedScript) return;
  const translated = isFa() ? example.fa.script : example.script;
  if (appliedScript === selectedScript) appliedScript = translated;
  $('description').value = selectedScript = translated;
}
$('language').onchange = () => {
  language = $('language').value;
  try { localStorage.setItem('sew.language',language); } catch { /* Current session only. */ }
  renderCopy();
  updateHelp();
  translateSelectedExample();
  $('status').textContent = '';
  $('interpretation').hidden = true;
  for (const key of names) source(key, $(key).parentElement.classList.contains('example-size'));
  renderMeasurements();
  showFormat();
  renderDrafts();
  loadExamples();
  if (!$('preview-panel').hidden) $('preview').click();
};
