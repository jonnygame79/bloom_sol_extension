let shouldWarnAboutUpdate = false;
let fetchedWallets = [];
const currentVersion = "4.0.15";
const extensionId = "akdiolpnpplhaoedmednpobkhmkophmg";

const swapMap = {};

function getMessage(url) {
  if (url.includes("photon-sol.tinyastro.io")) {
    if (url.includes("/memescope")) return "photon-memescope";
    if (url.includes("/lp/")) return "photon-token";
    if (url.includes("/discover")) return "photon-discover";
    if (url.includes("/trending")) return "photon-trending";
  } else if (url.includes("bullx.io")) {
    if (url.includes("neo.") || url.includes("neo-backup.")) {
      if (url.includes("/neo-vision") || url.includes("/hyper-vision")) return "bullx-neo-vision";
      if (
        !url.toString().split("neo.bullx.io/")[1]?.split("?")?.[0] &&
        !url.toString().split("neo-backup.bullx.io/")[1]?.split("?")?.[0]
      )
        return "bullx-neo-vision";
      if (url.includes("/terminal")) return "bullx-neo-token";
      if (url.includes("/explore")) return "bullx-neo-home";
      return "bullx-neo";
    } else {
      if (url.includes("/pump-vision")) return "bullx-pump-vision";
      if (!url.toString().split("bullx.io/")[1]?.split("?")?.[0]) return "bullx-home";
      if (url.includes("/terminal")) return "bullx-token";
    }
  } else if (url.includes("gmgn.ai")) {
    const parsedUrl = new URL(url);
    const tab = parsedUrl.searchParams.get("tab");
    if (parsedUrl.pathname.includes("/sol/token")) return "gmgn-token";
    if (parsedUrl.pathname.includes("/meme") || parsedUrl.pathname.includes("/trenches")) {
      if (!tab) return "gmgn-empty-tab";
      if (tab === "home") return "gmgn-meme";
      if (tab === "new_creation" || tab === "completing" || tab === "soaring" || tab === "complete") return "gmgn-home";
    }
    if (parsedUrl.pathname.includes("/new-pair")) {
      if (!tab) return "gmgn-empty-tab";
      if (tab === "home") return "gmgn-meme";
      if (tab === "new_pair") return "gmgn-home";
    }
    const chain = parsedUrl.searchParams.get("chain");
    if (chain !== "sol") return "gmgn-remove";
    if (tab === "home") return "gmgn-meme";
    return "gmgn-empty-tab";
  } else if (url.includes("debot.ai")) {
    const parsedUrl = new URL(url);
    if (parsedUrl.pathname.includes("/token/solana/")) return "debot-token";
    const tab = parsedUrl.searchParams.get("tab");
    if (parsedUrl.pathname === "/meme") return "debot-empty-tab";
    if (!tab) {
      if (parsedUrl.pathname === "/hot" || parsedUrl.pathname === "/new") return "debot-home";
      return "debot-empty-tab";
    }
    if (tab === "pump") return "debot-home";
    if (tab === "new") return "debot-home";
    if (tab === "completed") return "debot-home";
    if (tab === "completing") return "debot-home";
    if (tab === "graduated") return "debot-home";
    if (tab === "new_creation") return "debot-home";
  } else if (url.includes("dexscreener.com")) {
    if (url.includes("/solana/")) return "dexscreener-token";
    return "dexscreener";
  } else if (url.includes("ape.pro")) {
    if (url.includes("/gems")) return "ape-gems";
    if (url.includes("/solana/")) return "ape-token";
    if (!url.toString().split("ape.pro/")[1]?.split("?")?.[0]) return "ape-home";
  } else if (url.includes("solscan.io")) {
    if (url.includes("/token/")) return "solscan-token";
    if (url.includes("/account/")) return "solscan-account";
    return "solscan";
  } else if (url.includes("pump.fun")) {
    if (url.includes("/board")) return "pumpfun-board";
    if (url.includes("/profile")) return "pumpfun-profile";
    if (url.includes("/advanced")) return "pumpfun-advanced";
    if (url.includes("/coin")) return "pumpfun-token";
    return "pumpfun-other";
  } else if (url.includes("//x.com") || url.includes(".x.com")) {
    return "twitter-home";
  } else if (url.includes("ave.ai")) {
    if (url.includes("/token") && url.includes("-solana")) return "ave-token";
    return "ave";
  } else if (url.includes("discord.com")) {
    return "discord";
  } else if (url.includes("web.telegram.org")) {
    return "telegram";
  } else if (url.includes("axiom.trade")) {
    const parsedUrl = new URL(url);
    const chain = parsedUrl.searchParams.get("chain");
    if (chain !== "sol") {
      if (url.includes('/meme/')) {
        const ca = parsedUrl.pathname.split('/meme/')[1].split('/')[0];
        if (ca.length > 30 && !ca.startsWith('0x')) {
          return "axiom-token";
        }
      }
      return "axiom-remove";
    }
    if (url.includes("/discover")) return "axiom-discover";
    if (url.includes("/pulse")) return "axiom-pulse";
    if (url.includes("/meme")) return "axiom-token";
    if (url.includes("/tracker")) return "axiom-tracker";
    if (url.includes("/vision")) return "axiom-vision";
    return "axiom";
  } else if (url.includes("trade.padre.gg")) {
    if (url.includes("/trenches")) return "padre-memescope";
    if (url.includes("/trade/solana/")) return "padre-token";
    return "padre";
  } else if (url.includes("uxento.io")) {
    if (url.includes("/aio")) return "uxento-aio";
    if (url.includes("/vision")) return "uxento-vision";
    return "uxento";
  } else if (url.includes("j7tracker.com")) {
    return "j7tracker";
  }
  return;
}

