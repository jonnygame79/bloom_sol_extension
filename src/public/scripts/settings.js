const presetListContainer = document.getElementById("presetList");
const presetNameInput = document.getElementById("presetName");
const buyAmountsInput = document.getElementById("buyAmounts");
const sellPercentsInput = document.getElementById("sellPercents");
const buyFeeInput = document.getElementById("buyFee");
const buyTipInput = document.getElementById("buyTip");
const buySlippageInput = document.getElementById("buySlippage");
const sellFeeInput = document.getElementById("sellFee");
const sellTipInput = document.getElementById("sellTip");
const sellSlippageInput = document.getElementById("sellSlippage");
const savePresetButton = document.getElementById("savePreset");
const loadDefaultsButton = document.getElementById("loadDefaults");
const antiMevBuyButtons = document.querySelectorAll("#antiMevBuyOn, #antiMevBuyOff");
const antiMevSellButtons = document.querySelectorAll("#antiMevSellOn, #antiMevSellOff");
const autoTipButtons = document.querySelectorAll("#autoTipOn, #autoTipOff");
const tabButtons = document.querySelectorAll(".tabButton");
const containers = document.querySelectorAll(".settingsContainer");
const limitBuyTipInput = document.getElementById("limitBuyTip");
const limitSellTipInput = document.getElementById("limitSellTip");
const limitBuySlippageInput = document.getElementById("limitBuySlippage");
const limitSellSlippageInput = document.getElementById("limitSellSlippage");
const limitAntiMevBuyButtons = document.querySelectorAll("#limitAntiMevBuyOn, #limitAntiMevBuyOff");
const limitAntiMevSellButtons = document.querySelectorAll("#limitAntiMevSellOn, #limitAntiMevSellOff");
const allowHighImpactButtons = document.querySelectorAll("#allowHighImpactOn, #allowHighImpactOff");
const devSellOnBtn = document.getElementById("devSellOn");
const devSellOffBtn = document.getElementById("devSellOff");
const devSellBtnOn = document.getElementById("devSellBtnOn");
const devSellBtnOff = document.getElementById("devSellBtnOff");
const devSellWholeAmtOn = document.getElementById("devSellWholeAmtOn");
const devSellWholeAmtOff = document.getElementById("devSellWholeAmtOff");
const devSellSellSlippage = document.getElementById("devSellSellSlippage");
const devSellSellBundleTip = document.getElementById("devSellSellBundleTip");
const devSellSellAmount = document.getElementById("devSellSellAmount");
const devSellBuySlippage = document.getElementById("devSellBuySlippage");
const devSellBuyBundleTip = document.getElementById("devSellBuyBundleTip");
const devSellBuyAmount = document.getElementById("devSellBuyAmount");
const devSellSellPriorityFeeInput = document.getElementById("devSellSellPriorityFee");
const devSellBuyPriorityFeeInput = document.getElementById("devSellBuyPriorityFee");
const sitePreferencesListEl = document.getElementById("sitePreferencesList");
const saveSitePreferencesBtn = document.getElementById("saveSitePreferences");
const backgroundImageInput = document.getElementById("backgroundImage");
const resetBackgroundBtn = document.getElementById("resetBackground");
const previewImage = document.getElementById("previewImage");
const previewText = document.getElementById("previewText");
const saveAppearanceSettingsBtn = document.getElementById("saveAppearanceSettings");
const gifBackgroundUrlInput = document.getElementById("gifBackgroundUrl");
const previewGifImage = document.getElementById("previewGifImage");
const previewGifText = document.getElementById("previewGifText");
const backgroundOpacitySlider = document.getElementById("backgroundOpacity");
const opacityValueDisplay = document.getElementById("opacityValue");
const distributionSplitBtn = document.getElementById("distributionSplit");
const distributionEachBtn = document.getElementById("distributionEach");
const saveWalletSettingsBtn = document.getElementById("saveWalletSettings");
const refreshWalletsBtn = document.getElementById("refreshWallets");

document.addEventListener("DOMContentLoaded", async () => {
  tabButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      tabButtons.forEach((b) => b.classList.remove("active"));
      containers.forEach((c) => c.classList.remove("activeTab"));

      btn.classList.add("active");
      const targetTab = document.getElementById(btn.dataset.tab);
      targetTab.classList.add("activeTab");
    });
  });

  await loadPresets();
  await loadScraperSettings();
  await loadLimitSettings();
  await loadAntiMevSettings();
  await loadDevSellSettings();

  buildSitePreferencesToggles();
  await loadSitePreferences();
  await loadWalletSettings();

  const exportAllSettingsBtn = document.getElementById("exportAllSettings");
  const importAllSettingsBtn = document.getElementById("importAllSettings");
  const importFileInput = document.getElementById("importFileInput");

  if (exportAllSettingsBtn) {
    exportAllSettingsBtn.addEventListener("click", exportAllSettings);
  }
  if (importAllSettingsBtn) {
    importAllSettingsBtn.addEventListener("click", () => {
      importFileInput.click();
    });
  }
  if (importFileInput) {
    importFileInput.addEventListener("change", handleImportFile);
  }

  const devSellButtons = [devSellOnBtn, devSellOffBtn];
  devSellButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      devSellButtons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      handleDevSellInputsEnabled();
    });
  });

  const devSellBtnButtons = [devSellBtnOn, devSellBtnOff];
  devSellBtnButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      devSellBtnButtons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      handleDevSellInputsEnabled();
    });
  });

  function handleDevSellInputsEnabled() {
    const isDevSellOn = devSellOnBtn.classList.contains("active");
    const isDevSellBtnOn = devSellBtnOn.classList.contains("active");
    const eitherOn = isDevSellOn || isDevSellBtnOn;

    devSellSellSlippage.disabled = !eitherOn;
    devSellSellBundleTip.disabled = !eitherOn;
    devSellSellAmount.disabled = !eitherOn;
    devSellBuySlippage.disabled = !eitherOn;
    devSellBuyBundleTip.disabled = !eitherOn;
    devSellBuyAmount.disabled = !eitherOn;
    devSellSellPriorityFeeInput.disabled = !eitherOn;
    devSellBuyPriorityFeeInput.disabled = !eitherOn;

    const devSellSettingsInputs = document.getElementById("devSellSettingsInputs");
    if (!eitherOn) {
      devSellSettingsInputs.classList.add("disabled");
    } else {
      devSellSettingsInputs.classList.remove("disabled");
    }
  }

  handleDevSellInputsEnabled();

  document.addEventListener("keyup", (event) => {
    if (event.key === "Enter") {
      createOrUpdatePreset();
    }
  });

  savePresetButton.addEventListener("click", createOrUpdatePreset);
  loadDefaultsButton.addEventListener("click", loadDefaults);

  document.querySelectorAll(".presetToggle").forEach((toggle) => {
    const buttons = toggle.querySelectorAll(".toggleBtn");
    buttons.forEach((btn) => {
      btn.addEventListener("click", () => {
        buttons.forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
      });
    });
  });

  autoTipButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      autoTipButtons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
    });
  });

  limitAntiMevBuyButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      limitAntiMevBuyButtons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
    });
  });

  limitAntiMevSellButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      limitAntiMevSellButtons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
    });
  });

  allowHighImpactButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      allowHighImpactButtons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
    });
  });

  document.getElementById("saveScraperSettings").addEventListener("click", saveScraperSettings);

  document.getElementById("saveLimitSettings").addEventListener("click", saveLimitSettings);

  document.getElementById("saveAntiMevSettings").addEventListener("click", saveAntiMevSettings);

  document.getElementById("saveDevSellSettings").addEventListener("click", saveDevSellSettings);

  if (saveSitePreferencesBtn) {
    saveSitePreferencesBtn.addEventListener("click", saveSitePreferences);
  }

  if (saveWalletSettingsBtn) {
    saveWalletSettingsBtn.addEventListener("click", saveWalletSettings);
  }

  if (refreshWalletsBtn) {
    refreshWalletsBtn.addEventListener("click", refreshWallets);
  }

  const distributionButtons = [distributionSplitBtn, distributionEachBtn];
  distributionButtons.forEach((btn) => {
    if (btn) {
      btn.addEventListener("click", () => {
        distributionButtons.forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
      });
    }
  });

  loadBackgroundSettings();

  if (backgroundImageInput) {
    backgroundImageInput.addEventListener("change", handleBackgroundImageChange);
  }

  if (resetBackgroundBtn) {
    resetBackgroundBtn.addEventListener("click", resetBackgroundImage);
  }

  if (saveAppearanceSettingsBtn) {
    saveAppearanceSettingsBtn.addEventListener("click", saveBackgroundSettings);
  }

  if (backgroundOpacitySlider) {
    backgroundOpacitySlider.addEventListener("input", updateOpacitySlider);

    const initialValue = backgroundOpacitySlider.value;
    opacityValueDisplay.textContent = Number(initialValue).toFixed(2);
  }

  if (gifBackgroundUrlInput) {
    gifBackgroundUrlInput.addEventListener("input", previewGifBackground);
  }

  const notificationSoundOn = document.getElementById("notificationSoundOn");
  const notificationSoundOff = document.getElementById("notificationSoundOff");
  const saveAudioSettingsBtn = document.getElementById("saveAudioSettings");

  if (notificationSoundOn && notificationSoundOff) {
    notificationSoundOn.addEventListener("click", () => {
      notificationSoundOn.classList.add("active");
      notificationSoundOff.classList.remove("active");
    });

    notificationSoundOff.addEventListener("click", () => {
      notificationSoundOff.classList.add("active");
      notificationSoundOn.classList.remove("active");
    });
  }

  if (saveAudioSettingsBtn) {
    saveAudioSettingsBtn.addEventListener("click", saveAudioSettings);
  }

  await loadAudioSettings();

  chrome.storage.onChanged.addListener((changes, namespace) => {
    if (namespace === "local" && changes["bloom.wallets"]) {
      loadWalletsList();
    }
  });
});

