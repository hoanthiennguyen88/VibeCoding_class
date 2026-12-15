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
        subject: "Powder coating line – requirement list",
        resultTitle: "Review your request",
        resultHelp: "Press “Send by email” to open your email app with everything filled in, or copy the text and send it to info@htct.vn or WhatsApp +84 938 488 067.",
        sendEmail: "Send by email",
        copy: "Copy text",
        copied: "Copied ✓",
        copyFail: "Could not copy automatically. Select the text and copy it manually.",
        sent: (n) => `Thank you${n ? ", " + n : ""}! HTCT has received your request and will reply within one working day. Have drawings? Send them to info@htct.vn or WhatsApp +84 938 488 067.`,
        nlOk: (m) => `Subscribed. The next issue will go to ${m}.`,
        nlFallback: "Online sign-up is not connected yet. Press the button below to send your subscription by email.",
        nlMail: "Subscribe by email",
        nlSubject: "Newsletter subscription",
      }
    : {
        locale: "vi-VN",
        openMenu: "Mở menu",
        closeMenu: "Đóng menu",
        subject: "Yêu cầu báo giá dây chuyền sơn tĩnh điện",
        resultTitle: "Kiểm tra lại thông tin của bạn",
        resultHelp: "Bấm “Gửi qua email” để mở ứng dụng email với nội dung điền sẵn, hoặc sao chép nội dung và gửi tới info@htct.vn hay Zalo 0938 488 067.",
        sendEmail: "Gửi qua email",
        copy: "Sao chép nội dung",
        copied: "Đã sao chép ✓",
        copyFail: "Không sao chép tự động được. Hãy bôi đen nội dung và sao chép thủ công.",
        sent: (n) => `Cảm ơn${n ? " " + n : ""}! HTCT đã nhận yêu cầu và sẽ phản hồi trong 1 ngày làm việc. Có bản vẽ, vui lòng gửi kèm qua info@htct.vn hoặc Zalo 0938 488 067.`,
        nlOk: (m) => `Đăng ký thành công. Số bản tin tiếp theo sẽ được gửi tới ${m}.`,
        nlFallback: "Đăng ký trực tuyến chưa được kết nối. Bấm nút bên dưới để gửi đăng ký qua email.",
        nlMail: "Gửi đăng ký qua email",
        nlSubject: "Đăng ký bản tin kỹ thuật",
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

  /* ---------- Video YouTube: chỉ tải khi bấm phát ---------- */
  // Nút video là một link YouTube thật. Chỉ nhúng video ngay trên trang khi chạy trên htct.vn hoặc
  // localhost: nơi khác (mở từ file, trang xem trước…) YouTube có thể báo "Error 153" hoặc bị chặn,
  // nên để link mở YouTube ở tab mới như bình thường.
  const canEmbed = /(^|\.)htct\.vn$|^localhost$|^127\.0\.0\.1$/.test(location.hostname);
  $$(".video-lite").forEach((btn) =>
    btn.addEventListener("click", (e) => {
      window.HTCT_CRM?.track.video();
      if (!canEmbed) return;
      e.preventDefault();
      const id = btn.dataset.yt;
      const wrap = document.createElement("div");
      wrap.className = "video-frame";
      const iframe = document.createElement("iframe");
      const params = new URLSearchParams({ autoplay: "1", rel: "0", playsinline: "1", origin: location.origin });
      iframe.src = `https://www.youtube.com/embed/${id}?${params}`;
      iframe.title = btn.getAttribute("aria-label");
      iframe.referrerPolicy = "strict-origin-when-cross-origin";
      iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
      iframe.allowFullscreen = true;
      wrap.appendChild(iframe);
      btn.replaceWith(wrap);
    })
  );

  /* ---------- Ghi nhận ngành khách quan tâm (gửi kèm khi khách tự gửi form) ---------- */
  $$("[data-interest]").forEach((el) =>
    el.addEventListener("click", () => window.HTCT_CRM?.track.interest(el.dataset.interest))
  );

  /* ---------- Form bản tin ---------- */
  const nl = $("#newsletterForm");
  if (nl) {
    const status = $(".nl-status", nl);
    nl.addEventListener("submit", async (e) => {
      e.preventDefault();
      const email = nl.elements.namedItem("email");
      const consent = nl.elements.namedItem("consent");
      const okEmail = email.value.trim() !== "" && email.checkValidity();
      email.closest(".field").classList.toggle("has-error", !okEmail);
      consent.closest(".nl-consent").classList.toggle("has-error", !consent.checked);
      if (!okEmail) return email.focus();
      if (!consent.checked) return consent.focus();

      const keys = ["email", "name", "company", "country", "industry", "role", "stage"];
      const fields = Object.fromEntries(keys.map((k) => [k, (nl.elements.namedItem(k)?.value || "").trim()]));
      fields.consent = "yes";
      window.HTCT_CRM?.track.interest(fields.industry);

      const btn = $('button[type="submit"]', nl);
      btn.disabled = true;
      const res = window.HTCT_CRM ? await window.HTCT_CRM.submit("newsletter", fields) : { ok: false };
      btn.disabled = false;
      status.textContent = "";
      if (res.ok) {
        status.textContent = T.nlOk(fields.email);
        nl.reset();
        return;
      }
      // Chưa nối CRM: cho khách gửi đăng ký qua email, không báo "thành công"
      const body = keys.map((k) => `${k}: ${fields[k] || "-"}`).join("\n") + "\nconsent: yes";
      const p = document.createElement("p");
      p.textContent = T.nlFallback;
      const a = document.createElement("a");
      a.className = "btn btn--light btn--sm";
      a.href = `mailto:info@htct.vn?subject=${encodeURIComponent(T.nlSubject)}&body=${encodeURIComponent(body)}`;
      a.textContent = T.nlMail;
      status.append(p, a);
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
    const steps = $$(".form__step", form);
    const progress = $$(".form__progress li", form);
    const btnPrev = $("[data-prev]", form);
    const btnNext = $("[data-next]", form);
    const btnSubmit = $('button[type="submit"]', form);
    let current = 0;

    const fieldsIn = (scope) => $$("input:not([type=checkbox]), select, textarea", scope);
    const validate = (el) => {
      const ok = el.checkValidity() && (!el.required || el.value.trim() !== "");
      el.closest(".field")?.classList.toggle("has-error", !ok);
      return ok;
    };
    const validateStep = (i) => fieldsIn(steps[i]).map(validate).every(Boolean);
    fieldsIn(form).forEach((el) => el.addEventListener("blur", () => validate(el)));

    const showStep = (i) => {
      current = i;
      steps.forEach((s, j) => (s.hidden = j !== i));
      progress.forEach((p, j) => {
        p.classList.toggle("is-active", j === i);
        p.classList.toggle("is-done", j < i);
      });
      btnPrev.hidden = i === 0;
      btnNext.hidden = i === steps.length - 1;
      btnSubmit.hidden = i !== steps.length - 1;
      fieldsIn(steps[i])[0]?.focus({ preventScroll: true });
    };
    const goNext = () => {
      if (validateStep(current)) showStep(current + 1);
      else $(".has-error input, .has-error select", steps[current])?.focus();
    };
    btnNext.addEventListener("click", goNext);
    btnPrev.addEventListener("click", () => showStep(current - 1));

    // Thứ tự và nhãn tiếng Anh theo đúng "Requirement List" của ZHYAO, để chuyển tiếp email cho nhà máy
    const ORDER = [
      ["company", "Company name"],
      ["name", "Contact person"],
      ["position", "Position"],
      ["phone", "Phone / Zalo / WhatsApp"],
      ["email", "Email"],
      ["country", "Country the coating line applies"],
      ["enclosure", "Factory enclosure (L*W*H, m)"],
      ["workpiece_size", "Workpiece size max (L*W*H, mm)"],
      ["material", "Workpiece materials"],
      ["weight_max", "Max weight per workpiece (kg)"],
      ["weight_regular", "Regular weight per workpiece (kg)"],
      ["output", "Output capacity (pcs/day, 8h)"],
      ["heating", "Heating energy"],
      ["coating_method", "Coating method"],
      ["color_change", "Frequent powder color change (Y/N)"],
      ["colors", "Number of colors"],
      ["pretreatment", "Pre-treatment stages request"],
      ["product", "Requirement type"],
      ["note", "Other requirements"],
      ["consent", "Newsletter consent"],
    ];
    const valueOf = (name) => {
      if (name === "pretreatment") {
        return $$('input[name="pretreatment"]:checked', form).map((c) => c.value).join(", ");
      }
      if (name === "consent") return form.elements.namedItem("consent")?.checked ? "yes" : "";
      return (form.elements.namedItem(name)?.value || "").trim();
    };

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      // Enter ở bước 1–2 chỉ chuyển sang bước tiếp theo
      if (current < steps.length - 1) return goNext();
      const firstBad = steps.findIndex((_, i) => !validateStep(i));
      if (firstBad !== -1) {
        success.textContent = "";
        showStep(firstBad);
        return;
      }
      // Chưa có backend: hiện bản tóm tắt để khách gửi qua email (điền sẵn) hoặc sao chép.
      // Không tự nhận là "đã gửi", vì link mailto không chạy được trên mọi máy.
      const body = ORDER.map(([k, label]) => `${label}: ${valueOf(k) || "-"}`).join("\n");
      const subject = `${T.subject} – ${valueOf("company") || valueOf("name")} (${valueOf("country")})`;

      // Đã nối CRM: gửi thẳng (kèm ngữ cảnh khách). Chưa nối hoặc lỗi: hiện bản tóm tắt để gửi email.
      if (window.HTCT_CRM?.configured()) {
        btnSubmit.disabled = true;
        const fields = Object.fromEntries(ORDER.map(([k]) => [k, valueOf(k)]));
        const res = await window.HTCT_CRM.submit("quote", fields);
        btnSubmit.disabled = false;
        if (res.ok) {
          const name = valueOf("name");
          $(".form__result", form)?.remove();
          form.reset();
          showStep(0);
          success.textContent = T.sent(name);
          return;
        }
      }
      showResult(subject, body);
    });

    const showResult = (subject, body) => {
      let box = $(".form__result", form);
      if (!box) {
        box = document.createElement("div");
        box.className = "form__result";
        box.innerHTML = `
          <h4></h4>
          <p class="form__result-help"></p>
          <textarea readonly rows="8"></textarea>
          <div class="form__result-actions">
            <a class="btn btn--primary" data-mail></a>
            <button type="button" class="btn btn--light" data-copy></button>
          </div>
          <p class="form__result-msg" role="status" aria-live="polite"></p>`;
        $(".form__nav", form).after(box);
        $("[data-copy]", box).addEventListener("click", async () => {
          const ta = $("textarea", box);
          const msg = $(".form__result-msg", box);
          try {
            await navigator.clipboard.writeText(ta.value);
            $("[data-copy]", box).textContent = T.copied;
            msg.textContent = "";
          } catch {
            ta.focus();
            ta.select();
            msg.textContent = T.copyFail;
          }
        });
      }
      $("h4", box).textContent = T.resultTitle;
      $(".form__result-help", box).textContent = T.resultHelp;
      $("textarea", box).value = `${subject}\n\n${body}`;
      $("textarea", box).setAttribute("aria-label", T.resultTitle);
      const mail = $("[data-mail]", box);
      mail.textContent = T.sendEmail;
      mail.href = `mailto:info@htct.vn?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      $("[data-copy]", box).textContent = T.copy;
      $(".form__result-msg", box).textContent = "";
      success.textContent = "";
      box.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "nearest" });
    };
  }

  /* ---------- Năm ở footer ---------- */
  $("#year").textContent = new Date().getFullYear();
})();
