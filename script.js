/**
 * Steny Bake — interactions: sticky nav shadow, mobile menu,
 * smooth in-page links, contact form demo handling.
 */
(function () {
  "use strict";

  const header = document.getElementById("site-header");
  const navToggle = document.getElementById("nav-toggle");
  const navMenu = document.getElementById("nav-menu");
  const yearEl = document.getElementById("year");
  const form = document.getElementById("contact-form");
  const feedback = document.getElementById("form-feedback");

  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  /* Sticky header: subtle shadow after scroll */
  function onScroll() {
    if (!header) return;
    header.classList.toggle("is-scrolled", window.scrollY > 12);
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* Mobile navigation */
  function closeMenu() {
    if (!navToggle || !navMenu) return;
    navToggle.setAttribute("aria-expanded", "false");
    navToggle.setAttribute("aria-label", "Open menu");
    navMenu.classList.remove("is-open");
    document.body.style.overflow = "";
  }

  function openMenu() {
    if (!navToggle || !navMenu) return;
    navToggle.setAttribute("aria-expanded", "true");
    navToggle.setAttribute("aria-label", "Close menu");
    navMenu.classList.add("is-open");
    document.body.style.overflow = "hidden";
  }

  if (navToggle && navMenu) {
    navToggle.addEventListener("click", function () {
      const open = navToggle.getAttribute("aria-expanded") === "true";
      if (open) closeMenu();
      else openMenu();
    });

    navMenu.querySelectorAll('a[href^="#"]').forEach(function (link) {
      link.addEventListener("click", function () {
        if (window.matchMedia("(max-width: 768px)").matches) closeMenu();
      });
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth > 768) closeMenu();
    });
  }

  /* Smooth scroll offset for fixed header (when JS runs, enhance beyond CSS scroll-behavior) */
  document.querySelectorAll('a[href^="#"]').forEach(function (anchor) {
    anchor.addEventListener("click", function (e) {
      const id = this.getAttribute("href");
      if (!id || id === "#") return;
      const target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      const top = target.getBoundingClientRect().top + window.scrollY - (header?.offsetHeight ?? 0) - 8;
      window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
    });
  });

  /* Order form → POST /api/order → open WhatsApp with pre-filled message */
  if (form && feedback) {
    const submitBtn = form.querySelector(".contact-form__submit");

    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      feedback.classList.remove("is-success", "is-error");
      feedback.textContent = "";

      const name = form.querySelector("#name");
      const email = form.querySelector("#email");
      const phone = form.querySelector("#phone");
      const items = form.querySelector("#items");
      const message = form.querySelector("#message");

      if (!name?.value.trim() || !email?.value.trim() || !message?.value.trim()) {
        feedback.textContent = "Please fill in name, email, and pickup / notes.";
        feedback.classList.add("is-error");
        return;
      }

      const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim());
      if (!emailOk) {
        feedback.textContent = "Please enter a valid email address.";
        feedback.classList.add("is-error");
        return;
      }

      const payload = {
        name: name.value.trim(),
        email: email.value.trim(),
        phone: phone?.value.trim() || "",
        items: items?.value.trim() || "",
        message: message.value.trim(),
      };

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "Sending…";
      }

      try {
        const res = await fetch("/api/order", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await res.json().catch(function () {
          return {};
        });

        if (!res.ok || !data.ok || !data.whatsappUrl) {
          feedback.textContent =
            data.error ||
            "Could not reach the order server. From the project folder run: npm install && npm start — then open http://localhost:3000";
          feedback.classList.add("is-error");
          return;
        }

        /* Order is stored on the server; same tab goes to WhatsApp with the full order in the message box */
        feedback.textContent = "Opening WhatsApp with your order…";
        feedback.classList.add("is-success");
        form.reset();
        window.location.assign(data.whatsappUrl);
      } catch (err) {
        feedback.textContent =
          "Network error. Run the site with npm start (not file://) so orders can be saved and WhatsApp can open.";
        feedback.classList.add("is-error");
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = "Save order & open WhatsApp";
        }
      }
    });
  }
})();