function getSupportedSites() {
  return [
    {
      name: "Axiom",
      value: "axiom",
    },
    {
      name: "Axiom Instant Trade",
      value: "axiom-instant-trade",
    },
    {
      name: "Axiom Pulse QB",
      value: "axiom-pulse",
    },
    {
      name: "Axiom Pulse Panel",
      value: "axiom-pulse-panel",
    },
    {
      name: "Axiom Watchlist",
      value: "axiom-watchlist",
    },
    {
      name: "Axiom Wallet Tracker",
      value: "axiom-wallet-tracker",
    },
    {
      name: "BullX Neo",
      value: "bullx-neo",
    },
    {
      name: "Dexscreener",
      value: "dexscreener",
    },
    {
      name: "Discord Web",
      value: "discord",
    },
    {
      name: "Telegram Web",
      value: "telegram",
    },
    {
      name: "Gmgn",
      value: "gmgn",
    },
    {
      name: "Padre",
      value: "padre",
    },
    {
      name: "Photon",
      value: "photon",
    },
    {
      name: "Pumpfun",
      value: "pumpfun",
    },
    {
      name: "Solscan",
      value: "solscan",
    },
    {
      name: "Twitter",
      value: "twitter",
    },
  ];
}

function buildSitePreferencesToggles() {
  const sites = getSupportedSites();
  sitePreferencesListEl.innerHTML = "";
  sites.forEach((site) => {
    const wrapper = document.createElement("div");
    wrapper.classList.add("presetToggle");
    wrapper.style.maxHeight = "25px";

    const label = document.createElement("label");
    label.textContent = site.name;

    const toggleBtns = document.createElement("div");
    toggleBtns.classList.add("toggleButtons");

    const onBtn = document.createElement("button");
    onBtn.classList.add("toggleBtn");
    onBtn.dataset.value = "on";
    onBtn.dataset.site = site.value;
    onBtn.textContent = "On";

    const offBtn = document.createElement("button");
    offBtn.classList.add("toggleBtn");
    offBtn.dataset.value = "off";
    offBtn.dataset.site = site.value;
    offBtn.textContent = "Off";

    toggleBtns.appendChild(onBtn);
    toggleBtns.appendChild(offBtn);

    wrapper.appendChild(label);
    wrapper.appendChild(toggleBtns);

    sitePreferencesListEl.appendChild(wrapper);

    [onBtn, offBtn].forEach((btn) => {
      btn.addEventListener("click", () => {
        onBtn.classList.remove("active");
        offBtn.classList.remove("active");
        btn.classList.add("active");
      });
    });
  });
}

async function loadSitePreferences() {
  const stored = await chrome.storage.local.get("bloom.sitePreferences");
  const prefs = stored["bloom.sitePreferences"] || {};

  getSupportedSites().forEach((site) => {
    const isEnabled = typeof prefs[site.value] === "boolean" ? prefs[site.value] : (site.value !== "axiom-instant-trade" && site.value !== "axiom-pulse-panel");
    const onBtn = document.querySelector(`.toggleBtn[data-site="${site.value}"][data-value="on"]`);
    const offBtn = document.querySelector(`.toggleBtn[data-site="${site.value}"][data-value="off"]`);
    if (onBtn && offBtn) {
      if (isEnabled) {
        onBtn.classList.add("active");
        offBtn.classList.remove("active");
      } else {
        offBtn.classList.add("active");
        onBtn.classList.remove("active");
      }
    }
  });
}

async function saveSitePreferences() {
  const prefs = {};
  getSupportedSites().forEach((site) => {
    const onBtn = document.querySelector(`.toggleBtn[data-site="${site.value}"][data-value="on"]`);
    const offBtn = document.querySelector(`.toggleBtn[data-site="${site.value}"][data-value="off"]`);
    if (!onBtn || !offBtn) return;

    const isOn = onBtn.classList.contains("active");
    prefs[site.value] = isOn;
  });

  await chrome.storage.local.set({ "bloom.sitePreferences": prefs });
  showToast("Site preferences saved successfully!");
}

async function loadWalletSettings() {
  const stored = await chrome.storage.local.get("bloom.walletSettings");
  const walletSettings = stored["bloom.walletSettings"] || {};

  const distributionMode = walletSettings.distributionMode || "each";

  if (distributionSplitBtn && distributionEachBtn) {
    distributionSplitBtn.classList.toggle("active", distributionMode === "split");
    distributionEachBtn.classList.toggle("active", distributionMode === "each");
  }

  await loadWalletsList();
}

async function loadWalletsList() {
  const walletsList = document.getElementById("walletsList");
  if (!walletsList) return;

  try {
    const stored = await chrome.storage.local.get("bloom.wallets");
    const bloomWallets = stored["bloom.wallets"] || [];

    walletsList.innerHTML = "";

    if (!Array.isArray(bloomWallets) || bloomWallets.length === 0) {
      const noWalletsDiv = document.createElement("div");
      noWalletsDiv.className = "no-wallets";
      noWalletsDiv.textContent = "No wallets configured. Use the 'Refresh Wallets' button to load your wallets.";
      walletsList.appendChild(noWalletsDiv);
      return;
    }

    bloomWallets.forEach((wallet, index) => {
      const walletItem = document.createElement("div");
      walletItem.className = "wallet-item";

      const checkboxContainer = document.createElement("div");
      checkboxContainer.className = "wallet-checkbox-container";

      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.className = "wallet-checkbox";
      checkbox.checked = wallet.spot_active;

      const checkboxVisual = document.createElement("div");
      checkboxVisual.className = `wallet-checkbox-visual ${wallet.spot_active ? "checked" : ""}`;

      if (wallet.spot_active) {
        const checkmark = document.createElement("div");
        checkmark.className = "checkmark";
        checkmark.innerHTML = "✓";
        checkboxVisual.appendChild(checkmark);
      }

      checkboxContainer.appendChild(checkbox);
      checkboxContainer.appendChild(checkboxVisual);

      const walletLabel = document.createElement("span");
      walletLabel.className = "wallet-label";
      walletLabel.textContent = wallet.label;

      walletItem.appendChild(checkboxContainer);
      walletItem.appendChild(walletLabel);

      walletItem.addEventListener("mouseenter", () => {
        if (!wallet.spot_active) {
          checkboxVisual.style.borderColor = "rgba(238, 167, 237, 0.6)";
          checkboxVisual.style.background = "rgba(238, 167, 237, 0.05)";
        }
      });

      walletItem.addEventListener("mouseleave", () => {
        if (!wallet.spot_active) {
          checkboxVisual.style.borderColor = "rgba(238, 167, 237, 0.4)";
          checkboxVisual.style.background = "transparent";
        }
      });

      walletItem.addEventListener("click", async (e) => {
        e.stopPropagation();

        checkbox.checked = !checkbox.checked;
        wallet.spot_active = checkbox.checked;

        if (wallet.spot_active) {
          checkboxVisual.classList.add("checked");
          checkboxVisual.style.borderColor = "#00ffc1";
          checkboxVisual.style.background = "#00ffc1";

          const checkmark = document.createElement("div");
          checkmark.className = "checkmark";
          checkmark.innerHTML = "✓";
          checkboxVisual.innerHTML = "";
          checkboxVisual.appendChild(checkmark);
        } else {
          checkboxVisual.classList.remove("checked");
          checkboxVisual.style.borderColor = "rgba(238, 167, 237, 0.4)";
          checkboxVisual.style.background = "transparent";
          checkboxVisual.innerHTML = "";
        }

        try {
          await chrome.storage.local.set({ "bloom.wallets": bloomWallets });
          showToast("Wallet selection updated!", false);
        } catch (error) {
          console.error("Failed to save wallet settings:", error);
          showToast("Failed to save wallet settings", true);
        }
      });

      walletsList.appendChild(walletItem);
    });

  } catch (error) {
    console.error("Failed to load wallets:", error);
    walletsList.innerHTML = `
      <div class="no-wallets">
        Failed to load wallets. Please try refreshing.
      </div>
    `;
  }
}

