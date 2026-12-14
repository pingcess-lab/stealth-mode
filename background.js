// Alt+Q(단축키) -> 지금 보고 있는 탭에 가리기/되돌리기 신호
chrome.commands.onCommand.addListener(async (cmd) => {
  if (cmd !== "toggle-cover") return;
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab && tab.id != null) chrome.tabs.sendMessage(tab.id, { type: "toggle" }).catch(() => {});
});
