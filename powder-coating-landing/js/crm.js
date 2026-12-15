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

  /* ---------------- CẤU HÌNH ZOHO CRM (Web-to-Lead) ----------------
     Zoho CRM của HTCT đã có sẵn các trường riêng trong module Leads
     (Install_Country, Industry_Segment, Buyer_Role, Buying_Stage, Requirement_Type,
     Output_per_Day, Preferred_Language, Newsletter_Consent, Lead_Form,
     Pretreatment_Stages, Line_Specs, UTM_Source, UTM_Campaign, Pages_Viewed,
     Articles_Read, Video_Played, Web_Context).

     Khi đã tạo Webform trong Zoho (Setup > Webforms > Leads), dán vào đây:
       • action : thuộc tính action của thẻ <form> trong mã nhúng
       • hidden : các <input type="hidden"> Zoho sinh ra (xnQsjsdp, xmIwtLD, actionType, …)
       • names  : tên ô trong mã nhúng cho từng trường Zoho, ví dụ
                  { Last_Name: "Last Name", Email: "Email", Install_Country: "LEADCF1", … }
     Rồi đổi enabled thành true. Khi chưa bật, trang tự hiện bản tóm tắt để khách gửi email.
  ------------------------------------------------------------------- */
  // Webform "HTCT Website Form" (Zoho CRM, module Leads) — dùng chung cho form báo giá và form bản tin
  const ZOHO_FORM = {
    action: "https://crm.zoho.com/crm/WebToLeadForm",
    hidden: {
      xnQsjsdp: "02e7d002a68ab4a4c58f50ecdbfb48bf9cd8a98ebc074af8285346803fa27a24",
      zc_gad: "",
      xmIwtLD: "03b323a3218a09d015cf40bb7023bd4a51f1185880fa756646444accbca49c15d33c96e41d3b3040b90ee4d2d72dc28c",
      actionType: "TGVhZHM=",
      returnURL: "null",
      aG9uZXlwb3Q: "", // ô bẫy chống spam của Zoho: luôn để trống
    },
    names: {
      Last_Name: "Last Name", Email: "Email", Phone: "Phone", Company: "Company",
      Designation: "Designation", Description: "Description",
      Install_Country: "LEADCF1", Industry_Segment: "LEADCF2", Buyer_Role: "LEADCF3", Buying_Stage: "LEADCF4",
      Requirement_Type: "LEADCF5", Preferred_Language: "LEADCF6", Lead_Form: "LEADCF7",
      Pretreatment_Stages: "LEADCF8", Line_Specs: "LEADCF9", UTM_Source: "LEADCF10", UTM_Campaign: "LEADCF11",
      Articles_Read: "LEADCF12", Web_Context: "LEADCF13", Output_per_Day: "LEADCF52",
      Newsletter_Consent: "LEADCF53", Pages_Viewed: "LEADCF54", Video_Played: "LEADCF55",
    },
    checkboxes: ["Newsletter_Consent", "Video_Played"], // ô tick: gửi "on" khi đúng, bỏ qua khi sai
  };
  const CONFIG = {
    enabled: true,
    // Zoho chỉ tạo lead khi trang gửi nằm trong "Form Location URL" của webform
    // (form ở nơi khác vẫn nhận câu "thành công" nhưng lead bị bỏ âm thầm).
    // Vì vậy chỉ gửi vào Zoho khi trang chạy trên các tên miền này; nơi khác
    // (bản xem trước, máy cá nhân) dùng bản tóm tắt gửi email.
    // Nếu web chạy cả ở www.htct.vn, thêm https://www.htct.vn vào Form Location URL trong Zoho.
    allowedHosts: ["htct.vn", "www.htct.vn"],
    webform: { quote: ZOHO_FORM, newsletter: ZOHO_FORM },
  };
  const liveHost = () => CONFIG.allowedHosts.includes(location.hostname);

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

  /* ---------------- Sắp dữ liệu theo đúng trường Zoho (module Leads) ---------------- */
  const lines = (pairs) => pairs.filter(([, v]) => v !== "" && v != null).map(([k, v]) => `${k}: ${v}`).join("\n");
  const int = (v) => (/^\d+$/.test(String(v || "").trim()) ? String(parseInt(v, 10)) : "");

  function buildLead(kind, d) {
    const lastInterest = (d.interests || "").split(", ").filter(Boolean).pop() || "";
    return {
      Last_Name: d.name || d.email || "Website lead",
      Email: d.email,
      Phone: d.phone,
      Company: d.company || "(not provided)",
      Designation: d.position,
      Description: d.note,
      Install_Country: d.country,
      Industry_Segment: d.industry || lastInterest,
      Buyer_Role: d.role,
      Buying_Stage: d.stage,
      Requirement_Type: d.product,
      Output_per_Day: int(d.output),
      Preferred_Language: String(d.lang || "").startsWith("en") ? "English" : "Vietnamese",
      Newsletter_Consent: d.consent === "yes" ? "true" : "false",
      Lead_Form: kind === "quote" ? "Quote request" : "Newsletter",
      Pretreatment_Stages: (d.pretreatment || "").split(", ").filter(Boolean),
      Line_Specs: lines([
        ["Factory enclosure (L*W*H, m)", d.enclosure],
        ["Workpiece size max (L*W*H, mm)", d.workpiece_size],
        ["Workpiece material", d.material],
        ["Max weight per workpiece (kg)", d.weight_max],
        ["Regular weight per workpiece (kg)", d.weight_regular],
        ["Heating energy", d.heating],
        ["Coating method", d.coating_method],
        ["Frequent powder color change", d.color_change],
        ["Number of colors", d.colors],
      ]),
      UTM_Source: d.utm_source,
      UTM_Campaign: d.utm_campaign,
      Pages_Viewed: int(d.pages_viewed),
      Articles_Read: d.articles_read,
      Video_Played: d.video_played === "yes" ? "true" : "false",
      Web_Context: lines([
        ["UTM medium", d.utm_medium],
        ["UTM term", d.utm_term],
        ["UTM content", d.utm_content],
        ["First referrer", d.first_referrer],
        ["First landing page", d.first_landing],
        ["First visit", d.first_visit],
        ["Visits", d.visits],
        ["Industry interests", d.interests],
        ["Conversion page", d.page],
      ]),
    };
  }

  /* ---------------- Gửi qua Zoho Web-to-Lead (form ẩn + iframe) ---------------- */
  function sendWebform(kind, lead) {
    const cfg = CONFIG.webform[kind];
    if (!cfg || !cfg.action) return Promise.resolve({ ok: false, reason: "not-configured" });
    return new Promise((resolve) => {
      const name = `crm_${kind}_${Date.now()}`;
      const frame = Object.assign(document.createElement("iframe"), { name, hidden: true });
      const form = Object.assign(document.createElement("form"), { method: "POST", action: cfg.action, target: name, acceptCharset: "UTF-8", hidden: true });
      const add = (k, v) => form.append(Object.assign(document.createElement("input"), { type: "hidden", name: k, value: v }));
      Object.entries(cfg.hidden || {}).forEach(([k, v]) => add(k, v));
      Object.entries(lead).forEach(([api, value]) => {
        const input = cfg.names[api];
        if (!input) return; // trường chưa có trong webform → bỏ qua
        if ((cfg.checkboxes || []).includes(api)) {
          if (value === "true") add(input, "on");
          return;
        }
        (Array.isArray(value) ? value : [value]).filter((v) => v !== "" && v != null).forEach((v) => add(input, v));
      });
      const done = (ok) => { resolve({ ok, reason: ok ? "" : "timeout" }); setTimeout(() => { frame.remove(); form.remove(); }, 1000); };
      const timer = setTimeout(() => done(false), 15000);
      frame.addEventListener("load", () => { clearTimeout(timer); done(true); });
      document.body.append(frame, form);
      form.submit();
    });
  }

  async function submit(kind, fields) {
    if (!CONFIG.enabled) return { ok: false, reason: "no-provider" };
    if (!liveHost()) return { ok: false, reason: "not-live-domain" };
    try {
      return await sendWebform(kind, buildLead(kind, { ...fields, ...context() }));
    } catch {
      return { ok: false, reason: "network" };
    }
  }

  window.HTCT_CRM = {
    submit, track, context,
    preview: (kind, fields) => buildLead(kind, { ...fields, ...context() }), // để kiểm tra dữ liệu sẽ gửi
    configured: () => CONFIG.enabled && liveHost(),
  };
})();
