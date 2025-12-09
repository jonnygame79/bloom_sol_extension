const platform = "gmgn";

function findTokenAnchors(card) {
  const selectors = [
    'a[href*="raydium.io"]',
    'a[href*="pump.fun"]',
    'a[href*="believe.app"]',
    'a[href*="dexscreener.com"]',
    'a[href*="boop.fun"]',
    'a[href*="meteora.ag"]',
    'a[href*="moon.it"]',
    'a[href*="moonshot.com"]',
    'a[href*="bonk.fun"]',
  ];

  return card.querySelectorAll(selectors.join(","));
}

function extractToken(url) {
  try {
    const urlObj = new URL(url);

    if (urlObj.hostname.includes("raydium.io")) {
      return urlObj.searchParams.get("mint");
    } else if (urlObj.hostname.includes("meteora.ag")) {
      return urlObj.hash.split('?')[1];
    }

    const pathSegments = urlObj.pathname.split("/").filter((s) => s);
    return pathSegments[pathSegments.length - 1] || null;
  } catch {
    return null;
  }
}

function getFirstToken(card) {
  const anchor = findTokenAnchors(card)[0];
  return anchor ? extractToken(anchor.href) : null;
}

let currentPage, quickBuyAmount, tabId;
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
  if (request.message === "gmgn-remove") return;
  if (sitePreferences[platform] === false) return;
  quickBuyAmount =
    (await chrome.storage.local.get("bloom.quickBuyAmount"))?.[
    "bloom.quickBuyAmount"
    ] || 0.5;
  if (request.event === "onUpdated")
    await new Promise((r) => setTimeout(r, 1000));
  if (
    request.message !== "gmgn-token" &&
    request.message !== "reset" &&
    request.message !== "quickBuyAmount"
  ) {
    currentPage = "other";
    const tables = await findGmgnTables();
    if (!tables || tables.length === 0) return;
    if (request.message === "gmgn-empty-tab") {
      request.message = tables.length > 1 ? "gmgn-meme" : "gmgn-home";
    }

    if (request.message === "gmgn-home") {
      currentPage = "gmgn-home";
      const container = tables[0];
      if (container) {
        const holder = await findTrendingTableHolder(container);
        if (holder) {
          const rows = Array.from(holder.querySelectorAll(".g-table-row"));
          rows.forEach((r) => addTrendingButtons(r));
        }
        const innerContainer = container.querySelector(
          ".g-table-tbody-virtual-holder-inner"
        );
        if (innerContainer) {
          const observer = new MutationObserver((mutations) => {
            mutations.forEach((mutation) => {
              mutation.addedNodes.forEach((node) => {
                if (node.classList.contains("g-table-row")) {
                  addTrendingButtons(node);
                }
              });
            });
          });
          observer.observe(innerContainer, { childList: true });
        }
      }
    }
    if (request.message === "gmgn-meme") {
      currentPage = "gmgn-meme";
      if (tables && tables.length > 0) {
        const allRows = Array.from(
          document.querySelectorAll("div[data-index]:not([class])")
        );
        allRows.forEach((r) => addMemeButtons(r));
        tables.forEach((table) => {
          const observer = new MutationObserver((m) => {
            const addedRows = Array.from(m)
              .map((m) =>
                Array.from(m.addedNodes).concat(Array.from(m.removedNodes))
              )
              .flat()
              .filter((r) => r.classList?.length === 0);
            if (addedRows.length === 0) {
              const allCurrentRows = Array.from(
                document.querySelectorAll("div[data-index]:not([class])")
              );
              allCurrentRows.forEach((r) => addMemeButtons(r));
            } else {
              addedRows.forEach((r) => addMemeButtons(r));
            }
          });
          observer.observe(table, { childList: true, subtree: true });
        });
      }
    }
  } else if (request.message === "gmgn-token") {
    currentPage = "gmgn-token";
    addBloomQuickPanel(request.url);
  } else if (request.message === "reset" && currentPage === "gmgn-token") {
    addBloomQuickPanel(window.location.href);
  } else if (request.message !== "quickBuyAmount") {
    currentPage = "other";
  } else if (request.message === "quickBuyAmount") {
    if (currentPage === "gmgn-meme") {
      const allRows = Array.from(document.querySelectorAll(".g-table-row"));
      allRows.forEach((r) => addMemeButtons(r, true));
    } else if (currentPage === "gmgn-home") {
      const rows = Array.from(document.querySelectorAll(".g-table-row"));
      rows.forEach((r) => addTrendingButtons(r, true));
    }
  }
});

async function findGmgnTables(timeout = 5000) {
  for (let i = 0; i < timeout / 500; i++) {
    const tables = Array.from(document.querySelectorAll(".g-table-wrapper"));
    if (tables.length > 0) {
      return tables;
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  return null;
}

async function findTrendingTableHolder(container, timeout = 5000) {
  for (let i = 0; i < timeout / 500; i++) {
    const holder = container.querySelector(".g-table-tbody-virtual-holder");
    if (holder) return holder;
    await new Promise((r) => setTimeout(r, 500));
  }
  return null;
}

async function findTokenContainer(timeout = 5000) {
  for (let i = 0; i < timeout / 500; i++) {
    const center = document.querySelector("#tokenCenter");
    if (center) return center.nextElementSibling;
    await new Promise((r) => setTimeout(r, 500));
  }
  return null;
}

function addTrendingButtons(row, reload = false) {
  const existingBuyButton = row.querySelector(".bloom-buy-qt-btn");

  if (existingBuyButton && !reload) {
    return;
  } else if (existingBuyButton) {
    existingBuyButton.remove();
  }

  const rowDataKey = row.getAttribute("data-row-key");
  if (!rowDataKey) return;
  const tokenMint = rowDataKey.includes("_")
    ? rowDataKey.split("_")[1]
    : rowDataKey;
  if (!tokenMint) return;

  const actionArea = row.querySelector(".g-table-cell-fix-right-first");
  if (!actionArea) return;
  const lastChild = actionArea.lastChild;
  if (!lastChild) return;

  const currentStyle = actionArea.getAttribute("style");
  actionArea.setAttribute(
    "style",
    currentStyle
      ? `${currentStyle} flex-direction: column; width: 100%;`
      : "flex-direction: column; width: 100%;"
  );

  addTrendingBuyButton(lastChild, tokenMint);
}

function addMemeButtons(card, reload = false) {
  try {
    const migrationText = Array.from(card.querySelectorAll("div")).find(
      (div) => {
        return Array.from(div.childNodes)
          .filter((node) => node.nodeType === Node.TEXT_NODE)
          .some((node) => node.textContent.trim() === "Seeding");
      }
    );
    const isMigrating = !!migrationText;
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

    const tokenMint = getFirstToken(card);
    if (!tokenMint) return console.log("No token mint found");

    let actionArea = card.querySelector("div.relative.w-fit.group\\/btn");
    if (!actionArea) return console.log("No action area found");

    if (isMigrating) {
      addMemeSnipingButton(actionArea, tokenMint);
    } else {
      addMemeBuyButton(actionArea, tokenMint);
    }
  } catch (error) {
    console.error("Failed to add GMGN meme buttons:", error);
  }
}

function addMemeSnipingButton(actionArea, tokenMint) {
  actionArea.style.display = "flex";
  actionArea.style.flexDirection = "row";
  const bloomButton = document.createElement("button");
  bloomButton.classList.add("bloom-snipe-qt-btn");
  bloomButton.textContent = "🌸 Snipe";
  bloomButton.style.margin = "0 6px";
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
        showToast("Failed placing order!");
        break;
      }
    }
  };
  insertBefore(actionArea, bloomButton);
}

