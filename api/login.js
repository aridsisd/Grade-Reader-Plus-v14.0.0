// api/login.js (ESM)
function allow(res){
  res.setHeader('Access-Control-Allow-Origin','*');
  res.setHeader('Access-Control-Allow-Headers','Content-Type, Authorization');
}
function tokenFor(username, secret, days=7){
  const exp = Date.now() + days*24*60*60*1000;
  const payload = Buffer.from(`${username}.${exp}`).toString('base64url');
  const sig = (await import('crypto')).default.createHmac('sha256', secret).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}
export default async function handler(req, res){
  allow(res);
  if(req.method === 'OPTIONS') return res.status(200).end();
  if(req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  try{
    const body = typeof req.body === 'string' ? JSON.parse(req.body||'{}') : (req.body || {});
    const { username, password } = body;
    const USERS = process.env.AUTH_USERS ? JSON.parse(process.env.AUTH_USERS) : { "student":"password123" };
    if(!username || !password) return res.status(400).json({ error: 'Missing username or password' });
    if(USERS[username] !== password) return res.status(401).json({ error: 'Invalid credentials' });
    const secret = process.env.TOKEN_SECRET || 'dev-secret';
    const token = tokenFor(username, secret, 7);
    res.status(200).json({ token, user: { username } });
  }catch(e){ res.status(500).json({ error: String(e) }); }
}