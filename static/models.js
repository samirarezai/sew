// Front and back fashion illustrations. Coordinates describe the drawing, never the cutting pattern.
function modelSketch({measurements:m, attributes}, model, back, fabric) {
  const man = model === 'men';
  const skirt = attributes.garment === 'skirt';
  const dress = attributes.garment === 'dress';
  const clamp = (v,min,max) => Math.max(min, Math.min(v,max));
  const shoulder = man ? 23 : 19;
  const waist = man ? 19 : 15;
  const hip = man ? 21 : 22;
  const skin = man ? '#ba8060' : '#d9a27e';
  const ink = '#273b38';
  const hair = man ? '#382e2b' : '#503735';
  const mirrored = path => path + '<g transform="scale(-1 1)">'+path+'</g>';
  const head = `
    <path fill="${skin}" d="M-5-13H5L6-2L16 2L12 18H-12L-16 2L-6-2Z"/>
    <path fill="#613a31" opacity=".2" d="M-5-13H5V-7L-5-2Z"/>
    ${man ? '' : '<circle cx="0" cy="-31" r="7" fill="'+hair+'"/>'}
    <path fill="${skin}" d="M-8-22Q-8-31 0-31Q8-31 8-22L9-21Q10-17 7-16Q6-11 1-9H-1Q-6-11-7-16Q-10-17-9-21Z"/>
    ${back ? '' : `<g fill="none" stroke="#5a3931" stroke-width=".55">
      ${mirrored('<path d="M2-20Q4-21 6-20 M2.5-18.5Q4-18 5-18.6"/>')}
      <path d="M0-18L-.65-15.5L.6-15 M-1.8-13Q0-12 1.8-13"/>
    </g>`}
    <path fill="${hair}" d="${man ? 'M-8-18Q-10-23-9-27Q-11-29-7-31Q-4-35 1-33Q9-34 10-28L8-18' : 'M-8-18C-13-36 13-36 8-18'}
      ${back ? 'Q7-10 0-10Q-7-10-8-18Z' : man ? 'L6-25Q0-23-6-25Z' : 'Q2-24 2-28Q-1-23-7-22Z'}"/>
    ${back && !man ? '<path fill="#6d4b39" d="M-6-27Q0-22 6-27Q1-19-6-27Z"/>' : ''}`;

  const legs = mirrored(`
    <path fill="#374c52" d="M0 41H${waist}Q${hip+2} 56 ${hip} 73L19 100L18 139L6 139L5 103L0 68Z"/>
    <path fill="#26383d" opacity=".55" d="M0 68L6 76L9 138H6L5 103Z"/>
    <path fill="#fcfaf2" d="M6 138H18L24 144Q24 147 19 147H6Q4 144 6 138Z"/>
    <path d="M6 144H23 M7 135H18" stroke="#84938e" fill="none"/>
    ${back ? '<path d="M4 55H17L16 64L10 66L4 64Z" fill="none" stroke="#819090"/>' : ''}
  `);
  const arms = mirrored(`
    <path fill="${skin}" d="M${shoulder-4} 4L${shoulder+3} 5Q${shoulder+9} 19 33 34Q37 44 39 59L42 67L41 74Q39 77 38 72L36 66Q34 69 34 66L35 60Q28 45 26 36L${shoulder-5} 16Z"/>
    <path d="M36 62L38 66M39 69L40 73" fill="none" stroke="#885b48" stroke-width=".45"/>
  `);

  // Project the flat dimensions into a draped silhouette with the hands at the sides.
  const w = skirt ? shoulder : clamp(shoulder + (m.shoulder_span-42)*.2,shoulder-2,shoulder+4);
  const chest = skirt ? shoulder : clamp(m.flat_chest*.4,shoulder-1,shoulder+7);
  const length = skirt ? 41+clamp(m.skirt_length,10,102) : clamp(m.shirt_length,25,142);
  const hem = skirt || dress ? clamp(m.flat_hem*.45,hip+1,54) : clamp(m.flat_hem*.41,hip-1,34);
  const neck = skirt ? 'crew' : attributes.neckline;
  const n = w*({boat:.58,ballet:.52,scoop:.45,v_neck:.4}[neck] || .36);
  const drop = back ? n*(neck==='ballet'?.75:.24) : n*({boat:.34,scoop:1.47,v_neck:1.85}[neck] || 1);
  const collar = (r,d) => neck === 'v_neck' && !back ? `L0 ${d} L${-r} 0` : `C${r} ${d*1.33} ${-r} ${d*1.33} ${-r} 0`;
  const arm = skirt ? 18 : clamp(m.sleeve_length,12,65);
  const end = w + (40-w)*arm/64 + 3;
  const cuff = skirt ? 12 : clamp(m.flat_sleeve_opening*.8,7,19);
  const inside = Math.max(end-cuff, chest*.89);
  const sleeve = mirrored(`
    <path fill="${skirt ? '#faf7ee' : fabric}" d="M${w-5} 3L${w} 3Q${w+4} 5 ${end} ${arm}L${inside} ${arm+3}L${chest-5} 17Z"/>
    <path d="M${inside} ${arm+1}L${end-.6} ${arm-2}" fill="none"/>
    <path d="M${inside} ${arm+3}L${chest-5} 17L${inside+2} ${arm+2}Z" fill="#19382c" stroke="none" opacity=".15"/>
  `);
  const join = skirt ? 41 : m.bodice_length;
  const base = skirt ? clamp(m.waist*.21,waist,waist+6) : chest;
  const y = join || 20;
  const mid = m.upper_tier_length ? y+m.upper_tier_length : 0;
  const edge = at => base+(hem-base)*(at-y)/(length-y || 1);
  const top = skirt
    ? `M${base} 41H${-base}`
    : `M${base} ${y}L${chest} 20Q${w-4} 11 ${w} 3L${n} 0${collar(n,drop)}L${-w} 3Q${4-w} 11 ${-chest} 20L${-base} ${y}`;
  const gathers = at => {
    const r = edge(at);
    let lines = `M${-r} ${at}Q0 ${at+2} ${r} ${at}`;
    for (let i=-6;i<=6;i++) lines += `M${r*i/7} ${at+1}l${i*.22} ${3+Math.abs(i%3)}`;
    return lines;
  };
  const clothes = `
    ${skirt ? `<path fill="#faf7ee" d="M-8 0Q0 14 8 0L${w} 3L${waist} 42H${-waist}L${-w} 3Z"/>` : ''}
    <path fill="${fabric}" d="${top}L${-hem} ${length}Q0 ${length+3} ${hem} ${length}Z"/>
    <path d="M${-hem+.4} ${length-2}Q0 ${length+1} ${hem-.4} ${length-2}" fill="none" stroke-dasharray="1.2 1.1"/>
    <path d="${skirt ? 'M'+(-base)+' 44H'+base : 'M'+(n+1)+' 0'+collar(n+1,drop+1.4)}" fill="none"/>
    <path d="${join ? gathers(skirt ? 44 : join) : ''} ${mid ? gathers(mid) : ''}" fill="none"/>
    ${mirrored(`<path d="M${base*.78} ${y+2}L${hem*.65} ${length}L${hem*.84} ${length}Z" stroke="none" fill="#183c36" opacity=".09"/>`)}
  `;
  return `<svg viewBox="-68 -41 136 195" data-model="${model}" stroke="${ink}" stroke-linejoin="round" stroke-linecap="round" stroke-width=".65">
    <ellipse cy="147" rx="33" ry="3" fill="#1c413b" opacity=".09" stroke="none"/>
    ${legs}${head}${arms}
    ${length < 42 ? `<path fill="#faf7ee" d="M${-waist} 21H${waist}V42H${-waist}Z"/>` : ''}
    ${sleeve}${clothes}
  </svg>`;
}