async function saveWalletSettings() {
  const distributionMode = distributionSplitBtn?.classList.contains("active") ? "split" : "each";

  const walletSettings = {
    distributionMode: distributionMode,
  };

  await chrome.storage.local.set({ "bloom.walletSettings": walletSettings });
  showToast("Wallet settings saved successfully!");
}

async function refreshWallets() {
  try {
    showToast("Refreshing wallets...");
    await chrome.runtime.sendMessage({ message: "refreshWallets" });

    setTimeout(async () => {
      await loadWalletsList();
      showToast("Wallets refreshed successfully!");
    }, 1000);
  } catch (error) {
    console.error("Failed to refresh wallets:", error);
    showToast("Failed to refresh wallets", true);
  }
}

async function createOrUpdatePreset() {
  let stored = await chrome.storage.local.get("bloom.presets");
  let bloomPresets = stored["bloom.presets"] || [];
  const label = presetNameInput.value.trim();
  if (!label) {
    showToast("Please enter a valid preset label", true);
    return;
  }

  let buyAmountsArr = [];
  if (buyAmountsInput.value.trim()) {
    buyAmountsArr = buyAmountsInput.value
      .split(",")
      .map((val) => {
        try {
          const num = parseFloat(val.trim());
          if (isNaN(num)) {
            throw new Error("Invalid number");
          }
          return num;
        } catch (e) {
          return null;
        }
      })
      .filter(Boolean);
  }

  let sellPercentsArr = [];
  if (sellPercentsInput.value.trim()) {
    sellPercentsArr = sellPercentsInput.value
      .split(",")
      .map((val) => {
        try {
          const num = parseFloat(val.trim());
          if (isNaN(num)) {
            throw new Error("Invalid number");
          }
          return num;
        } catch (e) {
          return null;
        }
      })
      .filter(Boolean);
  }
  const buyFee = parseFloat(buyFeeInput.value);
  if (isNaN(buyFee)) {
    showToast("Please enter a valid buy fee", true);
    return;
  }
  const buyTip = parseFloat(buyTipInput.value);
  if (isNaN(buyTip)) {
    showToast("Please enter a valid buy tip", true);
    return;
  }
  const buySlippage = parseFloat(buySlippageInput.value);
  if (isNaN(buySlippage)) {
    showToast("Please enter a valid buy slippage", true);
    return;
  }
  const sellFee = parseFloat(sellFeeInput.value);
  if (isNaN(sellFee)) {
    showToast("Please enter a valid sell fee", true);
    return;
  }
  const sellTip = parseFloat(sellTipInput.value);
  if (isNaN(sellTip)) {
    showToast("Please enter a valid sell tip", true);
    return;
  }
  const sellSlippage = parseFloat(sellSlippageInput.value);
  if (isNaN(sellSlippage)) {
    showToast("Please enter a valid sell slippage", true);
    return;
  }

  const newPreset = {
    label: label,
    values: {
      "buy-amounts": buyAmountsArr,
      "sell-percents": sellPercentsArr,
      "buy-fee": buyFee,
      "buy-tip": buyTip,
      "buy-slippage": buySlippage,
      "sell-fee": sellFee,
      "sell-tip": sellTip,
      "sell-slippage": sellSlippage,
      "buy-anti-mev": document.querySelector("#antiMevBuyOn.active, #antiMevBuyOff.active").dataset.value === "on",
      "sell-anti-mev": document.querySelector("#antiMevSellOn.active, #antiMevSellOff.active").dataset.value === "on",
      "auto-tip": document.querySelector("#autoTipOn.active, #autoTipOff.active").dataset.value === "on",
    },
  };
  let idx = bloomPresets.findIndex((p) => p.label === label);
  if (idx >= 0) {
    bloomPresets[idx] = newPreset;
  } else {
    bloomPresets.push(newPreset);
  }
  await chrome.storage.local.set({ "bloom.presets": bloomPresets });
  await loadPresets();
  showToast("Preset saved successfully!");
  clearInputs();
}

async function loadPresets() {
  presetListContainer.innerHTML = "";
  let { "bloom.presets": bloomPresets } = await chrome.storage.local.get("bloom.presets");
  if (!Array.isArray(bloomPresets)) {
    bloomPresets = [];
  }

  if (bloomPresets.length === 0) {
    presetListContainer.innerHTML = "<div class='noPresetsMsg'>No presets found. Create one above.</div>";
    return;
  }

  bloomPresets.forEach((pst, index) => {
    const card = document.createElement("div");
    card.classList.add("presetCard");

    if (pst.values["anti-mev"]) {
      pst.values["buy-anti-mev"] = pst.values["anti-mev"];
      pst.values["sell-anti-mev"] = pst.values["anti-mev"];
      delete pst.values["anti-mev"];
    }

    const content = document.createElement("div");
    content.classList.add("presetContent");
    content.innerHTML = `
      <div style="font-size: 16px; color: #eea7ed; margin-bottom: 6px;">
        ${pst.label}
      </div>
      <div style="font-size: 12px; color: #dddf; margin-bottom: 2px;">
        Buy Amounts: [${(pst.values["buy-amounts"] || []).join(", ")}]
      </div>
      <div style="font-size: 12px; color: #dddf; margin-bottom: 2px;">
        Sell %: [${(pst.values["sell-percents"] || []).join(", ")}]
      </div>
      <div style="font-size: 12px; color: #dddf;">
        Anti-MEV (Buy|Sell): 
        ${pst.values["buy-anti-mev"] ? "On" : "Off"} | 
        ${pst.values["sell-anti-mev"] ? "On" : "Off"}
      </div>
    `;

    const actions = document.createElement("div");
    actions.classList.add("presetActions");

    const deleteBtn = document.createElement("button");
    deleteBtn.classList.add("presetButton", "deleteBtn");
    deleteBtn.textContent = "Del";
    deleteBtn.title = "Delete this preset permanently";
    deleteBtn.addEventListener("click", async (e) => {
      e.stopPropagation();
      const confirmed = confirm(`Do you really want to delete preset: "${pst.label}"?`);
      if (!confirmed) return;
      bloomPresets.splice(index, 1);
      await chrome.storage.local.set({ "bloom.presets": bloomPresets });
      await loadPresets();
      showToast(`Preset "${pst.label}" deleted`);
    });

    actions.appendChild(deleteBtn);
    card.appendChild(content);
    card.appendChild(actions);

    card.onclick = () => {
      loadIntoForm(pst);
    };
    presetListContainer.appendChild(card);
  });
}

function loadIntoForm(preset) {
  presetNameInput.value = preset.label;
  buyAmountsInput.value = (preset.values["buy-amounts"] || []).join(", ");
  sellPercentsInput.value = (preset.values["sell-percents"] || []).join(", ");
  buyFeeInput.value = preset.values["buy-fee"];
  buyTipInput.value = preset.values["buy-tip"];
  buySlippageInput.value = preset.values["buy-slippage"];
  sellFeeInput.value = preset.values["sell-fee"];
  sellTipInput.value = preset.values["sell-tip"];
  sellSlippageInput.value = preset.values["sell-slippage"];

  const antiMevBuyValue = preset.values["buy-anti-mev"] ?? false;
  antiMevBuyButtons.forEach((btn) => {
    btn.classList.toggle(
      "active",
      (btn.dataset.value === "on" && antiMevBuyValue) || (btn.dataset.value === "off" && !antiMevBuyValue)
    );
  });

  const antiMevSellValue = preset.values["sell-anti-mev"] ?? false;
  antiMevSellButtons.forEach((btn) => {
    btn.classList.toggle(
      "active",
      (btn.dataset.value === "on" && antiMevSellValue) || (btn.dataset.value === "off" && !antiMevSellValue)
    );
  });

  const autoTipValue = preset.values["auto-tip"] ?? true;
  autoTipButtons.forEach((btn) => {
    btn.classList.toggle(
      "active",
      (btn.dataset.value === "on" && autoTipValue) || (btn.dataset.value === "off" && !autoTipValue)
    );
  });

  showToast(`Preset "${preset.label}" loaded for editing`);
}

