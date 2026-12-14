
const BROWSER_ID_KEY = "routesmart_browser_id";

export function getBrowserId() {
  let browserId = localStorage.getItem(BROWSER_ID_KEY);

  if (!browserId) {
    browserId = crypto.randomUUID();

    localStorage.setItem(BROWSER_ID_KEY, browserId);
  }

  return browserId;
}
