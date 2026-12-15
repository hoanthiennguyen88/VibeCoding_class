/* =========================================================
   HTCT — Kết nối CRM & ghi nhận ngữ cảnh khách (dùng chung mọi trang)
   ---------------------------------------------------------
   1) Ghi nhận ngữ cảnh: nguồn truy cập (UTM, referrer), lần đầu ghé,
      số trang đã xem, bài kiến thức đã đọc, có xem video không, ngành quan tâm.
      Chỉ lưu trong trình duyệt của khách; chỉ gửi đi khi khách tự gửi form.
   2) Gửi form (báo giá, bản tin) tới CRM theo cấu hình CONFIG bên dưới.
      provider "none": chưa nối CRM → trang tự hiện bản tóm tắt để khách gửi email.
   ========================================================= */
(() => {
  "use strict";

  /* ---------------- CẤU HÌNH — sửa ở đây khi đã chọn CRM ----------------
     • HubSpot: provider "hubspot", điền portalId và formGuid của từng form
       (HubSpot > Marketing > Forms). Các trường ngoài chuẩn (country_install,
       output_per_day, …) cần tạo thành Contact property cùng tên trong HubSpot.
     • Zoho CRM Web-to-Lead / Brevo / Mailchimp: provider "webform", điền
       action (URL form) và hidden (các trường ẩn mà form đó sinh ra), rồi
       map tên trường của trang sang tên trường của form đó.
  ------------------------------------------------------------------------ */
  const CONFIG = {
    provider: "none", // "none" | "hubspot" | "webform"
    hubspot: {
      portalId: "",
      forms: { quote: "", newsletter: "" }, // formGuid
    },
    webform: {
      quote: { action: "", hidden: {}, map: {} },
      newsletter: { action: "", hidden: {}, map: {} },
    },
    // Tên trường gửi sang CRM (trái: tên trên trang, phải: tên trường/property trong CRM)
    map: {
      name: "firstname", position: "jobtitle", company: "company", email: "email", phone: "phone",
      country: "country_install", industry: "industry_segment", role: "buyer_role", stage: "buying_stage",
      enclosure: "factory_enclosure", workpiece_size: "workpiece_size", material: "workpiece_material",
      weight_max: "workpiece_weight_max", weight_regular: "workpiece_weight_regular", output: "output_per_day",
      heating: "heating_energy", coating_method: "coating_method", color_change: "color_change",
      colors: "number_of_colors", pretreatment: "pretreatment_stages", product: "requirement_type",
      note: "message", consent: "newsletter_consent",
      // Ngữ cảnh tự ghi nhận
      lang: "preferred_language", form_kind: "lead_form", page: "conversion_page",
      utm_source: "utm_source", utm_medium: "utm_medium", utm_campaign: "utm_campaign",
      utm_term: "utm_term", utm_content: "utm_content",
      first_referrer: "first_referrer", first_landing: "first_landing_page", first_visit: "first_visit_date",
      visits: "site_visits", pages_viewed: "pages_viewed", articles_read: "articles_read",
      video_played: "video_played", interests: "industry_interests",
    },
  };

  /* ---------------- Lưu trữ an toàn (có thể bị chặn) ---------------- */
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* bỏ qua */ } },
  };
  const sess = {
    get(k) { try { return sessionStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { sessionStorage.setItem(k, v); } catch { /* bỏ qua */ } },
  };

  /* ---------------- Ghi nhận ngữ cảnh ---------------- */
  const qs = new URLSearchParams(location.search);
  const UTM = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"];
  const utmNow = Object.fromEntries(UTM.filter((k) => qs.get(k)).map((k) => [k, qs.get(k).slice(0, 120)]));
  const today = new Date();
  const ymd = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  const path = location.pathname.replace(/.*\/(?=[^/]*\/[^/]*$)/, "/"); // rút gọn đường dẫn

  const ctx = store.get("htct_ctx", null) || {
    first_visit: ymd,
    first_referrer: document.referrer ? new URL(document.referrer).hostname : "(direct)",
    first_landing: path,
    first_utm: utmNow,
    visits: 0, pages: [], articles: [], interests: [], video: false,
  };
  if (Object.keys(utmNow).length) ctx.last_utm = utmNow; // nguồn gần nhất
  if (!sess.get("htct_session")) { ctx.visits += 1; sess.set("htct_session", "1"); }
  ctx.pages = [...ctx.pages.filter((p) => p !== path), path].slice(-20);
  if (/kien-thuc|knowledge/.test(path)) ctx.articles = [...new Set([...ctx.articles, path.split("/").pop()])];
  store.set("htct_ctx", ctx);

  const track = {
    video() { ctx.video = true; store.set("htct_ctx", ctx); },
    interest(name) { if (name) { ctx.interests = [...new Set([...ctx.interests, name])].slice(-6); store.set("htct_ctx", ctx); } },
  };

  const context = () => {
    const utm = ctx.last_utm || ctx.first_utm || {};
    return {
      lang: document.documentElement.lang || "vi",
      page: path,
      ...utm,
      first_referrer: ctx.first_referrer,
      first_landing: ctx.first_landing,
      first_visit: ctx.first_visit,
      visits: String(ctx.visits),
      pages_viewed: String(ctx.pages.length),
      articles_read: ctx.articles.join(", "),
      video_played: ctx.video ? "yes" : "no",
      interests: ctx.interests.join(", "),
    };
  };

  /* ---------------- Gửi tới CRM ---------------- */
  const mapKeys = (data, map) =>
    Object.entries(data).filter(([, v]) => v !== "" && v != null).map(([k, v]) => [map[k] || k, String(v)]);

  const cookie = (name) => document.cookie.split("; ").find((c) => c.startsWith(name + "="))?.split("=")[1];

  async function sendHubspot(kind, data) {
    const { portalId, forms } = CONFIG.hubspot;
    if (!portalId || !forms[kind]) return { ok: false, reason: "not-configured" };
    const body = {
      fields: mapKeys(data, CONFIG.map).map(([name, value]) => ({ name, value })),
      context: { pageUri: location.href, pageName: document.title, ...(cookie("hubspotutk") ? { hutk: cookie("hubspotutk") } : {}) },
    };
    const res = await fetch(`https://api.hsforms.com/submissions/v3/integration/submit/${portalId}/${forms[kind]}`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
    });
    return { ok: res.ok, reason: res.ok ? "" : `http-${res.status}` };
  }

  function sendWebform(kind, data) {
    const cfg = CONFIG.webform[kind];
    if (!cfg || !cfg.action) return Promise.resolve({ ok: false, reason: "not-configured" });
    return new Promise((resolve) => {
      const name = `crm_${kind}_${Date.now()}`;
      const frame = Object.assign(document.createElement("iframe"), { name, hidden: true });
      const form = Object.assign(document.createElement("form"), { method: "POST", action: cfg.action, target: name, hidden: true });
      const add = (k, v) => form.append(Object.assign(document.createElement("input"), { type: "hidden", name: k, value: v }));
      Object.entries(cfg.hidden || {}).forEach(([k, v]) => add(k, v));
      mapKeys(data, { ...CONFIG.map, ...(cfg.map || {}) }).forEach(([k, v]) => add(k, v));
      const done = (ok) => { resolve({ ok, reason: ok ? "" : "timeout" }); setTimeout(() => { frame.remove(); form.remove(); }, 1000); };
      const timer = setTimeout(() => done(false), 15000);
      frame.addEventListener("load", () => { clearTimeout(timer); done(true); });
      document.body.append(frame, form);
      form.submit();
    });
  }

  async function submit(kind, fields) {
    const data = { ...fields, ...context(), form_kind: kind };
    try {
      if (CONFIG.provider === "hubspot") return await sendHubspot(kind, data);
      if (CONFIG.provider === "webform") return await sendWebform(kind, data);
      return { ok: false, reason: "no-provider" };
    } catch (err) {
      return { ok: false, reason: "network" };
    }
  }

  window.HTCT_CRM = { submit, track, context, configured: () => CONFIG.provider !== "none" };
})();
