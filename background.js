// background.js
// Create context menu item for selected text and keyboard command handling.

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "summarizeSelection",
    title: "Smart Research Copilot: Copy selection for summarizing",
    contexts: ["selection"]
  });
});

// When user clicks context menu, copy selection to clipboard and notify
chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === "summarizeSelection") {
    // info.selectionText contains the selected text
    const selection = info.selectionText || "";
    if (!selection) {
      chrome.notifications?.create({ type: "basic", title: "No selection", message: "No text selected." });
      return;
    }
    // Execute script to write to clipboard in the page
    chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: (s) => navigator.clipboard.writeText(s).then(() => alert("Selection copied. Open the extension and click Summarize.")),
      args: [selection]
    }).catch((e) => {
      // fallback: notify user
      chrome.notifications?.create({ type: "basic", title: "Selection copied", message: "Selection copied to clipboard. Open the extension and click Summarize." });
    });
  }
});

// Keyboard command: copy selection to clipboard and notify user
chrome.commands.onCommand.addListener((command) => {
  if (command === "summarize-shortcut") {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (!tabs || tabs.length === 0) return;
      const tabId = tabs[0].id;
      chrome.scripting.executeScript({
        target: { tabId },
        func: () => {
          const sel = window.getSelection().toString();
          if (!sel) return alert("Select some text first to summarize.");
          navigator.clipboard.writeText(sel);
          alert("Selected text copied. Open the extension and click Summarize.");
        }
      });
    });
  }
});
