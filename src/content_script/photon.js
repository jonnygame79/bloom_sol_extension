const activeObservers = {};
const platform = "photon";

function waitForRedirect(poolId) {
  return new Promise((resolve) => {
    const handleMessage = (message) => {
      if (message?.type === "LOCATION_CAPTURED") {
        const { location, poolId: receivedPoolId } = message;
        if (receivedPoolId === poolId) {
          chrome.runtime.onMessage.removeListener(handleMessage);
          resolve(location);
        }
      }
    };

    chrome.runtime.onMessage.addListener(handleMessage);
  });
}

async function getPoolId() {
  const urlParts = window.location.href.split("/lp/");
  let poolId = "";
  if (urlParts.length > 1) {
    poolId = urlParts[1].split("?")[0];
  }
  if (!poolId) return showToast("Pool ID not found!");
  return poolId;
}

async function getTokenMint() {
  const tokenMint = document
    .querySelector(".js-copy-to-clipboard:not(.p-show__bar__copy)")
    ?.getAttribute("data-address");
  if (!tokenMint) return showToast("Token mint not found!");
  return tokenMint;
}

// LISTENER

let currentPage, quickBuyAmount, memescopeButtonsEnabled, tabId;
chrome.runtime.onMessage.addListener(async function (request) {
  tabId = request.tabId;
  if (request.message === "txUpdate") {
    return showSwapToast(request);
  }
  if (request.shouldWarnAboutUpdate) {
    showToast(
      "A new version of the Bloom Extension is available! Check out how to install it <a href='https://docs.bloombot.app/extension/setup/download-chrome/.zip-file' target='_blank' style='text-decoration: underline; color: #EEA7ED;'>here</a>",
      "top-center"
    );
  }
  const sitePreferences =
    (await chrome.storage.local.get(`bloom.sitePreferences`))?.[
    `bloom.sitePreferences`
    ] || {};
  removeBloomQuickPanels();
  if (sitePreferences[platform] === false) return;
  quickBuyAmount =
    (await chrome.storage.local.get("bloom.quickBuyAmount"))?.[
    "bloom.quickBuyAmount"
    ] || 0.5;
  if (request.event !== "onActivated") {
    if (activeObservers["search"]) {
      activeObservers["search"].forEach((observer) => observer.disconnect());
    }
    handleSearch();
  }
  if (request.message === "photon-memescope") {
    memescopeButtonsEnabled =
      (await chrome.storage.local.get("bloom.memescopeButtons"))?.[
      "bloom.memescopeButtons"
      ] ?? true;
    const token = await getBloomToken();
    if (!token && request.event === "onCompleted") {
      showToast(
        "Log in to the Bloom extension to enhance your experience!",
        "top-center"
      );
    }
    const observers = activeObservers["memescope"] || [];
    observers.forEach((observer) => observer.disconnect());
    currentPage = request.message;
    handleMemescope();
  } else if (request.message === "photon-token") {
    const token = await getBloomToken();
    if (!token && request.event === "onCompleted") {
      showToast(
        "Log in to the Bloom extension to enhance your experience!",
        "top-center"
      );
    }
    const observers = activeObservers["token"] || [];
    observers.forEach((observer) => observer.disconnect());
    currentPage = request.message;
    handleToken();
    addBloomQuickPanel(getPoolId, getTokenMint, tabId);
  } else if (
    request.message === "photon-discover" ||
    request.message === "photon-trending"
  ) {
    const token = await getBloomToken();
    if (!token && request.event === "onCompleted") {
      showToast(
        "Log in to the Bloom extension to enhance your experience!",
        "top-center"
      );
    }
    const observers = activeObservers["discover-trending"] || [];
    observers.forEach((observer) => observer.disconnect());
    currentPage = request.message;
    handleDiscoverTrending();
  } else if (request.message === "quickBuyAmount") {
    if (
      currentPage === "photon-trending" ||
      currentPage === "photon-discover"
    ) {
      const container = await findTokenContainer();
      const cards = Array.from(container.querySelectorAll("a[href*='/lp/']"));
      cards.forEach((card) => addDiscoverTrendingBuyButton(card));
    } else if (currentPage === "photon-memescope") {
      const cards = Array.from(document.querySelectorAll("a[href*='/lp/']"));
      cards.forEach((card) => {
        if (memescopeButtonsEnabled) {
          addMemescopeButtons(card.parentElement, true);
        }
      });
    }
  } else if (request.message === "reset" && currentPage === "photon-token") {
    addBloomQuickPanel(getPoolId, getTokenMint, tabId);
  }
});

// FINDERS

