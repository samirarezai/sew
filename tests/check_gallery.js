// Feed this check the actual /examples JSON from WorkflowTests so a change
// to the collection exercises all four views without duplicating test data.
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {runInNewContext} = require('node:vm');

const source = ['models', 'sketches', 'i18n', 'gallery']
  .map(name => readFileSync(join(__dirname, '../static', name + '.js'), 'utf8')).join('\n');
const {browseOrder, designStyle, designNote, galleryLook, previewFigures, garmentSVG, fabricPattern, setLanguage} =
  runInNewContext(source + `\n({browseOrder, designStyle, designNote, galleryLook, previewFigures,
    garmentSVG, fabricPattern, setLanguage: value => {language = value;}})`, {
    skirtClearance: (waist,hip) => (Math.max(waist,hip)+4)/2
  });

const items = JSON.parse(readFileSync(0,'utf8'));
const original = structuredClone(items);
assert.deepEqual(new Set(browseOrder(items).map(d=>d.id)), new Set(items.map(d=>d.id)));
const drawings = new Map(), ids = new Set();
const geometry = svg => [...svg.matchAll(/ d="([^"]+)"/g)].map(m=>m[1]).join(' ');
for (const item of items) {
  const [model,color,print] = galleryLook(item);
  assert.ok(Object.hasOwn(previewFigures,model), item.id);
  assert.match(color,/^#[a-f0-9]{6}$/i,item.id);
  for (const language of ['en','fa']) {
    setLanguage(language);
    const text = designStyle(item)+' '+designNote(item);
    assert.doesNotMatch(text,/undefined|null|Infinity|NaN/,item.id);
    if (language === 'fa') assert.doesNotMatch(text,/[a-zA-Z0-9]/,item.id);
  }
  for (const choice of [model,'flat']) {
    const front = garmentSVG(item,choice,false,'url(#fabric)');
    const back = garmentSVG(item,choice,true,'url(#fabric)');
    assert.notEqual(geometry(front),geometry(back),item.id);
    const svg = fabricPattern('fabric',color,print) + front + back;
    assert.doesNotMatch(svg,/NaN|undefined|null|Infinity/,item.id);
    const local = new Set(['fabric']);
    for (const [,id] of svg.matchAll(/ id="([^"]+)"/g)) {
      if (id === 'fabric') continue;
      assert(!ids.has(id),'Duplicate gradient or clip ID '+id);
      ids.add(id);
      local.add(id);
    }
    for (const [,id] of svg.matchAll(/(?:url\(#|href="#)([\w-]+)/g)) {
      assert(local.has(id), 'Missing texture or gradient '+id+' in '+item.id);
    }
    if (choice === 'flat') {
      const key = geometry(front);
      assert(!drawings.has(key),item.id+' duplicates the flat for '+drawings.get(key));
      drawings.set(key,item.id);
    }
  }
}
assert.deepEqual(items,original);

const dress = items.find(item=>item.id==='selene-prairie');
const flat = (overrides, back=false) => geometry(garmentSVG(
  {...dress,measurements:{...dress.measurements,...overrides}}, 'flat', back, '#879a89'));
for (const [field,value] of Object.entries({
  neck_width:19, front_neck_depth:9, back_neck_depth:4, shoulder_drop:4, armhole_depth:22,
  finished_band_width:1.75, flat_bicep:20, sleeve_length:59, flat_sleeve_opening:12,
  bodice_length:41, upper_tier_length:38
})) {
  const back = field === 'back_neck_depth';
  assert.notEqual(flat({},back), flat({[field]:value},back), field);
}
