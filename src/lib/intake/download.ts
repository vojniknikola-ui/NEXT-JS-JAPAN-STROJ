import dns from 'node:dns';
import http from 'node:http';
import https from 'node:https';
import { BlockList, isIP } from 'node:net';
import type { LookupFunction } from 'node:net';
import type { Readable } from 'node:stream';
import zlib from 'node:zlib';

// Addresses come from search results and pasted links, so the server must not reach its own network through them.
const internal = new BlockList();
for (const [net, bits] of [['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12],
  ['192.0.0.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['224.0.0.0', 3]] as const) internal.addSubnet(net, bits, 'ipv4');
for (const [net, bits] of [['::', 128], ['::1', 128], ['64:ff9b::', 96], ['2002::', 16], ['fc00::', 7], ['fe80::', 10], ['ff00::', 8]] as const)
  internal.addSubnet(net, bits, 'ipv6');
export const isInternal = (address: string) => {
  const family = isIP(address);
  return !family || internal.check(address, family === 6 ? 'ipv6' : 'ipv4');
};

// The check runs on the address the socket connects to, so a name cannot change its answer in between.
const lookup: LookupFunction = (host, options, done) => {
  dns.lookup(host, { ...options, all: true }, (error, found) => {
    if (error) return done(error, '', 4);
    const open = found.filter(entry => !isInternal(entry.address));
    if (!open.length) return done(new Error('Address is not public'), '', 4);
    if (options.all) done(null, open);
    else done(null, open[0].address, open[0].family);
  });
};

export type Download = { url: string; type: string; body: Buffer };

export async function download(address: string, signal: AbortSignal, maxBytes = 8_000_000, hops = 3): Promise<Download> {
  const url = new URL(address);
  if (!/^https?:$/.test(url.protocol) || (url.port && !['80', '443'].includes(url.port)) || url.username) throw new Error('Address is not allowed');
  const host = url.hostname.replace(/^\[|\]$/g, '');
  if (isIP(host) && isInternal(host)) throw new Error('Address is not public');
  const answer = await new Promise<Download | string>((resolve, reject) => {
    const request = (url.protocol === 'https:' ? https : http).get(url, {
      lookup, signal, headers: { 'User-Agent': 'Mozilla/5.0 (compatible)', Accept: 'text/html,image/*;q=0.9,*/*;q=0.5', 'Accept-Encoding': 'gzip, br' },
    }, response => {
      const { statusCode = 0, headers } = response;
      if (statusCode >= 300 && statusCode < 400 && headers.location) { response.destroy(); return resolve(new URL(headers.location, url).toString()); }
      if (statusCode !== 200) { response.destroy(); return reject(new Error(`Status ${statusCode}`)); }
      const encoding = headers['content-encoding'];
      const body: Readable = encoding === 'gzip' ? response.pipe(zlib.createGunzip()) : encoding === 'br' ? response.pipe(zlib.createBrotliDecompress()) : response;
      const chunks: Buffer[] = [];
      let size = 0;
      body.on('data', (chunk: Buffer) => {
        size += chunk.length;
        if (size > maxBytes) { reject(new Error('File is too large')); request.destroy(); } else chunks.push(chunk);
      });
      body.on('end', () => resolve({ url: url.toString(), type: String(headers['content-type'] ?? ''), body: Buffer.concat(chunks) }));
      body.on('error', reject);
      response.on('error', reject);
    });
    request.on('error', reject);
  });
  if (typeof answer !== 'string') return answer;
  if (!hops) throw new Error('Too many redirects');
  return download(answer, signal, maxBytes, hops - 1);
}
