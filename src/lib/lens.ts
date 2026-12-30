import { animate } from "motion/react";

/** How far the glass bends what is behind it, and how wide the rim is where it does, in pixels. */
const BEND = 90;
const RIM = 20;
/** The blur in pixels without the bend, as in globals.css, and with it. */
const [FROST, CLEAR] = [12, 5];
const SVG = "http://www.w3.org/2000/svg";

let defs: SVGSVGElement | undefined;
let count = 0;

/**
 * A picture of how far each pixel of the glass looks sideways, for an SVG filter: not at all in the
 * middle, and more and more towards the rim. Red is across and green is down, with 128 for none.
 */
function drawBend(w: number, h: number, r: number) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const draw = canvas.getContext("2d")!;
  const image = draw.createImageData(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const px = x + 0.5 - w / 2;
      const py = y + 0.5 - h / 2;
      // From the centre of the nearest corner, or below 0 beside the straight edges.
      const qx = Math.abs(px) - (w / 2 - r);
      const qy = Math.abs(py) - (h / 2 - r);
      const cx = Math.max(qx, 0);
      const cy = Math.max(qy, 0);
      const out = Math.hypot(cx, cy);
      const depth = r - out - Math.min(Math.max(qx, qy), 0);
      const bend = Math.max(0, 1 - Math.max(0, depth) / RIM) ** 3 * 127;
      const [nx, ny] = out ? [cx / out, cy / out] : qx > qy ? [1, 0] : [0, 1];
      image.data.set([128 - Math.sign(px) * nx * bend, 128 - Math.sign(py) * ny * bend, 128, 255], (y * w + x) * 4);
    }
  }
  draw.putImageData(image, 0, 0);
  return canvas.toDataURL();
}

/**
 * A ref for a `.glass` element that also bends what is behind its rim. The bend is made for one
 * size, so it is left out while the size changes. Only Chromium can do this to a backdrop, and
 * phones are spared the work: elsewhere the glass is blurred with the same bright rim.
 */
export function lens(el: HTMLElement | null) {
  if (!el || !("userAgentData" in navigator) || !window.matchMedia("(min-width: 1024px)").matches) return;
  if (!defs) {
    defs = document.createElementNS(SVG, "svg");
    defs.setAttribute("aria-hidden", "true");
    defs.style.cssText = "position:absolute;width:0;height:0";
    document.body.append(defs);
  }
  const filter = document.createElementNS(SVG, "filter");
  filter.id = `lens-${count++}`;
  filter.setAttribute("filterUnits", "userSpaceOnUse");
  filter.setAttribute("color-interpolation-filters", "sRGB");
  defs.append(filter);

  let wait: ReturnType<typeof setTimeout>;
  let made = "";
  let gone = false;
  let bending: ReturnType<typeof animate> | undefined;
  /** From 0, where it looks just like the glass without it, to 1. */
  const bend = (by: number) => {
    filter.querySelector("feDisplacementMap")?.setAttribute("scale", `${BEND * by}`);
    el.style.setProperty("--frost", `${FROST + (CLEAR - FROST) * by}px`);
  };
  const make = async () => {
    const [w, h] = [el.offsetWidth, el.offsetHeight];
    if (!w || h > 100) return; // the open music card is solid
    const r = Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, w / 2, h / 2);
    const size = `${w} ${h} ${r}`;
    if (size !== made) {
      const map = new Image();
      map.src = drawBend(w, h, r);
      await map.decode();
      if (gone || el.offsetWidth !== w || el.offsetHeight !== h) return;
      made = size;
      const area = `x="0" y="0" width="${w}" height="${h}"`;
      for (const [name, value] of [["x", 0], ["y", 0], ["width", w], ["height", h]] as const)
        filter.setAttribute(name, `${value}`);
      filter.innerHTML = `<feImage href="${map.src}" ${area} result="bend"/><feDisplacementMap in="SourceGraphic" in2="bend" scale="0" xChannelSelector="R" yChannelSelector="G"/>`;
    }
    bend(0);
    el.style.setProperty("--lens", `url(#${filter.id})`);
    bending = animate(0, 1, { duration: 0.45, ease: "easeInOut", onUpdate: bend });
  };
  const watch = new ResizeObserver(() => {
    bending?.stop();
    el.style.removeProperty("--lens");
    clearTimeout(wait);
    wait = setTimeout(make, 160);
  });
  watch.observe(el);
  return () => {
    gone = true;
    watch.disconnect();
    clearTimeout(wait);
    bending?.stop();
    filter.remove();
  };
}
