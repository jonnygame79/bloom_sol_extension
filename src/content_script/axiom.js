const pendingDOMOperations = new Set();
const timerPool = new Set();
let batchTimeout = null;
let eventDelegationSetup = false;

function batchDOMOperation(operation, priority = "normal") {
  pendingDOMOperations.add({ operation, priority });

  if (!batchTimeout) {
    const delay = priority === "urgent" ? 0 : 16;
    batchTimeout = setTimeout(() => {
      const operations = Array.from(pendingDOMOperations);
      pendingDOMOperations.clear();
      batchTimeout = null;

      operations
        .sort((a, b) => (a.priority === "urgent" ? -1 : 1))
        .forEach(({ operation }) => {
          try {
            operation();
          } catch (error) {
            console.error("Batch DOM operation failed:", error);
          }
        });
    }, delay);
  }
}

function optimizedSetTimeout(callback, delay) {
  const timerId = setTimeout(() => {
    timerPool.delete(timerId);
    callback();
  }, delay);
  timerPool.add(timerId);
  return timerId;
}

function clearOptimizedTimeout(timerId) {
  if (timerPool.has(timerId)) {
    clearTimeout(timerId);
    timerPool.delete(timerId);
  }
}

function setupEventDelegation() {
  if (eventDelegationSetup) return;

  document.addEventListener(
    "click",
    (e) => {
      const bloomButton = e.target.closest(`[class*="${buyButtonClassName}"], [class*="${snipeButtonClassName}"]`);
      if (bloomButton && bloomButton.onclick) {
        e.preventDefault();
        e.stopPropagation();
        bloomButton.onclick(e);
      }
    },
    { passive: false }
  );

  document.addEventListener(
    "pointerover",
    (e) => {
      const bloomButton = e.target.closest(`[class*="${buyButtonClassName}"], [class*="${snipeButtonClassName}"]`);
      if (bloomButton) {
        bloomButton.style.backgroundColor = "rgba(255, 255, 255, 0.1)";
      }
    },
    { passive: true }
  );

  document.addEventListener(
    "pointerout",
    (e) => {
      const bloomButton = e.target.closest(`[class*="${buyButtonClassName}"], [class*="${snipeButtonClassName}"]`);
      if (bloomButton) {
        bloomButton.style.backgroundColor = "transparent";
      }
    },
    { passive: true }
  );

  eventDelegationSetup = true;
}

const activeObservers = {};
const platform = "axiom";

const buyButtonClassName = "b" + Math.random().toString(36).substring(2, 10);
const panelButtonClassName = "pb" + Math.random().toString(36).substring(2, 10);
const snipeButtonClassName = "n" + Math.random().toString(36).substring(2, 10);
const quickPanelClassName = "qp" + Math.random().toString(36).substring(2, 10);
const buyDivClassName = "bd" + Math.random().toString(36).substring(2, 10);
const sellDivClassName = "sd" + Math.random().toString(36).substring(2, 10);
const headerClassName = "h" + Math.random().toString(36).substring(2, 10);
const trackerButtonClassName = "tr" + Math.random().toString(36).substring(2, 10);
const tokenButtonClassName = "tb" + Math.random().toString(36).substring(2, 10);
const similarTokensButtonClassName = "st" + Math.random().toString(36).substring(2, 10);
const oneClickButtonClassName = "oc" + Math.random().toString(36).substring(2, 10);
const hasGifBackgroundClassName = "hgb" + Math.random().toString(36).substring(2, 10);
const gifBackgroundOverlayClassName = "gbo" + Math.random().toString(36).substring(2, 10);
const bloomGifStyleId = "bgs" + Math.random().toString(36).substring(2, 10);

setupEventDelegation();

async function getClipboardContent() {
  try {
    const text = await navigator.clipboard.readText();
    return text;
  } catch (err) {
    console.error("Failed to read clipboard:", err);
    return null;
  }
}

async function getPoolId() {
  const urlParts = window.location.href.split("/meme/");
  let poolId = null;
  if (urlParts.length > 1) {
    poolId = urlParts[1].split("?")[0];
  }
  if (!poolId) return showToast("Pool ID not found!");
  return poolId;
}

async function getTokenMint() {
  const copyDiv = document.querySelector("div.ease-in-out.border-primaryStroke\\/70");
  const copyButton = copyDiv.querySelector("div.cursor-pointer");
  const caSpan = copyButton.querySelector("span.text-textSecondary");
  if (!copyButton || !caSpan) return showToast("Token mint button not found!");

  const [startsWith, endsWith] = caSpan.textContent.split("...");
  copyButton.click();

  const tokenMint = await getClipboardContent();
  if (!tokenMint || !tokenMint.startsWith(startsWith) || !tokenMint.endsWith(endsWith))
    return showToast("Token mint not found! Make sure you have clipboard permissions enabled on Axiom.");
  return tokenMint;
}

async function removeAllButtons() {
  const buttons = document.querySelectorAll(`.${buyButtonClassName}, .${snipeButtonClassName}, .${panelButtonClassName}, .${trackerButtonClassName}, .${tokenButtonClassName}, .${similarTokensButtonClassName}, .${oneClickButtonClassName}`);
  buttons.forEach((button) => button.remove());
}

// LISTENER

let currentPage, quickBuyAmount, pulseButtonsEnabled, tabId, pulsePanelEnabled;
chrome.runtime.onMessage.addListener(async function (request) {
  if (request.message === "txUpdate") {
    return showSwapToast(request);
  }

  console.log(JSON.stringify(request, null, 2));
  removeBloomQuickPanels();
  removeAllButtons();

  if (request.message === "axiom-remove") {
    return;
  }

  tabId = request.tabId;

  if (request.shouldWarnAboutUpdate) {
    showToast(
      "A new version of the Bloom Extension is available! Check out how to install it <a href='https://docs.bloombot.app/extension/setup/download-chrome/.zip-file' target='_blank' style='text-decoration: underline; color: #EEA7ED;'>here</a>",
      "top-center"
    );
  }
  const sitePreferences = (await chrome.storage.local.get(`bloom.sitePreferences`))?.[`bloom.sitePreferences`] || {};
  if (sitePreferences[platform] === false) return;
  quickBuyAmount = (await chrome.storage.local.get("bloom.quickBuyAmount"))?.["bloom.quickBuyAmount"] || 0.5;
  if (activeObservers["wallet-tracker"]) {
    activeObservers["wallet-tracker"].forEach((observer) => observer.disconnect());
  }
  if (activeObservers["search"]) {
    activeObservers["search"].forEach((observer) => observer.disconnect());
  }
  if (activeObservers["main-tracker"]) {
    activeObservers["main-tracker"].forEach((observer) => observer.disconnect());
  }
  if (request.message === "axiom-vision") {
    if (activeObservers["pulse"]) {
      activeObservers["pulse"].forEach((observer) => observer.disconnect());
    }
    if (activeObservers["discover-trending"]) {
      activeObservers["discover-trending"].forEach((observer) => observer.disconnect());
    }
    return;
  }
  if (sitePreferences["axiom-wallet-tracker"] !== false) {
    listenForWalletTracker();
    listenForMainTracker();
  }
  listenForSearchContainer();
  if (sitePreferences["axiom-watchlist"] !== false) {
    findWatchlistTokens().then((tokens) => addSimilarTokensButton(tokens));
  }
  if (request.message === "axiom-pulse") {
    pulseButtonsEnabled = sitePreferences["axiom-pulse"] !== false;
    pulsePanelEnabled = sitePreferences["axiom-pulse-panel"] === true;
    const token = await getBloomToken();
    if (!token && request.event === "onCompleted") {
      showToast("Log in to the Bloom extension to enhance your experience!", "top-center");
    }
    const observers = activeObservers["pulse"] || [];
    observers.forEach((observer) => observer.disconnect());
    currentPage = request.message;
    handlePulse();
  } else if (request.message === "axiom-token") {
    if (sitePreferences["axiom-instant-trade"] === true) {
      handleOneClick();
    }
    addTokenButton();
    addBloomQuickPanel(getPoolId, getTokenMint, tabId);
    findSimilarTokens().then((tokens) => addSimilarTokensButton(tokens));
  } else if (request.message === "axiom-discover") {
    const token = await getBloomToken();
    if (!token && request.event === "onCompleted") {
      showToast("Log in to the Bloom extension to enhance your experience!", "top-center");
    }
    const observers = activeObservers["discover-trending"] || [];
    observers.forEach((observer) => observer.disconnect());
    currentPage = request.message;
    handleDiscoverTrending();
  } else if (request.message === "quickBuyAmount") {
    quickBuyAmount = (await chrome.storage.local.get("bloom.quickBuyAmount"))?.["bloom.quickBuyAmount"] || 0.5;
    if (currentPage === "axiom-discover") {
      const container = await findDiscoverContainer();
      const cards = Array.from(container.querySelectorAll("div.w-full.flex-row.whitespace-nowrap"));
      cards.forEach((card) => addDiscoverTrendingBuyButton(card, true));
    } else if (currentPage === "axiom-pulse") {
      const cards = Array.from(document.querySelectorAll("div[style*='position: absolute'][style*='width: 100%']"));
      cards.forEach((card) => {
        addPulseButtons(card, true);
      });
    } else if (currentPage === "axiom-token") {
      findSimilarTokens().then((tokens) => addSimilarTokensButton(tokens, true));
    }
  } else if (request.message === "reset" && currentPage === "axiom-token") {
    removeBloomQuickPanels();
    addBloomQuickPanel(getPoolId, getTokenMint, tabId);
  }
});

