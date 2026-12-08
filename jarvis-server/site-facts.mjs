// Only the GT's published files are eligible. Never fetch or follow URLs from them.
import {open} from 'node:fs/promises';
import {constants} from 'node:fs';

const root = new URL('../',import.meta.url);
const allowedChannels = Object.freeze({
  tiktok:'tiktok.com', youtube:'youtube.com', kick:'kick.com', twitch:'twitch.tv', instagram:'instagram.com',
});
const formatTime = new Intl.DateTimeFormat('pt-BR',{
  timeZone:'America/Sao_Paulo', dateStyle:'short', timeStyle:'short',
});
const clip = value => typeof value === 'string' ? value.replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,100) : '';
const capBytes = 96 * 1024;

async function readPublic(name) {
  const file = await open(new URL(name,root),constants.O_RDONLY | (constants.O_NOFOLLOW || 0));
  try {
    const stat = await file.stat();
    if (!stat.isFile() || stat.size > capBytes) throw new Error('invalid_public_data');
    const buf = Buffer.alloc(capBytes + 1);
    let total = 0;
    while (total < buf.length) {
      const {bytesRead} = await file.read(buf,total,buf.length-total,total);
      if (bytesRead === 0) break;
      total += bytesRead;
    }
    if (total > capBytes) throw new Error('invalid_public_data');
    return JSON.parse(buf.subarray(0,total).toString('utf8'));
  } finally { await file.close(); }
}

export function summarizePublicFacts(config, posts, now = Date.now()) {
  const channels = [];
  for (const [name,domain] of Object.entries(allowedChannels)) {
    const raw = config?.channels?.[name];
    if (typeof raw !== 'string' || raw.length > 200) continue;
    try {
      const parsed = new URL(raw);
      if (parsed.protocol === 'https:' && !parsed.username && !parsed.password &&
          [domain,'www.'+domain].includes(parsed.hostname)) channels.push(name);
    } catch {}
  }
  const raw = config?.nextLive?.date;
  const announced = typeof raw === 'string' && raw.length < 40 &&
    /(?:Z|[+-]\d{2}:\d{2})$/i.test(raw) ? Date.parse(raw) : NaN;
  const schedule = !config ? {status:'unavailable'} : !Number.isFinite(announced)
    ? {status:'not_announced'} : announced <= now ? {status:'previous_time_passed'} :
    {status:'announced', timeBrasilia:formatTime.format(announced), title:clip(config.nextLive.title)};
  const clipTitles = Array.isArray(config?.videos) ? config.videos.slice(0,10).map(item => clip(item?.title)).filter(Boolean).slice(0,3) : [];
  const postTitles = Array.isArray(posts) ? posts.slice(0,10).map(item => clip(item?.title)).filter(Boolean).slice(0,3) : [];
  return {
    schedule, channels,
    clipCount:Array.isArray(config?.videos) ? config.videos.length : null,
    recentClipTitles:clipTitles, recentResenhaTitles:postTitles,
  };
}

export async function getPublicFacts() {
  const [config,posts] = await Promise.allSettled([readPublic('creator.json'),readPublic('posts.json')]);
  return summarizePublicFacts(
    config.status === 'fulfilled' && config.value && typeof config.value === 'object' && !Array.isArray(config.value) ? config.value : null,
    posts.status === 'fulfilled' ? posts.value : null,
  );
}
