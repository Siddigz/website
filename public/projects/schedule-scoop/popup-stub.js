// The Chrome features the popup uses, answered by the demo page around it.
window.chrome = {
  storage: parent.demo.storage,
  tabs: { query: async () => [{ id: 1, url: 'https://central.carleton.ca/' }] },
  scripting: { executeScript: async () => parent.demo.runExport() },
  runtime: { getManifest: () => ({ version: '3.0.0' }), sendMessage() {} },
};
// The real popup closes after Export. Here it opens again, ready for another go.
window.close = () => parent.demo.reopenPopup();