async function findTokenContainer(isMemescope = false, timeout = 5000) {
  for (let i = 0; i < timeout / 500; i++) {
    const lpLinks = Array.from(document.querySelectorAll('a[href*="/lp/"]'));
    if (lpLinks.length > 0) {
      if (isMemescope) {
        const containers = Array.from(
          new Set(lpLinks.map((n) => n.parentElement.parentElement))
        ).filter((n) => !n.classList.contains("js-watching-list") && n.firstChild.classList.length > 1);
        if (containers.length) return containers;
      } else {
        const containers = Array.from(
          new Set(lpLinks.map((n) => n.parentElement.parentElement))
        ).filter((n) => !n.classList.contains("js-watching-list") && n.firstChild.classList.length > 1);
        if (containers.length) return containers[0].firstChild;
      }
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  return null;
}

async function findTopBar(timeout = 5000) {
  for (let i = 0; i < timeout / 500; i++) {
    const topBar = document.querySelector(".p-show__bar__row");
    if (topBar) {
      const lastDiv = topBar.querySelector(".l-col-md-auto:last-of-type");
      if (lastDiv) return lastDiv;
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  return null;
}

async function findBuySellContainer(timeout = 5000) {
  for (let i = 0; i < timeout / 500; i++) {
    const container = document.querySelector("div.js-show__trade-tabs");
    if (container) return container;
    await new Promise((r) => setTimeout(r, 500));
  }
  return null;
}

// HANDLERS

async function handleDiscoverTrending() {
  const container = await findTokenContainer();
  quickBuyAmount =
    (await chrome.storage.local.get("bloom.quickBuyAmount"))?.[
    "bloom.quickBuyAmount"
    ] || 0.5;
  if (container) {
    const cards = Array.from(container.querySelectorAll("a[href*='/lp/']"));
    cards.forEach((card) => addDiscoverTrendingBuyButton(card));
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        mutation.addedNodes.forEach((node) => {
          if (
            node.nodeName &&
            node.nodeName.toLowerCase() === "a" &&
            node.href.includes("/lp/")
          ) {
            addDiscoverTrendingBuyButton(node);
          } else if (
            node.nodeName &&
            node.nodeName.toLowerCase() === "div" &&
            node.classList.contains("c-grid-table__td")
          ) {
            const card = node.closest('a[href*="/lp/"]');
            if (card) {
              addDiscoverTrendingBuyButton(card);
            }
          }
        });
      });
    });

    observer.observe(container, { childList: true, subtree: true });
    activeObservers["discover-trending"]
      ? activeObservers["discover-trending"].push(observer)
      : (activeObservers["discover-trending"] = [observer]);

    const containerParent = container.parentElement;
    if (containerParent) {
      const parentObserver = new MutationObserver(() => {
        observer.disconnect();
        parentObserver.disconnect();
        return handleDiscoverTrending();
      });
      parentObserver.observe(containerParent, { childList: true });
      activeObservers["discover-trending"]
        ? activeObservers["discover-trending"].push(parentObserver)
        : (activeObservers["discover-trending"] = [parentObserver]);
    }
  }
}

async function handleMemescopeContainer(container, idx) {
  quickBuyAmount =
    (await chrome.storage.local.get("bloom.quickBuyAmount"))?.[
    "bloom.quickBuyAmount"
    ] || 0.5;
  const cards = Array.from(container.querySelectorAll("a[href*='/lp/']")).map(
    (n) => n.parentElement
  );
  cards.forEach((card) => {
    if (memescopeButtonsEnabled) {
      addMemescopeButtons(card);
    }
  });
  const observer = new MutationObserver((mutations) => {
    mutations.forEach((mutation) => {
      mutation.addedNodes.forEach((node) => {
        if (node.nodeName && node.nodeName.toLowerCase() === "div") {
          const lpLink = node.querySelector("a[href*='/lp/']");
          if (lpLink) {
            if (memescopeButtonsEnabled) {
              addMemescopeButtons(node);
            }
          }
        }

        if (node.nodeName && node.nodeName.toLowerCase() === "span") {
          const isMigrating = node.textContent === "Migrating...";
          if (isMigrating) {
            const card = mutation.target?.offsetParent?.offsetParent;
            if (card) {
              if (memescopeButtonsEnabled) {
                addMemescopeButtons(card, true);
              }
            }
          }
        }
      });
    });
  });

  observer.observe(container, { childList: true, subtree: true });
  activeObservers["memescope"]
    ? activeObservers["memescope"].push(observer)
    : (activeObservers["memescope"] = [observer]);

  const containerParent = container.parentElement;
  if (containerParent) {
    const parentObserver = new MutationObserver(() => {
      observer.disconnect();
      parentObserver.disconnect();
      return handleMemescope(idx);
    });

    parentObserver.observe(containerParent, { childList: true });
    activeObservers["memescope"]
      ? activeObservers["memescope"].push(parentObserver)
      : (activeObservers["memescope"] = [parentObserver]);
  }
}

async function handleMemescope(idx) {
  const containers = await findTokenContainer(true);
  if (idx && containers[idx]) {
    handleMemescopeContainer(containers[idx], idx);
  } else {
    containers.forEach((container, idx) =>
      handleMemescopeContainer(container, idx)
    );
  }
  handleMemescopeToggle();
}

