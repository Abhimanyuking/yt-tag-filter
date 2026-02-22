// Set default tags on install
chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.sync.get(['tags'], (data) => {
    if (data.tags === undefined) {
      chrome.storage.sync.set({ tags: [], activeTag: '' });
    }
  });
});
