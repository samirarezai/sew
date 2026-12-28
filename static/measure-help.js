// All coordinates are illustration units. The highlighted endpoints identify the
// measurement, independent of the scale of a particular sewing pattern.
function measurementDiagram(key, garment, cut, sleeve) {
  const line = (x1,y1,x2,y2) => `
    <g stroke="#bb4327" stroke-width="3" fill="#fff">
      <path d="M${x1} ${y1} L${x2} ${y2}" stroke="white" stroke-width="6"/>
      <path d="M${x1} ${y1} L${x2} ${y2}"/>
      <circle cx="${x1}" cy="${y1}" r="3.5"/><circle cx="${x2}" cy="${y2}" r="3.5"/>
    </g>`;
  const guide = path => `<path d="${path}" stroke="#557969" stroke-width="1.2" stroke-dasharray="3 3" fill="none"/>`;
  let shape, mark;
  if (['body_chest','waist','hip','hip_depth'].includes(key)) {
    // Dressmaker's form. A dashed back half distinguishes circumference from flat width.
    const [y,r] = {body_chest:[53,47],waist:[87,35],hip:[120,49],hip_depth:[120,49]}[key];
    shape = `<path fill="#d1b287" d="M121 9V5H139V9 M126 141H134V157H126Z"/>
      <path d="M116 9H144V17L173 26Q168 40 174 53Q174 64 163 85Q177 105 177 122L173 141Q130 151 87 141L83 122Q83 105 97 85Q86 64 86 53Q92 40 87 26L116 17Z"/>
      <path d="M116 17Q130 28 144 17 M108 21Q126 43 111 87Q101 110 106 144 M152 21Q134 43 149 87Q159 110 154 144" stroke="#82a495" fill="none"/>
      ${guide('M130 23V146 M97 86Q130 92 163 86')}`;
    mark = key === 'hip_depth'
      ? guide('M144 17H198 M84 120H198') + line(190,17,190,120)
      : `<g fill="none" stroke="#bb4327" stroke-width="2.4">
          <path d="M${130-r} ${y} a${r} 9 0 0 1 ${2*r} 0" stroke-dasharray="4 4"/>
          <path d="M${130-r} ${y} a${r} 9 0 0 0 ${2*r} 0" stroke-width="6"/>
          <path d="M${130-r} ${y} a${r} 9 0 0 0 ${2*r} 0" stroke="#fff" stroke-width="3" stroke-dasharray="1 6"/>
        </g>`;
  } else if (key === 'neckband_length') {
    shape = '<path d="M17 58H243V106H17Z"/>'+guide('M27 58V106 M233 58V106 M17 82H243');
    mark = line(27,82,233,82);
  } else if (['neck_width','front_neck_depth','back_neck_depth'].includes(key)) {
    const bottom = key === 'back_neck_depth' ? 58 : 105;
    shape = `<path d="M20 60L66 30Q130 ${2*bottom-30} 194 30L240 60V143H20Z"/>${guide('M66 30H194')}`;
    mark = key === 'neck_width' ? line(66,30,194,30) : line(130,30,130,bottom);
  } else if (key === 'flat_bicep') {
    shape = '<path d="M28 39H237C233 71 188 93 193 130L28 119Z"/>' + guide('M37 39V119 M193 39V130');
    mark = line(193,39,193,130);
  } else if (key === 'finished_band_width') {
    shape = `<path d="M18 51L66 24Q130 135 194 24L242 51V146H18Z"/>
      <path fill="#9bc3ae" d="M66 24Q130 135 194 24L209 33Q130 173 51 33Z"/>
      ${guide('M47 36Q130 183 213 36')}`;
    mark = line(130,80,130,103);
  } else if (garment === 'skirt') {
    const flat = key === 'flat_hem';
    shape = flat ? `<path d="M43 19H217V137H43Z"/>${guide('M43 26H217 M43 131H217')}` :
      `<path d="M87 17H173V30L202 137Q130 154 58 137L87 30Z"/>
       <path d="M87 30H173 M97 30L80 140 M114 30L105 144 M146 30L155 144 M163 30L180 140" stroke="#82a495"/>
       ${guide('M60 131Q130 148 200 131')}`;
    if (!flat && cut === 'tiered') {
      shape += '<path d="M74 78H186 M86 78l-3 8 M102 78l-2 7 M118 78v8 M142 78v8 M158 78l2 7 M174 78l3 8" fill="none"/>';
    }
    mark = flat ? line(43,137,217,137) : key === 'upper_tier_length' ? line(130,30,130,78) : line(130,17,130,145);
  } else {
    const dress = garment === 'dress', joined = dress && cut !== 'plain';
    const long = sleeve === 'long_set_in', mid = sleeve === 'three_quarter_set_in';
    const [x,y,ix,iy] = long ? [240,114,214,126] : mid ? [231,86,200,104] : [218,52,194,80];
    const hem = dress ? 149 : 131, edge = dress ? 62 : 82;
    const side = joined ? 'L82 79' : '';
    const half = `M112 15L87 23L${260-x} ${y}L${260-ix} ${iy}L82 62${side}L${edge} ${hem}H130`;
    shape = `<path d="${half}H${260-edge} ${joined?'L178 79':''}L178 62L${ix} ${iy}L${x} ${y}L173 23L148 15Q130 41 112 15Z"/>
      <path d="M87 23Q99 48 82 62 M173 23Q161 48 178 62 M108 17Q130 50 152 17" fill="none"/>
      ${guide(`M${edge+2} ${hem-5}H${258-edge} M${x-3} ${y-4}L${ix-3} ${iy-4} M${263-x} ${y-4}L${263-ix} ${iy-4}`)}
      ${joined ? '<path d="M82 79H178 M93 79l-3 9 M110 79l-1 7 M150 79l1 7 M167 79l3 9"/>' : ''}
      ${cut==='tiered' && dress ? '<path d="M72 114H188 M84 114l-3 8 M110 114l-1 7 M150 114l1 7 M176 114l3 8"/>' : ''}`;
    if (key === 'shoulder_drop' || key === 'armhole_depth') {
      shape += guide('M148 15H202 M173 23H202 M178 62H202');
    }
    const ends = {
      shoulder_drop:[196,15,196,23], armhole_depth:[196,15,196,62],
      flat_chest:[82,62,178,62], flat_hem:[edge,hem,260-edge,hem],
      shirt_length:[112,15,112,hem], shoulder_span:[87,23,173,23],
      sleeve_length:[173,23,x,y], flat_sleeve_opening:[ix,iy,x,y],
      bodice_length:[112,15,112,79], upper_tier_length:[130,79,130,114]
    };
    mark = line(...ends[key]);
  }
  return `<svg viewBox="0 0 260 164" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round">
    <g fill="#d5e7de" stroke="#355c50" stroke-width="1.6">${shape}</g>${mark}</svg>`;
}

