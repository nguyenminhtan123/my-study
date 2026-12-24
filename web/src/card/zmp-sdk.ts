// Stands in for Zalo's SDK outside Zalo. Opens the tab straight away, inside the guest's tap, so the
// browser does not block it as a pop-up.
export const openOutApp = async ({ url }: { url: string }) => {
  window.open(url, "_blank", "noopener");
};
export const openWebview = openOutApp;
