// The same fabric tile is embedded in a card, the inspector and the saved sketch.
// Tile units are approximately centimetres in a flat sketch.
function fabricPattern(id, color, print, image = '') {
  const blossom = '<path fill="#ffefd5" d="M0-.55C-2.4-3.4-3.2-.2-1 .1C-4 1.7-1.2 3.5-.35 1.2C.6 4 3 2.3 1.3.6C4.3.9 3.2-2.2 1-1C2.4-3.4-.7-3.3 0-.55Z"/><circle cy=".15" r=".7" fill="#d99832"/>';
  const sprig = `<path d="M0 12Q2 6 6 .5" stroke="#f9df9c" stroke-width=".32" fill="none"/>
    <path d="M1 9Q-1 7 .85 4Q2.3 6 1 9M2 8Q3 5 6.5 5.5Q5.2 7.9 2 8M3.6 4.3Q2 2.3 4 0Q5 1.1 3.6 4.3M4.8 3.3Q6.1.1 8.5 1Q7.7 3.2 4.8 3.3" fill="#fff0ce"/>
    <path d="M1.1 10.5Q3 8 5 9Q3 11 1.1 10.5" fill="#254138" opacity=".55"/>`;
  const motifs = {
    stripe:[6,'<path d="M0 2H6" stroke="#fffaef" stroke-width="1.4"/><path d="M0 4H6" stroke="#233f39" stroke-width=".4" opacity=".45"/>'],
    dot:[10,'<g fill="#fff8e9"><circle cx="2.5" cy="2.5" r="1.15"/><circle cx="7.5" cy="7.5" r="1.15"/></g>'],
    check:[8,'<path d="M0 2H8 M2 0V8" stroke="#fffaf2" stroke-opacity=".43" stroke-width="4"/><path d="M0 6H8 M6 0V8" stroke="#383534" stroke-opacity=".2" stroke-width=".4"/>'],
    leaf:[18,`<g transform="translate(1.1 1.1) scale(.86)">${sprig}</g>
      <g transform="translate(16.7 16.5) rotate(180) scale(.85)">${sprig}</g>
      <path d="M4 16q.5-3 3-3q0 2-3 3M11 4q.25-3 3-3q0 2.3-3 3" fill="#e7b56f"/>`],
    pinstripe:[7,'<path d="M2 0V7M3.4 0V7" stroke="#fff9ec" stroke-width=".48" opacity=".95"/><path d="M1 0V7" stroke="#242b32" stroke-width=".35" opacity=".35"/>'],
    diamond:[10,'<path d="M0 5L5 0 10 5 5 10Z" stroke="#fff3d4" stroke-width=".47" fill="none"/><path d="M5 3.5 6.2 5 5 6.5 3.8 5Z" fill="#e7c488"/><path d="M0 0L10 10M0 10L10 0" stroke="#fff6e7" stroke-width=".24" stroke-dasharray=".6 .7" opacity=".68"/>'],
    flower:[16,`<path fill="#233e34" opacity=".64" d="M3 7Q2 4 1 5Q1 7 3 7M5 7Q6 4 9 5Q8 7 5 7M11 8Q11 6 9 6Q9 8 11 8M8 12Q6 10 5 12Q6 14 8 12M12 13Q14 11 15 12Q14.5 14 12 13"/>
      <g transform="translate(4 3.5)">${blossom}</g><g transform="translate(11.5 10.6) rotate(30) scale(.88)">${blossom}</g>
      <path d="M13 2l1 1-1.3 1-.8-1.2ZM2 11l1 .6-.8 1.6-.9-1Z" fill="#ffdda2"/>`]
  };
  const [size, motif] = image ? [8, `<image width="8" height="8" preserveAspectRatio="xMidYMid slice" href="${image}"/>`] : motifs[print] || [8,''];
  return `<defs><pattern id="${id}" width="${size}" height="${size}" patternUnits="userSpaceOnUse" stroke="none">
    <rect width="${size}" height="${size}" fill="${color}"/>${motif}</pattern></defs>`;
}