async function handleMemescopeToggle() {
  const existingBloomToggle = document.querySelector(
    ".bloom-toggle-memescope-container"
  );
  if (existingBloomToggle) return;
  const walletDropdown = document.querySelector("div.c-dropdown.c-wdd");
  if (!walletDropdown) return;
  const parent = walletDropdown.parentElement;
  if (!parent) return;
  const bloomToggle = parent.cloneNode(false);
  bloomToggle.classList.add("bloom-toggle-memescope-container");
  const toggleButton = document.createElement("button");
  toggleButton.innerHTML = `${memescopeButtonsEnabled ? "Disable" : "Enable"
    } Memescope Buttons`;
  toggleButton.style.border = "1px solid #EEA7ED";
  toggleButton.style.borderRadius = "5px";
  toggleButton.style.backgroundColor = "transparent";
  toggleButton.style.color = "#EEA7ED";
  toggleButton.style.padding = "0 10px";
  toggleButton.style.height = "32px";
  toggleButton.style.cursor = "pointer";
  toggleButton.classList.add("bloom-toggle-memescope-btn");
  toggleButton.onclick = () => {
    memescopeButtonsEnabled = !memescopeButtonsEnabled;
    chrome.storage.local.set({
      "bloom.memescopeButtons": memescopeButtonsEnabled,
    });
    toggleButton.innerHTML = `${memescopeButtonsEnabled ? "Disable" : "Enable"
      } Memescope Buttons`;
    if (memescopeButtonsEnabled) {
      const cards = Array.from(document.querySelectorAll("a[href*='/lp/']"));
      cards.forEach((card) => addMemescopeButtons(card.parentElement, true));
    } else {
      const memescopeButtons = document.querySelectorAll(
        "button.bloom-buy-qt-btn, button.bloom-snipe-qt-btn"
      );
      memescopeButtons.forEach((button) => button.remove());
    }
  };
  bloomToggle.appendChild(toggleButton);
  parent.insertAdjacentElement("afterend", bloomToggle);
}

async function handleSearch() {
  const observer = new MutationObserver((mutations) => {

    mutations.forEach((mutation) => {
      mutation.addedNodes.forEach((node) => {
        if (node.nodeName && node.nodeName.toLowerCase() === "div") {
          const cards = Array.from(node.querySelectorAll("a[href*='/lp/']"));
          if (cards.length) {
            const searchDiv = document.querySelector('div[data-card-list="search"]')
            if (!searchDiv) return;
            cards.forEach((card) => {
              if (searchDiv.contains(card)) {
                addSearchTokenButton(card);
              }
            });
          }
        }
      });
    });
  });
  observer.observe(document.body, { childList: true, subtree: true });
  activeObservers["search"]
    ? activeObservers["search"].push(observer)
    : (activeObservers["search"] = [observer]);
}

async function handleToken() {
  try {
    const topBar = await findTopBar();
    const buySellContainer = await findBuySellContainer();
    if (!topBar || !buySellContainer) return;
    let currentMigrating = document.querySelector("div.p-show__migration");
    addTokenButtons(currentMigrating);
    if (buySellContainer) {
      const observer = new MutationObserver((mutations) => {
        if (
          mutations.every(
            (m) =>
              m.target.nodeName && m.target.nodeName.toLowerCase() === "span"
          )
        )
          return;
        const migrating = document.querySelector("div.p-show__migration");
        if (Boolean(migrating) !== Boolean(currentMigrating)) {
          currentMigrating = migrating;
          addTokenButtons(currentMigrating);
        }
      });

      observer.observe(buySellContainer, { childList: true, subtree: true });
      activeObservers["token"]
        ? activeObservers["token"].push(observer)
        : (activeObservers["token"] = [observer]);
    }
  } catch (error) {
    console.error("Failed to add Token buttons:", error);
  }
}

// INJECTORS