const tabMap = {};

chrome.tabs.onUpdated.addListener(async (tabId, changeInfo) => {
  if (changeInfo.status !== "complete" && !changeInfo?.url?.includes("axiom.trade")) return;
  const tab = await chrome.tabs.get(tabId);
  const tabStatus = tabMap[tabId] || {};
  if (tabStatus.url === tab.url && tabStatus.status === changeInfo.status || (tabStatus.url === tab.url && tabStatus?.url?.includes('axiom.trade') && tabStatus?.url?.includes('?chain=') && tab.url.includes('axiom.trade') && tab.url.includes('?chain='))) return;
  tabMap[tabId] = { url: tab.url, status: changeInfo.status };
  const message = getMessage(tab.url);
  if (message) {
    chrome.tabs.sendMessage(tabId, {
      message,
      event: "onUpdated",
      url: tab.url,
      shouldWarnAboutUpdate,
      tabId,
    });
    if (shouldWarnAboutUpdate) {
      shouldWarnAboutUpdate = false;
    }
  } else {
    delete tabMap[tabId];
  }
});

chrome.tabs.onActivated.addListener(async (details) => {
  const { tabId } = details;
  const tab = await chrome.tabs.get(tabId);
  const { url } = tab;
  const message = getMessage(url);
  if (message) {
    chrome.tabs.sendMessage(tabId, {
      message,
      event: "onActivated",
      url,
      shouldWarnAboutUpdate,
      tabId,
    });
    if (shouldWarnAboutUpdate) {
      shouldWarnAboutUpdate = false;
    }
  } else {
    delete tabMap[tabId];
  }
});

chrome.tabs.onRemoved.addListener(async (tabId) => {
  delete tabMap[tabId];

  Object.keys(swapMap).forEach((key) => {
    const swap = swapMap[key];
    if (swap && swap.tabId === tabId.toString()) {
      if (swap.timeout) {
        clearTimeout(swap.timeout);
      }
      delete swapMap[key];
    }
  });
});

chrome.webNavigation.onCompleted.addListener(async (details) => {
  let changeUrl = details.url;
  if (!changeUrl) {
    const tab = await chrome.tabs.get(details.tabId);
    changeUrl = tab.url;
  }
  const tabStatus = tabMap[details.tabId] || {};
  if (!changeUrl.includes("debot.ai/meme") && tabStatus.url === changeUrl && tabStatus.status === "complete") {
    if (tabStatus.url === changeUrl && tabStatus.status === "complete") {
      if (changeUrl.includes('axiom.trade') && !changeUrl.includes('?chain=')) return;
      return delete tabMap[details.tabId];
    }
  }
  tabMap[details.tabId] = { url: changeUrl, status: "complete" };
  const message = getMessage(changeUrl);
  if (message) {
    chrome.tabs.sendMessage(details.tabId, {
      message,
      event: "onCompleted",
      url: changeUrl,
      shouldWarnAboutUpdate,
      tabId: details.tabId,
    });
    if (shouldWarnAboutUpdate) {
      shouldWarnAboutUpdate = false;
    }
  } else {
    delete tabMap[details.tabId];
  }
});

