/* ==========================================================================
   Nandhana R — Portfolio interactions
   No dependencies. All features respect prefers-reduced-motion.
   ========================================================================== */
(() => {
  "use strict";

  const doc = document.documentElement;
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const prefersReduced = () => reduceMotion.matches;
  const clamp = (v, min, max) => Math.min(Math.max(v, min), max);
  const CONFIG = window.PORTFOLIO_CONFIG || {};

  /* ---------- Footer year ---------- */
  const yearEl = $("#year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* ---------- Scroll reveal ---------- */
  function initReveal() {
    const els = $$("[data-reveal]");
    if (!els.length) return;
    if (prefersReduced() || !("IntersectionObserver" in window)) {
      els.forEach((el) => el.classList.add("is-visible"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            io.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.1, rootMargin: "0px 0px -6% 0px" }
    );
    els.forEach((el) => io.observe(el));
  }

  /* ---------- Animated counters (factual numbers only) ---------- */
  function initCounters() {
    const els = $$("[data-counter]");
    if (!els.length) return;

    const animate = (el) => {
      const target = parseInt(el.dataset.counter, 10) || 0;
      if (prefersReduced()) {
        el.textContent = String(target);
        return;
      }
      const duration = 1300;
      const start = performance.now();
      const step = (now) => {
        const p = clamp((now - start) / duration, 0, 1);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = String(Math.round(eased * target));
        if (p < 1) requestAnimationFrame(step);
        else el.textContent = String(target);
      };
      el.textContent = "0";
      requestAnimationFrame(step);
    };

    if (!("IntersectionObserver" in window)) {
      els.forEach(animate);
      return;
    }
    const seen = new WeakSet();
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && !seen.has(entry.target)) {
            seen.add(entry.target);
            animate(entry.target);
            io.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.4 }
    );
    els.forEach((el) => io.observe(el));
  }

  /* ---------- Typing effect ---------- */
  function initTyping() {
    const el = $("#typed-role");
    if (!el) return;
    const roles = [
      "Cybersecurity Engineer",
      "VAPT Specialist",
      "Application Security Tester",
      "Mobile Security Enthusiast",
    ];
    if (prefersReduced()) {
      el.textContent = roles[0];
      return;
    }
    const TYPE = 72;
    const DELETE = 36;
    const HOLD = 1900;
    const GAP = 340;
    let roleIndex = 0;
    let charIndex = roles[0].length;
    let deleting = true;

    function tick() {
      const current = roles[roleIndex];
      if (deleting) {
        charIndex--;
        el.textContent = current.slice(0, Math.max(charIndex, 0));
        if (charIndex <= 0) {
          deleting = false;
          roleIndex = (roleIndex + 1) % roles.length;
          setTimeout(tick, GAP);
        } else {
          setTimeout(tick, DELETE);
        }
      } else {
        charIndex++;
        el.textContent = current.slice(0, charIndex);
        if (charIndex >= current.length) {
          deleting = true;
          setTimeout(tick, HOLD);
        } else {
          setTimeout(tick, TYPE);
        }
      }
    }
    setTimeout(tick, HOLD);
  }

  /* ---------- Navigation: mobile menu + smooth scroll ---------- */
  let menuOpen = false;
  const menu = $("#mobile-menu");
  const navToggle = $("#nav-toggle");

  function setMenu(open, focusToggle) {
    if (!menu || !navToggle) return;
    menuOpen = open;
    menu.classList.toggle("open", open);
    menu.setAttribute("aria-hidden", String(!open));
    navToggle.setAttribute("aria-expanded", String(open));
    navToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    if ("inert" in menu) menu.inert = !open;
    document.body.classList.toggle("nav-open", open);
    if (open) {
      const first = menu.querySelector("a");
      if (first) first.focus({ preventScroll: true });
    } else if (focusToggle) {
      navToggle.focus({ preventScroll: true });
    }
  }

  function initNav() {
    if (menu && navToggle) {
      if ("inert" in menu) menu.inert = true;
      navToggle.addEventListener("click", () => setMenu(!menuOpen));
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && menuOpen) setMenu(false, true);
      });
      window.addEventListener("resize", () => {
        if (menuOpen && window.innerWidth > 1120) setMenu(false, false);
      });
    }

    // Smooth scroll for all in-page anchors
    $$('a[href^="#"]').forEach((link) => {
      link.addEventListener("click", (e) => {
        const hash = link.getAttribute("href");
        if (!hash || hash === "#") return;
        const target = document.getElementById(hash.slice(1));
        if (!target) return;
        e.preventDefault();
        if (menuOpen) setMenu(false, false);
        const top = target.getBoundingClientRect().top + window.scrollY - 82;
        window.scrollTo({ top: Math.max(top, 0), behavior: prefersReduced() ? "auto" : "smooth" });
        if (history.replaceState) history.replaceState(null, "", hash);
      });
    });

    const topBtn = $("#back-to-top");
    if (topBtn) {
      topBtn.addEventListener("click", () => {
        window.scrollTo({ top: 0, behavior: prefersReduced() ? "auto" : "smooth" });
      });
    }
  }

  /* ---------- Scroll UI: nav state, progress, scrollspy, parallax, timelines ---------- */
  function initScrollUI() {
    const nav = $("#site-nav");
    const bar = $("#scroll-progress-bar");
    const topBtn = $("#back-to-top");
    const parallaxEls = $$("[data-parallax]");
    const fills = [$("#exp-timeline-fill"), $("#edu-timeline-fill"), $("#process-timeline-fill")].filter((f) => f && f.parentElement);
    const sections = ["home", "about", "experience", "skills", "projects", "services", "certifications", "education", "contact"]
      .map((id) => document.getElementById(id))
      .filter(Boolean);
    let activeId = "";

    function setActive(id) {
      if (id === activeId) return;
      activeId = id;
      $$("[data-nav]").forEach((a) => {
        const on = a.dataset.nav === id;
        a.classList.toggle("active", on);
        if (on) a.setAttribute("aria-current", "location");
        else a.removeAttribute("aria-current");
      });
    }

    function update() {
      const y = window.scrollY || window.pageYOffset || 0;
      const vh = window.innerHeight;

      if (nav) nav.classList.toggle("scrolled", y > 24);

      if (bar) {
        const max = doc.scrollHeight - vh;
        bar.style.transform = `scaleX(${max > 0 ? clamp(y / max, 0, 1).toFixed(4) : 0})`;
      }

      let current = sections.length ? sections[0].id : "";
      const probe = y + Math.min(vh * 0.32, 220);
      for (const sec of sections) {
        if (sec.offsetTop <= probe) current = sec.id;
        else break;
      }
      if (sections.length && y + vh >= doc.scrollHeight - 2) current = sections[sections.length - 1].id;
      setActive(current);

      if (topBtn) topBtn.classList.toggle("show", y > Math.min(560, vh * 0.9));

      if (!prefersReduced()) {
        for (const el of parallaxEls) {
          const speed = parseFloat(el.dataset.parallax) || 0;
          if (y < vh * 1.25) el.style.transform = `translate3d(0, ${(y * speed).toFixed(1)}px, 0)`;
        }
      }

      for (const fill of fills) {
        const rect = fill.parentElement.getBoundingClientRect();
        const startY = vh * 0.86;
        const endY = vh * 0.38;
        const p = clamp((startY - rect.top) / (rect.height + (startY - endY)), 0, 1);
        fill.style.transform = `scaleY(${p.toFixed(3)})`;
      }
    }

    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        ticking = false;
        update();
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    window.addEventListener("load", update);
    update();
  }

  /* ---------- Expandable cards (experience + projects) ---------- */
  // Cards start closed. A card opens only when its top part has scrolled up
  // into the lower-middle of the screen, and closes again when it leaves.
  // Two thresholds stop fast open/close flapping.
  function initScrollExpand() {
    const cards = [$("#exp-1"), $("#exp-2"), ...$$(".project-card")].filter(Boolean);
    if (!cards.length) return;
    if (prefersReduced() || !("IntersectionObserver" in window)) {
      cards.forEach((card) => card.classList.add("open"));
      return;
    }

    let ticking = false;
    function update() {
      ticking = false;
      const vh = window.innerHeight;
      for (const card of cards) {
        const rect = card.getBoundingClientRect();
        const isOpen = card.classList.contains("open");
        const inZone = rect.top < vh * 0.62 && rect.bottom > vh * 0.2;
        const gone = rect.bottom < vh * 0.05 || rect.top > vh * 0.88;
        if (!isOpen && inZone) card.classList.add("open");
        else if (isOpen && gone) card.classList.remove("open");
      }
    }
    const schedule = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    };

    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    window.addEventListener("load", schedule);
    cards.forEach((card) =>
      card.addEventListener("transitionend", (e) => {
        if (e.propertyName === "grid-template-rows") schedule();
      })
    );
    update();
  }

  /* ---------- Freelance service cards: View Details ---------- */
  function initServiceCards() {
    const cards = $$(".service-card");
    if (!cards.length) return;

    cards.forEach((card) => {
      const btn = $(".service-toggle", card);
      const label = btn ? $(".toggle-label", btn) : null;
      const details = btn ? document.getElementById(btn.getAttribute("aria-controls")) : null;
      if (!btn || !details) return;
      const inner = details.firstElementChild;

      // Height is measured in pixels so the slide animation works inside the
      // flex card. Once open, height goes back to auto so text can reflow.
      details.addEventListener("transitionend", (e) => {
        if (e.propertyName === "height" && card.classList.contains("open")) {
          details.style.height = "auto";
        }
      });

      const setOpen = (open) => {
        card.classList.toggle("open", open);
        btn.setAttribute("aria-expanded", String(open));
        details.setAttribute("aria-hidden", String(!open));
        if (label) label.textContent = open ? "Hide Details" : "View Details";
        if (prefersReduced()) {
          details.style.height = open ? "auto" : "0px";
          return;
        }
        if (open) {
          details.style.height = (inner ? inner.scrollHeight : details.scrollHeight) + "px";
        } else {
          details.style.height = details.getBoundingClientRect().height + "px";
          void details.offsetHeight;
          details.style.height = "0px";
        }
      };
      setOpen(false);
      btn.addEventListener("click", () => setOpen(!card.classList.contains("open")));
    });
  }

  /* ---------- How I Work timeline (accordion steps) ---------- */
  function initProcessTimeline() {
    const items = $$(".process-item");
    if (!items.length) return;

    const setItem = (item, open) => {
      const head = $(".process-head", item);
      const body = head ? document.getElementById(head.getAttribute("aria-controls")) : null;
      if (!head || !body) return;
      item.classList.toggle("open", open);
      head.setAttribute("aria-expanded", String(open));
      body.setAttribute("aria-hidden", String(!open));
    };

    items.forEach((item, i) => {
      const head = $(".process-head", item);
      setItem(item, i === 0);
      if (!head) return;
      head.addEventListener("click", () => {
        const willOpen = !item.classList.contains("open");
        items.forEach((other) => setItem(other, other === item && willOpen));
      });
    });
  }

  /* ---------- "Request a Quote" links: preselect the service in the form ---------- */
  function initQuoteLinks() {
    const select = $("#inq-service");
    const note = $("#prefill-note");
    const links = $$("[data-service]");
    if (!select) return;

    links.forEach((link) => {
      link.addEventListener("click", () => {
        const value = link.dataset.service || "";
        const match = Array.from(select.options).some((o) => o.value === value);
        if (match) {
          select.value = value;
          const wrap = select.closest(".field");
          if (wrap && wrap.classList.contains("invalid")) wrap.classList.remove("invalid");
          if (note) {
            note.textContent = "Selected service: " + value + ". You can change it below.";
            note.hidden = false;
          }
        }
      });
    });
  }

  /* ---------- Skill tabs ---------- */
  function initTabs() {
    const tabs = $$('[role="tab"]');
    if (!tabs.length) return;

    function activateTab(index, focus) {
      tabs.forEach((tab, i) => {
        const active = i === index;
        tab.classList.toggle("active", active);
        tab.setAttribute("aria-selected", String(active));
        tab.tabIndex = active ? 0 : -1;
        const panel = document.getElementById(tab.dataset.tab);
        if (panel) {
          panel.classList.toggle("active", active);
          panel.hidden = !active;
        }
      });
      if (focus) tabs[index].focus();
    }

    tabs.forEach((tab, i) => {
      tab.addEventListener("click", () => activateTab(i, false));
      tab.addEventListener("keydown", (e) => {
        let next = null;
        if (e.key === "ArrowDown" || e.key === "ArrowRight") next = (i + 1) % tabs.length;
        else if (e.key === "ArrowUp" || e.key === "ArrowLeft") next = (i - 1 + tabs.length) % tabs.length;
        else if (e.key === "Home") next = 0;
        else if (e.key === "End") next = tabs.length - 1;
        if (next === null) return;
        e.preventDefault();
        activateTab(next, true);
      });
    });

    activateTab(0, false);
  }

  /* ---------- Contact form ---------- */
  function initContactForm() {
    const form = $("#contact-form");
    if (!form) return;

    const statusEl = $("#form-status");
    const fallback = $("#fallback-mail");
    const submitBtn = $("#cf-submit");
    const submitLabel = $("#cf-submit-label");
    const honeypot = $("#cf-botcheck");
    const formSub = $("#form-sub");
    const endpoint = typeof CONFIG.contactEndpoint === "string" ? CONFIG.contactEndpoint.trim() : "";
    const accessKey = typeof CONFIG.contactAccessKey === "string" ? CONFIG.contactAccessKey.trim() : "";
    const canSend = Boolean(endpoint && accessKey);
    const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    const fields = [
      {
        el: $("#cf-name"),
        err: $("#err-name"),
        validate: (v) => (v.trim().length >= 2 ? "" : "Please enter your name (at least 2 characters)."),
      },
      {
        el: $("#cf-email"),
        err: $("#err-email"),
        validate: (v) => (EMAIL_RE.test(v.trim()) ? "" : "Please enter a valid email address."),
      },
      {
        el: $("#cf-subject"),
        err: $("#err-subject"),
        validate: (v) => (v.trim().length >= 3 ? "" : "Please enter a subject (at least 3 characters)."),
      },
      {
        el: $("#cf-message"),
        err: $("#err-message"),
        validate: (v) => (v.trim().length >= 10 ? "" : "Please write a message (at least 10 characters)."),
      },
    ].filter((f) => f.el && f.err);

    if (formSub) {
      formSub.textContent = canSend
        ? "Fill in the fields below and press Send Message. Your message goes to nnandhana96@gmail.com."
        : "Fill in the fields below. Online sending is not set up yet, so you will get a ready-to-send email draft instead.";
    }

    function setFieldError(field, msg) {
      const wrap = field.el.closest(".field");
      if (wrap) wrap.classList.toggle("invalid", Boolean(msg));
      field.err.textContent = msg || "";
      if (msg) field.el.setAttribute("aria-invalid", "true");
      else field.el.removeAttribute("aria-invalid");
    }

    function validateField(field) {
      const msg = field.validate(field.el.value);
      setFieldError(field, msg);
      return !msg;
    }

    function setStatus(type, text) {
      if (!statusEl) return;
      statusEl.className = "form-status show " + type;
      statusEl.textContent = text;
    }

    function clearStatus() {
      if (!statusEl) return;
      statusEl.className = "form-status";
      statusEl.textContent = "";
    }

    function buildMailto() {
      const [name, email, subject, message] = fields.map((f) => f.el.value.trim());
      const body = `${message}\n\n— ${name}\n${email}`;
      return (
        "mailto:nnandhana96@gmail.com?subject=" +
        encodeURIComponent(subject) +
        "&body=" +
        encodeURIComponent(body)
      );
    }

    function showFallback() {
      if (!fallback) return;
      fallback.href = buildMailto();
      fallback.hidden = false;
    }

    function hideFallback() {
      if (fallback) fallback.hidden = true;
    }

    fields.forEach((field) => {
      field.el.addEventListener("blur", () => {
        if (field.el.value.trim() !== "" || field.el.closest(".field").classList.contains("invalid")) {
          validateField(field);
        }
      });
      field.el.addEventListener("input", () => {
        if (field.el.closest(".field").classList.contains("invalid")) validateField(field);
      });
    });

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      clearStatus();
      hideFallback();

      let firstInvalid = null;
      let valid = true;
      fields.forEach((field) => {
        if (!validateField(field)) {
          valid = false;
          if (!firstInvalid) firstInvalid = field.el;
        }
      });

      if (!valid) {
        setStatus("error", "Please fix the highlighted fields and try again.");
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      // No backend configured: validate, be honest, and offer a real mailto action.
      if (!canSend) {
        setStatus(
          "info",
          "Online sending is not set up yet, so your message was not sent. Use the button below to open a ready-to-send draft in your email app (nnandhana96@gmail.com)."
        );
        showFallback();
        return;
      }

      const payload = {
        access_key: accessKey,
        name: fields[0].el.value.trim(),
        email: fields[1].el.value.trim(),
        subject: "Portfolio message: " + fields[2].el.value.trim(),
        message: fields[3].el.value.trim(),
        from_name: "Nandhana R Portfolio",
        replyto: fields[1].el.value.trim(),
        // Spam trap: real people never tick this hidden box.
        botcheck: Boolean(honeypot && honeypot.checked),
      };

      submitBtn.disabled = true;
      submitBtn.classList.add("is-loading");
      submitLabel.textContent = "Sending…";
      setStatus("info", "Sending your message…");

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 15000);

      try {
        const res = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify(payload),
          signal: controller.signal,
        });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data || data.success !== true) {
          throw new Error((data && data.message) || "Request failed with status " + res.status);
        }

        clearStatus();
        setStatus("success", "Thank you! Your message was sent to Nandhana. She will reply to the email address you shared.");
        form.reset();
        fields.forEach((field) => setFieldError(field, ""));
      } catch (err) {
        setStatus(
          "error",
          "Your message could not be sent right now. Please try again, or use the button below to send it from your email app."
        );
        showFallback();
      } finally {
        clearTimeout(timer);
        submitBtn.disabled = false;
        submitBtn.classList.remove("is-loading");
        submitLabel.textContent = "Send Message";
      }
    });
  }

  /* ---------- Freelance project inquiry form ---------- */
  function initInquiryForm() {
    const form = $("#inquiry-form");
    if (!form) return;

    const statusEl = $("#inquiry-status");
    const fallback = $("#inquiry-fallback");
    const submitBtn = $("#inq-submit");
    const submitLabel = $("#inq-submit-label");
    const honeypot = $("#inq-botcheck");
    const formSub = $("#inquiry-sub");
    const note = $("#prefill-note");
    const endpoint = typeof CONFIG.contactEndpoint === "string" ? CONFIG.contactEndpoint.trim() : "";
    const accessKey = typeof CONFIG.contactAccessKey === "string" ? CONFIG.contactAccessKey.trim() : "";
    const canSend = Boolean(endpoint && accessKey);
    const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const URL_RE = /^https?:\/\/[^\s/$.?#].[^\s]*$/i;

    const fields = [
      {
        key: "name",
        el: $("#inq-name"),
        err: $("#err-inq-name"),
        validate: (v) => (v.trim().length >= 2 ? "" : "Please enter your full name (at least 2 characters)."),
      },
      {
        key: "email",
        el: $("#inq-email"),
        err: $("#err-inq-email"),
        validate: (v) => (EMAIL_RE.test(v.trim()) ? "" : "Please enter a valid email address."),
      },
      {
        key: "service",
        el: $("#inq-service"),
        err: $("#err-inq-service"),
        validate: (v) => (v.trim() ? "" : "Please select the service you need."),
      },
      {
        key: "website",
        el: $("#inq-website"),
        err: $("#err-inq-website"),
        validate: (v) => (!v.trim() || URL_RE.test(v.trim()) ? "" : "Please enter a full URL that starts with http:// or https://."),
      },
      {
        key: "timeline",
        el: $("#inq-timeline"),
        err: $("#err-inq-timeline"),
        validate: (v) => (v.trim() ? "" : "Please select an expected timeline."),
      },
      {
        key: "description",
        el: $("#inq-description"),
        err: $("#err-inq-description"),
        validate: (v) => (v.trim().length >= 10 ? "" : "Please describe your project (at least 10 characters)."),
      },
    ].filter((f) => f.el && f.err);
    const companyEl = $("#inq-company");

    if (formSub) {
      formSub.textContent = canSend
        ? "Fill in the fields below and press Send Inquiry. Your inquiry goes to nnandhana96@gmail.com."
        : "Fill in the fields below. Online sending is not set up yet, so you will get a ready-to-send email draft instead.";
    }

    function setFieldError(field, msg) {
      const wrap = field.el.closest(".field");
      if (wrap) wrap.classList.toggle("invalid", Boolean(msg));
      field.err.textContent = msg || "";
      if (msg) field.el.setAttribute("aria-invalid", "true");
      else field.el.removeAttribute("aria-invalid");
    }

    function validateField(field) {
      const msg = field.validate(field.el.value);
      setFieldError(field, msg);
      return !msg;
    }

    function setStatus(type, text) {
      if (!statusEl) return;
      statusEl.className = "form-status show " + type;
      statusEl.textContent = text;
    }

    function clearStatus() {
      if (!statusEl) return;
      statusEl.className = "form-status";
      statusEl.textContent = "";
    }

    function values() {
      const data = {};
      fields.forEach((f) => {
        data[f.key] = f.el.value.trim();
      });
      data.company = companyEl ? companyEl.value.trim() : "";
      return data;
    }

    function buildMailto() {
      const d = values();
      const subject = "Freelance inquiry: " + d.service + " — " + d.name;
      const lines = [
        "Full Name: " + d.name,
        "Email: " + d.email,
        "Company: " + (d.company || "Not provided"),
        "Service Required: " + d.service,
        "Website / Application URL: " + (d.website || "Not provided"),
        "Expected Timeline: " + d.timeline,
        "",
        "Project Description:",
        d.description,
      ];
      return (
        "mailto:nnandhana96@gmail.com?subject=" +
        encodeURIComponent(subject) +
        "&body=" +
        encodeURIComponent(lines.join("\n"))
      );
    }

    function showFallback() {
      if (!fallback) return;
      fallback.href = buildMailto();
      fallback.hidden = false;
    }

    function hideFallback() {
      if (fallback) fallback.hidden = true;
    }

    fields.forEach((field) => {
      const markInvalid = field.el.closest(".field").classList.contains("invalid");
      const evt = field.el.tagName === "SELECT" ? "change" : "input";
      field.el.addEventListener("blur", () => {
        if (field.el.value.trim() !== "" || markInvalid) validateField(field);
      });
      field.el.addEventListener(evt, () => {
        if (field.el.closest(".field").classList.contains("invalid")) validateField(field);
      });
    });

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      clearStatus();
      hideFallback();

      let firstInvalid = null;
      let valid = true;
      fields.forEach((field) => {
        if (!validateField(field)) {
          valid = false;
          if (!firstInvalid) firstInvalid = field.el;
        }
      });

      if (!valid) {
        setStatus("error", "Please fix the highlighted fields and try again.");
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      // No backend configured: validate, be honest, and offer a real mailto action.
      if (!canSend) {
        setStatus(
          "info",
          "Online sending is not set up yet, so your inquiry was not sent. Use the button below to open a ready-to-send draft in your email app (nnandhana96@gmail.com)."
        );
        showFallback();
        return;
      }

      const d = values();
      const payload = {
        access_key: accessKey,
        name: d.name,
        email: d.email,
        company: d.company || "Not provided",
        service: d.service,
        website: d.website || "Not provided",
        timeline: d.timeline,
        subject: "Freelance inquiry: " + d.service + " — " + d.name,
        message: [
          "Full Name: " + d.name,
          "Email: " + d.email,
          "Company: " + (d.company || "Not provided"),
          "Service Required: " + d.service,
          "Website / Application URL: " + (d.website || "Not provided"),
          "Expected Timeline: " + d.timeline,
          "",
          "Project Description:",
          d.description,
        ].join("\n"),
        from_name: "Nandhana R Portfolio",
        replyto: d.email,
        // Spam trap: real people never tick this hidden box.
        botcheck: Boolean(honeypot && honeypot.checked),
      };

      submitBtn.disabled = true;
      submitBtn.classList.add("is-loading");
      submitLabel.textContent = "Sending…";
      setStatus("info", "Sending your inquiry…");

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 15000);

      try {
        const res = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify(payload),
          signal: controller.signal,
        });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data || data.success !== true) {
          throw new Error((data && data.message) || "Request failed with status " + res.status);
        }

        clearStatus();
        setStatus("success", "Thank you! Your inquiry was sent to Nandhana. She will reply to the email address you shared.");
        form.reset();
        fields.forEach((field) => setFieldError(field, ""));
        if (note) note.hidden = true;
      } catch (err) {
        setStatus(
          "error",
          "Your inquiry could not be sent right now. Please try again, or use the button below to send it from your email app."
        );
        showFallback();
      } finally {
        clearTimeout(timer);
        submitBtn.disabled = false;
        submitBtn.classList.remove("is-loading");
        submitLabel.textContent = "Send Inquiry";
      }
    });
  }

  /* ---------- Particle network background ---------- */
  function initParticles() {
    const canvas = $("#net-canvas");
    if (!canvas || prefersReduced()) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let w = 0;
    let h = 0;
    let nodes = [];
    let raf = null;
    let resizeTimer = null;
    const pointer = { x: -9999, y: -9999, active: false };
    const LINK = 130;
    const POINTER_LINK = 190;

    function makeNode() {
      const cyan = Math.random() < 0.3;
      return {
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.3,
        vy: (Math.random() - 0.5) * 0.3,
        r: Math.random() * 1.4 + 0.7,
        color: cyan ? "0,217,255" : "96,165,250",
        pulse: Math.random() * Math.PI * 2,
      };
    }

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = w + "px";
      canvas.style.height = h + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const density = Math.round((w * h) / 25000);
      const target = clamp(Math.round(density * (w < 700 ? 0.6 : 1)), 20, 72);
      if (nodes.length > target) nodes.length = target;
      while (nodes.length < target) nodes.push(makeNode());
    }

    function frame() {
      raf = null;
      if (document.hidden) return;
      ctx.clearRect(0, 0, w, h);

      for (const n of nodes) {
        n.x += n.vx;
        n.y += n.vy;
        if (n.x < -20) n.x = w + 20;
        else if (n.x > w + 20) n.x = -20;
        if (n.y < -20) n.y = h + 20;
        else if (n.y > h + 20) n.y = -20;
      }

      ctx.lineWidth = 1;
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < LINK * LINK) {
            const alpha = (1 - Math.sqrt(d2) / LINK) * 0.26;
            ctx.strokeStyle = "rgba(70,170,255," + alpha.toFixed(3) + ")";
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }

      if (pointer.active) {
        for (const n of nodes) {
          const dx = n.x - pointer.x;
          const dy = n.y - pointer.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < POINTER_LINK * POINTER_LINK) {
            const alpha = (1 - Math.sqrt(d2) / POINTER_LINK) * 0.38;
            ctx.strokeStyle = "rgba(0,217,255," + alpha.toFixed(3) + ")";
            ctx.beginPath();
            ctx.moveTo(n.x, n.y);
            ctx.lineTo(pointer.x, pointer.y);
            ctx.stroke();
          }
        }
      }

      for (const n of nodes) {
        n.pulse += 0.02;
        const r = Math.max(n.r + Math.sin(n.pulse) * 0.3, 0.4);
        ctx.fillStyle = "rgba(" + n.color + ",0.85)";
        ctx.beginPath();
        ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!document.hidden) raf = requestAnimationFrame(frame);
    }

    function start() {
      if (raf === null && !document.hidden) raf = requestAnimationFrame(frame);
    }

    function stop() {
      if (raf !== null) {
        cancelAnimationFrame(raf);
        raf = null;
      }
    }

    window.addEventListener(
      "pointermove",
      (e) => {
        pointer.x = e.clientX;
        pointer.y = e.clientY;
        pointer.active = true;
      },
      { passive: true }
    );
    window.addEventListener("pointerleave", () => {
      pointer.active = false;
    });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) stop();
      else start();
    });
    window.addEventListener("resize", () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(resize, 150);
    });

    resize();
    start();
  }

  /* ---------- Custom cursor (desktop, fine pointers) ---------- */
  function initCursor() {
    const dot = $("#cursor-dot");
    const ring = $("#cursor-ring");
    if (!dot || !ring || prefersReduced()) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    doc.classList.add("has-cursor");
    let x = -100;
    let y = -100;
    let rx = x;
    let ry = y;
    let raf = null;
    const HOVER_SEL = 'a, button, [role="tab"], input, textarea, select, label, .skill-card';

    function loop() {
      raf = null;
      rx += (x - rx) * 0.18;
      ry += (y - ry) * 0.18;
      ring.style.transform = "translate3d(" + rx.toFixed(2) + "px," + ry.toFixed(2) + "px,0)";
      if (Math.abs(x - rx) > 0.2 || Math.abs(y - ry) > 0.2) schedule();
    }

    function schedule() {
      if (raf === null) raf = requestAnimationFrame(loop);
    }

    window.addEventListener(
      "mousemove",
      (e) => {
        x = e.clientX;
        y = e.clientY;
        dot.style.transform = "translate3d(" + x + "px," + y + "px,0)";
        doc.classList.remove("cursor-hidden");
        schedule();
      },
      { passive: true }
    );
    document.addEventListener("mouseleave", () => doc.classList.add("cursor-hidden"));
    document.addEventListener("mouseenter", () => doc.classList.remove("cursor-hidden"));
    document.addEventListener("mouseover", (e) => {
      const target = e.target instanceof Element ? e.target.closest(HOVER_SEL) : null;
      ring.classList.toggle("is-hover", Boolean(target));
      dot.classList.toggle("is-hover", Boolean(target));
    });
  }

  /* ---------- Subtle hero mouse parallax ---------- */
  function initHeroTilt() {
    const hero = $("#home");
    const visual = $("#hero-visual");
    if (!hero || !visual || prefersReduced()) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    hero.addEventListener(
      "mousemove",
      (e) => {
        const r = hero.getBoundingClientRect();
        const nx = (e.clientX - r.left) / r.width - 0.5;
        const ny = (e.clientY - r.top) / r.height - 0.5;
        visual.style.transform =
          "translate3d(" + (nx * 14).toFixed(2) + "px," + (ny * 10).toFixed(2) + "px,0)";
      },
      { passive: true }
    );
    hero.addEventListener("mouseleave", () => {
      visual.style.transform = "translate3d(0,0,0)";
    });
  }

  /* ---------- Init ---------- */
  const safe = (fn) => {
    try {
      fn();
    } catch (err) {
      console.error("Portfolio init error:", err);
    }
  };

  safe(initReveal);
  safe(initNav);
  safe(initScrollUI);
  safe(initScrollExpand);
  safe(initServiceCards);
  safe(initProcessTimeline);
  safe(initQuoteLinks);
  safe(initTabs);
  safe(initCounters);
  safe(initTyping);
  safe(initContactForm);
  safe(initInquiryForm);
  safe(initParticles);
  safe(initCursor);
  safe(initHeroTilt);
})();
