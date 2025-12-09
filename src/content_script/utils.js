const successAudio = new Audio(
  chrome.runtime.getURL("src/public/assets/audio/success.mp3")
);
const errorAudio = new Audio(
  chrome.runtime.getURL("src/public/assets/audio/error.mp3")
);

const toastClassName = "t" + Math.random().toString(36).substring(2, 10);

async function urlToBlobUrl(url) {
  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Failed to fetch: ${response.status}`);
    }
    const blob = await response.blob();
    return URL.createObjectURL(blob);
  } catch (error) {
    console.error("Error converting URL to blob:", error);
    return null;
  }
}

function removeBloomQuickPanels() {
  const previousQuickPanels = document.querySelectorAll(".bloomModalContainer");
  previousQuickPanels.forEach((panel) => {
    panel.remove();
  });
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 5000) {
  const controller = new AbortController();
  const signal = controller.signal;

  const timeout = setTimeout(() => {
    controller.abort();
  }, timeoutMs);

  try {
    return await fetch(url, { ...options, signal });
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchRedirectFinalUrl(url) {
  const poolId = new URL(url).searchParams.get("id");
  const locationPromise = waitForRedirect(poolId);

  try {
    await fetch(url, { method: "GET", redirect: "error" });
  } catch (e) {
    return await locationPromise;
  }
}

async function getBloomToken() {
  const data = await chrome.storage.local.get("bloom.token");
  return data["bloom.token"] || "";
}

// INSERTERS

function insertAfter(referenceNode, newNode) {
  referenceNode.parentNode.insertBefore(newNode, referenceNode.nextSibling);
}

function insertBefore(referenceNode, newNode) {
  referenceNode.parentNode.insertBefore(newNode, referenceNode);
}

// ORDERS

async function executeSwap(swapPayload, tabId, isAutoBuy = false) {
  const { selectedRegion, address, authToken, amount, side, selectedPreset } =
    swapPayload;
  let preset = null;
  if (selectedPreset) preset = selectedPreset;
  else {
    const {
      "bloom.presets": bloomPresets,
      "bloom.activePreset": activeBloomPreset,
    } = await chrome.storage.local.get(["bloom.presets", "bloom.activePreset"]);

    if (Array.isArray(bloomPresets) && bloomPresets.length > 0) {
      if (activeBloomPreset) {
        preset =
          bloomPresets.find((p) => p.label === activeBloomPreset) ||
          bloomPresets[0];
      } else {
        preset = bloomPresets[0];
      }
    }
  }

  const {
    "bloom.wallets": bloomWallets,
    "bloom.walletSettings": walletSettings,
  } = await chrome.storage.local.get(["bloom.wallets", "bloom.walletSettings"]);

  const activeWallets = bloomWallets
    .filter((w) => w.spot_active)
    .map((w) => ({
      address: w.address,
      label: w.label,
    }));
  if (activeWallets.length === 0) {
    return { success: false, error: "No active wallets" };
  }

  const distributionMode = walletSettings?.distributionMode || "each";

  const uuid = crypto.randomUUID();
  const swapId = `QT-${tabId}-${uuid}`;

  const sanitizedAmount =
    typeof amount === "string"
      ? amount === "initial"
        ? -1
        : parseFloat(amount)
      : amount;

  let amountPerWallet = sanitizedAmount;
  if (
    distributionMode === "split" &&
    activeWallets.length > 1 &&
    sanitizedAmount > 0
    && side === "Buy"
  ) {
    amountPerWallet = sanitizedAmount / activeWallets.length;
  }

  if (!preset || !preset.values)
    return { success: false, error: "No valid preset found" };

  const presetValues = preset.values;

  let priorityFee, processorTip, slippage, antiMev, autoTip;

  let scraperSettings = {};
  if (isAutoBuy) {
    scraperSettings = (await chrome.storage.local.get("bloom.scraperSettings"))?.[
      "bloom.scraperSettings"
    ] || {};
  }

  if (side === "Buy") {
    priorityFee = isAutoBuy && typeof scraperSettings.autoBuyPriorityFee === 'number'
      ? scraperSettings.autoBuyPriorityFee
      : presetValues["buy-fee"];

    processorTip = isAutoBuy && typeof scraperSettings.autoBuyProcessorTip === 'number'
      ? scraperSettings.autoBuyProcessorTip
      : presetValues["buy-tip"];

    slippage = presetValues["buy-slippage"];
    antiMev = presetValues["buy-anti-mev"] ?? presetValues["anti-mev"] ?? false;
    autoTip = isAutoBuy && typeof scraperSettings.autoBuyProcessorTip === 'number' ? false : presetValues["auto-tip"] ?? false;
  } else {
    priorityFee = presetValues["sell-fee"];
    processorTip = presetValues["sell-tip"];
    slippage = presetValues["sell-slippage"];
    antiMev = presetValues["sell-anti-mev"] ?? presetValues["anti-mev"] ?? false;
    autoTip = presetValues["auto-tip"] ?? false;
  }

  let dev_sell = null;
  if (side === "Buy") {
    const devSellSettings =
      (await chrome.storage.local.get("bloom.devSellSettings")?.[
        "bloom.devSellSettings"
      ]) || {};
    if (devSellSettings.enabled) {
      if (
        devSellSettings.sellAmount &&
        devSellSettings.sellSlippage &&
        devSellSettings.sellBundleTip
      ) {
        dev_sell = {
          slippage: devSellSettings.sellSlippage,
          processor_tip: devSellSettings.sellBundleTip,
          amount: devSellSettings.sellAmount,
        };
      }
    }
  }

  const payload = {
    id: swapId,
    auth_token: authToken,
    address,
    amount: amountPerWallet,
    priority_fee: priorityFee,
    processor_tip: processorTip,
    slippage,
    side: side === "Buy" ? side : "Sell",
    skip_if_bought: scraperSettings.skipContractIfBought ?? false,
    anti_mev: antiMev,
    auto_tip: autoTip,
    dev_sell,
    amount_type: side === "SellAmt" ? "exact_out" : "exact_in",
    wallets: activeWallets,
  };

  if (isAutoBuy) {
    if (typeof scraperSettings.minLiquidity === 'number') {
      payload.min_liquidity = scraperSettings.minLiquidity;
    }

    if (typeof scraperSettings.maxLiquidity === 'number') {
      payload.max_liquidity = scraperSettings.maxLiquidity;
    }

    if (typeof scraperSettings.minMarketCap === 'number') {
      payload.min_market_cap = scraperSettings.minMarketCap;
    }

    if (typeof scraperSettings.maxMarketCap === 'number') {
      payload.max_market_cap = scraperSettings.maxMarketCap;
    }
  }

  const region = selectedRegion?.toLowerCase() ?? "eu1";

  try {
    const res = await fetchWithTimeout(
      `https://${region}.bloom-ext.app/api/extension-swap`,
      {
        method: "POST",
        headers: {
          "Content-Type": "text/plain",
        },
        body: JSON.stringify(payload),
      }
    );

    try {
      const data = await res.json();
      return data;
    } catch (error) {
      return { success: false, error: "timeout" };
    }
  } catch (error) {
    if (error.toString().includes("signal is aborted")) {
      return { success: false, error: "timeout" };
    }
    console.error("Failed to execute swap:", error);
    return { success: false, error: error.toString() };
  }
}