chrome.runtime.onInstalled.addListener(async (details) => {
  const activeRegion = (await chrome.storage.local.get("bloom.activeRegion"))?.["bloom.activeRegion"];

  if (activeRegion !== "EU1" && activeRegion !== "US1") {
    chrome.storage.local.set({ "bloom.activeRegion": "EU1" });
  }

  if (details.reason === "install") {
    chrome.tabs.create({
      url: "https://docs.bloombot.app/chrome-extension/activation",
    });
    chrome.tabs.create({
      url: chrome.runtime.getURL("src/public/whats_new.html"),
    });
    const apiData = await getNewApiData();
    chrome.storage.local.set({ "bloom.apiData": apiData });
  } else if (details.reason === "update") {
    chrome.tabs.create({
      url: chrome.runtime.getURL("src/public/whats_new.html"),
    });
    const apiData = await getNewApiData();
    chrome.storage.local.set({ "bloom.apiData": apiData });
  }
});

chrome.runtime.onMessage.addListener(async function (request, sender, sendResponse) {
  if (request.message === "logout") {
    chrome.storage.local.remove(["bloom.token", "bloom.expires_at"], function () {
      chrome.action.setPopup({ popup: "src/public/landing.html" });
      sendResponse({ success: true });
    });
    return true;
  } else if (request.message === "openTab") {
    chrome.tabs.create({
      url: request.url,
    });
    return true;
  } else if (request.message === "checkAuth") {
    const result = checkAuthentication();
    sendResponse(result);
    return true;
  } else if (request.message === "reset") {
    const platforms = ["axiom", "bullx-neo", "dexscreener", "gmgn", "photon", "pumpfun", "solscan", "twitter"];
    platforms.forEach(async (platform) => {
      await chrome.storage.local.remove(`bloom.positionBeforeHide.${platform}`);
      await chrome.storage.local.remove(`bloom.scaleFactor.${platform}`);
    });
    const apiData = await getNewApiData();
    chrome.storage.local.set({ "bloom.apiData": apiData });
    chrome.tabs.query({}, function (tabs) {
      tabs.forEach((tab) => {
        chrome.tabs.sendMessage(tab.id, { message: "reset", tabId: tab.id });
      });
    });
    await getWallets();
  } else if (request.message === "reloadApiData") {
    const apiData = await getNewApiData();
    chrome.storage.local.set({ "bloom.apiData": apiData });
    chrome.tabs.query({}, function (tabs) {
      tabs.forEach((tab) => {
        chrome.tabs.sendMessage(tab.id, { message: "reset", tabId: tab.id });
      });
    });
  } else if (request.message === "scraperAmount") {
    chrome.tabs.query({}, function (tabs) {
      tabs.forEach((tab) => {
        chrome.tabs.sendMessage(tab.id, {
          message: "scraperAmount",
          tabId: tab.id,
        });
      });
    });
  } else if (request.message === "refreshWallets") {
    await getWallets();
    sendResponse({ success: true });
    return true;
  }
});

chrome.webRequest.onHeadersReceived.addListener(
  (details) => {
    const locationHeader = details.responseHeaders?.find((header) => header.name.toLowerCase() === "location");
    const poolId = new URL(details.url).searchParams.get("id");

    if (locationHeader && poolId) {
      chrome.tabs.sendMessage(details.tabId, {
        type: "LOCATION_CAPTURED",
        location: locationHeader.value,
        poolId,
        tabId: details.tabId,
      });
    }
  },
  {
    urls: ["https://photon-sol.tinyastro.io/*"],
    types: ["xmlhttprequest"],
  },
  ["responseHeaders"]
);

function checkAuthentication() {
  chrome.storage.local.get(["bloom.token", "bloom.expires_at"], function (result) {
    const token = result["bloom.token"];
    const expiresAt = result["bloom.expires_at"];

    if (token && expiresAt) {
      const currentTime = Date.now();
      if (currentTime < expiresAt) {
        chrome.action.setPopup({ popup: "src/public/popup.html" });
        return result;
      } else {
        chrome.storage.local.remove(["bloom.token", "bloom.expires_at"], function () {
          chrome.action.setPopup({ popup: "src/public/landing.html" });
        });
        return false;
      }
    } else {
      chrome.action.setPopup({ popup: "src/public/landing.html" });
      return false;
    }
  });
}