// FINDERS

async function findElement(selector, parent = document, timeout = 5000, multiple = false) {
  const checkInterval = 100;
  const maxAttempts = timeout / checkInterval;

  for (let i = 0; i < maxAttempts; i++) {
    const element = multiple ? parent.querySelectorAll(selector) : parent.querySelector(selector);

    if (multiple ? element.length : element) {
      return element;
    }

    await new Promise((resolve) => optimizedSetTimeout(resolve, checkInterval));
  }

  return multiple ? [] : null;
}

async function findPulseContainers(timeout = 5000) {
  const containers = await findElement(
    ".h-full.flex-1.overflow-hidden.bg-backgroundSecondary",
    document.body,
    timeout,
    true
  );
  return containers.length ? containers : null;
}

async function findDiscoverContainer(timeout = 5000) {
  return await findElement(".flex-1.min-h-\\[0px\\]", document.body, timeout);
}

async function findTopBar(timeout = 5000) {
  const topBar = await findElement(".p-show__bar__row", document, timeout);
  if (topBar) {
    return topBar.querySelector(".l-col-md-auto:last-of-type");
  }
  return null;
}

async function findBuySellContainer(timeout = 5000) {
  return await findElement("div.js-show__trade-tabs", document, timeout);
}

async function findWalletTracker(timeout = 5000) {
  return await findElement("div#wallet-tracker", document, timeout);
}

async function findMainTracker(timeout = 5000) {
  const trackerDivs = await findElement("div.bg-elevation1, div.opacity-100", document, timeout, true);

  if (trackerDivs.length) {
    return Array.from(trackerDivs).find((div) => !div.innerHTML.includes("Twitter Alerts") && !div.id);
  }
  return null;
}

async function findTokenButton(timeout = 5000) {
  const tokenButtons = await findElement(
    "button.bg-decrease.rounded-full.items-center, button.bg-increase.rounded-full.items-center",
    document,
    timeout,
    true
  );

  if (tokenButtons.length) {
    const validButtons = Array.from(tokenButtons).filter((t) => t.textContent !== "Place Order");
    return validButtons[validButtons.length - 1];
  }
  return null;
}

async function findTokenInput(timeout = 5000) {
  const tokenInputs = await findElement("input.w-full.h-full.bg-transparent", document, timeout, true);
  return tokenInputs.length ? tokenInputs[tokenInputs.length - 1] : null;
}

async function findTargetInput(timeout = 5000) {
  const targetInputs = await findElement("input.flex-1.h-full", document, timeout, true);
  return targetInputs.length ? targetInputs[targetInputs.length - 1] : null;
}

async function findSimilarTokens(timeout = 5000) {
  const similarTokens = await findElement('a[href*="/meme/"]', document, timeout, true);
  return Array.from(similarTokens).filter(
    (t) => !t.classList.contains("group/token") && !t.classList.contains("group")
  );
}

async function findWatchlistTokens(timeout = 5000) {
  const watchlistTokens = await findElement('a[href*="/meme/"]', document, timeout, true);
  return Array.from(watchlistTokens).filter(
    (t) => t.classList.contains("group") && !t.classList.contains("group/token")
  );
}

async function findOneClickContainer(timeout = 5000) {
  return await findElement("div#instant-trade", document, timeout);
}

async function findPulseAddress(copyButton, pulseData, startsWith, endsWith) {
  try {
    if (pulseData?.content) {
      const pulseToken = pulseData?.content?.find(
        (token) => token.tokenAddress.startsWith(startsWith) && token.tokenAddress.endsWith(endsWith)
      );
      if (!pulseToken) throw new Error("Token not found!");
      return pulseToken.pairAddress;
    } else {
      showToast("Your pulse data is corrupted! Please refresh the page.");
      throw new Error("Pulse data is corrupted!");
    }
  } catch (e) {
    copyButton.click();
    const tokenMint = await getClipboardContent();
    if (!tokenMint || !tokenMint.startsWith(startsWith) || !tokenMint.endsWith(endsWith)) {
      return showToast("Token not found!");
    }
    return tokenMint;
  }
}

// HANDLERS

async function handleOneClick() {
  const container = await findOneClickContainer();
  if (container) {
    addOneClickButtons(container);
  }

  const observer = new MutationObserver((m) => {
    m.forEach((mutation) => {
      mutation.addedNodes.forEach((node) => {
        if (node.nodeName?.toLowerCase() === "div" && node.id === "instant-trade") {
          addOneClickButtons(node);
        }
      });
    });
  });

  activeObservers["token"] ? activeObservers["token"].push(observer) : (activeObservers["token"] = [observer]);
  observer.observe(document.body, { childList: true, subtree: true });
}

async function handleDiscoverTrending() {
  const container = await findDiscoverContainer();
  if (!container) return;
  quickBuyAmount = (await chrome.storage.local.get("bloom.quickBuyAmount"))?.["bloom.quickBuyAmount"] || 0.5;

  const cards = Array.from(container.querySelectorAll("div.w-full.flex-row.whitespace-nowrap"));
  cards.forEach((card) => addDiscoverTrendingBuyButton(card));

  const observer = new MutationObserver((mutations) => {
    mutations.forEach((mutation) => {
      mutation.addedNodes.forEach((node) => {
        if (node.nodeName === "DIV") {
          if (
            node.classList.contains("w-full") &&
            node.classList.contains("flex-row") &&
            node.classList.contains("whitespace-nowrap")
          ) {
            addDiscoverTrendingBuyButton(node);
          } else {
            const cards = Array.from(node.querySelectorAll("div.w-full.flex-row.whitespace-nowrap"));
            cards.forEach((card) => addDiscoverTrendingBuyButton(card));
          }
        }
      });
    });
  });

  observer.observe(container, { childList: true, subtree: true });
  activeObservers["discover-trending"]
    ? activeObservers["discover-trending"].push(observer)
    : (activeObservers["discover-trending"] = [observer]);
}

