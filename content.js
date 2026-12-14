// stealth-mode — 유튜브 스튜디오·유튜브·인스타그램을 사무 문서처럼 보이게 한다.
// 1) 늘: 탭 제목·아이콘을 엑셀/워드로, 흑백, 썸네일·영상 흐림(마우스 올리면 선명), 로고 숨김, 자동 소리 끔
// 2) Alt+Q: 화면 전체를 가짜 엑셀/워드 창으로 덮기 / 되돌리기
(() => {
  if (window.top !== window) return; // iframe 안에서는 돌지 않음

  const DEFAULTS = {
    enabled: true,
    mode: "excel", // excel | word
    grayscale: true,
    blurMedia: true, // 예전 설정(호환용)
    mediaMode: "replace", // replace(엑셀 칸 무늬로 바꾸기) | blur(흐리게) | off
    hideLogos: true, // 로고를 엑셀/워드 표시로 바꾸기
    topBar: true, // 화면 맨 위 오피스 제목 줄
    stopVideos: true, // 자동 재생 영상 멈추고 숨기기 (직접 클릭한 영상만 재생)
    mute: true,
    startCovered: false,
    titleExcel: "2026_4분기_실적분석.xlsx - Excel",
    titleWord: "주간업무보고_1214.docx - Word",
  };
  let S = { ...DEFAULTS };
  let covered = false;
  let host = null;

  const FAV = {
    excel:
      "data:image/svg+xml," +
      encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="5" fill="#107c41"/><path d="M9 8h4.2l2.8 5.2L18.8 8H23l-4.8 8 4.8 8h-4.2L16 18.8 13.2 24H9l4.8-8z" fill="#fff"/></svg>'
      ),
    word:
      "data:image/svg+xml," +
      encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="5" fill="#185abd"/><path d="M6 8h3.6l2.2 10.4L14.4 8h3.2l2.6 10.4L22.4 8H26l-4 16h-3.4L16 14l-2.6 10H10z" fill="#fff"/></svg>'
      ),
  };

  // 그림 대신 넣을 무늬 (크기 고정 패턴이라 어떤 크기 칸에도 자연스럽게 깔림)
  const PATTERN = {
    excel:
      "data:image/svg+xml," +
      encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%"><defs><pattern id="g" width="64" height="20" patternUnits="userSpaceOnUse"><rect width="64" height="20" fill="#fff"/><path d="M64 0V20M0 20H64" stroke="#d9d9d9" stroke-width="1"/></pattern></defs><rect width="100%" height="100%" fill="url(#g)"/><rect x="0.5" y="0.5" width="99%" height="19" fill="#f3f3f3" stroke="#d9d9d9"/></svg>'
      ),
    word:
      "data:image/svg+xml," +
      encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%"><defs><pattern id="l" width="200" height="16" patternUnits="userSpaceOnUse"><rect width="200" height="16" fill="#fff"/><rect x="10" y="6" width="150" height="4" rx="2" fill="#e3e3e3"/></pattern></defs><rect width="100%" height="100%" fill="#fff"/><rect width="100%" height="100%" fill="url(#l)"/></svg>'
      ),
  };

  // 실제로 내용이 있는 그림(원본 40px 이상, 화면에 보이는 크기)만 무늬로 바꿈 — 투명·빈 그림이 칸으로 드러나지 않게
  function markImages() {
    if (!S.enabled || (S.mediaMode || "replace") !== "replace") return;
    document.querySelectorAll("img:not([data-ovc])").forEach((im) => {
      if (im.classList.contains("ov-keep")) { im.dataset.ovc = "1"; return; }
      if (!im.complete) return; // 다 받아지면 다음 차례에
      im.dataset.ovc = "1";
      if (im.naturalWidth >= 40 && im.naturalHeight >= 40) im.classList.add("ov-r");
    });
  }
  document.addEventListener("load", (e) => {
    const t = e.target;
    if (t && t.tagName === "IMG") { delete t.dataset.ovc; markImages(); }
  }, true);

  // ───────── 로고 -> 엑셀/워드 표시 ─────────
  const LOGO_SELECTORS = [
    "ytd-topbar-logo-renderer #logo-icon", "ytd-topbar-logo-renderer yt-icon", "ytd-topbar-logo-renderer ytd-yoodle-renderer",
    "ytcp-home-button #logo", "ytcp-home-button yt-icon", "ytcp-home-button iron-icon", "ytcp-home-button img",
    "#home-button #logo", "#home-button yt-icon", "ytd-topbar-logo-renderer #country-code",
    'svg[aria-label="Instagram"]', 'svg[aria-label="인스타그램"]',
  ];
  function replaceLogos() {
    if (!S.enabled || !S.hideLogos || !document.body) return;
    const appName = S.mode === "word" ? "Word" : "Excel";
    const icon = FAV[S.mode] || FAV.excel;
    document.querySelectorAll(LOGO_SELECTORS.join(",")).forEach((el) => {
      if (el.closest(".ov-badge")) return;
      el.classList.add("ov-logo-hidden");
      const parent = el.parentElement;
      if (!parent) return;
      const box = el.closest("ytd-topbar-logo-renderer, ytcp-home-button, #home-button, a") || parent;
      let badge = box.querySelector(".ov-badge");
      if (!badge) {
        badge = document.createElement("span");
        badge.className = "ov-badge";
        badge.innerHTML = '<img class="ov-keep" alt=""><span></span>';
        parent.insertBefore(badge, el);
      }
      const im = badge.querySelector("img");
      if (im.getAttribute("src") !== icon) im.setAttribute("src", icon);
      const tx = badge.querySelector("span");
      if (tx.textContent !== appName) tx.textContent = appName;
    });
  }

  // ───────── 맨 위 오피스 제목 줄 ─────────
  let topHost = null;
  const TOP_H = 32;
  function topBarHTML() {
    const word = S.mode === "word";
    const t = (word ? S.titleWord.replace(/ - Word$/, "") : S.titleExcel.replace(/ - Excel$/, "")) + " - 저장됨";
    return `<style>
      :host { all: initial; }
      .tb { position: fixed; left: 0; right: 0; top: 0; height: ${TOP_H}px; display: flex; align-items: center; gap: 12px;
        padding: 0 10px; color: #fff; background: ${word ? "#185abd" : "#107c41"};
        font: 12px "Segoe UI", "Malgun Gothic", sans-serif; user-select: none; box-sizing: border-box; }
      .ic { width: 18px; height: 18px; border-radius: 3px; background: #fff; color: ${word ? "#185abd" : "#107c41"};
        font-weight: 800; font-size: 12px; display: inline-flex; align-items: center; justify-content: center; }
      .qa { opacity: .85; letter-spacing: 4px; }
      .tt { flex: 1; text-align: center; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .sr { background: rgba(255,255,255,.18); padding: 3px 60px 3px 10px; border-radius: 4px; }
      .wc { letter-spacing: 18px; font-size: 13px; }
    </style><div class="tb"><span class="ic">${word ? "W" : "X"}</span><span class="qa">💾 ↶ ↷</span><span class="tt">${esc(t)}</span><span class="sr">🔍 검색</span><span class="wc">— ▢ ✕</span></div>`;
  }
  function ensureTopBar() {
    const want = S.enabled && S.topBar && !covered && document.body;
    document.documentElement.classList.toggle("ov-top", !!want);
    if (!want) {
      if (topHost) { topHost.remove(); topHost = null; }
      unshiftFixed();
      return;
    }
    const sig = S.mode + "|" + S.titleExcel + "|" + S.titleWord;
    if (!topHost || !topHost.isConnected || topHost.dataset.sig !== sig) {
      if (topHost) topHost.remove();
      topHost = document.createElement("div");
      topHost.id = "ov-topbar-host";
      topHost.dataset.sig = sig;
      topHost.style.cssText = "all:initial;position:fixed;left:0;right:0;top:0;height:" + TOP_H + "px;z-index:2147483646;";
      topHost.attachShadow({ mode: "open" }).innerHTML = topBarHTML();
      document.documentElement.appendChild(topHost);
    }
    shiftFixed();
  }
  // 사이트의 맨 위 고정 메뉴(유튜브 상단바 등)를 오피스 줄 아래로 내림
  function shiftFixed() {
    const w = window.innerWidth;
    const seen = new Set();
    for (const x of [8, w * 0.2, w * 0.4, w * 0.6, w * 0.8, w - 8]) {
      for (const el of document.elementsFromPoint(x, TOP_H / 2)) {
        if (el === topHost || el === document.documentElement || el === document.body) continue;
        let a = el;
        while (a && a !== document.body && a !== document.documentElement) {
          if (seen.has(a)) break;
          seen.add(a);
          const cs = getComputedStyle(a);
          if ((cs.position === "fixed" || cs.position === "sticky") && !a.dataset.ovShift) {
            const r = a.getBoundingClientRect();
            if (r.top < TOP_H && r.height < window.innerHeight * 0.9) {
              a.dataset.ovShift = a.style.getPropertyValue("top") || "-";
              const cur = parseFloat(cs.top) || 0;
              a.style.setProperty("top", cur + TOP_H + "px", "important");
            }
            break;
          }
          a = a.parentElement;
        }
      }
    }
  }
  function unshiftFixed() {
    document.querySelectorAll("[data-ov-shift]").forEach((a) => {
      const orig = a.dataset.ovShift;
      if (orig === "-") a.style.removeProperty("top");
      else a.style.setProperty("top", orig);
      delete a.dataset.ovShift;
    });
  }

  // ───────── 페이지 스타일 (흑백·흐림·로고 숨김) ─────────
  const PAGE_CSS = `
    #ov-gray-veil { position: fixed !important; inset: 0 !important; pointer-events: none !important;
      z-index: 2147483645 !important; backdrop-filter: grayscale(1) contrast(.92); -webkit-backdrop-filter: grayscale(1) contrast(.92);
      background: transparent !important; }
    html.ov-blur img, html.ov-blur video, html.ov-blur canvas,
    html.ov-blur yt-image, html.ov-blur .ytp-videowall-still-image {
      filter: blur(14px) !important; transition: filter .12s ease;
    }
    html.ov-blur a:hover img, html.ov-blur a:hover video,
    html.ov-blur [role="button"]:hover img, html.ov-blur article:hover img, html.ov-blur article:hover video,
    html.ov-blur ytd-thumbnail:hover img, html.ov-blur ytcp-thumbnail:hover img,
    html.ov-blur div:hover > img, html.ov-blur div:hover > video,
    html.ov-blur img:hover, html.ov-blur video:hover, html.ov-blur canvas:hover {
      filter: none !important;
    }
    /* 그림을 엑셀 칸(워드는 줄 노트) 무늬로 바꿈. 마우스를 올리면 원래 그림 */
    html.ov-repl img.ov-r:not(.ov-keep) { content: var(--ov-pattern) !important; background: #fff !important; }
    html.ov-repl .ytp-cued-thumbnail-overlay-image, html.ov-repl .ytp-videowall-still-image,
    html.ov-repl .ytp-tooltip-bg, html.ov-repl .ytp-storyboard-framepreview-img {
      background-image: var(--ov-pattern) !important; }
    /* 마우스 올림 규칙은 위 칸 무늬 규칙(0,3,2)보다 세야 함 → 같은 img.ov-r:not(.ov-keep) 를 붙여 (0,4,x) */
    html.ov-repl a:hover img.ov-r:not(.ov-keep), html.ov-repl [role="button"]:hover img.ov-r:not(.ov-keep),
    html.ov-repl article:hover img.ov-r:not(.ov-keep), html.ov-repl ytd-thumbnail:hover img.ov-r:not(.ov-keep),
    html.ov-repl ytcp-thumbnail:hover img.ov-r:not(.ov-keep), html.ov-repl div:hover > img.ov-r:not(.ov-keep),
    html.ov-repl img.ov-r:not(.ov-keep):hover { content: normal !important; }
    html.ov-repl video, html.ov-repl canvas { opacity: .03 !important; transition: opacity .12s ease; }
    html.ov-repl video:hover, html.ov-repl canvas:hover, html.ov-repl a:hover video,
    html.ov-repl div:hover > video, html.ov-repl article:hover video { opacity: 1 !important; }
    /* 자동 재생 영상 숨김: 직접 클릭해 튼 영상(.ov-allowed)만 보임 */
    html.ov-novid.ov-novid video:not(.ov-allowed) { opacity: 0 !important; }
    /* 유튜브 썸네일 마우스 올림 미리보기 창이 썸네일을 덮어 :hover 를 가로챔 → 자동 재생을 막을 땐 창 자체를 없앰 */
    html.ov-novid ytd-video-preview, html.ov-novid #video-preview { display: none !important; }
    /* 로고 숨김 + 엑셀/워드 표시 */
    html.ov-logos .ov-logo-hidden { display: none !important; }
    .ov-badge { display: inline-flex !important; align-items: center; gap: 6px; height: 24px; padding: 0 4px;
      font: 600 15px "Segoe UI", "Malgun Gothic", sans-serif !important; color: #252423 !important;
      letter-spacing: 0; white-space: nowrap; vertical-align: middle; }
    .ov-badge img { content: normal !important; width: 22px !important; height: 22px !important; filter: none !important; opacity: 1 !important; }
    html:not(.ov-logos) .ov-badge { display: none !important; }
    /* 맨 위 오피스 줄 자리 */
    html.ov-top { padding-top: 32px !important; }
  `;

  function injectPageStyle() {
    if (document.getElementById("ov-style")) return;
    const st = document.createElement("style");
    st.id = "ov-style";
    st.textContent = PAGE_CSS;
    (document.head || document.documentElement).appendChild(st);
  }

  function applyClasses() {
    const h = document.documentElement;
    const on = S.enabled;
    h.classList.toggle("ov-gray", on && S.grayscale);
    let veil = document.getElementById("ov-gray-veil");
    if (on && S.grayscale && !covered) {
      if (!veil) {
        veil = document.createElement("div");
        veil.id = "ov-gray-veil";
        document.documentElement.appendChild(veil);
      }
    } else if (veil) veil.remove();
    const mode = S.mediaMode || (S.blurMedia ? "blur" : "off");
    h.classList.toggle("ov-blur", on && mode === "blur");
    h.classList.toggle("ov-repl", on && mode === "replace");
    h.style.setProperty("--ov-pattern", `url("${PATTERN[S.mode] || PATTERN.excel}")`);
    h.classList.toggle("ov-logos", on && S.hideLogos);
    h.classList.toggle("ov-novid", on && S.stopVideos);
    h.classList.toggle("ov-covered", covered);
  }

  // ───────── 탭 제목·아이콘 (사이트가 계속 바꾸므로 주기적으로 되돌림) ─────────
  function wantTitle() {
    return S.mode === "word" ? S.titleWord : S.titleExcel;
  }
  function enforceTab() {
    if (!S.enabled) return;
    const t = wantTitle();
    if (document.title !== t) document.title = t;
    const head = document.head;
    if (!head) return;
    head.querySelectorAll('link[rel~="icon"]:not(#ov-fav), link[rel="shortcut icon"]:not(#ov-fav), link[rel="apple-touch-icon"]').forEach((l) => l.remove());
    let fav = document.getElementById("ov-fav");
    if (!fav) {
      fav = document.createElement("link");
      fav.id = "ov-fav";
      fav.rel = "icon";
      fav.type = "image/svg+xml";
      head.appendChild(fav);
    }
    const href = FAV[S.mode] || FAV.excel;
    if (fav.getAttribute("href") !== href) fav.setAttribute("href", href);
  }

  // ───────── 자동 재생 막기 + 소리 끄기 ─────────
  // 마지막 클릭 위치·시각. 클릭 직후 그 자리 영상이 재생되면 '사용자가 튼 것'으로 보고 허용한다.
  let lastPointer = { t: 0, x: -1, y: -1 };
  window.addEventListener("pointerdown", (e) => { lastPointer = { t: Date.now(), x: e.clientX, y: e.clientY }; }, true);
  window.addEventListener("keydown", (e) => { if (e.key === " " || e.key === "k" || e.key === "Enter") lastPointer = { t: Date.now(), x: -2, y: -2 }; }, true);

  function userStarted(v) {
    if (Date.now() - lastPointer.t > 1500) return false;
    if (lastPointer.x === -2) return true; // 키보드로 재생
    const r = v.getBoundingClientRect();
    const pad = 80; // 재생 버튼·컨트롤이 영상 바로 아래에 있는 경우
    return lastPointer.x >= r.left - pad && lastPointer.x <= r.right + pad && lastPointer.y >= r.top - pad && lastPointer.y <= r.bottom + pad;
  }

  document.addEventListener(
    "play",
    (e) => {
      const v = e.target;
      if (!S.enabled || !v || v.tagName !== "VIDEO") return;
      if (S.stopVideos) {
        if (v.classList.contains("ov-allowed") || userStarted(v)) {
          v.classList.add("ov-allowed");
        } else {
          try { v.pause(); } catch (_) {}
          return;
        }
      }
      if (S.mute && !v.classList.contains("ov-allowed")) v.muted = true;
    },
    true
  );

  // 이벤트를 놓친 경우(이미 재생 중이던 영상 등) 대비
  function guardVideos() {
    if (!S.enabled || !S.stopVideos) return;
    document.querySelectorAll("video").forEach((v) => {
      if (!v.paused && !v.classList.contains("ov-allowed")) { try { v.pause(); } catch (_) {} }
    });
  }

  // ───────── 가짜 엑셀/워드 화면 ─────────
  function rng(seed) {
    let x = seed >>> 0 || 1;
    return () => ((x = (x * 1664525 + 1013904223) >>> 0) / 4294967296);
  }
  const fmt = (n) => n.toLocaleString("ko-KR");

  function excelHTML() {
    const r = rng(20261214);
    const cols = "ABCDEFGHIJKLMNOPQRS".split("");
    const head = ["구분", "1Q25", "2Q25", "3Q25", "4Q25", "1Q26", "2Q26", "3Q26", "4Q26E", "YoY", "QoQ", "비고"];
    const items = [
      "매출액", "  국내", "  해외", "매출원가", "매출총이익", "  GPM", "판매비와관리비", "  인건비", "  광고선전비",
      "  지급수수료", "  감가상각비", "영업이익", "  OPM", "영업외수익", "영업외비용", "  이자비용", "법인세차감전이익",
      "법인세비용", "당기순이익", "  NPM", "", "EBITDA", "CAPEX", "FCF", "", "자산총계", "  유동자산", "  현금성자산",
      "부채총계", "  차입금", "자본총계", "부채비율", "ROE", "", "주요 가정", "  환율(원/달러)", "  판매량(천대)",
      "  ASP(천원)", "  가동률", "",
    ];
    let base = 182000;
    let rows = "";
    const total = 48;
    for (let i = 0; i < total; i++) {
      const rn = i + 1;
      let cells = "";
      for (let c = 0; c < cols.length; c++) {
        let v = "";
        let cls = "";
        if (rn === 1 && c === 0) { v = "2026년 4분기 실적 분석 (단위: 백만원)"; cls = "t"; }
        else if (rn === 3) { v = head[c] || ""; cls = c === 0 ? "h l" : "h"; }
        else if (rn >= 4 && rn - 4 < items.length) {
          const it = items[rn - 4];
          if (c === 0) { v = it; cls = "l" + (it && !it.startsWith(" ") ? " b" : ""); }
          else if (it && c <= 8) {
            if (/M$|률|ROE/.test(it)) { v = (8 + r() * 30).toFixed(1) + "%"; }
            else { const n = Math.round(base * (0.04 + r() * 0.5) * (1 + c * 0.02)); v = fmt(n); }
            cls = "n" + (it.startsWith(" ") ? "" : " b");
          } else if (it && (c === 9 || c === 10)) {
            const p = (r() * 24 - 6).toFixed(1);
            v = p + "%"; cls = "n" + (p < 0 ? " neg" : "");
          } else if (it && c === 11 && r() < 0.18) {
            v = ["가이던스 상회", "일회성 반영", "컨센서스 하회", "환율 영향", "재분류"][Math.floor(r() * 5)]; cls = "l m";
          }
        }
        cells += `<td class="${cls}" data-ref="${cols[c]}${rn}">${v}</td>`;
      }
      rows += `<tr><th>${rn}</th>${cells}</tr>`;
    }
    const ch = cols.map((c) => `<th>${c}</th>`).join("");
    const tabs = ["홈", "삽입", "그리기", "페이지 레이아웃", "수식", "데이터", "검토", "보기", "도움말"];
    const groups = [["붙여넣기", "잘라내기", "복사"], ["맑은 고딕", "11", "가 가 가"], ["맞춤", "줄 바꿈", "병합"], ["숫자", "% ,", ".0 .00"], ["조건부 서식", "표 서식", "셀 스타일"], ["삽입", "삭제", "서식"], ["자동 합계", "정렬", "찾기"]];
    return `
      <div class="win xl">
        <div class="tb"><span class="ic">X</span><span class="qa">💾 ↶ ↷</span><span class="tt">${esc(S.titleExcel.replace(/ - Excel$/, ""))} - 저장됨</span><span class="sr">🔍 검색</span><span class="wc">— ▢ ✕</span></div>
        <div class="rt"><span class="file">파일</span>${tabs.map((t, i) => `<span class="${i === 0 ? "on" : ""}">${t}</span>`).join("")}<span class="sp"></span><span class="sh">공유</span></div>
        <div class="rb">${groups.map((g) => `<div class="g">${g.map((x) => `<div class="bt"><i></i>${x}</div>`).join("")}</div>`).join("")}</div>
        <div class="fb"><div class="nb" id="nb">B7</div><div class="fx">fx</div><div class="fv" id="fv">=SUM(B5:B6)</div></div>
        <div class="grid"><table><thead><tr><th class="corner"></th>${ch}</tr></thead><tbody>${rows}</tbody></table></div>
        <div class="st"><span class="on">요약</span><span>손익</span><span>재무상태</span><span>가정</span><span class="add">+</span></div>
        <div class="sb"><span>준비</span><span class="sp"></span><span>▦ ▤ ▥</span><span>— ──●── +  100%</span></div>
      </div>`;
  }

  function wordHTML() {
    const tabs = ["홈", "삽입", "그리기", "디자인", "레이아웃", "참조", "편지", "검토", "보기", "도움말"];
    const groups = [["붙여넣기", "서식 복사"], ["맑은 고딕", "10.5", "가 가 가 가"], ["글머리", "번호", "정렬"], ["표준", "제목 1", "제목 2"], ["찾기", "바꾸기", "선택"]];
    const p = [
      "1. 금주 주요 업무",
      "- 4분기 실적 점검 자료 작성 및 부서 공유(12/10). 주요 지표는 전분기 대비 개선되었으며, 일부 항목은 일회성 요인을 제외하고 재산정함.",
      "- 고객 대상 시장 전망 자료 초안 검토. 금리·환율 가정은 하우스 뷰 기준으로 통일하고, 민감도 분석 표를 부록으로 추가함.",
      "- 내부 시스템 개선 요청사항 취합(총 7건). 우선순위 상위 3건은 다음 주 담당 부서와 일정 협의 예정.",
      "2. 이슈 및 협조 요청",
      "- 연말 보고 일정 조정에 따라 자료 마감일을 12/19(금)로 앞당길 필요가 있음. 관련 부서 확인 요청.",
      "- 데이터 출처 간 수치 차이(약 0.3%p) 확인 중. 원천 데이터 기준으로 정리 후 재공유 예정.",
      "3. 차주 계획",
      "- 연간 성과 정리 및 내년도 계획 초안 작성",
      "- 분기 리뷰 미팅 준비(자료 1차 검토: 12/17)",
      "- 기타 요청사항 대응",
    ];
    const body = p.map((t) => (/^\d\./.test(t) ? `<h3>${t}</h3>` : `<p>${t}</p>`)).join("");
    return `
      <div class="win wd">
        <div class="tb"><span class="ic">W</span><span class="qa">💾 ↶ ↷</span><span class="tt">${esc(S.titleWord.replace(/ - Word$/, ""))} - 저장됨</span><span class="sr">🔍 검색</span><span class="wc">— ▢ ✕</span></div>
        <div class="rt"><span class="file">파일</span>${tabs.map((t, i) => `<span class="${i === 0 ? "on" : ""}">${t}</span>`).join("")}<span class="sp"></span><span class="sh">공유</span></div>
        <div class="rb">${groups.map((g) => `<div class="g">${g.map((x) => `<div class="bt"><i></i>${x}</div>`).join("")}</div>`).join("")}</div>
        <div class="ruler"></div>
        <div class="pagewrap"><div class="page" contenteditable="true" spellcheck="false">
          <h1>주간 업무 보고</h1>
          <div class="meta">작성일: 2026. 12. 14. &nbsp;|&nbsp; 보고 기간: 12/08 ~ 12/12</div>
          ${body}
        </div></div>
        <div class="sb"><span>1/2 페이지</span><span>단어 412개</span><span>한국어</span><span class="sp"></span><span>— ──●── +  100%</span></div>
      </div>`;
  }

  function esc(s) {
    return String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  }

  const COVER_CSS = `
    :host { all: initial; }
    .win { position: fixed; inset: 0; display: flex; flex-direction: column; background: #fff; color: #222;
      font: 12px "Segoe UI", "Malgun Gothic", sans-serif; user-select: none; }
    .tb { height: 34px; display: flex; align-items: center; gap: 12px; padding: 0 10px; color: #fff; flex-shrink: 0; }
    .xl .tb { background: #107c41; } .wd .tb { background: #185abd; }
    .tb .ic { width: 18px; height: 18px; border-radius: 3px; background: #fff; font-weight: 800; font-size: 12px;
      display: inline-flex; align-items: center; justify-content: center; }
    .xl .tb .ic { color: #107c41; } .wd .tb .ic { color: #185abd; }
    .tb .qa { opacity: .85; font-size: 12px; letter-spacing: 4px; }
    .tb .tt { flex: 1; text-align: center; font-size: 12px; }
    .tb .sr { background: rgba(255,255,255,.18); padding: 3px 60px 3px 10px; border-radius: 4px; font-size: 12px; }
    .tb .wc { letter-spacing: 18px; font-size: 13px; }
    .rt { display: flex; gap: 2px; padding: 0 8px; height: 30px; align-items: flex-end; background: #f3f3f3; flex-shrink: 0; }
    .rt span { padding: 5px 10px; color: #444; font-size: 12.5px; }
    .rt .file { color: #fff; border-radius: 3px 3px 0 0; }
    .xl .rt .file { background: #107c41; } .wd .rt .file { background: #185abd; }
    .rt .on { background: #fff; border: 1px solid #ddd; border-bottom: 0; border-radius: 3px 3px 0 0; font-weight: 600; }
    .xl .rt .on { color: #107c41; } .wd .rt .on { color: #185abd; }
    .rt .sp, .sb .sp { flex: 1; }
    .rt .sh { border: 1px solid #ccc; border-radius: 4px; padding: 3px 10px; margin-bottom: 3px; background: #fff; }
    .rb { height: 82px; display: flex; gap: 0; padding: 6px 8px; background: #fff; border-bottom: 1px solid #ddd; flex-shrink: 0; overflow: hidden; }
    .rb .g { display: flex; gap: 6px; padding: 0 12px; border-right: 1px solid #e3e3e3; align-items: flex-start; }
    .rb .bt { display: flex; flex-direction: column; align-items: center; gap: 4px; color: #444; font-size: 11px; min-width: 44px; }
    .rb .bt i { width: 24px; height: 24px; border-radius: 3px; background: #e8e8e8; display: block; }
    .xl .rb .g:nth-child(1) .bt:first-child i { background: #cfe6d8; }
    .wd .rb .g:nth-child(1) .bt:first-child i { background: #cfdcf2; }
    .fb { height: 26px; display: flex; align-items: center; border-bottom: 1px solid #d4d4d4; flex-shrink: 0; }
    .fb .nb { width: 90px; border-right: 1px solid #d4d4d4; padding: 0 6px; }
    .fb .fx { width: 40px; text-align: center; color: #777; font-style: italic; border-right: 1px solid #d4d4d4; }
    .fb .fv { padding: 0 8px; }
    .grid { flex: 1; overflow: hidden; background: #fff; }
    table { border-collapse: collapse; table-layout: fixed; }
    th, td { height: 20px; border: 1px solid #e1e1e1; padding: 0 5px; white-space: nowrap; overflow: hidden; font-size: 12px; }
    thead th, tbody th { background: #f3f3f3; color: #555; font-weight: 400; text-align: center; border-color: #d4d4d4; }
    thead th { width: 84px; } thead th:nth-child(2) { width: 150px; } thead th.corner { width: 36px; }
    td.n { text-align: right; } td.b { font-weight: 600; } td.neg { color: #c00000; } td.m { color: #666; }
    td.h { background: #e2efda; font-weight: 600; text-align: center; border-bottom: 1px solid #8fbc8f; }
    td.l { text-align: left; } td.t { font-weight: 700; font-size: 14px; overflow: visible; }
    td.sel { outline: 2px solid #107c41; outline-offset: -2px; }
    .st { height: 28px; display: flex; align-items: stretch; background: #f3f3f3; border-top: 1px solid #d4d4d4; padding-left: 40px; flex-shrink: 0; }
    .st span { padding: 5px 16px; color: #444; }
    .st .on { background: #fff; color: #107c41; font-weight: 600; border-bottom: 2px solid #107c41; }
    .sb { height: 24px; display: flex; gap: 18px; align-items: center; padding: 0 12px; background: #f3f3f3; color: #555;
      border-top: 1px solid #ddd; flex-shrink: 0; font-size: 11.5px; }
    .ruler { height: 18px; background: #f3f3f3; border-bottom: 1px solid #ddd; flex-shrink: 0; }
    .pagewrap { flex: 1; overflow: auto; background: #e6e6e6; padding: 24px 0; }
    .page { width: 794px; min-height: 1000px; margin: 0 auto; background: #fff; box-shadow: 0 0 0 1px #d0d0d0, 0 2px 6px rgba(0,0,0,.12);
      padding: 72px 90px; box-sizing: border-box; font: 14px/1.75 "Malgun Gothic", sans-serif; color: #111; outline: none; user-select: text; }
    .page h1 { font-size: 22px; text-align: center; margin: 0 0 6px; }
    .page .meta { text-align: center; color: #555; font-size: 12.5px; margin-bottom: 26px; }
    .page h3 { font-size: 15px; margin: 18px 0 6px; }
    .page p { margin: 0 0 6px; padding-left: 10px; }
  `;

  function showCover() {
    if (host) host.remove();
    host = document.createElement("div");
    host.id = "ov-cover-host";
    host.style.cssText = "all:initial;position:fixed;inset:0;z-index:2147483647;";
    const root = host.attachShadow({ mode: "closed" });
    root.innerHTML = `<style>${COVER_CSS}</style>` + (S.mode === "word" ? wordHTML() : excelHTML());
    // 엑셀: 셀 클릭하면 선택 표시 + 이름 상자·수식 줄 갱신 (진짜처럼 보이게)
    const nb = root.getElementById("nb");
    const fv = root.getElementById("fv");
    root.addEventListener("click", (e) => {
      const td = e.target.closest && e.target.closest("td");
      if (!td || !nb) return;
      root.querySelectorAll("td.sel").forEach((x) => x.classList.remove("sel"));
      td.classList.add("sel");
      nb.textContent = td.dataset.ref || "";
      fv.textContent = td.textContent || "";
    });
    document.documentElement.appendChild(host);
    // 소리 나는 영상은 멈춤
    document.querySelectorAll("video").forEach((v) => { try { v.pause(); } catch (_) {} });
    covered = true;
    applyClasses();
    ensureTopBar();
  }

  function hideCover() {
    if (host) host.remove();
    host = null;
    covered = false;
    applyClasses();
    ensureTopBar();
  }

  function toggleCover() {
    covered ? hideCover() : showCover();
  }

  chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
    if (msg && msg.type === "toggle") { toggleCover(); reply({ covered }); }
    if (msg && msg.type === "status") reply({ covered });
  });

  // 단축키가 다른 프로그램과 겹쳐 Chrome 명령으로 등록되지 않았을 때의 예비
  window.addEventListener(
    "keydown",
    (e) => {
      if (e.altKey && !e.ctrlKey && !e.shiftKey && e.code === "KeyQ") {
        e.preventDefault();
        e.stopPropagation();
        toggleCover();
      }
    },
    true
  );

  // ───────── 시작 ─────────
  function refresh() {
    injectPageStyle();
    applyClasses();
    enforceTab();
    replaceLogos();
    ensureTopBar();
    if (covered && host) showCover(); // 모드가 바뀌면 다시 그림
  }

  chrome.storage.sync.get(DEFAULTS, (s) => {
    S = { ...DEFAULTS, ...s };
    refresh();
    if (S.enabled && S.startCovered) {
      const start = () => showCover();
      document.documentElement ? start() : document.addEventListener("DOMContentLoaded", start);
    }
  });
  chrome.storage.onChanged.addListener((changes) => {
    for (const k of Object.keys(changes)) S[k] = changes[k].newValue;
    refresh();
  });
  document.addEventListener("DOMContentLoaded", refresh);
  setInterval(() => { enforceTab(); replaceLogos(); ensureTopBar(); guardVideos(); markImages(); applyClasses(); }, 700);
  window.addEventListener("resize", () => { unshiftFixed(); ensureTopBar(); });
})();
