const fields = {
  body_chest: ['Body chest circumference', 'Around the fullest chest, tape level.'],
  flat_chest: ['Shirt chest width', 'Across the laid-flat shirt at the underarms.'],
  flat_hem: ['Shirt hem width', 'Across the flat bottom edge.'],
  shirt_length: ['Shirt length', 'High shoulder beside the neck to the hem.'],
  shoulder_span: ['Shoulder span', 'Across the back between shoulder seams.'],
  sleeve_length: ['Sleeve length', 'Shoulder seam to finished cuff.'],
  flat_sleeve_opening: ['Sleeve opening width', 'Across one flattened cuff.'],
  finished_band_width: ['Finished neckband width', 'Attachment seam to folded neck edge.']
};
const $ = id => document.getElementById(id);
const names = Object.keys(fields);
const exampleSizes = {body_chest:92,flat_chest:50,flat_hem:50,shirt_length:64,shoulder_span:41,sleeve_length:19,flat_sleeve_opening:16,finished_band_width:1.5};
let revision = 0, appliedScript = '', selectedScript = '', previewURL = null;
for (const [name, [title, hint]] of Object.entries(fields)) {
  const label = document.createElement('label');
  label.innerHTML = `${title}<small>${hint}</small><input id="${name}" type="number" min="0.01" max="300" step="any" inputmode="decimal" required><small class="source" hidden></small>`;
  $('sizes').append(label);
}
const sizes = () => Object.fromEntries(names.filter(key => $(key).value !== '').map(key => [key, Number($(key).value)]));
function clearPreview() {
  $('preview-panel').hidden = true;
  $('preview-image').removeAttribute('src');
  if (previewURL) URL.revokeObjectURL(previewURL);
  previewURL = null;
}
function changed() {
  revision++;
  $('reviewed').checked = false;
  clearPreview();
  const values = sizes();
  $('progress').textContent = `${Object.keys(values).length} of 8 measurements`;
  $('ease').textContent = values.flat_chest && values.body_chest
    ? `Chest ease: ${(values.flat_chest * 2 - values.body_chest).toFixed(1)} cm`
    : 'Chest ease appears here';
  $('script-state').textContent = $('description').value.trim() !== appliedScript
    ? 'Script changed — apply it before preview or download.'
    : appliedScript ? 'Script applied. Review the measurements below.' : 'Or enter measurements manually below.';
}
function source(key, example = false) {
  const label = $(key).parentElement;
  label.classList.toggle('example-size', example);
  label.querySelector('.source').hidden = !example;
  label.querySelector('.source').textContent = 'Fictional example — replace for your fit';
}
$('form').addEventListener('input', event => {
  if (event.target.id === 'reviewed' || event.target.id === 'format') return;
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
  catch { throw new Error('Could not reach the server. Check your connection and try again.'); }
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(Array.isArray(data.detail) ? data.detail.map(e => `${e.loc.join('.')}: ${e.msg}`).join('; ') : data.detail || `Request failed (${response.status}). Please try again.`);
  }
  return response;
}
const post = body => ({method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body)});
async function busy(message, action) {
  document.querySelectorAll('button').forEach(button => button.disabled = true);
  $('form').setAttribute('aria-busy', 'true');
  $('status').textContent = message;
  try { await action(); } catch (error) { $('status').textContent = error.message; }
  finally {
    document.querySelectorAll('button').forEach(button => button.disabled = false);
    $('form').removeAttribute('aria-busy');
  }
}
function patternBody(reviewRequired = false) {
  if ($('description').value.trim() !== appliedScript) throw new Error('Apply your changed script first, or clear it to use manual measurements.');
  for (const key of names) {
    if (!$(key).reportValidity()) throw new Error(`Enter a valid ${fields[key][0].toLowerCase()} in cm (up to 300).`);
  }
  const attributes = Object.fromEntries(['garment', 'neckline', 'sleeve'].map(key => [key, $(key).value]));
  if (attributes.garment !== 't_shirt' || attributes.neckline !== 'crew' || attributes.sleeve !== 'short_set_in') throw new Error('This draft supports only crew-neck T-shirts with short set-in sleeves.');
  if (reviewRequired && !$('reviewed').checked) throw new Error('Review the measurements and confirm cotton jersey before downloading.');
  return {measurements:{unit:'cm', ...sizes()}, attributes, reviewed:$('reviewed').checked, fabric:'cotton_jersey'};
}
$('describe').onclick = () => busy('Reading your script…', async () => {
  const version = revision, script = $('description').value.trim();
  const data = await (await request('/describe', post({description:script}))).json();
  if (version !== revision) throw new Error('The form changed. Apply the script again.');
  for (const [key, value] of Object.entries(data.attributes)) $(key).value = value;
  for (const [key, value] of Object.entries(data.measurements)) {
    $(key).value = value;
    source(key, script === selectedScript.trim());
  }
  appliedScript = script;
  changed();
  $('interpretation').hidden = false;
  $('interpretation').classList.toggle('error', !data.supported);
  $('interpretation').textContent = data.supported ? [data.message, ...(data.warnings || [])].join(' ') : 'Unsupported or unclear style. Only crew-neck tees with short set-in sleeves can be drafted. Edit the script or review the style selections.';
  $('status').textContent = `${Object.keys(data.measurements).length} measurements applied. Other entered sizes were kept. Review all sizes and style selections.`;
});
$('example').onclick = () => {
  for (const [key, value] of Object.entries(exampleSizes)) {
    if ($(key).value !== '') continue;
    $(key).value = value;
    source(key, true);
  }
  changed();
  $('status').textContent = 'Blank fields filled with fictional everyday sizes. Replace them for your own fit.';
};
$('clear-form').onclick = () => {
  $('form').reset();
  appliedScript = selectedScript = '';
  names.forEach(key => source(key));
  document.querySelectorAll('#examples button').forEach(button => button.setAttribute('aria-pressed', 'false'));
  $('interpretation').hidden = true;
  changed();
  $('status').textContent = 'Form cleared.';
};
$('preview').onclick = () => busy('Drawing your pattern…', async () => {
  const body = patternBody(), version = revision;
  const response = await request('/preview', post({measurements:body.measurements, attributes:body.attributes}));
  const blob = await response.blob();
  if (version !== revision) throw new Error('The form changed. Preview again to see the current pattern.');
  clearPreview();
  previewURL = URL.createObjectURL(blob);
  $('preview-image').src = previewURL;
  $('preview-panel').hidden = false;
  $('status').textContent = 'Preview ready. Review the measurements before downloading.';
});
$('form').onsubmit = event => {
  event.preventDefault();
  busy('Preparing your download…', async () => {
    const body = patternBody(true), format = $('format').value, version = revision;
    const response = await request(`/pattern?format=${format}`, post(body));
    const blob = await response.blob();
    if (version !== revision || !$('reviewed').checked) throw new Error('The form changed. Review it and download again.');
    const url = URL.createObjectURL(blob), link = document.createElement('a');
    link.href = url; link.download = `sew-shirt.${format}`;
    document.body.append(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    $('status').textContent = format === 'pdf' ? 'PDF ready. Check the 10 cm calibration square before printing every tile.' : 'SVG ready. It contains stitching lines only; add cutting allowances before cutting.';
  });
};
async function loadExamples() {
  try {
    const examples = await (await request('/examples')).json();
    for (const example of examples) {
      const button = document.createElement('button');
      button.type = 'button'; button.dataset.script = example.script;
      button.setAttribute('aria-pressed', 'false');
      const title = document.createElement('span'), note = document.createElement('small');
      title.textContent = example.name; note.textContent = example.note;
      button.append(title, note);
      button.onclick = () => {
        $('description').value = selectedScript = example.script;
        document.querySelectorAll('#examples button').forEach(b => b.setAttribute('aria-pressed', String(b === button)));
        $('interpretation').hidden = true;
        changed();
        $('status').textContent = `${example.name} script loaded. Click Apply script to update measurements.`;
      };
      $('examples').append(button);
    }
  } catch { $('examples').textContent = 'Examples could not load. You can still write a script or enter sizes manually.'; }
}
loadExamples();