function addSearchTokenButton(card) {
  const previousBuyButton = document.querySelector(".bloom-buy-qt-btn");
  if (previousBuyButton) previousBuyButton.remove();

  const bloomButton = document.createElement("button");
  bloomButton.innerHTML = `🌸 ${quickBuyAmount}`;
  bloomButton.classList.add("bloom-search-qt-btn", "c-btn", "c-btn--lt");
  bloomButton.style.height = "32px";
  bloomButton.style.padding = "0 10px";
  bloomButton.style.marginLeft = "12px";
  bloomButton.style.zIndex = "1001";

  bloomButton.onclick = async function (event) {
    event.preventDefault();
    event.stopPropagation();

    let poolId = "";
    const urlParts = card.href.split("/lp/");
    if (urlParts.length > 1) {
      poolId = urlParts[1].split("?")[0];
    }
    if (!poolId) {
      return showToast("Pool ID not found in URL");
    }

    const token = await getBloomToken();
    if (!token) {
      return chrome.runtime.sendMessage({
        message: "openTab",
        url: `https://t.me/BloomSolana_bot?start=ref_QT_ca_${poolId}`,
      });
    }

    let submitted = false;
    let availableRegions = ["EU1", "US1"];
    let chosenRegion =
      (await chrome.storage.local.get("bloom.activeRegion"))?.[
      "bloom.activeRegion"
      ] || "EU1";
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

  card.nextElementSibling?.firstElementChild?.nextElementSibling?.firstElementChild?.firstElementChild?.appendChild(bloomButton);
}

function addTokenButtons(migrationContainer) {
  const previousSnipingButton = document.querySelector(".bloom-snipe-qt-btn");
  const previousBuyButton = document.querySelector(".bloom-buy-qt-btn");

  if (previousSnipingButton) {
    previousSnipingButton.remove();
  }
  if (previousBuyButton) {
    previousBuyButton.remove();
  }

  if (migrationContainer) {
    addTokenSnipeButton(migrationContainer);
  }

  addTokenTopBarButton();
  addTokenBuyButton();
  addTokenSellButton();
  addTokenLimitBuyButton();
  addTokenLimitSellButton();
}

function addTokenSnipeButton(migrationContainer) {
  const previousSnipeButton = document.querySelector(".bloom-snipe-qt-btn");
  if (previousSnipeButton) previousSnipeButton.remove();

  const migrationText = migrationContainer.querySelector("h2");
  if (!migrationText) return;

  const tokenMint = document
    .querySelector(".js-copy-to-clipboard:not(.p-show__bar__copy)")
    ?.getAttribute("data-address");
  if (!tokenMint) return;

  const bloomButton = document.createElement("button");
  bloomButton.innerHTML = "🌸 Snipe with Bloom";
  bloomButton.type = "button";
  bloomButton.classList.add("bloom-snipe-qt-btn", "c-btn", "c-btn--lt");
  bloomButton.style.height = "32px";
  bloomButton.style.padding = "0 10px";
  bloomButton.style.marginBottom = "12px";

  bloomButton.onclick = async function () {
    const token = await getBloomToken();
    if (!token) {
      return chrome.runtime.sendMessage({
        message: "openTab",
        url: `https://t.me/BloomSolana_bot?start=ref_QT_sniper_${tokenMint}`,
      });
    }

    let submitted = false;
    let availableRegions = ["EU1", "US1"];
    let chosenRegion =
      (await chrome.storage.local.get("bloom.activeRegion"))?.[
      "bloom.activeRegion"
      ] || "EU1";
    while (!submitted && availableRegions.length) {
      const order = await interactWithBloom(
        chosenRegion,
        tokenMint,
        "snipe",
        token
      );
      if (order?.status === "success") {
        showToast("Successfully created sniping task!");
        submitted = true;
      } else if (order?.status === "timeout") {
        showToast("Error sending request, switched region to next available!");
        availableRegions.splice(availableRegions.indexOf(chosenRegion), 1);
        chosenRegion = availableRegions[0];
        await chrome.storage.local.set({ "bloom.activeRegion": chosenRegion });
        break;
      } else if (order?.error === "maintenance") {
        showToast(
          "Region is undergoing maintenance, automatically retrying on next available region!"
        );
        availableRegions.splice(availableRegions.indexOf(chosenRegion), 1);
        chosenRegion = availableRegions[0];
        await chrome.storage.local.set({ "bloom.activeRegion": chosenRegion });
      } else {
        showToast("Failed to create sniping task!");
        break;
      }
    }
  };

  insertBefore(migrationText, bloomButton);
}

function addTokenTopBarButton() {
  const previousTopBarButton = document.querySelector(".bloom-top-qt-btn");
  if (previousTopBarButton) return;

  const topBar = document.querySelector(".p-show__bar__row");
  if (!topBar) return;
  const lastDiv = topBar.querySelector(".l-col-md-auto:last-of-type");
  if (!lastDiv) return;

  const bloomButton = document.createElement("button");
  bloomButton.innerHTML = "🌸 Trade on Bloom";
  bloomButton.type = "button";
  bloomButton.classList.add("bloom-top-qt-btn", "c-btn", "c-btn--lt");
  bloomButton.style.height = "32px";
  bloomButton.style.padding = "0 10px";

  bloomButton.onclick = function () {
    const urlParts = window.location.href.split("/lp/");
    let poolId = "";
    if (urlParts.length > 1) {
      poolId = urlParts[1].split("?")[0];
    }

    chrome.runtime.sendMessage({
      message: "openTab",
      url: "https://t.me/BloomSolana_bot?start=ref_QT_ca_" + poolId,
    });
  };

  insertAfter(lastDiv, bloomButton);
}

function addTokenBuyButton() {
  const previousBuyButton = document.querySelector(".bloom-buy-qt-btn");
  if (previousBuyButton) previousBuyButton.remove();

  const photonBuyButtons = document.querySelectorAll(
    "button.js-buy-btn.js-show__trade-form__submit"
  );
  if (photonBuyButtons.length === 0) return;

  photonBuyButtons.forEach((photonBuyButton) => {
    const bloomButton = photonBuyButton.cloneNode(true);
    const firstDiv = bloomButton.querySelector("div");
    if (!firstDiv) return;
    firstDiv.textContent = "🌸";
    firstDiv.classList.remove("c-icon--flash");
    firstDiv.style.paddingTop = "2px";
    firstDiv.style.backgroundColor = "transparent";
    bloomButton.innerHTML = bloomButton.innerHTML.replace(
      "Quick Buy",
      "Bloom Buy"
    );
    bloomButton.classList.add("bloom-buy-qt-btn", "c-btn", "c-btn--lt");
    bloomButton.onclick = async function (event) {
      event.preventDefault();
      event.stopPropagation();

      const urlParts = window.location.href.split("/lp/");
      let poolId = "";
      if (urlParts.length > 1) {
        poolId = urlParts[1].split("?")[0];
      }
      if (!poolId) return showToast("Failed to get pool ID!");

      const token = await getBloomToken();
      if (!token) {
        return chrome.runtime.sendMessage({
          message: "openTab",
          url: `https://t.me/BloomSolana_bot?start=ref_QT_ca_${poolId}`,
        });
      }

      const amount = bloomButton.querySelector(
        ".js-buy-btn__amount"
      )?.textContent;
      if (!amount) {
        return showToast("Please enter a valid amount!");
      }

      let submitted = false;
      let availableRegions = ["EU1", "US1"];
      let chosenRegion =
        (await chrome.storage.local.get("bloom.activeRegion"))?.[
        "bloom.activeRegion"
        ] || "EU1";
      while (!submitted && availableRegions.length) {
        const swapPayload = {
          selectedRegion: chosenRegion,
          address: poolId,
          authToken: token,
          amount: amount,
          side: "Buy",
        };
        const order = await executeSwap(swapPayload, tabId);
        if (order?.success) {
          submitted = true;
        } else if (order?.error === "timeout") {
          showSwapToast({ status: 4, side: "Buy" });
          availableRegions.splice(availableRegions.indexOf(chosenRegion), 1);
          chosenRegion = availableRegions[0];
          await chrome.storage.local.set({
            "bloom.activeRegion": chosenRegion,
          });
          break;
        } else if (order?.error === "maintenance") {
          showSwapToast({ status: 4, side: "Buy" });
          availableRegions.splice(availableRegions.indexOf(chosenRegion), 1);
          chosenRegion = availableRegions[0];
          await chrome.storage.local.set({
            "bloom.activeRegion": chosenRegion,
          });
        } else {
          showSwapToast({ status: 4, side: "Buy" });
          break;
        }
      }
    };
    insertAfter(photonBuyButton, bloomButton);
  });
}

function addTokenLimitBuyButton() {
  const previousLimitBuyButton = document.querySelector(
    ".bloom-limit-buy-qt-btn"
  );
  if (previousLimitBuyButton) previousLimitBuyButton.remove();

  const photonLimitBuyButtons = document.querySelectorAll(
    "button.js-show__buy-order__submit"
  );
  if (photonLimitBuyButtons.length === 0) return;

  photonLimitBuyButtons.forEach((photonLimitBuyButton) => {
    const bloomButton = photonLimitBuyButton.cloneNode(true);
    bloomButton.textContent = "🌸 Create Order";
    bloomButton.classList.add("bloom-limit-buy-qt-btn", "c-btn", "c-btn--lt");
    bloomButton.onclick = async function (event) {
      event.preventDefault();
      event.stopPropagation();

      const tokenMint = document
        .querySelector(".js-copy-to-clipboard:not(.p-show__bar__copy)")
        ?.getAttribute("data-address");
      if (!tokenMint) return showToast("Failed to get token mint!");

      const limitSettings =
        (await chrome.storage.local.get("bloom.limitSettings"))?.[
        "bloom.limitSettings"
        ] || {};
      if (!Object.keys(limitSettings).length) {
        return showToast("Please set up limit settings first!");
      }

      const token = await getBloomToken();
      if (!token) {
        return chrome.runtime.sendMessage({
          message: "openTab",
          url: `https://t.me/BloomSolana_bot?start=ref_QT_ca_${poolId}`,
        });
      }

      let solAmount = null;
      const formField = document.querySelector(
        ".c-w-form__amount__field.is-selected"
      );
      if (!formField) {
        const selectedAmtBtn = document.querySelector(
          ".js-price-form__btn.is-selected"
        );
        if (!selectedAmtBtn)
          return showToast("Please enter a valid SOL amount!");
        solAmount = selectedAmtBtn.getAttribute("data-value");
      } else {
        const input = formField.querySelector("input");
        if (!input) return showToast("Please enter a valid SOL amount!");
        solAmount = input.value;
      }
      if (!solAmount || isNaN(parseFloat(solAmount)))
        return showToast("Please enter a valid SOL amount!");

      const currentMcap = document
        .querySelector('.p-show__widget__td__value[data-cable-val="mktCapVal"]')
        ?.getAttribute("data-value");
      if (!currentMcap) return showToast("Failed to get current market cap!");

      const targetType = "MarketCap";
      let targetValue = null;
      const dropdown = document.querySelector(
        'div[data-tab-id="dip"][data-tabs-group="buy_widget"] div[data-select-id]'
      );
      if (!dropdown) return showToast("Failed to get target type!");
      const dropdownId = dropdown.getAttribute("data-select-id");
      if (dropdownId === "perc") {
        const percentageInput = document.querySelector(
          'input.js-show__buy-order__input[data-line-id="dip"][name="percentage"]'
        );
        if (!percentageInput) return showToast("Failed to get target value!");
        const percentage = percentageInput.value;
        if (!percentage || isNaN(parseFloat(percentage)))
          return showToast("Please enter a valid percentage!");
        targetValue = currentMcap * (1 - parseFloat(percentage) / 100);
      } else if (dropdownId === "usd") {
        const targetValueInput = document.querySelector(
          'input.js-w-form__price-trigger__field[data-line-id="dip"][name="usd"]'
        );
        if (!targetValueInput) return showToast("Failed to get target value!");
        targetValue = targetValueInput.value;
        if (!targetValue || isNaN(parseFloat(targetValue)))
          return showToast("Please enter a valid target value!");
      } else {
        return showToast("Unsupported target type!");
      }

      const additionalPayload = {
        values: {
          "limit-tip": limitSettings.limitBuyTip,
          "limit-slippage": limitSettings.limitBuySlippage,
          "target-type": targetType,
          "target-value": targetValue,
          "anti-mev": limitSettings.limitBuyAntiMev,
          "limit-priority-fee": limitSettings.limitBuyPriorityFee,
          "allow-high-impact": limitSettings.allowHighImpact ?? false,
        },
      };

      let submitted = false;
      let availableRegions = ["EU1", "US1"];
      let chosenRegion =
        (await chrome.storage.local.get("bloom.activeRegion"))?.[
        "bloom.activeRegion"
        ] || "EU1";
      while (!submitted && availableRegions.length) {
        const order = await interactWithBloom(
          chosenRegion,
          tokenMint,
          "limit",
          token,
          solAmount,
          "buy",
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
          showToast(
            "Region is undergoing maintenance, automatically retrying on next available region!"
          );
          availableRegions.splice(availableRegions.indexOf(chosenRegion), 1);
          chosenRegion = availableRegions[0];
          await chrome.storage.local.set({
            "bloom.activeRegion": chosenRegion,
          });
        } else {
          showToast("Failed placing order!");
          break;
        }
      }
    };
    insertAfter(photonLimitBuyButton, bloomButton);
  });
}

function addTokenLimitSellButton() {
  const previousLimitSellButton = document.querySelector(
    ".bloom-limit-sell-qt-btn"
  );
  if (previousLimitSellButton) previousLimitSellButton.remove();

  const photonLimitSellButtons = document.querySelectorAll(
    "button.js-show__sell-order__submit"
  );
  if (photonLimitSellButtons.length === 0) return;

  photonLimitSellButtons.forEach((photonLimitSellButton) => {
    const bloomButton = photonLimitSellButton.cloneNode(true);
    bloomButton.textContent = "🌸 Create Order";
    bloomButton.classList.add("bloom-limit-sell-qt-btn", "c-btn", "c-btn--lt");
    bloomButton.onclick = async function (event) {
      event.preventDefault();
      event.stopPropagation();

      const tokenMint = document
        .querySelector(".js-copy-to-clipboard:not(.p-show__bar__copy)")
        ?.getAttribute("data-address");
      if (!tokenMint) return showToast("Failed to get token mint!");

      const limitSettings =
        (await chrome.storage.local.get("bloom.limitSettings"))?.[
        "bloom.limitSettings"
        ] || {};
      if (!Object.keys(limitSettings).length) {
        return showToast("Please set up limit settings first!");
      }

      const token = await getBloomToken();
      if (!token) {
        return chrome.runtime.sendMessage({
          message: "openTab",
          url: `https://t.me/BloomSolana_bot?start=ref_QT_ca_${poolId}`,
        });
      }

      const selectedTab = document.querySelector(
        'div.js-w-form__price-trigger.is-selected[data-tabs-group="sell_order"]'
      );
      if (!selectedTab) return showToast("Failed to get selected tab!");

      const amountInput = selectedTab.querySelector(
        'input.js-show__sell-order__input[name="amount"]'
      );
      if (!amountInput) return showToast("Failed to get amount input!");
      const amount = amountInput.value;
      if (!amount || isNaN(parseFloat(amount)))
        return showToast("Please enter a valid amount!");

      const currentMcap = document
        .querySelector('.p-show__widget__td__value[data-cable-val="mktCapVal"]')
        ?.getAttribute("data-value");
      if (!currentMcap) return showToast("Failed to get current market cap!");

      const targetType = "MarketCap";
      let targetValue = null;
      const dropdown = selectedTab.querySelector("div[data-select-id]");
      if (!dropdown) return showToast("Failed to get target type!");
      const dropdownId = dropdown.getAttribute("data-select-id");
      const orderType = selectedTab.getAttribute("data-tab-id");
      if (dropdownId === "perc") {
        const percentageInput = selectedTab.querySelector(
          `input.js-w-form__price-trigger__field[data-line-id=${orderType}][name="percentage"]`
        );
        if (!percentageInput) return showToast("Failed to get target value!");
        const percentage = percentageInput.value;
        if (!percentage || isNaN(parseFloat(percentage)))
          return showToast("Please enter a valid percentage!");
        if (orderType === "stop_loss") {
          targetValue = currentMcap * (1 - parseFloat(percentage) / 100);
          if (parseInt(targetValue) > parseInt(currentMcap)) {
            return showToast(
              "Stop loss target cannot be greater than current market cap!"
            );
          }
        } else {
          targetValue = currentMcap * (1 + parseFloat(percentage) / 100);
          if (parseInt(targetValue) < parseInt(currentMcap)) {
            return showToast(
              "Take profit target cannot be less than current market cap!"
            );
          }
        }
      } else if (dropdownId === "usd") {
        const targetValueInput = selectedTab.querySelector(
          `input.js-w-form__price-trigger__field[data-line-id=${orderType}][name="usd"]`
        );
        if (!targetValueInput) return showToast("Failed to get target value!");
        targetValue = targetValueInput.value;
        if (!targetValue || isNaN(parseFloat(targetValue)))
          return showToast("Please enter a valid target value!");
        if (orderType === "stop_loss") {
          if (parseInt(targetValue) > parseInt(currentMcap)) {
            return showToast(
              "Stop loss target cannot be greater than current market cap!"
            );
          }
        } else {
          if (parseInt(targetValue) < parseInt(currentMcap)) {
            return showToast(
              "Take profit target cannot be less than current market cap!"
            );
          }
        }
      }

      const additionalPayload = {
        values: {
          "limit-tip": limitSettings.limitSellTip,
          "limit-slippage": limitSettings.limitSellSlippage,
          "target-type": targetType,
          "target-value": targetValue,
          "anti-mev": limitSettings.limitSellAntiMev,
          "limit-priority-fee": limitSettings.limitSellPriorityFee,
          "allow-high-impact": limitSettings.allowHighImpact ?? false,
        },
      };

      let submitted = false;
      let availableRegions = ["EU1", "US1"];
      let chosenRegion =
        (await chrome.storage.local.get("bloom.activeRegion"))?.[
        "bloom.activeRegion"
        ] || "EU1";
      while (!submitted && availableRegions.length) {
        const order = await interactWithBloom(
          chosenRegion,
          tokenMint,
          "limit",
          token,
          amount,
          "sell",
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
          showToast(
            "Region is undergoing maintenance, automatically retrying on next available region!"
          );
          availableRegions.splice(availableRegions.indexOf(chosenRegion), 1);
          chosenRegion = availableRegions[0];
          await chrome.storage.local.set({
            "bloom.activeRegion": chosenRegion,
          });
        } else {
          showToast("Failed placing order!");
          break;
        }
      }
    };
    insertAfter(photonLimitSellButton, bloomButton);
  });
}

function addTokenSellButton() {
  const previousSellButton = document.querySelector(".bloom-sell-qt-btn");
  if (previousSellButton) return;

  const photonSellButtons = document.querySelectorAll(
    "button.js-sell-btn.js-show__trade-form__submit"
  );
  if (photonSellButtons.length === 0) return;

  photonSellButtons.forEach((photonSellButton) => {
    const container = photonSellButton.closest(".js-show__trade-form");
    if (!container) return;

    const pctButtons = container.querySelectorAll(".js-price-form__btn");
    if (pctButtons.length === 0) return;
    const pctInput = container.querySelector(".js-price-form__input");
    if (!pctInput) return;

    const bloomButton = photonSellButton.cloneNode(true);
    bloomButton.textContent = "🌸 Bloom Sell";
    bloomButton.classList.add("bloom-sell-qt-btn", "c-btn", "c-btn--lt");
    bloomButton.onclick = async function (event) {
      event.preventDefault();
      event.stopPropagation();

      const urlParts = window.location.href.split("/lp/");
      let poolId = "";
      if (urlParts.length > 1) {
        poolId = urlParts[1].split("?")[0];
      }
      if (!poolId) return showToast("Failed to get pool ID!");

      const token = await getBloomToken();
      if (!token) {
        return chrome.runtime.sendMessage({
          message: "openTab",
          url: `https://t.me/BloomSolana_bot?start=ref_QT_ca_${poolId}`,
        });
      }

      let selectedPct = container
        .querySelector(".js-price-form__btn.is-selected")
        ?.getAttribute("data-value");
      if (!selectedPct) {
        selectedPct = Array.from(
          container.querySelectorAll(
            '.js-price-form__input[data-type="percent"]'
          )
        ).find((n) => n.value)?.value;
        if (!selectedPct || isNaN(parseFloat(selectedPct))) {
          return showToast("Please select a valid percentage!");
        }
      }

      let submitted = false;
      let availableRegions = ["EU1", "US1"];
      let chosenRegion =
        (await chrome.storage.local.get("bloom.activeRegion"))?.[
        "bloom.activeRegion"
        ] || "EU1";
      while (!submitted && availableRegions.length) {
        const swapPayload = {
          selectedRegion: chosenRegion,
          address: poolId,
          authToken: token,
          amount: selectedPct,
          side: "Sell",
        };
        const order = await executeSwap(swapPayload, tabId);
        if (order?.success) {
          submitted = true;
        } else if (order?.error === "timeout") {
          showSwapToast({ status: 4, side: "Sell" });
          availableRegions.splice(availableRegions.indexOf(chosenRegion), 1);
          chosenRegion = availableRegions[0];
          await chrome.storage.local.set({
            "bloom.activeRegion": chosenRegion,
          });
          break;
        } else {
          showSwapToast({ status: 4, side: "Sell" });
          break;
        }
      }
    };

    pctButtons.forEach((pctButton) => {
      const observer = new MutationObserver((mutations) => {
        mutations.forEach((mutation) => {
          if (mutation.target?.classList?.contains("is-selected")) {
            const selectedPct = mutation.target?.getAttribute("data-value");
            if (selectedPct) {
              bloomButton.textContent = `🌸 Bloom Sell ${selectedPct}%`;
            }
          }
        });
      });
      observer.observe(pctButton, { attributes: true });
    });

    pctInput.addEventListener("input", () => {
      if (!pctInput.value) {
        bloomButton.textContent = "🌸 Bloom Sell";
      } else {
        bloomButton.textContent = `🌸 Bloom Sell ${pctInput.value}%`;
      }
    });

    insertAfter(photonSellButton, bloomButton);
  });
}

function addMemescopeButtons(card, reload = false) {
  try {
    const isMigrating = Array.from(card.querySelectorAll("span")).some(
      (span) => span.textContent === "Migrating..."
    );
    const existingBuyButton = card.querySelector(".bloom-buy-qt-btn");
    const existingSnipeButton = card.querySelector(".bloom-snipe-qt-btn");

    if (existingBuyButton || existingSnipeButton) {
      if (reload && existingBuyButton) {
        existingBuyButton.remove();
      } else if (reload && existingSnipeButton) {
        existingSnipeButton.remove();
      } else if (isMigrating && existingBuyButton) {
        existingBuyButton.remove();
      } else if (!isMigrating && existingSnipeButton) {
        existingSnipeButton.remove();
      } else {
        return;
      }
    }

    const tokenMint = card
      .querySelector(".js-copy-to-clipboard")
      ?.getAttribute("data-address");
    if (!tokenMint) return;

    const poolUrl = card.querySelector("a[href*='/lp/']")?.href;
    if (!poolUrl) return;
    const poolId = poolUrl.split("lp/")[1].split("?")[0];
    if (!poolId) return;

    let actionArea = card.querySelector("button:not([aria-haspopup])");
    if (isMigrating) {
      actionArea = Array.from(card.querySelectorAll("span")).find(
        (span) => span.textContent === "Migrating..."
      );
    }
    if (!actionArea) return;

    if (isMigrating) {
      addMemescopeSnipingButton(actionArea, tokenMint);
    } else {
      addMemescopeBuyButton(actionArea, poolId, quickBuyAmount);
    }
  } catch (error) {
    console.error("Failed to add Bloom button:", error);
  }
}

function addMemescopeSnipingButton(actionArea, tokenMint) {
  const buttonText = "🌸 Snipe";

  const bloomButton = document.createElement("button");
  bloomButton.innerHTML = buttonText;
  bloomButton.type = "button";
  bloomButton.classList.add(
    "bloom-snipe-qt-btn",
    "c-btn",
    "c-btn--lt",
    "u-px-xs"
  );
  bloomButton.style.bottom = "3px";
  bloomButton.style.right = "6px";
  bloomButton.style.position = "relative";
  bloomButton.style.zIndex = 998;
  bloomButton.onclick = async function (event) {
    event.preventDefault();
    event.stopPropagation();

    const token = await getBloomToken();
    if (!token) {
      return chrome.runtime.sendMessage({
        message: "openTab",
        url: `https://t.me/BloomSolana_bot?start=ref_QT_sniper_${tokenMint}`,
      });
    }

    let submitted = false;
    let availableRegions = ["EU1", "US1"];
    let chosenRegion =
      (await chrome.storage.local.get("bloom.activeRegion"))?.[
      "bloom.activeRegion"
      ] || "EU1";
    while (!submitted && availableRegions.length) {
      const order = await interactWithBloom(
        chosenRegion,
        tokenMint,
        "snipe",
        token
      );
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
        showToast(
          "Region is undergoing maintenance, automatically retrying on next available region!"
        );
        availableRegions.splice(availableRegions.indexOf(chosenRegion), 1);
        chosenRegion = availableRegions[0];
        await chrome.storage.local.set({ "bloom.activeRegion": chosenRegion });
      } else {
        showToast("Failed placing order!");
        break;
      }
    }
  };
  insertBefore(actionArea, bloomButton);
}

