# Smart Research Copilot

**Smart Research Copilot** is a Chrome Extension that summarizes, translates, and proofreads webpage content using Chrome's built-in AI APIs (client-side, privacy-first).

## Features
- Summarize selected text or full page content
- Translate summaries to multiple languages
- Proofread and improve clarity of summaries
- Copy results to the clipboard
- Remember last used language
- Context menu option to copy selection quickly

## Quick Install (Developer testing)
1. Clone this repo or download the folder.
2. Open Chrome → `chrome://extensions`.
3. Enable **Developer mode** (top-right).
4. Click **Load unpacked** → select the `smart-research-copilot` folder.
5. Pin the extension in the toolbar.

## Usage
1. Highlight some text on any page (or leave unselected to let the extension fall back to page text).
2. Open the extension popup → click **Load Selection**.
3. Click **Summarize**, optionally **Translate**, then **Proofread**.
4. Click **Copy** to copy the final output.

## Notes & Compatibility
- The extension uses Chrome built-in AI APIs (exposed under the `ai` global). These require Chrome 127+ (or the relevant build that includes the AI APIs).
- If your Chrome version does not expose the built-in AI APIs, the extension will show a friendly message in the popup and log errors to the console.
- For the Devpost submission, include:
  - Public GitHub repository with this code
  - Demo video (≤ 3 minutes) showing the flow (select → summarize → translate → proofread)
  - README with install and testing instructions

## License
MIT

## Attribution
Icons in `/icons` are placeholders. Replace with your original icon or a permissive icon asset.

