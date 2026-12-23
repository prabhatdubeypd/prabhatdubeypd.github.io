/* Records the preview on screen into a video file, in the browser. Nothing is uploaded.
   The browser shares this very tab, the picture is cropped to the stage, painted on a canvas of the
   exact video size (with the closing card at the end) and written to a file with its sound. */

/** view: the window size the site is laid out in, before it is scaled up to the video size. */
export const SHAPES = [
  { id: "9:16", name: "Reel", note: "Instagram, WhatsApp status, Shorts", size: [1080, 1920], view: [432, 768] },
  { id: "4:5", name: "Portrait post", note: "Instagram and Facebook feed", size: [1080, 1350], view: [540, 675] },
  { id: "3:4", name: "Tall post", note: "Instagram grid", size: [1080, 1440], view: [540, 720] },
  { id: "1:1", name: "Square", note: "LinkedIn, Instagram", size: [1080, 1080], view: [720, 720] },
  { id: "4:3", name: "Classic screen", note: "Slides", size: [1440, 1080], view: [1152, 864] },
  { id: "16:9", name: "Wide", note: "YouTube, LinkedIn, website", size: [1920, 1080], view: [1440, 810] },
  { id: "21:9", name: "Cinema", note: "Banners", size: [2520, 1080], view: [1890, 810] },
];
export const CARD = 3; // seconds the closing card stays

const wait = (ms) => new Promise((r) => { setTimeout(r, ms); });
const frame = () => new Promise((r) => { requestAnimationFrame(r); });

const TYPES = {
  sound: ["video/mp4;codecs=avc1.640033,mp4a.40.2", "video/mp4;codecs=avc1.42E01E,mp4a.40.2", "video/webm;codecs=vp9,opus", "video/webm"],
  silent: ["video/mp4;codecs=avc1.640033", "video/mp4;codecs=avc1.42E01E", "video/webm;codecs=vp9", "video/webm"],
};
export const canFilm = () => typeof MediaRecorder !== "undefined" && !!navigator.mediaDevices?.getDisplayMedia && !!HTMLCanvasElement.prototype.captureStream;

/** Asks the browser for this tab. Must be called straight from a click.
    `sharp`: how many times larger than on screen the picture must be to fill the video. The browser then draws
    the tab that much finer. No more than needed, though: every extra pixel costs smoothness. */
export async function shareTab({ fps, sound, cursor, sharp }) {
  const k = Math.min(2, Math.max(window.devicePixelRatio, sharp));
  const stream = await navigator.mediaDevices.getDisplayMedia({
    video: { displaySurface: "browser", frameRate: { ideal: fps }, width: { ideal: Math.ceil(window.innerWidth * k) }, height: { ideal: Math.ceil(window.innerHeight * k) }, cursor: cursor ? "always" : "never" },
    audio: sound ? { suppressLocalAudioPlayback: false } : false,
    preferCurrentTab: true, selfBrowserSurface: "include", surfaceSwitching: "exclude", systemAudio: "exclude",
  });
  const track = stream.getVideoTracks()[0];
  if (track.getSettings().displaySurface !== "browser") {
    stream.getTracks().forEach((t) => t.stop());
    throw new Error("Choose this tab in the browser's window, not a whole screen or another app.");
  }
  return stream;
}

/** Limits the shared picture to one element, for as long as it is shared. Returns false when the browser cannot. */
export async function cropTo(track, el) {
  if (!window.CropTarget || !track.cropTo) return false;
  const target = await window.CropTarget.fromElement(el);
  try { await track.cropTo(target); } catch { throw new Error("That was a different tab. Start again and choose this one."); }
  return true;
}

