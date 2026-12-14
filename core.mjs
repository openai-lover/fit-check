// Shared deterministic review rules. The two black ink lists are facts, not OCR outputs.
// Public sources were checked on 13 December 2026. US market only.
export const AS_OF = '2026-12-13';
export const SOURCES = [
  { ink: '522', sku: 'T522120-S', url: 'https://epson.com/InkFinder/i/C11CJ66201', models: ["ET-1910","ET-1913","ET-2400","ET-2410","ET-2418","ET-2720","ET-2800","ET-2803","ET-2840","ET-2900","ET-2903","ET-4700","ET-4800","ET-4810","ET-4903"] },
  { ink: '502', sku: 'T502120-S', url: 'https://epson.com/i/C11CJ63201', models: ["ET-15000","ET-2700","ET-2750","ET-2760","ET-2850","ET-2980","ET-2985","ET-2988","ET-3700","ET-3710","ET-3750","ET-3760","ET-3830","ET-3843","ET-3850","ET-3930","ET-3943","ET-3950","ET-3958","ET-4750","ET-4760","ET-4850","ET-4950","ET-4955","ET-4958"] }
];

export function normalizeModel(s) {
  return String(s ?? '').trim().toUpperCase().replace(/^ET[\s–—-]*(?=[\d?])/,'ET-');
}

export function distance(a,b) {
  if(a.length !== b.length) return Infinity;
  return Array.from(a).filter((c,i) => b[i] !== c).length;
}

export function riskPairs() {
  return SOURCES[0].models.flatMap(a => SOURCES[1].models
    .filter(b => distance(a,b)===1)
    .map(b => [a,b,Array.from(a,(c,i) => b[i]===c ? c : '?').join('')]));
}

export function candidates(model) {
  const m=normalizeModel(model);
  if(!/^ET-[\d?]{4,5}$/.test(m)) return [];
  const mask=m.includes('?');
  return SOURCES.flatMap(s => s.models
    .filter(v => v.length===m.length && (mask ?
      Array.from(m).every((x,i) => x==='?' || x===v[i]) : distance(m,v)===1))
    .map(v => ({model:v, ink:s.ink})));
}

// Live evidence can only be supplied by the server's extractor. Live mode
// requires a positive match to an official row. Unknown is never approval.
export function assess(row, options={}) {
  const model=normalizeModel(row.model);
  const ink=String(row.ink ?? '').trim();
  const matches=SOURCES.filter(s => s.models.includes(model));
  const base={model, ink, status:'abstain', expected:null, refs:[], alternatives:[]};
  const hold=reason => ({...base,reason});
  if(row.region && row.region!=='US') return hold('outside_market');
  if(!/^ET-\d{4,5}$/.test(model)) {
    return {...hold('unclear_model'),alternatives:candidates(model)};
  }
  if(!/^\d{3}$/.test(ink)) return hold('unclear_ink');
  if(row.uncertain) return hold('unclear_model');
  if(options.live) {
    const refs=(options.evidence ?? []).filter(x=>x.model===model&&/^\d{3}$/.test(x.ink));
    if(!refs.length) return hold('no_live_evidence');
    const codes=new Set([...refs.map(x=>x.ink), ...matches.map(x=>x.ink)]);
    if(codes.size!==1) return {...hold('source_conflict'),refs};
    base.refs=refs;
    base.expected=refs[0].ink;
  } else {
    if(matches.length!==1) return {...hold('not_in_snapshot'),alternatives:candidates(model)};
    const {sku,url,ink:code}=matches[0];
    base.expected=code;
    base.refs=[{url,model,sku,ink:code}];
  }
  const different=base.expected!==ink;
  return {...base,status:different?'review':'match',reason:different?'different_code':'listed',
    alternatives:candidates(model).filter(x=>x.ink!==base.expected)};
}

// Two columns, one row per line. Abort malformed imports rather than silently
// dropping the very rows a merchant needs to review.
export function parseRows(text) {
  const lines=String(text).replace(/^\uFEFF/,'').trim().split(/\r?\n/).filter(s=>s.trim());
  const out=[];
  for(let i=0;i<lines.length;i++){
    const cells=lines[i].trim().split(/[,;\t]/).map(c=>c.trim().replace(/^"([^"]*)"$/,'$1'));
    if(i===0 && cells[0].toLowerCase()==='model' && cells.length===2 && cells[1].toLowerCase()==='ink')continue;
    if(cells.length!==2)throw Error('Line '+(i+1)+' needs two columns, model and ink.');
    const model=normalizeModel(cells[0]);
    if(!/^ET-[\d?]{4,5}$/.test(model)||!/^[\d?]{3}$/.test(cells[1])) {
      throw Error('Check line '+(i+1)+'. Use ET-2800,522 or a ? for an unreadable digit.');
    }
    out.push({model,ink:cells[1]});
  }
  if(out.length<1 || out.length>100)throw Error('Paste between 1 and 100 data rows.');
  return out;
}
export function csv(matrix) {
  return matrix.map(row=>row.map(value=>{
    let s=String(value??'');
    if(/^[\s]*[=+\-@]/.test(s))s="'"+s;
    return '"'+s.replace(/"/g,'""')+'"';
  }).join(',')).join('\r\n')+'\r\n';
}
export function auditCSV(results,decisions,mode) {
  return csv([['line','model','listed_black_ink','evidence_black_ink','status','reason','merchant_decision','source','evidence_mode'],
    ...results.map((r,i)=>[i+1,r.model,r.ink,r.expected,r.status,r.reason,decisions[i]||'pending',r.refs.map(v=>v.url).join(' | '),mode])]);
}
