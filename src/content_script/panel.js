let isQuickPanelHidden = false;
let chosenRegion = "EU1";

async function createWalletSelector(bloomWallets, updateCallback = null, compact = false) {
  const walletSelectContainer = document.createElement("div");
  Object.assign(walletSelectContainer.style, {
    position: "relative",
    width: "100%",
  });

  const walletSelectButton = document.createElement("button");
  styleDropdown(walletSelectButton);
  walletSelectButton.style.width = "100%";
  walletSelectButton.style.textAlign = "left";
  walletSelectButton.style.cursor = "pointer";
  walletSelectButton.style.background = "rgba(0, 0, 0, 0.3)";
  walletSelectButton.style.overflow = "hidden";
  walletSelectButton.style.textOverflow = "ellipsis";
  walletSelectButton.style.whiteSpace = "nowrap";
  walletSelectButton.style.backgroundImage = `url('data:image/svg+xml;utf8,<svg fill="%23EEA7ED" height="14" viewBox="0 0 24 24" width="14" xmlns="http://www.w3.org/2000/svg"><path d="M7 10l5 5 5-5z"/></svg>')`;
  walletSelectButton.style.backgroundRepeat = "no-repeat";
  walletSelectButton.style.backgroundPosition = "right 8px center";
  walletSelectButton.style.backgroundSize = "12px";

  if (compact) {
    walletSelectButton.style.fontSize = "11px";
    walletSelectButton.style.padding = "4px 24px 4px 8px";
  }

  const updateWalletButtonText = () => {
    if (!Array.isArray(bloomWallets) || bloomWallets.length === 0) {
      walletSelectButton.textContent = "No Wallets";
      return;
    }

    const activeWallets = bloomWallets.filter((w) => w.spot_active);
    if (activeWallets.length === 0) {
      walletSelectButton.textContent = compact ? "Select" : "Select Wallets";
    } else {
      if (compact && activeWallets.length > 2) {
        walletSelectButton.textContent = `${activeWallets.length} wallets`;
      } else {
        const prefix = compact ? "" : `${activeWallets.length} - `;
        const names = activeWallets.map((w) => w.label).join(", ");
        const maxLength = compact ? 15 : 40;
        const displayNames = names.length > maxLength ? names.substring(0, maxLength) + "..." : names;
        walletSelectButton.textContent = prefix + displayNames;
      }
    }
  };

  updateWalletButtonText();

  const walletDropdown = document.createElement("div");
  Object.assign(walletDropdown.style, {
    position: "absolute",
    top: "100%",
    left: "0",
    right: "0",
    background: "rgba(15, 15, 20, 0.98)",
    backdropFilter: "blur(10px)",
    WebkitBackdropFilter: "blur(10px)",
    border: "1px solid rgba(238, 167, 237, 0.2)",
    borderRadius: "8px",
    marginTop: "4px",
    zIndex: "10001",
    maxHeight: "240px",
    overflowY: "auto",
    overflowX: "hidden",
    display: "none",
    boxShadow:
      "0 8px 32px rgba(0, 0, 0, 0.4), 0 0 0 1px rgba(238, 167, 237, 0.1)",
    transition: "all 0.2s cubic-bezier(0.16, 1, 0.3, 1)",
  });

  if (Array.isArray(bloomWallets) && bloomWallets.length > 0) {
    bloomWallets.forEach((wallet, index) => {
      const walletOption = document.createElement("div");
      Object.assign(walletOption.style, {
        padding: compact ? "6px 12px" : "8px 16px",
        cursor: "pointer",
        display: "flex",
        alignItems: "center",
        gap: compact ? "8px" : "12px",
        fontSize: compact ? "12px" : "13px",
        color: "#ffffff",
        borderBottom:
          index < bloomWallets.length - 1
            ? "1px solid rgba(94, 94, 104, 0.3)"
            : "none",
        transition: "all 0.15s cubic-bezier(0.16, 1, 0.3, 1)",
        position: "relative",
      });

      const checkboxContainer = document.createElement("div");
      Object.assign(checkboxContainer.style, {
        position: "relative",
        width: compact ? "16px" : "18px",
        height: compact ? "16px" : "18px",
        flexShrink: "0",
      });

      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = wallet.spot_active;
      Object.assign(checkbox.style, {
        position: "absolute",
        opacity: "0",
        width: "100%",
        height: "100%",
        cursor: "pointer",
        margin: "0",
      });

      const checkboxVisual = document.createElement("div");
      Object.assign(checkboxVisual.style, {
        width: compact ? "16px" : "18px",
        height: compact ? "16px" : "18px",
        borderRadius: "4px",
        border: wallet.spot_active
          ? "2px solid #00ffc1"
          : "2px solid rgba(238, 167, 237, 0.4)",
        background: wallet.spot_active ? "#00ffc1" : "transparent",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        transition: "all 0.2s cubic-bezier(0.16, 1, 0.3, 1)",
        position: "relative",
      });

      if (wallet.spot_active) {
        const checkmark = document.createElement("div");
        checkmark.innerHTML = "✓";
        Object.assign(checkmark.style, {
          color: "#1d2040",
          fontSize: compact ? "10px" : "12px",
          fontWeight: "bold",
          lineHeight: "1",
        });
        checkboxVisual.appendChild(checkmark);
      }

      checkboxContainer.appendChild(checkbox);
      checkboxContainer.appendChild(checkboxVisual);

      const walletLabel = document.createElement("span");
      walletLabel.textContent = wallet.label;
      Object.assign(walletLabel.style, {
        flex: "1",
        overflow: "hidden",
        textOverflow: "ellipsis",
        whiteSpace: "nowrap",
        fontWeight: "500",
        letterSpacing: "0.01em",
      });

      walletOption.appendChild(checkboxContainer);
      walletOption.appendChild(walletLabel);

      walletOption.addEventListener("mouseenter", () => {
        walletOption.style.backgroundColor = "rgba(238, 167, 237, 0.12)";
        walletOption.style.borderLeft = "3px solid rgba(238, 167, 237, 0.6)";
        walletOption.style.paddingLeft = compact ? "9px" : "13px";
        if (!wallet.spot_active) {
          checkboxVisual.style.borderColor = "rgba(238, 167, 237, 0.6)";
          checkboxVisual.style.background = "rgba(238, 167, 237, 0.05)";
        }
      });

      walletOption.addEventListener("mouseleave", () => {
        walletOption.style.backgroundColor = "transparent";
        walletOption.style.borderLeft = "none";
        walletOption.style.paddingLeft = compact ? "12px" : "16px";
        if (!wallet.spot_active) {
          checkboxVisual.style.borderColor = "rgba(238, 167, 237, 0.4)";
          checkboxVisual.style.background = "transparent";
        }
      });

      walletOption.addEventListener("click", async (e) => {
        e.stopPropagation();

        checkbox.checked = !checkbox.checked;
        wallet.spot_active = checkbox.checked;

        if (wallet.spot_active) {
          checkboxVisual.style.borderColor = "#00ffc1";
          checkboxVisual.style.background = "#00ffc1";

          const checkmark = document.createElement("div");
          checkmark.innerHTML = "✓";
          Object.assign(checkmark.style, {
            color: "#1d2040",
            fontSize: compact ? "10px" : "12px",
            fontWeight: "bold",
            lineHeight: "1",
          });
          checkboxVisual.innerHTML = "";
          checkboxVisual.appendChild(checkmark);
        } else {
          checkboxVisual.style.borderColor = "rgba(238, 167, 237, 0.4)";
          checkboxVisual.style.background = "transparent";
          checkboxVisual.innerHTML = "";
        }

        await chrome.storage.local.set({ "bloom.wallets": bloomWallets });

        updateWalletButtonText();

        if (updateCallback) {
          updateCallback(bloomWallets);
        }
      });

      walletDropdown.appendChild(walletOption);
    });
  } else {
    const noWalletsOption = document.createElement("div");
    Object.assign(noWalletsOption.style, {
      padding: compact ? "8px 12px" : "12px 16px",
      fontSize: compact ? "12px" : "13px",
      color: "rgba(255, 255, 255, 0.6)",
      textAlign: "center",
      fontStyle: "italic",
    });
    noWalletsOption.textContent = "No wallets configured";
    walletDropdown.appendChild(noWalletsOption);
  }

  walletSelectButton.addEventListener("mousedown", (evt) => {
    evt.stopPropagation();
  });

  walletSelectButton.addEventListener("click", (e) => {
    e.stopPropagation();
    const isVisible = walletDropdown.style.display === "block";
    walletDropdown.style.display = isVisible ? "none" : "block";

    document.querySelectorAll(".bloom-wallet-dropdown").forEach(dropdown => {
      if (dropdown !== walletDropdown) {
        dropdown.style.display = "none";
      }
    });
  });

  const closeHandler = (e) => {
    if (!walletSelectContainer.contains(e.target)) {
      walletDropdown.style.display = "none";
    }
  };
  document.addEventListener("click", closeHandler);

  walletDropdown.classList.add("bloom-wallet-dropdown");
  walletSelectContainer.appendChild(walletSelectButton);
  walletSelectContainer.appendChild(walletDropdown);

  return {
    container: walletSelectContainer,
    updateWalletButtonText,
    destroy: () => {
      document.removeEventListener("click", closeHandler);
    }
  };
}

