import {createServer} from 'node:http';
import {fileURLToPath} from 'node:url';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {runLive} from './subnets.mjs';

const html=readFileSync(new URL('./index.html',import.meta.url));
const publicCodes=new Set(['IMAGE_FORMAT','TOO_MANY_ROWS','VISION_INCOMPLETE','VISION_EMPTY','VISION_FORMAT','LOCKED']);

// Local single-operator workbench. Serve one document and two API routes.
// No file passthrough, cookies, keys in browser, CORS, telemetry or auto-run.
export function makeServer(env=process.env,fetcher=fetch){
  const ready=Boolean(env.CHUTES_API_KEY&&env.DESEARCH_API_KEY&&env.CHUTES_MODEL&&env.FITCHECK_CREDITS_CONFIRMED==='yes');
  let remaining=ready?1:0;
  const app=createServer({requestTimeout:12_000,headersTimeout:8_000},async(req,res)=>{
    const origin='http://127.0.0.1:'+app.address().port;
    function reply(code,data,type='application/json'){
      res.writeHead(code,{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store',
        'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY',
        'Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data: blob:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"});
      res.end(type==='application/json'?JSON.stringify(data):data);
    }
    if('http://'+req.headers.host!==origin || req.headers['sec-fetch-site']==='cross-site')
      return reply(403,{error:'LOCAL_ONLY'});
    if(req.method==='GET'&&(req.url==='/'||req.url==='/index.html'))return reply(200,html,'text/html');
    if(req.method==='GET'&&req.url==='/api/status')return reply(200,{ready,remaining});
    if(req.method!=='POST'||req.url!=='/api/review')return reply(404,{error:'NO_ROUTE'});
    if(req.headers.origin!==origin||req.headers['x-fit-check']!=='confirm'||
      req.headers['content-type']?.split(';')[0]!=='application/json')return reply(403,{error:'CONFIRMATION_REQUIRED'});
    if(!remaining)return reply(409,{error:'LOCKED'});
    let body='';
    try{
      for await(const part of req){
        if(part.length+body.length>2_805_000){reply(413,{error:'IMAGE_FORMAT'});return}
        body+=part.toString();
      }
      const input=JSON.parse(body);
      if(input?.confirm!==true)return reply(403,{error:'CONFIRMATION_REQUIRED'});
      if(!remaining)return reply(409,{error:'LOCKED'});
      remaining--;
      const result=await runLive(input.image,env,fetcher);
      return reply(200,result);
    }catch(e){
      return reply(e instanceof SyntaxError?400:502,{error:publicCodes.has(e?.message)?e.message:'UPSTREAM_UNAVAILABLE'});
    }
  });
  return app;
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===resolve(process.argv[1])){
 const server=makeServer();
 server.listen(8787,'127.0.0.1',()=>console.log('Fit Check · http://127.0.0.1:8787'));
}
