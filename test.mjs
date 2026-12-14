import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {SOURCES,assess,riskPairs,parseRows,csv,auditCSV} from './core.mjs';
import {runLive,linksInText,parseVision} from './subnets.mjs';
import {makeServer} from './server.mjs';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const model='ET-2850', row={model,ink:'522'},source=SOURCES[1].url;
const block='<div>SKU: <b>T502120-S</b> Works With: <span>EcoTank ET-2850</span> SKU: T522120-S Works With: ET-2800</div>';
const img='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
const env={CHUTES_API_KEY:'test-vision-only',CHUTES_MODEL:'test-only',DESEARCH_API_KEY:'test-search-only',FITCHECK_CREDITS_CONFIRMED:'yes'};
const finish=rows=>({choices:[{finish_reason:'stop',message:{content:JSON.stringify({rows})}}]});
const original={...row,uncertain:false,box:[20,35,605,515]};

test('two disjoint US lists, 15 cross-code pairs and 17 affected model identifiers',()=>{
  assert.deepEqual(SOURCES.map(s=>s.models.length),[15,25]);
  assert.equal(new Set(SOURCES.flatMap(s=>s.models)).size,40);
  const pairs=riskPairs();
  assert.equal(pairs.length,15);
  assert.equal(new Set(pairs.flatMap(p=>p.slice(0,2))).size,17);
  for(const [a,b,q] of pairs){
    assert.equal(assess({model:a,ink:'502'}).status,'review');
    assert.equal(assess({model:b,ink:'522'}).status,'review');
    const masked=assess({model:q,ink:'522'});
    assert.equal(masked.status,'abstain');
    assert.deepEqual(new Set(masked.alternatives.map(x=>x.ink)),new Set(['522','502']));
  }
});
test('85 offline fixtures reproduce. Includes repeated strings and partial readings',()=>{
  const fixtures=read('data/fixtures.csv').trim().split(/\r?\n/).slice(1);
  assert.equal(fixtures.length,85);
  for(const line of fixtures){
    const [,model,ink,expected]=line.replaceAll('"','').split(',');
    assert.equal(assess({model,ink}).status,expected);
  }
});
test('local parser accepts formatting but never guesses substitutions',()=>{
  assert.deepEqual(parseRows('model,ink\net2850\t522\n"ET–2850","522"'),[row,row]);
  assert.deepEqual(parseRows(read('data/sample.csv')).map(r=>assess(r).status),['match','review','abstain','match','abstain','abstain']);
  assert.throws(()=>parseRows('ET-285O,522'));
  assert.throws(()=>parseRows('ET-2850,522\n'.repeat(101)));
  assert.throws(()=>parseRows('ET-2850,522,502'));
  assert.equal(assess({...row,region:'UK'}).reason,'outside_market');
  assert.equal(assess({...row,uncertain:true}).reason,'unclear_model');
  assert.equal(assess({model,ink:'5??'}).reason,'unclear_ink');
});
test('export escapes spreadsheets and preserves original, expected and decision',()=>{
  assert.ok(csv([['=4+5']]).includes("'=4+5"));
  const out=auditCSV([assess(row)],['edit'],'snapshot');
  assert.ok(out.includes('"ET-2850","522","502","review","different_code","edit"'));
  assert.ok(out.includes(source));
});
test('live evidence must resolve the exact model and agree with cached facts',()=>{
  const live=evidence=>assess(row,{live:true,evidence});
  assert.equal(live([{model:'ET-2800',ink:'522'}]).reason,'no_live_evidence');
  assert.equal(live([row]).reason,'source_conflict');
  assert.equal(live([{model,ink:'502'}]).status,'review');
  assert.equal(live([row,{model,ink:'502'}]).status,'abstain');
});
test('extractor requires one explicit official product block and whole model',()=>{
  assert.deepEqual(linksInText(block,model,source).map(x=>x.ink),['502']);
  assert.deepEqual(linksInText(block,'ET-2800',source).map(x=>x.ink),['522']);
  assert.deepEqual(linksInText(block.replace(model,model+'0'),model,source),[]);
  assert.deepEqual(linksInText(block,model,'https://epson.com.example.org/'),[]);
  assert.deepEqual(linksInText(block,model,'http://epson.com/'),[]);
  assert.deepEqual(linksInText('<script>'+block+'</script>',model,source),[]);
  assert.deepEqual(linksInText('T502120-S for ET-2850',model,source),[]);
});
test('vision refuses truncated responses, invalid output and overflow. Missing certainty holds',()=>{
  assert.deepEqual(parseVision(finish([original])),[original]);
  assert.equal(parseVision(finish([row]))[0].uncertain,true);
  assert.equal(parseVision(finish([{...original,box:[3,4,2,1]}]))[0].box,null);
  assert.throws(()=>parseVision(finish([])),/VISION_EMPTY/);
  assert.throws(()=>parseVision(finish(Array(5).fill(row))),/TOO_MANY_ROWS/);
  assert.throws(()=>parseVision({choices:[{finish_reason:'length'}]}),/VISION_INCOMPLETE/);
  assert.throws(()=>parseVision({choices:[{finish_reason:'stop',message:{content:'invalid'}}]}),/VISION_FORMAT/);
});
test('mock adapters isolate keys, deduplicate model queries and do not send the image to search',async()=>{
  const calls=[];
  const fake=async(url,opts)=>{
    calls.push({url,opts});
    if(calls.length===1)return Response.json(finish([original,original,{...original,model:'ET-28?0'}]));
    return Response.json({cost_usd:0.003,results:[{url:source,page_text:block}]});
  };
  const r=await runLive(img,env,fake);
  assert.deepEqual(r.results.map(x=>x.status),['review','review','abstain']);
  assert.equal(calls.length,2);
  assert.equal(calls[0].url,'https://llm.chutes.ai/v1/chat/completions');
  assert.equal(calls[0].opts.headers.Authorization,'Bearer '+env.CHUTES_API_KEY);
  assert.ok(calls[0].opts.body.includes(img));
  assert.equal(calls[1].url,'https://api.desearch.ai/search');
  assert.equal(calls[1].opts.headers.Authorization,env.DESEARCH_API_KEY);
  assert.deepEqual(JSON.parse(calls[1].opts.body).include_domains,['epson.com']);
  assert.equal(calls[1].opts.body.includes('base64'),false);
  assert.equal(r.trace[1].usd,0.003);
  assert.equal(r.trace[0].usd,null);
  assert.ok(!JSON.stringify(r).includes(img));
  assert.ok(!JSON.stringify(r).includes(env.CHUTES_API_KEY));
  assert.match(r.results[0].refs[0].blockSha256,/^[a-f0-9]{64}$/);
});
test('one credential-free, redirect-free origin read when Desearch supplies a product link only',async()=>{
  const calls=[];
  const r=await runLive(img,env,async(url,opts)=>{
    calls.push({url,opts});
    if(calls.length===1)return Response.json(finish([original]));
    if(calls.length===2)return Response.json({results:[{url:'https://other.invalid/'},{url:source+'?x=test'},{url:SOURCES[0].url}]});
    return new Response(block);
  });
  assert.equal(calls.length,3);
  assert.equal(calls[2].url,source);
  assert.equal(calls[2].opts.headers,undefined);
  assert.equal(calls[2].opts.redirect,'error');
  assert.equal(r.results[0].expected,'502');
});
test('locked calls cannot leave the device, unavailable search cannot resolve a row',async()=>{
  let n=0;
  const fake=async()=>++n===1?Response.json(finish([original])):new Response(null,{status:503});
  await assert.rejects(runLive(img,{},fake),/LOCKED/);
  await assert.rejects(runLive('bad',env,fake),/IMAGE_FORMAT/);
  assert.equal(n,0);
  const r=await runLive(img,env,fake);
  assert.equal(r.trace[1].error,'SEARCH_UNAVAILABLE');
  assert.equal(r.results[0].reason,'no_live_evidence');
  assert.equal(n,2);
});
test('HTTP handler rejects file paths, missing origin, missing consent and repeats in memory',async ()=>{
  let n=0;
  const app=makeServer(env,async()=>{n++;return Response.json(finish([row]))});
  app.address=()=>({port:8787});
  const url='http://127.0.0.1:8787';
  const request=(route,opts={})=>new Promise(resolve=>{
    const headers=Object.fromEntries(new Headers(opts.headers).entries());
    const req={url:new URL(route).pathname,method:opts.method||'GET',headers:{host:'127.0.0.1:8787',...headers},
      async *[Symbol.asyncIterator](){if(opts.body)yield Buffer.from(opts.body)}};
    const res={writeHead(n){this.status=n},end(data){resolve(new Response(data,{status:this.status}))}};
    app.emit('request',req,res);
  });
  for(const path of ['/.env','/server.mjs','/subnets.mjs'])assert.equal((await request(url+path)).status,404);
  assert.ok(!(await (await request(url)).text()).includes(env.DESEARCH_API_KEY));
  const review=(origin,confirm)=>request(url+'/api/review',{method:'POST',headers:{origin,'Content-Type':'application/json','X-Fit-Check':'confirm'},body:JSON.stringify({image:img,confirm})});
  assert.equal((await review('',true)).status,403);
  assert.equal((await review(url,false)).status,403);
  assert.equal(n,0);
  const results=await Promise.all([review(url,true),review(url,true)]);
  assert.deepEqual(results.map(x=>x.status).sort(),[200,409]);
  assert.equal(n,1);
  assert.equal((await (await request(url+'/api/status')).json()).remaining,0);
});
function bootExample(){
  const html=read('index.html');
  assert.ok(html.includes(read('core.mjs').trim()));
  const script=html.split('<script type="module">')[1].split('</script>')[0].replaceAll('export ','');
  const els={};
  const get=id=>els[id]??={removeAttribute(){},style:{},insertAdjacentHTML(p,s){this.innerHTML+=s},children:[{},{},{}]};
  const context={document:{getElementById:get,querySelectorAll:()=>[]},location:{origin:'null'},clearTimeout(){},setTimeout(){}};
  const run=s=>runInNewContext(s,context,{timeout:2000});
  run(script);
  return {els,run,context};
}
test('self-contained browser script smoke test in a stub DOM, including pair switch, decision and export state',()=>{
  const {els,run}=bootExample();
  assert.equal(els.total.textContent,'1 of 3 to inspect');
  assert.ok(els.detail.innerHTML.includes('T502120-S'));
  run("review(1,'edit')");
  assert.equal(els.progress.textContent,'1 of 3 decisions saved in this tab');
  run("tryPair(pairIndex,'mask')");
  assert.ok(els.detail.innerHTML.includes('More evidence needed'));
  run("tryPair(pairIndex,'clean')");
  assert.equal(els.total.textContent,'All 3 listed');
});