/** The closing card: name, website and one line on the design's own colours. */
function drawCard(ctx, W, H, k, { name, site, line, colours }) {
  const [back, ink, mark] = colours;
  const u = Math.min(W, H) / 100;
  const ease = 1 - (1 - Math.min(1, k * 1.8)) ** 3;
  ctx.globalAlpha = Math.min(1, k * 4);
  ctx.fillStyle = back;
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const fit = (text, size, weight) => {
    const font = (s) => `${weight} ${s}px "Red Hat Display", "Nirmala UI", system-ui, sans-serif`;
    ctx.font = font(size);
    const wide = ctx.measureText(text).width;
    if (wide > W * 0.84) ctx.font = font((size * W * 0.84) / wide);
  };
  const y = H / 2 + (1 - ease) * u * 5;
  ctx.globalAlpha *= ease;
  ctx.fillStyle = mark;
  ctx.fillRect(W / 2 - u * 9 * ease, y - u * 14, u * 18 * ease, u * 0.9);
  ctx.fillStyle = ink;
  fit(name, u * 10, 700);
  ctx.fillText(name, W / 2, y - u * 3);
  fit(site, u * 5.2, 600);
  ctx.fillText(site, W / 2, y + u * 7);
  if (line) { ctx.globalAlpha *= 0.75; fit(line, u * 3.8, 500); ctx.fillText(line, W / 2, y + u * 14.5); }
  ctx.globalAlpha = 1;
}

/** A recorder for one video. `finish()` plays the closing card and gives back the file. */
export async function openFilm({ stream, stage, cropped, size: [W, H], fps, mic, card }) {
  const track = stream.getVideoTracks()[0];
  const video = Object.assign(document.createElement("video"), { muted: true, playsInline: true, srcObject: new MediaStream([track]) });
  await video.play();
  const canvas = Object.assign(document.createElement("canvas"), { width: W, height: H });
  const ctx = canvas.getContext("2d", { alpha: false });
  ctx.imageSmoothingQuality = "high";

  let cardAt = 0;
  let raf = 0;
  let next = 0;
  const paint = (now) => {
    raf = requestAnimationFrame(paint);
    if (now < next - 4) return; // the screen may run faster than the film
    next = Math.max(now, next + 1000 / fps);
    let sx = 0;
    let sy = 0;
    let sw = video.videoWidth;
    let sh = video.videoHeight;
    if (!sw) return;
    if (!cropped) {
      const r = stage.getBoundingClientRect();
      const k = sw / window.innerWidth;
      [sx, sy, sw, sh] = [r.left * k, r.top * k, r.width * k, r.height * k];
    } else {
      // whole pixels can leave the crop a hair off the shape: trim it rather than stretch it
      const want = W / H;
      if (sw / sh > want) { const w = sh * want; sx = (sw - w) / 2; sw = w; } else { const h = sw / want; sy = (sh - h) / 2; sh = h; }
    }
    ctx.drawImage(video, sx, sy, sw, sh, 0, 0, W, H);
    if (cardAt) drawCard(ctx, W, H, (now - cardAt) / 1000, card);
  };
  raf = requestAnimationFrame(paint);

  const out = canvas.captureStream(fps);
  const voices = [mic, stream].filter((s) => s?.getAudioTracks().length);
  let audio = null;
  if (voices.length) {
    audio = new AudioContext();
    const mix = audio.createMediaStreamDestination();
    voices.forEach((s) => audio.createMediaStreamSource(new MediaStream(s.getAudioTracks())).connect(mix));
    out.addTrack(mix.stream.getAudioTracks()[0]);
  }
  const type = TYPES[audio ? "sound" : "silent"].find((t) => MediaRecorder.isTypeSupported(t));
  const rec = new MediaRecorder(out, { mimeType: type, videoBitsPerSecond: Math.round((W * H * fps) / 5.2), audioBitsPerSecond: 160000 });
  const parts = [];
  rec.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
  let broke = null;
  const ended = new Promise((r) => { rec.onstop = r; rec.onerror = (e) => { broke = e.error || new Error("The browser stopped the recording."); r(); }; });
  const close = () => {
    cancelAnimationFrame(raf);
    video.srcObject = null;
    out.getTracks().forEach((t) => t.stop());
    audio?.close();
  };
  return {
    start: () => rec.start(1000),
    pause: () => { if (rec.state === "recording") rec.pause(); },
    resume: () => { if (rec.state === "paused") rec.resume(); },
    cancel: () => { if (rec.state !== "inactive") rec.stop(); close(); },
    finish: async () => {
      if (rec.state === "paused") rec.resume();
      if (card) { cardAt = performance.now(); await wait(CARD * 1000); }
      if (rec.state !== "inactive") rec.stop();
      await ended;
      close();
      if (broke) throw broke;
      const kind = type.split(";")[0];
      return { blob: new Blob(parts, { type: kind }), ext: kind.split("/")[1] };
    },
  };
}