function addMemeBuyButton(actionArea, tokenMint) {
  actionArea.style.display = "flex";
  actionArea.style.flexDirection = "row";
  const bloomButton = document.createElement("button");
  bloomButton.style.margin = "0 6px";
  bloomButton.textContent = `🌸 ${quickBuyAmount}`;
  bloomButton.classList.add("bloom-buy-qt-btn");

  bloomButton.onclick = async function (event) {
    event.preventDefault();
    event.stopPropagation();

    const token = await getBloomToken();
    if (!token) {
      return chrome.runtime.sendMessage({
        message: "openTab",
        url: `https://t.me/BloomSolana_bot?start=ref_QT_ca_${tokenMint}`,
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
        showSwapToast({ status: 4, side: "Buy" });
        break;
      }
    }
  };
  actionArea.appendChild(bloomButton);
}

function addTrendingBuyButton(actionArea, tokenMint) {
  actionArea.style.justifyContent = "center";
  const bloomButton = document.createElement("button");
  bloomButton.style.marginTop = "6px";
  bloomButton.classList.add("bloom-buy-qt-btn");
  bloomButton.textContent = `🌸 ${quickBuyAmount}`;
  bloomButton.onclick = async function (event) {
    event.preventDefault();
    event.stopPropagation();

    const token = await getBloomToken();
    if (!token) {
      return chrome.runtime.sendMessage({
        message: "openTab",
        url: `https://t.me/BloomSolana_bot?start=ref_QT_ca_${tokenMint}`,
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
        showSwapToast({ status: 4, side: "Buy" });
        break;
      }
    }
  };
  insertAfter(actionArea, bloomButton);
}

function addTokenButtons(container, url) {
  try {
    const existingButton = container.querySelector(".bloom-buy-qt-btn");
    if (existingButton) existingButton.remove();

    const firstChild = container.firstChild;
    if (!firstChild) return;

    const bloomButton = document.createElement("button");
    bloomButton.classList.add("bloom-buy-qt-btn");
    bloomButton.style.border = "1px solid #EEA7ED";
    bloomButton.style.padding = "2px";
    bloomButton.style.borderRadius = "6px";
    bloomButton.style.margin = "auto";
    bloomButton.style.width = "50%";
    bloomButton.textContent = "🌸 Bloom";

    let tokenMint = url.split("token/")[1]?.split("?")?.[0];
    if (tokenMint?.includes("_")) {
      tokenMint = tokenMint?.split("_")?.[1];
    }
    if (!tokenMint) return;

    bloomButton.onclick = function (event) {
      event.preventDefault();
      event.stopPropagation();
      chrome.runtime.sendMessage({
        message: "openTab",
        url: `https://t.me/BloomSolana_bot?start=ref_QT_ca_${tokenMint}`,
      });
    };

    insertAfter(firstChild, bloomButton);
  } catch (error) {
    console.error("Failed to add GMGN token buttons:", error);
  }
}

let isQuickPanelHidden = false;
let chosenRegion = "EU1";

async function addBloomQuickPanel(url) {
  try {
    const {
      "bloom.presets": bloomPresets,
      "bloom.activePreset": activeBloomPreset,
      [`bloom.hiddenState.${platform}`]: hiddenState,
      "bloom.activeRegion": activeRegion,
    } = await chrome.storage.local.get([
      "bloom.presets",
      "bloom.activePreset",
      `bloom.hiddenState.${platform}`,
      "bloom.activeRegion",
    ]);

    let chosenPreset = null;
    if (Array.isArray(bloomPresets) && bloomPresets.length > 0) {
      if (activeBloomPreset) {
        chosenPreset =
          bloomPresets.find((p) => p.label === activeBloomPreset) ||
          bloomPresets[0];
      } else {
        chosenPreset = bloomPresets[0];
      }
    }

    if (activeRegion) chosenRegion = activeRegion;

    const container = document.createElement("div");
    container.classList.add("bloomModalContainer");
    container.style.pointerEvents = "none";
    container.style.visibility = "hidden";
    await styleContainer(container);

    const header = document.createElement("div");
    Object.assign(header.style, {
      cursor: hiddenState ? "default" : "move",
      fontWeight: "500",
      color: "#f0b3f0",
      fontSize: "16px",
      textShadow: "2px 2px 4px rgba(0, 0, 0, 0.3)",
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: "8px",
      paddingBottom: "8px",
      paddingTop: "8px",
      borderBottom: "1px solid #5e5e68",
    });

    const headerLeft = document.createElement("div");
    Object.assign(headerLeft.style, {
      display: "flex",
      alignItems: "center",
      gap: "8px",
      flex: "1",
    });

    if (!Array.isArray(bloomPresets) || bloomPresets.length === 0) {
      const headerLeftText = document.createElement("span");
      headerLeftText.textContent = "No Bloom Presets";
      styleLabelText(headerLeftText);
      headerLeft.appendChild(headerLeftText);
    } else {
      const presetDropdown = createCustomDropdown(
        chosenPreset?.label || bloomPresets[0].label,
        bloomPresets.map((p) => p.label),
        async (newLabel) => {
          const newPreset = bloomPresets.find((p) => p.label === newLabel);
          if (!newPreset) return;
          await chrome.storage.local.set({ "bloom.activePreset": newLabel });
          chosenPreset = newPreset;
          updateBloomModalUI(url, newPreset, bodyWrapper, regionDropdown);
        }
      );
      headerLeft.appendChild(presetDropdown);
    }

    const regionOptions = ["EU1", "US1"];
    const regionDropdown = createCustomDropdown(
      chosenRegion,
      regionOptions,
      async (newRegion) => {
        chosenRegion = newRegion;
        await chrome.storage.local.set({ "bloom.activeRegion": chosenRegion });
      }
    );
    headerLeft.appendChild(regionDropdown);

    header.appendChild(headerLeft);

    const settingsBtn = document.createElement("button");
    settingsBtn.textContent = "⚙️";
    Object.assign(settingsBtn.style, {
      background: "transparent",
      border: "none",
      cursor: "pointer",
      fontSize: "16px",
      color: "#e5ace5",
      padding: "0 4px",
      lineHeight: "1.15",
    });
    settingsBtn.addEventListener("mousedown", (evt) => {
      evt.stopPropagation();
    });
    settingsBtn.addEventListener("click", () => {
      chrome.runtime.sendMessage({
        message: "openTab",
        url: chrome.runtime.getURL("src/public/bloom_settings.html"),
      });
    });
    header.appendChild(settingsBtn);

    const bodyWrapper = document.createElement("div");
    Object.assign(bodyWrapper.style, {
      display: "flex",
      flexDirection: "column",
      gap: "6px",
      padding: "0 4px",
    });

    container.appendChild(header);
    container.appendChild(bodyWrapper);

    removeBloomQuickPanels();
    document.body.appendChild(container);

    await updateBloomModalUI(url, chosenPreset, bodyWrapper, regionDropdown);

    await new Promise((resolve) => requestAnimationFrame(resolve));

    const containerHeight = container.offsetHeight;

    if (hiddenState) {
      container.style.transition = "none";
      const originalTransition = "bottom 0.3s ease, right 0.3s ease";
      const showMargin = 48;
      const bottomPos = -(containerHeight - showMargin);

      container.style.inset = "";
      container.style.top = "auto";
      container.style.left = "auto";
      container.style.bottom = bottomPos + "px";
      container.style.right = "20px";

      container.style.transition = originalTransition;
      container.style.visibility = "visible";
    } else {
      restoreBloomPanelPosition(
        container,
        `bloom.positionBeforeHide.${platform}`
      );
    }

    addHideUnhideBehavior(container, hiddenState, containerHeight);
    initializePanelResize(container, `bloom.scaleFactor.${platform}`);
    restoreBloomPanelScale(container, `bloom.scaleFactor.${platform}`);

    container.style.pointerEvents = "auto";
  } catch (error) {
    console.error("Failed to add Bloom popup:", error);
  }
}

function createCustomDropdown(initialValue, options, onChange) {
  const container = document.createElement("div");
  container.style.position = "relative";
  container.style.minWidth = "80px";
  container.style.maxWidth = "120px";
  container.style.zIndex = "99999999999999";

  const display = document.createElement("div");
  display.textContent = initialValue;
  display.style.border = "1px solid #5e5e68";
  display.style.borderRadius = "5px";
  display.style.padding = "6px 10px";
  display.style.backgroundColor = "rgba(0, 0, 0, 0.3)";
  display.style.color = "#FFFFFF";
  display.style.cursor = "pointer";
  display.style.fontSize = "12px";
  display.style.fontWeight = "500";
  display.style.position = "relative";
  display.style.paddingRight = "24px";

  const arrow = document.createElement("div");
  arrow.innerHTML = "▼";
  arrow.style.position = "absolute";
  arrow.style.right = "8px";
  arrow.style.top = "50%";
  arrow.style.transform = "translateY(-50%)";
  arrow.style.color = "#EEA7ED";
  arrow.style.fontSize = "10px";
  arrow.style.pointerEvents = "none";
  display.appendChild(arrow);

  const optionsList = document.createElement("div");
  optionsList.style.display = "none";
  optionsList.style.position = "absolute";
  optionsList.style.top = "100%";
  optionsList.style.left = "0";
  optionsList.style.width = "100%";
  optionsList.style.backgroundColor = "#000000";
  optionsList.style.border = "1px solid #EEA7ED";
  optionsList.style.borderRadius = "5px";
  optionsList.style.marginTop = "2px";
  optionsList.style.zIndex = "99999999999999";
  optionsList.style.maxHeight = "200px";
  optionsList.style.overflowY = "auto";

  options.forEach((optionText) => {
    const optionItem = document.createElement("div");
    optionItem.textContent = optionText;
    optionItem.style.padding = "8px 10px";
    optionItem.style.cursor = "pointer";
    optionItem.style.color = "#FFFFFF";
    optionItem.style.fontSize = "12px";
    optionItem.style.zIndex = "99999999999999";

    optionItem.addEventListener("mouseenter", function () {
      this.style.backgroundColor = "rgba(238, 167, 237, 0.3)";
    });

    optionItem.addEventListener("mouseleave", function () {
      this.style.backgroundColor = "transparent";
    });

    optionsList.appendChild(optionItem);
  });

  document.addEventListener("click", function () {
    optionsList.style.display = "none";
  });

  display.addEventListener("mouseenter", function () {
    this.style.borderColor = "#EEA7ED";
  });

  display.addEventListener("mouseleave", function () {
    if (optionsList.style.display !== "block") {
      this.style.borderColor = "#5e5e68";
    }
  });

  container.classList.add("bloom-simple-dropdown");
  optionsList.classList.add("bloom-simple-dropdown-options");

  container.appendChild(display);
  container.appendChild(optionsList);

  container.addEventListener("mousedown", function () {
    showToast(
      "Please change your region or preset from another website to avoid degrading your GMGN experience!",
      "top-center"
    );
  });

  container.setValue = function (value) {
    if (options.includes(value)) {
      display.firstChild.textContent = value;
      if (typeof onChange === "function") {
        onChange(value);
      }
    }
  };

  container.getValue = function () {
    return display.firstChild.textContent;
  };

  return container;
}

async function updateBloomModalUI(url, preset, bodyWrapper, regionDropdown) {
  bodyWrapper.innerHTML = "";

  const buySide = document.createElement("div");
  styleSideDiv(buySide);

  const buyButtonContainer = document.createElement("div");
  Object.assign(buyButtonContainer.style, {
    display: "grid",
    gridTemplateColumns: "repeat(5, 1fr)",
    gap: "6px",
    width: "100%",
  });

  const loadedSettings = await chrome.storage.local.get(["bloom.devSellSettings", "bloom.limitSettings"]);
  const devSellSettings = loadedSettings["bloom.devSellSettings"] || {};
  const limitSettings = loadedSettings["bloom.limitSettings"] || {};

  const buyAmounts =
    preset?.values?.["buy-amounts"] ||
    (devSellSettings.btnEnabled ? [0.5, 1, 2, 5] : [0.5, 1, 2, 5, 10]);
  buyAmounts.forEach((amt) => {
    const btn = document.createElement("button");
    styleButton(btn, "buy", true);
    const text = `${amt}`;
    btn.textContent = text;
    btn.addEventListener("click", async () => {
      showButtonClickFeedback(btn, text, "buy", "pending", true);

      const token = await getBloomToken();
      if (!token) {
        showToast("Log in to the Bloom extension first!");
        showButtonClickFeedback(btn, text, "buy", "error", true);
        return;
      }
      let tokenMint = url.split("token/")[1]?.split("?")?.[0];
      if (tokenMint?.includes("_")) {
        tokenMint = tokenMint?.split("_")?.[1];
      }
      if (!tokenMint) {
        showToast("Token not found!");
        showButtonClickFeedback(btn, text, "buy", "error", true);
        return;
      }

      let submitted = false;
      let availableRegions = ["EU1", "US1"];
      while (!submitted && availableRegions.length) {
        const swapPayload = {
          selectedRegion: chosenRegion,
          address: tokenMint,
          authToken: token,
          amount: amt,
          side: "Buy",
          selectedPreset: preset,
        };
        const buyOrder = await executeSwap(swapPayload, tabId);
        if (buyOrder?.success) {
          showButtonClickFeedback(btn, text, "buy", "success", true);
          submitted = true;
        } else if (buyOrder?.error === "timeout") {
          showSwapToast({ status: 4, side: "Buy" });
          availableRegions.splice(availableRegions.indexOf(chosenRegion), 1);
          chosenRegion = availableRegions[0];
          regionDropdown.setValue(chosenRegion);
          await chrome.storage.local.set({
            "bloom.activeRegion": chosenRegion,
          });
          showButtonClickFeedback(btn, text, "buy", "error", true);
          break;
        } else {
          showSwapToast({ status: 4, side: "Buy" });
          showButtonClickFeedback(btn, text, "buy", "error", true);
          break;
        }
      }
    });
    buyButtonContainer.appendChild(btn);
  });

  const manualBuyWrapper = document.createElement("div");
  Object.assign(manualBuyWrapper.style, {
    display: "flex",
    flexDirection: "row",
    alignItems: "center",
    gap: "6px",
  });
  const manualBuyInput = document.createElement("input");
  styleInput(manualBuyInput);
  manualBuyInput.placeholder = "Enter SOL amount";

  const manualBuyBtn = document.createElement("button");
  styleButton(manualBuyBtn, "buy");
  const buyText = "Buy";
  manualBuyBtn.textContent = buyText;
  manualBuyBtn.addEventListener("click", async () => {
    showButtonClickFeedback(manualBuyBtn, buyText, "buy", "pending", true);

    const val = manualBuyInput.value.trim();
    if (!val || isNaN(val) || val <= 0) {
      showToast("Please enter a valid SOL amount!");
      showButtonClickFeedback(manualBuyBtn, buyText, "buy", "error", true);
      return;
    }
    const token = await getBloomToken();
    if (!token) {
      showToast("Log in to the Bloom extension first!");
      showButtonClickFeedback(manualBuyBtn, buyText, "buy", "error", true);
      return;
    }
    let tokenMint = url.split("token/")[1]?.split("?")?.[0];
    if (tokenMint?.includes("_")) {
      tokenMint = tokenMint?.split("_")?.[1];
    }
    if (!tokenMint) {
      showToast("Token not found!");
      showButtonClickFeedback(manualBuyBtn, buyText, "buy", "error", true);
      return;
    }

    let submitted = false;
    let availableRegions = ["EU1", "US1"];
    while (!submitted && availableRegions.length) {
      const swapPayload = {
        selectedRegion: chosenRegion,
        address: tokenMint,
        authToken: token,
        amount: val,
        side: "Buy",
        selectedPreset: preset,
      };
      const buyOrder = await executeSwap(swapPayload, tabId);
      if (buyOrder?.success) {
        showButtonClickFeedback(manualBuyBtn, buyText, "buy", "success", true);
        submitted = true;
      } else if (buyOrder?.error === "timeout") {
        showSwapToast({ status: 4, side: "Buy" });
        availableRegions.splice(availableRegions.indexOf(chosenRegion), 1);
        chosenRegion = availableRegions[0];
        regionDropdown.setValue(chosenRegion);
        await chrome.storage.local.set({ "bloom.activeRegion": chosenRegion });
        showButtonClickFeedback(manualBuyBtn, buyText, "buy", "error", true);
        break;
      } else {
        showSwapToast({ status: 4, side: "Buy" });
        showButtonClickFeedback(manualBuyBtn, buyText, "buy", "error", true);
        break;
      }
    }
  });

  manualBuyWrapper.appendChild(manualBuyInput);
  manualBuyWrapper.appendChild(manualBuyBtn);

  buySide.appendChild(buyButtonContainer);
  buySide.appendChild(manualBuyWrapper);

  const sellSide = document.createElement("div");
  styleSideDiv(sellSide);

  const sellButtonContainer = document.createElement("div");
  Object.assign(sellButtonContainer.style, {
    display: "grid",
    gridTemplateColumns: "repeat(5, 1fr)",
    gap: "6px",
    width: "100%",
    boxSizing: "border-box",
  });

  const sellPercs =
    preset?.values?.["sell-percents"] ||
    (devSellSettings.btnEnabled ? [20, 50, 100] : [10, 20, 50, 100]);
  sellPercs.forEach((pct) => {
    const btn = document.createElement("button");
    styleButton(btn, "sell", true);
    const text = `${pct}%`;
    btn.textContent = text;
    btn.addEventListener("click", async () => {
      showButtonClickFeedback(btn, text, "sell", "pending", true);

      const token = await getBloomToken();
      if (!token) {
        showToast("Log in to the Bloom extension first!");
        showButtonClickFeedback(btn, text, "sell", "error", true);
        return;
      }
      let tokenMint = url.split("token/")[1]?.split("?")?.[0];
      if (tokenMint?.includes("_")) {
        tokenMint = tokenMint?.split("_")?.[1];
      }
      if (!tokenMint) {
        showToast("Token not found!");
        showButtonClickFeedback(btn, text, "sell", "error", true);
        return;
      }

      let submitted = false;
      let availableRegions = ["EU1", "US1"];
      while (!submitted && availableRegions.length) {
        const swapPayload = {
          selectedRegion: chosenRegion,
          address: tokenMint,
          authToken: token,
          amount: pct,
          side: "Sell",
          selectedPreset: preset,
        };
        const sellOrder = await executeSwap(swapPayload, tabId);
        if (sellOrder?.success) {
          showButtonClickFeedback(btn, text, "sell", "success", true);
          submitted = true;
        } else if (sellOrder?.error === "timeout") {
          showSwapToast({ status: 4, side: "Sell" });
          availableRegions.splice(availableRegions.indexOf(chosenRegion), 1);
          chosenRegion = availableRegions[0];
          regionDropdown.setValue(chosenRegion);
          await chrome.storage.local.set({
            "bloom.activeRegion": chosenRegion,
          });
          showButtonClickFeedback(btn, text, "sell", "error", true);
          break;
        } else {
          showSwapToast({ status: 4, side: "Sell" });
          showButtonClickFeedback(btn, text, "sell", "error", true);
          break;
        }
      }
    });
    sellButtonContainer.appendChild(btn);
  });

  const manualSellRow = document.createElement("div");
  Object.assign(manualSellRow.style, {
    display: "flex",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-start",
    gap: "8px",
    width: "100%",
    boxSizing: "border-box",
  });

  const manualSellWrapperPercent = document.createElement("div");
  Object.assign(manualSellWrapperPercent.style, {
    display: "flex",
    alignItems: "center",
    gap: "6px",
  });

  const manualSellInputPercent = document.createElement("input");
  styleInput(manualSellInputPercent);
  manualSellInputPercent.placeholder = "Sell %";

  const manualSellBtnPercent = document.createElement("button");
  styleButton(manualSellBtnPercent, "sell");
  const sellText = "Sell";
  manualSellBtnPercent.textContent = sellText;
  manualSellBtnPercent.addEventListener("click", async () => {
    showButtonClickFeedback(
      manualSellBtnPercent,
      sellText,
      "sell",
      "pending",
      true
    );

    const val = manualSellInputPercent.value.trim();
    if (!val || isNaN(val) || val <= 0 || val > 100) {
      showToast("Please enter a valid percentage (1 - 100)!");
      showButtonClickFeedback(
        manualSellBtnPercent,
        sellText,
        "sell",
        "error",
        true
      );
      return;
    }
    const token = await getBloomToken();
    if (!token) {
      showToast("Log in to the Bloom extension first!");
      showButtonClickFeedback(
        manualSellBtnPercent,
        sellText,
        "sell",
        "error",
        true
      );
      return;
    }

    let tokenMint = url.split("token/")[1]?.split("?")?.[0];
    if (tokenMint?.includes("_")) {
      tokenMint = tokenMint?.split("_")?.[1];
    }
    if (!tokenMint) {
      showToast("Token not found!");
      showButtonClickFeedback(
        manualSellBtnPercent,
        sellText,
        "sell",
        "error",
        true
      );
      return;
    }

    let submitted = false;
    let availableRegions = ["EU1", "US1"];
    while (!submitted && availableRegions.length) {
      const swapPayload = {
        selectedRegion: chosenRegion,
        address: tokenMint,
        authToken: token,
        amount: val,
        side: "Sell",
        selectedPreset: preset,
      };
      const sellOrder = await executeSwap(swapPayload, tabId);
      if (sellOrder?.success) {
        showButtonClickFeedback(
          manualSellBtnPercent,
          sellText,
          "sell",
          "success",
          true
        );
        submitted = true;
      } else if (sellOrder?.error === "timeout") {
        showSwapToast({ status: 4, side: "Sell" });
        availableRegions.splice(availableRegions.indexOf(chosenRegion), 1);
        chosenRegion = availableRegions[0];
        regionDropdown.setValue(chosenRegion);
        await chrome.storage.local.set({ "bloom.activeRegion": chosenRegion });
        showButtonClickFeedback(
          manualSellBtnPercent,
          sellText,
          "sell",
          "error",
          true
        );
        break;
      } else {
        showSwapToast({ status: 4, side: "Sell" });
        showButtonClickFeedback(
          manualSellBtnPercent,
          sellText,
          "sell",
          "error",
          true
        );
        break;
      }
    }
  });

  manualSellWrapperPercent.appendChild(manualSellInputPercent);
  manualSellWrapperPercent.appendChild(manualSellBtnPercent);

  const manualSellWrapperSol = document.createElement("div");
  Object.assign(manualSellWrapperSol.style, {
    display: "flex",
    alignItems: "center",
    gap: "6px",
  });

  const manualSellInputSol = document.createElement("input");
  styleInput(manualSellInputSol);
  manualSellInputSol.placeholder = "Sell SOL";

  const manualSellBtnSol = document.createElement("button");
  styleButton(manualSellBtnSol, "sell");
  manualSellBtnSol.textContent = sellText;
  manualSellBtnSol.addEventListener("click", async () => {
    showButtonClickFeedback(
      manualSellBtnSol,
      sellText,
      "sell",
      "pending",
      true
    );

    const val = manualSellInputSol.value.trim();
    if (!val || isNaN(val) || val <= 0) {
      showToast("Please enter a valid SOL amount!");
      showButtonClickFeedback(
        manualSellBtnSol,
        sellText,
        "sell",
        "error",
        true
      );
      return;
    }
    const token = await getBloomToken();
    if (!token) {
      showToast("Log in to the Bloom extension first!");
      showButtonClickFeedback(
        manualSellBtnSol,
        sellText,
        "sell",
        "error",
        true
      );
      return;
    }

    let tokenMint = url.split("token/")[1]?.split("?")?.[0];
    if (tokenMint?.includes("_")) {
      tokenMint = tokenMint?.split("_")?.[1];
    }
    if (!tokenMint) {
      showToast("Token not found!");
      showButtonClickFeedback(
        manualSellBtnSol,
        sellText,
        "sell",
        "error",
        true
      );
      return;
    }

    let submitted = false;
    let availableRegions = ["EU1", "US1"];
    while (!submitted && availableRegions.length) {
      const swapPayload = {
        selectedRegion: chosenRegion,
        address: tokenMint,
        authToken: token,
        amount: val,
        side: "SellAmt",
        selectedPreset: preset,
      };
      const sellOrder = await executeSwap(swapPayload, tabId);
      if (sellOrder?.success) {
        showButtonClickFeedback(
          manualSellBtnSol,
          sellText,
          "sell",
          "success",
          true
        );
        submitted = true;
      } else if (sellOrder?.error === "timeout") {
        showSwapToast({ status: 4, side: "Sell" });
        availableRegions.splice(availableRegions.indexOf(chosenRegion), 1);
        chosenRegion = availableRegions[0];
        regionDropdown.setValue(chosenRegion);
        await chrome.storage.local.set({ "bloom.activeRegion": chosenRegion });
        showButtonClickFeedback(
          manualSellBtnSol,
          sellText,
          "sell",
          "error",
          true
        );
        break;
      } else {
        showSwapToast({ status: 4, side: "Sell" });
        showButtonClickFeedback(
          manualSellBtnSol,
          sellText,
          "sell",
          "error",
          true
        );
        break;
      }
    }
  });

  const initialsBtn = document.createElement("button");
  styleButton(initialsBtn, "sell", true);
  const initialsText = "Init";
  initialsBtn.textContent = initialsText;
  initialsBtn.addEventListener("click", async () => {
    showButtonClickFeedback(initialsBtn, initialsText, "sell", "pending", true);

    const token = await getBloomToken();
    if (!token) {
      showToast("Log in to the Bloom extension first!");
      showButtonClickFeedback(initialsBtn, initialsText, "sell", "error", true);
      return;
    }

    let tokenMint = url.split("token/")[1]?.split("?")?.[0];
    if (tokenMint?.includes("_")) {
      tokenMint = tokenMint?.split("_")?.[1];
    }
    if (!tokenMint) {
      showToast("Token not found!");
      showButtonClickFeedback(initialsBtn, initialsText, "sell", "error", true);
      return;
    }

    let submitted = false;
    let availableRegions = ["EU1", "US1"];
    while (!submitted && availableRegions.length) {
      const swapPayload = {
        selectedRegion: chosenRegion,
        address: tokenMint,
        authToken: token,
        amount: "initial",
        side: "SellAmt",
        selectedPreset: preset,
      };
      const sellOrder = await executeSwap(swapPayload, tabId);
      if (sellOrder?.success) {
        showButtonClickFeedback(
          initialsBtn,
          initialsText,
          "sell",
          "success",
          true
        );
        submitted = true;
      } else if (sellOrder?.error === "timeout") {
        showSwapToast({ status: 4, side: "Sell" });
        availableRegions.splice(availableRegions.indexOf(chosenRegion), 1);
        chosenRegion = availableRegions[0];
        regionDropdown.setValue(chosenRegion);
        await chrome.storage.local.set({ "bloom.activeRegion": chosenRegion });
        showButtonClickFeedback(
          initialsBtn,
          initialsText,
          "sell",
          "error",
          true
        );
        break;
      } else {
        showSwapToast({ status: 4, side: "Sell" });
        showButtonClickFeedback(
          initialsBtn,
          initialsText,
          "sell",
          "error",
          true
        );
        break;
      }
    }
  });
  sellButtonContainer.appendChild(initialsBtn);

  if (devSellSettings?.btnEnabled) {
    const devSellBtn = document.createElement("button");
    devSellBtn.dataset.side = "sell";
    const devBuyBtn = document.createElement("button");
    devBuyBtn.dataset.side = "buy";
    for (const btn of [devSellBtn, devBuyBtn]) {
      styleButton(btn, btn.dataset.side, true);
      const text = "Dev";
      btn.textContent = text;
      btn.addEventListener("click", async () => {
        const token = await getBloomToken();
        if (!token) {
          showToast("Log in to the Bloom extension first!");
          showButtonClickFeedback(btn, text, btn.dataset.side, "error", true);
          return;
        }

        let tokenMint = url.split("token/")[1]?.split("?")?.[0];
        if (tokenMint?.includes("_")) {
          tokenMint = tokenMint?.split("_")?.[1];
        }
        if (!tokenMint) {
          showToast("Token not found!");
          showButtonClickFeedback(btn, text, btn.dataset.side, "error", true);
          return;
        }

        const tip =
          btn.dataset.side === "buy"
            ? devSellSettings.buyBundleTip
            : devSellSettings.sellBundleTip;
        const slippage =
          btn.dataset.side === "buy"
            ? devSellSettings.buySlippage
            : devSellSettings.sellSlippage;
        const wholeAmt = devSellSettings.wholeAmt ?? false;

        if (!tip || !slippage || isNaN(tip) || isNaN(slippage)) {
          showToast(
            "Please set the dev sell tip and slippage in Bloom settings!"
          );
          showButtonClickFeedback(btn, text, btn.dataset.side, "error", true);
          return;
        }

        const payload = {
          values: {
            "limit-tip": tip.toString(),
            "limit-slippage": slippage.toString(),
            "target-type": "DevSell",
            "target-value": wholeAmt ? "100" : "0",
            "anti-mev":
              btn.dataset.side === "buy"
                ? limitSettings.limitBuyAntiMev
                : limitSettings.limitSellAntiMev,
            "limit-priority-fee":
              btn.dataset.side === "buy"
                ? devSellSettings.buyPriorityFee
                : devSellSettings.sellPriorityFee,
            "allow-high-impact": limitSettings.allowHighImpact ?? false,
          },
        };

        const amount =
          btn.dataset.side === "buy"
            ? devSellSettings.buyAmount
            : devSellSettings.sellAmount;

        let submitted = false;
        let availableRegions = ["EU1", "US1"];
        while (!submitted && availableRegions.length) {
          const sellOrder = await interactWithBloom(
            chosenRegion,
            tokenMint,
            "limit",
            token,
            amount,
            btn.dataset.side,
            payload
          );
          if (sellOrder?.status === "success") {
            showToast("Dev sell order sent!");
            showButtonClickFeedback(
              btn,
              text,
              btn.dataset.side,
              "success",
              true
            );
            submitted = true;
          } else if (sellOrder?.status === "timeout") {
            showToast(
              "Error sending order, switched region to next available!"
            );
            availableRegions.splice(availableRegions.indexOf(chosenRegion), 1);
            chosenRegion = availableRegions[0];
            regionDropdown.setValue(chosenRegion);
            await chrome.storage.local.set({
              "bloom.activeRegion": chosenRegion,
            });
            showButtonClickFeedback(btn, text, btn.dataset.side, "error", true);
            break;
          } else if (sellOrder?.error === "maintenance") {
            showToast(
              "Region is undergoing maintenance, automatically retrying on next available region!"
            );
            availableRegions.splice(availableRegions.indexOf(chosenRegion), 1);
            chosenRegion = availableRegions[0];
            regionDropdown.setValue(chosenRegion);
            await chrome.storage.local.set({
              "bloom.activeRegion": chosenRegion,
            });
            showButtonClickFeedback(btn, text, btn.dataset.side, "error", true);
          } else {
            showToast("Failed to send dev sell order!");
            showButtonClickFeedback(btn, text, btn.dataset.side, "error", true);
            break;
          }
        }
      });
    }
    buyButtonContainer.appendChild(devBuyBtn);
    sellButtonContainer.appendChild(devSellBtn);
  }

  manualSellWrapperSol.appendChild(manualSellInputSol);
  manualSellWrapperSol.appendChild(manualSellBtnSol);

  manualSellRow.appendChild(manualSellWrapperPercent);
  manualSellRow.appendChild(manualSellWrapperSol);

  sellSide.appendChild(sellButtonContainer);
  sellSide.appendChild(manualSellRow);

  bodyWrapper.appendChild(buySide);
  bodyWrapper.appendChild(sellSide);

  const utilityContainer = document.createElement("div");
  Object.assign(utilityContainer.style, {
    display: "flex",
    gap: "8px",
    width: "90%",
    marginLeft: "auto",
    marginRight: "auto",
    marginTop: "4px",
    justifyContent: "center"
  });

  const sniperButton = document.createElement("button");
  styleUtilityButton(sniperButton);
  sniperButton.textContent = "Create Sniper Task";
  sniperButton.addEventListener("click", async () => {
    const token = await getBloomToken();
    if (!token) return showToast("Log in to the Bloom extension first!");

    let tokenMint = url.split("token/")[1]?.split("?")?.[0];
    if (tokenMint?.includes("_")) {
      tokenMint = tokenMint?.split("_")?.[1];
    }
    if (!tokenMint) return showToast("Token not found!");

    let submitted = false;
    let availableRegions = ["EU1", "US1"];
    while (!submitted && availableRegions.length) {
      const snipeOrder = await interactWithBloom(
        chosenRegion,
        tokenMint,
        "snipe",
        token
      );
      if (snipeOrder?.status === "success") {
        showToast("Successfully created sniping task!");
        submitted = true;
      } else if (snipeOrder?.status === "timeout") {
        showToast("Error sending request, switched region to next available!");
        availableRegions.splice(availableRegions.indexOf(chosenRegion), 1);
        chosenRegion = availableRegions[0];
        regionDropdown.setValue(chosenRegion);
        await chrome.storage.local.set({ "bloom.activeRegion": chosenRegion });
        break;
      } else if (snipeOrder?.error === "maintenance") {
        showToast(
          "Region is undergoing maintenance, automatically retrying on next available region!"
        );
        availableRegions.splice(availableRegions.indexOf(chosenRegion), 1);
        chosenRegion = availableRegions[0];
        regionDropdown.setValue(chosenRegion);
        await chrome.storage.local.set({ "bloom.activeRegion": chosenRegion });
      } else {
        showToast("Failed to create sniping task!");
        break;
      }
    }
  });

  const pnlButton = document.createElement("button");
  styleUtilityButton(pnlButton);
  pnlButton.textContent = "Share P&L";
  pnlButton.addEventListener("click", async () => {
    const token = await getBloomToken();
    if (!token) return showToast("Log in to the Bloom extension first!");

    let tokenMint = url.split("token/")[1]?.split("?")?.[0];
    if (tokenMint?.includes("_")) {
      tokenMint = tokenMint?.split("_")?.[1];
    }
    if (!tokenMint) return showToast("Token not found!");

    let submitted = false;
    let availableRegions = ["EU1", "US1"];
    while (!submitted && availableRegions.length) {
      const pnl = await interactWithBloom(
        chosenRegion,
        tokenMint,
        "pnl",
        token
      );
      if (pnl?.status === "success") {
        showToast("Successfully shared P&L!");
        submitted = true;
      } else if (pnl?.status === "timeout") {
        showToast("Error sending request, switched region to next available!");
        availableRegions.splice(availableRegions.indexOf(chosenRegion), 1);
        chosenRegion = availableRegions[0];
        regionDropdown.setValue(chosenRegion);
        await chrome.storage.local.set({ "bloom.activeRegion": chosenRegion });
        break;
      } else if (pnl?.error === "maintenance") {
        showToast(
          "Region is undergoing maintenance, automatically retrying on next available region!"
        );
        availableRegions.splice(availableRegions.indexOf(chosenRegion), 1);
        chosenRegion = availableRegions[0];
        regionDropdown.setValue(chosenRegion);
        await chrome.storage.local.set({ "bloom.activeRegion": chosenRegion });
      } else {
        showToast("Failed to share P&L!");
        break;
      }
    }
  });

  utilityContainer.appendChild(sniperButton);
  utilityContainer.appendChild(pnlButton);
  bodyWrapper.appendChild(utilityContainer);
}

async function styleContainer(el) {
  const defaultBgUrl = chrome.runtime.getURL(
    "src/public/assets/images/bg-dark.png"
  );

  return new Promise(async (resolve) => {
    const result = await chrome.storage.local.get([
      "bloom.backgroundImage",
      "bloom.gifBackgroundUrl",
      "bloom.backgroundOpacity",
    ]);
    let invertedOpacity = 0;
    if (result["bloom.backgroundOpacity"] !== undefined) {
      invertedOpacity = 1 - result["bloom.backgroundOpacity"];
    } else {
      invertedOpacity = 0.5;
    }

    let backgroundStyle;
    if (result["bloom.gifBackgroundUrl"]) {
      backgroundStyle = "rgb(0, 0, 0)";
    } else {
      backgroundStyle = result["bloom.backgroundImage"]
        ? `linear-gradient(rgba(0,0,0,${invertedOpacity}), rgba(0,0,0,${invertedOpacity})), url(${result["bloom.backgroundImage"]})`
        : `url(${defaultBgUrl})`;
    }

    Object.assign(el.style, {
      position: "fixed",
      width: "330px",
      minHeight: "220px",
      display: "flex",
      flexDirection: "column",
      background: backgroundStyle,
      backgroundSize: "cover",
      backgroundPosition: "center",
      borderRadius: "10px",
      padding: "0 8px 8px 8px",
      boxShadow: "0 4px 12px rgba(0, 0, 0, 0.4)",
      zIndex: 1000,
      fontFamily: "Suisse Intl Medium, sans-serif",
      color: "#ffffff",
      border: "1px solid #5e5e68",
      lineHeight: "normal",
    });

    el.classList.remove("has-gif-background");
    const existingOverlay = el.querySelector(".gif-background-overlay");
    if (existingOverlay) {
      el.removeChild(existingOverlay);
    }

    if (result["bloom.gifBackgroundUrl"]) {
      el.classList.add("has-gif-background");

      let styleEl = document.getElementById("bloom-gif-style");
      if (!styleEl) {
        styleEl = document.createElement("style");
        styleEl.id = "bloom-gif-style";
        document.head.appendChild(styleEl);
      }

      const opacity =
        result["bloom.backgroundOpacity"] !== undefined
          ? result["bloom.backgroundOpacity"]
          : 0.5;

      styleEl.textContent = `
        .has-gif-background::before {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          background-image: url(${result["bloom.gifBackgroundUrl"]});
          background-size: cover;
          background-position: center;
          border-radius: 9px;
          opacity: ${opacity};
          pointer-events: none;
          z-index: -1;
        }
      `;
    }

    resolve();
  });
}

function styleSideDiv(el) {
  Object.assign(el.style, {
    display: "flex",
    flexDirection: "column",
    gap: "8px",
    width: "100%",
    background: "rgba(0, 0, 0, 0.3)",
    borderRadius: "8px",
    padding: "12px",
    border: "1px solid #5e5e68",
  });
}

function styleLabelText(el) {
  Object.assign(el.style, {
    fontSize: "12px",
    fontWeight: "600",
    color: "#ffffff",
    background: "transparent",
    borderRadius: "4px",
    padding: "2px 6px",
    margin: "0",
    display: "inline-block",
  });
}

function styleDropdown(select) {
  Object.assign(select.style, {
    background: "rgba(0, 0, 0, 0.3)",
    color: "#FFFFFF",
    border: "1px solid #5e5e68",
    borderRadius: "5px",
    padding: "6px 28px 6px 10px",
    cursor: "pointer",
    fontSize: "12px",
    fontWeight: "500",
    outline: "none",
    WebkitAppearance: "none",
    appearance: "none",
    backgroundImage: `url('data:image/svg+xml;utf8,<svg fill="%23EEA7ED" height="14" viewBox="0 0 24 24" width="14" xmlns="http://www.w3.org/2000/svg"><path d="M7 10l5 5 5-5z"/></svg>')`,
    backgroundRepeat: "no-repeat",
    backgroundPosition: "right 8px center",
    backgroundSize: "12px",
    transition: "all 0.2s ease",
    minWidth: "80px",
    maxWidth: "120px",
  });

  select.addEventListener("mouseenter", () => {
    select.style.borderColor = "#EEA7ED";
  });
  select.addEventListener("mouseleave", () => {
    if (document.activeElement !== select) {
      select.style.borderColor = "#5e5e68";
    }
  });
  select.addEventListener("focus", () => {
    select.style.borderColor = "#EEA7ED";
  });
  select.addEventListener("blur", () => {
    select.style.borderColor = "#5e5e68";
  });
}

function styleButton(btn, side, isAmt) {
  const color =
    side === "buy" ? "#00ffc1" : side === "sell" ? "#f93d3d" : "#EEA7ED";
  const padding = isAmt ? "8px" : "6px";

  Object.assign(btn.style, {
    border: `1px solid ${color}`,
    background: "transparent",
    color,
    borderRadius: "5px",
    cursor: "pointer",
    fontWeight: "600",
    fontSize: "12px",
    transition: "all 0.2s ease",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    padding,
    minWidth: "50px",
    textAlign: "center",
    whiteSpace: "nowrap",
    maxWidth: "80px",
  });

  btn.addEventListener("mouseenter", () => {
    btn.style.background = color;
    btn.style.color = "#1d2040";
    btn.style.transform = "translateY(-1px)";
  });
  btn.addEventListener("mouseleave", () => {
    btn.style.background = "transparent";
    btn.style.color = color;
    btn.style.transform = "translateY(0)";
  });
}

function styleInput(input) {
  Object.assign(input.style, {
    background: "none",
    border: "1px solid #5e5e68",
    borderRadius: "5px",
    color: "#fff",
    fontSize: "12px",
    outline: "none",
    transition: "all 0.2s",
    padding: "6px",
    margin: "0",
    boxSizing: "border-box",
    width: "100%",
  });

  input.addEventListener("focus", () => {
    input.style.border = "1px solid #EEA7ED";
  });
  input.addEventListener("blur", () => {
    input.style.border = "1px solid #5e5e68";
  });
}

function styleUtilityButton(btn) {
  Object.assign(btn.style, {
    flex: "1",
    border: "1px solid #EEA7ED",
    background: "transparent",
    color: "#EEA7ED",
    borderRadius: "5px",
    cursor: "pointer",
    fontWeight: "600",
    fontSize: "12px",
    transition: "all 0.2s ease",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "6px",
    textAlign: "center",
    whiteSpace: "nowrap",
    maxWidth: "120px",
  });

  btn.addEventListener("mouseenter", () => {
    btn.style.opacity = "0.8";
    btn.style.transform = "translateY(-1px)";
  });
  btn.addEventListener("mouseleave", () => {
    btn.style.opacity = "1";
    btn.style.transform = "translateY(0)";
  });
}

function initializePanelDrag(panelRoot, storageKey) {
  let panelDragOffsetX = 0;
  let panelDragOffsetY = 0;
  let panelDragging = false;
  let lastMouseX = 0;
  let lastMouseY = 0;

  let panelDragAnimationId;
  let dragOverlay = null;

  const handleMousedown = (evt) => {
    const headerEl = panelRoot.firstChild;
    if (evt.target === headerEl || headerEl.contains(evt.target)) {
      if (isQuickPanelHidden) return;

      panelDragging = true;
      panelDragOffsetX = evt.clientX - panelRoot.getBoundingClientRect().left;
      panelDragOffsetY = evt.clientY - panelRoot.getBoundingClientRect().top;
      lastMouseX = evt.clientX;
      lastMouseY = evt.clientY;
      panelRoot.style.userSelect = "none";

      createDragOverlay();
      initiatePanelDragAnimation();

      document.addEventListener("mousemove", handleMousemove);
      document.addEventListener("mouseup", handleMouseup);
    }
  };

  const handleMousemove = (evt) => {
    if (!panelDragging) return;
    lastMouseX = evt.clientX;
    lastMouseY = evt.clientY;
  };

  const initiatePanelDragAnimation = () => {
    const updatePosition = () => {
      if (!panelDragging) return;

      const { x: scaleX = 1, y: scaleY = 1 } = JSON.parse(
        panelRoot.dataset.scaleFactors || '{"x":1,"y":1}'
      );

      let left = lastMouseX - panelDragOffsetX;
      let top = lastMouseY - panelDragOffsetY;

      const scaledWidth = panelRoot.offsetWidth * scaleX;
      const scaledHeight = panelRoot.offsetHeight * scaleY;

      const maxLeft = window.innerWidth - scaledWidth;
      const maxTop = window.innerHeight - scaledHeight;

      left = Math.min(Math.max(left, 0), maxLeft);
      top = Math.min(Math.max(top, 0), maxTop);

      panelRoot.style.left = `${left}px`;
      panelRoot.style.top = `${top}px`;

      panelDragAnimationId = requestAnimationFrame(updatePosition);
    };

    stopPanelDragAnimation();
    panelDragAnimationId = requestAnimationFrame(updatePosition);
  };

  const stopPanelDragAnimation = () => {
    if (panelDragAnimationId) {
      cancelAnimationFrame(panelDragAnimationId);
      panelDragAnimationId = null;
    }
  };

  const handleMouseup = async () => {
    panelDragging = false;
    panelRoot.style.userSelect = "";

    document.removeEventListener("mousemove", handleMousemove);
    document.removeEventListener("mouseup", handleMouseup);

    stopPanelDragAnimation();
    removeDragOverlay();

    let { left, top } = panelRoot.style;
    if (!left || left === "auto") {
      left = panelRoot.getBoundingClientRect().left + "px";
    }
    if (!top || top === "auto") {
      top = panelRoot.getBoundingClientRect().top + "px";
    }

    await chrome.storage.local.set({ [storageKey]: { left, top } });
  };

  function createDragOverlay() {
    dragOverlay = document.createElement("div");
    Object.assign(dragOverlay.style, {
      position: "fixed",
      top: 0,
      left: 0,
      width: "100vw",
      height: "100vh",
      zIndex: 999999,
      cursor: "move",
      background: "transparent",
    });
    document.body.appendChild(dragOverlay);
  }

  function removeDragOverlay() {
    if (dragOverlay && dragOverlay.parentNode) {
      dragOverlay.parentNode.removeChild(dragOverlay);
      dragOverlay = null;
    }
  }

  panelRoot.bloomDragHandler = handleMousedown;
  panelRoot.addEventListener("mousedown", panelRoot.bloomDragHandler);
}

async function restoreBloomPanelPosition(el, storageKey) {
  const { [storageKey]: savedPos } = await chrome.storage.local.get(storageKey);
  if (savedPos) {
    el.style.left = savedPos.left;
    el.style.top = savedPos.top;
  } else {
    el.style.left = "100px";
    el.style.top = "100px";
  }
  el.style.visibility = "visible";
}

function removeBloomQuickPanels() {
  const previousQuickPanels = document.querySelectorAll(".bloomModalContainer");
  previousQuickPanels.forEach((panel) => {
    panel.remove();
  });
}

async function initializePanelResize(panelRoot, storageKey) {
  let { [storageKey]: savedScale } = await chrome.storage.local.get(storageKey);
  let initialScale = 1.0;
  if (savedScale && typeof savedScale.x === "number") {
    initialScale = parseFloat(savedScale.x) || 1.0;
  }

  const resizeHandle = document.createElement("div");
  Object.assign(resizeHandle.style, {
    position: "absolute",
    width: "32px",
    height: "32px",
    right: "-8px",
    bottom: "-12px",
    cursor: "nwse-resize",
    zIndex: 10000,
    background: `url("${chrome.runtime.getURL(
      "src/public/assets/images/resize.svg"
    )}") no-repeat center center`,
    backgroundSize: "24px",
    overflow: "hidden",
    boxSizing: "border-box",
    borderRadius: "6px",
  });

  const resizeWrapper = document.createElement("div");
  Object.assign(resizeWrapper.style, {
    position: "absolute",
    width: "16px",
    height: "16px",
    right: "0px",
    bottom: "0px",
    overflow: "hidden",
    zIndex: 10000,
  });
  resizeWrapper.appendChild(resizeHandle);
  panelRoot.appendChild(resizeWrapper);

  let isResizing = false;
  let startRect = null;
  let startScale = 1.0;

  function onMouseDown(evt) {
    evt.preventDefault();
    evt.stopPropagation();
    isResizing = true;

    startRect = panelRoot.getBoundingClientRect();
    const { x } = JSON.parse(panelRoot.dataset.scaleFactors);

    startScale = x;

    createResizeOverlay();
    document.addEventListener("mousemove", onMouseMove);
    document.addEventListener("mouseup", onMouseUp);
  }

  function onMouseMove(evt) {
    if (!isResizing) return;

    const currentX = evt.clientX;
    const currentY = evt.clientY;

    const rawScaleX =
      (currentX - startRect.left) / (startRect.width / startScale);
    const rawScaleY =
      (currentY - startRect.top) / (startRect.height / startScale);

    const newScale = Math.min(rawScaleX, rawScaleY);

    const minScale = 0.7;
    if (newScale < minScale) {
      return;
    }
    const maxScale = 2.0;
    if (newScale > maxScale) {
      return;
    }

    panelRoot.dataset.scaleFactors = JSON.stringify({
      x: newScale,
      y: newScale,
    });
    panelRoot.style.transform = `scale(${newScale}, ${newScale})`;
  }

  async function onMouseUp() {
    isResizing = false;
    removeResizeOverlay();
    document.removeEventListener("mousemove", onMouseMove);
    document.removeEventListener("mouseup", onMouseUp);

    const { x, y } = JSON.parse(panelRoot.dataset.scaleFactors);
    await chrome.storage.local.set({ [storageKey]: { x, y } });
  }

  let resizeOverlay = null;
  function createResizeOverlay() {
    resizeOverlay = document.createElement("div");
    Object.assign(resizeOverlay.style, {
      position: "fixed",
      top: 0,
      left: 0,
      width: "100vw",
      height: "100vh",
      zIndex: 999999,
      cursor: "nwse-resize",
      background: "transparent",
    });
    document.body.appendChild(resizeOverlay);
  }

  function removeResizeOverlay() {
    if (resizeOverlay && resizeOverlay.parentNode) {
      resizeOverlay.parentNode.removeChild(resizeOverlay);
      resizeOverlay = null;
    }
  }

  resizeHandle.addEventListener("mousedown", onMouseDown);
}

async function restoreBloomPanelScale(el, storageKey) {
  const { [storageKey]: savedScale } = await chrome.storage.local.get(
    storageKey
  );
  let { x, y } = { x: 1, y: 1 };
  if (savedScale) {
    x = savedScale.x;
    y = savedScale.y;
  }
  el.dataset.scaleFactors = JSON.stringify({ x, y });
  if (!isQuickPanelHidden) {
    el.style.transform = `scale(${x}, ${y})`;
    el.style.transformOrigin = "top left";
  }
}

function showButtonClickFeedback(btn, text, side, status, isAmt = false) {
  let newText;
  switch (status) {
    case "pending":
      newText = "...";
      break;
    case "success":
      newText = "✔";
      break;
    case "error":
      newText = "✘";
      break;
  }
  btn.textContent = newText;

  const highlightColor = side === "buy" ? "#00ffc1" : "#f93d3d";

  btn.style.backgroundColor = highlightColor;
  btn.style.color = "#1d2040";

  setTimeout(() => {
    btn.textContent = text;
    styleButton(btn, side, isAmt);
  }, 1500);
}

function addHideUnhideBehavior(container, initialHiddenState, containerHeight) {
  const originalTransition = "bottom 0.3s ease, right 0.3s ease";
  const showMargin = 48;
  const hoverMargin = 72;

  isQuickPanelHidden = Boolean(initialHiddenState);

  container.style.transition = originalTransition;

  const minimizeBtn = document.createElement("button");
  minimizeBtn.textContent = isQuickPanelHidden ? "⛶" : "–";
  Object.assign(minimizeBtn.style, {
    background: "transparent",
    border: "none",
    cursor: "pointer",
    fontSize: "20px",
    color: "#e5ace5",
    marginRight: "4px",
    marginLeft: "8px",
    padding: "0 4px",
  });

  const header = container.firstChild;
  header.appendChild(minimizeBtn);

  if (!isQuickPanelHidden) {
    initializePanelDrag(container, `bloom.positionBeforeHide.${platform}`);
    header.style.cursor = "move";
  } else {
    container.style.transform = "scale(1)";
    header.style.cursor = "default";
  }

  minimizeBtn.addEventListener("mousedown", (evt) => {
    evt.stopPropagation();
  });
  minimizeBtn.addEventListener("click", async (evt) => {
    evt.stopPropagation();
    evt.preventDefault();
    if (!isQuickPanelHidden) {
      hideContainer();
    } else {
      unhideContainer();
    }
  });

  document.addEventListener("keydown", (evt) => {
    if ((evt.ctrlKey || evt.metaKey) && evt.key.toLowerCase() === "b") {
      evt.stopPropagation();
      evt.preventDefault();
      if (isQuickPanelHidden) {
        unhideContainer();
      } else {
        hideContainer();
      }
    }
  });

  container.addEventListener("mouseenter", () => {
    if (isQuickPanelHidden) {
      const bottomPos = -(containerHeight - hoverMargin);
      container.style.bottom = bottomPos + "px";
    }
  });

  container.addEventListener("mouseleave", () => {
    if (isQuickPanelHidden) {
      const bottomPos = -(containerHeight - showMargin);
      container.style.bottom = bottomPos + "px";
    }
  });

  function hideContainer() {
    isQuickPanelHidden = true;
    chrome.storage.local.set({ [`bloom.hiddenState.${platform}`]: true });

    let { left, top } = container.style;
    if (!left || left === "auto") {
      left = container.getBoundingClientRect().left + "px";
    }
    if (!top || top === "auto") {
      top = container.getBoundingClientRect().top + "px";
    }
    chrome.storage.local.set({
      [`bloom.positionBeforeHide.${platform}`]: { left, top },
    });

    container.style.height = container.offsetHeight + "px";
    container.style.transition = "opacity 0.2s ease";
    container.style.opacity = "0";

    setTimeout(() => {
      minimizeBtn.textContent = "⛶";
      header.style.cursor = "default";

      container.style.transition = "none";
      container.style.height = "";
      container.style.inset = "";
      container.style.top = "auto";
      container.style.left = "auto";
      container.style.bottom = "auto";
      container.style.right = "20px";
      const bottomPos = -(containerHeight - showMargin);
      container.style.bottom = bottomPos + "px";

      setTimeout(() => {
        container.style.transition = "opacity 0.2s ease";
        container.style.opacity = "1";
        container.style.transform = `scale(1)`;
        setTimeout(() => {
          container.style.transition = originalTransition;
        }, 200);
      }, 0);
    }, 200);
  }

  function unhideContainer() {
    isQuickPanelHidden = false;
    chrome.storage.local.set({ [`bloom.hiddenState.${platform}`]: false });

    container.style.height = container.offsetHeight + "px";
    container.style.transition = "opacity 0.2s ease";
    container.style.opacity = "0";

    setTimeout(() => {
      minimizeBtn.textContent = "–";
      header.style.cursor = "move";

      container.style.transition = "none";
      container.style.height = "";
      container.style.inset = "";
      container.style.right = "auto";
      container.style.bottom = "auto";
      container.style.top = "";
      container.style.left = "";
      restoreBloomPanelPosition(
        container,
        `bloom.positionBeforeHide.${platform}`
      );

      setTimeout(() => {
        container.style.transition = "opacity 0.2s ease";
        container.style.opacity = "1";

        initializePanelDrag(container, `bloom.positionBeforeHide.${platform}`);
        restoreBloomPanelScale(container, `bloom.scaleFactor.${platform}`);

        setTimeout(() => {
          container.style.transition = originalTransition;
        }, 200);
      }, 0);
    }, 200);
  }
}
