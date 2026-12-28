const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {test} = require('node:test');
const {runInNewContext} = require('node:vm');

// Load the browser script without adding a Node-only export to the studio.
const source = readFileSync(join(__dirname, '../static/models.js'), 'utf8');
const modelSketch = runInNewContext(source + '\nmodelSketch');
const models = ['women', 'women-petite', 'women-curvy', 'men', 'men-tall', 'men-broad'];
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
