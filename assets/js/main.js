/* ==========================================================================
   AtAflex Solutions — main.js
   GSAP + ScrollTrigger + Lenis. Three.js hero lives in hero3d.js.
   ========================================================================== */
(() => {
  "use strict";

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hasGSAP = typeof window.gsap !== "undefined";

  if (hasGSAP) gsap.registerPlugin(ScrollTrigger);

  /* ---------- smooth scroll ---------- */
  let lenis = null;
  if (!reduce && typeof window.Lenis !== "undefined") {
    lenis = new Lenis({ lerp: 0.1, smoothWheel: true, wheelMultiplier: 0.9 });
    if (hasGSAP) {
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add((t) => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    } else {
      const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    }
    lenis.stop();
  }
  window.__lenis = lenis;

  /* ---------- text splitting (keeps <i>, <br> etc.) ---------- */
  function splitWords(el, wrapClass, innerWrap) {
    const walk = (node) => {
      Array.from(node.childNodes).forEach((child) => {
        if (child.nodeType === 3) {
          const parts = child.textContent.split(/(\s+)/);
          const frag = document.createDocumentFragment();
          parts.forEach((p) => {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(" ")); return; }
            const outer = document.createElement("span");
            outer.className = wrapClass;
            if (innerWrap) {
              const inner = document.createElement("span");
              inner.textContent = p;
              outer.appendChild(inner);
            } else {
              outer.textContent = p;
            }
            frag.appendChild(outer);
          });
          child.replaceWith(frag);
        } else if (child.nodeType === 1 && child.tagName !== "BR") {
          walk(child);
        }
      });
    };
    walk(el);
  }

  /* ---------- Karachi clock ---------- */
  const timeEls = $$(".js-time");
  const tick = () => {
    const t = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Karachi" }).format(new Date());
    timeEls.forEach((el) => (el.textContent = t));
  };
  tick(); setInterval(tick, 30000);
  $$(".js-year").forEach((el) => (el.textContent = new Date().getFullYear()));

  /* ---------- loader + hero intro ---------- */
  const loader = $("#loader");
  const heroLines = $$(".hero__title .ln > span");
  const heroFades = $$(".hero .fade-in, .hero__eyebrow");

  function siteReady() {
    document.body.classList.remove("is-loading");
    document.body.classList.add("is-ready");
    lenis && lenis.start();
    window.__siteReady = true;
    window.dispatchEvent(new Event("site:ready"));
  }

  if (!hasGSAP || reduce) {
    loader && loader.remove();
    siteReady();
  } else {
    gsap.set(heroLines, { yPercent: 110 });
    gsap.set(heroFades, { autoAlpha: 0, y: 16 });

    const count = $("#loaderCount");
    const counter = { v: 0 };
    const tl = gsap.timeline({ defaults: { ease: "expo.out" } });
    tl.from(".loader__bar", { yPercent: 60, autoAlpha: 0, duration: 1, stagger: 0.12 })
      .to(counter, {
        v: 100, duration: 1.3, ease: "power2.inOut",
        onUpdate: () => (count.textContent = String(Math.round(counter.v)).padStart(3, "0"))
      }, 0)
      .to(".loader__bar", { yPercent: -40, autoAlpha: 0, duration: 0.6, stagger: 0.06, ease: "power3.in" }, "+=0.1")
      .fromTo(".loader__wipe", { xPercent: -100, skewX: -30 }, { xPercent: 0, duration: 0.7, ease: "expo.in" }, "-=0.3")
      .set([loader, ".loader__count"], { background: "transparent", color: "transparent" })
      .add(siteReady)
      .to(".loader__wipe", { xPercent: 100, duration: 0.9, ease: "expo.out" })
      .to(heroLines, { yPercent: 0, duration: 1.3, stagger: 0.09 }, "-=0.75")
      .to(heroFades, { autoAlpha: 1, y: 0, duration: 1, stagger: 0.04 }, "-=1")
      .add(() => loader.remove());
  }

  /* ---------- header ---------- */
  const header = $("#header");
  let lastY = 0;
  const onScroll = (y) => {
    header.classList.toggle("is-scrolled", y > 40);
    if (!document.body.classList.contains("menu-open")) {
      header.classList.toggle("is-hidden", y > lastY && y > 400);
    }
    lastY = y;
  };
  if (lenis) lenis.on("scroll", (e) => onScroll(e.scroll));
  else window.addEventListener("scroll", () => onScroll(window.scrollY), { passive: true });

  // header colour follows whatever section sits under it
  if (hasGSAP) {
    $$("[data-theme]").forEach((sec) => {
      ScrollTrigger.create({
        trigger: sec, start: "top 38px", end: "bottom 38px",
        onToggle: (self) => {
          if (!self.isActive) return;
          const theme = sec.dataset.theme;
          header.classList.toggle("is-light", theme === "light");
          header.classList.toggle("is-orange", theme === "orange");
        }
      });
    });
    // current nav link
    $$(".nav__link").forEach((link) => {
      const target = $(link.getAttribute("href"));
      if (!target) return;
      ScrollTrigger.create({
        trigger: target, start: "top center", end: "bottom center",
        onToggle: (self) => link.classList.toggle("is-current", self.isActive)
      });
    });
  }

  /* ---------- menu ---------- */
  const burger = $("#burger");
  const menu = $("#menu");
  const setMenu = (open) => {
    document.body.classList.toggle("menu-open", open);
    burger.setAttribute("aria-expanded", open);
    menu.setAttribute("aria-hidden", !open);
    open ? lenis && lenis.stop() : lenis && lenis.start();
    if (open && hasGSAP) gsap.fromTo(".menu__nav a", { y: 40, autoAlpha: 0 }, { y: 0, autoAlpha: 1, stagger: 0.05, duration: 0.9, delay: 0.25, ease: "expo.out" });
  };
  burger.addEventListener("click", () => setMenu(!document.body.classList.contains("menu-open")));

  /* ---------- anchors ---------- */
  $$('a[href^="#"]').forEach((a) => {
    a.addEventListener("click", (e) => {
      const id = a.getAttribute("href");
      if (id.length < 2) return;
      const target = $(id);
      if (!target) return;
      e.preventDefault();
      if (document.body.classList.contains("menu-open")) setMenu(false);
      if (lenis) lenis.scrollTo(target, { offset: 0, duration: 1.4 });
      else target.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
    });
  });

  /* ---------- cursor ---------- */
  const cursor = $(".cursor");
  if (cursor && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    const label = $(".cursor__label", cursor);
    const pos = { x: innerWidth / 2, y: innerHeight / 2 };
    const cur = { ...pos };
    window.addEventListener("mousemove", (e) => { pos.x = e.clientX; pos.y = e.clientY; });
    document.addEventListener("mouseleave", () => cursor.classList.add("is-hidden"));
    document.addEventListener("mouseenter", () => cursor.classList.remove("is-hidden"));
    const loop = () => {
      cur.x += (pos.x - cur.x) * 0.2;
      cur.y += (pos.y - cur.y) * 0.2;
      cursor.style.transform = `translate3d(${cur.x}px, ${cur.y}px, 0)`;
      requestAnimationFrame(loop);
    };
    loop();
    $$("[data-cursor]").forEach((el) => {
      el.addEventListener("mouseenter", () => { label.textContent = el.dataset.cursor; cursor.classList.add("has-label"); });
      el.addEventListener("mouseleave", () => cursor.classList.remove("has-label"));
    });
  } else if (cursor) {
    cursor.remove();
  }

  /* ---------- band marquee (speeds up with scroll velocity) ---------- */
  const bandTrack = $(".band__track");
  if (bandTrack && hasGSAP && !reduce) {
    const loop = gsap.to(bandTrack, { xPercent: -50, duration: 28, ease: "none", repeat: -1 });
    if (lenis) {
      lenis.on("scroll", (e) => {
        const v = Math.min(Math.abs(e.velocity) / 8, 4);
        gsap.to(loop, { timeScale: (e.direction < 0 ? -1 : 1) * (1 + v), duration: 0.3, overwrite: true });
      });
    }
  }

  /* ---------- reveal helper (IntersectionObserver: immune to layout shifts) ---------- */
  const onView = (els, cb, margin = "0px 0px -10% 0px") => {
    const io = new IntersectionObserver((entries) => {
      const hits = entries.filter((e) => e.isIntersecting).map((e) => e.target);
      if (!hits.length) return;
      hits.forEach((t) => io.unobserve(t));
      cb(hits);
    }, { rootMargin: margin });
    els.forEach((el) => io.observe(el));
  };

  /* ---------- heading reveals ---------- */
  if (hasGSAP && !reduce) {
    $$(".js-lines").forEach((el) => {
      splitWords(el, "js-line", true);
      const words = $$(".js-line > span", el);
      gsap.set(words, { yPercent: 110 });
      onView([el], () => gsap.to(words, { yPercent: 0, duration: 1.1, ease: "expo.out", stagger: 0.04 }));
    });

    // scrubbed statement: words light up as you read
    $$(".js-scrub").forEach((el) => {
      splitWords(el, "w", false);
      const words = $$(".w", el);
      ScrollTrigger.create({
        trigger: el, start: "top 80%", end: "bottom 45%", scrub: true,
        onUpdate: (self) => {
          const n = Math.round(self.progress * words.length);
          words.forEach((w, i) => w.classList.toggle("on", i < n));
        }
      });
    });

    // generic fade-up for rows, cards and list items
    const fadeTargets = ".about__facts > div, .svc, .wl__steps li, .wl__cta, .num, .qa, .voices__people li, .dash-list li, .contact__info > div, .footer__col";
    const fades = $$(fadeTargets);
    gsap.set(fades, { autoAlpha: 0, y: 30 });
    onView(fades, (batch) => gsap.to(batch, { autoAlpha: 1, y: 0, duration: 1, ease: "expo.out", stagger: 0.07 }), "0px 0px -6% 0px");

    const once = (sel, from, to = {}) => {
      const els = $$(sel);
      if (!els.length) return;
      gsap.set(els, from);
      onView(els, (hits) => gsap.to(hits, { x: 0, y: 0, yPercent: 0, autoAlpha: 1, duration: 1.4, ease: "expo.out", stagger: 0.15, ...to }));
    };
    once(".browser", { y: 80, rotate: 4, autoAlpha: 0 }, { rotate: -1.5 });
    once(".ways__letter", { yPercent: 30, autoAlpha: 0 });
    once(".footer__big", { yPercent: 40, autoAlpha: 0 });
  } else {
    $$(".js-scrub .w").forEach((w) => w.classList.add("on"));
  }

  /* ---------- counters ---------- */
  $$(".js-count").forEach((el) => {
    const to = +el.dataset.to;
    if (!hasGSAP || reduce) { el.textContent = to; return; }
    const o = { v: 0 };
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      gsap.to(o, { v: to, duration: 2, ease: "power3.out", onUpdate: () => (el.textContent = Math.round(o.v)) });
    }, { rootMargin: "0px 0px -10% 0px" });
    io.observe(el);
  });

  /* ---------- process (pinned on desktop) ---------- */
  const steps = $$(".pstep");
  const rail = $(".js-rail");
  const stepNum = $(".js-step-num");
  const setStep = (i, p) => {
    steps.forEach((s, k) => s.classList.toggle("is-active", k <= i));
    if (stepNum) stepNum.textContent = i + 1;
    if (rail) rail.style.height = (p * 100).toFixed(1) + "%";
  };
  if (hasGSAP && steps.length) {
    ScrollTrigger.matchMedia({
      "(min-width: 1101px)": () => {
        ScrollTrigger.create({
          trigger: ".process", start: "top top", end: "+=160%", pin: ".process__pin", scrub: true,
          onUpdate: (self) => setStep(Math.min(steps.length - 1, Math.floor(self.progress * steps.length)), self.progress)
        });
      },
      "(max-width: 1100px)": () => {
        steps.forEach((s, i) => ScrollTrigger.create({
          trigger: s, start: "top 70%",
          onEnter: () => setStep(i, (i + 1) / steps.length),
          onLeaveBack: () => setStep(Math.max(0, i - 1), i / steps.length)
        }));
      }
    });
  } else {
    setStep(steps.length - 1, 1);
  }

  /* ---------- white-label name swap (scramble) ---------- */
  const swaps = $$(".js-swap");
  if (swaps.length) {
    const names = ["AtAflex", "Your Agency"];
    const glyphs = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz/<>_";
    let idx = 1;
    const scramble = (el, to) => {
      const from = el.textContent;
      const len = Math.max(from.length, to.length);
      let frame = 0;
      const total = 22;
      const run = () => {
        let out = "";
        for (let i = 0; i < len; i++) {
          const reveal = (i / len) * total * 0.7;
          if (frame >= reveal + 6) out += to[i] || "";
          else if (frame >= reveal) out += glyphs[(Math.random() * glyphs.length) | 0];
          else out += from[i] || "";
        }
        el.textContent = out;
        if (++frame <= total + 6) requestAnimationFrame(run);
        else el.textContent = to;
      };
      run();
    };
    let timer = null;
    const cycle = () => { idx = (idx + 1) % names.length; swaps.forEach((el) => scramble(el, names[idx])); };
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !timer) { cycle(); timer = setInterval(cycle, 2600); }
      else if (!e.isIntersecting && timer) { clearInterval(timer); timer = null; }
    }, { threshold: 0.4 });
    io.observe($(".wl__demo"));
  }

  /* ---------- testimonials ---------- */
  const voices = $$(".voice");
  const people = $$(".voices__people li");
  if (voices.length) {
    let current = 0, vTimer;
    const show = (i) => {
      if (i === current) return;
      const prev = voices[current];
      const next = voices[i];
      people[current].classList.remove("is-active");
      void people[i].offsetWidth; // restart progress bar
      people[i].classList.add("is-active");
      if (hasGSAP && !reduce) {
        gsap.to(prev, { autoAlpha: 0, y: -20, duration: 0.5, ease: "power2.in", onComplete: () => prev.classList.remove("is-active") });
        next.classList.add("is-active");
        gsap.fromTo(next, { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.9, delay: 0.45, ease: "expo.out" });
      } else {
        prev.classList.remove("is-active"); next.classList.add("is-active");
      }
      current = i;
    };
    const auto = () => { clearInterval(vTimer); vTimer = setInterval(() => show((current + 1) % voices.length), 7000); };
    people.forEach((p, i) => p.querySelector("button").addEventListener("click", () => { show(i); auto(); }));
    auto();
  }

  /* ---------- work grid ---------- */
  const grid = $("#workGrid");
  const cats = window.PORTFOLIO_CATEGORIES || {};
  const items = window.PORTFOLIO || [];
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  let workTriggers = [];
  function renderWork(filter) {
    if (!grid) return;
    let list = filter === "all" ? items : items.filter((p) => p.category === filter);
    let html = list.map((p) => {
      const tag = p.link ? "a" : "div";
      const href = p.link ? ` href="${esc(p.link)}" target="_blank" rel="noopener"` : "";
      return `<${tag} class="work-item"${href} data-cursor="View">
        <div class="work-item__media"><img src="${esc(p.image)}" alt="${esc(p.title)}" loading="lazy" /></div>
        <div class="work-item__info">
          <h3 class="work-item__title">${esc(p.title)}</h3>
          <span class="work-item__meta mono">${esc(cats[p.category] || "")} · ${esc(p.year || "")}</span>
        </div>
      </${tag}>`;
    }).join("");

    if (!list.length) {
      const slotCats = filter === "all" ? Object.keys(cats).slice(0, 4) : [filter, filter];
      html = slotCats.map((c) => `<div class="work-item work-item--slot">
          <div class="work-item__media" data-cat="${esc(cats[c])}"></div>
          <div class="work-item__info">
            <h3 class="work-item__title">Case study coming soon</h3>
            <span class="work-item__meta mono">${esc(cats[c])}</span>
          </div>
        </div>`).join("");
    }
    grid.innerHTML = html;

    if (hasGSAP && !reduce) {
      workTriggers.forEach((t) => t.kill());
      workTriggers = $$(".work-item__media", grid).map((m) =>
        gsap.fromTo(m,
          { rotateX: 24, scale: 0.9, transformPerspective: 1400, transformOrigin: "50% 100%" },
          { rotateX: 0, scale: 1, ease: "none", scrollTrigger: { trigger: m, start: "top bottom", end: "top 45%", scrub: 0.6 } }
        ).scrollTrigger);
      gsap.fromTo($$(".work-item__info", grid), { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 1, stagger: 0.08, ease: "expo.out" });
      ScrollTrigger.refresh();
    }
  }
  renderWork("all");
  $$(".filter").forEach((btn) => btn.addEventListener("click", () => {
    $$(".filter").forEach((b) => { b.classList.toggle("is-active", b === btn); b.setAttribute("aria-selected", b === btn); });
    renderWork(btn.dataset.filter);
  }));

  /* ---------- pre-fill form from CTAs ---------- */
  const form = $("#contactForm");
  $$(".js-type").forEach((btn) => btn.addEventListener("click", () => {
    const val = btn.dataset.type === "agency" ? "Agency (White Label)" : "Brand / Business";
    const radio = form && form.querySelector(`input[name="client_type"][value="${val}"]`);
    if (radio) radio.checked = true;
  }));
  $$(".svc__row[data-service]").forEach((row) => row.addEventListener("click", () => {
    const box = form && form.querySelector(`input[name="services"][value="${row.dataset.service}"]`);
    if (box) box.checked = true;
  }));

  /* ---------- form ---------- */
  // Set window.FORM_ENDPOINT (e.g. a Formspree URL or your own PHP mailer) to post via fetch.
  // Without it, the form opens the visitor's email app with everything filled in.
  if (form) {
    const status = $(".form__status", form);
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      let ok = true;
      $$("[required]", form).forEach((f) => {
        const bad = !f.value.trim() || (f.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.value));
        f.closest(".field").classList.toggle("has-error", bad);
        if (bad) ok = false;
      });
      if (!ok) { status.textContent = "Please fill in your name, a valid email and a few project details."; status.classList.remove("is-ok"); return; }

      const data = new FormData(form);
      const services = data.getAll("services").join(", ") || "Not specified";
      const payload = {
        type: data.get("client_type"), services,
        name: data.get("name"), email: data.get("email"),
        company: data.get("company"), budget: data.get("budget") || "Not sure yet",
        message: data.get("message")
      };

      if (window.FORM_ENDPOINT) {
        status.textContent = "Sending…";
        try {
          const res = await fetch(window.FORM_ENDPOINT, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(payload) });
          if (!res.ok) throw new Error();
          form.reset();
          status.textContent = "Thanks. We'll be in touch within one business day.";
          status.classList.add("is-ok");
        } catch {
          status.textContent = "Something went wrong. Please email info@ataflexsolutions.com directly.";
        }
      } else {
        const body = `Type: ${payload.type}\nServices: ${payload.services}\nName: ${payload.name}\nEmail: ${payload.email}\nCompany: ${payload.company}\nBudget: ${payload.budget}\n\n${payload.message}`;
        window.location.href = `mailto:info@ataflexsolutions.com?subject=${encodeURIComponent("New enquiry — " + payload.name)}&body=${encodeURIComponent(body)}`;
        status.textContent = "Opening your email app…";
        status.classList.add("is-ok");
      }
    });
    $$("[required]", form).forEach((f) => f.addEventListener("input", () => f.closest(".field").classList.remove("has-error")));
  }

  window.addEventListener("load", () => hasGSAP && ScrollTrigger.refresh());
})();
