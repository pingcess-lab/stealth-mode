const DEFAULTS = {
  enabled: true, mode: "excel", grayscale: true, mediaMode: "replace", hideLogos: true, topBar: true,
  stopVideos: true, mute: true, startCovered: false,
  titleExcel: "2026_4분기_실적분석.xlsx - Excel", titleWord: "주간업무보고_1214.docx - Word",
};
const boxes = ["enabled", "grayscale", "hideLogos", "topBar", "stopVideos", "mute", "startCovered"];
chrome.storage.sync.get(DEFAULTS, (s) => {
  boxes.forEach((k) => {
    const el = document.getElementById(k);
    el.checked = !!s[k];
    el.addEventListener("change", () => chrome.storage.sync.set({ [k]: el.checked }));
  });
  document.querySelectorAll("input[name=mode]").forEach((r) => {
    r.checked = r.value === s.mode;
    r.addEventListener("change", () => r.checked && chrome.storage.sync.set({ mode: r.value }));
  });
  const mm = document.getElementById("mediaMode");
  mm.value = s.mediaMode;
  mm.addEventListener("change", () => chrome.storage.sync.set({ mediaMode: mm.value }));
  ["titleExcel", "titleWord"].forEach((k) => {
    const el = document.getElementById(k);
    el.value = s[k];
    el.addEventListener("change", () => chrome.storage.sync.set({ [k]: el.value.trim() || DEFAULTS[k] }));
  });
});
document.getElementById("toggle").addEventListener("click", async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab && tab.id != null) chrome.tabs.sendMessage(tab.id, { type: "toggle" }).catch(() => {});
  window.close();
});
