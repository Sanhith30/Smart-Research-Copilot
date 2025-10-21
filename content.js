// content.js
// Listens for messages from popup/background and returns selection or page text.

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "getPageText") {
    sendResponse({ text: document.body.innerText || "" });
  } else if (request.action === "getSelection") {
    const sel = window.getSelection();
    const text = sel ? sel.toString() : "";
    sendResponse({ text: text || "" });
  }
  // returning true is not necessary for synchronous responses but harmless
  return true;
});