async function checkApiData() {
  try {
    const apiData = await getNewApiData();
    chrome.storage.local.set({ "bloom.apiData": apiData });
    const latestVersion = apiData.version;
    if (latestVersion !== currentVersion && chrome.runtime.id !== extensionId) {
      const storageData = await chrome.storage.local.get(["bloom.lastUpdateWarning"]);
      const lastWarningTime = storageData["bloom.lastUpdateWarning"]?.timestamp || 0;
      const lastWarningVersion = storageData["bloom.lastUpdateWarning"]?.version || "";
      const currentTime = Date.now();
      if (
        (currentTime - lastWarningTime > 12 * 60 * 60 * 1000 || latestVersion !== lastWarningVersion) &&
        chrome.runtime.id !== extensionId
      ) {
        shouldWarnAboutUpdate = true;
        chrome.storage.local.set({
          "bloom.lastUpdateWarning": {
            timestamp: currentTime,
            version: latestVersion,
          },
        });
      }
    }
  } catch (error) {
    console.error(error);
  }
}

async function getNewApiData() {
  const options = {
    url: "https://extension.bloombot.app/data",
    method: "GET",
    headers: {
      Accept: "application/json",
    },
  };
  const response = await fetch(options.url, options);
  const data = await response.json();
  return data;
}

checkAuthentication();
checkApiData();
setInterval(checkApiData, 1001 * 60 * 30);

let webSocket = null;
let reconnectAttempts = 0;
let reconnectTimeout = null;
let keepAliveInterval = null;
const maxReconnectAttempts = 10;
const baseReconnectDelay = 1e3;
const maxReconnectDelay = 30e3;

async function connect() {
  const authData = await chrome.storage.local.get(["bloom.token", "bloom.expires_at"]);
  const currentTime = Date.now();
  if (currentTime > authData["bloom.expires_at"] || !authData["bloom.token"]) {
    console.log("WebSocket connection skipped: invalid or expired auth token");
    return;
  }

  console.log("Attempting WebSocket connection...");

  try {
    webSocket = new WebSocket("wss://ws.bloom-ext.app?" + authData["bloom.token"]);

    webSocket.onopen = (event) => {
      console.log("WebSocket connected successfully");
      reconnectAttempts = 0; // Reset on successful connection
      keepAlive();
    };

    webSocket.onmessage = (event) => {
      try {
        console.log("WebSocket message received:", event.data);
        const data = JSON.parse(event.data);

        if (!data.id) {
          console.error("No id in WebSocket message:", data);
          return;
        }

        let id = data.id;
        const idParts = id.split("-");
        if (idParts.length < 2) {
          console.error("Invalid id format in WebSocket message:", id);
          return;
        }

        const [_, tabId] = idParts;
        if (!tabId) {
          console.error("No tabId found in WebSocket message:", id);
          return;
        }

        const wallet = fetchedWallets.find((w) => w.address.toLowerCase() === data?.wallet_address?.toLowerCase());
        data.walletLabel = wallet?.label;
        id = `${data.walletLabel ? `${data.walletLabel}-` : ""}${id}`;
        data.id = id;
        const swap = swapMap[id];

        if (swap) {
          console.log("Existing swap found:", id, "old status:", swap.status, "new status:", data.status);
          if (data.status !== swap.status) {
            chrome.tabs
              .sendMessage(parseInt(tabId), {
                message: "txUpdate",
                tabId: parseInt(tabId),
                ...data,
              })
              .catch((err) => console.error("Failed to send message to tab:", tabId, err));
          }
          if (data.status !== 0) {
            if (swap.timeout) clearTimeout(swap.timeout);
            delete swapMap[id];
          }
        } else {
          console.log("New swap received:", id, "status:", data.status, "tabId:", tabId);
          const timeout = setTimeout(() => {
            const swap = swapMap[id];
            if (!swap) return;
            if (swap.status !== 1 && swap.status !== 2) {
              chrome.tabs
                .sendMessage(parseInt(tabId), {
                  message: "txUpdate",
                  tabId: parseInt(tabId),
                  id,
                  status: 3,
                })
                .catch((err) => console.error("Failed to send timeout message to tab:", tabId, err));
            }
            delete swapMap[id];
          }, 1000 * 5);

          chrome.tabs
            .sendMessage(parseInt(tabId), {
              message: "txUpdate",
              tabId: parseInt(tabId),
              ...data,
            })
            .catch((err) => console.error("Failed to send message to tab:", tabId, err));

          swapMap[id] = {
            status: data.status,
            tabId,
            timeout,
          };
        }
      } catch (error) {
        console.error("Error processing WebSocket message:", error, event.data);
      }
    };

    webSocket.onclose = (event) => {
      console.log("WebSocket closed", event.code, event.reason);
      cleanup();

      if (reconnectAttempts < maxReconnectAttempts) {
        const delay = Math.min(baseReconnectDelay * Math.pow(2, reconnectAttempts), maxReconnectDelay);
        console.log(`Reconnecting in ${delay}ms (attempt ${reconnectAttempts + 1}/${maxReconnectAttempts})`);

        reconnectTimeout = setTimeout(() => {
          reconnectAttempts++;
          console.log("Starting reconnection attempt", reconnectAttempts);
          connect();
        }, delay);
      } else {
        console.log("Max reconnection attempts reached");
      }
    };

    webSocket.onerror = (error) => {
      console.error("WebSocket error:", error);
    };
  } catch (error) {
    console.error("Failed to create WebSocket connection:", error);
    cleanup();
  }
}

