export function limiter(max:number) {
  const clients = new Map<string, {until:number; count:number}>();
  return function allowed(request: Request) {
    const ip = (request.headers.get('x-vercel-forwarded-for') || request.headers.get('x-forwarded-for') || 'local').split(',')[0].trim().slice(0,64);
    const now = Date.now();
    const recent = clients.get(ip);
    if (recent && recent.until > now) return ++recent.count <= max;
    if (clients.size >= 4096) {
      for (const [key,entry] of clients) if (entry.until <= now) clients.delete(key);
      if (clients.size >= 4096) return false;
    }
    clients.set(ip,{until:now+60000,count:1});
    return true;
  };
}

export async function read(request: Request, maxBytes = 4096) {
  if (Number(request.headers.get('content-length')) > maxBytes) return;
  const reader = request.body?.getReader();
  if (!reader) return;
  const buffer = new Uint8Array(maxBytes);
  let offset = 0;
  while (true) {
    const {done,value} = await reader.read();
    if (done) break;
    if (offset+value.length > buffer.length) { await reader.cancel(); return; }
    buffer.set(value,offset);
    offset += value.length;
  }
  return JSON.parse(new TextDecoder().decode(buffer.subarray(0,offset)));
}