function clearInputs() {
  presetNameInput.value = "";
  buyAmountsInput.value = "";
  sellPercentsInput.value = "";
  buyFeeInput.value = "";
  buyTipInput.value = "";
  buySlippageInput.value = "";
  sellFeeInput.value = "";
  sellTipInput.value = "";
  sellSlippageInput.value = "";
}

async function loadDefaults() {
  let { "bloom.presets": bloomPresets } = await chrome.storage.local.get("bloom.presets");
  if (!Array.isArray(bloomPresets)) {
    bloomPresets = [];
  }

  presetNameInput.value = `Preset ${bloomPresets.length + 1}`;
  buyAmountsInput.value = "0.5, 1, 2, 5, 10";
  sellPercentsInput.value = "10, 20, 50, 100";
  buyFeeInput.value = 0.005;
  buyTipInput.value = 0.01;
  buySlippageInput.value = 20;
  sellFeeInput.value = 0.005;
  sellTipInput.value = 0.01;
  sellSlippageInput.value = 20;

  antiMevBuyButtons.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.value === "on");
  });
  antiMevSellButtons.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.value === "on");
  });
  autoTipButtons.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.value === "on");
  });

  showToast("Default values loaded");
}

function showToast(message, isError = false) {
  const existingToasts = document.querySelectorAll(".toast");
  existingToasts.forEach((t) => t.remove());

  const toast = document.createElement("div");
  toast.classList.add("toast");

  if (isError) {
    toast.style.borderColor = "#ff6b6b";
    toast.style.color = "#ff6b6b";
    toast.textContent = "⚠️ " + message;
  } else {
    toast.style.borderColor = "#eea7ed";
    toast.style.color = "#eea7ed";
    toast.textContent = "🌸 " + message;
  }

  document.body.appendChild(toast);

  setTimeout(() => {
    toast.style.transition = "opacity 0.5s ease-out";
    toast.style.opacity = "0";
    setTimeout(() => toast.remove(), 500);
  }, 3000);
}

async function saveScraperSettings() {
  const discordAutoBuyAmountInput = document.getElementById("discordAutoBuyAmount");
  const telegramAutoBuyAmountInput = document.getElementById("telegramAutoBuyAmount");
  const autoBuyPriorityFeeInput = document.getElementById("autoBuyPriorityFee");
  const autoBuyProcessorTipInput = document.getElementById("autoBuyProcessorTip");
  const minLiquidityInput = document.getElementById("minLiquidity");
  const maxLiquidityInput = document.getElementById("maxLiquidity");
  const minMarketCapInput = document.getElementById("minMarketCap");
  const maxMarketCapInput = document.getElementById("maxMarketCap");

  const discordAutoBuyVal = parseFloat(discordAutoBuyAmountInput.value);
  const telegramAutoBuyVal = parseFloat(telegramAutoBuyAmountInput.value);
  const autoBuyPriorityFeeVal = autoBuyPriorityFeeInput.value ? parseFloat(autoBuyPriorityFeeInput.value) : null;
  const autoBuyProcessorTipVal = autoBuyProcessorTipInput.value ? parseFloat(autoBuyProcessorTipInput.value) : null;
  const minLiquidityVal = minLiquidityInput.value ? parseFloat(minLiquidityInput.value) : null;
  const maxLiquidityVal = maxLiquidityInput.value ? parseFloat(maxLiquidityInput.value) : null;
  const minMarketCapVal = minMarketCapInput.value ? parseFloat(minMarketCapInput.value) : null;
  const maxMarketCapVal = maxMarketCapInput.value ? parseFloat(maxMarketCapInput.value) : null;
  const skipContract =
    document.querySelector("#skipContractOn.active, #skipContractOff.active")?.dataset.value === "on";

  if (isNaN(discordAutoBuyVal)) {
    showToast("Please enter a valid Discord Auto Buy Amount", true);
    return;
  }

  if (isNaN(telegramAutoBuyVal)) {
    showToast("Please enter a valid Telegram Auto Buy Amount", true);
    return;
  }

  if (autoBuyPriorityFeeVal !== null && isNaN(autoBuyPriorityFeeVal)) {
    showToast("Please enter a valid Auto Buy Priority Fee", true);
    return;
  }

  if (autoBuyProcessorTipVal !== null && isNaN(autoBuyProcessorTipVal)) {
    showToast("Please enter a valid Auto Buy Processor Tip", true);
    return;
  }

  if (minLiquidityVal !== null && isNaN(minLiquidityVal)) {
    showToast("Please enter a valid Min Liquidity", true);
    return;
  }

  if (maxLiquidityVal !== null && isNaN(maxLiquidityVal)) {
    showToast("Please enter a valid Max Liquidity", true);
    return;
  }

  if (minMarketCapVal !== null && isNaN(minMarketCapVal)) {
    showToast("Please enter a valid Min Market Cap", true);
    return;
  }

  if (maxMarketCapVal !== null && isNaN(maxMarketCapVal)) {
    showToast("Please enter a valid Max Market Cap", true);
    return;
  }

  const scraperSettings = {
    discordAutoBuyAmount: discordAutoBuyVal,
    telegramAutoBuyAmount: telegramAutoBuyVal,
    autoBuyPriorityFee: autoBuyPriorityFeeVal,
    autoBuyProcessorTip: autoBuyProcessorTipVal,
    minLiquidity: minLiquidityVal,
    maxLiquidity: maxLiquidityVal,
    minMarketCap: minMarketCapVal,
    maxMarketCap: maxMarketCapVal,
    skipContractIfBought: skipContract,
  };

  await chrome.storage.local.set({ "bloom.scraperSettings": scraperSettings });
  await chrome.runtime.sendMessage({ message: "scraperAmount" });
  showToast("Scraper settings saved successfully!");
}

async function loadScraperSettings() {
  const stored = await chrome.storage.local.get("bloom.scraperSettings");
  const scraperSettings = stored["bloom.scraperSettings"] || {};

  const discordAutoBuyInput = document.getElementById("discordAutoBuyAmount");
  const telegramAutoBuyInput = document.getElementById("telegramAutoBuyAmount");
  const autoBuyPriorityFeeInput = document.getElementById("autoBuyPriorityFee");
  const autoBuyProcessorTipInput = document.getElementById("autoBuyProcessorTip");
  const minLiquidityInput = document.getElementById("minLiquidity");
  const maxLiquidityInput = document.getElementById("maxLiquidity");
  const minMarketCapInput = document.getElementById("minMarketCap");
  const maxMarketCapInput = document.getElementById("maxMarketCap");
  const skipContractOnBtn = document.getElementById("skipContractOn");
  const skipContractOffBtn = document.getElementById("skipContractOff");

  discordAutoBuyInput.value = scraperSettings.discordAutoBuyAmount ?? "";
  telegramAutoBuyInput.value = scraperSettings.telegramAutoBuyAmount ?? "";
  autoBuyPriorityFeeInput.value = scraperSettings.autoBuyPriorityFee ?? "";
  autoBuyProcessorTipInput.value = scraperSettings.autoBuyProcessorTip ?? "";
  minLiquidityInput.value = scraperSettings.minLiquidity ?? "";
  maxLiquidityInput.value = scraperSettings.maxLiquidity ?? "";
  minMarketCapInput.value = scraperSettings.minMarketCap ?? "";
  maxMarketCapInput.value = scraperSettings.maxMarketCap ?? "";

  const skipIsOn = scraperSettings.skipContractIfBought ?? false;
  skipContractOnBtn.classList.toggle("active", skipIsOn);
  skipContractOffBtn.classList.toggle("active", !skipIsOn);
}

