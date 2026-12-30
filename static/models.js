// Illustration coordinates only. The model never participates in the pattern draft.
const previewFigures = {
  women:          {height:1,    shoulder:19, waist:15, hip:22, skin:'#d59670', hair:'#48332e', style:'bun'},
  'women-petite': {height:.93,  shoulder:18, waist:15, hip:20, skin:'#eab48e', hair:'#302c2b', style:'bob'},
  'women-curvy':  {height:.99,  shoulder:21, waist:19, hip:26, skin:'#9c6146', hair:'#302725', style:'curls'},
  'women-tall':   {height:1.05, shoulder:20, waist:16, hip:21, skin:'#794936', hair:'#272024', style:'braid'},
  'women-broad':  {height:1,    shoulder:24, waist:20, hip:23, skin:'#e3ad87', hair:'#834530', style:'lob'},
  men:            {height:1.02, shoulder:23, waist:19, hip:21, skin:'#c2855e', hair:'#433129', style:'wave'},
  'men-tall':     {height:1.06, shoulder:22, waist:18, hip:20, skin:'#784934', hair:'#272425', style:'crop'},
  'men-broad':    {height:1,    shoulder:26, waist:23, hip:25, skin:'#dfaa80', hair:'#523b34', style:'part'},
  'men-short':    {height:.94,  shoulder:22, waist:20, hip:22, skin:'#a26746', hair:'#30231e', style:'coils'},
  'men-slim':     {height:1.03, shoulder:20, waist:16, hip:18, skin:'#e6ba94', hair:'#473732', style:'swept'}
};

// The same shoulder, armhole and neckline defaults as draft.generate. Custom
// neck width changes the span, independently of the two measured drops.
function sketchBlock(m, neckline) {
  const shoulder = m.shoulder_span / 2;
  const width = shoulder * ({scoop:.46, boat:.59, ballet:.53, v_neck:.41}[neckline] || .38);
  const drop = {scoop:width*1.55, boat:shoulder*.21, ballet:shoulder*.54, v_neck:shoulder*.73}[neckline];
  return {
    shoulder, neck:m.neck_width/2 || width,
    frontDrop:m.front_neck_depth || drop || width,
    backDrop:m.back_neck_depth || width*(neckline==='ballet' ? .88 : .3),
    slope:m.shoulder_drop || shoulder*.13,
    depth:m.armhole_depth || m.flat_chest*.41,
    band:m.finished_band_width
  };
}

// SVG IDs share one namespace across the gallery, including nested front/back
// drawings. Keep the gradients in their own SVG so a saved sketch is portable.
let figureSerial = 0;