function addMemescopeBuyButton(actionArea, poolId, quickBuyAmount) {
  const bloomButton = actionArea.cloneNode(true);
  bloomButton.style.bottom = "3px";
  bloomButton.style.right = "6px";
  bloomButton.style.position = "relative";
  bloomButton.style.zIndex = 998;
  bloomButton.classList.add("bloom-buy-qt-btn");

  const firstSpan = bloomButton.querySelector("span");
  if (!firstSpan) return;
  firstSpan.textContent = "🌸";
  firstSpan.classList.remove("c-icon--flash");
  firstSpan.style.backgroundColor = "transparent";
  firstSpan.style.marginRight = "4px";

  const allTextEllipsis = Array.from(
    bloomButton.querySelectorAll("div.text-ellipsis")
  );
  let lastSpan = allTextEllipsis[allTextEllipsis.length - 1];
  if (!lastSpan) {
    lastSpan = document.createElement("span");
    lastSpan.classList.add("text-ellipsis");
    bloomButton.appendChild(lastSpan);
  }

  lastSpan.textContent = `${quickBuyAmount}`;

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
    let chosenRegion =
      (await chrome.storage.local.get("bloom.activeRegion"))?.[
      "bloom.activeRegion"
      ] || "EU1";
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

async function addDiscoverTrendingBuyButton(card) {
  try {
    const existingBuyButton = card.querySelector(".bloom-buy-qt-btn");

    if (existingBuyButton) {
      existingBuyButton.remove();
    }

    const actionArea = card.querySelector("button");
    if (!actionArea) return;

    const poolId = card.href.split("lp/")[1].split("?")[0];
    if (!poolId) return;

    const buttonClass = "bloom-buy-qt-btn";

    const bloomButton = actionArea.cloneNode(true);
    const firstSpan = bloomButton.querySelector("span");
    if (!firstSpan) return;

    firstSpan.textContent = "🌸";
    firstSpan.classList.remove("c-icon--flash");
    firstSpan.style.backgroundColor = "transparent";

    const allTextEllipsis = Array.from(
      bloomButton.querySelectorAll("div.text-ellipsis")
    );
    const lastSpan = allTextEllipsis[allTextEllipsis.length - 1];
    if (!lastSpan) return;

    lastSpan.textContent = `${quickBuyAmount}`;

    bloomButton.type = "button";
    bloomButton.classList.add(buttonClass);
    bloomButton.style.margin = "4px 0px";
    bloomButton.style.zIndex = 1000;
    actionArea.style.marginTop = "-6px";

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
      let chosenRegion =
        (await chrome.storage.local.get("bloom.activeRegion"))?.[
        "bloom.activeRegion"
        ] || "EU1";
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

    insertAfter(actionArea, bloomButton);
  } catch (error) {
    console.error("Failed to add Bloom button:", error);
  }
}