async function saveLimitSettings() {
  const limitBuyTipVal = parseFloat(limitBuyTipInput.value);
  const limitSellTipVal = parseFloat(limitSellTipInput.value);
  const limitBuyPriorityFeeInput = document.getElementById("limitBuyPriorityFee");
  const limitSellPriorityFeeInput = document.getElementById("limitSellPriorityFee");
  const limitBuyPriorityFeeVal = parseFloat(limitBuyPriorityFeeInput.value);
  const limitSellPriorityFeeVal = parseFloat(limitSellPriorityFeeInput.value);
  const limitBuySlippageVal = parseFloat(limitBuySlippageInput.value);
  const limitSellSlippageVal = parseFloat(limitSellSlippageInput.value);

  if (isNaN(limitBuyTipVal) || limitBuyTipVal <= 0) {
    showToast("Please enter a valid Limit Buy Tip", true);
    return;
  }
  if (isNaN(limitSellTipVal) || limitSellTipVal <= 0) {
    showToast("Please enter a valid Limit Sell Tip", true);
    return;
  }
  if (isNaN(limitBuyPriorityFeeVal) || limitBuyPriorityFeeVal <= 0) {
    showToast("Please enter a valid Limit Buy Priority Fee", true);
    return;
  }
  if (isNaN(limitSellPriorityFeeVal) || limitSellPriorityFeeVal <= 0) {
    showToast("Please enter a valid Limit Sell Priority Fee", true);
    return;
  }
  if (isNaN(limitBuySlippageVal) || limitBuySlippageVal <= 0) {
    showToast("Please enter a valid Limit Buy Slippage", true);
    return;
  }
  if (isNaN(limitSellSlippageVal) || limitSellSlippageVal <= 0) {
    showToast("Please enter a valid Limit Sell Slippage", true);
    return;
  }

  const allowHighImpactValue = document.querySelector("#allowHighImpactOn.active, #allowHighImpactOff.active").dataset.value === "on";

  const limitSettings = {
    limitBuyTip: limitBuyTipVal,
    limitSellTip: limitSellTipVal,
    limitBuyPriorityFee: limitBuyPriorityFeeVal,
    limitSellPriorityFee: limitSellPriorityFeeVal,
    limitBuySlippage: limitBuySlippageVal,
    limitSellSlippage: limitSellSlippageVal,
    allowHighImpact: allowHighImpactValue,
  };

  await chrome.storage.local.set({ "bloom.limitSettings": limitSettings });
  showToast("Limit settings saved successfully!");
}

async function loadLimitSettings() {
  const stored = await chrome.storage.local.get("bloom.limitSettings");
  const limitSettings = stored["bloom.limitSettings"] || {};

  if (typeof limitSettings.limitBuyTip !== "undefined") {
    limitBuyTipInput.value = limitSettings.limitBuyTip;
  }
  if (typeof limitSettings.limitSellTip !== "undefined") {
    limitSellTipInput.value = limitSettings.limitSellTip;
  }

  const limitBuyPriorityFeeInput = document.getElementById("limitBuyPriorityFee");
  const limitSellPriorityFeeInput = document.getElementById("limitSellPriorityFee");

  if (typeof limitSettings.limitBuyPriorityFee !== "undefined") {
    limitBuyPriorityFeeInput.value = limitSettings.limitBuyPriorityFee;
  }
  if (typeof limitSettings.limitSellPriorityFee !== "undefined") {
    limitSellPriorityFeeInput.value = limitSettings.limitSellPriorityFee;
  }

  if (typeof limitSettings.limitBuySlippage !== "undefined") {
    limitBuySlippageInput.value = limitSettings.limitBuySlippage;
  }
  if (typeof limitSettings.limitSellSlippage !== "undefined") {
    limitSellSlippageInput.value = limitSettings.limitSellSlippage;
  }

  const allowHighImpactValue = limitSettings.allowHighImpact ?? false;
  allowHighImpactButtons.forEach((btn) => {
    btn.classList.toggle(
      "active",
      (btn.dataset.value === "on" && allowHighImpactValue) || (btn.dataset.value === "off" && !allowHighImpactValue)
    );
  });
}

async function saveAntiMevSettings() {
  const limitAntiMevBuyValue = document.querySelector("#limitAntiMevBuyOn.active, #limitAntiMevBuyOff.active").dataset.value === "on";
  const limitAntiMevSellValue = document.querySelector("#limitAntiMevSellOn.active, #limitAntiMevSellOff.active").dataset.value === "on";

  const stored = await chrome.storage.local.get("bloom.limitSettings");
  const existingLimitSettings = stored["bloom.limitSettings"] || {};

  const updatedLimitSettings = {
    ...existingLimitSettings,
    limitBuyAntiMev: limitAntiMevBuyValue,
    limitSellAntiMev: limitAntiMevSellValue,
  };

  await chrome.storage.local.set({ "bloom.limitSettings": updatedLimitSettings });
  showToast("Anti-MEV settings saved successfully!");
}

async function saveDevSellSettings() {
  const devSellEnabled = devSellOnBtn.classList.contains("active");
  const devSellBtnEnabled = devSellBtnOn.classList.contains("active");
  const devSellWholeAmtEnabled = devSellWholeAmtOn.classList.contains("active");
  const eitherEnabled = devSellEnabled || devSellBtnEnabled;

  const devSellSellSlippageVal = parseFloat(devSellSellSlippage.value);
  const devSellSellBundleTipVal = parseFloat(devSellSellBundleTip.value);
  const devSellSellAmountVal = parseFloat(devSellSellAmount.value);
  const devSellSellPriorityFeeVal = parseFloat(devSellSellPriorityFeeInput.value);
  const devSellBuyPriorityFeeVal = parseFloat(devSellBuyPriorityFeeInput.value);

  const devSellBuySlippageVal = parseFloat(devSellBuySlippage.value);
  const devSellBuyBundleTipVal = parseFloat(devSellBuyBundleTip.value);
  const devSellBuyAmountVal = parseFloat(devSellBuyAmount.value);

  if (devSellEnabled) {
    if (isNaN(devSellSellSlippageVal) || devSellSellSlippageVal <= 0) {
      showToast("Please enter a valid Sell Slippage value for Dev Sell", true);
      return;
    }
    if (isNaN(devSellSellBundleTipVal) || devSellSellBundleTipVal <= 0) {
      showToast("Please enter a valid Sell Bundle Tip value for Dev Sell", true);
      return;
    }
    if (isNaN(devSellSellAmountVal) || devSellSellAmountVal <= 0) {
      showToast("Please enter a valid Sell Amount value for Dev Sell", true);
      return;
    }
    if (isNaN(devSellSellPriorityFeeVal) || devSellSellPriorityFeeVal <= 0) {
      showToast("Please enter a valid Sell Priority Fee value for Dev Sell", true);
      return;
    }
    if (isNaN(devSellBuyPriorityFeeVal) || devSellBuyPriorityFeeVal <= 0) {
      showToast("Please enter a valid Buy Priority Fee value for Dev Sell", true);
      return;
    }
  }

  const devSellSettings = {
    enabled: devSellEnabled,
    btnEnabled: devSellBtnEnabled,
    sellSlippage: eitherEnabled ? devSellSellSlippageVal : null,
    sellBundleTip: eitherEnabled ? devSellSellBundleTipVal : null,
    sellAmount: eitherEnabled ? devSellSellAmountVal : null,
    sellPriorityFee: eitherEnabled ? devSellSellPriorityFeeVal : null,
    buySlippage: eitherEnabled ? devSellBuySlippageVal : null,
    buyBundleTip: eitherEnabled ? devSellBuyBundleTipVal : null,
    buyAmount: eitherEnabled ? devSellBuyAmountVal : null,
    buyPriorityFee: eitherEnabled ? devSellBuyPriorityFeeVal : null,
    wholeAmt: devSellWholeAmtEnabled,
  };

  await chrome.storage.local.set({ "bloom.devSellSettings": devSellSettings });
  showToast("Dev sell settings saved successfully!");
}

async function loadDevSellSettings() {
  const devStored = await chrome.storage.local.get("bloom.devSellSettings");
  const devSellSettings = devStored["bloom.devSellSettings"] || {};

  const isEnabled = devSellSettings.enabled ?? false;
  const btnEnabled = devSellSettings.btnEnabled ?? false;
  const wholeAmtEnabled = devSellSettings.wholeAmt ?? false;

  devSellOnBtn.classList.toggle("active", isEnabled);
  devSellOffBtn.classList.toggle("active", !isEnabled);

  devSellBtnOn.classList.toggle("active", btnEnabled);
  devSellBtnOff.classList.toggle("active", !btnEnabled);

  devSellWholeAmtOn.classList.toggle("active", wholeAmtEnabled);
  devSellWholeAmtOff.classList.toggle("active", !wholeAmtEnabled);

  const eitherEnabled = isEnabled || btnEnabled;
  if (eitherEnabled) {
    devSellSellSlippage.value = (devSellSettings.sellSlippage || devSellSettings.slippage) ?? "";
    devSellSellBundleTip.value = (devSellSettings.sellBundleTip || devSellSettings.bundleTip) ?? "";
    devSellSellAmount.value = (devSellSettings.sellAmount || devSellSettings.amount) ?? "";

    devSellSellPriorityFeeInput.value = devSellSettings.sellPriorityFee ?? "";

    devSellBuySlippage.value = devSellSettings.buySlippage ?? "";
    devSellBuyBundleTip.value = devSellSettings.buyBundleTip ?? "";
    devSellBuyAmount.value = devSellSettings.buyAmount ?? "";
    devSellBuyPriorityFeeInput.value = devSellSettings.buyPriorityFee ?? "";
  }

  devSellSellSlippage.disabled = !eitherEnabled;
  devSellSellBundleTip.disabled = !eitherEnabled;
  devSellSellAmount.disabled = !eitherEnabled;
  devSellSellPriorityFeeInput.disabled = !eitherEnabled;

  devSellBuySlippage.disabled = !eitherEnabled;
  devSellBuyBundleTip.disabled = !eitherEnabled;
  devSellBuyAmount.disabled = !eitherEnabled;
  devSellBuyPriorityFeeInput.disabled = !eitherEnabled;

  const devSellSettingsInputs = document.getElementById("devSellSettingsInputs");
  if (!eitherEnabled) {
    devSellSettingsInputs.classList.add("disabled");
  } else {
    devSellSettingsInputs.classList.remove("disabled");
  }
}