function modelSketch({measurements:m, attributes}, model, back, fabric) {
  if (!Object.hasOwn(previewFigures,model)) model = 'women';
  const {height, shoulder, waist, hip, skin, hair, style} = previewFigures[model];
  const skirt = attributes.garment === 'skirt';
  const dress = attributes.garment === 'dress';
  const trousers = !skirt && !dress;
  const man = model.startsWith('men');
  const clamp = (v,min,max) => Math.max(min, Math.min(v,max));
  const mirror = path => path + '<g transform="scale(-1 1)">'+path+'</g>';
  const key = 'figure-' + (++figureSerial) + '-';
  const paint = name => 'url(#' + key + name + ')';
  const shade = (id, stops) => `<linearGradient id="${key+id}">
    ${stops.map(([x,color,alpha=1])=>`<stop offset="${x}%" stop-color="${color}" stop-opacity="${alpha}"/>`).join('')}
  </linearGradient>`;
  const defs = `<defs>
    ${shade('skin',[[0,'#472619',.29],[24,'#fdcb9b',.1],[45,'#ffe6c0',.16],[82,'#45160e',.06],[100,'#381918',.25]])}
    ${shade('hair',[[0,'#0f0b14',.42],[32,'#ebc69e',.14],[58,'#341b1b',0],[100,'#12111f',.48]])}
    ${shade('cloth',[[0,'#172527',.24],[8,'#1d2630',.09],[21,'#ffdcae',.04],[36,'#fffde9',.11],[59,'#ffffff',.02],[81,'#0e1422',.055],[95,'#18232b',.15],[100,'#15232c',.24]])}
    ${shade('fold',[[0,'#101e25',.23],[32,'#152934',.10],[100,'#142732',0]])}
    ${shade('trousers',[[0,'#25353e'],[27,'#50616b'],[55,'#4b5a65'],[92,'#34434c'],[100,'#2b3942']])}
    ${shade('tights',[[0,'#332e34'],[37,'#5b5151'],[81,'#494143'],[100,'#373035']])}
    <radialGradient id="${key}ground"><stop stop-color="#353227" stop-opacity=".23"/><stop offset="1" stop-color="#363120" stop-opacity="0"/></radialGradient>
  </defs>`;
  const form = (d, fill, light, attrs='') => `<path d="${d}" fill="${fill}" ${attrs}/><path d="${d}" fill="${paint(light)}" stroke="none"/>`;

  const neck = skirt ? 'crew' : attributes.neckline;
  const block = sketchBlock(skirt ? {shoulder_span:shoulder*2,flat_chest:shoulder*2.3,finished_band_width:1.35} : m, neck);
  const w = clamp(shoulder*.55 + block.shoulder*.45, shoulder-3, shoulder+4);
  const n = clamp(block.neck*w/block.shoulder, 4.8, w-2);
  const slope = clamp(block.slope/height, .8, 8);
  const depth = clamp(block.depth/height, slope+6, 37);
  const drop = clamp((back ? block.backDrop : block.frontDrop)/height, .5, depth-1);
  // The neckline in the draft is the attachment seam. Extend the finished
  // band into the opening, limiting it at a shallow back neck.
  const band = Math.min(block.band,n*.7,drop*.86);
  const chest = skirt ? shoulder+.9 : clamp(.43*m.flat_chest, shoulder+.6, shoulder+9);
  const length = skirt ? 41+clamp(m.skirt_length/height,12,100) : clamp(m.shirt_length/height,depth+4,141);
  const join = dress && m.bodice_length ? clamp(m.bodice_length/height,depth+1,length-4) : 0;
  const y = skirt ? 44 : join || depth;
  const base = skirt ? clamp(m.waist*.2,waist-.5,waist+6) :
    join ? Math.max(waist+1,chest-clamp((join-depth)*.125,.5,3)) : chest;
  const hem = trousers ? clamp(m.flat_hem*.43,hip-1,35) :
    clamp(base+(m.flat_hem-(skirt ? m.waist/2 : m.flat_chest))*.38,Math.max(hip+1,base+1),53);
  const mid = (skirt || join) && m.upper_tier_length ? clamp(y+m.upper_tier_length/height,y+2,length-2) : 0;
  const topColor = skirt ? '#fdf7e7' : fabric;
  // The hair outline is shared by both views. Only the front reveals the face.
  const hairstyles = {
    bun:   'M-8-18C-12-37 12-37 8-18',
    bob:   'M-10-9C-12-16-11-26-7-29Q-4-32 1-31C11-32 12-21 10-9',
    curls: 'M-9-15Q-13-14-12-18Q-16-21-13-24Q-15-28-11-29Q-10-34-6-33Q-4-37 0-34Q4-37 6-33Q11-34 11-29Q16-28 13-24Q16-20 12-18Q13-14 9-15',
    braid: 'M-8-18C-13-39 13-39 8-18',
    lob:   'M-8-6Q-15-7-12-13Q-14-16-11-21C-11-38 11-36 11-21Q15-15 12-12Q14-8 8-6',
    wave:  'M-8-18Q-11-24-9-27Q-13-30-8-30Q-10-35-4-32Q-2-36 3-33Q11-33 9-26L8-18',
    crop:  'M-8-18L-9-25Q-9-32 0-32T9-25L8-18',
    part:  'M-8-18Q-11-28-7-29Q1-35 7-31Q11-29 8-18',
    coils: 'M-8-18L-9-24Q-12-26-9-28Q-10-32-6-31Q-4-35-1-33Q2-36 5-33Q10-34 9-30Q13-28 9-24L8-18',
    swept: 'M-8-18Q-12-29-4-31Q4-36 11-32L9-30Q12-25 8-18'
  };
  const hairline = {
    bun:'Q3-23 2-28Q-1-23-7-22Z',
    bob:'L7-11L7-21Q3-22 2-27Q-1-22-7-21L-7-11Z',
    curls:'Q6-18 7-22Q4-21 3-24Q0-22-2-25Q-5-22-7-22Z',
    braid:'L7-23Q4-29 0-27Q-4-29-7-23Z',
    lob:'Q6-10 7-22Q0-22-3-27Q-3-24-7-22Q-6-10-8-6Z',
    wave:'L6-25Q0-23-6-25Z',
    crop:'L6-25Q0-26-6-25Z',
    part:'L6-24Q1-23-4-27L-7-23Z',
    coils:'L7-25Q4-24 2-26Q0-24-3-26Q-5-24-7-25Z',
    swept:'L6-27Q0-22-9-23L-7-25Z'
  };
  const nape = {
    bob:'Q0-6-10-9Z', curls:'Q7-10 4-12Q0-8-4-12Q-7-10-9-15Z',
    lob:'Q4-4 2-6Q-3-4-8-6Z'
  };
  const hairShape = hairstyles[style]+(back ? nape[style] || 'Q7-9 0-10Q-7-10-8-18Z' : hairline[style]);
  const face = `M-7.9-21C-9-34 9-34 7.9-21Q10.3-23 9-18.5Q8.6-16.5 7.3-16.8${back ?
    'Q6-11 0-11Q-6-11-7.3-16.8' : man ?
    'L6.4-12.3Q3.8-9 .8-8.9H-.8Q-3.8-9-6.4-12.3L-7.3-16.8' :
    'Q6.5-12.7 2-10.1Q0-8.8-2-10.1Q-6.5-12.7-7.3-16.8'}Q-8.6-16.5-9-18.5Q-10.3-23-7.9-21Z`;
  const tilt = ['lob','bun','part','swept','crop'].includes(style) ? 4 : -4;
  const hairHighlights = {
    curls:'M-12-25Q-11-29-8-28Q-8-32-5-32M-7-24Q-5-27-3-26M1-31Q4-32 5-29M9-22Q12-23 11-26',
    coils:'M-8-26Q-9-29-6-29Q-5-32-3-31M-3-27Q-2-29 0-28M4-30Q7-31 7-28',
    lob:'M-3-30Q-10-27-9-19T-10-9M-1-29Q2-24 6-24M6-29Q10-26 10-20T11-12',
    bob:'M-8-13Q-10-22-7-26T0-30M4-28Q9-25 8.7-15',
    swept:'M-8-26Q-3-31 5-31M-7-24Q0-26 3-29',
    wave:'M-7-30Q-5-27-1-30T5-31M-1-27Q4-30 6-29',
    part:'M-7-25Q-5-30 2-31M-4-29Q-1-26 5-26'
  };
  const head = `
    <g stroke="#4a3029" stroke-width=".42">
      ${form(`M-4.5-14H4.5C4.6-2 3-2 ${n} 0V${drop+1}H${-n}V0C-3-2-4.6-2-4.5-14Z`,skin,'skin')}
      <path fill="#46201c" opacity=".22" stroke="none" d="M-4.5-14H4.5V-9L-4.35-4.5Z"/>
      ${!back && drop>6 ? mirror('<path fill="none" d="M1 3Q5 1 7.6 2" opacity=".32" stroke-width=".38"/>') : ''}
      <g transform="rotate(${back ? -tilt : tilt} 0 -12)">
        ${style === 'bun' ? `<path fill="${hair}" d="M-7-30C-8-36-2-38 2-37Q9-36 6-28Z"/>
          <path stroke="#e4b594" stroke-width=".54" fill="none" opacity=".38" d="M-5-32Q-5-36 1-36M3-35Q6-34 5-31"/>` : ''}
        ${form(face,skin,'skin')}
        ${back ? '' : `<g fill="none" stroke="#2a1b1b">
          ${mirror(`<path d="M1.8-21Q4.2-22.5 6.3-21.2" stroke-width="${man ? .78 : .55}"/>
            <path d="M1.9-19Q3.9-20.3 5.6-19.2L6.2-19.5" stroke-width=".56"/>
            <circle cx="3.8" cy="-19.1" r=".68" fill="#221b1c" stroke="none"/>
            <path d="M2.8-18.3Q4-17.7 5.3-18.35" stroke-width=".25" opacity=".68"/>
            <path stroke="#fff0d8" opacity=".43" d="M2.8-20.2Q4.2-20.9 5.1-20.3"/>
            <ellipse cx="5" cy="-16.7" rx="2.1" ry="1.05" fill="#bc5243" opacity=".18" stroke="none"/>`)}
          <path d="M.5-18.5L-.5-15.8Q-.45-15.4 .9-15.4" opacity=".7"/>
          <path d="M-2.3-13.6Q0-12.8 2.1-13.7Q.3-11.7-2.3-13.6" fill="#a85348" stroke="#622d28" stroke-width=".33"/>
          ${style==='swept' ? mirror('<circle cx="4.05" cy="-19.1" r="3.08" stroke="#3d3433" stroke-width=".58"/><path d="M0-19.7H1M7-19.7L8.5-20.8"/>') : ''}
          ${style==='part' ? `<path fill="${hair}" d="M-7-18Q-5-13-3-13Q0-15 3-13Q5-13 7-18L6.3-12Q0-5-6.3-12Z"/>` : ''}
        </g>`}
        ${form(hairShape,hair,'hair','stroke="#241f20"')}
        <path d="${hairHighlights[style] || 'M-7-23Q-7-28-2-29M-6-25Q-4-27-1-28M2-29Q6-28 7-24'}" stroke="#f7dbb7" opacity=".23" fill="none" stroke-width=".48"/>
        ${back ? '<path stroke="#fff9e3" stroke-width=".56" opacity=".18" fill="none" d="M-7-24Q-8-17-3-14M-5-21Q-5-17-2-16M4-24Q6-19 3-15"/>' : ''}
        ${style === 'braid' ? `<g transform="scale(${back ? -1 : 1} 1)" fill="${hair}">
          <path d="M7-21Q13-20 11-16Q15-14 12-11Q15-9 12-7Q13-4 11-3L12 1L8.5 0L9.5-3Q7-5 9-7Q6-10 8-12Q6-14 8-16Z"/>
          <path d="M8-16L11-14M12-11L10-10M9-7L11-6" stroke="#e8b27d" opacity=".52"/>
          <path d="M9-3H11.4" stroke="#b27e43" stroke-width=".85"/>
        </g>` : ''}
        ${!man && !['bob','lob'].includes(style) ? mirror('<circle cx="7.85" cy="-15.9" r=".93" fill="#ffdf97" stroke-width=".32"/><circle cx="7.65" cy="-16.2" r=".3" stroke="none" fill="#fffbef"/>') : ''}
      </g>
    </g>`;

  // One weight-bearing leg and a relaxed knee. Reverse the stance behind the
  // dress as well, so the two illustrations describe the same pose.
  const forward = (['curls','braid','bob','part','crop'].includes(style) ? 1 : -1) * (back ? -1 : 1);
  function leg(side, relaxed) {
    const ankle = (trousers ? (man ? 12 : 9) : 6) + (hip-21)*.35 + (relaxed ? (man ? 4 : 7) : 0);
    const knee = relaxed ? ankle-2.8 : ankle+1.5;
    const inner = ankle-(trousers ? 5.9 : 2.9), outer = 2*ankle-inner;
    const drop = relaxed ? -.9 : 0;
    const thigh = Math.min(hip-.7,base-1);
    const shape = trousers ?
      `M0 39H${Math.min(waist,base-1)}Q${hip+.7} 55 ${hip} 69L${knee+7.7} 96Q${knee+9} 99 ${knee+7.5} 103L${outer+.6} 134Q${ankle+1} 135 ${inner-.6} 134L${knee-7.5} 100L0 68Z` :
      `M0 41H${Math.min(waist,base-1)}Q${thigh} 53 ${thigh} 67C${thigh} 79 ${knee+4.8} 88 ${knee+4.7} 96C${knee+4.8} 102 ${knee+6.6} 106 ${knee+4.7} 117L${outer} 134L${outer+.6} 142H${inner}Q${inner+.6} 136 ${inner-.4} 131Q${knee-5.8} 111 ${knee-4.1} 99Q${knee-3.8} 90 0 66Z`;
    const sneaker = `
      <path fill="#d2c7af" d="M-4.6-15H4.4V-5H-4.6Z"/>
      <path fill="#fdf9f0" d="M-5-8Q.2-6 4.5-9Q${back ? '5.6-6 6.7-5' : '7.3-5 10-4.3'}C${back ? '8-4 8' : '12-4 12.5'}-1.6 ${back ? 7.5 : 11.6} 0H-5.8Q-6.7-5-5-8Z"/>
      <path fill="#d5c7b1" stroke="#84776b" stroke-width=".34" d="M-6-2L${back ? 7.8 : 12}-2L${back ? 7.5 : 11.6} 0H-5.8Z"/>
      <path stroke="#827469" stroke-width=".4" fill="none" d="${back ? 'M-2-7V-2H2V-7M-5-6H5' : 'M.6-6L4.9-7M2-4.9L6.5-6M4-3.8L7.8-4.9M-5-6Q-2-6-1-2'}"/>
      <path d="M-4.5-5L-2.7-4" stroke="#a5774c" stroke-width=".7"/>`;
    const loafer = `
      <path fill="#40322f" d="M-3.5-8Q.4-5.2 3.6-8C4-5.1 ${back ? '4.8-5.4 5.2' : '9-4.9 9.5'}-3.5Q${back ? 6.5 : 11.7}-1 ${back ? 4 : 8.3} 0H-4Q-4.7-5-3.5-8Z"/>
      <path d="M-4-.8H${back ? 5.1 : 9.5}" stroke="#926b50" stroke-width=".65"/>
      <path d="${back ? 'M-2-5H3' : 'M-1.3-4.4L3.8-5.7M3.3-3.3L6.5-3.9'}" stroke="#e1b977" stroke-width=".55"/>
      <path d="M-3.2-5.5V-2.2" stroke="#ffedd2" opacity=".3"/>`;
    return `<g transform="scale(${side} 1)" stroke-width=".48">
      <path d="${shape}" fill="${paint(trousers ? 'trousers' : 'tights')}"/>
      ${trousers ? `<g stroke="#cdd4ce" stroke-width=".36" fill="none" opacity=".65">
        <path d="M${inner-.1} 130.6Q${ankle} 131.5 ${outer+.1} 130.5M${hip-2.5} 65L${knee+5.8} 97Q${knee+6.6} 100 ${knee+5.8} 103L${outer-1} 130.4"/>
        <path d="${back ? 'M3 52H16L15 63L9 65L4 63Z' : 'M13 46Q13 54 18 55'}"/>
      </g>
      <path fill="#14242d" opacity=".24" stroke="none" d="M0 68L${knee-4.2} 94L${knee+3} 97L${knee-5} 96L${knee+2} 100L${knee-5.4} 99L${inner+.6} 133L${knee-7.5} 100Z"/>` : ''}
      <g transform="translate(${ankle} ${147+drop})">${trousers ? sneaker : loafer}</g>
    </g>`;
  }
  const legs = leg(-forward,true) + leg(forward,false);

  // The sleeve follows the arm through the elbow. Lay each cuff normal to the
  // forearm, then let its inner edge fall slightly at the underarm.
  function arm(side) {
    const bent = side===forward;
    const length = skirt ? 18 : clamp(m.sleeve_length/height, 7, 67);
    const opening = skirt ? 6.3 : clamp(m.flat_sleeve_opening*.4, 3.65, 11);
    const width = skirt ? 6.5 : clamp((m.flat_bicep || depth*.88)*.34,4.8,9.2);
    const upper = Math.max(w+1,chest-width*.55);
    const elbow = Math.max(w+9,chest+5.6)+(bent ? 1.2 : 0);
    const wrist = elbow+(bent ? 2 : 5.5);
    const axis = y => y<=32 ? upper+(elbow-upper)*y/32 : elbow+(wrist-elbow)*(y-32)/28;
    const cuff = clamp(length*.955+slope,9,62);
    const center = axis(cuff);
    const outside = Math.min(center+opening,59);
    const inside = Math.max(chest-.8,center-opening);
    const bias = Math.min(2.8,opening*(cuff<31 ? .34 : bent ? .12 : .21));
    const bicep = axis(depth)+width-.8;
    const bx = w+clamp((bicep-w)*.38,3.8,6.6);
    const radius = man ? 4.35 : 3.9;
    const start = Math.min(cuff-bias-1.2,57);
    const reach = start<29 ?
      `Q${elbow+radius-1.2} 26 ${elbow+radius} 32C${elbow+radius+1} 40 ${wrist+2} 53 ${wrist+2.5} 59` :
      `Q${axis((start+59)/2)+3.6} ${(start+59)/2} ${wrist+2.5} 59`;
    const returnEdge = start<29 ?
      `C${wrist-2.7} 52 ${elbow-4} 43 ${elbow-radius} 35Q${elbow-radius} 31 ${axis(start)-3} ${start}` :
      `Q${axis((start+59)/2)-3.6} ${(start+59)/2} ${axis(start)-3} ${start}`;
    const forearm = `M${axis(start)+3} ${start}${reach}
      Q${wrist+3.3} 62 ${wrist+3} 66L${wrist+2} 71.8Q${wrist+1.4} 73.1 ${wrist+.5} 72.3L${wrist-1.6} 68L${wrist-1.7} 64
      Q${wrist-3.8} 67 ${wrist-3.8} 65L${wrist-2.2} 59${returnEdge}Z`;
    const seam = `M${inside} ${cuff+bias}Q${center} ${cuff+1} ${outside} ${cuff-bias}`;
    const sleeve = `M${w-4} ${slope+1}L${w} ${slope}`+
      (cuff>depth+4 ? `C${bx} ${slope+1.6} ${bicep-1.5} ${depth-6} ${bicep} ${depth}
       Q${axis((depth+cuff)/2)+width*.8} ${(depth+cuff)/2} ${outside} ${cuff-bias}` :
       `Q${bx} ${slope+.5} ${outside} ${cuff-bias}`)+
      `Q${center} ${cuff+1} ${inside} ${cuff+bias}L${chest-4} ${depth}L${w-5} ${slope+5}Z`;
    return `<g transform="scale(${side} 1)">
      <g stroke="#533a30" stroke-width=".43">
        ${form(forearm,skin,'skin')}
        <path transform="translate(${wrist} 59)" d="M-1.7 5L-1.6 3.3M-.5 7.1L.6 12.4M.8 7.4L1.7 12.5" stroke-width=".29" fill="none"/>
      </g>
      ${form(sleeve,topColor,'cloth')}
      <path d="M${chest-1} ${depth}L${inside} ${cuff+bias}Q${center} ${cuff} ${center+.7} ${cuff}Z" fill="${paint('fold')}" stroke="none"/>
      <path d="${seam}" transform="translate(0 -1.65)" stroke-width=".36" fill="none" opacity=".84"/>
      <path d="${seam}" transform="translate(0 -1.2)" stroke="#fff9ed" stroke-dasharray=".9 .65" stroke-width=".25" fill="none" opacity=".63"/>
      ${cuff>36 ? `<path fill="none" opacity=".32" stroke-width=".4" d="M${elbow-width+2} 31q2.4 2.7 6.2 3M${elbow-width+2.8} 34q2.1 1.5 4.4 2"/>` : ''}
    </g>`;
  }

  // Render the bodice and each gathered panel separately. Folds start anew
  // below a join and change in number with the fullness of that panel.
  const collar = (r,d) => neck==='v_neck' && !back ? `L0 ${d}L${-r} 0` :
    `C${r} ${d*.55} ${r*.6} ${d} 0 ${d}C${-r*.6} ${d} ${-r} ${d*.55} ${-r} 0`;
  const armhole = Math.min(w-1,chest-3);
  const neckline = `L${chest} ${depth}C${armhole} ${depth-3} ${w-2} ${depth*.46} ${w} ${slope}L${n} 0H${n-band}${collar(n-band,drop-band)}H${-n}L${-w} ${slope}C${2-w} ${depth*.46} ${-armhole} ${depth-3} ${-chest} ${depth}`;
  function edge(r,at,wave) {
    if (!wave) return `Q0 ${at+2} ${r} ${at}`;
    return `C${-.83*r} ${at+3} ${-.73*r} ${at} ${-.58*r} ${at+1.5}S${-.31*r} ${at+1} ${-.16*r} ${at+1.8}
      S${.12*r} ${at+.8} ${.33*r} ${at+1.7}S${.68*r} ${at+1} ${.78*r} ${at+.8}Q${.9*r} ${at+1.3} ${r} ${at}`;
  }
  function drape(start,at,end,to,gathered) {
    const count = gathered ? Math.floor(end/7)+3 : end-start>6 ? 6 : 4;
    const folds = [];
    for (let i=0;i<count;i++) {
      const t = (2*i+1)/count-1;
      const x = t*start, tip = (t + .03*Math.cos(i*2))*end;
      const top = at+(gathered ? 1 : (to-at)*(.07+.15*(i%3)));
      const span = (end/count)*(gathered ? .85 : .65);
      const turn = (tip+x)/2+.13*span*(i%2 ? 1 : -1);
      const half = (top+to)/2;
      folds.push(`<path d="M${x} ${top}Q${turn} ${half} ${tip} ${to+3}h${span}Q${turn+.17*span} ${half} ${x} ${top}" fill="${paint('fold')}"/>
        <path d="M${x-.6} ${top}Q${turn-1} ${half} ${tip-.5} ${to+3}h${-.54*span}Q${turn-.9} ${half} ${x-.6} ${top}" fill="#fffdf3" opacity=".095"/>`);
    }
    return `<g stroke="none" opacity="${gathered ? 1 : .72}">${folds.join('')}</g>`;
  }
  function seam(r,at,to,tier) {
    let ticks = '';
    const count = Math.floor(r/1.26);
    for(let i=1;i<count;i++){
      const t = i*2/count-1;
      const fall = Math.min(to-at-1,2.1+(i*7%5)*.8);
      ticks+=`M${t*r} ${at+1-t*t}q${(i%2-.5)*.76} 1 ${t*fall*.32} ${fall}`;
    }
    return `<path ${tier?'class="tier-join" ':''}d="M${-r} ${at}Q0 ${at+2} ${r} ${at}" fill="none" stroke-width=".58"/>
      <path d="${ticks}" fill="none" stroke-width=".42" opacity=".68"/>`;
  }
  function section(id,shape,color,details) {
    const clip = key+id;
    return `<defs><clipPath id="${clip}"><path d="${shape}"/></clipPath></defs>
      ${form(shape,color,'cloth')}<g clip-path="url(#${clip})">${details}</g>`;
  }
  const hemLine = (r,at,wave) => `<g fill="none" stroke-width=".36"><path opacity=".66" d="M${-r} ${at-1.9}${edge(r,at-1.9,wave)}"/>
    <path d="M${-r} ${at-1.35}${edge(r,at-1.35,wave)}" stroke="#fff9ef" opacity=".76" stroke-dasharray=".8 .65"/></g>`;
  const bodyEnd = skirt ? 42 : join || length;
  const bodyWidth = skirt || join ? base : hem;
  const wave = dress && !join && hem>chest+6;
  const body = `M${bodyWidth} ${bodyEnd}${neckline}L${-bodyWidth} ${bodyEnd}${edge(bodyWidth,bodyEnd,wave)}Z`;
  let clothes = section('bodice',body,topColor,`
    ${drape(chest,depth,bodyWidth,bodyEnd,false)}
    ${mirror(`<path d="M${chest} ${depth-1}Q${chest-2} ${depth+3} ${chest-7} ${depth+3}L${chest} ${depth+1}Z" fill="#192528" opacity=".12" stroke="none"/>`)}
    <path d="M${n} 0${collar(n,drop)}" fill="none" stroke-width=".52"/>
    <path d="M${n-band*.5} 0${collar(n-band*.5,drop-band*.5)}" fill="none" stroke="#23272b" stroke-width="${band*.72}" opacity=".13"/>
    ${!skirt && !join ? hemLine(hem,length,wave) : ''}`);
  if (skirt) {
    clothes+=form(`M${-base} 41Q0 43 ${base} 41V44Q0 46 ${-base} 44Z`,fabric,'cloth');
    clothes+=`<path d="M${-base} 42.6Q0 44.6 ${base} 42.6" stroke-dasharray=".75 .6" stroke-width=".35" opacity=".6" fill="none"/>`;
  }
  function panel(id,r,at,end,to) {
    const last = to===length;
    const outline = `M${r} ${at}Q0 ${at+2} ${-r} ${at}Q${-(r+end)/2-1} ${(at+to)/2} ${-end} ${to}
      ${edge(end,to,last)}Q${(r+end)/2+1} ${(at+to)/2} ${r} ${at}Z`;
    return section(id,outline,fabric,drape(r,at,end,to,true)+seam(r,at,to,id==='lower')+(last ? hemLine(end,to,true) : ''));
  }
  if (mid) {
    // Project the same geometric-mean tier width used by draft.tier_width
    // into the model's resting waist-to-hem span.
    const start = skirt ? (Math.max(m.waist,m.hip)+4)/2 : m.flat_chest;
    const ratio = Math.sqrt(start)/(Math.sqrt(start)+Math.sqrt(m.flat_hem));
    const radius = base+(hem-base)*ratio;
    clothes+=panel('upper',base,y,radius,mid)+panel('lower',radius,mid,hem,length);
  } else if (skirt || join) clothes+=panel('panel',base,y,hem,length);

  return `<svg viewBox="-63 -46 126 200" data-model="${model}" stroke="#303934" stroke-linejoin="round" stroke-linecap="round" stroke-width=".57">
    ${defs}<ellipse cy="147" rx="35" ry="3.1" fill="${paint('ground')}" stroke="none"/>
    <g transform="translate(0 ${147*(1-height)}) scale(1 ${height})">
      ${legs}${head}${arm(-1)}${arm(1)}
      ${length < 42 ? `<path fill="#faf7ee" d="M${-waist} 21H${waist}V42H${-waist}Z"/>` : ''}
      ${clothes}
    </g>
  </svg>`;
}
