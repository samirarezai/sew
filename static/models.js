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

function modelSketch({measurements:m, attributes}, model, back, fabric) {
  if (!Object.hasOwn(previewFigures,model)) model = 'women';
  const {height, shoulder, waist, hip, skin, hair, style} = previewFigures[model];
  const skirt = attributes.garment === 'skirt';
  const dress = attributes.garment === 'dress';
  const man = model.startsWith('men');
  const clamp = (v,min,max) => Math.max(min, Math.min(v,max));
  const mirror = path => path + '<g transform="scale(-1 1)">'+path+'</g>';
  const w = skirt ? shoulder : shoulder + clamp((m.shoulder_span-42)*.2,-2,4);
  const neck = skirt ? 'crew' : attributes.neckline;
  const n = w*({boat:.58,ballet:.52,scoop:.45,v_neck:.4}[neck] || .36);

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
  const head = `
    <path fill="${skin}" d="M-5-14H5L5.6-3Q6-1 ${n} 0V21H${-n}V0Q-6-1-5.6-3Z"/>
    <path fill="#482317" opacity=".2" stroke="none" d="M-5-13H5V-8L-5.6-3Z"/>
    ${style === 'bun' ? `<circle fill="${hair}" cy="-31" r="6.4"/>` : ''}
    <path fill="${skin}" d="M-8-22Q-8-31 0-31Q8-31 8-22L9-21Q10-17 7-16${back ? 'H-7' : 'Q6-11 1-9H-1Q-6-11-7-16'}Q-10-17-9-21Z"/>
    ${back ? '' : `<g fill="none" stroke="#302322" stroke-width=".55">
      ${mirror('<path d="M2-20Q4-21 6-20 M2.5-18.5Q4-18 5-18.6"/>')}
      <path d="M0-18L-.65-15.5L.6-15 M-1.8-13Q0-12 1.8-13"/>
      ${style === 'swept' ? mirror('<circle cx="4" cy="-18.7" r="3.1"/><path d="M0-19H1M7-19L8-20"/>') : ''}
      ${style === 'part' ? `<path fill="${hair}" d="M-7-18Q-5-13-3-13Q0-15 3-13Q5-13 7-18Q6-8 0-8T-7-18Z"/>` : ''}
    </g>`}
    <path fill="${hair}" d="${hairstyles[style]}${back ? nape[style] || 'Q7-10 0-10Q-7-10-8-18Z' : hairline[style]}"/>
    ${style === 'braid' ? `<g transform="scale(${back ? -1 : 1} 1)" fill="${hair}">
      <path d="M7-21Q13-20 11-16Q15-14 12-11Q15-9 12-7L14-3L9-4L10-7Q7-9 9-11Q6-13 8-16Z"/>
      <path d="M8-16L11-14M12-11L10-10M10-7H12" stroke="#e8b27d" stroke-width=".7"/>
    </g>` : ''}
    ${back ? '<path stroke="#fff9e3" stroke-width=".65" opacity=".16" fill="none" d="M-6-23Q-5-27-2-28M-6-21Q-5-17-2-16"/>' : ''}
    ${!man && !['bob','lob'].includes(style) ? mirror('<circle cx="7.8" cy="-15" r="1.1" fill="#ffda8c" stroke-width=".35"/>') : ''}`;

  // Trousers for tops, opaque tights for dresses and skirts. Offset the two feet
  // slightly and reverse the stance for the back view.
  const trousers = !dress && !skirt;
  const leg = (sign, shift) => {
    const ankle = 10 + shift + (hip-21)*.4;
    const thigh = trousers ? hip : 18;
    const outer = ankle + (trousers ? 7 : 3.4);
    const inner = ankle - (trousers ? 7 : 3.4);
    return `<g transform="scale(${sign} 1)">
      <path fill="${trousers ? '#455864' : '#514f50'}" d="M0 41H${trousers ? waist : 14}Q${thigh+1} 55 ${thigh} 69L${outer+2} 101Q${outer+4} 112 ${outer} 139H${inner}L${inner-1} 101L0 68Z"/>
      <path fill="#14242d" opacity=".32" stroke="none" d="M0 68L${inner+3} 98L${inner+3} 138H${inner}L${inner-1} 101Z"/>
      ${trousers ? `<path fill="none" stroke="#b2bdbb" stroke-width=".5" d="M${inner} 135H${outer} M${hip-3} 66L${outer-1} 99L${outer-2} 135 ${back ? 'M4 53H18L17 63L11 65L5 63Z' : ''}"/>` : ''}
      <g transform="translate(${ankle} 0)">
        <path fill="#fcf6e7" d="M-5 138Q0 139 5 138L${back ? '7 143' : '11 143'}Q12 147 8 147H-5Q-7 145-5 138Z"/>
        <path d="M-5 145H${back ? 8 : 11} M-2 140H4" stroke="#958e82" fill="none"/>
      </g>
    </g>`;
  };
  const legs = leg(back ? -1 : 1,4) + leg(back ? 1 : -1,0);

  const chest = skirt ? shoulder : clamp(m.flat_chest*.42,shoulder,shoulder+7);
  const length = skirt ? 41+clamp(m.skirt_length/height,20,100) : clamp(m.shirt_length/height,26,141);
  const hem = trousers ? clamp(m.flat_hem*.42,hip,34) : clamp(m.flat_hem*.45,hip+1,54);
  const drop = back ? n*(neck==='ballet'?.75:.24) : n*({boat:.34,scoop:1.47,v_neck:1.65}[neck] || 1);
  const collar = (r,d) => neck === 'v_neck' && !back ? `L0 ${d} L${-r} 0` : `C${r} ${d*1.33} ${-r} ${d*1.33} ${-r} 0`;
  const topColor = skirt ? '#fff9ea' : fabric;
  const arm = skirt ? 18 : clamp(m.sleeve_length/height,12,63);
  const axis = y => w + 2 + y*.25;
  const cuff = skirt ? 6 : clamp(m.flat_sleeve_opening*.4,3.8,10);
  const outside = axis(arm) + cuff;
  const inside = axis(arm) - cuff;
  const wrist = axis(60);
  const forearm = axis((arm+60)/2);
  const arms = mirror(`
    <path fill="${skin}" d="M${axis(arm)+3} ${arm-3}Q${forearm+5} ${(arm+60)/2} ${wrist+2.5} 60L${wrist+4} 68L${wrist+3} 75Q${wrist+1} 77 ${wrist} 74L${wrist-2} 67Q${wrist-4} 70 ${wrist-4} 67L${wrist-2.5} 60Q${forearm-4} ${(arm+60)/2} ${axis(arm)-3} ${arm-1}Z"/>
    <path d="M${wrist-2} 67l.4-3m3 5 1 5" fill="none" stroke-width=".45"/>
    <path fill="${topColor}" d="M${w-5} 3L${w} 3Q${w+5} 4 ${outside} ${arm-1}L${inside} ${arm+2}L${chest-5} 17Z"/>
    <path d="M${inside} ${arm+.4}L${outside-.6} ${arm-2.6}" fill="none" stroke-width=".5"/>
    <path d="M${inside} ${arm+2}L${chest-5} 17L${inside+2.8} ${arm+1.3}Z" fill="#19382c" stroke="none" opacity=".15"/>
  `);

  const join = dress && m.bodice_length ? clamp(m.bodice_length/height,21,length-4) : 0;
  const y = skirt ? 44 : join || 20;
  const base = skirt ? clamp(m.waist*.21,waist,waist+5) : join ? Math.max(waist+1,chest-2) : chest;
  // Measure down from the bottom of the waistband or the bodice seam.
  const mid = (skirt || join) && m.upper_tier_length ? clamp(y+m.upper_tier_length/height,y+2,length-2) : 0;
  const top = `L${chest} 20Q${w-4} 11 ${w} 3L${n} 0${collar(n,drop)}L${-w} 3Q${4-w} 11 ${-chest} 20`;
  const gathers = at => {
    const r = base+(hem-base)*(at-y)/(length-y);
    let lines = `M${-r} ${at}Q0 ${at+2} ${r} ${at}`;
    for (let i=-6;i<=6;i++) lines += `M${r*i/7} ${at+1}l${i*.22} ${Math.min(length-at-1,3+Math.abs(i%3))}`;
    return lines;
  };
  const clothes = `
    ${skirt ? `<path fill="${topColor}" d="M${waist} 42${top}L${-waist} 42Z"/>` : ''}
    <path fill="${fabric}" d="M${base} ${y}${skirt ? `V41H${-base}` : top}L${-base} ${y}L${-hem} ${length}Q0 ${length+4} ${hem} ${length}Z"/>
    <path d="M${-hem+.6} ${length-2}Q0 ${length+2} ${hem-.6} ${length-2}" fill="none" stroke-dasharray="1.2 1.1" stroke-width=".48"/>
    <path d="M${n+1.5} 0${collar(n+1.5,drop+1.5)}" fill="none"/>
    ${skirt || join ? `<path d="${gathers(y)}" fill="none" stroke-width=".55"/>` : ''}
    ${mid ? `<path class="tier-join" d="${gathers(mid)}" fill="none" stroke-width=".55"/>` : ''}
    ${mirror(`<g stroke="none">
      <path d="M${base*.88} ${y+1}L${hem*.67} ${length}L${hem*.85} ${length}Z" fill="#183c36" opacity=".1"/>
      <path d="M${base*.54} ${y+1}L${hem*.41} ${length+1}L${hem*.59} ${length+1}Z" fill="white" opacity=".13"/>
      ${skirt || join ? `<path d="M${base*.25} ${y+2}L${hem*.14} ${length+1.8}L${hem*.27} ${length+1.8}Z" fill="#183c36" opacity=".09"/>` : ''}
    </g>`)}
  `;
  return `<svg viewBox="-63 -46 126 200" data-model="${model}" stroke="#303934" stroke-linejoin="round" stroke-linecap="round" stroke-width=".65">
    <ellipse cy="147" rx="34" ry="3" fill="#1c413b" opacity=".09" stroke="none"/>
    <g transform="translate(0 ${147*(1-height)}) scale(1 ${height})">
      ${legs}${head}${arms}
      ${length < 42 ? `<path fill="#faf7ee" d="M${-waist} 21H${waist}V42H${-waist}Z"/>` : ''}
      ${clothes}
    </g>
  </svg>`;
}
