/* Click2Ship - small, presentation-friendly enhancements (no backend required) */

(() => {
  const STORAGE_KEYS = {
    theme: "c2s.theme",
    lastTrackingId: "c2s.lastTrackingId",
  };

  const qs = (sel, root = document) => root.querySelector(sel);
  const qsa = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  function prefersReducedMotion() {
    return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function setTheme(theme) {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem(STORAGE_KEYS.theme, theme);
    } catch {
      // ignore storage errors
    }
    const btn = qs("[data-theme-toggle]");
    if (btn) {
      const isDark = theme === "dark";
      btn.setAttribute("aria-pressed", String(isDark));
      btn.title = isDark ? "Switch to light mode" : "Switch to dark mode";
      btn.textContent = isDark ? "☀️" : "🌙";
    }
  }

  function initTheme() {
    let saved = null;
    try {
      saved = localStorage.getItem(STORAGE_KEYS.theme);
    } catch {
      saved = null;
    }

    const systemDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    const theme = saved || (systemDark ? "dark" : "light");
    setTheme(theme);

    const toggle = qs("[data-theme-toggle]");
    if (toggle) {
      toggle.addEventListener("click", () => {
        const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
        setTheme(next);
        toast(next === "dark" ? "Dark mode on" : "Light mode on", { icon: "✨" });
      });
    }
  }

  function initMobileNav() {
    const burger = qs("[data-nav-toggle]");
    const nav = qs("#pin-main-nav");
    if (!burger || !nav) return;

    const setOpen = (open) => {
      nav.classList.toggle("is-open", open);
      burger.setAttribute("aria-expanded", String(open));
      document.body.classList.toggle("nav-open", open);
    };

    burger.addEventListener("click", () => setOpen(!nav.classList.contains("is-open")));

    // close on link click (nice for mobile)
    nav.addEventListener("click", (e) => {
      const a = e.target.closest("a");
      if (!a) return;
      setOpen(false);
    });

    // close on escape
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") setOpen(false);
    });
  }

  function initScrollProgress() {
    const bar = document.createElement("div");
    bar.className = "scroll-progress";
    bar.innerHTML = '<div class="scroll-progress__bar" aria-hidden="true"></div>';
    document.body.appendChild(bar);

    const inner = qs(".scroll-progress__bar", bar);
    const onScroll = () => {
      const doc = document.documentElement;
      const scrollTop = doc.scrollTop || document.body.scrollTop;
      const height = (doc.scrollHeight || document.body.scrollHeight) - doc.clientHeight;
      const pct = height > 0 ? Math.min(1, Math.max(0, scrollTop / height)) : 0;
      inner.style.transform = `scaleX(${pct})`;
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  function initReveal() {
    if (prefersReducedMotion()) return;

    const revealEls = [
      ...qsa(".section"),
      ...qsa(".card"),
      ...qsa(".featured-banner"),
      ...qsa(".product-card"),
    ];

    revealEls.forEach((el) => el.classList.add("reveal"));

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "20px 0px -10% 0px" }
    );

    revealEls.forEach((el) => io.observe(el));
  }

  function mountToastRoot() {
    let root = qs(".toast-root");
    if (root) return root;
    root = document.createElement("div");
    root.className = "toast-root";
    root.setAttribute("aria-live", "polite");
    root.setAttribute("aria-relevant", "additions");
    document.body.appendChild(root);
    return root;
  }

  function toast(message, opts = {}) {
    const root = mountToastRoot();
    const t = document.createElement("div");
    t.className = "toast";
    const icon = opts.icon ? `<span class="toast__icon" aria-hidden="true">${opts.icon}</span>` : "";
    t.innerHTML = `${icon}<div class="toast__text">${escapeHtml(String(message))}</div>`;
    root.appendChild(t);

    // animate in (CSS handles transition)
    requestAnimationFrame(() => t.classList.add("is-in"));

    const ttl = typeof opts.ttl === "number" ? opts.ttl : 2600;
    window.setTimeout(() => {
      t.classList.remove("is-in");
      window.setTimeout(() => t.remove(), 260);
    }, ttl);
  }

  function escapeHtml(str) {
    return str.replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
  }

  function setButtonLoading(btn, loading, label) {
    if (!btn) return;
    const prev = btn.dataset.prevText || btn.textContent || "";
    if (!btn.dataset.prevText) btn.dataset.prevText = prev;
    btn.disabled = loading;
    btn.classList.toggle("is-loading", loading);
    btn.textContent = loading ? (label || "Loading...") : btn.dataset.prevText;
  }

  function ensureFieldErrorEl(input) {
    const parent = input.closest("label") || input.parentElement;
    if (!parent) return null;
    let el = parent.querySelector(".field-error");
    if (!el) {
      el = document.createElement("div");
      el.className = "field-error";
      el.setAttribute("aria-live", "polite");
      parent.appendChild(el);
    }
    return el;
  }

  function validateEmail(value) {
    const v = String(value || "").trim();
    if (!v) return "Email is required.";
    // intentionally simple for demo
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return "Enter a valid email (example: name@gmail.com).";
    return "";
  }

  function validatePassword(value) {
    const v = String(value || "");
    if (!v) return "Password is required.";
    if (v.length < 6) return "Password must be at least 6 characters.";
    return "";
  }

  function wireFormValidation(form) {
    if (!form) return;

    const email = qs('input[type="email"]', form);
    const password = qs('input[type="password"]', form);

    const run = () => {
      let ok = true;
      if (email) {
        const msg = validateEmail(email.value);
        const err = ensureFieldErrorEl(email);
        if (err) err.textContent = msg;
        email.classList.toggle("is-invalid", Boolean(msg));
        ok = ok && !msg;
      }
      if (password) {
        const msg = validatePassword(password.value);
        const err = ensureFieldErrorEl(password);
        if (err) err.textContent = msg;
        password.classList.toggle("is-invalid", Boolean(msg));
        ok = ok && !msg;
      }
      return ok;
    };

    form.addEventListener("input", (e) => {
      if (e.target && (e.target.matches('input[type="email"]') || e.target.matches('input[type="password"]'))) {
        run();
      }
    });

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!run()) {
        toast("Fix the highlighted fields.", { icon: "⚠️" });
        return;
      }

      const btn = qs('button[type="submit"]', form);
      setButtonLoading(btn, true, "Sending...");

      window.setTimeout(() => {
        setButtonLoading(btn, false);
        form.reset();
        toast("Done! Thanks — saved for demo.", { icon: "✅" });
        // close sign-in modal if it's that form
        if (location.hash === "#signin") location.hash = "";
      }, 900);
    });
  }

  function initButtonClickFX() {
    document.addEventListener("click", (e) => {
      const btn = e.target.closest(".btn, button");
      if (!btn) return;
      btn.classList.remove("btn-pop");
      // force reflow so animation can re-run
      // eslint-disable-next-line no-unused-expressions
      btn.offsetWidth;
      btn.classList.add("btn-pop");
    });
  }

  function initTrackingDemo() {
    const form = qs("#tracking-form");
    const input = qs("#tracking-id");
    const out = qs("#tracking-result");
    if (!form || !input || !out) return;

    const dummy = {
      C2S123: { status: "In transit", eta: "2 days", location: "Delhi Hub" },
      C2S777: { status: "Out for delivery", eta: "Today", location: "Local facility" },
      C2S404: { status: "Label created", eta: "3 days", location: "Warehouse" },
    };

    try {
      const last = localStorage.getItem(STORAGE_KEYS.lastTrackingId);
      if (last) input.value = last;
    } catch {
      // ignore
    }

    const render = (id) => {
      const key = String(id || "").trim().toUpperCase();
      const data = dummy[key];
      if (!key) {
        out.innerHTML = "";
        return;
      }
      if (!data) {
        out.innerHTML = `<div class="tracking-line"><strong>${escapeHtml(key)}</strong> not found. Try <code>C2S123</code> or <code>C2S777</code>.</div>`;
        return;
      }
      out.innerHTML = `
        <div class="tracking-grid">
          <div class="tracking-pill">${escapeHtml(data.status)}</div>
          <div class="tracking-line"><span class="muted">Current:</span> <strong>${escapeHtml(data.location)}</strong></div>
          <div class="tracking-line"><span class="muted">ETA:</span> <strong>${escapeHtml(data.eta)}</strong></div>
        </div>
      `;
    };

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const id = input.value;
      try {
        localStorage.setItem(STORAGE_KEYS.lastTrackingId, id);
      } catch {
        // ignore
      }
      render(id);
      toast("Tracking updated", { icon: "📦" });
    });

    render(input.value);
  }

  window.addEventListener("DOMContentLoaded", () => {
    initTheme();
    initMobileNav();
    initScrollProgress();
    initReveal();
    initButtonClickFX();
    wireFormValidation(qs(".newsletter-form"));
    wireFormValidation(qs(".signin-form"));
    initTrackingDemo();
  });
})();