async function interactWithBloom(
  selectedRegion,
  address,
  type,
  authToken,
  amount,
  side,
  additionalPayload
) {
  try {
    const payload =
      type === "snipe" || type === "pnl"
        ? {
          addr: address,
          auth: authToken,
        }
        : {
          addr: address,
          isPool: false,
          amt: amount === "ini" ? amount : parseFloat(amount).toString(),
          auth: authToken,
          side,
        };

    if (additionalPayload && type === "limit") {
      payload.bundletip = additionalPayload.values["limit-tip"].toString();
      payload.slippage = additionalPayload.values["limit-slippage"].toString();
      payload.targettype = additionalPayload.values["target-type"];
      payload.targetvalue = additionalPayload.values["target-value"].toString();
      payload.antimev = (additionalPayload.values["anti-mev"] ?? side === "buy").toString();
      payload.highimpact = (additionalPayload.values["allow-high-impact"] ?? false).toString();

      if (additionalPayload.values["limit-priority-fee"]) {
        payload.fee = additionalPayload.values["limit-priority-fee"].toString();
      }
    }

    const res = await fetchWithTimeout(
      `https://${selectedRegion.toLowerCase()}-tg.bloom-ext.app/${type}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      }
    );

    const data = await res.json();
    return data;
  } catch (error) {
    if (error.toString().includes("signal is aborted")) {
      return { status: "timeout" };
    }
    console.error("Failed to create order:", error);
    return null;
  }
}

// TOAST

function showToast(message, position = "bottom-right") {
  const previousToasts = document.querySelectorAll(".bloom-toast");
  previousToasts.forEach((toast) => toast.remove());

  const toast = document.createElement("div");
  toast.style.position = "fixed";
  if (position === "bottom-right") {
    toast.style.bottom = "20px";
    toast.style.right = "20px";
  } else if (position === "top-center") {
    toast.style.top = "20px";
    toast.style.left = "50%";
    toast.style.transform = "translateX(-50%)";
  }

  toast.style.backgroundColor = "rgba(255, 255, 255, 0)";
  toast.style.backdropFilter = "blur(6px)";

  toast.style.color = "#EEA7ED";
  toast.style.padding = "12px 24px";
  toast.style.borderRadius = "5px";
  toast.style.zIndex = 10000;
  toast.style.fontSize = "14px";
  toast.style.fontWeight = "600";
  toast.style.border = "1px solid #EEA7ED";
  toast.innerHTML = message;
  toast.classList.add("bloom-toast");

  document.body.appendChild(toast);

  setTimeout(
    () => {
      toast.style.transition = "opacity 0.5s ease-out";
      toast.style.opacity = "0";
      setTimeout(() => toast.remove(), 500);
    },
    position === "top-center" ? 10000 : 3000
  );
}

/*
Status:
- 0: Pending
- 1: Included
- 2: Failed
- 3: Tx not included
- 4: API Error
*/

async function shouldPlayNotificationSound() {
  const { "bloom.audioSettings": audioSettings } = await chrome.storage.local.get("bloom.audioSettings");
  return audioSettings?.notificationSound !== "off";
}

function normalizeToastId(id) {
  try {
    if (!id || typeof id !== "string") return id;
    const idx = id.indexOf("QT-");
    return idx >= 0 ? id.substring(idx) : id;
  } catch (_) {
    return id;
  }
}

const toastSystem = {
  activeToasts: {},
  toastGap: 10,
  basePosition: 20,
  cleanupInterval: null,

  showToast: async function (message) {
    this.removeToast(message.id, false);

    const toast = this.createToastElement(message);

    document.body.appendChild(toast);

    this.activeToasts[message.id] = toast;

    this.positionAllToasts();

    const playSound = await shouldPlayNotificationSound();
    if (playSound) {
      if (message.status === 1) {
        successAudio.currentTime = 0;
        successAudio.play();
      } else if (message.status !== 0) {
        errorAudio.currentTime = 0;
        errorAudio.play();
      }
    }

    toast.dataset.createdAt = Date.now().toString();
    toast.dataset.ttlMs = (message.status === 0 ? 15000 : 3500).toString();
    toast.autoRemoveTimeout = setTimeout(() => {
      if (this.activeToasts[message.id] === toast) {
        this.removeToast(message.id, true);
      } else if (toast && toast.parentNode) {
        try { toast.remove(); } catch (_) {}
      }
    }, 3000);

    return toast;
  },

  removeToast: function (id, animate = true) {
    const toast = this.activeToasts[id];
    if (!toast) return;

    if (toast.autoRemoveTimeout) {
      clearTimeout(toast.autoRemoveTimeout);
    }

    if (animate) {
      toast.style.opacity = "0";
      toast.style.transform = "translate(-50%, -10px)";

      setTimeout(() => {
        if (toast.spinnerStyle) {
          toast.spinnerStyle.remove();
        }

        toast.remove();

        delete this.activeToasts[id];

        this.positionAllToasts();
      }, 300);
    } else {
      if (toast.spinnerStyle) {
        toast.spinnerStyle.remove();
      }

      toast.remove();
      delete this.activeToasts[id];
    }
    this.cleanupOrphans();
  },

  positionAllToasts: function () {
    const ids = Object.keys(this.activeToasts);
    let currentPosition = this.basePosition;

    ids.forEach((id) => {
      const toast = this.activeToasts[id];
      const height = toast.offsetHeight;

      toast.style.transition =
        "transform 0.3s ease, opacity 0.3s ease, top 0.3s ease";
      toast.style.top = `${currentPosition}px`;

      currentPosition += height + this.toastGap;
    });
  },

  createToastElement: function (message) {
    const toast = document.createElement("div");
    toast.classList.add("bloom-swap-toast");
    toast.classList.add(`${toastClassName}-${message.id}`);

    toast.style.position = "fixed";
    toast.style.zIndex = "99999";
    toast.style.left = "50%";
    toast.style.transform = "translate(-50%, -10px)";

    toast.style.opacity = "0";
    toast.style.transition = "transform 0.3s ease, opacity 0.3s ease";

    toast.style.backgroundColor = "rgba(15, 15, 20, 0.92)";
    toast.style.backdropFilter = "blur(6px)";
    toast.style.color = "#FFFFFF";
    toast.style.padding = "14px 18px";
    toast.style.borderRadius = "2px";
    toast.style.fontSize = "13px";
    toast.style.fontWeight = "400";
    toast.style.letterSpacing = "0.2px";
    toast.style.boxShadow = "0 1px 3px rgba(0, 0, 0, 0.12)";
    toast.style.border = "1px solid rgba(30, 30, 35, 0.8)";
    toast.style.width = "max-content";
    toast.style.maxWidth = "80%";
    toast.style.cursor = "pointer";

    let accentColor = "#EEA7ED";
    let messageText = "";
    let iconHTML = "";

    const showTxLink =
      (message.status === 1 || message.status === 2) && message.tx_hash;

    if (message.status === 0) {
      accentColor = "#EEA7ED";
      messageText = `${message.walletLabel ? `${message.walletLabel} - ` : ""
        }Swap transaction pending...`;
      iconHTML = `
        <div class="spinner-container" style="width: 16px; height: 16px; margin-right: 14px; position: relative;">
          <div class="spinner-outer" style="position: absolute; width: 16px; height: 16px; border: 2px solid rgba(238, 167, 237, 0.15); border-radius: 50%;"></div>
          <div class="spinner-inner" style="position: absolute; width: 16px; height: 16px; border: 2px solid transparent; border-top-color: #EEA7ED; border-radius: 50%;"></div>
        </div>
      `;
    } else if (message.status === 1) {
      accentColor = "#4CAF50";
      messageText = showTxLink
        ? `<span style="display: flex; align-items: center;">
             <a href="https://solscan.io/tx/${message.tx_hash
        }" target="_blank" rel="noopener noreferrer" 
                style="color: #FFFFFF; text-decoration: underline; text-decoration-color: rgba(76, 175, 80, 0.7); text-underline-offset: 2px; display: inline-flex; align-items: center;">
               ${message.walletLabel ? `${message.walletLabel} - ` : ""}${message.side
        } transaction included
               <svg width="12" height="12" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style="margin-left: 4px; opacity: 0.7;">
                 <path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6" stroke="#4CAF50" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                 <path d="M15 3h6v6" stroke="#4CAF50" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                 <path d="M10 14L21 3" stroke="#4CAF50" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
               </svg>
             </a>
           </span>`
        : `${message.walletLabel ? `${message.walletLabel} - ` : ""}${message.side
        } transaction included!`;
      iconHTML = `
        <div style="width: 18px; height: 18px; margin-right: 14px; position: relative;">
          <div style="position: absolute; top: 0; left: 0; width: 18px; height: 18px; border-radius: 50%; background-color: rgba(76, 175, 80, 0.15);"></div>
          <div style="position: absolute; top: 4px; left: 4px; width: 10px; height: 10px; display: flex; align-items: center; justify-content: center;">
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M5 13L9 17L19 7" stroke="#4CAF50" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </div>
        </div>
      `;
    } else {
      accentColor = "#F44336";
      messageText = showTxLink
        ? `<span style="display: flex; align-items: center;">
             <a href="https://solscan.io/tx/${message.tx_hash
        }" target="_blank" rel="noopener noreferrer" 
                style="color: #FFFFFF; text-decoration: underline; text-decoration-color: rgba(244, 67, 54, 0.7); text-underline-offset: 2px; display: inline-flex; align-items: center;">
               ${message.walletLabel ? `${message.walletLabel} - ` : ""}${message.side
        } transaction failed
               <svg width="12" height="12" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style="margin-left: 4px; opacity: 0.7;">
                 <path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6" stroke="#F44336" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                 <path d="M15 3h6v6" stroke="#F44336" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                 <path d="M10 14L21 3" stroke="#F44336" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
               </svg>
             </a>
           </span>`
        : (() => {
          switch (message.status) {
            case 2:
              return `${message.walletLabel ? `${message.walletLabel} - ` : ""
                }${message.side} transaction failed!`;
            case 3:
              return `${message.walletLabel ? `${message.walletLabel} - ` : ""
                }Swap transaction wasn't included!`;
            case 4:
              return `${message.walletLabel ? `${message.walletLabel} - ` : ""
                }${message.error ? message.error : "Error sending transaction!"
                }`;
            default:
              return `${message.walletLabel ? `${message.walletLabel} - ` : ""
                }Unknown error!`;
          }
        })();
      iconHTML = `
        <div style="width: 18px; height: 18px; margin-right: 14px; position: relative;">
          <div style="position: absolute; top: 0; left: 0; width: 18px; height: 18px; border-radius: 50%; background-color: rgba(244, 67, 54, 0.15);"></div>
          <div style="position: absolute; top: 4px; left: 4px; width: 10px; height: 10px; display: flex; align-items: center; justify-content: center;">
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M18 6L6 18" stroke="#F44336" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
              <path d="M6 6L18 18" stroke="#F44336" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </div>
        </div>
      `;
    }

    const contentHTML = `
      <div style="display: flex; align-items: center;">
        <div style="width: 3px; align-self: stretch; background-color: ${accentColor}; margin-right: 14px;"></div>
        ${iconHTML}
        <div style="flex: 1; line-height: 1.4;">${messageText}</div>
      </div>
      <div style="position: absolute; bottom: 0; left: 0; width: 100%; height: 1px; overflow: hidden;">
        <div class="progress-bar" style="height: 100%; width: 100%; background: ${accentColor}; opacity: 0.7; transform: translateX(-100%);"></div>
      </div>
    `;

    toast.innerHTML = contentHTML;

    if (message.status === 0) {
      const spinnerStyle = document.createElement("style");
      spinnerStyle.textContent = `
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        .${toastClassName}-${message.id} .spinner-inner {
          animation: spin 1s linear infinite;
        }
      `;
      document.head.appendChild(spinnerStyle);
      toast.spinnerStyle = spinnerStyle;
    }

    toast.addEventListener("click", (e) => {
      if (e.target.tagName === "A" || e.target.closest("a")) {
        return;
      }

      this.removeToast(message.id, true);
    });

    setTimeout(() => {
      toast.style.opacity = "1";
      toast.style.transform = "translate(-50%, 0)";

      const progressBar = toast.querySelector(".progress-bar");
      progressBar.style.transition = `transform 3s linear`;
      progressBar.style.transform = "translateX(0)";
    }, 10);

    if (!this.cleanupInterval) {
      this.cleanupInterval = setInterval(() => this.cleanupOrphans(), 5000);
    }
    return toast;
  },

  cleanupOrphans: function () {
    try {
      const nodes = Array.from(document.querySelectorAll(".bloom-swap-toast, .bloom-toast"));
      const now = Date.now();
      nodes.forEach((node) => {
        const isTracked = Object.values(this.activeToasts).includes(node);
        const createdAt = parseInt(node.dataset.createdAt || "0", 10);
        const ttl = parseInt(node.dataset.ttlMs || "5000", 10);
        const expired = createdAt && now - createdAt > Math.max(ttl, 5000);
        if (!isTracked || expired) {
          try { node.remove(); } catch (_) {}
        }
      });

      Object.keys(this.activeToasts).forEach((k) => {
        const el = this.activeToasts[k];
        if (!el || !document.body.contains(el)) {
          delete this.activeToasts[k];
        }
      });

      this.positionAllToasts();
    } catch (_) {}
  }
};

function showSwapToast(message) {
  return toastSystem.showToast(message);
}

function showSplitToast(message) {
  return toastSystem.showToast(message);
}
