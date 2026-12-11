/* =========================================================
   HTCT — Landing page interactions (vanilla JS)
   Dùng chung cho index.html (vi) và en.html (en)
   ========================================================= */
(() => {
  "use strict";

  const $ = (s, ctx = document) => ctx.querySelector(s);
  const $$ = (s, ctx = document) => [...ctx.querySelectorAll(s)];
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Chuỗi theo ngôn ngữ ---------- */
  const EN = document.documentElement.lang.startsWith("en");
  const T = EN
    ? {
        locale: "en-IN",
        openMenu: "Open menu",
        closeMenu: "Close menu",
        subject: "Powder coating line quote request",
        fields: ["Name", "Phone", "Company", "Email", "Requirement", "Parts to coat"],
        thanks: (n) => `Thank you, ${n}! Your email app has opened. Just press Send, or call +84 938 488 067.`,
      }
    : {
        locale: "vi-VN",
        openMenu: "Mở menu",
        closeMenu: "Đóng menu",
        subject: "Yêu cầu báo giá dây chuyền sơn tĩnh điện",
        fields: ["Họ và tên", "Số điện thoại", "Công ty", "Email", "Nhu cầu", "Sản phẩm cần sơn"],
        thanks: (n) => `Cảm ơn ${n}! Ứng dụng email đã được mở, bạn chỉ cần bấm Gửi. Hoặc nhắn Zalo 0938 488 067.`,
      };

  /* ---------- Ảnh lỗi -> ẩn để hiện nền xanh dự phòng ---------- */
  $$("img").forEach((img) => {
    const fail = () => img.classList.add("is-broken");
    if (img.complete && img.naturalWidth === 0 && img.src) fail();
    img.addEventListener("error", fail);
  });

  /* ---------- Split text: tách chữ thành từng từ ---------- */
  $$("[data-split]").forEach((el) => {
    const words = el.textContent.trim().split(/\s+/);
    el.setAttribute("aria-label", words.join(" "));
    el.innerHTML = words
      .map((w, i) => `<span class="word" aria-hidden="true"><span style="--i:${i}">${w}</span></span>`)
      .join(" ");
  });

  /* ---------- Reveal khi cuộn (IntersectionObserver) ---------- */
  $$("[data-delay]").forEach((el) => el.style.setProperty("--delay", `${el.dataset.delay}ms`));

  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        el.classList.add("is-visible");
        revealObserver.unobserve(el);
        // bỏ delay sau khi hiện xong để hiệu ứng hover phản hồi tức thì
        setTimeout(() => el.style.setProperty("--delay", "0ms"), (+el.dataset.delay || 0) + 1000);
      });
    },
    { threshold: 0.15, rootMargin: "0px 0px -60px 0px" }
  );
  $$("[data-reveal], [data-split]").forEach((el) => revealObserver.observe(el));

  /* ---------- Bộ đếm số ---------- */
  // Số thật đã có sẵn trong HTML (để Google/AI đọc được); JS chỉ chạy hiệu ứng đếm từ 0
  const fmt = new Intl.NumberFormat(T.locale);
  const animateCount = (el) => {
    const target = +el.dataset.count;
    const duration = 1800;
    const start = performance.now();
    const tick = (now) => {
      const p = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 4);
      el.textContent = fmt.format(Math.round(target * eased));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  const countObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        animateCount(entry.target);
        countObserver.unobserve(entry.target);
      });
    },
    { threshold: 0.6 }
  );
  if (!reduceMotion) {
    $$("[data-count]").forEach((el) => {
      el.textContent = fmt.format(0);
      countObserver.observe(el);
    });
  }

  /* ---------- Nút mạng xã hội chưa có link: không nhảy trang ---------- */
  $$('a[data-pending]').forEach((a) => a.addEventListener("click", (e) => e.preventDefault()));

  /* ---------- Từ xoay vòng trong hero ---------- */
  const rotator = $(".rotator");
  if (rotator && !reduceMotion) {
    const words = JSON.parse(rotator.dataset.words);
    let idx = 0;
    setInterval(() => {
      rotator.classList.add("is-out");
      setTimeout(() => {
        idx = (idx + 1) % words.length;
        rotator.textContent = words[idx];
        rotator.classList.remove("is-out");
      }, 350);
    }, 2600);
  }

  /* ---------- Chữ sáng dần theo cuộn (statement) ---------- */
  const scrollText = $("[data-scroll-text]");
  let litWords = [];
  if (scrollText) {
    // các từ được tô màu nhấn: khai báo trong HTML bằng data-accent="từ1,từ2"
    const accent = (scrollText.dataset.accent || "").toLowerCase().split(",").map((s) => s.trim());
    scrollText.innerHTML = scrollText.textContent
      .trim()
      .split(/\s+/)
      .map((w) => {
        const clean = w.toLowerCase().replace(/[.,—]/g, "");
        return `<span class="w${accent.includes(clean) ? " is-accent" : ""}">${w}</span>`;
      })
      .join(" ");
    litWords = $$(".w", scrollText);
  }

  /* ---------- Header / menu ---------- */
  const header = $("#header");
  const burger = $("#burger");
  const nav = $("#nav");

  const toggleMenu = (open) => {
    nav.classList.toggle("is-open", open);
    burger.classList.toggle("is-open", open);
    header.classList.toggle("menu-open", open);
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? T.closeMenu : T.openMenu);
  };
  burger.addEventListener("click", () => toggleMenu(!nav.classList.contains("is-open")));
  $$("a", nav).forEach((a) => a.addEventListener("click", () => toggleMenu(false)));
  document.addEventListener("keydown", (e) => e.key === "Escape" && toggleMenu(false));

  /* Highlight menu theo section đang xem */
  const navLinks = $$('.nav a[href^="#"]:not(.btn)');
  const sectionObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        navLinks.forEach((l) => l.classList.toggle("is-active", l.getAttribute("href") === `#${entry.target.id}`));
      });
    },
    { rootMargin: "-45% 0px -50% 0px" }
  );
  navLinks.forEach((l) => {
    const sec = $(l.getAttribute("href"));
    if (sec) sectionObserver.observe(sec);
  });

  /* ---------- Vòng lặp cuộn: progress, parallax, marquee, scroll text ---------- */
  const progressBar = $(".scroll-progress span");
  const toTop = $(".to-top");
  const parallaxEls = $$("[data-parallax]");
  const marqueeRows = $$("[data-marquee]");
  const marquee = $(".marquee");
  let lastY = window.scrollY;
  let marqueeOffset = 0;
  let velocity = 0;
  let ticking = false;

  const onScroll = () => {
    const y = window.scrollY;
    const vh = window.innerHeight;
    const docH = document.documentElement.scrollHeight - vh;

    // Progress bar
    progressBar.style.transform = `scaleX(${docH > 0 ? y / docH : 0})`;

    // Header: nền trắng khi cuộn, ẩn khi cuộn xuống, hiện khi cuộn lên
    header.classList.toggle("is-scrolled", y > 40);
    if (!nav.classList.contains("is-open")) {
      header.classList.toggle("is-hidden", y > lastY && y > 500);
    }
    toTop.classList.toggle("is-visible", y > 800);

    velocity = y - lastY;
    lastY = y;

    if (reduceMotion) return;

    // Parallax ảnh nền
    parallaxEls.forEach((el) => {
      const parent = el.parentElement.getBoundingClientRect();
      if (parent.bottom < 0 || parent.top > vh) return;
      const speed = parseFloat(el.dataset.parallax);
      const offset = (parent.top + parent.height / 2 - vh / 2) * -speed;
      el.style.transform = `translate3d(0, ${offset}px, 0)`;
    });

    // Chữ sáng dần theo tiến độ cuộn qua section
    if (litWords.length) {
      const r = scrollText.getBoundingClientRect();
      const progress = Math.min(Math.max((vh * 0.85 - r.top) / (r.height + vh * 0.35), 0), 1);
      const count = Math.floor(progress * litWords.length);
      litWords.forEach((w, i) => w.classList.toggle("is-lit", i < count));
    }
  };

  // Marquee chạy liên tục + tăng tốc theo vận tốc cuộn
  const marqueeLoop = () => {
    const r = marquee.getBoundingClientRect();
    if (r.bottom > 0 && r.top < window.innerHeight) {
      marqueeOffset += 0.6 + Math.min(Math.abs(velocity), 60) * 0.25;
      marqueeRows.forEach((row) => {
        const dir = +row.dataset.marquee;
        const half = row.scrollWidth / 2; // nội dung được lặp 2 lần
        const x = (marqueeOffset % half) * dir;
        row.style.transform = `translate3d(${dir > 0 ? -x : -half - x}px, 0, 0)`;
      });
    }
    velocity *= 0.9;
    requestAnimationFrame(marqueeLoop);
  };
  if (!reduceMotion && marquee) requestAnimationFrame(marqueeLoop);

  window.addEventListener(
    "scroll",
    () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        onScroll();
        ticking = false;
      });
    },
    { passive: true }
  );
  window.addEventListener("resize", onScroll);
  onScroll();

  /* ---------- Hạt bột tĩnh điện trong hero (canvas) ---------- */
  const canvas = $("#particles");
  if (canvas && !reduceMotion) {
    const ctx = canvas.getContext("2d");
    let w, h, particles;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const mouse = { x: -9999, y: -9999 };

    const init = () => {
      w = canvas.offsetWidth;
      h = canvas.offsetHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round(Math.min(90, (w * h) / 16000));
      particles = Array.from({ length: n }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: Math.random() * 1.8 + 0.4,
        vx: Math.random() * 0.6 + 0.15,
        vy: (Math.random() - 0.5) * 0.25,
        a: Math.random() * 0.5 + 0.2,
      }));
    };

    let heroVisible = true;
    new IntersectionObserver(([e]) => (heroVisible = e.isIntersecting)).observe(canvas);

    const draw = () => {
      if (heroVisible) {
        ctx.clearRect(0, 0, w, h);
        particles.forEach((p) => {
          p.x += p.vx;
          p.y += p.vy;
          // hạt bị "hút" nhẹ về con trỏ — như lực tĩnh điện
          const dx = mouse.x - p.x, dy = mouse.y - p.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 160) { p.x += dx * 0.01; p.y += dy * 0.01; }
          if (p.x > w + 5) { p.x = -5; p.y = Math.random() * h; }
          if (p.y < -5 || p.y > h + 5) p.y = Math.random() * h;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(127, 176, 255, ${p.a})`;
          ctx.fill();
        });
      }
      requestAnimationFrame(draw);
    };

    const hero = canvas.parentElement;
    hero.addEventListener("mousemove", (e) => {
      const r = canvas.getBoundingClientRect();
      mouse.x = e.clientX - r.left;
      mouse.y = e.clientY - r.top;
    });
    hero.addEventListener("mouseleave", () => { mouse.x = mouse.y = -9999; });
    window.addEventListener("resize", init);
    init();
    draw();
  }

  /* ---------- Lọc sản phẩm ---------- */
  const tabs = $$(".tab");
  tabs.forEach((tab) =>
    tab.addEventListener("click", () => {
      tabs.forEach((t) => {
        t.classList.toggle("is-active", t === tab);
        t.setAttribute("aria-selected", String(t === tab));
      });
      const f = tab.dataset.filter;
      $$(".product").forEach((p) => {
        const show = f === "all" || p.dataset.type === f;
        p.classList.toggle("is-hidden", !show);
        if (show) {
          p.classList.remove("is-visible");
          requestAnimationFrame(() => requestAnimationFrame(() => p.classList.add("is-visible")));
        }
      });
    })
  );

  /* ---------- Slider đánh giá ---------- */
  const slider = $(".slider");
  if (slider) {
    const track = $(".slider__track", slider);
    const slides = $$(".quote", track);
    const dotsWrap = $(".slider__dots", slider);
    let current = 0;
    let timer;

    slides.forEach((_, i) => {
      const b = document.createElement("button");
      b.setAttribute("aria-label", `Đánh giá ${i + 1}`);
      b.addEventListener("click", () => go(i));
      dotsWrap.appendChild(b);
    });
    const dots = $$("button", dotsWrap);

    const go = (i) => {
      current = (i + slides.length) % slides.length;
      track.style.transform = `translateX(-${current * 100}%)`;
      dots.forEach((d, j) => d.classList.toggle("is-active", j === current));
      restart();
    };
    const restart = () => {
      clearInterval(timer);
      if (!reduceMotion) timer = setInterval(() => go(current + 1), 6000);
    };
    $$(".slider__btn", slider).forEach((b) => b.addEventListener("click", () => go(current + +b.dataset.dir)));

    // Vuốt trên điện thoại
    let startX = 0;
    track.addEventListener("touchstart", (e) => (startX = e.touches[0].clientX), { passive: true });
    track.addEventListener("touchend", (e) => {
      const dx = e.changedTouches[0].clientX - startX;
      if (Math.abs(dx) > 50) go(current + (dx < 0 ? 1 : -1));
    });
    go(0);
  }

  /* ---------- FAQ: chỉ mở 1 mục ---------- */
  const accs = $$(".acc");
  accs.forEach((acc) =>
    acc.addEventListener("toggle", () => {
      if (acc.open) accs.forEach((o) => o !== acc && (o.open = false));
    })
  );

  /* ---------- Form báo giá ---------- */
  const form = $("#quoteForm");
  if (form) {
    const success = $(".form__success", form);
    const validate = (input) => {
      const field = input.closest(".field");
      const ok = input.checkValidity() && (!input.required || input.value.trim() !== "");
      field.classList.toggle("has-error", !ok);
      return ok;
    };
    $$("input", form).forEach((i) => i.addEventListener("blur", () => validate(i)));

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const valid = $$("input", form).map(validate).every(Boolean);
      if (!valid) {
        success.textContent = "";
        $(".has-error input", form)?.focus();
        return;
      }
      // Chưa có backend: mở ứng dụng email với nội dung điền sẵn gửi tới info@htct.vn
      const v = (n) => (form.elements.namedItem(n)?.value || "").trim();
      const keys = ["name", "phone", "company", "email", "product", "note"];
      const body = keys.map((k, i) => `${T.fields[i]}: ${v(k)}`).join("\n");
      window.location.href = `mailto:info@htct.vn?subject=${encodeURIComponent(T.subject)}&body=${encodeURIComponent(body)}`;
      success.textContent = T.thanks(v("name"));
    });
  }

  /* ---------- Năm ở footer ---------- */
  $("#year").textContent = new Date().getFullYear();
})();
