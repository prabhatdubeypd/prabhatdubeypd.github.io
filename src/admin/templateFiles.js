import { db } from "./api";

/* A template file (.tpl) is one gzip file: the length of the header, the header as JSON
   ({ id, name, info, prompt, files: [{ p: path, t: type, n: bytes }] }) and then the files, one after another.
   The prompt lives in the database, the built site in a private bucket. Neither is part of the public site. */
export const VIEW = "/template-view/";
const CACHE = "template-view", BUCKET = "templates";

export async function unpack(blob) {
  const all = new Uint8Array(await new Response(blob.stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
  const n = new DataView(all.buffer).getUint32(0), head = JSON.parse(new TextDecoder().decode(all.subarray(4, 4 + n)));
  let at = 4 + n;
  const files = head.files.map((f) => ({ ...f, body: all.subarray(at, (at += f.n)) }));
  return { ...head, files };
}

export async function addTemplate(file) {
  const t = await unpack(file).catch(() => null);
  if (!t || !/^[a-z0-9-]{1,40}$/.test(t.id || "")) throw new Error(`${file.name} is not a template file.`);
  if (t.files.length) {
    const { error } = await db.storage.from(BUCKET).upload(`${t.id}.tpl`, file, { upsert: true, contentType: "application/gzip" });
    if (error) throw error;
  }
  const { error } = await db.from("templates").upsert({ id: t.id, name: t.name, info: t.info, prompt: t.prompt, bytes: t.files.length ? file.size : 0 });
  if (error) throw error;
  return t.name;
}

export async function removeTemplate(id) {
  const { error } = await db.from("templates").delete().eq("id", id);
  if (error) throw error;
  await db.storage.from(BUCKET).remove([`${id}.tpl`]);
}

/** Downloads a built site with the admin's login and makes it openable at /template-view/<id>/ in this browser only. */
export async function openTemplate(id) {
  if (!("serviceWorker" in navigator)) throw new Error("This browser cannot show the preview.");
  const reg = await navigator.serviceWorker.register(`${VIEW}sw.js`, { scope: VIEW }).catch(() => { throw new Error("this browser blocks it. Open the admin in Chrome or Edge."); });
  const cache = await caches.open(CACHE), done = `${VIEW}${id}/__done`;
  if (!(await cache.match(done))) {
    const { data, error } = await db.storage.from(BUCKET).download(`${id}.tpl`);
    if (error) throw error;
    const { files } = await unpack(data);
    await Promise.all(files.map((f) => cache.put(`${VIEW}${id}/${f.p}`, new Response(f.body, { headers: { "Content-Type": f.t } }))));
    await cache.put(done, new Response("1"));
  }
  const worker = reg.active || reg.waiting || reg.installing;
  if (worker.state !== "activated") await new Promise((ok) => worker.addEventListener("statechange", () => worker.state === "activated" && ok()));
  return `${VIEW}${id}/`;
}
// kept on this device until you sign out, so each one is downloaded only once (the free plan counts downloads)
export const forgetTemplates = () => globalThis.caches?.delete(CACHE).catch(() => {});
