'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const root = __dirname;
function readEnv() {
  try {
    for (const line of fs.readFileSync(path.join(root, '.env'), 'utf8').split(/\r?\n/)) {
      const match = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
      if (match && !process.env[match[1]]) process.env[match[1]] = match[2].replace(/^(['"])(.*)\1$/, '$2');
    }
  } catch {}
}
readEnv();
let port = Number(process.env.PORT || 3000);
const apiKey = process.env.OPENAI_API_KEY || '';
const provider = (process.env.AI_PROVIDER || 'ollama').toLowerCase();
const model = process.env.OPENAI_MODEL || 'gpt-4.1-mini';
const ollamaModel = process.env.OLLAMA_MODEL || 'qwen2.5:3b';
const mime = { '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.json':'application/json; charset=utf-8', '.jpg':'image/jpeg', '.svg':'image/svg+xml', '.webmanifest':'application/manifest+json' };
const windows = new Map();
const staticFiles = new Set(['index.html','style.css','script.js','assets/characters/student.jpg','assets/characters/penguin.jpg','assets/characters/fox.jpg','assets/characters/robot.jpg','assets/study-progress-reference.jpg','manifest.webmanifest','service-worker.js','pwa.js','icons/app-icon.svg']);
function send(res, status, data) {
  res.writeHead(status, { 'Content-Type':'application/json; charset=utf-8', 'Cache-Control':'no-store', 'X-Content-Type-Options':'nosniff' });
  res.end(JSON.stringify(data));
}
function rateAllowed(ip) {
  const now = Date.now(), row = windows.get(ip) || { at:now, n:0 };
  if (now - row.at > 60_000) { row.at = now; row.n = 0; }
  row.n++; windows.set(ip,row); return row.n <= 12;
}
async function readBody(req, max=12_000) {
  let body=''; for await (const chunk of req) { body += chunk; if (body.length > max) throw new Error('large'); }
  return JSON.parse(body || '{}');
}
async function localAIStatus() {
  try {
    const response = await fetch('http://127.0.0.1:11434/api/tags', { signal: AbortSignal.timeout(1800) });
    if (!response.ok) return 'offline';
    const data = await response.json();
    const installed = (data.models || []).some(item => item.name === ollamaModel || item.name?.startsWith(`${ollamaModel}:`));
    return installed ? 'ready' : 'model_missing';
  } catch { return 'offline'; }
}
const server = http.createServer(async (req,res) => {
  const url = new URL(req.url, `http://${req.headers.host || '127.0.0.1'}`);
  if (url.pathname === '/api/assistant/status' && req.method === 'GET') {
    if (provider === 'ollama') {
      const localState = await localAIStatus();
      return send(res,200,{ configured:localState === 'ready', provider:'ollama', localState, model:ollamaModel });
    }
    return send(res,200,{ configured:Boolean(apiKey), provider:'openai' });
  }
  if (url.pathname === '/api/assistant' && req.method === 'POST') {
    if (!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress)) return send(res,403,{error:'Local access only.'});
    if (!rateAllowed(req.socket.remoteAddress)) return send(res,429,{error:'Too many requests. Try again in a minute.'});
    const origin=req.headers.origin;
    if (origin && ![`http://127.0.0.1:${port}`,`http://localhost:${port}`].includes(origin)) return send(res,403,{error:'Local app origin required.'});
    if (provider !== 'ollama' && !apiKey) return send(res,503,{error:'Ajoute OPENAI_API_KEY dans le fichier .env, puis redémarre l’application.'});
    let data; try { data = await readBody(req); } catch { return send(res,400,{error:'Invalid or oversized request.'}); }
    const prompt = typeof data.prompt === 'string' ? data.prompt.trim().slice(0,2000) : '';
    if (!prompt) return send(res,400,{error:'Please enter a question.'});
    const lang = ['fr','en','ar'].includes(data.language) ? data.language : 'fr';
    const taskSummary = Array.isArray(data.tasks) ? data.tasks.slice(0,30).map(t => ({title:String(t.title||'').slice(0,120),subject:String(t.subject||'').slice(0,60),date:String(t.date||''),time:String(t.time||''),done:Boolean(t.done)})) : [];
    const history=Array.isArray(data.history)?data.history.slice(-8).filter(m=>m&&['user','assistant'].includes(m.role)&&typeof m.text==='string').map(m=>({role:m.role,content:m.text.slice(0,2000)})):[];
    const languageName = {fr:'French',en:'English',ar:'Arabic'}[lang];
    const instructions = `You are a supportive study-planning assistant for an engineering student. Reply in ${languageName}. Give practical, concise, encouraging study advice. Use the student's task list only as context. Never claim you have changed or saved tasks; ask the student to add any suggested tasks themselves. If a task is ambiguous, ask one brief question. Keep the answer focused on studying.`;
    if (provider === 'ollama') {
      const localState = await localAIStatus();
      if (localState === 'offline') return send(res,503,{error:'Installe Ollama depuis ollama.com/download/windows, ouvre PowerShell et lance ollama pull qwen2.5:3b, puis relance npm start.'});
      if (localState === 'model_missing') return send(res,503,{error:`Le modèle local manque. Dans PowerShell, lance : ollama pull ${ollamaModel}`});
      try {
        const messages = [{role:'system',content:instructions},...history,{role:'user',content:`Student question: ${prompt}\n\nCurrent task summary (JSON): ${JSON.stringify(taskSummary)}`}];
        const upstream = await fetch('http://127.0.0.1:11434/api/chat', {
          method:'POST', headers:{'Content-Type':'application/json'}, signal:AbortSignal.timeout(120_000),
          body:JSON.stringify({model:ollamaModel,messages,stream:false})
        });
        const result = await upstream.json().catch(()=>({}));
        if (!upstream.ok) return send(res,502,{error:result.error || 'Le modèle local n’a pas pu répondre. Vérifie Ollama puis réessaie.'});
        const reply = result.message?.content?.trim();
        return reply ? send(res,200,{reply}) : send(res,502,{error:'Le modèle local a renvoyé une réponse vide. Réessaie.'});
      } catch (error) {
        const message = error.name === 'TimeoutError' ? 'Le modèle met du temps à démarrer. Réessaie dans une minute.' : 'Impossible de joindre Ollama. Vérifie qu’il est ouvert sur cet ordinateur.';
        return send(res,502,{error:message});
      }
    }
    try {
      const upstream = await fetch('https://api.openai.com/v1/responses', {
        method:'POST', headers:{'Authorization':`Bearer ${apiKey}`,'Content-Type':'application/json'},
        body:JSON.stringify({model,instructions,input:[...history,{role:'user',content:`Student question: ${prompt}\n\nCurrent task summary (JSON): ${JSON.stringify(taskSummary)}`}],max_output_tokens:700})
      });
      const result = await upstream.json().catch(()=>({}));
      if (!upstream.ok) return send(res,502,{error:upstream.status===401?'The API key was rejected. Check .env and restart the app.':'The AI service could not answer. Check API access and try again.'});
      const reply = result.output_text || (result.output||[]).flatMap(x=>x.content||[]).filter(x=>x.type==='output_text').map(x=>x.text).join('\n');
      return reply ? send(res,200,{reply}) : send(res,502,{error:'The AI returned an empty answer. Try again.'});
    } catch { return send(res,502,{error:'Could not connect to the AI service. Check your internet connection.'}); }
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') return send(res,405,{error:'Method not allowed.'});
  const file = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
  if (!staticFiles.has(file)) return send(res,404,{error:'Not found.'});
  try {
    const content=fs.readFileSync(path.join(root,file));
    res.writeHead(200,{'Content-Type':mime[path.extname(file)],'X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer','Cache-Control':'no-store','Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; connect-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'"});
    res.end(req.method==='HEAD'?undefined:content);
  } catch { send(res,500,{error:'Could not read application file.'}); }
});
server.on('error',error=>{
  if(error.code==='EADDRINUSE'){
    const busyPort=port;
    port++;
    console.warn(`Port ${busyPort} is already in use; starting Student Planner at http://127.0.0.1:${port}`);
    server.listen(port,'127.0.0.1');
    return;
  }
  console.error('Student Planner server error:',error.message);
  process.exitCode=1;
});
server.listen(port,'127.0.0.1',()=>console.log(`Student Planner running at http://127.0.0.1:${port}`));