async function handlePulse() {
  const containers = await findPulseContainers();
  if (!containers) return;

  quickBuyAmount = (await chrome.storage.local.get("bloom.quickBuyAmount"))?.["bloom.quickBuyAmount"] || 0.5;

  const cardSelector = "div[style*='position: absolute'][style*='width: 100%']";
  const allCards = [];

  containers.forEach((container) => {
    const cards = Array.from(container.querySelectorAll(cardSelector));
    allCards.push(...cards);
  });

  if (allCards.length) {
    batchDOMOperation(() => {
      allCards.forEach((card) => addPulseButtons(card));
    });
  }

  containers.forEach((container) => {
    let observerTimeout = null;
    const pendingNodes = new Set();

    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        mutation.addedNodes.forEach((node) => {
          if (node.nodeType === Node.ELEMENT_NODE) {
            pendingNodes.add(node);
          }
        });
      });

      clearOptimizedTimeout(observerTimeout);
      observerTimeout = optimizedSetTimeout(() => {
        const nodesToProcess = Array.from(pendingNodes);
        pendingNodes.clear();

        batchDOMOperation(() => {
          nodesToProcess.forEach((node) => {
            if (node.nodeName === "DIV" && !node.classList.length) {
              addPulseButtons(node);
            } else if (
              node.nodeName === "DIV" &&
              node.classList.contains("hidden") &&
              node.innerHTML.includes("ri-crosshair-2-fill")
            ) {
              const card = node.closest(cardSelector);
              if (card) {
                addPulseButtons(card);
              }
            }
          });
        });
      });
    });

    observer.observe(container, {
      childList: true,
      subtree: true,
      attributes: false,
      characterData: false,
    });

    activeObservers["pulse"] ? activeObservers["pulse"].push(observer) : (activeObservers["pulse"] = [observer]);
  });
}

async function listenForWalletTracker() {
  let trackerObserver = null;
  const walletTracker = await findWalletTracker();
  if (walletTracker) trackerObserver = handleWalletTracker(walletTracker);

  const observer = new MutationObserver((mutations) => {
    mutations.forEach((mutation) => {
      mutation.addedNodes.forEach((node) => {
        if (node.nodeName === "DIV" && node.id === "wallet-tracker") {
          try {
            trackerObserver.disconnect();
          } catch (e) { }
          trackerObserver = handleWalletTracker(node);
        }
      });
    });
  });

  observer.observe(document.body, { childList: true, subtree: true });
  activeObservers["wallet-tracker"]
    ? activeObservers["wallet-tracker"].push(observer)
    : (activeObservers["wallet-tracker"] = [observer]);
}

async function listenForMainTracker() {
  let trackerObserver = null;
  const mainTracker = await findMainTracker();
  if (mainTracker) trackerObserver = handleWalletTracker(mainTracker);

  const observer = new MutationObserver((mutations) => {
    mutations.forEach((mutation) => {
      mutation.addedNodes.forEach((node) => {
        if (
          node.nodeName === "DIV" &&
          node.classList.contains("flex-col") &&
          node.classList.contains("w-full") &&
          !node.innerHTML.includes("Twitter Alerts")
        ) {
          try {
            trackerObserver.disconnect();
          } catch (e) { }
          trackerObserver = handleWalletTracker(node);
        } else if (
          node.nodeName === "DIV" &&
          node.classList.contains("flex") &&
          node.classList.contains("flex-row") &&
          node.classList.contains("overflow-hidden") &&
          node.innerHTML.includes("Manager")
        ) {
          try {
            trackerObserver.disconnect();
          } catch (e) { }
          trackerObserver = handleWalletTracker(node);
        }
      });
    });
  });

  observer.observe(document.body, { childList: true, subtree: true });
  activeObservers["main-tracker"]
    ? activeObservers["main-tracker"].push(observer)
    : (activeObservers["main-tracker"] = [observer]);
}

async function listenForSearchContainer() {
  let searchObserver = null;
  const searchContainer = document.querySelector(".w-full.pointer-events-none:not(.absolute)");
  if (searchContainer) searchObserver = handleSearchContainer(searchContainer);

  const isSearchContainer = (node) =>
    node.nodeName === "DIV" &&
    node.classList.contains("w-full") &&
    node.classList.contains("pointer-events-none") &&
    !node.classList.contains("absolute");

  const observer = new MutationObserver((mutations) => {
    mutations.forEach((mutation) => {
      mutation.addedNodes.forEach((node) => {
        if (isSearchContainer(node)) {
          try {
            searchObserver.disconnect();
          } catch (e) { }
          searchObserver = handleSearchContainer(node);
        } else if (node.firstChild && isSearchContainer(node.firstChild)) {
          try {
            searchObserver.disconnect();
          } catch (e) { }
          searchObserver = handleSearchContainer(node.firstChild);
        }
      });
    });
  });

  observer.observe(document.body, { childList: true, subtree: true });
  activeObservers["search"] ? activeObservers["search"].push(observer) : (activeObservers["search"] = [observer]);
}

async function handleWalletTracker(walletTracker) {
  let observerTimeout = null;
  const pendingNodes = new Set();

  const observer = new MutationObserver((mutations) => {
    mutations.forEach((mutation) => {
      mutation.removedNodes.forEach((node) => {
        if (
          node.nodeName &&
          node.nodeName.toLowerCase() === "button" &&
          node.classList.contains(buyButtonClassName) &&
          node.id !== "decoy-button"
        ) {
          const row = mutation.target.closest("div.flex.group");
          if (row) {
            pendingNodes.add({ type: "readd", element: row });
          }
        }
      });

      mutation.addedNodes.forEach((node) => {
        if (node.nodeType === Node.ELEMENT_NODE) {
          if (node.nodeName === "DIV") {
            pendingNodes.add({ type: "add", element: node });
          } else if (node.nodeName === "BUTTON" && node.id === "decoy-button") {
            pendingNodes.add({ type: "remove", element: node });
          }
        }
      });
    });

    clearOptimizedTimeout(observerTimeout);
    observerTimeout = optimizedSetTimeout(() => {
      const nodesToProcess = Array.from(pendingNodes);
      pendingNodes.clear();

      batchDOMOperation(() => {
        nodesToProcess.forEach(({ type, element }) => {
          try {
            if (type === "remove") {
              element.remove();
            } else if (type === "readd") {
              addWalletTrackerBuyButton(element, true);
            } else if (type === "add") {
              const childTrades = Array.from(
                element.querySelectorAll('div[style*="position: absolute"][style*="width: 100%"]')
              );
              if (childTrades.length) {
                childTrades.forEach((trade) => addWalletTrackerBuyButton(trade));
              } else {
                addWalletTrackerBuyButton(element);
              }
            }
          } catch (error) {
            console.error("Error processing wallet tracker node:", error);
          }
        });
      });
    }, 100);
  });

  observer.observe(walletTracker, {
    childList: true,
    subtree: true,
    attributes: false,
    characterData: false,
  });

  activeObservers["wallet-tracker"]
    ? activeObservers["wallet-tracker"].push(observer)
    : (activeObservers["wallet-tracker"] = [observer]);

  const existingRows = walletTracker.querySelectorAll("div.flex-row.group");
  if (existingRows.length) {
    batchDOMOperation(() => {
      existingRows.forEach((row) => addWalletTrackerBuyButton(row));
    });
  }

  return observer;
}

async function handleSearchContainer(searchContainer) {
  const observer = new MutationObserver((mutations) => {
    mutations.forEach((mutation) => {
      mutation.addedNodes.forEach((node) => {
        if (node.nodeName === "A" && !node.classList.contains("group/token")) {
          addSearchBuyButton(node);
        }
      });
    });
  });

  observer.observe(searchContainer, { childList: true, subtree: true });
  activeObservers["search"] ? activeObservers["search"].push(observer) : (activeObservers["search"] = [observer]);
}

// INJECTORS

