const DEFAULT_SETTINGS = {
  enabled: true,
  hideHome: true,
  hideWatchNext: true,
  hideEndScreens: true,
  hideShorts: true,
  hideComments: false,
  showPlaceholders: true
};

const inputIds = ["enabled", "hideHome", "hideWatchNext", "hideEndScreens", "hideShorts"];

function saveSetting(key, value) {
  chrome.storage.sync.set({ [key]: value });
}

function load() {
  chrome.storage.sync.get(DEFAULT_SETTINGS, (settings) => {
    for (const id of inputIds) {
      const input = document.getElementById(id);
      input.checked = Boolean(settings[id]);
      input.addEventListener("change", () => saveSetting(id, input.checked));
    }
  });
}

document.getElementById("strict").addEventListener("click", () => {
  chrome.storage.sync.set(DEFAULT_SETTINGS, load);
});

load();
