// VoxFlow - Background Service Worker

// Initialize default settings on install
chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.set({
    enabled: true,
    theme: 'red', // red, cyan, purple, green
    speed: 1.0,   // 0.5 to 2.0
    pitch: 1.0,   // 0.5 to 2.0
    voiceName: '' // default system voice
  });

  // Create context menu for text selection
  chrome.contextMenus.create({
    id: 'voxflow-read-selection',
    title: 'Leggi ad alta voce ("VoxFlow")',
    contexts: ['selection']
  });
});

// Listen for context menu clicks
chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === 'voxflow-read-selection' && tab?.id) {
    // Send a message to the active tab to read the selected text
    chrome.tabs.sendMessage(tab.id, { action: 'read-selection' }).catch((err) => {
      console.warn('Could not communicate with content script. Page might need to be refreshed:', err);
    });
  }
});