async function loadAntiMevSettings() {
  const stored = await chrome.storage.local.get("bloom.limitSettings");
  const limitSettings = stored["bloom.limitSettings"] || {};

  const limitAntiMevBuyValue = limitSettings.limitBuyAntiMev ?? true;
  limitAntiMevBuyButtons.forEach((btn) => {
    btn.classList.toggle(
      "active",
      (btn.dataset.value === "on" && limitAntiMevBuyValue) || (btn.dataset.value === "off" && !limitAntiMevBuyValue)
    );
  });

  const limitAntiMevSellValue = limitSettings.limitSellAntiMev ?? false;
  limitAntiMevSellButtons.forEach((btn) => {
    btn.classList.toggle(
      "active",
      (btn.dataset.value === "on" && limitAntiMevSellValue) || (btn.dataset.value === "off" && !limitAntiMevSellValue)
    );
  });
}

async function exportAllSettings() {
  try {
    const presetData = await chrome.storage.local.get("bloom.presets");
    const scraperData = await chrome.storage.local.get("bloom.scraperSettings");
    const limitData = await chrome.storage.local.get("bloom.limitSettings");
    const devSellData = await chrome.storage.local.get("bloom.devSellSettings");
    const sitePrefsData = await chrome.storage.local.get("bloom.sitePreferences");
    const walletSettingsData = await chrome.storage.local.get("bloom.walletSettings");
    const audioSettingsData = await chrome.storage.local.get("bloom.audioSettings");
    const backgroundData = await chrome.storage.local.get([
      "bloom.backgroundImage",
      "bloom.gifBackgroundUrl",
      "bloom.backgroundOpacity",
    ]);

    const allData = {
      "bloom.presets": presetData["bloom.presets"] || [],
      "bloom.scraperSettings": scraperData["bloom.scraperSettings"] || {},
      "bloom.limitSettings": limitData["bloom.limitSettings"] || {},
      "bloom.devSellSettings": devSellData["bloom.devSellSettings"] || {},
      "bloom.sitePreferences": sitePrefsData["bloom.sitePreferences"] || {},
      "bloom.walletSettings": walletSettingsData["bloom.walletSettings"] || {},
      "bloom.audioSettings": audioSettingsData["bloom.audioSettings"] || { notificationSound: "on" },
      "bloom.backgroundImage": backgroundData["bloom.backgroundImage"] || null,
      "bloom.gifBackgroundUrl": backgroundData["bloom.gifBackgroundUrl"] || null,
      "bloom.backgroundOpacity":
        backgroundData["bloom.backgroundOpacity"] !== undefined ? backgroundData["bloom.backgroundOpacity"] : 0.5,
    };

    const jsonStr = JSON.stringify(allData, null, 2);
    downloadToFile(jsonStr, "bloom_settings.json", "application/json");
    showToast("All settings exported successfully!");
  } catch (err) {
    console.error("Error exporting settings:", err);
    showToast("Failed to export settings", true);
  }
}

function handleImportFile(event) {
  const file = event.target.files[0];
  if (!file) {
    return;
  }
  const reader = new FileReader();
  reader.onload = async (e) => {
    try {
      const importedJson = JSON.parse(e.target.result);
      await importAllSettings(importedJson);
      showToast("All settings imported successfully!");
      await loadPresets();
      await loadScraperSettings();
      await loadLimitSettings();
      await loadAntiMevSettings();
      await loadDevSellSettings();
      await loadSitePreferences();
      await loadWalletSettings();
      await loadAudioSettings();
    } catch (err) {
      console.error("Failed to import settings:", err);
      showToast("Failed to import settings: " + err.message, true);
    }
  };
  reader.readAsText(file);
  event.target.value = "";
}