function addWalletTrackerBuyButton(row, skipCheck = false) {
  const existingBuyButtons = row.querySelectorAll(`.${buyButtonClassName}`);

  if (existingBuyButtons.length > 0 && (skipCheck || existingBuyButtons.length > 1)) {
    existingBuyButtons.forEach((button) => button.remove());
  } else if (existingBuyButtons.length === 1 && !skipCheck) {
    return;
  }

  const currentPoolId = row.dataset.bloomPoolId;
  const lastProcessed = parseInt(row.dataset.bloomLastProcessed || "0");
  const now = Date.now();

  const actionArea = row.querySelector("div.justify-end");
  if (!actionArea) return;

  const poolAnchor = row.querySelector("a[href*='/meme/']");
  if (!poolAnchor) return;

  const poolId = poolAnchor.href.split("meme/")[1].split("?")[0];
  if (!poolId) return;

  if (currentPoolId === poolId && now - lastProcessed < 500 && !skipCheck) {
    return;
  }

  row.dataset.bloomProcessed = "true";
  row.dataset.bloomPoolId = poolId;
  row.dataset.bloomLastProcessed = now.toString();

  const bloomButton = document.createElement("button");
  bloomButton.innerHTML = `🌸 ${quickBuyAmount}`;
  bloomButton.classList.add(buyButtonClassName);

  bloomButton.dataset.poolId = poolId;
  bloomButton.dataset.buttonType = "wallet-tracker";

  Object.assign(bloomButton.style, {
    border: "1px solid #EEA7ED",
    marginRight: "6px",
    padding: "0px 4px",
    borderRadius: "4px",
    backgroundColor: "transparent",
    cursor: "pointer",
    zIndex: "1000",
    fontSize: "12px",
    visibility: "visible",
    transition: "background-color 0.2s ease",
  });

  bloomButton.onclick = async function (event) {
    event.preventDefault();
    event.stopPropagation();

    const token = await getBloomToken();
    if (!token) {
      return chrome.runtime.sendMessage({
        message: "openTab",
        url: `https://t.me/BloomSolana_bot?start=ref_QT_ca_${poolId}`,
      });
    }

    let submitted = false;
    let availableRegions = ["EU1", "US1"];
    let chosenRegion = (await chrome.storage.local.get("bloom.activeRegion"))?.["bloom.activeRegion"] || "EU1";

    while (!submitted && availableRegions.length) {
      const swapPayload = {
        selectedRegion: chosenRegion,
        address: poolId,
        authToken: token,
        amount: quickBuyAmount,
        side: "Buy",
      };
      const order = await executeSwap(swapPayload, tabId);
      if (order?.success) {
        submitted = true;
      } else if (order?.error === "timeout") {
        showSwapToast({ status: 4, side: "Buy" });
        availableRegions.splice(availableRegions.indexOf(chosenRegion), 1);
        chosenRegion = availableRegions[0];
        await chrome.storage.local.set({ "bloom.activeRegion": chosenRegion });
        break;
      } else {
        showSwapToast({ status: 4, side: "Buy" });
        break;
      }
    }
  };

  insertBefore(actionArea, bloomButton);
}

async function addPulseButtons(card, reload = false) {
  try {
    const pumpLogo = card.querySelector('img[src="https://axiom.trade/images/pump.svg"]');
    const isMigrating = pumpLogo && pumpLogo.closest("div.bg-primaryBlue");

    const existingBuyButtons = card.querySelectorAll(`.${buyButtonClassName}`);
    const existingSnipeButtons = card.querySelectorAll(`.${snipeButtonClassName}`);
    const existingPanelButtons = card.querySelectorAll(`.${panelButtonClassName}`);

    if (existingBuyButtons.length || existingSnipeButtons.length) {
      const buttonsToRemove = [];

      if (reload && existingBuyButtons.length) {
        buttonsToRemove.push(...existingBuyButtons);
      } else if (reload && existingSnipeButtons.length) {
        buttonsToRemove.push(...existingSnipeButtons);
      } else if (isMigrating && existingBuyButtons.length) {
        buttonsToRemove.push(...existingBuyButtons);
      } else if (!isMigrating && existingSnipeButtons.length) {
        buttonsToRemove.push(...existingSnipeButtons);
      } else {
        buttonsToRemove.push(...existingBuyButtons, ...existingSnipeButtons);
      }

      if (buttonsToRemove.length) {
        batchDOMOperation(() => {
          buttonsToRemove.forEach((button) => button.remove());
        }, "urgent");
      }
    }

    if (existingPanelButtons.length) {
      batchDOMOperation(() => {
        existingPanelButtons.forEach((button) => button.remove());
      }, "urgent");
    }

    let actionAreas = [];

    const startTime = performance.now();
    while (!actionAreas.length && performance.now() - startTime < 1000) {
      actionAreas = isMigrating
        ? Array.from(
          card.querySelectorAll(
            "img[src*='pump-grad.svg'], img[src*='virtual-curve-grad.svg'], img[src*='bonk-grad.svg'], img[src*='boop-grad.svg']"
          )
        ).map((el) => el.closest("div.relative"))
        : Array.from(card.querySelectorAll("button.group\\/quickBuyButton"));
      if (actionAreas.length) break;
      await new Promise((resolve) => optimizedSetTimeout(resolve, 20));
    }

    if (!actionAreas.length) return;

    batchDOMOperation(() => {
      actionAreas.forEach((actionArea) => {
        if (isMigrating) {
          addPulseSnipingButton(card, actionArea);
        } else {
          addPulseBuyButton(card, actionArea, quickBuyAmount);
        }
      });
    });
  } catch (error) {
    console.error("Failed to add Bloom button:", error);
  }
}

function addPulseSnipingButton(card, actionArea) {
  const buttonText = `🌸 Snipe`;

  const bloomButton = document.createElement("button");
  bloomButton.innerHTML = buttonText;
  bloomButton.type = "button";
  bloomButton.classList.add(snipeButtonClassName);

  bloomButton.dataset.cardId =
    card.getAttribute("data-card-id") || card.style.transform || Math.random().toString(36).substring(2);
  bloomButton.dataset.buttonType = "snipe";

  Object.assign(bloomButton.style, {
    border: "1px solid #EEA7ED",
    marginLeft: "6px",
    padding: "0px 4px",
    borderRadius: "4px",
    zIndex: "1000",
    backgroundColor: "transparent",
    cursor: "pointer",
    transition: "background-color 0.2s ease",
  });

  Object.assign(actionArea.style, {
    display: "flex",
    marginBottom: "-4px",
  });

  bloomButton.onclick = async function (event) {
    event.preventDefault();
    event.stopPropagation();

    const copyButton = card.querySelector("button.group\\/copy");

    if (!copyButton) return showToast("Token not found!");

    const [addressStartsWith, addressEndsWith] = copyButton.textContent.split("...");

    const currentPulse = localStorage.getItem("axiom.pulse") || "{\"content\": []}";

    let pulseData = null;
    try {
      pulseData = JSON.parse(currentPulse);
    } catch (e) {
      localStorage.removeItem("axiom.pulse");
      return showToast("Pulse data corrupted!");
    }

    let tokenMint = null;
    try {
      tokenMint = await findPulseAddress(copyButton, pulseData, addressStartsWith, addressEndsWith);
    } catch (e) {
      return showToast("Token not found!");
    }

    const token = await getBloomToken();
    if (!token) {
      return chrome.runtime.sendMessage({
        message: "openTab",
        url: `https://t.me/BloomSolana_bot?start=ref_QT_sniper_${tokenMint}`,
      });
    }

    let submitted = false;
    let availableRegions = ["EU1", "US1"];
    let chosenRegion = (await chrome.storage.local.get("bloom.activeRegion"))?.["bloom.activeRegion"] || "EU1";

    while (!submitted && availableRegions.length) {
      const order = await interactWithBloom(chosenRegion, tokenMint, "snipe", token);
      if (order?.status === "success") {
        showToast("Order placed successfully!");
        submitted = true;
      } else if (order?.status === "timeout") {
        showToast("Error sending order, switched region to next available!");
        availableRegions.splice(availableRegions.indexOf(chosenRegion), 1);
        chosenRegion = availableRegions[0];
        await chrome.storage.local.set({ "bloom.activeRegion": chosenRegion });
        break;
      } else if (order?.error === "maintenance") {
        showToast("Region is undergoing maintenance, automatically retrying on next available region!");
        availableRegions.splice(availableRegions.indexOf(chosenRegion), 1);
        chosenRegion = availableRegions[0];
        await chrome.storage.local.set({ "bloom.activeRegion": chosenRegion });
      } else {
        showToast("Failed placing order!");
        break;
      }
    }
  };

  insertAfter(actionArea.firstChild, bloomButton);
}

