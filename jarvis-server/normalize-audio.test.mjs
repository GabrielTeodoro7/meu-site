import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { normalizeAudio } from './normalize-audio.mjs';

function tone(duration) {
  const fixture=spawnSync('ffmpeg',['-hide_banner','-loglevel','error','-f','lavfi','-i',
    'sine=frequency=440:duration='+duration,'-c:a','libopus','-b:a','24k','-f','ogg','pipe:1']);
  assert.equal(fixture.status,0);
  return fixture.stdout;
}
const ffmpegMissing=spawnSync('ffmpeg',['-version']).status!==0;
test('accepted audio is canonical mono PCM WAV and does not keep input metadata',{skip:ffmpegMissing},async()=>{
  const result=await normalizeAudio(tone(1),'audio/ogg');
  assert.equal(result.subarray(0,4).toString(),'RIFF');
  assert.equal(result.readUInt32LE(24),16000);
  assert.equal(result.readUInt32LE(40),32000);
  assert.equal(result.length,32044);
});
test('cannot transcribe long compressed audio solely by staying below the byte cap',{skip:ffmpegMissing},async()=>{
  const fixture=tone(13);
  assert(fixture.length<256*1024);
  await assert.rejects(normalizeAudio(fixture,'audio/ogg'),/invalid_audio/);
});
test('unrecognized container types fail before the decoder',async()=>{
  await assert.rejects(normalizeAudio(Buffer.from('xyz'),'text/plain'),/invalid_audio/);
});
