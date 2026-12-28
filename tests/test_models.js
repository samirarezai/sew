const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {test} = require('node:test');
const {runInNewContext} = require('node:vm');

// Load the browser script without adding a Node-only export to the studio.
const source = readFileSync(join(__dirname, '../static/models.js'), 'utf8');
const {modelSketch, previewFigures} = runInNewContext(source + '\n({modelSketch, previewFigures})');
const models = Object.keys(previewFigures);
const tee = {
  body_chest: 92, flat_chest: 50, flat_hem: 50, shirt_length: 64,
  shoulder_span: 41, sleeve_length: 19, flat_sleeve_opening: 16, finished_band_width: 1.5
};
const designs = [
  {attributes: {garment: 't_shirt', neckline: 'crew', sleeve: 'short_set_in'}, measurements: tee},
  {attributes: {garment: 'dress', neckline: 'v_neck', sleeve: 'long_set_in'},
    measurements: {...tee, shirt_length: 114, flat_hem: 118, hip: 100, hip_depth: 61,
      bodice_length: 41, upper_tier_length: 52, sleeve_length: 59, flat_sleeve_opening: 10}},
  {attributes: {garment: 'skirt', neckline: 'none', sleeve: 'none'},
    measurements: {waist: 76, hip: 102, skirt_length: 72, flat_hem: 100}}
];

for (const design of designs) {
  test(`${design.attributes.garment} has distinct front and back views on every model`, () => {
    const original = structuredClone(design);
    const paths = new Set();
    for (const model of models) {
      for (const back of [false, true]) {
        const svg = modelSketch(design, model, back, 'url(#test-fabric)');
        assert.match(svg, /^<svg\b[\s\S]*<\/svg>$/);
        assert.ok(svg.includes(`data-model="${model}"`));
        assert.match(svg, /fill="url\(#test-fabric\)"/);
        assert.doesNotMatch(svg, /NaN|Infinity|undefined|null/);
        assert.deepEqual(design, original);
        // Ignore model labels and colors when comparing the actual drawings.
        const geometry = [...svg.matchAll(/\sd="([^"]+)"/g)].map(match => match[1]).join(' ');
        assert.ok(geometry && !paths.has(geometry), `${model} ${back ? 'back' : 'front'}`);
        paths.add(geometry);
      }
    }
  });
}

test('every figure has a measured join on two-tier skirts only', () => {
  const skirt = designs.find(design => design.attributes.garment === 'skirt');
  const tiered = {...skirt, measurements: {...skirt.measurements, upper_tier_length: 34}};
  const original = structuredClone(tiered);
  assert.equal(models.length, 10);
  for (const model of models) {
    for (const back of [false, true]) {
      const plain = modelSketch(skirt, model, back, '#90b8ae');
      const svg = modelSketch(tiered, model, back, '#90b8ae');
      assert.doesNotMatch(plain, /class="tier-join"/);
      assert.doesNotMatch(svg, /NaN|Infinity|undefined|null/);
      const seam = svg.match(/class="tier-join" d="M[^ ]+ ([\d.]+)Q/);
      assert.ok(seam, model);
      // The waistband ends at y=44 in the figure's coordinate system.
      const length = (Number(seam[1]) - 44) * previewFigures[model].height;
      assert.ok(Math.abs(length - tiered.measurements.upper_tier_length) < 1e-9);
      assert.deepEqual(tiered, original);
    }
  }
});