function addPulseBuyButton(card, actionArea, quickBuyAmount) {
  if (!pulseButtonsEnabled && !pulsePanelEnabled) return;

  if (actionArea.parentElement) {
    Object.assign(actionArea.parentElement.style, {
      display: "flex",
      marginBottom: "-4px",
      gap: "2px",
    });
  }

  let bloomButton;

  if (pulseButtonsEnabled) {
    const buttonText = `◎ ${quickBuyAmount}`;

    bloomButton = document.createElement("button");
    bloomButton.innerHTML = buttonText;
    bloomButton.type = "button";
    bloomButton.classList.add(buyButtonClassName);

    bloomButton.dataset.cardId =
      card.getAttribute("data-card-id") || card.style.transform || Math.random().toString(36).substring(2);
    bloomButton.dataset.buttonType = "buy";
    bloomButton.dataset.amount = quickBuyAmount;

    Object.assign(bloomButton.style, {
      border: "1px solid #EEA7ED",
      marginLeft: "6px",
      padding: "0px 4px",
      borderRadius: "4px",
      zIndex: "1000",
      backgroundColor: "transparent",
      cursor: "pointer",
      transition: "background-color 0.2s ease",
    });

    bloomButton.onclick = async function (event) {
      event.preventDefault();
      event.stopPropagation();

      const copyButton = card.querySelector("button.group\\/copy");

      if (!copyButton) return showToast("Token not found!");

      const [addressStartsWith, addressEndsWith] = copyButton.textContent.split("...");

      const currentPulse = localStorage.getItem("axiom.pulse") || "{\"content\": []}";

      let pulseData = null;
      try {
        pulseData = JSON.parse(currentPulse);
      } catch (e) {
        localStorage.removeItem("axiom.pulse");
        return showToast("Pulse data corrupted!");
      }

      let tokenMint = null;
      try {
        tokenMint = await findPulseAddress(copyButton, pulseData, addressStartsWith, addressEndsWith);
      } catch (e) {
        return showToast("Token not found!");
      }

      const token = await getBloomToken();
      if (!token) {
        return chrome.runtime.sendMessage({
          message: "openTab",
          url: `https://t.me/BloomSolana_bot?start=ref_QT_ca_${tokenMint}`,
        });
      }

      let submitted = false;
      let availableRegions = ["EU1", "US1"];
      let chosenRegion = (await chrome.storage.local.get("bloom.activeRegion"))?.["bloom.activeRegion"] || "EU1";

      while (!submitted && availableRegions.length) {
        const swapPayload = {
          selectedRegion: chosenRegion,
          address: tokenMint,
          authToken: token,
          amount: quickBuyAmount,
          side: "Buy",
        };
        const order = await executeSwap(swapPayload, tabId);
        if (order?.success) {
          submitted = true;
        } else if (order?.error === "timeout") {
          showSwapToast({ status: 4, side: "Buy" });
          availableRegions.splice(availableRegions.indexOf(chosenRegion), 1);
          chosenRegion = availableRegions[0];
          await chrome.storage.local.set({ "bloom.activeRegion": chosenRegion });
          break;
        } else {
          showSwapToast({ status: 4, side: "Buy", error: order?.error });
          break;
        }
      }
    };

    insertAfter(actionArea, bloomButton);
  }

  if (!pulsePanelEnabled) return;

  const panelButton = document.createElement("button");
  panelButton.innerHTML = `
    <svg width="16" height="16.8" viewBox="0 0 20 21" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M11.6158 12.2868C13.6109 12.3565 15.2818 11.5917 16.4435 10.3827C18.5888 8.15279 19.0029 4.41422 16.5326 1.62946L14.6886 2.72176C14.148 3.04231 13.4573 2.85155 13.145 2.29669C12.8386 1.75315 12.4008 1.29498 11.8653 0.990978C9.49341 -0.381804 6.69215 1.27668 5.75952 4.21562C7.68587 3.38551 8.81792 3.42296 9.51208 3.74003H9.51293C9.64022 3.79752 9.75224 3.86459 9.85237 3.93776C10.1654 4.16383 10.4379 4.52126 10.6973 4.86154C11.2114 5.53603 11.6742 6.14316 12.2998 5.52656C12.5679 5.21037 12.4839 4.70341 12.332 4.22782C12.2722 4.03956 12.2017 3.8561 12.1384 3.69099C12.0067 3.34805 11.9055 3.08432 11.9926 3.02141C12.1716 2.89162 13.4157 3.75832 14.0309 5.26524C14.0785 5.37935 14.1209 5.49694 14.1599 5.61889C15.0637 8.54912 13.0576 11.3635 11.6158 12.2868Z" fill="white"/>
      <path d="M3.42924 12.0429C3.32486 12.5638 3.34947 12.9375 3.44451 12.9828C3.49713 13.008 3.57265 12.9532 3.666 12.8504C3.74471 12.7652 3.83638 12.6469 3.93875 12.5149C4.31868 12.0249 4.84594 11.3449 5.4048 11.4567C6.23708 11.705 5.95657 12.4194 5.64476 13.2136C5.4873 13.6146 5.32186 14.0359 5.2877 14.4279C5.25715 14.7554 5.30297 15.1404 5.49815 15.5838C5.78583 16.2344 6.39683 17.0132 7.56876 17.9269C4.62238 18.5671 1.82282 16.9069 1.79481 14.1117C1.79481 14.1021 1.7946 14.0923 1.79439 14.0825C1.79418 14.0727 1.79396 14.0629 1.79396 14.0533C1.79396 13.4453 1.96029 12.8486 2.25731 12.3208C2.56959 11.7659 2.38375 11.0569 1.84318 10.7363L0 9.64403C0.914803 6.69551 3.34777 5.15548 5.82487 5.13894C7.99646 5.125 10.2029 6.28176 11.4503 8.685C9.94996 7.86534 6.57249 7.48904 4.55195 9.75727C3.89597 10.509 3.56077 11.3905 3.42924 12.0429Z" fill="white"/>
      <path d="M17.9006 16.5036C17.3753 16.8276 16.7702 16.987 16.1584 16.987C15.5466 16.987 15.028 17.507 15.028 18.1473V20.3327C11.9187 21.0305 9.28805 19.4382 8.11781 17.0314C7.20725 15.1604 7.17925 12.7964 8.49374 10.6336C8.5523 12.3765 9.92365 15.5672 12.848 16.2292C12.9854 16.2588 13.1212 16.2815 13.2562 16.2971C14.8159 16.4844 16.1423 15.8233 16.1236 15.6012C16.0975 15.4926 15.8157 15.4472 15.4575 15.3896C15.1865 15.3459 14.8718 15.2953 14.591 15.2048C14.0793 15.0402 13.6805 14.7441 13.8629 14.1186C14.1635 13.645 14.6632 13.5862 15.2239 13.5202C15.4088 13.4985 15.6003 13.4759 15.7935 13.4375C16.7932 13.2371 17.8361 12.6108 18.2324 9.46285C20.2462 11.7616 20.2445 15.0803 17.9006 16.5036Z" fill="white"/>
    </svg>
  `;
  panelButton.type = "button";
  panelButton.classList.add(panelButtonClassName);

  Object.assign(panelButton.style, {
    border: "1px solid #EEA7ED",
    marginLeft: "4px",
    padding: "2px 4px",
    borderRadius: "4px",
    zIndex: "1000",
    backgroundColor: "transparent",
    cursor: "pointer",
    transition: "background-color 0.2s ease",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
  });

  panelButton.onclick = async function (event) {
    event.preventDefault();
    event.stopPropagation();

    const copyButton = card.querySelector("button.group\\/copy");

    if (!copyButton) return showToast("Token not found!");

    const [addressStartsWith, addressEndsWith] = copyButton.textContent.split("...");

    const currentPulse = localStorage.getItem("axiom.pulse") || "{\"content\": []}";

    let pulseData = null;
    try {
      pulseData = JSON.parse(currentPulse);
    } catch (e) {
      localStorage.removeItem("axiom.pulse");
      return showToast("Pulse data corrupted!");
    }

    let tokenMint = null;
    try {
      tokenMint = await findPulseAddress(copyButton, pulseData, addressStartsWith, addressEndsWith);
    } catch (e) {
      return showToast("Token not found!");
    }

    removeBloomQuickPanels();

    const existingHoveredCards = document.querySelectorAll(".bloom-panel-open-card");
    existingHoveredCards.forEach((existingCard) => {
      const existingOverlay = existingCard.querySelector(".bloom-hover-overlay");
      if (existingOverlay && existingOverlay._scrollPauseInterval) {
        clearInterval(existingOverlay._scrollPauseInterval);
        existingOverlay.remove();
      }

      if (existingCard._originalBackgroundColor) {
        existingCard.style.backgroundColor = existingCard._originalBackgroundColor;
      } else {
        existingCard.style.removeProperty("background-color");
      }
      delete existingCard._originalBackgroundColor;

      existingCard.classList.remove("bloom-panel-open-card");

      existingCard.dispatchEvent(new MouseEvent("mouseleave", { bubbles: true, cancelable: true, view: window }));
    });

    const forceHoverState = () => {
      const originalBackgroundColor = card.style.backgroundColor;
      card._originalBackgroundColor = originalBackgroundColor;

      card.style.setProperty("background-color", "rgba(255, 255, 255, 0.05)", "important");
      card.classList.add("bloom-panel-open-card");

      const hoverOverlay = document.createElement("div");
      hoverOverlay.className = "bloom-hover-overlay";
      Object.assign(hoverOverlay.style, {
        position: "fixed",
        top: "0",
        left: "0",
        right: "0",
        bottom: "0",
        zIndex: "1",
        pointerEvents: "none",
        backgroundColor: "transparent",
        display: "none",
      });

      card.appendChild(hoverOverlay);

      const mouseDownEvent = new MouseEvent("mousedown", {
        bubbles: true,
        cancelable: true,
        view: window,
      });
      card.dispatchEvent(mouseDownEvent);

      const hoverEvent = new MouseEvent("mouseenter", {
        bubbles: true,
        cancelable: true,
        view: window,
      });
      card.dispatchEvent(hoverEvent);

      const keepScrollPaused = setInterval(() => {
        if (card.querySelector(".bloom-hover-overlay")) {
          card.dispatchEvent(new MouseEvent("mouseenter", { bubbles: true, cancelable: true, view: window }));
          card.dispatchEvent(new MouseEvent("mouseover", { bubbles: true, cancelable: true, view: window }));
          card.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true, view: window }));

          const scrollContainer = card.closest(".h-full.flex-1.overflow-hidden.bg-backgroundSecondary");
          if (scrollContainer) {
            scrollContainer.dispatchEvent(
              new MouseEvent("mouseenter", { bubbles: true, cancelable: true, view: window })
            );
          }
        } else {
          clearInterval(keepScrollPaused);
        }
      }, 100);

      hoverOverlay._scrollPauseInterval = keepScrollPaused;
    };

    const removeForceHoverState = () => {
      const hoverOverlay = card.querySelector(".bloom-hover-overlay");
      if (hoverOverlay) {
        if (hoverOverlay._scrollPauseInterval) {
          clearInterval(hoverOverlay._scrollPauseInterval);
        }
        hoverOverlay.remove();
      }

      if (card._originalBackgroundColor) {
        card.style.backgroundColor = card._originalBackgroundColor;
      } else {
        card.style.removeProperty("background-color");
      }
      delete card._originalBackgroundColor;

      card.classList.remove("bloom-panel-open-card");

      const eventsToDispatch = ["mouseup", "mouseleave", "mouseout", "blur"];

      eventsToDispatch.forEach((eventType) => {
        const event = new MouseEvent(eventType, {
          bubbles: true,
          cancelable: true,
          view: window,
        });
        card.dispatchEvent(event);
      });

      const scrollContainer = card.closest(".h-full.flex-1.overflow-hidden.bg-backgroundSecondary");
      if (scrollContainer) {
        eventsToDispatch.forEach((eventType) => {
          const event = new MouseEvent(eventType, {
            bubbles: true,
            cancelable: true,
            view: window,
          });
          scrollContainer.dispatchEvent(event);
        });
      }

      setTimeout(() => {
        card.dispatchEvent(new MouseEvent("mouseleave", { bubbles: true, cancelable: true, view: window }));
        if (scrollContainer) {
          scrollContainer.dispatchEvent(
            new MouseEvent("mouseleave", { bubbles: true, cancelable: true, view: window })
          );
        }
      }, 50);
    };

    forceHoverState();

    const panel = await createQuickTradingPanel(panelButton, tokenMint, tabId, "axiom", removeForceHoverState);

    if (panel) {
      panel._closeHandler = (e) => {
        if (!panel.contains(e.target) && !panelButton.contains(e.target)) {
          removeForceHoverState();
          panel.remove();
          if (panel.walletSelector && panel.walletSelector.destroy) {
            panel.walletSelector.destroy();
          }
          document.removeEventListener("click", panel._closeHandler);
        }
      };

      document.addEventListener("click", panel._closeHandler);

      const observer = new MutationObserver((mutations) => {
        mutations.forEach((mutation) => {
          mutation.removedNodes.forEach((node) => {
            if (node === panel) {
              removeForceHoverState();
              observer.disconnect();
            }
          });
        });
      });
      observer.observe(document.body, { childList: true });

      const escapeHandler = (e) => {
        if (e.key === "Escape") {
          removeForceHoverState();
          panel.remove();
          document.removeEventListener("keydown", escapeHandler);
          document.removeEventListener("click", panel._closeHandler);
        }
      };
      document.addEventListener("keydown", escapeHandler);

      panel._cleanup = () => {
        removeForceHoverState();
        document.removeEventListener("click", panel._closeHandler);
        document.removeEventListener("keydown", escapeHandler);
        observer.disconnect();
      };
    }
  };

  insertAfter(bloomButton ?? actionArea, panelButton);
}

