/* Liquid glass cursor
   Change these:
   LENS_SIZE   — lens diameter in pixels (medium = 120)
   DISTORTION  — bend / magnify strength (0 = none, 46 = medium, 80 = strong)
   data-cursor — optional script attribute: "home" | "about" | "skills" | "work" | "contact"
*/
(() => {
  const LENS_SIZE = 120;
  const DISTORTION = 46;
  const LAG = 0.16;
  const EFFECT_LAG = 0.14;

  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!finePointer || reduceMotion) return;

  const currentScript = document.currentScript;
  const mode = (
    (currentScript && currentScript.dataset.cursor) ||
    document.body.dataset.cursor ||
    "base"
  ).toLowerCase();

  const style = document.createElement("style");
  style.textContent = `
    .glass-cursor-svg {
      position: fixed;
      top: 0;
      left: 0;
      width: 0;
      height: 0;
      overflow: hidden;
      pointer-events: none;
    }
    .glass-lens {
      position: fixed;
      left: 0;
      top: 0;
      width: var(--lens);
      height: var(--lens);
      border-radius: 50%;
      pointer-events: none;
      z-index: 10000;
      opacity: 0;
      overflow: hidden;
      will-change: transform, opacity;
      transition: opacity 0.22s ease, box-shadow 0.28s ease;
    }
    .glass-lens.is-on { opacity: 1; }
    .glass-lens.is-fallback {
      background: radial-gradient(circle at 35% 30%, rgba(255,255,255,.55), rgba(255,255,255,.16) 46%, rgba(255,255,255,.08) 72%);
      -webkit-backdrop-filter: blur(8px) saturate(1.15);
      backdrop-filter: blur(8px) saturate(1.15);
      box-shadow: inset 0 0 0 1px rgba(255,255,255,.7), 0 10px 28px rgba(0,0,0,.08);
    }
    .glass-lens.is-dark.is-fallback {
      background: radial-gradient(circle at 35% 30%, rgba(255,255,255,.24), rgba(255,255,255,.06) 50%, rgba(255,255,255,.03) 76%);
      box-shadow: inset 0 0 0 1px rgba(255,255,255,.35), 0 10px 28px rgba(0,0,0,.35);
    }
    .glass-lens::before {
      content: "";
      position: absolute;
      inset: 0;
      border-radius: inherit;
      padding: 2px;
      background: conic-gradient(
        from 80deg,
        rgba(255, 70, 70, .8),
        rgba(255, 210, 70, .8),
        rgba(70, 210, 140, .75),
        rgba(70, 160, 255, .8),
        rgba(180, 90, 255, .75),
        rgba(255, 70, 70, .8)
      );
      -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
      -webkit-mask-composite: xor;
      mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
      mask-composite: exclude;
      opacity: .55;
      transition: opacity 0.28s ease;
      will-change: transform, opacity;
      animation: glassRimSpin 4s linear infinite;
      animation-play-state: paused;
    }
    .glass-lens.is-distort::after {
      content: "";
      position: absolute;
      inset: 0;
      border-radius: inherit;
      background:
        radial-gradient(circle at 32% 28%, rgba(255,255,255,.5), rgba(255,255,255,0) 34%),
        radial-gradient(circle at 72% 80%, rgba(255,255,255,.14), rgba(255,255,255,0) 42%);
      box-shadow: inset 0 0 0 1px rgba(255,255,255,.55), inset 0 -10px 18px rgba(0,0,0,.05);
      transition: box-shadow 0.28s ease, background 0.28s ease;
    }
    .glass-lens.is-dark.is-distort::after {
      background:
        radial-gradient(circle at 32% 28%, rgba(255,255,255,.28), rgba(255,255,255,0) 36%),
        radial-gradient(circle at 72% 80%, rgba(255,255,255,.08), rgba(255,255,255,0) 42%);
      box-shadow: inset 0 0 0 1px rgba(255,255,255,.32), inset 0 -10px 18px rgba(0,0,0,.22);
    }
    .glass-lens.is-skill-hover::before {
      opacity: .85;
    }
    .glass-lens.is-skill-hover.is-distort::after {
      box-shadow: inset 0 0 0 1.4px rgba(255,255,255,.78), inset 0 -12px 22px rgba(0,0,0,.08);
    }
    .glass-lens.is-skill-hover {
      box-shadow: 0 14px 36px rgba(0,0,0,.14);
    }
    .glass-lens.is-work-hover::before {
      opacity: .92;
      animation-play-state: running;
    }
    .glass-lens.is-work-hover.is-distort::after {
      box-shadow: inset 0 0 0 1.6px rgba(255,255,255,.85), inset 0 -14px 24px rgba(0,0,0,.09);
    }
    .glass-lens.is-work-hover {
      box-shadow: 0 16px 40px rgba(0,0,0,.16);
    }
    .glass-lens.is-work-soft::before {
      opacity: .72;
    }
    @keyframes glassRimSpin {
      from { transform: rotate(0deg); }
      to { transform: rotate(360deg); }
    }
    @media (prefers-reduced-motion: reduce), (hover: none), (pointer: coarse) {
      .glass-lens { display: none !important; }
    }
  `;
  document.head.appendChild(style);

  const mapUrl = buildDisplacementMap(128);
  const svgNS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(svgNS, "svg");
  svg.setAttribute("class", "glass-cursor-svg");
  svg.setAttribute("aria-hidden", "true");

  const filter = document.createElementNS(svgNS, "filter");
  filter.setAttribute("id", "glass-lens-filter");
  filter.setAttribute("color-interpolation-filters", "sRGB");
  filter.setAttribute("filterUnits", "objectBoundingBox");
  filter.setAttribute("primitiveUnits", "userSpaceOnUse");
  filter.setAttribute("x", "-25%");
  filter.setAttribute("y", "-25%");
  filter.setAttribute("width", "150%");
  filter.setAttribute("height", "150%");

  const feImage = document.createElementNS(svgNS, "feImage");
  feImage.setAttribute("href", mapUrl);
  feImage.setAttributeNS("http://www.w3.org/1999/xlink", "href", mapUrl);
  feImage.setAttribute("x", "0");
  feImage.setAttribute("y", "0");
  feImage.setAttribute("width", String(LENS_SIZE));
  feImage.setAttribute("height", String(LENS_SIZE));
  feImage.setAttribute("preserveAspectRatio", "none");
  feImage.setAttribute("result", "map");

  const disp = document.createElementNS(svgNS, "feDisplacementMap");
  disp.setAttribute("in", "SourceGraphic");
  disp.setAttribute("in2", "map");
  disp.setAttribute("scale", String(DISTORTION));
  disp.setAttribute("xChannelSelector", "R");
  disp.setAttribute("yChannelSelector", "G");

  filter.append(feImage, disp);
  svg.append(filter);
  document.body.append(svg);

  const lens = document.createElement("div");
  lens.className = "glass-lens";
  lens.style.setProperty("--lens", LENS_SIZE + "px");
  if (isDarkBackground()) {
    lens.classList.add("is-dark");
  }
  document.body.append(lens);

  const filterUrl = new URL(window.location.href);
  filterUrl.hash = "glass-lens-filter";
  const filterRef = `url("${filterUrl.href}")`;
  const supportsDistort =
    CSS.supports("backdrop-filter", filterRef) ||
    CSS.supports("-webkit-backdrop-filter", filterRef);

  const useDistort = (() => {
    if (!(supportsDistort && DISTORTION > 0)) return false;
    lens.classList.add("is-distort");
    lens.style.backdropFilter = filterRef;
    lens.style.webkitBackdropFilter = filterRef;
    const applied = getComputedStyle(lens).backdropFilter || getComputedStyle(lens).webkitBackdropFilter || "";
    if (applied === "none" || applied === "") {
      lens.classList.remove("is-distort");
      lens.style.backdropFilter = "";
      lens.style.webkitBackdropFilter = "";
      return false;
    }
    return true;
  })();

  if (!useDistort) {
    lens.classList.add("is-fallback");
  }

  let targetX = window.innerWidth / 2;
  let targetY = window.innerHeight / 2;
  let currentX = targetX;
  let currentY = targetY;
  let targetScale = 1;
  let currentScale = 1;
  let targetDistort = DISTORTION;
  let currentDistort = DISTORTION;
  let hasMoved = false;
  let isPressed = false;
  let ticking = false;
  let activeTarget = null;

  function applyTransform() {
    const scaleSuffix = currentScale === 1 ? "" : ` scale(${currentScale.toFixed(4)})`;
    lens.style.transform = `translate3d(${currentX}px, ${currentY}px, 0) translate(-50%, -50%)${scaleSuffix}`;
  }

  function frame() {
    ticking = false;
    currentX += (targetX - currentX) * LAG;
    currentY += (targetY - currentY) * LAG;

    const effectiveTargetScale = isPressed && mode === "work" && activeTarget ? targetScale * 0.92 : targetScale;
    currentScale += (effectiveTargetScale - currentScale) * EFFECT_LAG;
    currentDistort += (targetDistort - currentDistort) * EFFECT_LAG;

    if (Math.abs(effectiveTargetScale - currentScale) <= 0.002) {
      currentScale = effectiveTargetScale;
    }
    if (Math.abs(targetDistort - currentDistort) <= 0.15) {
      currentDistort = targetDistort;
    }

    applyTransform();
    if (useDistort) {
      disp.setAttribute("scale", currentDistort.toFixed(2));
    }

    const moving = Math.hypot(targetX - currentX, targetY - currentY) > 0.4;
    const scaling = Math.abs(effectiveTargetScale - currentScale) > 0.002;
    const distorting = Math.abs(targetDistort - currentDistort) > 0.15;
    if (moving || scaling || distorting) schedule();
  }

  function schedule() {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(frame);
    }
  }

  function hideLens() {
    lens.classList.remove("is-on");
    isPressed = false;
    if (activeTarget) setHoverTarget(null);
  }

  let setHoverTarget = () => {};
  let hoverSelector = "";

  if (mode === "skills") {
    hoverSelector = ".skill, .center, .sidebar a";
    setHoverTarget = (el) => {
      activeTarget = el;
      lens.classList.remove("is-skill-hover");
      if (!el) {
        targetScale = 1;
        targetDistort = DISTORTION;
      } else if (el.matches(".skill, .center")) {
        targetScale = 1.32;
        targetDistort = 68;
        lens.classList.add("is-skill-hover");
      } else {
        targetScale = 1.18;
        targetDistort = 56;
        lens.classList.add("is-skill-hover");
      }
      schedule();
    };
    bindHoverDelegation(hoverSelector);
  } else if (mode === "work") {
    hoverSelector = ".menu a, .info a, .sidebar a";
    setHoverTarget = (el) => {
      activeTarget = el;
      lens.classList.remove("is-work-hover", "is-work-soft");
      if (!el) {
        targetScale = 1;
        targetDistort = DISTORTION;
      } else if (el.matches(".menu a")) {
        targetScale = 1.4;
        targetDistort = 74;
        lens.classList.add("is-work-hover");
      } else {
        targetScale = 1.18;
        targetDistort = 56;
        lens.classList.add("is-work-soft");
      }
      schedule();
    };
    bindHoverDelegation(hoverSelector);

    window.addEventListener("pointerdown", (event) => {
      if (event.pointerType === "touch") return;
      isPressed = true;
      schedule();
    }, { passive: true });

    window.addEventListener("pointerup", () => {
      if (!isPressed) return;
      isPressed = false;
      schedule();
    }, { passive: true });
  }

  function bindHoverDelegation(selector) {
    document.addEventListener("pointerover", (event) => {
      if (event.pointerType === "touch") return;
      const target = event.target instanceof Element ? event.target.closest(selector) : null;
      if (target !== activeTarget) setHoverTarget(target);
    });

    document.addEventListener("pointerout", (event) => {
      if (!activeTarget) return;
      const next = event.relatedTarget instanceof Element ? event.relatedTarget.closest(selector) : null;
      if (next !== activeTarget) setHoverTarget(next);
    });
  }

  window.addEventListener("pointermove", (event) => {
    if (event.pointerType === "touch") {
      hideLens();
      return;
    }
    targetX = event.clientX;
    targetY = event.clientY;
    if (!hasMoved) {
      hasMoved = true;
      currentX = targetX;
      currentY = targetY;
      applyTransform();
      if (hoverSelector) {
        const under = document.elementFromPoint(event.clientX, event.clientY);
        const match = under instanceof Element ? under.closest(hoverSelector) : null;
        if (match) setHoverTarget(match);
      }
    }
    lens.classList.add("is-on");
    schedule();
  }, { passive: true });

  window.addEventListener("pointerleave", hideLens);
  document.addEventListener("mouseleave", hideLens);
  window.addEventListener("blur", hideLens);

  function isDarkBackground() {
    const color = getComputedStyle(document.body).backgroundColor;
    const match = color && color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
    if (!match) return false;
    const alpha = match[4] !== undefined ? parseFloat(match[4]) : 1;
    if (alpha === 0) return false;
    const r = Number(match[1]);
    const g = Number(match[2]);
    const b = Number(match[3]);
    return (0.299 * r + 0.587 * g + 0.114 * b) / 255 < 0.45;
  }

  function buildDisplacementMap(size) {
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    const image = ctx.createImageData(size, size);
    const pixels = image.data;
    const center = (size - 1) / 2;

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const dx = x - center;
        const dy = y - center;
        const dist = Math.hypot(dx, dy);
        const radius = dist / center;
        let red = 128;
        let green = 128;

        if (radius < 1 && dist > 0) {
          const edge = radius > 0.9 ? (1 - radius) / 0.1 : 1;
          const falloff = radius * (1 - radius * radius * 0.15) * edge;
          const amp = falloff * 120;
          red = 128 - (dx / dist) * amp;
          green = 128 - (dy / dist) * amp;
        }

        const index = (y * size + x) * 4;
        pixels[index] = red;
        pixels[index + 1] = green;
        pixels[index + 2] = 128;
        pixels[index + 3] = 255;
      }
    }

    ctx.putImageData(image, 0, 0);
    return canvas.toDataURL("image/png");
  }
})();
