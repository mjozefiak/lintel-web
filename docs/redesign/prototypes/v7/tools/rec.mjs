// Screencast recorder: CDP Page.startScreencast JPEG frames -> constant-fps VP8 webm via Playwright's bundled ffmpeg.
// Used because recordVideo produced empty output on this machine (Playwright 1.65, system Chrome and chromium-1200).
import { spawn } from 'child_process';
import os from 'os';
export const FFMPEG = os.homedir() + '/Library/Caches/ms-playwright/ffmpeg-1013/ffmpeg-mac';
export async function startRec(page, { width, height, fps = 25 }) {
  const cdp = await page.context().newCDPSession(page);
  const frames = []; // {t, buf}
  cdp.on('Page.screencastFrame', async (f) => {
    frames.push({ t: f.metadata.timestamp, buf: Buffer.from(f.data, 'base64') });
    try { await cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }); } catch {}
  });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 80, maxWidth: width, maxHeight: height, everyNthFrame: 1 });
  return {
    async stop(out) {
      await cdp.send('Page.stopScreencast');
      await new Promise(r => setTimeout(r, 200));
      if (!frames.length) throw new Error('no frames');
      const t0 = frames[0].t, tEnd = frames[frames.length - 1].t + 0.5;
      const n = Math.ceil((tEnd - t0) * fps);
      const ff = spawn(FFMPEG, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(fps), '-i', 'pipe:0',
        '-vf', `scale=${width}:${height}:force_original_aspect_ratio=decrease,pad=${width}:${height}:(ow-iw)/2:(oh-ih)/2`,
        '-c:v', 'libvpx', '-b:v', '0', '-crf', '12', '-qmin', '0', '-qmax', '40', '-deadline', 'realtime', '-cpu-used', '8', out]);
      let err = ''; ff.stderr.on('data', d => err += d);
      let j = 0;
      for (let i = 0; i < n; i++) {
        const t = t0 + i / fps;
        while (j + 1 < frames.length && frames[j + 1].t <= t) j++;
        if (!ff.stdin.write(frames[j].buf)) await new Promise(r => ff.stdin.once('drain', r));
      }
      ff.stdin.end();
      const code = await new Promise(r => ff.on('close', r));
      if (code !== 0) throw new Error('ffmpeg failed: ' + err);
      return { frames: frames.length, seconds: (tEnd - t0), outFrames: n };
    }
  };
}
