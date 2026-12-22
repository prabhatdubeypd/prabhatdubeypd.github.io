/* One animation loop for the whole page. Smooth scrolling moves first, then the scroll position is read
   once, then everything draws from it: the page and its pictures always move in the same frame. */
const subscribers = new Set();
let driver = null;
let raf = 0;
export const view = { y: 0, vh: 0 };

const read = () => { view.y = window.scrollY; view.vh = window.innerHeight; };
const loop = (time) => {
  raf = requestAnimationFrame(loop);
  driver?.(time);
  read();
  subscribers.forEach((fn) => fn(time));
};
const wake = () => {
  if (raf || (!subscribers.size && !driver)) return;
  read();
  raf = requestAnimationFrame(loop);
};
const rest = () => { if (!subscribers.size && !driver) { cancelAnimationFrame(raf); raf = 0; } };

export function onFrame(fn) {
  subscribers.add(fn);
  wake();
  return () => { subscribers.delete(fn); rest(); };
}
/** The smooth scroller, always run before anything draws. */
export function setScroller(fn) {
  driver = fn;
  if (fn) wake(); else rest();
}

/* Where things sit on the page is measured once and remembered. Measuring on every frame, between
   style changes, makes the browser lay the page out again each time. */
let boxes = new WeakMap();
let watching = false;
const forget = () => { boxes = new WeakMap(); };
function watch() {
  watching = true;
  window.addEventListener("resize", forget);
  new ResizeObserver(forget).observe(document.body);
  setInterval(forget, 1000); // anything that moved without changing the page's height
}
/** Page position of an element that is not itself moved by a transform. `inner` is its first child's height. */
export function boxOf(el) {
  if (!watching) watch();
  let b = boxes.get(el);
  if (!b) {
    const r = el.getBoundingClientRect();
    b = { top: r.top + window.scrollY, height: r.height, inner: el.firstElementChild?.offsetHeight || 0 };
    boxes.set(el, b);
  }
  return b;
}
