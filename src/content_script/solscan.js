const platform = "solscan";

let currentPage, tabId;
chrome.runtime.onMessage.addListener(async function (request) {
  tabId = request.tabId;
  if (request.shouldWarnAboutUpdate) {
    showToast("A new version of the Bloom Extension is available! Check out how to install it <a href='https://docs.bloombot.app/extension/setup/download-chrome/.zip-file' target='_blank' style='text-decoration: underline; color: #EEA7ED;'>here</a>", "top-center");
  }
  const sitePreferences = (await chrome.storage.local.get(`bloom.sitePreferences`))?.[`bloom.sitePreferences`] || {};
  removeBloomQuickPanels();
  if (sitePreferences[platform] === false) return;
  if (request.message === "solscan-token" || (request.message === "reset" && currentPage === "solscan-token")) {
    currentPage = "solscan-token";
    const getTokenMint = async () => {
      const url = new URL(window.location.href);
      const tokenMint = url.pathname.split("/").pop();
      if (!tokenMint) return showToast("Token mint not found!");
      return tokenMint;
    }
    const getPoolId = async () => {
      return getTokenMint();
    }
    addBloomQuickPanel(getPoolId, getTokenMint, tabId);
  } else if (request.message === "solscan-account" || (request.message === "reset" && currentPage === "solscan-account")) {
    currentPage = "solscan-account";
    const isTokenPage = await checkIsTokenPage();
    if (isTokenPage) {
      const tokenMint = document.querySelector('a[href*="/token/"]')?.href.split("/").pop();
      const getTokenMint = async () => {
        if (!tokenMint) return showToast("Token mint not found!");
        return tokenMint;
      }
      const getPoolId = async () => {
        return getTokenMint();
      }
      addBloomQuickPanel(getPoolId, getTokenMint, tabId);
    } else {
      currentPage = "other";
    }
  } else {
    currentPage = "other";
  }
});

async function checkIsTokenPage(timeout = 5000) {
  for (let i = 0; i < timeout / 500; i++) {
    const allH4s = Array.from(document.querySelectorAll('h4'));
    const allDivs = Array.from(document.querySelectorAll('div.text-neutral5'));
    if (allH4s.length) {
      if (allH4s.some(h4 => h4.textContent === "Token Account") && allDivs.some(div => div.textContent === "SPL Token Name")) {
        return true;
      } return false;
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  return false;
}