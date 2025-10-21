// Smart Research Copilot - popup.js
// Purpose: handle UI interactions, fetch selection/page text, call Chrome built-in AI models (if available).

/*
  NOTE:
  - This script uses the "ai" global that Chrome exposes for built-in client-side AI.
  - API shapes differ slightly across Chrome versions. This code uses a create() -> method pattern
    (e.g., ai.summarizer.create() -> model.summarize(text)). The code checks availability
    and surfaces friendly errors if the API is not present.
  - If your Chrome exposes different method names, replace the small helper functions below accordingly.
*/

function setStatus(msg, isError = false) {
  const s = document.getElementById("status");
  s.innerText = msg;
  s.style.color = isError ? "#b00020" : "#33475b";
}

async function saveLang(lang) {
  await chrome.storage.local.set({ lastLang: lang });
}
async function loadLang() {
  const res = await chrome.storage.local.get("lastLang");
  return res.lastLang || "auto";
}

// ====== AI helper functions: wrap the built-in API calls with availability checks ======
async function summarizeWithBuiltInAI(text) {
  if (!("ai" in self) || !ai.summarizer) {
    throw new Error("Chrome built-in Summarizer API not available on this browser version.");
  }
  // try patterns
  if (ai.summarizer.create) {
    const model = await ai.summarizer.create();
    // many builds return an object like { summary: "...", ... } or a string
    const res = await model.summarize(text);
    if (typeof res === "string") return res;
    return res?.summary || JSON.stringify(res);
  }
  // fallback direct call (if older shape)
  if (ai.summarize) {
    const res = await ai.summarize(text);
    return typeof res === "string" ? res : (res.summary || JSON.stringify(res));
  }
  throw new Error("No supported summarizer method found.");
}

async function translateWithBuiltInAI(text, targetLang) {
  if (!("ai" in self) || !ai.translator) {
    throw new Error("Chrome built-in Translator API not available on this browser version.");
  }
  if (ai.translator.create) {
    const model = await ai.translator.create();
    // prefer a translate method; handle different shapes
    if (model.translate) {
      const res = await model.translate(text, targetLang);
      if (typeof res === "string") return res;
      return res?.translation || res?.translatedText || JSON.stringify(res);
    } else if (model.run) {
      const res = await model.run({ text, targetLang });
      return res?.translation || JSON.stringify(res);
    }
  }
  throw new Error("No supported translator method found.");
}

async function proofreadWithBuiltInAI(text) {
  if (!("ai" in self) || !ai.proofreader) {
    throw new Error("Chrome built-in Proofreader API not available on this browser version.");
  }
  if (ai.proofreader.create) {
    const model = await ai.proofreader.create();
    if (model.proofread) {
      const res = await model.proofread(text);
      if (typeof res === "string") return res;
      return res?.corrected || res?.output || JSON.stringify(res);
    } else if (model.run) {
      const res = await model.run({ text });
      return res?.corrected || JSON.stringify(res);
    }
  }
  throw new Error("No supported proofreader method found.");
}
// ====== End AI helper functions ======


async function getSelectedOrPageText() {
  // ask content script for selection first, then fallback to page text
  return new Promise((resolve) => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (!tabs || tabs.length === 0) return resolve("");
      const tabId = tabs[0].id;
      chrome.tabs.sendMessage(tabId, { action: "getSelection" }, (resp) => {
        if (resp && resp.text && resp.text.trim().length > 20) {
          resolve(resp.text);
        } else {
          // fallback to full page text
          chrome.tabs.sendMessage(tabId, { action: "getPageText" }, (resp2) => {
            if (resp2 && resp2.text) resolve(resp2.text);
            else resolve("");
          });
        }
      });
    });
  });
}

document.addEventListener("DOMContentLoaded", async () => {
  // wire language preference
  const lang = await loadLang();
  document.getElementById("lang").value = lang;

  // buttons
  const loadBtn = document.getElementById("loadSelectionBtn");
  const sumBtn = document.getElementById("summarizeBtn");
  const transBtn = document.getElementById("translateBtn");
  const proofBtn = document.getElementById("proofreadBtn");
  const copyBtn = document.getElementById("copyBtn");
  const clearBtn = document.getElementById("clearBtn");
  const outputEl = document.getElementById("outputText");
  const inputEl = document.getElementById("inputText");
  const langEl = document.getElementById("lang");

  function toggleButtons(disabled) {
    [loadBtn, sumBtn, transBtn, proofBtn, copyBtn, clearBtn].forEach(b => b.disabled = disabled);
  }

  loadBtn.addEventListener("click", async () => {
    setStatus("Loading selected text...");
    const text = await getSelectedOrPageText();
    if (!text) {
      setStatus("No selectable text found on this page.", true);
      return;
    }
    inputEl.value = text;
    setStatus("Loaded text. Ready.");
  });

  sumBtn.addEventListener("click", async () => {
    const text = inputEl.value.trim();
    if (!text) return setStatus("Enter text or load selection first.", true);

    setStatus("Summarizing... ⏳");
    toggleButtons(true);
    try {
      const summary = await summarizeWithBuiltInAI(text);
      outputEl.innerText = summary;
      setStatus("Summary complete.");
    } catch (err) {
      console.error(err);
      setStatus("Summarization failed: " + (err.message || err), true);
      alert("Summarizer not available on this browser / version. See console for details.");
    }
    toggleButtons(false);
  });

  transBtn.addEventListener("click", async () => {
    const out = outputEl.innerText.trim();
    if (!out) return setStatus("No summary to translate. Summarize first.", true);

    const target = langEl.value;
    await saveLang(target);
    if (target === "auto") {
      setStatus("No translation selected.");
      return;
    }

    setStatus(`Translating to ${target}... ⏳`);
    toggleButtons(true);
    try {
      const translated = await translateWithBuiltInAI(out, target);
      outputEl.innerText = translated;
      setStatus("Translation complete.");
    } catch (err) {
      console.error(err);
      setStatus("Translation failed: " + (err.message || err), true);
      alert("Translator not available on this browser / version. See console for details.");
    }
    toggleButtons(false);
  });

  proofBtn.addEventListener("click", async () => {
    const txt = outputEl.innerText.trim();
    if (!txt) return setStatus("No text to proofread. Summarize first.", true);

    setStatus("Proofreading... ⏳");
    toggleButtons(true);
    try {
      const corrected = await proofreadWithBuiltInAI(txt);
      outputEl.innerText = corrected;
      setStatus("Proofreading complete.");
    } catch (err) {
      console.error(err);
      setStatus("Proofreading failed: " + (err.message || err), true);
      alert("Proofreader not available on this browser / version. See console for details.");
    }
    toggleButtons(false);
  });

  copyBtn.addEventListener("click", () => {
    const out = outputEl.innerText;
    if (!out) return setStatus("Nothing to copy.", true);
    navigator.clipboard.writeText(out).then(() => setStatus("Copied to clipboard."));
  });

  clearBtn.addEventListener("click", () => {
    inputEl.value = "";
    outputEl.innerText = "";
    setStatus("Cleared.");
  });

  // quick check: if AI isn't available, show a friendly status
  if (!("ai" in self)) {
    setStatus("Chrome built-in AI not detected — update to Chrome 127+ for built-in AI support.", true);
  }
});
