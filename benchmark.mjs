import {readFileSync,writeFileSync} from 'node:fs';
import {assess,csv} from './core.mjs';
import assert from 'node:assert/strict';

const table=readFileSync(new URL('./data/fixtures.csv',import.meta.url),'utf8').trim().split(/\r?\n/).slice(1);
const groups={};
const out=[['id','source_type','model','proposed_ink','expected','actual','reason','reference_black_ink','source_pair','source_url']];
for(const [i,line] of table.entries()){
  const [kind,model,ink,expected,pair]=line.replaceAll('"','').split(',');
  const r=assess({model,ink});
  assert.equal(r.status,expected,'row '+(i+1));
  groups[r.status]=(groups[r.status]||0)+1;
  out.push([i+1,kind,model,ink,expected,r.status,r.reason,r.expected,pair,r.refs[0]?.url]);
}
assert.deepEqual(groups,{match:40,review:30,abstain:15});
writeFileSync(new URL('./data/benchmark.csv',import.meta.url),csv(out));
console.log('Offline rule regression only, '+table.length+' rows, '+new Set(out.slice(1).map(r=>r[2]+','+r[3])).size+' distinct inputs.',groups);