function addOneClickButtons(container) {
  container.style.minWidth = "408px";
  const existingOneClickButtons = Array.from(container.querySelectorAll(`.${oneClickButtonClassName}`));
  existingOneClickButtons.forEach((button) => {
    button.remove();
  });

  const containers = container.querySelectorAll("div.flex-row.w-full");

  const style = document.createElement("style");
  style.textContent = `
    .${oneClickButtonClassName} {
      border: 1px solid #EEA7ED;
      color: #EEA7ED;
      z-index: 1000;
      &:hover {
        background-color: #EEA7ED;
        color: hsl(var(--twc-grey-900) / var(--twc-grey-900-opacity, var(--tw-text-opacity)))
      }
    }
  `;
  document.head.appendChild(style);

  containers.forEach((container) => {
    const bloomButtons = [];
    const actionAreas = container.querySelectorAll("div.rounded-full:not(.group\\/wallets)");
    actionAreas.forEach((actionArea) => {
      const bloomButton = actionArea.cloneNode(true);
      bloomButton.classList.add(oneClickButtonClassName);
      bloomButtons.push(bloomButton);
      actionArea.style.minWidth = "40px";
      bloomButton.style.minWidth = "40px";

      bloomButton.onclick = async function (event) {
        event.preventDefault();
        event.stopPropagation();

        const token = await getBloomToken();
        if (!token) return showToast("Log in to the Bloom extension first!");

        const poolId = window.location.href.split("meme/")[1].split("?")[0];
        if (!poolId) return showToast("Token not found!");

        const isSell = bloomButton.textContent.includes("%");
        const side = isSell ? "Sell" : "Buy";
        const value = bloomButton.textContent.replace("%", "");
        if (!parseFloat(value) || isNaN(parseFloat(value))) return showToast("Invalid amount!");

        let submitted = false;
        let availableRegions = ["EU1", "US1"];
        let chosenRegion = (await chrome.storage.local.get("bloom.activeRegion"))?.["bloom.activeRegion"] || "EU1";
        while (!submitted && availableRegions.length) {
          const swapPayload = {
            selectedRegion: chosenRegion,
            address: poolId,
            authToken: token,
            amount: value,
            side: side,
          };
          const order = await executeSwap(swapPayload, tabId);
          if (order?.success) {
            submitted = true;
          } else if (order?.error === "timeout") {
            showSwapToast({ status: 4, side: side });
            availableRegions.splice(availableRegions.indexOf(chosenRegion), 1);
            chosenRegion = availableRegions[0];
            await chrome.storage.local.set({
              "bloom.activeRegion": chosenRegion,
            });
            break;
          } else {
            showSwapToast({ status: 4, side: side });
            break;
          }
        }
      };
    });
    bloomButtons.forEach((bloomButton) => {
      container.appendChild(bloomButton);
    });
  });
}