async function addBloomQuickPanel(getPoolId, getTokenMint, tabId) {
  try {
    const {
      "bloom.presets": bloomPresets,
      "bloom.activePreset": activeBloomPreset,
      [`bloom.hiddenState.${platform}`]: hiddenState,
      "bloom.activeRegion": activeRegion,
      "bloom.wallets": bloomWallets,
      "bloom.walletSettings": walletSettings,
    } = await chrome.storage.local.get([
      "bloom.presets",
      "bloom.activePreset",
      `bloom.hiddenState.${platform}`,
      "bloom.activeRegion",
      "bloom.wallets",
      "bloom.walletSettings",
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
      flexDirection: "column",
      gap: "8px",
      marginBottom: "8px",
      paddingBottom: "8px",
      paddingTop: "8px",
      borderBottom: "1px solid #5e5e68",
    });

    const headerFirstRow = document.createElement("div");
    Object.assign(headerFirstRow.style, {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      width: "100%",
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
      let presetSelector = document.createElement("select");
      styleDropdown(presetSelector);

      bloomPresets.forEach((pst) => {
        const option = document.createElement("option");
        option.value = pst.label;
        option.textContent = pst.label;
        presetSelector.appendChild(option);
      });

      if (chosenPreset) {
        presetSelector.value = chosenPreset.label;
      }

      presetSelector.addEventListener("mousedown", (evt) => {
        evt.stopPropagation();
      });
      presetSelector.addEventListener("change", async (e) => {
        const newLabel = e.target.value;
        const newPreset = bloomPresets.find((p) => p.label === newLabel);
        if (!newPreset) return;
        await chrome.storage.local.set({ "bloom.activePreset": newLabel });
        chosenPreset = newPreset;
        updateBloomModalUI(
          newPreset,
          bodyWrapper,
          regionSelect,
          getPoolId,
          getTokenMint,
          tabId
        );
      });

      headerLeft.appendChild(presetSelector);
    }

    const regionSelect = document.createElement("select");
    styleDropdown(regionSelect);

    ["EU1", "US1"].forEach((region) => {
      const opt = document.createElement("option");
      opt.value = region;
      opt.textContent = region;
      regionSelect.appendChild(opt);
    });
    regionSelect.value = chosenRegion;

    regionSelect.addEventListener("mousedown", (evt) => {
      evt.stopPropagation();
    });

    regionSelect.addEventListener("change", async (e) => {
      chosenRegion = e.target.value;
      await chrome.storage.local.set({ "bloom.activeRegion": chosenRegion });
    });

    headerLeft.appendChild(regionSelect);

    const headerRight = document.createElement("div");
    Object.assign(headerRight.style, {
      display: "flex",
      alignItems: "center",
      gap: "4px",
    });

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
    headerRight.appendChild(settingsBtn);

    const splitTokensBtn = document.createElement("button");
    splitTokensBtn.textContent = "🔀";
    splitTokensBtn.title = "Split Tokens";
    Object.assign(splitTokensBtn.style, {
      background: "transparent",
      border: "none",
      cursor: "pointer",
      fontSize: "16px",
      color: "#e5ace5",
      padding: "0 4px",
      lineHeight: "1.15",
    });
    splitTokensBtn.addEventListener("mousedown", (evt) => {
      evt.stopPropagation();
    });
    splitTokensBtn.addEventListener("click", async () => {
      await showSplitTokensPopup(getTokenMint);
    });
    headerRight.appendChild(splitTokensBtn);

    headerFirstRow.appendChild(headerLeft);
    headerFirstRow.appendChild(headerRight);

    const separator = document.createElement("div");
    Object.assign(separator.style, {
      width: "100%",
      height: "1px",
      background: "#5e5e68",
      margin: "0",
    });

    const walletSelector = await createWalletSelector(bloomWallets, (updatedWallets) => {
      chrome.storage.local.set({ "bloom.wallets": updatedWallets });
    });

    header.appendChild(headerFirstRow);
    header.appendChild(separator);
    header.appendChild(walletSelector.container);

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

    await updateBloomModalUI(
      chosenPreset,
      bodyWrapper,
      regionSelect,
      getPoolId,
      getTokenMint,
      tabId
    );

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

    addHideUnhideBehavior(container, hiddenState, containerHeight, headerRight);
    initializePanelResize(container, `bloom.scaleFactor.${platform}`);
    restoreBloomPanelScale(container, `bloom.scaleFactor.${platform}`);

    container.style.pointerEvents = "auto";
  } catch (error) {
    console.error("Failed to add Bloom popup:", error);
  }
}

function addHideUnhideBehavior(
  container,
  initialHiddenState,
  containerHeight,
  headerRight
) {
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
    padding: "0 4px",
  });

  const header = container.firstChild;
  headerRight.appendChild(minimizeBtn);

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