// All seam heights are measured from the high shoulder or the top of the band.
// Folds and the resting width of elastic are illustrative, not cutting lines.
let flatSerial = 0;
function garmentSVG(design, model, back, fabric) {
  if (model !== 'flat') return modelSketch(design, model, back, fabric);
  const {measurements:m, attributes} = design;
  const isSkirt = attributes.garment === 'skirt';
  const tee = attributes.garment === 't_shirt';
  const h = isSkirt ? m.skirt_length : m.shirt_length;
  const hem = m.flat_hem / 2;
  const c = isSkirt ? m.waist / 4 : m.flat_chest / 2;
  const join = isSkirt ? 3 : m.bodice_length;
  const tier = join && m.upper_tier_length ? join + m.upper_tier_length : 0;
  const id = 'flat-' + (++flatSerial);
  const pair = s => s + `<g transform="scale(-1 1)">${s}</g>`;
  const gradient = (name, stops) => `<linearGradient id="${id}-${name}">${stops.map(([x,opacity]) =>
    `<stop offset="${x}%" stop-color="${opacity < 0 ? '#132b30' : '#fffcf2'}" stop-opacity="${Math.abs(opacity)}"/>`).join('')}</linearGradient>`;
  const defs = `<defs>
    ${gradient('drape',[[0,-.17],[7,-.03],[14,.12],[24,-.03],[44,.04],[58,0],[75,-.06],[89,.08],[96,-.09],[100,-.19]])}
    ${gradient('crease',[[0,0],[38,-.13],[67,.15],[100,0]])}
    ${gradient('sleeve',[[0,-.16],[32,-.04],[72,.1],[100,-.07]])}
    </defs>`;
  const ink = '#283a37';
  const crease = (x0, y0, x1, y1, width) => `<path fill="url(#${id}-crease)" stroke="none" d="M${x0} ${y0}Q${(x0+x1)/2-width*.35} ${(y0+y1)/2} ${x1-width} ${y1}h${width*2}Z"/>`;
  const stitch = (d, opacity=.78) => `<path d="${d}" fill="none" stroke-width=".31" stroke-dasharray=".78 .61" opacity="${opacity}"/>`;
  const cloth = (d, shade='drape', fill=fabric) => `<path d="${d}" fill="${fill}"/><path d="${d}" stroke="none" fill="url(#${id}-${shade})"/>`;
  let head, sleeves = '', trim = '', reach = 0, bottom = h;
  if (isSkirt) {
    head = `M${-c} 3V0H${c}V3`;
    // The casing has a 3 cm finished width, with a center-back elastic opening.
    const ribs = Array.from({length:Math.floor(c*1.6)}, (_,i) =>
      `M${-c+.6+i*1.23} .5q-.32 .8 0 2`).join('');
    trim = `<path d="M${-c} 3H${c}" fill="none"/><path d="${ribs}" fill="none" opacity=".38" stroke-width=".27"/>
      ${stitch(`M${-c} 2.4H${c}`)}${back ? '<path d="M0 0V3" stroke-width=".42"/>' : ''}`;
  } else {
    const {shoulder:w, neck:n, frontDrop, backDrop, slope, depth, band} = sketchBlock(m, attributes.neckline);
    const d = back ? backDrop : frontDrop;
    const v = !back && attributes.neckline === 'v_neck';
    // Trace the same cubic neckline and armhole as the front or back block.
    const neck = (r,y,pointed) => pointed ? `L0 ${y}L${r} 0` :
      `C${-r} ${.55*y} ${-.6*r} ${y} 0 ${y}S${r} ${.55*y} ${r} 0`;
    const inset = Math.min(band, n*.7, d*.86);
    const curve = c * (back ? .89 : .82);
    head = `M${-c} ${depth}C${-curve} ${depth} ${-w} ${Math.max(slope,depth*.55)} ${-w} ${slope}L${-n} 0H${-n+inset}${neck(n-inset,d-inset,v)}H${n}L${w} ${slope}C${w} ${Math.max(slope,depth*.55)} ${curve} ${depth} ${c} ${depth}`;
    if (join) head += `V${join}`;
    const collar = `M${-n} 0${neck(n,d,v)}H${n-inset}${neck(inset-n,d-inset,v)}Z`;
    trim = `<path d="${collar}" fill="#142b28" fill-opacity=".15" stroke-width=".42"/>
      ${stitch(`M${.42-n} 0 ${neck(n-.42,Math.max(.1,d-.42),v)}`,.6)}
      ${pair(`<path d="M${n+.4} .58L${w-.3} ${slope+.55}" fill="none" stroke-width=".26" opacity=".7"/>`)}`;

    // Rotate the cuff perpendicular to the outer sleeve, keeping the underarm
    // visible even on very short sleeves and wide box tees.
    const length = m.sleeve_length, cuff = m.flat_sleeve_opening;
    const angle = Math.max(.51, Math.atan2(cuff,length) + Math.asin(Math.min(.84,Math.max(0,c-w+2.6)/Math.hypot(cuff,length))));
    const sx = Math.sin(angle), sy = Math.cos(angle);
    const x = w + length*sx, y = slope + length*sy;
    const a = x - cuff*sy, b = y + cuff*sx;
    const lift = Math.max(-2, Math.min(3, (m.flat_bicep || depth*.87) - depth*.87));
    const bend = Math.min(3, length*.12) + lift;
    const sleeve = `M${w} ${slope}Q${(w+x)/2+bend} ${(y+slope)/2-bend} ${x} ${y}L${a} ${b}Q${(a+c)/2+.5} ${(b+depth)/2} ${c} ${depth}C${curve} ${depth} ${w} ${Math.max(slope,depth*.55)} ${w} ${slope}Z`;
    const cuffLine = offset => `M${x-offset*sx} ${y-offset*sy}L${a-offset*sx} ${b-offset*sy}`;
    const tile = fabric.match(/^url\(#([\w-]+)\)$/);
    sleeves = `<defs><clipPath id="${id}-arm"><path d="${sleeve}"/></clipPath>
      ${tile ? `<pattern id="${id}-grain" href="#${tile[1]}" patternTransform="rotate(${-angle*180/Math.PI} ${w} ${slope})"/>` : ''}</defs>`;
    sleeves += pair(`${cloth(sleeve,'sleeve',tile ? `url(#${id}-grain)` : fabric)}
      <g clip-path="url(#${id}-arm)">
      ${stitch(cuffLine(1.55))}${stitch(cuffLine(2))}
      <path d="M${c} ${depth}Q${c+1} ${depth-3} ${c+Math.min(6,(x-c)*.5)} ${depth-5}L${c} ${depth+1}Z" stroke="none" fill="#202531" opacity=".12"/></g>`);
    if (!back && d > backDrop) {
      // Show the inside of the back neck above a lower front opening.
      const r = n-inset, inner = Math.max(.65,backDrop-inset*.75);
      const facing = `M${-r} 0${neck(r,inner,false)}L${r} ${d+1}H${-r}Z`;
      sleeves += `<path d="${facing}" fill="${fabric}"/><path d="${facing}" fill="#1b3032" opacity=".36" stroke="none"/>
        <path d="M${-r} 0${neck(r,backDrop,false)}" fill="none" stroke-width=".34" opacity=".82"/>`;
    }
    reach = Math.max(x,c,w,n);
    bottom = Math.max(h,b,y);
  }

  // With two gathered panels the actual first panel width is the geometric
  // mean of the hem and its starting width. Its seam is independent of length.
  const start = isSkirt ? (Math.max(m.waist,m.hip)+4)/4 : c;
  const middle = tier ? Math.sqrt(start*hem) : 0;
  const side = dir => (tier ? `L${dir*middle} ${tier}` : '');
  const drop = Math.min(2.5,hem*.046);
  const edge = (w,y,dy) => `Q0 ${y+dy} ${-w} ${y-dy}`;
  const outline = head + side(1) + `L${hem} ${h-drop}${edge(hem,h,drop)}` + side(-1) + (join ? `L${-c} ${join}` : '') + 'Z';
  function gathers(at, width, end, endWidth) {
    const count = Math.min(33,Math.max(8, Math.round(width*.83)));
    const lines = [], pleats = [];
    for (let i=1;i<count;i++) {
      const f = (2*i/count-1) + Math.sin(i*3.75)*.33/count;
      const depth = Math.min((end-at)*.36, 2.2 + i%4);
      const to = width + (endWidth-width)*depth/(end-at || 1);
      lines.push(`M${f*width} ${at}q${.35*f-.22} ${depth/2} ${(to-width)*f} ${depth}`);
      if (i%2) pleats.push(crease(f*width,at, f*endWidth, end, Math.min(5,endWidth*1.6/count)));
    }
    return `<g fill="none"><path d="M${-width} ${at}H${width}"/>${stitch(`M${-width} ${at-.64}H${width}`,.58)}
      <path d="${lines.join('')}" stroke-width=".34" opacity=".64"/></g>${pleats.join('')}`;
  }
  let folds = '';
  if (join) {
    folds = gathers(join,c,tier || h-drop,tier ? middle : hem);
    if (tier) folds += gathers(tier,middle,h-drop,hem);
  } else {
    folds = pair(crease(c*.92,h*.39,hem*.8,h-drop,hem*.16)
      + crease(c*.73,h*.57,hem*.48,h-drop,hem*.13));
    if (!tee && hem > 1.22*c) folds += pair(crease(.4*c,h*.45,hem*.2,h-drop,hem*.105));
  }
  const hemStitch = offset => stitch(`M${hem-.7} ${h-drop-offset}${edge(hem-.7,h-offset,drop)}`,.67);
  const radius = Math.max(reach, hem, c, middle, 28) + 4;
  const height = Math.max(bottom+8, isSkirt ? 66 : tee ? 64 : 90);
  return `<svg viewBox="${-radius} ${(bottom-height)/2} ${radius*2} ${height}" aria-hidden="true" stroke="${ink}" stroke-width=".55" stroke-linejoin="round" stroke-linecap="round">
    ${defs}${sleeves}${cloth(outline)}<clipPath id="${id}-body"><path d="${outline}"/></clipPath>
    <g clip-path="url(#${id}-body)">${folds}${hemStitch(1.55)}${hemStitch(2)}${trim}</g></svg>`;
}