/* ---------- the site inside the stage ---------- */

const HIDE = `[data-skin="fab"],[data-skin="note"],[data-float],.dr-back,[data-hire-modal]{display:none!important}`;
const BARE = "*{scrollbar-width:none!important}*::-webkit-scrollbar{display:none!important}";

export function dress(win, hide) {
  const s = win.document.createElement("style");
  s.textContent = BARE + (hide ? HIDE : "");
  win.document.head.append(s);
}

const depthOf = (win) => Math.max(0, win.document.documentElement.scrollHeight - win.innerHeight);
const jump = (win, top) => win.scrollTo({ top, behavior: "instant" });

/** Waits until the design has drawn itself and is long enough to scroll. */
export async function settled(win, stopped) {
  for (let i = 0; i < 100 && !stopped(); i++) {
    if (win.document.getElementById("projects") && depthOf(win) > win.innerHeight * 0.5) break;
    await wait(150);
  }
  await wait(500);
}

/** Runs down the page once, unrecorded, so every picture has arrived before the take. */
export async function warmUp(win, stopped) {
  for (let y = 0, i = 0; y < depthOf(win) && i < 60 && !stopped(); y += Math.max(win.innerHeight * 0.8, depthOf(win) / 45), i++) {
    jump(win, y);
    await wait(110);
  }
  const waiting = () => [...win.document.images].some((p) => p.currentSrc && !p.complete);
  for (let i = 0; i < 30 && waiting() && !stopped(); i++) await wait(100);
}

const HOLD = 1.2; // seconds on the first screen before it moves
const SHOW = 5; // seconds a project stays open

/** Glides from top to bottom in `secs`. The page may grow meanwhile, so the speed is worked out again on every frame. */
export async function glide(win, { secs, project, post, tick, stopped, paused }) {
  jump(win, 0);
  let y = 0;
  let speed = 0;
  let done = 0; // seconds of film so far; time spent paused does not count
  let last = await frame();
  let visit = project ? "todo" : "no";
  let until = 0;
  while (!stopped()) {
    const now = await frame();
    const real = (now - last) / 1000;
    const dt = real > 1 ? 0.05 : real; // more than a second means the tab was away
    last = now;
    if (paused()) continue;
    done += dt;
    tick(done);
    if (done >= secs) break;
    if (visit === "open") {
      if (done < until) continue;
      win.dispatchEvent(new win.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
      visit = "no";
      y = win.scrollY;
    }
    if (done < HOLD) continue;
    const left = depthOf(win) - y;
    // time still set aside for the project window does not belong to the scrolling
    const rest = Math.max(0.25, secs - done - 0.6 - (visit === "todo" ? SHOW : 0));
    speed += (left / rest - speed) * Math.min(1, dt * 2.5);
    y = Math.min(depthOf(win), y + Math.max(0, speed) * dt);
    jump(win, y);
    if (visit === "todo") {
      const box = win.document.getElementById("projects")?.getBoundingClientRect();
      if (box && box.top < -win.innerHeight * 0.12) {
        post({ kg: "open", event: "open-book", detail: project });
        visit = "open";
        speed = 0;
        until = done + SHOW;
      }
    }
  }
}