test('all 15 guided swaps highlight the selected partner in both directions',()=>{
  const {els,run}=bootExample();
  for(const [i,[a,b]] of riskPairs().entries()){
    run('tryPair('+i+')');
    for(const [row,partner] of [[1,a],[0,b]]){
      run('step('+row+')');
      const detail=els.detail.innerHTML.replace(/<[^>]*>/g,'');
      assert.ok(detail.includes('in the snapshot, '+partner+' takes'),detail);
    }
  }
});
test('PNG export follows all three example types and never includes customer rows',()=>{
  const {run,context}=bootExample();
  const printed=[];
  context.document.createElement=()=>({getContext:()=>({fillRect(){},fillText(text,x){if(x===67) printed.push(text)}}),toDataURL:()=>''});
  for(const [i,[a,b,q]] of riskPairs().entries()){
    for(const kind of ['swap','mask','clean']){
      printed.length=0;
      run("tryPair("+i+",'"+kind+"');samplePNG()");
      assert.deepEqual(printed,Array.from(run('ticket.rows.map(r=>r.model)')));
      assert.equal(printed[0],a);
      if(kind!=='clean') assert.equal(printed[1],kind==='mask'?q:b);
      else assert.ok(printed.every(m=>SOURCES[0].models.includes(m)));
    }
  }
  printed.length=0;
  run("local([{model:'PRIVATE',ink:'999'}]);samplePNG()");
  assert.equal(printed.length,3);
  assert.ok(!printed.includes('PRIVATE'));
});
test('an obscured ink code never marks a clear model as unreadable',()=>{
  const [partial]=parseVision(finish([{...original,ink:'5??'}]));
  assert.equal(partial.uncertain,true);
  for(const options of [{},{live:true,evidence:[]}]){
    assert.equal(assess(partial,options).reason,'unclear_ink');
    assert.equal(assess(partial,options).status,'abstain');
    assert.equal(assess({...partial,model:'ET-28?0'},options).reason,'unclear_model');
  }
});
