// api/scrape.js (ESM)
import * as cheerio from 'cheerio';
async function hmac(payload, secret){
  const crypto = (await import('crypto')).default;
  return crypto.createHmac('sha256', secret).update(payload).digest('base64url');
}
function allow(res){
  res.setHeader('Access-Control-Allow-Origin','*');
  res.setHeader('Access-Control-Allow-Headers','Content-Type, Authorization');
}
async function verify(token, secret){
  if(!token) return false;
  const parts = token.split('.'); if(parts.length!==2) return false;
  const [payload, sig] = parts;
  const expSig = await hmac(payload, secret);
  if(sig !== expSig) return false;
  const raw = Buffer.from(payload, 'base64url').toString('utf8');
  const [username, exp] = raw.split('.');
  if(!username || !exp) return false;
  if(Date.now() > Number(exp)) return false;
  return { username };
}
export default async function handler(req,res){
  allow(res);
  if(req.method === 'OPTIONS') return res.status(200).end();
  if(req.method !== 'POST') return res.status(405).json({ error:'POST only' });
  const auth = req.headers['authorization'] || '';
  const m = auth.match(/^Bearer (.+)$/);
  const secret = process.env.TOKEN_SECRET || 'dev-secret';
  const ok = m && await verify(m[1], secret);
  if(!ok) return res.status(401).json({ error:'Unauthorized' });
  try{
    const body = typeof req.body === 'string' ? JSON.parse(req.body||'{}') : (req.body || {});
    const { url } = body;
    if(!url) return res.status(400).json({ error:'Missing url' });
    const resp = await fetch(url, { headers: { 'user-agent':'Mozilla/5.0' } });
    const html = await resp.text();
    if(!resp.ok) return res.status(resp.status).send(html);
    const $ = cheerio.load(html);
    const rows = [];
    $('table').each((i,tbl)=>{
      const headers = $(tbl).find('th').map((_,th)=>$(th).text().trim().toLowerCase()).get();
      if(headers.join('|').includes('course') && (headers.join('|').includes('teacher') || headers.join('|').includes('instructor'))){
        $(tbl).find('tr').each((_,tr)=>{
          const cells = $(tr).find('td').map((__,td)=>$(td).text().trim()).get();
          if(cells.length>=2){
            const course = cells[0] || '';
            const teacher = cells[1] || '';
            const pctCell = cells.find(c => /%/.test(c)) || '';
            const percent = pctCell ? Number(pctCell.replace('%','').trim()) : undefined;
            const letter = cells.find(c => /^[A-F][+-]?$/.test(c)) || '';
            if(course) rows.push({ course, teacher, percent, letter });
          }
        });
      }
    });
    const out = []; const seen = new Set();
    for(const r of rows){ const k=(r.course||'').toLowerCase(); if(!k||seen.has(k)) continue; seen.add(k); out.push(r); if(out.length>=9) break; }
    res.status(200).json({ gradebook: out });
  }catch(e){ res.status(500).json({ error:String(e) }); }
}
