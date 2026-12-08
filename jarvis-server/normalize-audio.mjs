// Production candidate: decode untrusted accepted containers inside a restricted worker.
// Requires a patched FFmpeg binary and process-level resource isolation.
import {spawn} from 'node:child_process';

const demuxer = Object.freeze({'audio/webm':'matroska', 'audio/ogg':'ogg', 'audio/mp4':'mov'});
const rate = 16000;
const maxSamples = rate * 10.5;
const maxBytes = maxSamples * 2;
const invalid = () => Object.assign(new Error('invalid_audio'),{code:'invalid_audio'});

function wav(pcm) {
  const header = Buffer.alloc(44);
  header.write('RIFF',0);
  header.writeUInt32LE(pcm.length + 36,4);
  header.write('WAVEfmt ',8);
  header.writeUInt32LE(16,16);
  header.writeUInt16LE(1,20);
  header.writeUInt16LE(1,22);
  header.writeUInt32LE(rate,24);
  header.writeUInt32LE(rate*2,28);
  header.writeUInt16LE(2,32);
  header.writeUInt16LE(16,34);
  header.write('data',36);
  header.writeUInt32LE(pcm.length,40);
  return Buffer.concat([header,pcm]);
}

export function normalizeAudio(bytes,mime) {
  if (!Buffer.isBuffer(bytes) || !bytes.length || bytes.length > 256*1024 ||
      !Object.hasOwn(demuxer,mime)) return Promise.reject(invalid());
  return new Promise((resolve,reject) => {
    const child = spawn('ffmpeg', [
      '-hide_banner','-loglevel','error','-nostdin','-max_alloc','16777216',
      '-threads','1','-protocol_whitelist','pipe','-f',demuxer[mime],'-i','pipe:0',
      '-map','0:a:0','-vn','-sn','-dn','-map_metadata','-1','-t','11','-ac','1','-ar',String(rate),
      '-f','s16le','pipe:1',
    ], {stdio:['pipe','pipe','ignore'],windowsHide:true,env:{PATH:process.env.PATH,LANG:'C'}});
    const chunks=[];
    let count=0, done=false;
    const timer = setTimeout(() => fail(),4500);
    function fail() {
      if (done) return;
      done=true; clearTimeout(timer);
      child.kill('SIGKILL');
      reject(invalid());
    }
    child.once('error',fail);
    child.stdin.on('error',fail);
    child.stdout.on('data', chunk => {
      if (done) return;
      count += chunk.length;
      if (count > maxBytes) { fail(); return; }
      chunks.push(chunk);
    });
    child.once('close',code => {
      if (done) return;
      if (code !== 0 || count < rate/5 || count%2) { fail(); return; }
      done=true; clearTimeout(timer);
      resolve(wav(Buffer.concat(chunks,count)));
    });
    child.stdin.end(bytes);
  });
}