function disconnect() {
  if (reconnectTimeout) {
    clearTimeout(reconnectTimeout);
    reconnectTimeout = null;
  }

  if (webSocket) {
    webSocket.close(1000, "Manual disconnect");
  }

  cleanup();
}

function cleanup() {
  webSocket = null;

  if (keepAliveInterval) {
    clearInterval(keepAliveInterval);
    keepAliveInterval = null;
  }

  Object.values(swapMap).forEach((swap) => {
    if (swap.timeout) {
      clearTimeout(swap.timeout);
    }
  });

  Object.keys(swapMap).forEach((key) => {
    delete swapMap[key];
  });
}

function keepAlive() {
  if (keepAliveInterval) {
    clearInterval(keepAliveInterval);
  }

  keepAliveInterval = setInterval(() => {
    if (webSocket && webSocket.readyState === WebSocket.OPEN) {
      try {
        webSocket.send("keepalive");
      } catch (error) {
        console.error("Keep-alive failed:", error);
        disconnect();
        connect();
      }
    } else if (!webSocket || webSocket.readyState === WebSocket.CLOSED) {
      clearInterval(keepAliveInterval);
      keepAliveInterval = null;
    }
  }, 20 * 1000);
}

async function getWallets() {
  const {
    "bloom.token": token,
    "bloom.expires_at": expiresAt,
    "bloom.activeRegion": activeRegion,
    "bloom.wallets": previousWallets,
  } = await chrome.storage.local.get(["bloom.token", "bloom.expires_at", "bloom.activeRegion", "bloom.wallets"]);
  const currentTime = Date.now();
  if (currentTime > expiresAt || !token) {
    return;
  }

  const response = await fetch(`https://${(activeRegion || "eu1").toLowerCase()}-tg.bloom-ext.app/get-wallets`, {
    method: "POST",
    body: JSON.stringify({
      auth: token,
    }),
    headers: {
      "Content-Type": "application/json",
    },
  });
  const { wallets } = await response.json();
  fetchedWallets = wallets;
  if (previousWallets) {
    for (const wallet of wallets) {
      if (previousWallets.find((w) => w.address === wallet.address)) {
        wallet.spot_active = previousWallets.find((w) => w.address === wallet.address).spot_active;
      } else {
        wallet.spot_active = false;
      }
    }
  }
  chrome.storage.local.set({ "bloom.wallets": wallets });
}

getWallets();
setInterval(getWallets, 1000 * 60 * 5);

connect();

if (chrome.runtime.onSuspend) {
  chrome.runtime.onSuspend.addListener(() => {
    disconnect();

    Object.values(swapMap).forEach((swap) => {
      if (swap.timeout) {
        clearTimeout(swap.timeout);
      }
    });
  });
}

chrome.runtime.onMessageExternal.addListener(async (message, sender, sendResponse) => {
  if (message.action === "getStorageData") {
    const platform = message.platform;  
    const {
      "bloom.presets": bloomPresets,
      "bloom.activePreset": activeBloomPreset,
      [`bloom.hiddenState.${platform}`]: hiddenState,
      "bloom.activeRegion": activeRegion,
      "bloom.wallets": wallets,
      "bloom.token": token
  } = await chrome.storage.local.get(["bloom.presets", "bloom.activePreset", `bloom.hiddenState.${platform}`, "bloom.activeRegion", "bloom.wallets", "bloom.token"]);

    const active_wallets = wallets.filter((w) => w.spot_active);
    if (active_wallets.length > 0) {
      sendResponse({ data: { bloomPresets, activeBloomPreset, hiddenState, activeRegion, active_wallet: active_wallets[0], token } });
    } else {
      sendResponse({ data: { bloomPresets, activeBloomPreset, hiddenState, activeRegion, active_wallet: "", token } });
    }
  }
});