async function importAllSettings(jsonData) {
  const {
    "bloom.presets": presets,
    "bloom.scraperSettings": scraperSettings,
    "bloom.limitSettings": limitSettings,
    "bloom.devSellSettings": devSellSettings,
    "bloom.sitePreferences": sitePreferences,
    "bloom.walletSettings": walletSettings,
    "bloom.audioSettings": audioSettings,
    "bloom.backgroundImage": backgroundImage,
    "bloom.gifBackgroundUrl": gifBackgroundUrl,
    "bloom.backgroundOpacity": backgroundOpacity,
  } = jsonData;

  if (typeof presets !== "undefined") {
    if (!Array.isArray(presets)) {
      showToast("Import error: 'bloom.presets' must be an array. Skipping preset import.", true);
    } else {
      const validPresets = [];
      for (const preset of presets) {
        if (!preset || typeof preset !== "object") {
          showToast("Import error: One preset is not an object. Skipping it.", true);
          continue;
        }
        if (!preset.label || typeof preset.label !== "string") {
          showToast("Import error: One preset is missing a 'label' string. Skipping it.", true);
          continue;
        }
        if (!preset.values || typeof preset.values !== "object") {
          showToast(`Import error: Preset "${preset.label}" is missing 'values'. Skipping it.`, true);
          continue;
        }
        if ("anti-mev" in preset.values) {
          const oldVal = preset.values["anti-mev"];
          preset.values["buy-anti-mev"] = oldVal;
          preset.values["sell-anti-mev"] = oldVal;
          delete preset.values["anti-mev"];
        }
        if ("sell-initials" in preset.values) {
          delete preset.values["sell-initials"];
        }
        validPresets.push(preset);
      }
      if (validPresets.length) {
        await chrome.storage.local.set({ "bloom.presets": validPresets });
      }
    }
  }

  if (typeof scraperSettings !== "undefined") {
    if (!scraperSettings || typeof scraperSettings !== "object") {
      showToast("Import error: 'bloom.scraperSettings' must be an object. Skipping.", true);
    } else {
      const validScraperSettings = {};
      if (typeof scraperSettings.discordAutoBuyAmount === "number" && !isNaN(scraperSettings.discordAutoBuyAmount)) {
        validScraperSettings.discordAutoBuyAmount = scraperSettings.discordAutoBuyAmount;
      } else if (typeof scraperSettings.discordAutoBuyAmount !== "undefined") {
        showToast("Import error: 'discordAutoBuyAmount' invalid. Skipping this field.", true);
      }
      if (typeof scraperSettings.telegramAutoBuyAmount === "number" && !isNaN(scraperSettings.telegramAutoBuyAmount)) {
        validScraperSettings.telegramAutoBuyAmount = scraperSettings.telegramAutoBuyAmount;
      } else if (typeof scraperSettings.telegramAutoBuyAmount !== "undefined") {
        showToast("Import error: 'telegramAutoBuyAmount' invalid. Skipping this field.", true);
      }
      if (typeof scraperSettings.autoBuyPriorityFee === "number" && !isNaN(scraperSettings.autoBuyPriorityFee)) {
        validScraperSettings.autoBuyPriorityFee = scraperSettings.autoBuyPriorityFee;
      } else if (typeof scraperSettings.autoBuyPriorityFee !== "undefined") {
        showToast("Import error: 'autoBuyPriorityFee' invalid. Skipping this field.", true);
      }
      if (typeof scraperSettings.autoBuyProcessorTip === "number" && !isNaN(scraperSettings.autoBuyProcessorTip)) {
        validScraperSettings.autoBuyProcessorTip = scraperSettings.autoBuyProcessorTip;
      } else if (typeof scraperSettings.autoBuyProcessorTip !== "undefined") {
        showToast("Import error: 'autoBuyProcessorTip' invalid. Skipping this field.", true);
      }
      if (typeof scraperSettings.skipContractIfBought === "boolean") {
        validScraperSettings.skipContractIfBought = scraperSettings.skipContractIfBought;
      } else if (typeof scraperSettings.skipContractIfBought !== "undefined") {
        showToast("Import error: 'skipContractIfBought' invalid. Skipping this field.", true);
      }
      if (typeof scraperSettings.minLiquidity === "number" && !isNaN(scraperSettings.minLiquidity)) {
        validScraperSettings.minLiquidity = scraperSettings.minLiquidity;
      } else if (typeof scraperSettings.minLiquidity !== "undefined") {
        showToast("Import error: 'minLiquidity' invalid. Skipping this field.", true);
      }
      if (typeof scraperSettings.maxLiquidity === "number" && !isNaN(scraperSettings.maxLiquidity)) {
        validScraperSettings.maxLiquidity = scraperSettings.maxLiquidity;
      } else if (typeof scraperSettings.maxLiquidity !== "undefined") {
        showToast("Import error: 'maxLiquidity' invalid. Skipping this field.", true);
      }
      if (typeof scraperSettings.minMarketCap === "number" && !isNaN(scraperSettings.minMarketCap)) {
        validScraperSettings.minMarketCap = scraperSettings.minMarketCap;
      } else if (typeof scraperSettings.minMarketCap !== "undefined") {
        showToast("Import error: 'minMarketCap' invalid. Skipping this field.", true);
      }
      if (typeof scraperSettings.maxMarketCap === "number" && !isNaN(scraperSettings.maxMarketCap)) {
        validScraperSettings.maxMarketCap = scraperSettings.maxMarketCap;
      } else if (typeof scraperSettings.maxMarketCap !== "undefined") {
        showToast("Import error: 'maxMarketCap' invalid. Skipping this field.", true);
      }
      if (Object.keys(validScraperSettings).length) {
        await chrome.storage.local.set({
          "bloom.scraperSettings": validScraperSettings,
        });
        await chrome.runtime.sendMessage({ message: "scraperAmount" });
      }
    }
  }

  if (typeof limitSettings !== "undefined") {
    if (!limitSettings || typeof limitSettings !== "object") {
      showToast("Import error: 'bloom.limitSettings' must be an object. Skipping.", true);
    } else {
      const validLimitSettings = {};
      const keys = [
        "limitBuyTip",
        "limitSellTip",
        "limitBuyPriorityFee",
        "limitSellPriorityFee",
        "limitBuySlippage",
        "limitSellSlippage"
      ];
      for (const key of keys) {
        if (typeof limitSettings[key] === "number" && !isNaN(limitSettings[key])) {
          validLimitSettings[key] = limitSettings[key];
        } else if (typeof limitSettings[key] !== "undefined") {
          showToast(`Import error: '${key}' invalid. Skipping.`, true);
        }
      }
      if (typeof limitSettings.limitBuyAntiMev === "boolean") {
        validLimitSettings.limitBuyAntiMev = limitSettings.limitBuyAntiMev;
      } else if (typeof limitSettings.limitBuyAntiMev !== "undefined") {
        showToast("Import error: 'limitBuyAntiMev' must be boolean. Skipping this field.", true);
      }
      if (typeof limitSettings.limitSellAntiMev === "boolean") {
        validLimitSettings.limitSellAntiMev = limitSettings.limitSellAntiMev;
      } else if (typeof limitSettings.limitSellAntiMev !== "undefined") {
        showToast("Import error: 'limitSellAntiMev' must be boolean. Skipping this field.", true);
      }
      if (typeof limitSettings.allowHighImpact === "boolean") {
        validLimitSettings.allowHighImpact = limitSettings.allowHighImpact;
      } else if (typeof limitSettings.allowHighImpact !== "undefined") {
        showToast("Import error: 'allowHighImpact' must be boolean. Skipping this field.", true);
      }
      if (Object.keys(validLimitSettings).length) {
        await chrome.storage.local.set({
          "bloom.limitSettings": validLimitSettings,
        });
      }
    }
  }

  if (typeof devSellSettings !== "undefined") {
    if (!devSellSettings || typeof devSellSettings !== "object") {
      showToast("Import error: 'bloom.devSellSettings' must be an object. Skipping.", true);
    } else {
      const validDevSellSettings = {};
      if (typeof devSellSettings.enabled === "boolean") {
        validDevSellSettings.enabled = devSellSettings.enabled;
        if (devSellSettings.enabled) {
          devSellSettings.sellAmount = devSellSettings.sellAmount || devSellSettings.amount || null;
          devSellSettings.sellSlippage = devSellSettings.sellSlippage || devSellSettings.slippage || null;
          devSellSettings.sellBundleTip = devSellSettings.sellBundleTip || devSellSettings.bundleTip || null;
          for (const key of [
            "sellSlippage",
            "buySlippage",
            "sellBundleTip",
            "buyBundleTip",
            "sellAmount",
            "buyAmount",
            "sellPriorityFee",
            "buyPriorityFee",
          ]) {
            if (typeof devSellSettings[key] === "number" && !isNaN(devSellSettings[key])) {
              validDevSellSettings[key] = devSellSettings[key];
            } else if (typeof devSellSettings[key] !== "undefined") {
              showToast(`Import error: 'devSellSettings.${key}' invalid. Skipping.`, true);
            }
          }
        }
      } else if (typeof devSellSettings.enabled !== "undefined") {
        showToast("Import error: 'devSellSettings.enabled' must be boolean. Skipping entire devSellSettings.", true);
      }

      if (typeof devSellSettings.btnEnabled === "boolean") {
        validDevSellSettings.btnEnabled = devSellSettings.btnEnabled;
        if (devSellSettings.btnEnabled) {
          devSellSettings.sellAmount = devSellSettings.sellAmount || devSellSettings.amount || null;
          devSellSettings.sellSlippage = devSellSettings.sellSlippage || devSellSettings.slippage || null;
          devSellSettings.sellBundleTip = devSellSettings.sellBundleTip || devSellSettings.bundleTip || null;
          for (const key of [
            "sellSlippage",
            "buySlippage",
            "sellBundleTip",
            "buyBundleTip",
            "sellAmount",
            "buyAmount",
            "sellPriorityFee",
            "buyPriorityFee",
          ]) {
            if (typeof devSellSettings[key] === "number" && !isNaN(devSellSettings[key])) {
              validDevSellSettings[key] = devSellSettings[key];
            } else if (typeof devSellSettings[key] !== "undefined") {
              showToast(`Import error: 'devSellSettings.${key}' invalid. Skipping.`, true);
            }
          }
        }
      } else if (typeof devSellSettings.btnEnabled !== "undefined") {
        showToast("Import error: 'devSellSettings.btnEnabled' must be boolean. Skipping this field.", true);
      }

      if (Object.keys(validDevSellSettings).length) {
        await chrome.storage.local.set({
          "bloom.devSellSettings": validDevSellSettings,
        });
      }
    }
  }

  if (typeof sitePreferences !== "undefined") {
    if (!sitePreferences || typeof sitePreferences !== "object") {
      showToast("Import error: 'bloom.sitePreferences' must be an object. Skipping.", true);
    } else {
      const validPrefs = {};
      for (const site of Object.keys(sitePreferences)) {
        if (typeof sitePreferences[site] === "boolean") {
          validPrefs[site] = sitePreferences[site];
        } else {
          showToast(`Import error: preference for '${site}' is not boolean. Skipping.`, true);
        }
      }
      if (Object.keys(validPrefs).length) {
        await chrome.storage.local.set({ "bloom.sitePreferences": validPrefs });
      }
    }
  }

  if (typeof walletSettings !== "undefined") {
    if (!walletSettings || typeof walletSettings !== "object") {
      showToast("Import error: 'bloom.walletSettings' must be an object. Skipping.", true);
    } else {
      const validWalletSettings = {};
      if (
        typeof walletSettings.distributionMode === "string" &&
        (walletSettings.distributionMode === "split" || walletSettings.distributionMode === "each")
      ) {
        validWalletSettings.distributionMode = walletSettings.distributionMode;
      } else if (typeof walletSettings.distributionMode !== "undefined") {
        showToast("Import error: 'distributionMode' must be 'split' or 'each'. Skipping this field.", true);
      }
      if (Object.keys(validWalletSettings).length) {
        await chrome.storage.local.set({
          "bloom.walletSettings": validWalletSettings,
        });
      }
    }
  }

  if (typeof audioSettings !== "undefined") {
    if (!audioSettings || typeof audioSettings !== "object") {
      showToast("Import error: 'bloom.audioSettings' must be an object. Skipping.", true);
    } else {
      const validAudioSettings = {};
      if (typeof audioSettings.notificationSound === "string" &&
        (audioSettings.notificationSound === "on" || audioSettings.notificationSound === "off")) {
        validAudioSettings.notificationSound = audioSettings.notificationSound;
      } else if (typeof audioSettings.notificationSound !== "undefined") {
        showToast("Import error: 'notificationSound' must be 'on' or 'off'. Skipping this field.", true);
      }
      if (Object.keys(validAudioSettings).length) {
        await chrome.storage.local.set({
          "bloom.audioSettings": validAudioSettings,
        });
      }
    }
  }

  const backgroundSettings = {};

  if (typeof backgroundImage !== "undefined" && backgroundImage !== null) {
    backgroundSettings["bloom.backgroundImage"] = backgroundImage;
  }

  if (typeof gifBackgroundUrl !== "undefined" && gifBackgroundUrl !== null) {
    backgroundSettings["bloom.gifBackgroundUrl"] = gifBackgroundUrl;
  }

  if (typeof backgroundOpacity === "number" && !isNaN(backgroundOpacity)) {
    backgroundSettings["bloom.backgroundOpacity"] = backgroundOpacity;
  }

  if (Object.keys(backgroundSettings).length > 0) {
    await chrome.storage.local.set(backgroundSettings);
  }

  loadBackgroundSettings();
}