async function addDiscoverTrendingBuyButton(card, reload = false) {
  return;
  try {
    const existingBuyButton = card.querySelector(`.${buyButtonClassName}`);

    if (existingBuyButton && !reload) return;
    else if (existingBuyButton) existingBuyButton.remove();

    const actionArea = card.querySelector("button.bg-primaryBlue");
    if (!actionArea) return;

    const buttonClass = buyButtonClassName;

    const bloomButton = document.createElement("button");

    bloomButton.innerHTML = `◎ ${quickBuyAmount}`;
    bloomButton.type = "button";
    bloomButton.classList.add(buttonClass);
    bloomButton.style.margin = "0 6px";
    bloomButton.style.zIndex = 1000;
    bloomButton.style.border = "1px solid #EEA7ED";
    bloomButton.style.padding = "0px 4px";
    bloomButton.style.borderRadius = "4px";
    bloomButton.style.backgroundColor = "transparent";
    bloomButton.style.cursor = "pointer";
    bloomButton.onmouseover = function () {
      bloomButton.style.backgroundColor = "rgba(255, 255, 255, 0.1)";
    };
    bloomButton.onmouseout = function () {
      bloomButton.style.backgroundColor = "transparent";
    };

    bloomButton.onclick = async function (event) {
      event.preventDefault();
      event.stopPropagation();

      const token = await getBloomToken();
      if (!token) {
        return chrome.runtime.sendMessage({
          message: "openTab",
          url: `https://t.me/BloomSolana_bot?start=ref_QT_ca_${poolId}`,
        });
      }

      const xSearchLink = card.querySelector('a[href*="x.com/search"]');
      if (!xSearchLink) return showToast("Token not found!");
      const xSearchUrl = new URL(xSearchLink.href);
      const searchQuery = xSearchUrl.searchParams.get("q");
      if (!searchQuery) return showToast("Token not found!");

      const poolId = searchQuery
        .split(" OR ")
        .find((term) => !term.startsWith("($"))
        ?.trim()
        ?.replace(")", "");
      if (!poolId) return showToast("Token not found!");

      const order = await interactWithBloom(null, true, poolId, "swap", token, quickBuyAmount, "buy");
      if (order?.status === "success") {
        showToast("Order placed successfully!");
      } else if (order?.status === "timeout") {
        showToast("Error sending order, try switching region!");
      } else {
        showToast("Failed placing order!");
      }
    };

    insertBefore(actionArea, bloomButton);
  } catch (error) {
    console.error("Failed to add Bloom button:", error);
  }
}

async function addSearchBuyButton(node) {
  const buttonText = `◎ ${quickBuyAmount}`;
  const bloomButton = document.createElement("button");
  bloomButton.innerHTML = buttonText;
  bloomButton.type = "button";
  bloomButton.classList.add(buyButtonClassName);
  bloomButton.style.marginBottom = "6px";
  bloomButton.style.zIndex = 1000;
  bloomButton.style.border = "1px solid #EEA7ED";
  bloomButton.style.padding = "0px 4px";
  bloomButton.style.borderRadius = "4px";
  bloomButton.style.backgroundColor = "transparent";
  bloomButton.style.cursor = "pointer";
  bloomButton.onmouseover = function () {
    bloomButton.style.backgroundColor = "rgba(255, 255, 255, 0.1)";
  };
  bloomButton.onmouseout = function () {
    bloomButton.style.backgroundColor = "transparent";
  };

  bloomButton.onclick = async function (event) {
    event.preventDefault();
    event.stopPropagation();

    const token = await getBloomToken();
    if (!token) {
      showToast("Log in to the Bloom extension first!");
      return;
    }

    const poolId = node.href.split("meme/")[1].split("?")[0];
    if (!poolId) return;

    let submitted = false;
    let availableRegions = ["EU1", "US1"];
    let chosenRegion = (await chrome.storage.local.get("bloom.activeRegion"))?.["bloom.activeRegion"] || "EU1";
    while (!submitted && availableRegions.length) {
      const swapPayload = {
        selectedRegion: chosenRegion,
        address: poolId,
        authToken: token,
        amount: quickBuyAmount,
        side: "Buy",
      };
      const order = await executeSwap(swapPayload, tabId);
      if (order?.success) {
        submitted = true;
      } else if (order?.error === "timeout") {
        showSwapToast({ status: 4, side: "Buy" });
        availableRegions.splice(availableRegions.indexOf(chosenRegion), 1);
        chosenRegion = availableRegions[0];
        await chrome.storage.local.set({ "bloom.activeRegion": chosenRegion });
        break;
      } else {
        showSwapToast({ status: 4, side: "Buy" });
        break;
      }
    }
  };

  node.appendChild(bloomButton);
}

