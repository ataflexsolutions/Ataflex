/* ==========================================================================
   AtAflex — brand.js
   1. Hero: the logo mark assembles, then on scroll zooms until its indigo
      piece fills the screen and hands over to the index section.
   2. The ΛtΛflex index: seven letter-glyphs sit in a row, then fly into a
      list where each letter gets its service.
   Loaded before main.js so its pins are measured first.
   ========================================================================== */
(() => {
  "use strict";
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ------------------------------------------------------------------
     1. HERO
     ------------------------------------------------------------------ */
  const hero = $(".hero");
  const mark = $(".hero__mark");
  const bars = $$(".hm");
  const indigo = $(".hm--3");

  if (hero && mark) {
    // assemble the mark after the loader
    if (!reduce) {
      gsap.set(bars, { y: 120, autoAlpha: 0 });
      const assemble = () => gsap.to(bars, { y: 0, autoAlpha: 1, duration: 1.5, stagger: 0.12, ease: "expo.out", delay: 0.15 });
      if (window.__siteReady) assemble(); else window.addEventListener("site:ready", assemble, { once: true });

      // subtle depth on mouse move: each bar moves a different amount
      const depth = [14, 24, 36];
      hero.addEventListener("pointermove", (e) => {
        if (window.scrollY > 40) return;
        const nx = e.clientX / innerWidth - 0.5, ny = e.clientY / innerHeight - 0.5;
        bars.forEach((b, i) => gsap.to(b, { x: nx * depth[i], y: ny * depth[i] * 0.6, duration: 1.2, ease: "power3.out", overwrite: "auto" }));
      });
    }

    // geometry of the indigo piece, measured in the un-zoomed state
    const geo = { dx: 0, dy: 0, ox: "80%", oy: "81%", scale: 40 };
    // indigo piece centre/size as fractions of the mark's viewBox (80 422 334 232),
    // so intro/parallax offsets on the bars never skew the measurement
    const FX = (348.3 - 80) / 334, FY = (610.4 - 422) / 232, FH = 73 / 232;
    const measure = () => {
      const h = $(".hero__pin").getBoundingClientRect(); // pinned box, valid pinned or not
      const m = mark.getBoundingClientRect();
      const cx = m.left + m.width * FX, cy = m.top + m.height * FY;
      geo.ox = FX * 100 + "%";
      geo.oy = FY * 100 + "%";
      geo.dx = innerWidth / 2 - cx;
      geo.dy = innerHeight / 2 - (cy - h.top);
      geo.scale = (Math.max(innerWidth, innerHeight) * 3.2) / (m.height * FH);
    };

    if (!reduce) {
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: hero, start: "top top", end: "+=260%",
          pin: ".hero__pin", scrub: 1, anticipatePin: 1, invalidateOnRefresh: true,
          onRefreshInit: () => { gsap.set(mark, { clearProps: "transform" }); }
        }
      });
      tl.to(".hero__copy", { y: -70, autoAlpha: 0, duration: 0.28, ease: "power2.in" }, 0)
        .to(".hero__foot", { autoAlpha: 0, duration: 0.18 }, 0)
        .to(mark, { x: () => (measure(), geo.dx), y: () => geo.dy, duration: 0.4, ease: "power2.inOut" }, 0.02)
        .to(".hz--1", { x: -260, y: -60, autoAlpha: 0, duration: 0.35, ease: "power2.in" }, 0.36)
        .to(".hz--2", { x: -170, y: 90, autoAlpha: 0, duration: 0.35, ease: "power2.in" }, 0.38)
        .fromTo(mark, { scale: 1 }, { scale: () => geo.scale, transformOrigin: () => `${geo.ox} ${geo.oy}`, duration: 0.6, ease: "power3.in" }, 0.38)
        .to(".hero__flood", { opacity: 1, duration: 0.1 }, 0.9);
    }
  }

  /* ------------------------------------------------------------------
     2. THE ΛtΛflex INDEX
     ------------------------------------------------------------------ */
  const dims = $(".dims");
  if (dims) {
    const stage = $(".dims__stage");
    const glyphs = $$(".glyph");
    const rslots = $$(".dims__rslot");
    const lslots = $$(".dims__lslot");
    const items = $$(".dims__item");
    const M = glyphs.map(() => ({ rx: 0, ry: 0, lx: 0, ly: 0, s: 0.4 }));

    const measureDims = () => {
      const st = stage.getBoundingClientRect();
      glyphs.forEach((g, i) => {
        const r = rslots[i].getBoundingClientRect();
        const l = lslots[i].getBoundingClientRect();
        g.style.width = r.width + "px";
        M[i] = { rx: r.left - st.left, ry: r.top - st.top, lx: l.left - st.left, ly: l.top - st.top, s: l.width / r.width };
      });
    };
    measureDims();

    if (reduce) {
      glyphs.forEach((g, i) => gsap.set(g, { x: M[i].lx, y: M[i].ly, scale: M[i].s }));
      gsap.set(".dims__intro", { autoAlpha: 0 });
    } else {
      gsap.set(items, { autoAlpha: 0 });
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: dims, start: "top top", end: "+=420%",
          pin: stage, scrub: 1, anticipatePin: 1, invalidateOnRefresh: true,
          onRefreshInit: measureDims
        }
      });
      // the word builds letter by letter with the scroll: each letter's parts
      // slide in from their own direction and lock together
            glyphs.forEach((g, i) => {
        tl.fromTo(g, { x: () => M[i].rx, y: () => M[i].ry, scale: 1 }, { x: () => M[i].rx, duration: 0.001 }, 0);
        tl.fromTo(g.children[0],
          { y: 90, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.07, ease: "power3.out" },
          0.03 + i * 0.05);
      });
      tl.to(".dims__intro", { y: -50, autoAlpha: 0, duration: 0.12, ease: "power2.in" }, 0.42);
      glyphs.forEach((g, i) => {
        tl.to(g, { x: () => M[i].lx, y: () => M[i].ly, scale: () => M[i].s, duration: 0.28, ease: "power3.inOut" }, 0.44 + i * 0.02);
      });
      items.forEach((it, i) => {
        tl.to(it, { autoAlpha: 1, duration: 0.08 }, 0.6 + i * 0.025);
        tl.fromTo($$(".dims__letter, .dims__name, .dims__desc", it), { x: 40 }, { x: 0, duration: 0.16, ease: "power3.out", stagger: 0.015 }, 0.6 + i * 0.025);
      });
      tl.to({}, { duration: 0.2 }, 0.85); // hold the finished list for a moment
    }
    window.addEventListener("load", () => { measureDims(); ScrollTrigger.refresh(); });
  }
})();