async function updateBloomModalUI(
  preset,
  bodyWrapper,
  regionSelect,
  getPoolId,
  getTokenMint,
  tabId,
  isQuickPanel = false
) {
  bodyWrapper.innerHTML = "";

  const buySide = document.createElement("div");
  styleSideDiv(buySide, isQuickPanel);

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

      const poolId = await getPoolId();
      if (!poolId) {
        showButtonClickFeedback(btn, text, "buy", "error", true);
        return;
      }

      let submitted = false;
      let availableRegions = ["EU1", "US1"];
      while (!submitted && availableRegions.length) {
        const swapPayload = {
          selectedRegion: chosenRegion,
          address: poolId,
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
          regionSelect.value = chosenRegion;
          await chrome.storage.local.set({
            "bloom.activeRegion": chosenRegion,
          });
          showButtonClickFeedback(btn, text, "buy", "error", true);
          break;
        } else {
          showSwapToast({ status: 4, side: "Buy", error: buyOrder?.error });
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

    const poolId = await getPoolId();
    if (!poolId) {
      showButtonClickFeedback(manualBuyBtn, buyText, "buy", "error", true);
      return;
    }

    let submitted = false;
    let availableRegions = ["EU1", "US1"];
    while (!submitted && availableRegions.length) {
      const swapPayload = {
        selectedRegion: chosenRegion,
        address: poolId,
        authToken: token,
        amount: val,
        side: "Buy",
        selectedPreset: preset,
      };
      const buyOrder = await executeSwap(swapPayload, tabId);
      if (buyOrder?.success) {
        submitted = true;
      } else if (buyOrder?.error === "timeout") {
        showSwapToast({ status: 4, side: "Buy" });
        availableRegions.splice(availableRegions.indexOf(chosenRegion), 1);
        chosenRegion = availableRegions[0];
        regionSelect.value = chosenRegion;
        await chrome.storage.local.set({ "bloom.activeRegion": chosenRegion });
        showButtonClickFeedback(manualBuyBtn, buyText, "buy", "error", true);
        break;
      } else {
        showSwapToast({ status: 4, side: "Buy", error: buyOrder?.error });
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
  styleSideDiv(sellSide, isQuickPanel);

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

      const poolId = await getPoolId();
      if (!poolId) {
        showButtonClickFeedback(btn, text, "sell", "error", true);
        return;
      }

      let submitted = false;
      let availableRegions = ["EU1", "US1"];
      while (!submitted && availableRegions.length) {
        const swapPayload = {
          selectedRegion: chosenRegion,
          address: poolId,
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
          regionSelect.value = chosenRegion;
          await chrome.storage.local.set({
            "bloom.activeRegion": chosenRegion,
          });
          showButtonClickFeedback(btn, text, "sell", "error", true);
          break;
        } else {
          showSwapToast({ status: 4, side: "Sell", error: sellOrder?.error });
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

    const poolId = await getPoolId();
    if (!poolId) {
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
        address: poolId,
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
        regionSelect.value = chosenRegion;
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
        showSwapToast({ status: 4, side: "Sell", error: sellOrder?.error });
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

    const poolId = await getPoolId();
    if (!poolId) {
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
        address: poolId,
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
      } else if (sellOrder?.status === "timeout") {
        showSwapToast({ status: 4, side: "Sell" });
        availableRegions.splice(availableRegions.indexOf(chosenRegion), 1);
        chosenRegion = availableRegions[0];
        regionSelect.value = chosenRegion;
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
        showSwapToast({ status: 4, side: "Sell", error: sellOrder?.error });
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

    const poolId = await getPoolId();
    if (!poolId) {
      showButtonClickFeedback(initialsBtn, initialsText, "sell", "error", true);
      return;
    }

    let submitted = false;
    let availableRegions = ["EU1", "US1"];
    while (!submitted && availableRegions.length) {
      const swapPayload = {
        selectedRegion: chosenRegion,
        address: poolId,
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
        regionSelect.value = chosenRegion;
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
        showSwapToast({ status: 4, side: "Sell", error: sellOrder?.error });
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

        const tokenMint = await getTokenMint();
        if (!tokenMint) {
          showButtonClickFeedback(btn, text, btn.dataset.side, "error", true);
          return;
        }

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
            regionSelect.value = chosenRegion;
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
            regionSelect.value = chosenRegion;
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
    justifyContent: "center",
  });

  const sniperButton = document.createElement("button");
  styleUtilityButton(sniperButton);
  sniperButton.textContent = "Create Sniper Task";
  sniperButton.addEventListener("click", async () => {
    const token = await getBloomToken();
    if (!token) return showToast("Log in to the Bloom extension first!");

    const tokenMint = await getTokenMint();
    if (!tokenMint) {
      showButtonClickFeedback(
        sniperButton,
        "Create Sniper Task",
        "snipe",
        "error",
        true
      );
      return;
    }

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
        regionSelect.value = chosenRegion;
        await chrome.storage.local.set({ "bloom.activeRegion": chosenRegion });
        showButtonClickFeedback(
          sniperButton,
          "Create Sniper Task",
          "snipe",
          "error",
          true
        );
        break;
      } else if (snipeOrder?.error === "maintenance") {
        showToast(
          "Region is undergoing maintenance, automatically retrying on next available region!"
        );
        availableRegions.splice(availableRegions.indexOf(chosenRegion), 1);
        chosenRegion = availableRegions[0];
        regionSelect.value = chosenRegion;
        await chrome.storage.local.set({ "bloom.activeRegion": chosenRegion });
        showButtonClickFeedback(
          sniperButton,
          "Create Sniper Task",
          "snipe",
          "error",
          true
        );
      } else {
        showToast("Failed to create sniping task!");
        showButtonClickFeedback(
          sniperButton,
          "Create Sniper Task",
          "snipe",
          "error",
          true
        );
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

    const tokenMint = await getTokenMint();
    if (!tokenMint) {
      showButtonClickFeedback(pnlButton, "Share P&L", "pnl", "error", true);
      return;
    }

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
        regionSelect.value = chosenRegion;
        await chrome.storage.local.set({ "bloom.activeRegion": chosenRegion });
        showButtonClickFeedback(pnlButton, "Share P&L", "pnl", "error", true);
        break;
      } else if (pnl?.error === "maintenance") {
        showToast(
          "Region is undergoing maintenance, automatically retrying on next available region!"
        );
        availableRegions.splice(availableRegions.indexOf(chosenRegion), 1);
        chosenRegion = availableRegions[0];
        regionSelect.value = chosenRegion;
        await chrome.storage.local.set({ "bloom.activeRegion": chosenRegion });
        showButtonClickFeedback(pnlButton, "Share P&L", "pnl", "error", true);
      } else {
        showToast("Failed to share P&L!");
        showButtonClickFeedback(pnlButton, "Share P&L", "pnl", "error", true);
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
      zIndex: platform === "photon" ? 10001 : 1000,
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

      let gifUrl = result["bloom.gifBackgroundUrl"];

      if (platform === "axiom") {
        if (gifUrl && (gifUrl.startsWith("http://") || gifUrl.startsWith("https://"))) {
          const blobUrl = await urlToBlobUrl(gifUrl);
          if (blobUrl) {
            gifUrl = blobUrl;
          }
        }
      }

      styleEl.textContent = `
        .has-gif-background::before {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          background-image: url(${gifUrl});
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

function styleSideDiv(el, isQuickPanel = false) {
  Object.assign(el.style, {
    display: "flex",
    flexDirection: "column",
    gap: "8px",
    background: "rgba(0, 0, 0, 0.3)",
    borderRadius: "8px",
    padding: "12px",
    border: "1px solid #5e5e68",
  });

  if (!isQuickPanel) {
    el.style.width = "100%";
  }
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

function styleButton(btn, side, isAmt, disableMinMaxWidth = false) {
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
    textAlign: "center",
    whiteSpace: "nowrap",
  });

  if (!disableMinMaxWidth) {
    btn.style.minWidth = "50px";
    btn.style.maxWidth = "80px";
  }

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

    const isOnHeader = headerEl.contains(evt.target);
    const isOnInteractiveElement = evt.target.tagName === 'BUTTON' ||
      evt.target.tagName === 'SELECT' ||
      evt.target.tagName === 'INPUT' ||
      evt.target.closest('button') ||
      evt.target.closest('select') ||
      evt.target.closest('input') ||
      evt.target.closest('.bloom-wallet-dropdown');

    if (isOnHeader && !isOnInteractiveElement) {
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

async function showSplitTokensPopup(getTokenMint) {
  const existingPopup = document.querySelector('.bloom-split-tokens-popup');
  if (existingPopup) {
    existingPopup.remove();
    return;
  }

  const { "bloom.wallets": bloomWallets } = await chrome.storage.local.get(["bloom.wallets"]);

  if (!Array.isArray(bloomWallets) || bloomWallets.length < 2) {
    showToast("You need at least 2 wallets to split tokens!");
    return;
  }

  const overlay = document.createElement("div");
  Object.assign(overlay.style, {
    position: "fixed",
    top: "0",
    left: "0",
    width: "100vw",
    height: "100vh",
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    zIndex: "10001",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  });

  const popup = document.createElement("div");
  popup.classList.add('bloom-split-tokens-popup');
  await styleContainer(popup);
  Object.assign(popup.style, {
    position: "relative",
    width: "400px",
    minHeight: "auto",
    maxHeight: "none",
    overflowY: "visible",
    padding: "16px",
  });

  const header = document.createElement("div");
  Object.assign(header.style, {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "20px",
    paddingBottom: "12px",
    borderBottom: "1px solid #5e5e68",
  });

  const title = document.createElement("h3");
  title.textContent = "Split Tokens";
  Object.assign(title.style, {
    margin: "0",
    color: "#f0b3f0",
    fontSize: "18px",
    fontWeight: "600",
  });

  const closeBtn = document.createElement("button");
  closeBtn.textContent = "✕";
  Object.assign(closeBtn.style, {
    background: "transparent",
    border: "none",
    color: "#e5ace5",
    fontSize: "18px",
    cursor: "pointer",
    padding: "0",
    margin: "0",
    lineHeight: "1",
  });
  closeBtn.addEventListener("click", () => overlay.remove());

  header.appendChild(title);
  header.appendChild(closeBtn);

  const content = document.createElement("div");
  Object.assign(content.style, {
    display: "flex",
    flexDirection: "column",
    gap: "18px",
  });

  const senderSection = document.createElement("div");
  const senderLabel = document.createElement("label");
  senderLabel.textContent = "Sender Wallet:";
  styleLabelText(senderLabel);
  Object.assign(senderLabel.style, {
    display: "block",
    marginBottom: "8px",
  });

  const receiversSection = document.createElement("div");
  const receiversLabel = document.createElement("label");
  receiversLabel.textContent = "Receiver Wallets:";
  styleLabelText(receiversLabel);
  Object.assign(receiversLabel.style, {
    display: "block",
    marginBottom: "8px",
  });

  const receiversSelector = await createMultiWalletSelector(bloomWallets);
  receiversSection.appendChild(receiversLabel);
  receiversSection.appendChild(receiversSelector.container);

  const senderSelector = await createSingleWalletSelector(bloomWallets);
  senderSection.appendChild(senderLabel);
  senderSection.appendChild(senderSelector.container);

  const buttonContainer = document.createElement("div");
  Object.assign(buttonContainer.style, {
    display: "flex",
    justifyContent: "center",
    marginBottom: "0",
  });

  const submitBtn = document.createElement("button");
  styleButton(submitBtn, "buy", false, true);
  submitBtn.textContent = "Split Tokens";
  Object.assign(submitBtn.style, {
    padding: "10px 16px",
    fontSize: "13px",
    fontWeight: "600",
    minHeight: "36px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    boxSizing: "border-box",
  });

  submitBtn.addEventListener("click", async () => {
    const sender = senderSelector.getSelectedWallet();
    const receivers = receiversSelector.getSelectedWallets();

    if (!sender) {
      showToast("Please select a sender wallet!");
      return;
    }

    if (!receivers || receivers.length === 0) {
      showToast("Please select at least one receiver wallet!");
      return;
    }

    const token = await getBloomToken();
    if (!token) {
      showSplitToast({
        id: `split-error-${Date.now()}`,
        status: 4,
        side: "Split",
        error: "Log in to the Bloom extension first!"
      });
      return;
    }

    const tokenMint = await getTokenMint();
    if (!tokenMint) {
      showSplitToast({
        id: `split-error-${Date.now()}`,
        status: 4,
        side: "Split",
        error: "Token mint not found!"
      });
      return;
    }

    submitBtn.textContent = "Splitting...";
    submitBtn.disabled = true;

    try {
      const result = await executeSplitTokens({
        token_mint: tokenMint,
        auth_token: token,
        sender: sender,
        receivers: receivers,
      });

      if (result.success) {
        const { "bloom.wallets": bloomWallets } = await chrome.storage.local.get(["bloom.wallets"]);
        const senderWallet = bloomWallets.find(w => w.address === sender);
        const walletLabel = senderWallet?.label || "Unknown wallet";

        if (result.data?.tx_hash) {
          showSplitToast({
            id: `split-${Date.now()}`,
            status: 1,
            side: "Split",
            tx_hash: result.data.tx_hash,
            walletLabel
          });
        } else {
          showSplitToast({
            id: `split-success-${Date.now()}`,
            status: 1,
            side: "Split",
            walletLabel
          });
        }

        overlay.remove();
      } else {
        showSplitToast({
          id: `split-error-${Date.now()}`,
          status: 4,
          side: "Split",
          error: result.error || 'Unknown error',
          walletLabel: "Error"
        });
      }
    } catch (error) {
      showSplitToast({
        id: `split-error-${Date.now()}`,
        status: 4,
        side: "Split",
        error: "Unknown error",
        walletLabel: "Error"
      });
    } finally {
      submitBtn.textContent = "Split Tokens";
      submitBtn.disabled = false;
    }
  });

  buttonContainer.appendChild(submitBtn);

  content.appendChild(senderSection);
  content.appendChild(receiversSection);
  content.appendChild(buttonContainer);

  popup.appendChild(header);
  popup.appendChild(content);
  overlay.appendChild(popup);

  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) {
      overlay.remove();
    }
  });

  document.body.appendChild(overlay);
}

async function createSingleWalletSelector(wallets) {
  const container = document.createElement("div");
  Object.assign(container.style, {
    position: "relative",
    width: "100%",
  });

  const selectButton = document.createElement("button");
  styleDropdown(selectButton);
  selectButton.style.width = "100%";
  selectButton.style.textAlign = "left";
  selectButton.textContent = "Select sender wallet";

  const dropdown = document.createElement("div");
  Object.assign(dropdown.style, {
    position: "absolute",
    top: "100%",
    left: "0",
    right: "0",
    background: "rgba(15, 15, 20, 0.98)",
    backdropFilter: "blur(10px)",
    WebkitBackdropFilter: "blur(10px)",
    border: "1px solid rgba(238, 167, 237, 0.2)",
    borderRadius: "8px",
    marginTop: "4px",
    zIndex: "10002",
    display: "none",
    boxShadow: "0 8px 32px rgba(0, 0, 0, 0.4), 0 0 0 1px rgba(238, 167, 237, 0.1)",
  });

  dropdown.classList.add("bloom-single-wallet-dropdown");

  let selectedWallet = null;
  let availableWallets = [...wallets];

  function updateDropdown() {
    dropdown.innerHTML = "";

    availableWallets.forEach((wallet, index) => {
      const option = document.createElement("div");
      Object.assign(option.style, {
        padding: "6px 12px",
        cursor: "pointer",
        fontSize: "12px",
        color: "#ffffff",
        borderBottom: index < availableWallets.length - 1 ? "1px solid rgba(94, 94, 104, 0.3)" : "none",
        transition: "all 0.15s cubic-bezier(0.16, 1, 0.3, 1)",
      });

      option.textContent = wallet.label;

      option.addEventListener("mouseenter", () => {
        option.style.backgroundColor = "rgba(238, 167, 237, 0.12)";
      });

      option.addEventListener("mouseleave", () => {
        option.style.backgroundColor = "transparent";
      });

      option.addEventListener("click", (e) => {
        e.stopPropagation();
        selectedWallet = wallet.address;
        selectButton.textContent = wallet.label;
        dropdown.style.display = "none";
      });

      dropdown.appendChild(option);
    });
  }

  updateDropdown();

  selectButton.addEventListener("click", (e) => {
    e.stopPropagation();
    const isVisible = dropdown.style.display === "block";

    document.querySelectorAll(".bloom-single-wallet-dropdown, .bloom-multi-wallet-dropdown").forEach(otherDropdown => {
      if (otherDropdown !== dropdown) {
        otherDropdown.style.display = "none";
      }
    });

    dropdown.style.display = isVisible ? "none" : "block";
  });

  document.addEventListener("click", (e) => {
    if (!container.contains(e.target)) {
      dropdown.style.display = "none";
    }
  });

  container.appendChild(selectButton);
  container.appendChild(dropdown);

  return {
    container,
    getSelectedWallet: () => selectedWallet,
  };
}

async function createMultiWalletSelector(wallets) {
  const container = document.createElement("div");
  Object.assign(container.style, {
    position: "relative",
    width: "100%",
  });

  const selectButton = document.createElement("button");
  styleDropdown(selectButton);
  selectButton.style.width = "100%";
  selectButton.style.textAlign = "left";
  selectButton.textContent = "Select receiver wallets";

  const dropdown = document.createElement("div");
  Object.assign(dropdown.style, {
    position: "absolute",
    top: "100%",
    left: "0",
    right: "0",
    background: "rgba(15, 15, 20, 0.98)",
    backdropFilter: "blur(10px)",
    WebkitBackdropFilter: "blur(10px)",
    border: "1px solid rgba(238, 167, 237, 0.2)",
    borderRadius: "8px",
    marginTop: "4px",
    zIndex: "10002",
    display: "none",
    boxShadow: "0 8px 32px rgba(0, 0, 0, 0.4), 0 0 0 1px rgba(238, 167, 237, 0.1)",
  });

  dropdown.classList.add("bloom-multi-wallet-dropdown");

  const selectedWallets = [];
  let availableWallets = [...wallets];
  let excludedAddresses = [];

  function updateButtonText() {
    if (selectedWallets.length === 0) {
      selectButton.textContent = "Select receiver wallets";
    } else {
      const names = selectedWallets.map(addr => {
        const wallet = wallets.find(w => w.address === addr);
        return wallet ? wallet.label : addr;
      }).join(", ");
      const displayText = names.length > 30 ? names.substring(0, 30) + "..." : names;
      selectButton.textContent = `${displayText}`;
    }
  }

  function buildDropdown() {
    dropdown.innerHTML = "";

    availableWallets.forEach((wallet, index) => {
      const option = document.createElement("div");
      Object.assign(option.style, {
        padding: "8px 12px",
        cursor: "pointer",
        display: "flex",
        alignItems: "center",
        gap: "8px",
        fontSize: "12px",
        color: "#ffffff",
        borderBottom: index < availableWallets.length - 1 ? "1px solid rgba(94, 94, 104, 0.3)" : "none",
        transition: "all 0.15s cubic-bezier(0.16, 1, 0.3, 1)",
      });

      const checkboxContainer = document.createElement("div");
      Object.assign(checkboxContainer.style, {
        position: "relative",
        width: "14px",
        height: "14px",
        flexShrink: "0",
      });

      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = selectedWallets.includes(wallet.address);
      Object.assign(checkbox.style, {
        position: "absolute",
        opacity: "0",
        width: "100%",
        height: "100%",
        cursor: "pointer",
        margin: "0",
      });

      const checkboxVisual = document.createElement("div");
      Object.assign(checkboxVisual.style, {
        width: "14px",
        height: "14px",
        borderRadius: "3px",
        border: checkbox.checked ? "2px solid #00ffc1" : "2px solid rgba(238, 167, 237, 0.4)",
        background: checkbox.checked ? "#00ffc1" : "transparent",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        transition: "all 0.2s cubic-bezier(0.16, 1, 0.3, 1)",
      });

      if (checkbox.checked) {
        checkboxVisual.innerHTML = "✓";
        checkboxVisual.style.color = "#1d2040";
        checkboxVisual.style.fontSize = "10px";
        checkboxVisual.style.fontWeight = "bold";
      }

      checkboxContainer.appendChild(checkbox);
      checkboxContainer.appendChild(checkboxVisual);

      const walletLabel = document.createElement("span");
      walletLabel.textContent = wallet.label;
      Object.assign(walletLabel.style, {
        flex: "1",
        overflow: "hidden",
        textOverflow: "ellipsis",
        whiteSpace: "nowrap",
      });

      option.appendChild(checkboxContainer);
      option.appendChild(walletLabel);

      option.addEventListener("mouseenter", () => {
        option.style.backgroundColor = "rgba(238, 167, 237, 0.12)";
      });

      option.addEventListener("mouseleave", () => {
        option.style.backgroundColor = "transparent";
      });

      option.addEventListener("click", (e) => {
        e.stopPropagation();
        checkbox.checked = !checkbox.checked;

        if (checkbox.checked) {
          selectedWallets.push(wallet.address);
          checkboxVisual.style.borderColor = "#00ffc1";
          checkboxVisual.style.background = "#00ffc1";
          checkboxVisual.innerHTML = "✓";
          checkboxVisual.style.color = "#1d2040";
          checkboxVisual.style.fontSize = "10px";
          checkboxVisual.style.fontWeight = "bold";
        } else {
          const index = selectedWallets.indexOf(wallet.address);
          if (index > -1) selectedWallets.splice(index, 1);
          checkboxVisual.style.borderColor = "rgba(238, 167, 237, 0.4)";
          checkboxVisual.style.background = "transparent";
          checkboxVisual.innerHTML = "";
        }

        updateButtonText();
      });

      dropdown.appendChild(option);
    });
  }

  buildDropdown();

  selectButton.addEventListener("click", (e) => {
    e.stopPropagation();
    const isVisible = dropdown.style.display === "block";

    document.querySelectorAll(".bloom-single-wallet-dropdown, .bloom-multi-wallet-dropdown").forEach(otherDropdown => {
      if (otherDropdown !== dropdown) {
        otherDropdown.style.display = "none";
      }
    });

    dropdown.style.display = isVisible ? "none" : "block";
  });

  document.addEventListener("click", (e) => {
    if (!container.contains(e.target)) {
      dropdown.style.display = "none";
    }
  });

  container.appendChild(selectButton);
  container.appendChild(dropdown);

  return {
    container,
    getSelectedWallets: () => selectedWallets
  };
}

async function executeSplitTokens(payload) {
  const region = (await chrome.storage.local.get("bloom.activeRegion"))?.["bloom.activeRegion"] || "eu1";
  try {
    const response = await fetchWithTimeout(
      `https://${region}.bloom-ext.app/api/split-tokens`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      }
    );

    if (response.status === 500) {
      return { success: false, error: "Not enough SOL / token balance" };
    }

    const data = await response.json();
    return data;
  } catch (error) {
    return { success: false, error: "API timed out. Please try again or switch to a different region." };
  }
}

function positionPanel(panel, anchorButton) {
  const buttonRect = anchorButton.getBoundingClientRect();
  const panelRect = panel.getBoundingClientRect();
  const viewportHeight = window.innerHeight;
  const viewportWidth = window.innerWidth;

  let left = buttonRect.right + 10;
  let top = buttonRect.top;

  if (left + panelRect.width > viewportWidth) {
    left = buttonRect.left - panelRect.width - 10;
  }

  const buttonVerticalCenter = buttonRect.top + buttonRect.height / 2;
  const viewportThird = viewportHeight / 3;

  if (buttonVerticalCenter < viewportThird) {
    top = buttonRect.bottom + 10;
  } else if (buttonVerticalCenter > viewportThird * 2) {
    top = buttonRect.top - panelRect.height - 10;
  } else {
    top = buttonRect.top - (panelRect.height - buttonRect.height) / 2;
  }

  top = Math.max(10, Math.min(viewportHeight - panelRect.height - 10, top));

  Object.assign(panel.style, {
    position: "fixed",
    left: `${left}px`,
    top: `${top}px`,
  });
}

async function createQuickTradingPanel(anchorButton, tokenMint, tabId, platform = "", cleanupCallback = null) {
  try {
    const {
      "bloom.presets": bloomPresets,
      "bloom.activePreset": activeBloomPreset,
      "bloom.activeRegion": activeRegion,
      "bloom.wallets": bloomWallets,
    } = await chrome.storage.local.get([
      "bloom.presets",
      "bloom.activePreset",
      "bloom.activeRegion",
      "bloom.wallets",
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

    let chosenRegion = activeRegion || "EU1";

    const container = document.createElement("div");
    container.classList.add("bloomModalContainer");
    await styleContainer(container);

    container.style.opacity = '0';
    container.style.visibility = 'hidden';

    const header = document.createElement("div");
    Object.assign(header.style, {
      fontWeight: "500",
      color: "#f0b3f0",
      fontSize: "16px",
      textShadow: "2px 2px 4px rgba(0, 0, 0, 0.3)",
      display: "flex",
      flexDirection: "column",
      gap: "8px",
      marginBottom: "8px",
      paddingBottom: "8px",
      paddingTop: "8px",
      borderBottom: "1px solid #5e5e68",
    });

    const headerFirstRow = document.createElement("div");
    Object.assign(headerFirstRow.style, {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      width: "100%",
    });

    const headerLeft = document.createElement("div");
    Object.assign(headerLeft.style, {
      display: "flex",
      alignItems: "center",
      gap: "6px",
      flex: "1",
    });

    if (!Array.isArray(bloomPresets) || bloomPresets.length === 0) {
      const headerLeftText = document.createElement("span");
      headerLeftText.textContent = "No Presets";
      headerLeftText.style.fontSize = "12px";
      headerLeftText.style.color = "#ffffff";
      headerLeft.appendChild(headerLeftText);
    } else {
      let presetSelector = document.createElement("select");
      Object.assign(presetSelector.style, {
        background: "rgba(0, 0, 0, 0.3)",
        color: "#FFFFFF",
        border: "1px solid #5e5e68",
        borderRadius: "5px",
        padding: "4px 20px 4px 8px",
        cursor: "pointer",
        fontSize: "11px",
        fontWeight: "500",
        outline: "none",
        WebkitAppearance: "none",
        appearance: "none",
        backgroundImage: `url('data:image/svg+xml;utf8,<svg fill="%23EEA7ED" height="14" viewBox="0 0 24 24" width="14" xmlns="http://www.w3.org/2000/svg"><path d="M7 10l5 5 5-5z"/></svg>')`,
        backgroundRepeat: "no-repeat",
        backgroundPosition: "right 4px center",
        backgroundSize: "10px",
        minWidth: "70px",
      });

      bloomPresets.forEach((pst) => {
        const option = document.createElement("option");
        option.value = pst.label;
        option.textContent = pst.label;
        presetSelector.appendChild(option);
      });

      if (chosenPreset) {
        presetSelector.value = chosenPreset.label;
      }

      presetSelector.addEventListener("change", async (e) => {
        const newLabel = e.target.value;
        const newPreset = bloomPresets.find((p) => p.label === newLabel);
        if (!newPreset) return;
        await chrome.storage.local.set({ "bloom.activePreset": newLabel });
        chosenPreset = newPreset;
        updateBloomModalUI(
          newPreset,
          bodyWrapper,
          regionSelect,
          () => tokenMint,
          () => tokenMint,
          tabId,
          true
        );
      });

      headerLeft.appendChild(presetSelector);
    }

    const regionSelect = document.createElement("select");
    Object.assign(regionSelect.style, {
      background: "rgba(0, 0, 0, 0.3)",
      color: "#FFFFFF",
      border: "1px solid #5e5e68",
      borderRadius: "5px",
      padding: "4px 20px 4px 8px",
      cursor: "pointer",
      fontSize: "11px",
      fontWeight: "500",
      outline: "none",
      WebkitAppearance: "none",
      appearance: "none",
      backgroundImage: `url('data:image/svg+xml;utf8,<svg fill="%23EEA7ED" height="14" viewBox="0 0 24 24" width="14" xmlns="http://www.w3.org/2000/svg"><path d="M7 10l5 5 5-5z"/></svg>')`,
      backgroundRepeat: "no-repeat",
      backgroundPosition: "right 4px center",
      backgroundSize: "10px",
      minWidth: "50px",
    });

    ["EU1", "US1"].forEach((region) => {
      const opt = document.createElement("option");
      opt.value = region;
      opt.textContent = region;
      regionSelect.appendChild(opt);
    });
    regionSelect.value = chosenRegion;

    regionSelect.addEventListener("change", async (e) => {
      chosenRegion = e.target.value;
      await chrome.storage.local.set({ "bloom.activeRegion": chosenRegion });
    });

    headerLeft.appendChild(regionSelect);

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

    const splitTokensBtn = document.createElement("button");
    splitTokensBtn.textContent = "🔀";
    splitTokensBtn.title = "Split Tokens";
    Object.assign(splitTokensBtn.style, {
      background: "transparent",
      border: "none",
      cursor: "pointer",
      fontSize: "16px",
      color: "#e5ace5",
      padding: "0 4px",
      lineHeight: "1.15",
    });
    splitTokensBtn.addEventListener("mousedown", (evt) => {
      evt.stopPropagation();
    });
    splitTokensBtn.addEventListener("click", async () => {
      await showSplitTokensPopup(() => tokenMint);
    });

    const headerRight = document.createElement("div");
    Object.assign(headerRight.style, {
      display: "flex",
      alignItems: "center",
      gap: "4px",
    });

    headerRight.appendChild(settingsBtn);
    headerRight.appendChild(splitTokensBtn);

    headerFirstRow.appendChild(headerLeft);
    headerFirstRow.appendChild(headerRight);

    const separator = document.createElement("div");
    Object.assign(separator.style, {
      width: "100%",
      height: "1px",
      background: "#5e5e68",
      margin: "0",
    });

    const walletSelector = await createWalletSelector(bloomWallets, null, true);

    header.appendChild(headerFirstRow);
    header.appendChild(separator);
    header.appendChild(walletSelector.container);

    const bodyWrapper = document.createElement("div");
    Object.assign(bodyWrapper.style, {
      display: "flex",
      flexDirection: "column",
      gap: "6px",
      padding: "0 4px",
    });

    container.appendChild(header);
    container.appendChild(bodyWrapper);

    document.body.appendChild(container);

    const getTokenMint = async () => {
      return tokenMint;
    };
    const getPoolId = async () => {
      return tokenMint;
    };
    await updateBloomModalUI(
      chosenPreset,
      bodyWrapper,
      regionSelect,
      getTokenMint,
      getPoolId,
      tabId,
      true
    );

    positionPanel(container, anchorButton);

    setTimeout(() => {
      container.style.visibility = 'visible';
      container.style.opacity = '1';
    }, 0);

    const closeHandler = (e) => {
      if (!container.contains(e.target) && !anchorButton.contains(e.target)) {
        if (cleanupCallback) {
          cleanupCallback();
        }

        container.remove();
        if (walletSelector.destroy) {
          walletSelector.destroy();
        }
        document.removeEventListener("click", closeHandler);
      }
    };

    container._closeHandler = closeHandler;
    document.addEventListener("click", closeHandler);

    return container;
  } catch (error) {
    console.error("Failed to inject Bloom popup:", error);
    return null;
  }
}