function installMeasurementHelp(fields) {
  const tip = document.createElement('div');
  tip.id = 'measure-tip';
  tip.hidden = true;
  tip.setAttribute('role','tooltip');
  document.body.append(tip);
  const aliases = {'target-chest':'body_chest','target-hip':'hip','target-waist':'waist'};
  let current, pinned = false, timer;
  function close() {
    clearTimeout(timer);
    if (!current) return;
    current.removeAttribute('aria-describedby');
    current.setAttribute('aria-expanded','false');
    current = null;
    pinned = false;
    tip.hidden = true;
  }
  function position() {
    if (!current) return;
    const r = current.getBoundingClientRect();
    if (!r.width || r.bottom < 0 || r.top > innerHeight) return close();
    const roomAbove = r.top - 18, roomBelow = innerHeight - r.bottom - 18;
    tip.style.maxHeight = Math.max(roomAbove,roomBelow) + 'px';
    const left = Math.min(innerWidth - tip.offsetWidth - 10, r.left + r.width/2 - tip.offsetWidth/2);
    const above = roomAbove >= tip.offsetHeight || roomAbove > roomBelow;
    tip.style.left = Math.max(10,left) + 'px';
    tip.style.top = (above ? r.top - tip.offsetHeight - 8 : r.bottom + 8) + 'px';
  }
  function show(button) {
    clearTimeout(timer);
    if (button === current) return;
    close();
    current = button;
    const key = button.dataset.measure;
    const input = $(button.dataset.field);
    const [title,hint] = fields[key];
    const garment = $('garment').value;
    const cm = isFa() ? 'سانتی‌متر' : 'cm';
    const heading = document.createElement('strong');
    heading.textContent = t(title);
    const value = document.createElement('span');
    value.textContent = input.value && Number(input.value)>0 ? digits(input.value)+' '+cm : '';
    const instruction = document.createElement('p');
    instruction.textContent = key === 'flat_hem' && garment === 'skirt'
      ? (isFa() ? 'قبل از چین دادن، عرض یک تکهٔ دامن را از یک درز پهلو تا درز دیگر اندازه بگیرید.' : 'Before gathering, measure one unfolded panel from side seam to side seam.')
      : t(hint);
    if (key === 'upper_tier_length' && garment === 'skirt') {
      instruction.textContent = t('From the bottom of the waistband to the tier seam.');
    }
    const cut = garment === 'skirt' ? $('skirt-cut').value : $('cut').value;
    tip.innerHTML = measurementDiagram(key, garment, cut, $('sleeve').value);
    const header = document.createElement('div');
    header.append(heading,value);
    tip.prepend(header);
    tip.append(instruction);
    tip.hidden = false;
    button.setAttribute('aria-describedby',tip.id);
    button.setAttribute('aria-expanded','true');
    position();
  }
  function leave() {
    if (!pinned) timer = setTimeout(close,160);
  }
  tip.onpointerenter = () => clearTimeout(timer);
  tip.onpointerleave = leave;
  const buttons = [];
  for (const label of document.querySelectorAll('.measure-field label')) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'measure-help';
    button.dataset.field = label.htmlFor;
    button.dataset.measure = aliases[label.htmlFor] || label.htmlFor;
    button.setAttribute('aria-expanded','false');
    button.setAttribute('aria-controls',tip.id);
    button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="12" cy="12" r="9.5"/><path d="M9.2 9a2.85 2.85 0 1 1 4.6 2.3Q12 12.4 12 14"/><circle cx="12" cy="17" r=".4"/></svg>';
    button.onpointerenter = e => {
      if (e.pointerType === 'mouse' && !pinned) show(button);
    };
    button.onpointerleave = () => { if (current === button) leave(); };
    button.onfocus = () => show(button);
    button.onblur = () => { if (current === button) close(); };
    button.onclick = () => {
      if (button === current && pinned) return close();
      show(button);
      pinned = true;
    };
    const header = document.createElement('div');
    header.className = 'measure-title';
    label.replaceWith(header);
    header.append(label,button);
    buttons.push(button);
  }
  document.addEventListener('pointerdown', event => {
    if (current && !current.contains(event.target) && !tip.contains(event.target)) close();
  });
  document.addEventListener('keydown', event => { if (event.key === 'Escape') close(); });
  window.addEventListener('resize',position);
  window.addEventListener('scroll',position,{passive:true});
  $('form').addEventListener('input',close);
  function update() {
    close();
    for (const button of buttons) {
      const title = t(fields[button.dataset.measure][0]);
      button.setAttribute('aria-label',isFa() ? 'راهنمای اندازه‌گیری '+title : 'How to measure '+title.toLowerCase());
    }
  }
  update();
  return update;
}
