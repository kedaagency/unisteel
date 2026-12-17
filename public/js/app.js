/* UNI STEEL — shared behaviour: content loading, language, header/footer, page renderers, WhatsApp, form. */
(function () {
  "use strict";

  /* ---------- language ---------- */
  var LANG_KEY = "unisteel_lang";
  var params = new URLSearchParams(location.search);
  var lang = "ar";
  try {
    lang = params.get("lang") || localStorage.getItem(LANG_KEY) || "ar";
  } catch (e) { lang = params.get("lang") || "ar"; }
  if (lang !== "ar" && lang !== "en") lang = "ar";
  if (params.get("lang")) { try { localStorage.setItem(LANG_KEY, lang); } catch (e) {} }

  function t(key) { return (STR[lang] && STR[lang][key]) || STR.ar[key] || key; }
  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  /* raw* return plain text, name/desc return HTML-escaped text for innerHTML */
  function rawName(o) { return lang === "ar" ? (o.ar || o.en || "") : (o.en || o.ar || ""); }
  function rawDesc(o) { return lang === "ar" ? (o.dAr || o.dEn || "") : (o.dEn || o.dAr || ""); }
  function rawDet(o) { return lang === "ar" ? (o.detAr || o.detEn || "") : (o.detEn || o.detAr || ""); }
  function name(o) { return esc(rawName(o)); }
  function desc(o) { return esc(rawDesc(o)); }
  function byId(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }
  function paragraphs(text) {
    return String(text || "").split(/\n+/).filter(Boolean).map(function (p) { return "<p>" + esc(p) + "</p>"; }).join("");
  }

  /* ---------- helpers ---------- */
  var page = document.body.dataset.page || "home";
  var DEF_IMAGES = JSON.parse(JSON.stringify((typeof SITE === "object" && SITE.images) || {}));
  var PH_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 15l5-4 4 3 3-2 6 4"/><circle cx="9" cy="9" r="1.3"/></svg>';
  var PLAY_ICON = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';
  var WA_ICON = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.04 2a9.9 9.9 0 0 0-8.5 14.96L2 22l5.2-1.5A9.9 9.9 0 1 0 12.04 2Zm0 18.1a8.1 8.1 0 0 1-4.13-1.13l-.3-.18-3.08.89.9-3-.2-.31A8.1 8.1 0 1 1 12.04 20.1Zm4.45-6.06c-.24-.12-1.44-.71-1.66-.79-.22-.08-.39-.12-.55.12-.16.24-.63.79-.77.95-.14.16-.28.18-.52.06a6.6 6.6 0 0 1-1.94-1.2 7.3 7.3 0 0 1-1.34-1.67c-.14-.24-.02-.37.1-.49.11-.11.24-.28.36-.42.12-.14.16-.24.24-.4.08-.16.04-.3-.02-.42-.06-.12-.55-1.32-.75-1.8-.2-.47-.4-.41-.55-.42h-.47c-.16 0-.42.06-.64.3-.22.24-.84.82-.84 2s.86 2.32.98 2.48c.12.16 1.7 2.6 4.1 3.65.57.25 1.02.4 1.37.5.58.18 1.1.16 1.51.1.46-.07 1.44-.59 1.64-1.16.2-.57.2-1.06.14-1.16-.06-.1-.22-.16-.46-.28Z"/></svg>';
  var CALL_ICON = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.6a1 1 0 0 1-.25 1z"/></svg>';

  function waLink(text) { return "https://wa.me/" + SITE.whatsapp + "?text=" + encodeURIComponent(text); }
  /* wa.me link for one person's number (01x... -> 201x...) */
  function waTo(p, text) {
    var d = String(p || "").replace(/\D/g, "");
    if (d.indexOf("00") === 0) d = d.slice(2);
    if (/^01\d{9}$/.test(d)) d = "2" + d;
    return "https://wa.me/" + d + "?text=" + encodeURIComponent(text);
  }
  var USER_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8"/></svg>';
  function contactList() {
    return (SITE.contacts && SITE.contacts.length) ? SITE.contacts : (SITE.phones || []).map(function (p) { return { ar: "", en: "", phone: p, photo: "" }; });
  }
  function contactName(c) { return lang === "ar" ? (c.ar || c.en || "") : (c.en || c.ar || ""); }
  function contactTitle(c) { return lang === "ar" ? (c.tAr || c.tEn || "") : (c.tEn || c.tAr || ""); }
  function personCard(c) {
    var nm = contactName(c), tt = contactTitle(c);
    return '<div class="person">' +
      (c.photo ? '<img class="person-photo" src="' + esc(c.photo) + '" alt="' + esc(nm) + '" loading="lazy">' : '<div class="person-photo ph-user">' + USER_ICON + "</div>") +
      '<div class="person-info">' + (nm ? "<b>" + esc(nm) + "</b>" : "") + (tt ? '<span class="person-role">' + esc(tt) + "</span>" : "") +
      '<a class="ltr person-num" href="' + telLink(c.phone) + '">' + esc(c.phone) + "</a>" +
      '<div class="person-act"><a class="btn btn-primary btn-sm" href="' + telLink(c.phone) + '">' + t("common.call") + "</a>" +
      '<a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="' + waTo(c.phone, t("wa.general")) + '">' + t("common.wa") + "</a></div></div></div>";
  }

  /* tel: link from whatever the admin typed: 01x... (Egypt, local) / 201x... / +201x... / 00201x... */
  function telLink(p) {
    var plus = /^\s*\+/.test(p), d = String(p || "").replace(/\D/g, "");
    if (d.indexOf("00") === 0) { d = d.slice(2); plus = true; }
    if (plus) return "tel:+" + d;
    if (d.charAt(0) === "0") return "tel:+2" + d;      // 010... -> +2010...
    return "tel:+" + d;                                 // already international (20...)
  }

  /* image placeholder; shows the real photo when a URL exists */
  function ph(labelKey, extra, imgSrc) {
    if (imgSrc) return '<div class="ph ' + (extra || "") + '"><img src="' + esc(imgSrc) + '" alt="" loading="lazy"></div>';
    return '<div class="ph ' + (extra || "") + '"><div>' + PH_ICON + "<span>" + t(labelKey) + "</span></div></div>";
  }
  function phIcon(imgSrc) {
    return '<div class="ph">' + (imgSrc ? '<img src="' + esc(imgSrc) + '" alt="" loading="lazy">' : PH_ICON) + "</div>";
  }
  function siteImg(key) { return (SITE.images && SITE.images[key]) || DEF_IMAGES[key] || ""; }
  function venueImg(type) { return ((SITE.images && SITE.images.venues) || {})[type] || (DEF_IMAGES.venues || {})[type] || ""; }
  // product cards use a 600px copy of the built-in photos (about 3x lighter); uploaded photos are already compressed
  function thumb(u) { return /^img\/products\/[\w-]+\.webp$/.test(u || "") ? u.replace("img/products/", "img/products/sm/") : u; }

  function $(sel, root) { return (root || document).querySelector(sel); }

  /* ---------- modal (video / project details) ---------- */
  var modalReturn = null, heroWasPlaying = false;
  function openModal(html) {
    closeModal();
    modalReturn = document.activeElement;
    var hv = $(".hero-vid");
    heroWasPlaying = !!(hv && !hv.paused);
    if (heroWasPlaying) hv.pause();
    var m = document.createElement("div");
    m.className = "modal"; m.id = "modal";
    m.setAttribute("role", "dialog"); m.setAttribute("aria-modal", "true");
    m.innerHTML = '<div class="modal-box"><button class="modal-close" type="button" aria-label="' + t("common.close") + '">&times;</button>' + html + "</div>";
    document.body.appendChild(m);
    document.body.style.overflow = "hidden";
    var cb = m.querySelector(".modal-close");
    if (cb) cb.focus();
  }
  function closeModal() {
    var m = $("#modal");
    if (!m) return;
    m.remove();
    document.body.style.overflow = "";
    var hv = $(".hero-vid");
    if (hv && heroWasPlaying) { var pr = hv.play(); if (pr && pr.catch) pr.catch(function () {}); }
    heroWasPlaying = false;
    if (modalReturn && modalReturn.focus && document.contains(modalReturn)) modalReturn.focus();
    modalReturn = null;
  }
  function videoHtml(url, quiet) {
    var h = videoHtmlRaw(url);
    return quiet ? h.replace(/autoplay=(?:1|true)/g, "autoplay=0").replace(" controls autoplay playsinline>", " controls playsinline preload=\"metadata\">") : h;
  }
  function videoHtmlRaw(url) {
    var yt = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([\w-]{6,})/);
    if (yt) return '<div class="video"><iframe src="https://www.youtube.com/embed/' + yt[1] + '?autoplay=1" allow="autoplay; encrypted-media; fullscreen" allowfullscreen title="Video"></iframe></div>';
    if (/^https:\/\/((www|m|web)\.)?facebook\.com\/(reel\/|watch|[^\/?#]+\/videos\/)|^https:\/\/fb\.watch\//.test(url)) {
      return '<div class="video"><iframe src="https://www.facebook.com/plugins/video.php?href=' + encodeURIComponent(url) + '&show_text=false&autoplay=true&t=0" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen title="Video"></iframe></div>' +
        '<p class="video-link"><a href="' + esc(url) + '" target="_blank" rel="noopener">' + t("common.openfb") + " ↗</a></p>";
    }
    var vm = url.match(/vimeo\.com\/(\d+)/);
    if (vm) return '<div class="video"><iframe src="https://player.vimeo.com/video/' + vm[1] + '?autoplay=1" allow="autoplay; fullscreen" allowfullscreen title="Video"></iframe></div>';
    if (/\.(mp4|webm)(\?|$)/i.test(url)) return '<div class="video"><video src="' + esc(url) + '" controls autoplay playsinline></video></div>';
    return '<p><a class="btn btn-primary" href="' + esc(url) + '" target="_blank" rel="noopener">' + t("common.watch") + "</a></p>";
  }

  /* ---------- header / footer ---------- */
  var NAV = [
    ["index.html", "nav.home", "home"],
    ["products.html", "nav.products", "products"],
    ["solutions.html", "nav.solutions", "solutions"],
    ["projects.html", "nav.projects", "projects"],
    ["about.html", "nav.about", "about"],
    ["contact.html", "nav.contact", "contact"]
  ];

  function logo(variant) { return '<img class="logo-img" src="img/logo-' + variant + '.webp" alt="UNI STEEL — Commercial Kitchen Solutions" width="400" height="182">'; }

  var THEME_KEY = "unisteel_theme";
  var THEME_ICONS = '<svg class="i-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>' +
    '<svg class="i-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
  function toggleTheme() {
    var next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
  }

  function isActive(key) { return key === page || (key === "products" && page === "product"); }

  function closeMenu() {
    var n = $("#mobile-nav"), mb = $("#menu-btn");
    if (n && n.classList.contains("open")) { n.classList.remove("open"); if (mb) mb.setAttribute("aria-expanded", "false"); }
  }
  function renderHeader() {
    var links = NAV.map(function (n) {
      return '<a href="' + n[0] + '" class="' + (isActive(n[2]) ? "active" : "") + '">' + t(n[1]) + "</a>";
    }).join("");
    var hours = rawName(SITE.hours || {});
    var topbar = '<div class="topbar"><div class="container topbar-row"><div class="topbar-info">' +
      '<a class="ltr" href="' + telLink(SITE.phones[0]) + '">' + esc(SITE.phones[0]) + "</a>" +
      (hours ? "<span>" + esc(hours) + "</span>" : "") +
      '<span class="topbar-addr">' + name(SITE.address) + "</span></div>" +
      '<a class="topbar-cta" href="contact.html">' + t("nav.cta") + "</a></div></div>";
    $("#site-header").innerHTML = topbar +
      '<header class="site-header"><div class="container"><div class="pill header-row">' +
      '<a href="index.html" class="logo">' + logo("white") + "</a>" +
      '<nav class="nav" aria-label="Main">' + links + "</nav>" +
      '<div class="header-actions">' +
      '<button class="theme-btn" id="theme-btn" type="button" aria-label="' + t("theme.toggle") + '" title="' + t("theme.toggle") + '">' + THEME_ICONS + "</button>" +
      '<button class="lang-btn" id="lang-btn" type="button">' + t("lang.switch") + "</button>" +
      '<a href="contact.html" class="btn header-cta"><span>' + t("nav.cta") + '</span><span class="btn-ico"></span></a>' +
      '<button class="menu-btn" id="menu-btn" type="button" aria-label="' + t("nav.menu") + '" aria-expanded="false" aria-controls="mobile-nav"><span></span></button>' +
      "</div></div>" +
      '<nav class="mobile-nav" id="mobile-nav" aria-label="Mobile">' + links +
      '<a class="btn btn-primary" href="contact.html">' + t("nav.cta") + "</a></nav></div></header>";

    $("#theme-btn").addEventListener("click", toggleTheme);
    $("#lang-btn").addEventListener("click", function () { setLang(lang === "ar" ? "en" : "ar"); });
    var mb = $("#menu-btn");
    mb.addEventListener("click", function () {
      var open = $("#mobile-nav").classList.toggle("open");
      mb.setAttribute("aria-expanded", open);
    });
    $("#mobile-nav").addEventListener("click", function (e) { if (e.target.closest("a")) closeMenu(); });
  }

  function renderFooter() {
    var cats = CATEGORIES.map(function (c) {
      return '<a href="products.html?cat=' + esc(c.id) + '">' + name(c) + "</a>";
    }).join("");
    var links = NAV.map(function (n) { return '<a href="' + n[0] + '">' + t(n[1]) + "</a>"; }).join("");
    var phones = contactList().map(function (c) {
      var nm = contactName(c);
      return '<a class="f-person" href="' + telLink(c.phone) + '">' + (nm ? "<small>" + esc(nm) + "</small>" : "") + '<b class="ltr">' + esc(c.phone) + "</b></a>";
    }).join("");
    var email = SITE.email ? '<a class="f-person" href="mailto:' + esc(SITE.email) + '"><small>' + t("info.email") + '</small><b class="ltr">' + esc(SITE.email) + "</b></a>" : "";
    var addr = name(SITE.address || {});
    var first = contactList()[0];
    $("#site-footer").innerHTML =
      '<footer class="site-footer"><div class="container"><div class="footer-grid">' +
      '<div class="footer-brand"><a href="index.html" class="logo">' + logo("white") + "</a>" +
      '<p class="footer-about">' + t("footer.about") + "</p>" +
      '<div class="f-actions">' + (first ? '<a class="f-chip" href="' + telLink(first.phone) + '">' + CALL_ICON + "<span>" + t("float.call") + "</span></a>" : "") +
      '<a class="f-chip wa" href="' + waLink(t("wa.general")) + '" target="_blank" rel="noopener">' + WA_ICON + "<span>" + t("common.wa") + "</span></a></div></div>" +
      '<div class="f-col"><h4>' + t("footer.links") + "</h4>" + links + "</div>" +
      '<div class="f-col"><h4>' + t("footer.cats") + "</h4>" + cats + "</div>" +
      '<div class="f-col"><h4>' + t("footer.contact") + "</h4>" + phones + email + (addr ? '<p class="f-addr">' + addr + "</p>" : "") + "</div>" +
      '</div><div class="footer-big" aria-hidden="true">' + t("footer.big") + '</div>' +
      '<div class="footer-bottom"><span class="copy">© ' + new Date().getFullYear() + " UNI STEEL. " + t("footer.rights") + '</span>' +
      '<a class="powered" href="https://www.kedaagency.com" target="_blank" rel="noopener" aria-label="Powered by Keda Agency"><span>Powered by</span><img src="img/keda-logo-white.webp" alt="Keda Agency" width="320" height="131" loading="lazy"></a></div></div></footer>' +
      '<div class="float-stack"><a class="float-btn call-float" href="' + telLink(SITE.phones[0]) + '" aria-label="' + t("float.call") + '">' + CALL_ICON + "</a>" +
      '<a class="float-btn wa-float" href="' + waLink(t("wa.general")) + '" target="_blank" rel="noopener" aria-label="WhatsApp">' + WA_ICON + "</a></div>";
  }

  /* ---------- reusable fragments ---------- */
  function productCard(p) {
    var cat = byId(CATEGORIES, p.cat) || { ar: "", en: "" };
    return '<a class="product-card" href="product.html?id=' + encodeURIComponent(p.id) + '">' +
      ph("ph.product", "", thumb(p.images && p.images[0])) +
      '<div class="cat-body"><span class="tag">' + name(cat) + "</span><h3>" + name(p) + "</h3><p>" + desc(p) +
      '</p><span class="cat-more">' + t("common.details") + " ›</span></div></a>";
  }

  function projectMedia(p) {
    var vids = (p.videos || []).slice();
    if (p.video && vids.indexOf(p.video) < 0) vids.unshift(p.video);
    return { images: (p.images || []).filter(Boolean), videos: vids.filter(Boolean) };
  }
  function projectCard(p) {
    var type = byId(PROJECT_TYPES, p.type) || { ar: "", en: "" };
    var m = projectMedia(p);
    var badge = (m.images.length > 1 || m.videos.length)
      ? '<span class="media-badge">' + (m.images.length > 1 ? m.images.length + " " + t("pj.photos") : "") +
        (m.images.length > 1 && m.videos.length ? " · " : "") + (m.videos.length ? "▶ " + m.videos.length : "") + "</span>" : "";
    return '<a class="project-card" href="project.html?id=' + encodeURIComponent(p.id) + '">' + ph("ph.project", "", m.images[0] || venueImg(p.type)) + badge +
      '<div class="cat-body"><span class="tag">' + name(type) + "</span><h3>" + name(p) + "</h3>" +
      (rawName(p.items || {}) ? "<p><strong>" + t("projects.items") + "</strong> " + esc(rawName(p.items || {})) + "</p>" : "") + "</div></a>";
  }

  /* ---------- project page: one big viewer for photos and videos, with thumbnails ---------- */
  var pj = { items: [], i: 0, id: "" };
  function ytId(u) { var m = String(u).match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([\w-]{6,})/); return m ? m[1] : ""; }
  function pjThumb(it, i) {
    var inner;
    if (it.t === "img") inner = '<img src="' + esc(thumb(it.u)) + '" alt="" loading="lazy">';
    else if (/\.(mp4|webm)(\?|$)/i.test(it.u)) inner = '<video src="' + esc(it.u) + '#t=0.6" preload="metadata" muted playsinline tabindex="-1"></video><i class="pl"></i>';
    else if (ytId(it.u)) inner = '<img src="https://i.ytimg.com/vi/' + ytId(it.u) + '/hqdefault.jpg" alt="" loading="lazy"><i class="pl"></i>';
    else inner = '<i class="pl"></i>';
    return '<button type="button" class="pj-thumb' + (i === pj.i ? " active" : "") + '" data-pj="' + i + '" aria-label="' + (it.t === "img" ? (i + 1) : t("pj.play")) + '">' + inner + "</button>";
  }
  function pjShow(i, play) {
    var st = $("#pj-stage");
    if (!st || !pj.items.length) return;
    pj.i = (i + pj.items.length) % pj.items.length;
    var it = pj.items[pj.i];
    var body = it.t === "img"
      ? '<img class="pj-bg" src="' + esc(it.u) + '" alt="" aria-hidden="true"><img src="' + esc(it.u) + '" alt="' + esc(pj.title) + '" data-zoom="1">'
      : videoHtml(it.u, !play);
    st.querySelector(".pj-view").innerHTML = body;
    var c = st.querySelector(".pj-count");
    if (c) c.textContent = (pj.i + 1) + " / " + pj.items.length;
    document.querySelectorAll(".pj-thumb").forEach(function (b) { b.classList.toggle("active", +b.dataset.pj === pj.i); });
    var act = $(".pj-thumb.active");
    if (act && act.scrollIntoView && act.parentElement.scrollWidth > act.parentElement.clientWidth) act.scrollIntoView({ block: "nearest", inline: "center" });
  }

  function stepsHtml(long) {
    var out = "";
    for (var i = 1; i <= 4; i++) {
      out += '<div class="step"><h3>' + t("step." + i + ".t") + "</h3><p>" + t(long ? "sol." + i + ".d" : "step." + i + ".d") + "</p></div>";
    }
    return out;
  }

  function venuesHtml() {
    return PROJECT_TYPES.map(function (v) { return '<span class="venue">' + t("venue." + v.id) + "</span>"; }).join("");
  }

  function circlesHtml() {
    var vi = (SITE.images && SITE.images.venues) || {};
    return PROJECT_TYPES.map(function (v) {
      return '<div class="circle">' + phIcon(vi[v.id] || venueImg(v.id)) + "<span>" + t("venue." + v.id) + "</span></div>";
    }).join("");
  }

  function menuItem(c) {
    return '<a class="menu-item" href="products.html?cat=' + esc(c.id) + '"><span class="dot"></span><div><h3>' + name(c) + "</h3><p>" + desc(c) + "</p></div></a>";
  }

  function svcHtml() {
    var si = (SITE.images && SITE.images.svc) || [];
    var out = "";
    for (var i = 1; i <= 3; i++) {
      out += '<article class="svc' + (i === 2 ? " hl" : "") + '"><h3>' + t("svc." + i + ".t") + "</h3><p>" + t("svc." + i + ".d") + "</p>" +
        ph("ph.project", "", si[i - 1] || (DEF_IMAGES.svc || [])[i - 1]) + '<a class="btn ' + (i === 2 ? "btn-primary" : "btn-dark") + '" href="solutions.html"><span>' + t("svc.more") +
        '</span><span class="btn-ico"></span></a></article>';
    }
    return out;
  }

  function tabsHtml(items, active, allKey, attr) {
    var html = '<button class="tab' + (!active ? " active" : "") + '" data-' + attr + '="">' + t(allKey) + "</button>";
    items.forEach(function (i) {
      html += '<button class="tab' + (active === i.id ? " active" : "") + '" data-' + attr + '="' + esc(i.id) + '">' + name(i) + "</button>";
    });
    return html;
  }

  /* ---------- trust sections: each one is hidden until its data is filled ---------- */
  function renderTrust() {
    var box = $("#home-trust");
    if (!box) return;
    var html = "";
    if (SITE.stats && SITE.stats.length) {
      html += '<section class="section"><div class="container"><div class="stats">' +
        SITE.stats.map(function (x) {
          return '<div class="stat"><strong class="ltr">' + esc(x.value) + "</strong><span>" + name(x) + "</span></div>";
        }).join("") + "</div></div></section>";
    }
    if (SITE.credentials && SITE.credentials.length) {
      html += '<section class="section alt"><div class="container"><div class="section-head"><h2>' + t("cred.title") + '</h2></div><div class="venues">' +
        SITE.credentials.map(function (x) { return '<span class="venue">' + name(x) + "</span>"; }).join("") + "</div></div></section>";
    }
    var ex = SITE.exportCountries && (lang === "ar" ? SITE.exportCountries.ar : SITE.exportCountries.en);
    if (ex && ex.length) {
      html += '<section class="section"><div class="container"><div class="section-head"><h2>' + t("export.title") + "</h2><p>" + t("export.sub") +
        '</p></div><div class="venues">' + ex.map(function (c) { return '<span class="venue">' + esc(c) + "</span>"; }).join("") + "</div></div></section>";
    }
    box.innerHTML = html;
  }

  /* ---------- FAQ ---------- */
  var FAQ_COUNT = 7;
  function renderFaq() {
    var box = $("#faq-list");
    if (!box) return;
    var html = "";
    for (var i = 1; i <= FAQ_COUNT; i++) {
      html += "<details" + (i === 1 ? " open" : "") + "><summary>" + t("faq." + i + ".q") + "</summary><p>" + t("faq." + i + ".a") + "</p></details>";
    }
    box.innerHTML = html;
  }

  /* ---------- page renderers ---------- */
  /* ---------- auto-moving product strip (home) ----------
     The cards are doubled so the strip can loop without a jump. It keeps moving under the mouse; it only pauses while the visitor drags / touches it,
     while the tab is hidden or the strip is off screen, and it stays still when the visitor prefers reduced motion.
     People can still drag / swipe it by hand. */
  var RAIL_SPEED = 42; // pixels per second
  var rail = { raf: 0, bound: false, hold: false, resumeAt: 0, visible: true, pos: 0, last: 0 };
  function railLoop(t) {
    var el = $("#home-rail");
    if (el && el.classList.contains("auto") && el.children.length > 1) {
      var n = el.children.length / 2;
      var loopWidth = Math.abs(el.children[n].getBoundingClientRect().left - el.children[0].getBoundingClientRect().left);
      var cur = Math.abs(el.scrollLeft);
      var dt = Math.min(250, t - (rail.last || t)); // capped so a long pause (hidden tab) never causes a jump
      rail.last = t;
      if (rail.hold || t < rail.resumeAt || document.hidden || !rail.visible) rail.pos = cur; // follow the visitor's own scrolling
      else rail.pos += RAIL_SPEED * dt / 1000;
      if (loopWidth > 0 && rail.pos >= loopWidth) rail.pos -= loopWidth;
      var target = Math.round(rail.pos);
      if (Math.abs(target - cur) >= 1) el.scrollLeft = document.documentElement.dir === "rtl" ? -target : target;
    }
    rail.raf = requestAnimationFrame(railLoop);
  }
  function startRail(el) {
    el.scrollLeft = 0; rail.pos = 0; rail.last = 0;
    var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || el.children.length < 3) { el.classList.remove("auto"); return; }
    var copy = document.createDocumentFragment();
    Array.prototype.slice.call(el.children).forEach(function (c) {
      var k = c.cloneNode(true);
      k.setAttribute("aria-hidden", "true"); k.setAttribute("tabindex", "-1");
      copy.appendChild(k);
    });
    el.appendChild(copy);
    el.classList.add("auto");
    if (rail.bound) return;
    rail.bound = true;
    var hold = function () { rail.hold = true; };
    var release = function (ms) { return function () { rail.hold = false; rail.resumeAt = performance.now() + ms; }; };
    el.addEventListener("pointerdown", hold);
    el.addEventListener("pointerup", release(2500));
    el.addEventListener("pointercancel", release(2500));
    el.addEventListener("touchstart", hold, { passive: true });
    el.addEventListener("touchend", release(2500), { passive: true });
    el.addEventListener("wheel", function () { rail.resumeAt = performance.now() + 2500; }, { passive: true });
    if ("IntersectionObserver" in window) new IntersectionObserver(function (e) { rail.visible = e[0].isIntersecting; }).observe(el);
    rail.raf = requestAnimationFrame(railLoop);
  }

  var state = { cat: params.get("cat") || "", ptype: "" };
  var DEFAULT_FEATURED = ["gas-range", "undercounter-fridge", "pizza-oven", "hot-holding", "steam-kettle", "prep-table", "display-showcase", "fryer"];

  var renderers = {
    home: function () {
      var hm = $("#hero-media");
      var hi = siteImg("hero");
      // an uploaded file (mp4/webm) plays by itself, muted, on top of the photo; a Facebook/YouTube link opens in the popup
      var hv = SITE.heroVideo || "";
      var direct = /\.(mp4|webm)(\?|$)/i.test(hv);
      var still = (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) || (navigator.connection && navigator.connection.saveData);
      hm.innerHTML = (direct ? '<video class="hero-vid" src="' + esc(hv) + '"' + (hi ? ' poster="' + esc(hi) + '"' : "") + ' muted loop playsinline' + (still ? "" : " autoplay") + ' preload="auto" aria-hidden="true" tabindex="-1"></video>'
        : hi ? '<img src="' + esc(hi) + '" alt="" fetchpriority="high">' : "") +
        (SITE.heroVideo && !direct ? '<button class="play hero-play" type="button" data-video="' + esc(SITE.heroVideo) + '" aria-label="' + t("hero.watch") + '">' + PLAY_ICON + "<em>" + t("hero.watch") + "</em></button>" : "") +
        ((hi || direct) ? "" : '<span class="ph-label">' + t("hero.media") + "</span>");
      var hvEl = direct && $(".hero-vid", hm);
      if (hvEl && !still) {
        hvEl.muted = true;
        var pp = hvEl.play();
        if (pp && pp.catch) pp.catch(function () {});
      }
      hm.classList.toggle("has-img", !!hi);

      // slow ticker of the places and promises, right under the hero
      var heroEl = $(".hero"), mq = $("#home-marquee");
      if (heroEl && !mq) { mq = document.createElement("div"); mq.id = "home-marquee"; mq.className = "marquee"; mq.setAttribute("aria-hidden", "true"); heroEl.parentNode.insertBefore(mq, heroEl.nextSibling); }
      if (mq) {
        var words = [];
        PROJECT_TYPES.forEach(function (v, i) { words.push(t("venue." + v.id)); if (CATEGORIES[i]) words.push(rawName(CATEGORIES[i])); });
        var row = words.map(function (w) { return "<span>" + w + "</span>"; }).join("");
        mq.innerHTML = '<div class="marquee-track">' + row + row + row + row + "</div>";
      }

      // two product cards floating over the hero photo
      var hf = $("#hero-floats");
      if (hf && direct) hf.innerHTML = ""; // a looping factory video plays on its own: nothing on top of it
      else if (hf) {
        var picks = ["pizza-oven", "display-showcase"].map(function (id) { return byId(PRODUCTS, id); }).filter(function (p) { return p && p.images && p.images[0]; });
        if (picks.length < 2) picks = PRODUCTS.filter(function (p) { return p.images && p.images[0]; }).slice(0, 2);
        hf.innerHTML = picks.map(function (p) {
          return '<a class="hero-float" href="product.html?id=' + encodeURIComponent(p.id) + '"><img src="' + esc(thumb(p.images[0])) + '" alt="" loading="lazy">' +
            "<span><b>" + name(p) + "</b><small>" + t("common.quote") + " ›</small></span></a>";
        }).join("");
      }

      var featured = PRODUCTS.filter(function (p) { return p.featured; });
      if (!featured.length) featured = DEFAULT_FEATURED.map(function (id) { return byId(PRODUCTS, id); }).filter(Boolean);
      // keep the rail from looking empty when only a few products are marked for the home page
      PRODUCTS.forEach(function (p) { if (featured.length < 4 && featured.indexOf(p) < 0) featured.push(p); });
      $("#home-rail").innerHTML = featured.slice(0, 12).map(productCard).join("");
      startRail($("#home-rail"));
      $("#home-svc").innerHTML = svcHtml();
      $("#menu-left").innerHTML = CATEGORIES.slice(0, 3).map(menuItem).join("");
      $("#menu-right").innerHTML = CATEGORIES.slice(3).map(menuItem).join("");
      $("#menu-center").innerHTML = ph("ph.category", "", siteImg("menu"));
      $("#home-steps").innerHTML = stepsHtml(false);
      $("#home-venues").innerHTML = circlesHtml();
      $("#home-projects").innerHTML = PROJECTS.slice(0, 3).map(projectCard).join("");
      $("#home-factory-img").innerHTML = ph("ph.factory", "", siteImg("factory"));
      var hc = $("#home-contacts");
      if (hc) hc.innerHTML = contactList().map(personCard).join("");
      renderTrust();
      renderFaq();
    },

    products: function () {
      if (state.cat && !byId(CATEGORIES, state.cat)) state.cat = ""; // unknown ?cat= falls back to "All"
      $("#cat-tabs").innerHTML = tabsHtml(CATEGORIES, state.cat, "products.all", "cat");
      var list = PRODUCTS.filter(function (p) { return !state.cat || p.cat === state.cat; });
      $("#product-grid").innerHTML = list.length ? list.map(productCard).join("") : '<p class="empty">' + t("products.empty") + "</p>";
    },

    product: function () {
      var p = byId(PRODUCTS, params.get("id"));
      var root = $("#product-root");
      if (!p) {
        root.innerHTML = '<p class="empty">' + t("product.notfound") + '</p><a class="btn btn-ghost" href="products.html">' + t("product.back") + "</a>";
        return;
      }
      var cat = byId(CATEGORIES, p.cat) || { ar: "", en: "" };
      document.title = rawName(p) + " | UNI STEEL";
      var imgs = p.images || [];
      var gallery;
      if (imgs.length) {
        gallery = '<div class="ph main" id="main-ph"><img id="main-img" src="' + esc(imgs[0]) + '" alt="' + name(p) + '"></div>';
        if (imgs.length > 1) {
          gallery += '<div class="thumbs">' + imgs.map(function (u, i) {
            return '<button type="button" class="thumb-btn' + (i === 0 ? " active" : "") + '" data-img="' + esc(u) + '"><div class="ph"><img src="' + esc(u) + '" alt="" loading="lazy"></div></button>';
          }).join("") + "</div>";
        }
      } else {
        gallery = ph("ph.product", "main");
      }
      var msg = t("wa.product") + rawName(p);
      var related = PRODUCTS.filter(function (x) { return x.cat === p.cat && x.id !== p.id; }).slice(0, 3);
      var extra = (p.specs || []).map(function (s) {
        var k = lang === "ar" ? (s.kAr || s.kEn) : (s.kEn || s.kAr);
        var v = lang === "ar" ? (s.vAr || s.vEn) : (s.vEn || s.vAr);
        return "<tr><th>" + esc(k) + "</th><td>" + esc(v) + "</td></tr>";
      }).join("");
      var det = rawDet(p);
      root.innerHTML =
        '<div class="product-grid"><div class="gallery">' + gallery + "</div>" +
        '<div class="product-info"><span class="tag">' + name(cat) + "</span><h1>" + name(p) + "</h1>" +
        '<p class="desc">' + desc(p) + " " + t("product.desc.note") + "</p>" +
        (det ? '<div class="prose">' + paragraphs(det) + "</div>" : "") +
        '<table class="specs"><tbody>' +
        extra +
        "<tr><th>" + t("spec.cat") + "</th><td>" + name(cat) + "</td></tr>" +
        "<tr><th>" + t("spec.size") + "</th><td>" + t("spec.size.v") + "</td></tr>" +
        "<tr><th>" + t("spec.made") + "</th><td>" + t("spec.made.v") + "</td></tr>" +
        "<tr><th>" + t("spec.install") + "</th><td>" + t("spec.install.v") + "</td></tr>" +
        "<tr><th>" + t("spec.warranty") + "</th><td>" + t("spec.warranty.v") + "</td></tr>" +
        "</tbody></table>" +
        '<div class="product-cta"><a class="btn btn-primary" href="contact.html?product=' + encodeURIComponent(p.id) + '">' + t("common.quote") + "</a>" +
        '<a class="btn btn-ghost" target="_blank" rel="noopener" href="' + waLink(msg) + '">' + t("common.wa") + "</a></div></div></div>" +
        (related.length ? '<h2 style="margin:56px 0 20px;font-size:1.4rem">' + t("product.related") + '</h2><div class="grid grid-3">' + related.map(productCard).join("") + "</div>" : "");
      var crumb = $("#crumb-name");
      if (crumb) crumb.innerHTML = name(p);
    },

    project: function () {
      var root = $("#project-root");
      var p = byId(PROJECTS, params.get("id"));
      if (!p) {
        root.innerHTML = '<p class="empty">' + t("pj.notfound") + '</p><a class="btn btn-ghost" href="projects.html">' + t("pj.back") + "</a>";
        return;
      }
      var type = byId(PROJECT_TYPES, p.type) || { ar: "", en: "" };
      document.title = rawName(p) + " | UNI STEEL";
      var md = projectMedia(p);
      var items = md.images.map(function (u) { return { t: "img", u: u }; }).concat(md.videos.map(function (u) { return { t: "vid", u: u }; }));
      if (!items.length) { var fb = venueImg(p.type); if (fb) items = [{ t: "img", u: fb }]; }
      if (pj.id !== p.id) { pj.i = 0; pj.id = p.id; }
      pj.items = items; pj.title = rawName(p);
      if (pj.i >= items.length) pj.i = 0;
      var det = rawDet(p), its = rawName(p.items || {});
      var stage = items.length
        ? '<div class="pj-stage" id="pj-stage"><div class="pj-view"></div>' +
          (items.length > 1 ? '<button type="button" class="pj-nav pj-prev" data-d="prev" aria-label="' + t("pj.prev") + '"></button><button type="button" class="pj-nav pj-next" data-d="next" aria-label="' + t("pj.next") + '"></button><span class="pj-count"></span>' : "") + "</div>" +
          (items.length > 1 ? '<div class="pj-thumbs">' + items.map(pjThumb).join("") + "</div>" : "")
        : ph("ph.project", "main");
      var related = PROJECTS.filter(function (x) { return x.id !== p.id; });
      related.sort(function (x, y) { return (y.type === p.type) - (x.type === p.type); });
      related = related.slice(0, 3);
      root.innerHTML = '<div class="pj-grid"><div class="pj-media">' + stage + "</div>" +
        '<div class="pj-info"><span class="tag">' + name(type) + "</span><h1>" + name(p) + "</h1>" +
        (its ? '<p class="desc"><strong>' + t("projects.items") + "</strong> " + esc(its) + "</p>" : "") +
        (det ? '<div class="prose">' + paragraphs(det) + "</div>" : "") +
        '<div class="product-cta"><a class="btn btn-primary" href="contact.html">' + t("cta.quote") + "</a>" +
        '<a class="btn btn-ghost" target="_blank" rel="noopener" href="' + waLink(t("wa.general")) + '">' + t("common.wa") + "</a></div></div></div>" +
        (related.length ? '<h2 style="margin:56px 0 20px;font-size:1.4rem">' + t("pj.related") + '</h2><div class="grid grid-3">' + related.map(projectCard).join("") + "</div>" : "");
      var crumb = $("#crumb-name");
      if (crumb) crumb.innerHTML = name(p);
      if (items.length) pjShow(pj.i);
    },

    solutions: function () {
      $("#sol-steps").innerHTML = stepsHtml(true);
      $("#sol-venues").innerHTML = venuesHtml();
    },

    projects: function () {
      $("#type-tabs").innerHTML = tabsHtml(PROJECT_TYPES, state.ptype, "products.all", "ptype");
      var list = PROJECTS.filter(function (p) { return !state.ptype || p.type === state.ptype; });
      $("#project-grid").innerHTML = list.length ? list.map(projectCard).join("") : '<p class="empty">' + t("projects.empty") + "</p>";
    },

    about: function () {
      var ap = $("#about-people");
      if (ap) ap.innerHTML = contactList().map(personCard).join("");
      $("#about-img").innerHTML = ph("ph.factory", "", siteImg("about"));
    },

    contact: function () {
      var sel = $("#f-products");
      var current = sel.value || params.get("product") || "";
      sel.innerHTML = '<option value="">' + t("f.products.ph") + "</option>" + CATEGORIES.map(function (c) {
        var items = PRODUCTS.filter(function (p) { return p.cat === c.id; });
        if (!items.length) return ""; // no empty groups in the dropdown
        return '<optgroup label="' + name(c) + '">' + items.map(function (p) {
          return '<option value="' + esc(p.id) + '">' + name(p) + "</option>";
        }).join("") + "</optgroup>";
      }).join("");
      sel.value = current;

      var typeSel = $("#f-type"), tv = typeSel.value;
      typeSel.innerHTML = '<option value="">' + t("f.type.ph") + "</option>" +
        ["restaurant", "cafe", "hotel", "central", "catering", "bakery", "other"].map(function (k) {
          return '<option value="' + k + '">' + t("t." + k) + "</option>";
        }).join("");
      typeSel.value = tv;

      var info = '<div class="people">' + contactList().map(personCard).join("") + "</div>";
      if (SITE.email) info += '<div class="info-item"><h3>' + t("info.email") + '</h3><a href="mailto:' + esc(SITE.email) + '">' + esc(SITE.email) + "</a></div>";
      info += '<div class="info-item"><h3>' + t("info.address") + '</h3><p style="direction:inherit">' + name(SITE.address) + "</p></div>";
      var hrs = rawName(SITE.hours || {});
      if (hrs) info += '<div class="info-item"><h3>' + t("info.hours") + '</h3><p style="direction:inherit">' + esc(hrs) + "</p></div>";
      if (SITE.mapEmbed) info += '<iframe class="map-ph" src="' + esc(SITE.mapEmbed) + '" loading="lazy" style="border:0;width:100%" title="' + t("info.address") + '"></iframe>';
      $("#contact-info").innerHTML = info;
      renderFaq();
    }
  };

  /* ---------- apply language ---------- */
  function applyStatic() {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    document.querySelectorAll("[data-i18n]").forEach(function (el) { el.textContent = t(el.dataset.i18n); });
    document.querySelectorAll("[data-i18n-html]").forEach(function (el) { el.innerHTML = t(el.dataset.i18nHtml); });
    document.querySelectorAll("[data-i18n-ph]").forEach(function (el) { el.placeholder = t(el.dataset.i18nPh); });
    var tk = document.body.dataset.title;
    document.title = (tk ? t(tk) + " | " : "") + "UNI STEEL — Commercial Kitchen Solutions";
    var md = document.querySelector('meta[name="description"]');
    if (md && STR[lang]["meta." + page]) md.setAttribute("content", t("meta." + page));
    document.querySelectorAll("[data-wa]").forEach(function (a) { a.href = waLink(t(a.dataset.wa)); });
  }

  /* ---------- light motion: rise-in on scroll, header depth, reading progress ---------- */
  var REVEAL_SEL = ".section-head,.row-head,.dark-block > h2,.dark-block > p,.cat-card,.project-card,.step,.fact,.stat,.person,.svc,.menu-item,.menu-center,.circle,.split > *,.cta-band .container > *,.faq-wrap > *,.specs,.gallery,.product-info,.form,.info-card,.venues,.grid > .product-card,.page-head .container > *";
  var revealIO = null;
  function initReveal(instant) {
    var items = document.querySelectorAll(REVEAL_SEL);
    var calm = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (calm || !("IntersectionObserver" in window)) return; // nothing is hidden, so nothing to reveal
    if (!revealIO) {
      revealIO = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (!e.isIntersecting) return;
          var el = e.target;
          revealIO.unobserve(el);
          el.classList.add("in");
          // hand the element back to its normal hover styles once the entrance has played
          el.addEventListener("animationend", function () { el.classList.remove("reveal", "in"); el.style.removeProperty("--d"); }, { once: true });
        });
      }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    }
    var order = new Map();
    Array.prototype.forEach.call(items, function (el) {
      if (el.dataset.rv || el.closest(".rail")) return;
      el.dataset.rv = "1";
      if (instant) return; // language switch: no replay, content is simply there
      el.classList.add("reveal");
      var p = el.parentElement, i = order.get(p) || 0;
      order.set(p, i + 1);
      el.style.setProperty("--d", Math.min(i, 6) * 70 + "ms");
      revealIO.observe(el);
    });
  }
  var chromeBound = false;
  function initChrome() {
    if (chromeBound) return;
    chromeBound = true;
    var bar = document.createElement("div");
    bar.className = "progress"; bar.setAttribute("aria-hidden", "true");
    document.body.appendChild(bar);
    var ticking = false;
    var calmMotion = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    var parallaxEl = document.querySelector("#hero-media");
    if (parallaxEl && !calmMotion) parallaxEl.classList.add("parallax");
    function update() {
      ticking = false;
      var max = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.setProperty("--p", max > 0 ? Math.min(1, window.scrollY / max).toFixed(4) : 0);
      document.body.classList.toggle("scrolled", window.scrollY > 12);
      if (parallaxEl && !calmMotion) parallaxEl.style.translate = "0 " + Math.round(Math.min(window.scrollY, 1000) * 0.1) + "px";
    }
    window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    window.addEventListener("resize", update);
    update();
  }

  /* the floating call / WhatsApp buttons step aside while the footer (with its own call / WhatsApp buttons) is on screen */
  var footerIO = null;
  function watchFooter() {
    var f = $(".site-footer");
    if (!f || !("IntersectionObserver" in window)) return;
    if (footerIO) footerIO.disconnect();
    footerIO = new IntersectionObserver(function (e) { document.body.classList.toggle("at-footer", e[0].isIntersecting); }, { rootMargin: "0px 0px -40px 0px" });
    footerIO.observe(f);
  }

  function renderAll(first) {
    applyStatic();
    renderHeader();
    renderFooter();
    watchFooter();
    if (renderers[page]) renderers[page]();
    initReveal(!first);
    initChrome();
  }

  function setLang(l) {
    lang = l;
    try { localStorage.setItem(LANG_KEY, l); } catch (e) {}
    if (params.get("lang") && window.history && history.replaceState) {
      params.delete("lang");
      var qs = params.toString();
      history.replaceState(null, "", location.pathname + (qs ? "?" + qs : "") + location.hash);
    }
    renderAll();
  }

  /* ---------- events ---------- */
  document.addEventListener("click", function (e) {
    var tab = e.target.closest(".tab");
    if (tab) {
      if (tab.dataset.cat !== undefined) { state.cat = tab.dataset.cat; renderers.products(); }
      if (tab.dataset.ptype !== undefined) { state.ptype = tab.dataset.ptype; renderers.projects(); }
      return;
    }
    var th = e.target.closest(".thumb-btn");
    if (th) {
      var main = $("#main-img");
      if (main) main.src = th.dataset.img;
      document.querySelectorAll(".thumb-btn").forEach(function (b) { b.classList.toggle("active", b === th); });
      return;
    }
    var pt = e.target.closest(".pj-thumb");
    if (pt) { pjShow(+pt.dataset.pj, true); return; }
    var pn = e.target.closest(".pj-nav");
    if (pn) { pjShow(pj.i + (pn.dataset.d === "next" ? 1 : -1)); return; }
    var zm = e.target.closest("[data-zoom]");
    if (zm) { openModal('<img class="lb" src="' + esc(zm.getAttribute("src")) + '" alt="">'); return; }
    var vid = e.target.closest("[data-video]");
    if (vid) { openModal(videoHtml(vid.dataset.video)); return; }
    if (e.target.closest(".modal-close") || e.target.id === "modal") closeModal();
    if (!e.target.closest(".site-header")) closeMenu();
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { closeModal(); closeMenu(); }
    if (page === "project" && !$("#modal") && (e.key === "ArrowLeft" || e.key === "ArrowRight") && pj.items.length > 1) {
      var fwd = (e.key === "ArrowRight") === (document.documentElement.dir !== "rtl");
      pjShow(pj.i + (fwd ? 1 : -1));
    }
    var m = $("#modal");
    if (m && e.key === "Tab") {
      var f = m.querySelectorAll('button, a[href], iframe, video[controls], [tabindex]:not([tabindex="-1"])');
      if (f.length) {
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    }
  });

  (function () {
    var x0 = null;
    document.addEventListener("touchstart", function (e) { x0 = e.target.closest && e.target.closest(".pj-stage") && !e.target.closest("video, iframe") ? e.touches[0].clientX : null; }, { passive: true });
    document.addEventListener("touchend", function (e) {
      if (x0 === null || !e.changedTouches[0]) return;
      var dx = e.changedTouches[0].clientX - x0; x0 = null;
      if (Math.abs(dx) < 50) return;
      var rtl = document.documentElement.dir === "rtl";
      pjShow(pj.i + ((dx < 0) === !rtl ? 1 : -1));
    }, { passive: true });
  })();

  document.addEventListener("pointermove", function (e) {
    if (e.pointerType === "touch" || !e.target.closest) return;
    var c = e.target.closest(".product-card, .cat-card, .project-card, .step, .person, .svc, .fact");
    if (!c) return;
    var r = c.getBoundingClientRect();
    c.style.setProperty("--mx", Math.round(e.clientX - r.left) + "px");
    c.style.setProperty("--my", Math.round(e.clientY - r.top) + "px");
  }, { passive: true });

  // a field marked invalid clears as soon as the visitor fixes it
  document.addEventListener("input", function (e) {
    if (e.target.closest && e.target.closest("#quote-form") && e.target.hasAttribute("aria-invalid")) e.target.removeAttribute("aria-invalid");
  });

  document.addEventListener("submit", function (e) {
    if (e.target.id !== "quote-form") return;
    e.preventDefault();
    var f = e.target;
    var status = $("#form-status");
    var v = function (id) { return (f.querySelector(id).value || "").trim(); };
    var bad = [];
    if (!v("#f-name")) bad.push("#f-name");
    if (v("#f-phone").replace(/\D/g, "").length < 7) bad.push("#f-phone");
    f.querySelectorAll("[aria-invalid]").forEach(function (el) { el.removeAttribute("aria-invalid"); });
    if (bad.length) {
      status.textContent = t(!v("#f-name") || !v("#f-phone") ? "f.required" : "f.phone.invalid");
      status.classList.add("show", "err");
      bad.forEach(function (id) { f.querySelector(id).setAttribute("aria-invalid", "true"); });
      f.querySelector(bad[0]).focus(); // also scrolls the offending field into view on phones
      return;
    }
    f.querySelectorAll("[aria-invalid]").forEach(function (el) { el.removeAttribute("aria-invalid"); });
    var prod = byId(PRODUCTS, v("#f-products"));
    var type = v("#f-type");
    var lines = [t("wa.form"), "",
      t("wa.l.name") + ": " + v("#f-name"),
      t("wa.l.phone") + ": " + v("#f-phone")];
    if (type) lines.push(t("wa.l.type") + ": " + t("t." + type));
    if (v("#f-area")) lines.push(t("wa.l.area") + ": " + v("#f-area") + (lang === "ar" ? " م²" : " m²"));
    if (prod) lines.push(t("wa.l.prod") + ": " + rawName(prod));
    if (v("#f-msg")) lines.push(t("wa.l.msg") + ": " + v("#f-msg"));

    if (SITE.formEndpoint) {
      try {
        fetch(SITE.formEndpoint, {
          method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ name: v("#f-name"), phone: v("#f-phone"), type: type, area: v("#f-area"),
            product: prod ? (prod.en || prod.ar) : "", message: v("#f-msg"), lang: lang })
        }).catch(function () {});
      } catch (err) {}
    }
    if (window.fbq) fbq("track", "Lead");
    if (window.gtag) gtag("event", "generate_lead");
    var link = waLink(lines.join("\n"));
    status.textContent = t("f.success") + " ";
    var again = document.createElement("a"); // fallback in case the browser blocked the pop-up
    again.href = link; again.target = "_blank"; again.rel = "noopener"; again.textContent = t("common.wa");
    again.style.textDecoration = "underline";
    status.appendChild(again);
    status.classList.remove("err");
    status.classList.add("show");
    window.open(link, "_blank", "noopener");
  });

  /* ---------- analytics (only when IDs are set) ---------- */
  function loadTracking() {
    if (SITE.ga) {
      var s = document.createElement("script");
      s.async = true; s.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(SITE.ga);
      document.head.appendChild(s);
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { dataLayer.push(arguments); };
      gtag("js", new Date()); gtag("config", SITE.ga);
    }
    if (SITE.pixel) {
      !function (f, b, e, v, n, t, s) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
        if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = "2.0"; n.queue = [];
        t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s); }
      (window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
      fbq("init", SITE.pixel); fbq("track", "PageView");
    }
  }

  /* ---------- content from the admin panel (falls back to data.js defaults) ---------- */
  var ON_LOCALHOST = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  function contentBase() { return (typeof CONTENT_BASE === "string" && CONTENT_BASE) ? CONTENT_BASE : ""; }
  // photos uploaded from the admin are stored as "gh/name.webp"; turn them into the real GitHub address
  function resolveImages(v) {
    var base = contentBase();
    if (!base) return v;
    if (typeof v === "string") return /^gh\/[a-z0-9-]+\.(?:webp|jpg|png|gif)$/.test(v) ? base + "img/" + v.slice(3) : v;
    if (Array.isArray(v)) return v.map(resolveImages);
    if (v && typeof v === "object") { Object.keys(v).forEach(function (k) { v[k] = resolveImages(v[k]); }); }
    return v;
  }
  function fetchJson(url, ms) {
    var ctl = window.AbortController ? new AbortController() : null;
    var timer = ctl ? setTimeout(function () { ctl.abort(); }, ms || 4000) : 0;
    return fetch(url, ctl ? { signal: ctl.signal } : undefined)
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; })
      .then(function (j) { clearTimeout(timer); return j; });
  }
  function loadContent() {
    // visitors read the content straight from GitHub; on localhost, or if GitHub has nothing yet, use the server
    var first = (contentBase() && !ON_LOCALHOST)
      ? fetchJson(contentBase() + "content.json", 3000)
      : Promise.resolve(null);
    return first.then(function (c) { return c || fetchJson("/api/content"); })
      .then(function (c) {
        if (!c || typeof c !== "object") return;
        c = resolveImages(c);
        if (c.site) SITE = Object.assign({}, SITE, c.site);
        if (c.categories && c.categories.length) CATEGORIES = c.categories;
        if (Array.isArray(c.products)) PRODUCTS = c.products;
        if (Array.isArray(c.projects)) PROJECTS = c.projects;
      });
  }

  loadContent().then(function () {
    loadTracking();
    renderAll(true);
  });
})();