async function addTokenButton() {
  if (document.querySelector(`.${tokenButtonClassName}`)) return;
  const tokenButton = await findTokenButton();
  if (!tokenButton) return;
  const tokenInput = await findTokenInput();
  if (!tokenInput) return;

  tokenButton.parentElement.style.flexDirection = "column";
  tokenButton.style.width = "100%";
  tokenButton.style.marginBottom = "6px";
  const button = tokenButton.cloneNode(true);
  button.style.backgroundColor = "#EEA7ED";
  button.classList.add(tokenButtonClassName);
  tokenButton.insertAdjacentElement("afterend", button);

  setTimeout(() => {
    const children = tokenButton.firstChild.children;
    Array.from(button.firstChild.children).forEach((child) => child.remove());
    Array.from(children).forEach((child) => {
      const clone = child.cloneNode(true);
      button.firstChild.appendChild(clone);
    });
  }, 1000);

  const observer = new MutationObserver(() => {
    const isSell = tokenButton.textContent.includes("Sell");
    Array.from(button.firstChild.children).forEach((child) => child.remove());
    Array.from(tokenButton.firstChild.children).forEach((child) => {
      let clone;
      if (isSell && child.nodeName === "IMG") {
        clone = document.createElement("span");
        clone.textContent = "%";
      } else {
        clone = child.cloneNode(true);
      }
      button.firstChild.appendChild(clone);
    });
    if (isSell) button.firstChild.firstChild.textContent = `Sell ${tokenInput.value || 0}`;
  });

  const inputObserver = new MutationObserver(() => {
    const isSell = tokenButton.textContent.includes("Sell");
    if (!isSell) {
      Array.from(button.firstChild.children).forEach((child) => child.remove());
      Array.from(tokenButton.firstChild.children).forEach((child) => {
        let clone;
        if (isSell && child.nodeName === "IMG") {
          clone = document.createElement("span");
          clone.textContent = "%";
        } else {
          clone = child.cloneNode(true);
        }
        button.firstChild.appendChild(clone);
      });
    } else {
      button.firstChild.firstChild.textContent = `Sell ${tokenInput.value || 0}`;
    }
  });

  observer.observe(tokenButton.firstChild, { childList: true });
  observer.observe(tokenButton, { characterData: true, subtree: true });
  inputObserver.observe(tokenInput, {
    attributes: true,
    attributeFilter: ["value"],
  });

  button.onclick = async function (event) {
    event.preventDefault();
    event.stopPropagation();

    const token = await getBloomToken();
    if (!token) {
      showToast("Log in to the Bloom extension first!");
      return;
    }

    const poolId = window.location.href.split("meme/")[1].split("?")[0];
    if (!poolId) return;

    const isLimit = button.textContent.includes("@");
    const side = button.textContent.includes("Sell") ? "Sell" : "Buy";

    const value = tokenInput.value;
    if (!parseFloat(value) || isNaN(parseFloat(value))) return showToast("Invalid amount!");

    if (isLimit) {
      const limitSettings = (await chrome.storage.local.get("bloom.limitSettings"))?.["bloom.limitSettings"] || {};
      if (!Object.keys(limitSettings).length) {
        return showToast("Please set up limit settings first!");
      }

      const targetInput = await findTargetInput(1000);
      if (!targetInput) return;

      const additionalPayload = {
        values: {
          "limit-tip": side === "Sell" ? limitSettings.limitSellTip : limitSettings.limitBuyTip,
          "limit-slippage": side === "Sell" ? limitSettings.limitSellSlippage : limitSettings.limitBuySlippage,
          "target-type": "MarketCap",
          "target-value": targetInput.value,
          "anti-mev": side === "Sell" ? limitSettings.limitSellAntiMev : limitSettings.limitBuyAntiMev,
          "limit-priority-fee":
            side === "Sell" ? limitSettings.limitSellPriorityFee : limitSettings.limitBuyPriorityFee,
          "allow-high-impact": limitSettings.allowHighImpact ?? false,
        },
      };

      let submitted = false;
      let availableRegions = ["EU1", "US1"];
      let chosenRegion = (await chrome.storage.local.get("bloom.activeRegion"))?.["bloom.activeRegion"] || "EU1";
      while (!submitted && availableRegions.length) {
        const order = await interactWithBloom(
          chosenRegion,
          poolId,
          "limit",
          token,
          value,
          side.toLowerCase(),
          additionalPayload
        );
        if (order?.status === "success") {
          showToast("Order placed successfully!");
          submitted = true;
        } else if (order?.status === "timeout") {
          showToast("Error sending order, switched region to next available!");
          availableRegions.splice(availableRegions.indexOf(chosenRegion), 1);
          chosenRegion = availableRegions[0];
          await chrome.storage.local.set({
            "bloom.activeRegion": chosenRegion,
          });
          break;
        } else if (order?.error === "maintenance") {
          showToast("Region is undergoing maintenance, automatically retrying on next available region!");
          availableRegions.splice(availableRegions.indexOf(chosenRegion), 1);
          chosenRegion = availableRegions[0];
          await chrome.storage.local.set({
            "bloom.activeRegion": chosenRegion,
          });
        } else {
          showToast("Failed to send order!");
          break;
        }
      }
    } else {
      let submitted = false;
      let availableRegions = ["EU1", "US1"];
      let chosenRegion = (await chrome.storage.local.get("bloom.activeRegion"))?.["bloom.activeRegion"] || "EU1";
      while (!submitted && availableRegions.length) {
        const swapPayload = {
          selectedRegion: chosenRegion,
          address: poolId,
          authToken: token,
          amount: value,
          side: side,
        };
        const order = await executeSwap(swapPayload, tabId);
        if (order?.success) {
          submitted = true;
        } else if (order?.error === "timeout") {
          showSwapToast({ status: 4, side: side });
          availableRegions.splice(availableRegions.indexOf(chosenRegion), 1);
          chosenRegion = availableRegions[0];
          await chrome.storage.local.set({
            "bloom.activeRegion": chosenRegion,
          });
          break;
        } else {
          showSwapToast({ status: 4, side: side });
          break;
        }
      }
    }
  };
}

async function addSimilarTokensButton(tokens, reload = false) {
  if (!tokens.length) return;

  tokens.forEach((t) => {
    const existingButton = t.querySelector(`.${similarTokensButtonClassName}`);
    if (existingButton && !reload) return;
    else if (existingButton) existingButton.remove();

    const button = document.createElement("button");
    button.textContent = `◎ ${quickBuyAmount}`;
    button.classList.add(similarTokensButtonClassName);
    button.style.marginLeft = "4px";
    button.style.zIndex = 1000;
    button.style.border = "1px solid #EEA7ED";
    button.style.padding = "0px 4px";
    button.style.fontSize = "12px";
    button.style.borderRadius = "4px";
    button.style.backgroundColor = "transparent";
    button.style.cursor = "pointer";
    button.onmouseover = function () {
      button.style.backgroundColor = "rgba(255, 255, 255, 0.1)";
    };
    button.onmouseout = function () {
      button.style.backgroundColor = "transparent";
    };

    button.onclick = async function (event) {
      event.preventDefault();
      event.stopPropagation();

      const token = await getBloomToken();
      if (!token) {
        showToast("Log in to the Bloom extension first!");
        return;
      }

      const poolId = t.href.split("meme/")[1].split("?")[0];
      if (!poolId) return;

      let submitted = false;
      let availableRegions = ["EU1", "US1"];
      let chosenRegion = (await chrome.storage.local.get("bloom.activeRegion"))?.["bloom.activeRegion"] || "EU1";
      while (!submitted && availableRegions.length) {
        const swapPayload = {
          selectedRegion: chosenRegion,
          address: poolId,
          authToken: token,
          amount: quickBuyAmount,
          side: "Buy",
        };
        const order = await executeSwap(swapPayload, tabId);
        if (order?.status === "success") {
          submitted = true;
        } else if (order?.error === "timeout") {
          showSwapToast({ status: 4, side: "Buy" });
          availableRegions.splice(availableRegions.indexOf(chosenRegion), 1);
          chosenRegion = availableRegions[0];
          await chrome.storage.local.set({
            "bloom.activeRegion": chosenRegion,
          });
          break;
        } else {
          showSwapToast({ status: 4, side: "Buy" });
          break;
        }
      }
    };

    t.appendChild(button);
  });
}

function cleanupPerformanceOptimizations() {
  timerPool.forEach((timerId) => {
    clearTimeout(timerId);
  });
  timerPool.clear();

  if (batchTimeout) {
    clearTimeout(batchTimeout);
    batchTimeout = null;
  }
  pendingDOMOperations.clear();

  Object.values(activeObservers).forEach((observerArray) => {
    if (Array.isArray(observerArray)) {
      observerArray.forEach((observer) => {
        try {
          observer.disconnect();
        } catch (e) { }
      });
    }
  });

  Object.keys(activeObservers).forEach((key) => {
    delete activeObservers[key];
  });
}

function handleVisibilityChange() {
  if (document.hidden) {
    cleanupPerformanceOptimizations();
  } else {
    setupEventDelegation();
  }
}

function handlePageUnload() {
  cleanupPerformanceOptimizations();

  document.removeEventListener("visibilitychange", handleVisibilityChange);
  window.removeEventListener("beforeunload", handlePageUnload);
  window.removeEventListener("pagehide", handlePageUnload);
}

document.addEventListener("visibilitychange", handleVisibilityChange, { passive: true });
window.addEventListener("beforeunload", handlePageUnload, { passive: true });
window.addEventListener("pagehide", handlePageUnload, { passive: true });

optimizedSetTimeout(() => { }, 30000);
