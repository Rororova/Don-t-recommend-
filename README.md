# No YouTube Recommendations

A small Manifest V3 Chrome/Edge extension that hides YouTube recommendation surfaces.

## What It Blocks

- YouTube home feed recommendations
- Watch-page "Up next" recommendations
- End screens, end cards, and autoplay prompts
- Shorts shelves and Shorts items in mixed feeds
- Comments, optionally

Search results, subscriptions, playlists, direct video URLs, and channel pages remain usable.

## Install Locally

1. Open `chrome://extensions` or `edge://extensions`.
2. Enable **Developer mode**.
3. Click **Load unpacked**.
4. Select this folder: `C:\Users\NIKHIL\OneDrive\Documents\ytnorecom`.
5. Open YouTube and use the extension popup to adjust settings.

## Files

- `manifest.json` registers the extension.
- `content.js` hides YouTube recommendation surfaces and watches YouTube's single-page navigation.
- `popup.html`, `popup.css`, `popup.js` provide quick controls.
- `options.html`, `options.css`, `options.js` provide all settings.

## Notes

YouTube changes its DOM often. This extension uses current broad YouTube selectors plus a mutation observer so blocked areas stay hidden as pages update without reloads.
