(() => {
  const SVG_NS = "http://www.w3.org/2000/svg";
  const DEFAULT_TEXT = "Draw Attention";
  const SHADOW_OPACITY = 0.5;
  let uidCounter = 0;

  if (typeof window !== "undefined" && window.gsap && window.ScrollTrigger) {
    window.gsap.registerPlugin(window.ScrollTrigger);
  }

  function svgEl(tag, attrs = {}) {
    const el = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v !== undefined && v !== null) el.setAttribute(k, String(v));
    }
    return el;
  }

  function getWipeFrames(box, wipeFrom) {
    const end = { x: box.x, y: box.y, width: box.width, height: box.height };
    if (wipeFrom === "right") return { start: { ...end, x: box.x + box.width, width: 0 }, end };
    if (wipeFrom === "top") return { start: { ...end, height: 0 }, end };
    if (wipeFrom === "bottom") return { start: { ...end, y: box.y + box.height, height: 0 }, end };
    return { start: { ...end, width: 0 }, end };
  }

  function getDashPattern(strokeStyle, dashLength, strokeWidth) {
    const width = Math.max(Number(strokeWidth) || 0, 0.1);
    const length = Math.max(Number(dashLength) || 0, 1);
    if (strokeStyle === "dotted") {
      const gap = Math.max(length, width * 1.8);
      return { array: `0 ${gap}`, period: gap };
    }
    if (strokeStyle === "dashed") {
      const on = Math.max(length - width, 0.5);
      const off = length * 0.6 + width;
      return { array: `${on} ${off}`, period: on + off };
    }
    return null;
  }

  function mountStrokeText(container, options = {}) {
    if (!container || typeof window === "undefined") return null;

    const cfg = {
      text: DEFAULT_TEXT,
      strokeColor: "#A78BFA",
      fillColor: "currentColor",
      strokeWidth: 1.4,
      drawDuration: 1.6,
      fillDelay: 0.2,
      stagger: 0.05,
      ease: "power2.out",
      trigger: "mount",
      fillMode: "wipe",
      wipeFrom: "left",
      fontSize: 128,
      fontWeight: 800,
      fontFamily: "inherit",
      letterSpacing: -4,
      reverse: false,
      strokeStyle: "solid",
      dashLength: 10,
      marching: false,
      hoverRedraw: false,
      shadow: false,
      shadowColor: null,
      className: "",
      onComplete: null,
      ...options
    };

    const gsap = window.gsap;
    const baseId = `st_${++uidCounter}`;
    const wipeId = `stroke-text-wipe-${baseId}`;
    const revealId = `stroke-text-reveal-${baseId}`;
    const erodeId = `stroke-text-erode-${baseId}`;
    const shadowId = `stroke-text-shadow-${baseId}`;

    const characters = Array.from(String(cfg.text ?? ""));
    const dash = Math.max(cfg.fontSize * 7, 200);
    const pattern = getDashPattern(cfg.strokeStyle, cfg.dashLength, cfg.strokeWidth);
    const dashArray = pattern ? pattern.array : null;
    const dashPeriod = pattern ? pattern.period : 0;
    const lift = cfg.fontSize * 0.06;
    const softness = cfg.fontSize * 0.016;
    const castShadow = Boolean(cfg.shadow && cfg.fillMode !== "none");

    const fontStyle = `font-family:${cfg.fontFamily};font-size:${cfg.fontSize}px;font-weight:${cfg.fontWeight};letter-spacing:${cfg.letterSpacing}px;`;

    const root = document.createElement("span");
    root.className = `stroke-text ${cfg.trigger === "hover" ? "stroke-text--hover" : ""} ${cfg.className}`.trim();
    root.setAttribute("role", "img");
    root.setAttribute("aria-label", String(cfg.text ?? ""));
    root.style.setProperty("--stroke-text-width", "600px");

    const svg = svgEl("svg", {
      class: "stroke-text__svg",
      viewBox: `0 ${-cfg.fontSize} 600 ${cfg.fontSize * 1.3}`,
      preserveAspectRatio: "xMidYMid meet",
      "aria-hidden": "true"
    });
    svg.style.visibility = "hidden";

    const defs = svgEl("defs");
    svg.appendChild(defs);

    let wipeRect = null;
    if (cfg.fillMode === "wipe") {
      const clipPath = svgEl("clipPath", { id: wipeId, clipPathUnits: "userSpaceOnUse" });
      wipeRect = svgEl("rect", { x: 0, y: -cfg.fontSize, width: 0, height: cfg.fontSize * 1.3 });
      clipPath.appendChild(wipeRect);
      defs.appendChild(clipPath);
    }

    let erodeFilter = null;
    let revealMask = null;
    const maskStrokeChars = [];
    if (dashArray) {
      erodeFilter = svgEl("filter", { id: erodeId, filterUnits: "userSpaceOnUse" });
      erodeFilter.appendChild(
        svgEl("feMorphology", { operator: "erode", radius: (Number(cfg.strokeWidth) || 1) / 2 + 0.75 })
      );
      defs.appendChild(erodeFilter);

      revealMask = svgEl("mask", { id: revealId, maskUnits: "userSpaceOnUse" });
      const mText1 = svgEl("text", {
        x: 0,
        y: 0,
        fill: "none",
        stroke: "#fff",
        "stroke-width": (Number(cfg.strokeWidth) || 1) + 2,
        "stroke-linejoin": "round",
        "stroke-linecap": "round",
        style: fontStyle
      });
      const mText2 = svgEl("text", {
        x: 0,
        y: 0,
        fill: "#000",
        stroke: "none",
        filter: `url(#${erodeId})`,
        style: fontStyle
      });
      characters.forEach((ch) => {
        const ts1 = svgEl("tspan", { "data-stroke-char": "true" });
        ts1.textContent = ch;
        mText1.appendChild(ts1);
        maskStrokeChars.push(ts1);

        const ts2 = svgEl("tspan");
        ts2.textContent = ch;
        mText2.appendChild(ts2);
      });
      revealMask.appendChild(mText1);
      revealMask.appendChild(mText2);
      defs.appendChild(revealMask);
    }

    let shadowFilter = null;
    let dropShadowNode = null;
    if (castShadow) {
      shadowFilter = svgEl("filter", {
        id: shadowId,
        filterUnits: "userSpaceOnUse",
        "color-interpolation-filters": "sRGB"
      });
      dropShadowNode = svgEl("feDropShadow", {
        dx: lift,
        dy: lift,
        stdDeviation: softness,
        "flood-color": cfg.shadowColor || cfg.strokeColor,
        "flood-opacity": SHADOW_OPACITY
      });
      shadowFilter.appendChild(dropShadowNode);
      defs.appendChild(shadowFilter);
    }

    const outlineText = svgEl("text", {
      class: "stroke-text__stroke",
      x: 0,
      y: 0,
      fill: "none",
      stroke: cfg.strokeColor,
      "stroke-width": cfg.strokeWidth,
      "stroke-linejoin": "round",
      "stroke-linecap": "round",
      "stroke-dasharray": dashArray || undefined,
      mask: dashArray ? `url(#${revealId})` : undefined,
      style: fontStyle
    });

    const outlineChars = [];
    characters.forEach((ch) => {
      const ts = svgEl("tspan", dashArray ? {} : { "data-stroke-char": "true" });
      ts.textContent = ch;
      outlineText.appendChild(ts);
      if (!dashArray) outlineChars.push(ts);
    });

    const fillGroup = svgEl("g", {
      filter: castShadow ? `url(#${shadowId})` : undefined
    });
    const fillText = svgEl("text", {
      class: "stroke-text__fill",
      x: 0,
      y: 0,
      fill: cfg.fillColor,
      stroke: "none",
      style: fontStyle,
      "clip-path": cfg.fillMode === "wipe" ? `url(#${wipeId})` : undefined
    });

    const fillChars = [];
    characters.forEach((ch) => {
      const ts = svgEl("tspan", { "data-fill-char": "true" });
      ts.textContent = ch;
      fillText.appendChild(ts);
      fillChars.push(ts);
    });
    fillGroup.appendChild(fillText);

    if (!dashArray) svg.appendChild(outlineText);
    svg.appendChild(fillGroup);
    if (dashArray) svg.appendChild(outlineText);

    root.appendChild(svg);
    container.innerHTML = "";
    container.appendChild(root);

    let box = null;
    let timeline = null;
    let scrollTrigger = null;
    let redraw = null;
    let march = null;
    let destroyed = false;

    const strokes = dashArray ? maskStrokeChars : outlineChars;
    const targets = [...strokes, ...fillChars, wipeRect, dropShadowNode].filter(Boolean);

    function cleanupAnim() {
      if (scrollTrigger) { scrollTrigger.kill(); scrollTrigger = null; }
      if (timeline) { timeline.kill(); timeline = null; }
      if (redraw) { redraw.kill(); redraw = null; }
      if (march) { march.kill(); march = null; }
      if (gsap) gsap.killTweensOf(targets);
    }

    function runAnimation(measuredBox) {
      cleanupAnim();
      if (!gsap || !strokes.length) {
        svg.style.visibility = "visible";
        if (typeof cfg.onComplete === "function") cfg.onComplete();
        return;
      }

      const fillEnabled = cfg.fillMode !== "none";
      const useWipe = fillEnabled && cfg.fillMode === "wipe";
      const fillDuration = Math.max(0.4, cfg.drawDuration * 0.5);
      const staggerConfig = cfg.reverse ? { each: cfg.stagger, from: "end" } : cfg.stagger;
      const frames = getWipeFrames(measuredBox, cfg.wipeFrom);
      const lifted = { dx: lift, dy: lift, "flood-opacity": SHADOW_OPACITY };
      const grounded = { dx: 0, dy: 0, "flood-opacity": 0 };

      const setStart = () => {
        gsap.killTweensOf(targets);
        gsap.set(strokes, { strokeDasharray: dash, strokeDashoffset: dash, strokeOpacity: 1 });
        gsap.set(fillChars, { opacity: useWipe ? 1 : 0 });
        if (wipeRect) gsap.set(wipeRect, { attr: frames.start });
        if (dropShadowNode) gsap.set(dropShadowNode, { attr: grounded });
      };

      const setEnd = () => {
        gsap.killTweensOf(targets);
        gsap.set(strokes, { strokeDasharray: dash, strokeDashoffset: 0, strokeOpacity: 1 });
        gsap.set(fillChars, { opacity: fillEnabled ? 1 : 0 });
        if (wipeRect) gsap.set(wipeRect, { attr: fillEnabled ? frames.end : frames.start });
        if (dropShadowNode) gsap.set(dropShadowNode, { attr: fillEnabled ? lifted : grounded });
      };

      const prefersReducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (prefersReducedMotion) {
        setEnd();
        svg.style.visibility = "visible";
        if (typeof cfg.onComplete === "function") cfg.onComplete();
        return;
      }

      const build = () => {
        setStart();
        const looping = cfg.trigger === "loop";
        const tl = gsap.timeline({
          paused: true,
          repeat: looping ? -1 : 0,
          repeatDelay: looping ? 0.9 : 0,
          yoyo: looping,
          defaults: { overwrite: "auto" },
          onComplete: () => {
            if (!looping && typeof cfg.onComplete === "function") cfg.onComplete();
          }
        });

        tl.to(strokes, { strokeDashoffset: 0, duration: cfg.drawDuration, ease: cfg.ease, stagger: staggerConfig }, 0);

        if (useWipe && wipeRect) {
          tl.to(wipeRect, { attr: frames.end, duration: fillDuration, ease: "power2.inOut" }, cfg.drawDuration + cfg.fillDelay);
        } else if (fillEnabled) {
          tl.to(
            fillChars,
            { opacity: 1, duration: fillDuration, ease: "power2.out", stagger: staggerConfig },
            cfg.drawDuration + cfg.fillDelay
          );
        }

        if (dropShadowNode && fillEnabled) {
          tl.to(
            dropShadowNode,
            { attr: lifted, duration: fillDuration * 1.4, ease: "power3.out" },
            cfg.drawDuration + cfg.fillDelay + fillDuration * 0.3
          );
        }

        return tl;
      };

      svg.style.visibility = "visible";

      if (cfg.trigger === "hover") {
        setEnd();
      } else {
        timeline = build();
        if (cfg.trigger === "scroll" && window.ScrollTrigger) {
          scrollTrigger = window.ScrollTrigger.create({
            trigger: root,
            start: "top 82%",
            once: true,
            onEnter: () => timeline && timeline.play(0)
          });
        } else {
          timeline.play(0);
        }
      }

      if (dashArray && cfg.marching) {
        march = gsap.fromTo(
          outlineText,
          { strokeDashoffset: 0 },
          { strokeDashoffset: -dashPeriod, duration: dashPeriod / (cfg.fontSize * 0.22), ease: "none", repeat: -1 }
        );
      }
    }

    function measureAndStart(forceReplay = false) {
      if (destroyed) return;
      let bbox;
      try {
        bbox = outlineText.getBBox();
      } catch (_) {
        return;
      }
      if (!bbox || !bbox.width) return;

      const pad = Math.max(Number(cfg.strokeWidth) || 1, cfg.fontSize * 0.1);
      const next = {
        x: bbox.x - pad,
        y: bbox.y - pad,
        width: bbox.width + pad * 2,
        height: bbox.height + pad * 2
      };

      const changed =
        !box ||
        Math.abs(box.x - next.x) >= 0.5 ||
        Math.abs(box.width - next.width) >= 0.5 ||
        Math.abs(box.y - next.y) >= 0.5 ||
        Math.abs(box.height - next.height) >= 0.5;

      if (!changed && !forceReplay) return;
      box = next;

      svg.setAttribute("viewBox", `${box.x} ${box.y} ${box.width} ${box.height}`);
      root.style.setProperty("--stroke-text-width", `${box.width}px`);

      const regionAttrs = {
        x: box.x - cfg.fontSize,
        y: box.y - cfg.fontSize,
        width: box.width + cfg.fontSize * 2,
        height: box.height + cfg.fontSize * 2
      };
      if (erodeFilter) for (const [k, v] of Object.entries(regionAttrs)) erodeFilter.setAttribute(k, String(v));
      if (revealMask) for (const [k, v] of Object.entries(regionAttrs)) revealMask.setAttribute(k, String(v));
      if (shadowFilter) for (const [k, v] of Object.entries(regionAttrs)) shadowFilter.setAttribute(k, String(v));

      runAnimation(box);
    }

    const onEnter = () => {
      if (!box || !gsap) return;
      if (cfg.trigger === "hover") {
        if (timeline) timeline.kill();
        runAnimation(box);
      } else if (cfg.hoverRedraw && cfg.trigger !== "loop") {
        if (!timeline || timeline.progress() < 1 || (redraw && redraw.isActive())) return;
        const staggerConfig = cfg.reverse ? { each: cfg.stagger, from: "end" } : cfg.stagger;
        if (redraw) redraw.kill();
        redraw = gsap
          .timeline()
          .to(strokes, { strokeOpacity: 0, duration: 0.2, ease: "power1.out" })
          .set(strokes, { strokeDashoffset: dash, strokeOpacity: 1 })
          .to(strokes, { strokeDashoffset: 0, duration: cfg.drawDuration * 0.8, ease: cfg.ease, stagger: staggerConfig });
      }
    };

    if (cfg.trigger === "hover" || cfg.hoverRedraw) {
      root.addEventListener("pointerenter", onEnter);
    }

    // Measure after font is loaded so bbox is exact
    const waitFonts = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    const fallbackTimer = setTimeout(() => {
      if (!box) measureAndStart(true);
    }, 350);

    waitFonts.then(() => {
      clearTimeout(fallbackTimer);
      measureAndStart(true);
    }).catch(() => {
      clearTimeout(fallbackTimer);
      measureAndStart(true);
    });

    let rafId = null;
    const ro =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(() => {
            if (rafId) cancelAnimationFrame(rafId);
            rafId = requestAnimationFrame(() => measureAndStart(false));
          });
    ro && ro.observe(root);

    return {
      destroy() {
        destroyed = true;
        clearTimeout(fallbackTimer);
        if (rafId) cancelAnimationFrame(rafId);
        ro && ro.disconnect();
        root.removeEventListener("pointerenter", onEnter);
        cleanupAnim();
        container.innerHTML = "";
      }
    };
  }

  window.StrokeText = { mount: mountStrokeText };
})();
