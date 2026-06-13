const DEFAULT_SETTINGS = {
  enabled: true,
  hideHome: true,
  hideWatchNext: true,
  hideEndScreens: true,
  hideShorts: true,
  hideComments: false,
  showPlaceholders: true
};

const inputIds = Object.keys(DEFAULT_SETTINGS);
const statusNode = document.getElementById("status");

function setStatus(message) {
  statusNode.textContent = message;
  window.clearTimeout(setStatus.timeout);
  setStatus.timeout = window.setTimeout(() => {
    statusNode.textContent = "";
  }, 1600);
}

function readForm() {
  return Object.fromEntries(
    inputIds.map((id) => [id, document.getElementById(id).checked])
  );
}

function writeForm(settings) {
  for (const id of inputIds) {
    document.getElementById(id).checked = Boolean(settings[id]);
  }
}

function load() {
  chrome.storage.sync.get(DEFAULT_SETTINGS, writeForm);
}

document.getElementById("save").addEventListener("click", () => {
  chrome.storage.sync.set(readForm(), () => setStatus("Saved"));
});

document.getElementById("reset").addEventListener("click", () => {
  chrome.storage.sync.set(DEFAULT_SETTINGS, () => {
    writeForm(DEFAULT_SETTINGS);
    setStatus("Defaults restored");
  });
});

load();