function downloadToFile(content, filename, contentType) {
  const a = document.createElement("a");
  const file = new Blob([content], { type: contentType });
  a.href = URL.createObjectURL(file);
  a.download = filename;
  a.click();
}

function loadBackgroundSettings() {
  chrome.storage.local.get(["bloom.backgroundImage", "bloom.gifBackgroundUrl", "bloom.backgroundOpacity"], (result) => {
    const opacity = result["bloom.backgroundOpacity"] !== undefined ? result["bloom.backgroundOpacity"] : 0.5;
    if (backgroundOpacitySlider) {
      backgroundOpacitySlider.value = opacity;
      opacityValueDisplay.textContent = Number(opacity).toFixed(2);
    }

    if (result["bloom.backgroundImage"]) {
      previewImage.src = result["bloom.backgroundImage"];
      previewImage.style.display = "block";
      previewImage.style.filter = `brightness(${opacity})`;
      previewText.textContent = "Current background: Custom";
      previewText.style.color = "white";
    } else {
      previewImage.style.display = "none";
      previewText.textContent = "Current background: Default";
      previewText.style.color = "white";
    }

    if (result["bloom.gifBackgroundUrl"]) {
      gifBackgroundUrlInput.value = result["bloom.gifBackgroundUrl"];
      previewGifImage.src = result["bloom.gifBackgroundUrl"];
      previewGifImage.style.display = "block";
      previewGifImage.style.filter = `brightness(${opacity})`;
      previewGifText.textContent = "Current GIF background";
      previewGifText.style.color = "white";

      if (previewImage.style.display === "block") {
        previewImage.style.display = "none";
        previewText.textContent = "Static image disabled when using GIF background";
        previewText.style.color = "#aaa";
      }
    } else {
      gifBackgroundUrlInput.value = "";
      previewGifImage.style.display = "none";

      if (result["bloom.backgroundImage"]) {
        previewGifText.textContent = "GIF background disabled when using static image";
        previewGifText.style.color = "#aaa";
      } else {
        previewGifText.textContent = "No GIF background set";
        previewGifText.style.color = "white";
      }
    }
  });
}

async function resetBackgroundImage() {
  backgroundImageInput.value = "";
  previewImage.style.display = "none";
  previewText.textContent = "Current background: Default";

  chrome.storage.local.remove(["bloom.backgroundImage", "bloom.gifBackgroundUrl"], () => {
    showToast("Background reset to default");

    gifBackgroundUrlInput.value = "";
    previewGifImage.style.display = "none";
    previewGifText.textContent = "No GIF background set";
    previewGifText.style.color = "white";
  });
}

async function saveBackgroundSettings() {
  const gifUrl = gifBackgroundUrlInput.value.trim();
  const opacity = parseFloat(backgroundOpacitySlider.value);

  chrome.storage.local.set({ "bloom.backgroundOpacity": opacity });

  if (gifUrl && backgroundImageInput.files.length > 0) {
    showToast("Please choose either a static image OR a GIF background, not both", true);
    return;
  }

  if (gifUrl) {
    if (!isValidUrl(gifUrl)) {
      showToast("Invalid GIF URL format", true);
      return;
    }

    await chrome.storage.local.remove("bloom.backgroundImage");
    chrome.storage.local.set(
      {
        "bloom.gifBackgroundUrl": gifUrl,
      },
      () => {
        showToast("GIF background saved successfully");
      }
    );
    return;
  }

  if (backgroundImageInput.files.length > 0) {
    const file = backgroundImageInput.files[0];
    const reader = new FileReader();

    reader.onload = function (e) {
      const dataUrl = e.target.result;
      chrome.storage.local.set({ "bloom.backgroundImage": dataUrl }, () => {
        showToast("Static background image saved successfully");
      });
    };

    reader.readAsDataURL(file);
  } else if (previewImage.style.display === "none") {
    chrome.storage.local.remove("bloom.backgroundImage", () => {
      showToast("Background reset to default");
    });
  } else {
    showToast("Background settings saved");
  }
}

async function handleBackgroundImageChange(event) {
  const file = event.target.files[0];
  if (file) {
    const reader = new FileReader();
    reader.onload = function (e) {
      previewImage.src = e.target.result;
      previewImage.style.display = "block";
      previewText.textContent = `Selected: ${file.name}`;

      const opacity = backgroundOpacitySlider.value;
      previewImage.style.filter = `brightness(${opacity})`;
    };
    reader.readAsDataURL(file);

    gifBackgroundUrlInput.value = "";
    previewGifImage.style.display = "none";
    previewGifText.textContent = "GIF background disabled when using static image";
    previewGifText.style.color = "#aaa";
    chrome.storage.local.remove(["bloom.gifBackgroundUrl"]);
  }
}

function previewGifBackground() {
  const url = gifBackgroundUrlInput.value.trim();
  const opacity = backgroundOpacitySlider ? backgroundOpacitySlider.value : 0.5;

  if (url) {
    if (isValidUrl(url)) {
      previewGifImage.src = url;
      previewGifImage.style.display = "block";
      previewGifText.textContent = "GIF Preview";

      previewGifImage.style.filter = `brightness(${opacity})`;

      previewGifImage.onerror = () => {
        previewGifImage.style.display = "none";
        previewGifText.textContent = "Error: Unable to load GIF from URL";
        previewGifText.style.color = "#f93d3d";
      };

      previewGifImage.onload = () => {
        previewGifText.style.color = "white";
      };

      if (backgroundImageInput.value.trim()) {
        backgroundImageInput.value = "";
        previewImage.style.display = "none";
        previewText.textContent = "Static image disabled when using GIF background";
        previewText.style.color = "#aaa";
        chrome.storage.local.remove(["bloom.backgroundImage"]);
      }
    } else {
      previewGifImage.style.display = "none";
      previewGifText.textContent = "Invalid URL format";
      previewGifText.style.color = "#f93d3d";
    }
  } else {
    previewGifImage.style.display = "none";
    previewGifText.textContent = "No GIF background set";
    previewGifText.style.color = "white";
  }
}

function isValidUrl(string) {
  try {
    new URL(string);
    return true;
  } catch (_) {
    return false;
  }
}

function updateOpacitySlider() {
  const value = backgroundOpacitySlider.value;

  const formattedValue = Number(value).toFixed(2);
  opacityValueDisplay.textContent = formattedValue;

  if (previewImage.style.display === "block") {
    previewImage.style.filter = `brightness(${value})`;
  }

  if (previewGifImage.style.display === "block") {
    previewGifImage.style.filter = `brightness(${value})`;
  }
}

async function loadAudioSettings() {
  const stored = await chrome.storage.local.get("bloom.audioSettings");
  const audioSettings = stored["bloom.audioSettings"] || { notificationSound: "on" };

  const notificationSoundOn = document.getElementById("notificationSoundOn");
  const notificationSoundOff = document.getElementById("notificationSoundOff");

  if (notificationSoundOn && notificationSoundOff) {
    notificationSoundOn.classList.toggle("active", audioSettings.notificationSound === "on");
    notificationSoundOff.classList.toggle("active", audioSettings.notificationSound === "off");
  }
}

async function saveAudioSettings() {
  const notificationSoundOn = document.getElementById("notificationSoundOn");
  const notificationSoundOff = document.getElementById("notificationSoundOff");

  const audioSettings = {
    notificationSound: notificationSoundOn?.classList.contains("active") ? "on" : "off"
  };

  await chrome.storage.local.set({ "bloom.audioSettings": audioSettings });
  showToast("Audio settings saved successfully!");
}
