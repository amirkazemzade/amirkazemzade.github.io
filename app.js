(() => {
  "use strict";

  const data = window.CAREER_DATA;
  if (!data) return;

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let isMotionPaused = prefersReducedMotion.matches;

  /* --------------------------------------------------------------------------
     1. Hydrate Profile, Metrics, Marquee, Timeline & Projects
     -------------------------------------------------------------------------- */
  function hydrateProfile() {
    document.querySelectorAll("[data-profile]").forEach((el) => {
      const key = el.getAttribute("data-profile");
      if (data.profile[key]) {
        el.textContent = data.profile[key];
      }
    });

    document.querySelectorAll("[data-link]").forEach((el) => {
      const key = el.getAttribute("data-link");
      if (data.profile[key]) {
        const href = key === "email" ? `mailto:${data.profile[key]}` : data.profile[key];
        el.setAttribute("href", href);
      }
    });
  }

  function renderMetrics() {
    const container = document.getElementById("hero-metrics");
    if (!container) return;
    container.innerHTML = data.metrics
      .map(
        (m) => `
        <div class="hero-metric-item">
          <dt>${escapeHtml(m.label)}</dt>
          <dd>${escapeHtml(m.value)}</dd>
        </div>`
      )
      .join("");
  }

  function renderMarquee() {
    const track = document.getElementById("tech-marquee");
    if (!track) return;
    const pills = data.techStack
      .map((item) => `<span class="marquee-pill">${escapeHtml(item)}</span>`)
      .join("");
    // Duplicate sequence so CSS translateX(-50%) loops seamlessly
    track.innerHTML = pills + pills;
  }

  function renderTimeline() {
    const container = document.getElementById("career-timeline");
    if (!container) return;
    container.querySelectorAll(".timeline-card").forEach((el) => el.remove());
    const cardsHtml = data.timeline
      .map(
        (item) => `
        <article class="timeline-card scroll-reveal">
          <div class="timeline-card__meta">
            <span class="timeline-period">${escapeHtml(item.period)}</span>
            <span class="timeline-era">${escapeHtml(item.era)}</span>
          </div>
          <h3>${escapeHtml(item.title)}</h3>
          <p>${escapeHtml(item.summary)}</p>
          <ul class="timeline-highlights">
            ${item.highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join("")}
          </ul>
        </article>`
      )
      .join("");
    container.insertAdjacentHTML("beforeend", cardsHtml);
  }

  function renderProjects() {
    const grid = document.getElementById("projects-grid");
    if (!grid) return;
    grid.innerHTML = data.projects
      .map(
        (p) => `
        <article class="project-card scroll-reveal" data-project-id="${escapeHtml(p.id)}">
          <div>
            <span class="project-tag">${escapeHtml(p.tag)}</span>
            <h3 class="project-title">${escapeHtml(p.title)}</h3>
            <p class="project-subtitle">${escapeHtml(p.subtitle)}</p>
            <div class="project-impact">◆ ${escapeHtml(p.impact)}</div>
            <div class="chip-row">
              ${p.stack.map((tech) => `<span class="tech-chip">${escapeHtml(tech)}</span>`).join("")}
            </div>
          </div>
          <div class="project-footer">
            <span class="project-tag">${escapeHtml(p.metrics[0].label)}: ${escapeHtml(p.metrics[0].value)}</span>
            <div class="project-footer-actions">
              <button type="button" class="btn btn--sm btn--primary" data-preview-project="${escapeHtml(p.id)}">
                Preview in 3D
              </button>
              <button type="button" class="btn btn--sm btn--ghost" data-open-project="${escapeHtml(p.id)}">
                Inspect Architecture
              </button>
            </div>
          </div>
        </article>`
      )
      .join("");
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  /* --------------------------------------------------------------------------
     2. Motion Pause / Play Control (WCAG 2.2.2)
     -------------------------------------------------------------------------- */
  const motionToggleBtn = document.getElementById("motion-toggle");
  const motionToggleLabel = motionToggleBtn?.querySelector(".motion-toggle__label");

  function syncMotionUi() {
    document.body.classList.toggle("motion-paused", isMotionPaused);
    if (motionToggleLabel) {
      motionToggleLabel.textContent = isMotionPaused ? "Play Motion" : "Pause Motion";
    }
    if (isMotionPaused) {
      const tiltWrap = document.getElementById("device-tilt");
      if (tiltWrap) tiltWrap.style.transform = "";
    }
    window.dispatchEvent(
      new CustomEvent("motion:change", { detail: { paused: isMotionPaused } })
    );
  }

  motionToggleBtn?.addEventListener("click", () => {
    isMotionPaused = !isMotionPaused;
    syncMotionUi();
  });

  prefersReducedMotion.addEventListener("change", (event) => {
    isMotionPaused = event.matches;
    syncMotionUi();
  });

  /* --------------------------------------------------------------------------
     3. Ambient Constellation Canvas (Android Node Grid)
     -------------------------------------------------------------------------- */
  function initBackgroundCanvas() {
    const canvas = document.getElementById("bg-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let nodes = [];
    const nodeCount = 34;

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (nodes.length === 0) {
        nodes = Array.from({ length: nodeCount }, () => ({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.35,
          vy: (Math.random() - 0.5) * 0.35,
          r: Math.random() * 1.8 + 1,
        }));
      }
    }

    function drawFrame() {
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < nodes.length; i += 1) {
        const a = nodes[i];
        if (!isMotionPaused) {
          a.x += a.vx;
          a.y += a.vy;
          if (a.x < 0 || a.x > width) a.vx *= -1;
          if (a.y < 0 || a.y > height) a.vy *= -1;
        }

        ctx.beginPath();
        ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(61, 220, 132, 0.48)";
        ctx.fill();

        for (let j = i + 1; j < nodes.length; j += 1) {
          const b = nodes[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 145) {
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.strokeStyle = `rgba(56, 189, 248, ${(1 - dist / 145) * 0.14})`;
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }
      }

      requestAnimationFrame(drawFrame);
    }

    resize();
    window.addEventListener("resize", resize, { passive: true });
    requestAnimationFrame(drawFrame);
  }

  /* --------------------------------------------------------------------------
     4. Interactive Android Device Simulator & 3D Tilt
     -------------------------------------------------------------------------- */
  function initPhoneSimulator() {
    const timeEl = document.getElementById("phone-time");
    if (timeEl) {
      const updateClock = () => {
        const now = new Date();
        timeEl.textContent = now.toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        });
      };
      updateClock();
      setInterval(updateClock, 30_000);
    }

    // Bottom tab switching inside the phone
    const tabButtons = document.querySelectorAll("[data-phone-tab]");
    const panels = document.querySelectorAll("[data-phone-panel]");
    const screenTitle = document.getElementById("phone-screen-title");

    tabButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = btn.getAttribute("data-phone-tab");
        const title = btn.getAttribute("data-title");

        tabButtons.forEach((b) => {
          const active = b === btn;
          b.classList.toggle("is-active", active);
          b.setAttribute("aria-selected", String(active));
        });

        panels.forEach((panel) => {
          const match = panel.getAttribute("data-phone-panel") === target;
          panel.hidden = !match;
          panel.classList.toggle("is-active", match);
        });

        if (screenTitle && title) {
          screenTitle.textContent = title;
        }
      });
    });

    // Interactive Material 3 widgets inside Compose view
    const shaderToggle = document.getElementById("demo-shader-toggle");
    const heroCard = document.querySelector(".m3-hero-card");
    if (shaderToggle && heroCard) {
      heroCard.classList.add("has-shader-glow");
      shaderToggle.addEventListener("click", () => {
        const isOn = shaderToggle.classList.toggle("is-on");
        heroCard.classList.toggle("has-shader-glow", isOn);
        const stateEl = shaderToggle.querySelector("strong");
        if (stateEl) stateEl.textContent = isOn ? "Release" : "Debug";
      });
    }

    const springBtn = document.getElementById("demo-haptic-btn");
    const springCountEl = document.getElementById("demo-spring-count");
    let slotB = false;
    springBtn?.addEventListener("click", () => {
      slotB = !slotB;
      springBtn.classList.toggle("is-on", slotB);
      if (springCountEl) springCountEl.textContent = slotB ? "Slot B" : "Slot A";
      if (heroCard && !isMotionPaused) {
        heroCard.classList.add("spring-pop");
        setTimeout(() => heroCard.classList.remove("spring-pop"), 220);
      }
    });

    // Live frame-timing bars animation
    const perfBars = document.querySelectorAll("#perf-bars span");
    if (perfBars.length > 0) {
      setInterval(() => {
        if (isMotionPaused) return;
        perfBars.forEach((bar) => {
          const pct = Math.floor(32 + Math.random() * 44);
          bar.style.setProperty("--h", `${pct}%`);
        });
      }, 1200);
    }

    // 3D pointer tilt on desktop
    const heroStage = document.querySelector(".hero-stage");
    const tiltWrap = document.getElementById("device-tilt");
    if (heroStage && tiltWrap) {
      let rafId = null;
      heroStage.addEventListener("pointermove", (e) => {
        if (isMotionPaused || e.pointerType !== "mouse") return;
        const rect = heroStage.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width - 0.5;
        const y = (e.clientY - rect.top) / rect.height - 0.5;
        if (rafId) cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(() => {
          tiltWrap.style.transform = `rotateY(${x * 14}deg) rotateX(${-y * 12}deg)`;
        });
      });

      heroStage.addEventListener("pointerleave", () => {
        if (rafId) cancelAnimationFrame(rafId);
        tiltWrap.style.transform = "";
      });
    }

    // Hero quick form-factor switcher (Phone / Z Fold / Book Window) + Studio deep-link
    const heroDevice = document.getElementById("hero-device");
    const heroFormBtns = document.querySelectorAll("[data-hero-form]");
    const formToStudioDevice = {
      phone: "pixel-phone",
      fold: "z-fold-8",
      book: "google-book",
    };
    let activeHeroForm = "phone";

    let duoAnimTimer = null;
    heroFormBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const mode = btn.getAttribute("data-hero-form");
        if (!mode) return;
        activeHeroForm = mode;
        heroDevice?.setAttribute("data-hero-mode", mode);
        if (heroDevice) {
          heroDevice.classList.remove("is-duo-fold-anim");
          if (duoAnimTimer) clearTimeout(duoAnimTimer);
          if (mode === "fold" && !isMotionPaused) {
            void heroDevice.offsetWidth;
            heroDevice.classList.add("is-duo-fold-anim");
            duoAnimTimer = setTimeout(() => {
              heroDevice.classList.remove("is-duo-fold-anim");
            }, 440);
          }
        }
        heroFormBtns.forEach((b) => b.classList.toggle("is-active", b === btn));
      });
    });

    const launchBtn = document.querySelector("[data-launch-studio]");
    launchBtn?.addEventListener("click", () => {
      window.dispatchEvent(
        new CustomEvent("simulator:preview", {
          detail: { deviceId: formToStudioDevice[activeHeroForm] || "z-fold-8" },
        })
      );
    });
  }

  /* --------------------------------------------------------------------------
     5. Spotlight Hover & Scroll-Driven Fallbacks
     -------------------------------------------------------------------------- */
  function initProjectSpotlights() {
    document.querySelectorAll(".project-card").forEach((card) => {
      card.addEventListener("pointermove", (e) => {
        if (isMotionPaused) return;
        const rect = card.getBoundingClientRect();
        card.style.setProperty("--mouse-x", `${e.clientX - rect.left}px`);
        card.style.setProperty("--mouse-y", `${e.clientY - rect.top}px`);
      });
    });
  }

  function initScrollFallbacks() {
    // Fallback for top scroll progress bar
    if (!CSS.supports("(animation-timeline: scroll()) and (animation-range: 0% 100%)")) {
      const updateProgress = () => {
        const scrollable = document.documentElement.scrollHeight - window.innerHeight;
        const ratio = scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0;
        document.documentElement.style.setProperty("--scroll-progress", ratio.toFixed(4));
      };
      window.addEventListener("scroll", updateProgress, { passive: true });
      updateProgress();
    }

    // Fallback for view-timeline scroll reveals
    const supportsViewTimeline = CSS.supports("(animation-timeline: view()) and (animation-range: entry)");
    if (!supportsViewTimeline && !prefersReducedMotion.matches) {
      const elements = document.querySelectorAll(".scroll-reveal");
      elements.forEach((el) => el.classList.add("is-fallback-hidden"));

      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
              observer.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.14 }
      );

      elements.forEach((el) => observer.observe(el));
    }
  }

  /* --------------------------------------------------------------------------
     6. Top-Layer Project Modal (<dialog>) with @starting-style Exit Fallback
     -------------------------------------------------------------------------- */
  let supportsDisplayTransition;
  function canTransitionDisplay() {
    if (supportsDisplayTransition !== undefined) return supportsDisplayTransition;
    if (!window.CSS?.supports?.("transition-behavior", "allow-discrete") || !document.body) {
      return false;
    }
    const probe = document.createElement("div");
    probe.style.cssText = "transition: display 1s allow-discrete !important; display: block;";
    document.body.appendChild(probe);
    getComputedStyle(probe).display;
    probe.style.display = "none";
    supportsDisplayTransition = getComputedStyle(probe).display === "block";
    probe.remove();
    return supportsDisplayTransition;
  }

  function supportsTopLayerExit() {
    return window.CSS?.supports?.("overlay", "auto") && canTransitionDisplay();
  }

  async function closeTopLayer(dialogEl) {
    if (!dialogEl.open) return;
    if (!supportsTopLayerExit()) {
      dialogEl.setAttribute("data-closing", "");
      const animations = dialogEl.getAnimations({ subtree: true });
      if (animations.length > 0) {
        await Promise.race([
          Promise.allSettled(animations.map((a) => a.finished)),
          new Promise((r) => setTimeout(r, 600)),
        ]);
      }
      if (!dialogEl.hasAttribute("data-closing")) return;
      dialogEl.removeAttribute("data-closing");
    }
    dialogEl.close();
  }

  function initProjectDialog() {
    const dialog = document.getElementById("project-dialog");
    const closeBtn = document.getElementById("dialog-close-btn");
    if (!dialog) return;

    function openProject(projectId) {
      const project = data.projects.find((p) => p.id === projectId);
      if (!project) return;

      document.getElementById("dialog-tag").textContent = project.tag;
      document.getElementById("dialog-title").textContent = project.title;
      document.getElementById("dialog-subtitle").textContent = project.subtitle;
      document.getElementById("dialog-summary").textContent = project.summary;
      document.getElementById("dialog-code").textContent = project.codeSnippet;

      document.getElementById("dialog-metrics").innerHTML = project.metrics
        .map(
          (m) => `
          <div class="dialog-metric-box">
            <small>${escapeHtml(m.label)}</small>
            <strong>${escapeHtml(m.value)}</strong>
          </div>`
        )
        .join("");

      document.getElementById("dialog-architecture").innerHTML = project.architecture
        .map((line) => `<li>${escapeHtml(line)}</li>`)
        .join("");

      document.getElementById("dialog-stack").innerHTML = project.stack
        .map((tech) => `<span class="tech-chip">${escapeHtml(tech)}</span>`)
        .join("");

      dialog.removeAttribute("data-closing");
      dialog.showModal();
    }

    document.addEventListener("click", (e) => {
      const previewBtn = e.target.closest("[data-preview-project]");
      if (previewBtn) {
        const appId = previewBtn.getAttribute("data-preview-project");
        window.dispatchEvent(
          new CustomEvent("simulator:preview", { detail: { appId } })
        );
        document.getElementById("studio")?.scrollIntoView({ behavior: "smooth" });
        return;
      }

      const btn = e.target.closest("[data-open-project]");
      if (btn) {
        openProject(btn.getAttribute("data-open-project"));
      }
    });

    closeBtn?.addEventListener("click", () => closeTopLayer(dialog));

    dialog.addEventListener("cancel", (e) => {
      e.preventDefault();
      closeTopLayer(dialog);
    });

    dialog.addEventListener("click", (e) => {
      if (e.target === dialog) {
        closeTopLayer(dialog);
      }
    });
  }

  /* --------------------------------------------------------------------------
     7. IDE Code Tabs & Clipboard Actions
     -------------------------------------------------------------------------- */
  function initCodeLab() {
    const tabs = document.querySelectorAll("[data-code-tab]");
    const filenameEl = document.getElementById("ide-filename");
    const langEl = document.getElementById("ide-language");
    const codeEl = document.getElementById("ide-code-content");
    const copyBtn = document.getElementById("copy-code-btn");

    let activeKey = "compose";

    function selectTab(key) {
      const snippet = data.codeTabs[key];
      if (!snippet) return;
      activeKey = key;
      tabs.forEach((t) => {
        const match = t.getAttribute("data-code-tab") === key;
        t.classList.toggle("is-active", match);
        t.setAttribute("aria-selected", String(match));
      });
      if (filenameEl) filenameEl.textContent = snippet.filename;
      if (langEl) langEl.textContent = snippet.language;
      if (codeEl) codeEl.textContent = snippet.code;
    }

    tabs.forEach((tab) => {
      tab.addEventListener("click", () => selectTab(tab.getAttribute("data-code-tab")));
    });

    selectTab(activeKey);

    copyBtn?.addEventListener("click", async () => {
      const text = data.codeTabs[activeKey]?.code || "";
      try {
        await navigator.clipboard.writeText(text);
        copyBtn.textContent = "Copied!";
        setTimeout(() => {
          copyBtn.textContent = "Copy Snippet";
        }, 1600);
      } catch {
        copyBtn.textContent = "Copy Failed";
      }
    });
  }

  /* --------------------------------------------------------------------------
     Boot
     -------------------------------------------------------------------------- */
  function initMobileNav() {
    const header = document.querySelector(".site-header");
    const toggle = document.getElementById("mobile-nav-toggle");
    const nav = document.getElementById("site-nav");
    if (!header || !toggle || !nav) return;

    const desktopMedia = window.matchMedia("(min-width: 769px)");

    function setOpen(nextOpen, { restoreFocus = false } = {}) {
      header.classList.toggle("is-mobile-open", nextOpen);
      toggle.setAttribute("aria-expanded", String(nextOpen));
      if (!nextOpen && restoreFocus) {
        toggle.focus();
      }
    }

    toggle.addEventListener("click", () => {
      const isOpen = header.classList.contains("is-mobile-open");
      setOpen(!isOpen);
    });

    nav.addEventListener("click", (event) => {
      if (event.target.closest("a")) {
        setOpen(false);
      }
    });

    document.addEventListener("click", (event) => {
      if (header.classList.contains("is-mobile-open") && !header.contains(event.target)) {
        setOpen(false);
      }
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && header.classList.contains("is-mobile-open")) {
        const wasInsideNav = nav.contains(document.activeElement);
        setOpen(false, { restoreFocus: wasInsideNav });
      }
    });

    desktopMedia.addEventListener("change", (event) => {
      if (event.matches && header.classList.contains("is-mobile-open")) {
        setOpen(false);
      }
    });
  }

  // ── Boot ──────────────────────────────────────────────────────────────────────
  hydrateProfile();
  renderMetrics();
  renderMarquee();
  renderTimeline();
  renderProjects();
  syncMotionUi();
  initMobileNav();
  initBackgroundCanvas();
  initPhoneSimulator();
  initProjectSpotlights();
  initScrollFallbacks();
  initProjectDialog();
  initCodeLab();
})();
