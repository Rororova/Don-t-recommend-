(() => {
  "use strict";

  const STYLE_ID = "ynr-blocker-style";
  const NOTICE_ATTR = "data-ynr-notice";

  const DEFAULT_SETTINGS = {
    enabled: true,
    hideHome: true,
    hideWatchNext: true,
    hideEndScreens: true,
    hideShorts: true,
    hideComments: false,
    showPlaceholders: true
  };

  let settings = { ...DEFAULT_SETTINGS };
  let scheduleTimer = null;
  let observer = null;
  const guardedVideos = new WeakSet();
  let autoplayGuardKey = "";
  let autoplayAttempts = 0;
  let autoplayClicked = false;
  let lastAutoplayAttemptAt = 0;

  const css = `
    html[data-ynr-enabled="true"][data-ynr-hide-home="true"] ytd-browse[page-subtype="home"] ytd-rich-grid-renderer,
    html[data-ynr-enabled="true"][data-ynr-hide-home="true"] ytd-browse[page-subtype="home"] ytd-two-column-browse-results-renderer,
    html[data-ynr-enabled="true"][data-ynr-hide-home="true"][data-ynr-page-home="true"] ytm-rich-grid-renderer,
    html[data-ynr-enabled="true"][data-ynr-hide-home="true"][data-ynr-page-home="true"] ytm-browse ytm-section-list-renderer {
      display: none !important;
    }

    html[data-ynr-enabled="true"][data-ynr-hide-watch-next="true"] ytd-watch-flexy ytd-watch-next-secondary-results-renderer,
    html[data-ynr-enabled="true"][data-ynr-hide-watch-next="true"] ytd-watch-flexy #related,
    html[data-ynr-enabled="true"][data-ynr-hide-watch-next="true"] ytd-compact-video-renderer,
    html[data-ynr-enabled="true"][data-ynr-hide-watch-next="true"] ytd-compact-radio-renderer,
    html[data-ynr-enabled="true"][data-ynr-hide-watch-next="true"] ytd-compact-playlist-renderer,
    html[data-ynr-enabled="true"][data-ynr-hide-watch-next="true"] ytm-watch ytm-item-section-renderer[data-content-type="related"],
    html[data-ynr-enabled="true"][data-ynr-hide-watch-next="true"] ytm-compact-video-renderer {
      display: none !important;
    }

    html[data-ynr-enabled="true"][data-ynr-hide-end-screens="true"] .ytp-ce-element,
    html[data-ynr-enabled="true"][data-ynr-hide-end-screens="true"] .ytp-endscreen-content,
    html[data-ynr-enabled="true"][data-ynr-hide-end-screens="true"] .ytp-autonav-endscreen-countdown-container,
    html[data-ynr-enabled="true"][data-ynr-hide-end-screens="true"] .ytp-autonav-endscreen-upnext-container,
    html[data-ynr-enabled="true"][data-ynr-hide-end-screens="true"] .ytp-videowall-still,
    html[data-ynr-enabled="true"][data-ynr-hide-end-screens="true"] ytd-player-overlay-autoplay-renderer {
      display: none !important;
      pointer-events: none !important;
    }

    html[data-ynr-enabled="true"][data-ynr-hide-shorts="true"] ytd-reel-shelf-renderer,
    html[data-ynr-enabled="true"][data-ynr-hide-shorts="true"] ytd-rich-shelf-renderer[is-shorts],
    html[data-ynr-enabled="true"][data-ynr-hide-shorts="true"] ytd-video-renderer:has(a[href^="/shorts/"]),
    html[data-ynr-enabled="true"][data-ynr-hide-shorts="true"] ytd-grid-video-renderer:has(a[href^="/shorts/"]),
    html[data-ynr-enabled="true"][data-ynr-hide-shorts="true"] ytd-rich-item-renderer:has(a[href^="/shorts/"]),
    html[data-ynr-enabled="true"][data-ynr-hide-shorts="true"] ytm-reel-shelf-renderer,
    html[data-ynr-enabled="true"][data-ynr-hide-shorts="true"] ytm-rich-item-renderer:has(a[href^="/shorts/"]) {
      display: none !important;
    }

    html[data-ynr-enabled="true"][data-ynr-hide-comments="true"] ytd-comments,
    html[data-ynr-enabled="true"][data-ynr-hide-comments="true"] ytm-comment-section-renderer {
      display: none !important;
    }

    .ynr-notice {
      box-sizing: border-box;
      margin: 20px auto;
      max-width: 760px;
      padding: 18px 20px;
      border: 1px solid rgba(15, 23, 42, 0.18);
      border-left: 5px solid #e11d48;
      border-radius: 6px;
      background: #fffdf8;
      color: #141414;
      font: 500 14px/1.45 ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      box-shadow: 0 10px 30px rgba(15, 23, 42, 0.08);
    }

    html[dark] .ynr-notice,
    html[system-icons][dark] .ynr-notice {
      border-color: rgba(255, 255, 255, 0.16);
      border-left-color: #fb7185;
      background: #171717;
      color: #f4f4f5;
      box-shadow: none;
    }

    .ynr-notice strong {
      display: block;
      margin-bottom: 4px;
      font-size: 15px;
      letter-spacing: 0;
    }
  `;

  function insertStyle() {
    if (document.getElementById(STYLE_ID)) return;

    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = css;
    (document.head || document.documentElement).appendChild(style);
  }

  function setRootAttribute(name, enabled) {
    const attr = `data-ynr-${name}`;
    const value = String(Boolean(enabled));
    if (document.documentElement.getAttribute(attr) !== value) {
      document.documentElement.setAttribute(attr, value);
    }
  }

  function applyAttributes() {
    const path = window.location.pathname;

    setRootAttribute("enabled", settings.enabled);
    setRootAttribute("hide-home", settings.hideHome);
    setRootAttribute("hide-watch-next", settings.hideWatchNext);
    setRootAttribute("hide-end-screens", settings.hideEndScreens);
    setRootAttribute("hide-shorts", settings.hideShorts);
    setRootAttribute("hide-comments", settings.hideComments);
    setRootAttribute("page-home", path === "/" || path === "/feed/recommended");
  }

  function removeNotices() {
    document.querySelectorAll(`[${NOTICE_ATTR}]`).forEach((node) => node.remove());
  }

  function notice(id, title, body) {
    const node = document.createElement("div");
    const titleNode = document.createElement("strong");
    const bodyNode = document.createElement("span");

    node.className = "ynr-notice";
    node.setAttribute(NOTICE_ATTR, id);
    titleNode.textContent = title;
    bodyNode.textContent = body;
    node.append(titleNode, bodyNode);

    return node;
  }

  function addHomeNotice() {
    if (!settings.enabled || !settings.hideHome || !settings.showPlaceholders) return;

    const home = document.querySelector('ytd-browse[page-subtype="home"], html[data-ynr-page-home="true"] ytm-browse');
    if (!home || home.querySelector(`[${NOTICE_ATTR}="home"]`)) return;

    const target = home.querySelector("#primary, ytd-two-column-browse-results-renderer, ytm-section-list-renderer") || home;
    target.prepend(
      notice(
        "home",
        "Recommendations hidden",
        "Use search, subscriptions, playlists, or a direct video link."
      )
    );
  }

  function addWatchNotice() {
    if (!settings.enabled || !settings.hideWatchNext || !settings.showPlaceholders) return;

    const sidebar = document.querySelector("ytd-watch-flexy #secondary, ytm-watch");
    if (!sidebar || sidebar.querySelector(`[${NOTICE_ATTR}="watch-next"]`)) return;

    sidebar.prepend(
      notice(
        "watch-next",
        "Up next hidden",
        "The recommendation sidebar is blocked on this video."
      )
    );
  }

  function disableAutoplayButton() {
    if (!settings.enabled || !settings.hideEndScreens) return;

    const key = new URLSearchParams(window.location.search).get("v") || window.location.pathname;
    if (key !== autoplayGuardKey) {
      autoplayGuardKey = key;
      autoplayAttempts = 0;
      autoplayClicked = false;
      lastAutoplayAttemptAt = 0;
    }

    if (autoplayClicked || autoplayAttempts >= 8) return;

    const now = Date.now();
    if (now - lastAutoplayAttemptAt < 750) return;

    autoplayAttempts += 1;
    lastAutoplayAttemptAt = now;

    const candidates = [
      ".ytp-autonav-toggle-button[aria-checked='true']",
      "button[aria-label*='Autoplay is on']",
      "button[title*='Autoplay is on']"
    ];

    const button = candidates.map((selector) => document.querySelector(selector)).find(Boolean);
    if (button) {
      button.click();
      autoplayClicked = true;
    }
  }

  function guardVideo(video) {
    if (!video || guardedVideos.has(video)) return;

    guardedVideos.add(video);
    video.addEventListener(
      "ended",
      () => {
        if (!settings.enabled || !settings.hideEndScreens) return;
        video.pause();
      },
      true
    );
  }

  function guardVideos() {
    if (!settings.enabled || !settings.hideEndScreens) return;
    document.querySelectorAll("video").forEach(guardVideo);
  }

  function renderPlaceholders() {
    if (!settings.enabled || !settings.showPlaceholders) {
      removeNotices();
      return;
    }

    if (settings.hideHome) {
      addHomeNotice();
    } else {
      document.querySelectorAll(`[${NOTICE_ATTR}="home"]`).forEach((node) => node.remove());
    }

    if (settings.hideWatchNext) {
      addWatchNotice();
    } else {
      document.querySelectorAll(`[${NOTICE_ATTR}="watch-next"]`).forEach((node) => node.remove());
    }
  }

  function apply() {
    insertStyle();
    applyAttributes();
    disableAutoplayButton();
    guardVideos();
    renderPlaceholders();
  }

  function scheduleApply() {
    if (scheduleTimer) return;
    scheduleTimer = window.setTimeout(() => {
      scheduleTimer = null;
      apply();
    }, 120);
  }

  function startObserver() {
    if (observer) return;

    observer = new MutationObserver(scheduleApply);
    observer.observe(document.documentElement, {
      childList: true,
      subtree: true
    });
  }

  function loadSettings() {
    chrome.storage.sync.get(DEFAULT_SETTINGS, (stored) => {
      settings = { ...DEFAULT_SETTINGS, ...stored };
      scheduleApply();
    });
  }

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "sync") return;

    for (const [key, change] of Object.entries(changes)) {
      if (key in DEFAULT_SETTINGS) settings[key] = change.newValue;
    }

    scheduleApply();
  });

  document.addEventListener("yt-navigate-finish", scheduleApply, true);
  document.addEventListener("DOMContentLoaded", scheduleApply, true);
  window.addEventListener("pageshow", scheduleApply, true);

  insertStyle();
  loadSettings();
  startObserver();
  scheduleApply();
})();
