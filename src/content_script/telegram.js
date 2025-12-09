let currentObservers = [];
const platform = "telegram";

let currentPage,
  quickBuyAmount,
  autoBuyAmount,
  autoBuyStartedAt = 0,
  seenMessages = [],
  boughtAddresses = [],
  tabId;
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
  if (request.event !== "onActivated") autoBuyStartedAt = 0;
  else if (autoBuyStartedAt && sitePreferences[platform] !== false)
    autoBuyStartedAt = Date.now();
  removeBloomQuickPanels();
  if (sitePreferences[platform] === false) return;
  if (request.message === "telegram") {
    if (request.event === "onCompleted") {
      const url = window.location.href;
      if (url.includes("/a/")) {
        showToast(
          'Please use the "K" version for the Bloom extension to work!',
          "top-center",
          true
        );
      }
    }
    quickBuyAmount =
      (await chrome.storage.local.get("bloom.quickBuyAmount"))?.[
      "bloom.quickBuyAmount"
      ] || 0.5;
    const scraperSettings =
      (await chrome.storage.local.get("bloom.scraperSettings"))?.[
      "bloom.scraperSettings"
      ] || {};
    autoBuyAmount = scraperSettings.telegramAutoBuyAmount || quickBuyAmount;
    currentPage = "telegram";
    currentObservers.forEach((observer) => observer.disconnect());
    currentObservers = [];
    const titleContainer = await findTitleContainer();
    if (titleContainer) addAutoBuyToggleButton(titleContainer);
    const allMessages = Array.from(
      document.body.querySelectorAll("div[data-mid]")
    );
    allMessages.forEach((message) => {
      const messageId = message.getAttribute("data-mid");
      const timestamp = message.getAttribute("data-timestamp");
      if (!messageId) return;
      processMessage(message, messageId, timestamp);
    });
    const observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        m?.addedNodes?.forEach(async (node) => {
          if (
            (node.nodeName === "DIV" &&
              node.classList.contains("sidebar-header") &&
              node.classList.contains("topbar")) ||
            (node.nodeName === "SPAN" && node.classList.contains("peer-title"))
          ) {
            autoBuyStartedAt = 0;
            const titleContainer = await findTitleContainer();
            if (titleContainer) addAutoBuyToggleButton(titleContainer);
            const allMessages = Array.from(
              document.body.querySelectorAll("div[data-mid]")
            );
            allMessages.forEach((message) => {
              const messageId = message.getAttribute("data-mid");
              const timestamp = message.getAttribute("data-timestamp");
              if (!messageId) return;
              processMessage(message, messageId, timestamp);
            });
          } else if (
            node.nodeName === "DIV" &&
            node.classList.contains("bubbles-group")
          ) {
            const allMessages = Array.from(
              node.querySelectorAll("div[data-mid]")
            );
            allMessages.forEach((message) => {
              const messageId = message.getAttribute("data-mid");
              const timestamp = message.getAttribute("data-timestamp");
              if (!messageId) return;
              processMessage(message, messageId, timestamp);
            });
          } else if (node.nodeName === "DIV" && node.getAttribute("data-mid")) {
            const messageId = node.getAttribute("data-mid");
            const timestamp = node.getAttribute("data-timestamp");
            if (!messageId) return;
            processMessage(node, messageId, timestamp);
          } else if (
            node.nodeName === "DIV" &&
            node.classList.contains("bubbles-inner")
          ) {
            const allMessages = Array.from(
              node.querySelectorAll("div[data-mid]")
            );
            allMessages.forEach((message) => {
              const messageId = message.getAttribute("data-mid");
              const timestamp = message.getAttribute("data-timestamp");
              if (!messageId) return;
              processMessage(message, messageId, timestamp);
            });
          }
        });
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });

    currentObservers.push(observer);
  }
  if (request.message === "quickBuyAmount") {
    quickBuyAmount =
      (await chrome.storage.local.get("bloom.quickBuyAmount"))?.[
      "bloom.quickBuyAmount"
      ] || 0.5;
    const scraperSettings =
      (await chrome.storage.local.get("bloom.scraperSettings"))?.[
      "bloom.scraperSettings"
      ] || {};
    autoBuyAmount = scraperSettings.telegramAutoBuyAmount || quickBuyAmount;
    if (currentPage === "telegram") {
      const titleContainer = await findTitleContainer();
      if (!titleContainer) return;
      const allMessages = document.body.querySelectorAll("div[data-mid]");
      allMessages.forEach((message) => {
        const messageId = message.getAttribute("data-mid");
        if (!messageId) return;
        processMessage(message, messageId);
      });
    }
  } else if (request.message === "scraperAmount") {
    const scraperSettings =
      (await chrome.storage.local.get("bloom.scraperSettings"))?.[
      "bloom.scraperSettings"
      ] || {};
    autoBuyAmount = scraperSettings.telegramAutoBuyAmount || quickBuyAmount;
  }
});

async function findTitleContainer(timeout = 5000) {
  for (let i = 0; i < timeout / 500; i++) {
    const container = document.querySelector("div.chat-info-container");
    if (container) return container;
    await new Promise((r) => setTimeout(r, 500));
  }
  return null;
}

function processMessage(element, messageId, timestamp) {
  try {
    const existingButtonContainer = element.querySelector(
      ".bloom-button-container"
    );
    if (existingButtonContainer) {
      return;
    }

    const spoilersContainer = element.querySelector(
      ".message.spoilers-container"
    );
    if (!spoilersContainer) {
      return;
    }
    const messageContent = spoilersContainer.querySelector(
      ".translatable-message"
    );
    if (!messageContent) {
      const codeElements = spoilersContainer.querySelectorAll("code");
      codeElements.forEach((codeElement) => {
        transformNode(codeElement);
      });
      return;
    }

    for (const child of Array.from(messageContent.childNodes)) {
      transformNode(child);
    }
  } catch (error) {
    console.error("Failed to add Bloom button:", error);
  }

  async function handleAutoBuy(address) {
    if (autoBuyStartedAt && !seenMessages.includes(messageId)) {
      seenMessages.push(messageId);
      if (timestamp * 1_000 <= autoBuyStartedAt) {
        return;
      }

      const timeElapsed = Date.now() - timestamp * 1_000;
      if (timeElapsed > 30_000) {
        return;
      }

      if (boughtAddresses.includes(address)) {
        return;
      }

      boughtAddresses.push(address);

      const token = await getBloomToken();
      if (!token) {
        return;
      }

      let submitted = false;
      let activeRegions = ["EU1", "US1"];
      let chosenRegion =
        (await chrome.storage.local.get("bloom.activeRegion"))?.[
        "bloom.activeRegion"
        ] || "EU1";
      while (!submitted && activeRegions.length) {
        const swapPayload = {
          selectedRegion: chosenRegion,
          address: address,
          authToken: token,
          amount: autoBuyAmount,
          side: "Buy",
        };
        const buyOrder = await executeSwap(swapPayload, tabId, true);
        if (buyOrder?.success) {
          submitted = true;
        } else if (buyOrder?.error === "already_bought") {
          showToast("Already bought this token!");
          submitted = true;
        } else if (buyOrder?.error === "timeout") {
          showSwapToast({ status: 4, side: "Buy" });
          activeRegions.splice(activeRegions.indexOf(chosenRegion), 1);
          chosenRegion = activeRegions[0];
          await chrome.storage.local.set({
            "bloom.activeRegion": chosenRegion,
          });
          break;
        } else {
          showSwapToast({ status: 4, side: "Buy" });
          break;
        }
      }
    }
  }

  function transformNode(node) {
    const ADDRESS_REGEX = /\b[1-9A-HJ-NP-Za-km-z]{43,44}\b/g;

    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.textContent;
      let match;
      let lastIndex = 0;
      const fragment = document.createDocumentFragment();

      while ((match = ADDRESS_REGEX.exec(text)) !== null) {
        const address = match[0];

        handleAutoBuy(address);
        const start = match.index;
        const end = start + address.length;

        if (start > lastIndex) {
          fragment.appendChild(
            document.createTextNode(text.slice(lastIndex, start))
          );
        }

        const addressSpan = document.createElement("span");
        addressSpan.textContent = address;

        const bloomButton = createBloomButton(address);
        addressSpan.appendChild(bloomButton);

        fragment.appendChild(addressSpan);
        lastIndex = end;
      }

      if (lastIndex < text.length) {
        fragment.appendChild(document.createTextNode(text.slice(lastIndex)));
      }

      if (fragment.childNodes.length > 0) {
        node.replaceWith(fragment);
      }
    } else if (node.nodeType === Node.ELEMENT_NODE) {
      const nodeName = node.nodeName.toLowerCase();

      if (nodeName === "a") {
        const anchorText = node.textContent || "";
        const textMatches = anchorText.match(ADDRESS_REGEX);

        if (textMatches?.length) {
          textMatches.forEach(async (address) => {
            handleAutoBuy(address);
            const bloomBtn = createBloomButton(address);
            node.insertAdjacentElement("afterend", bloomBtn);
          });
          return;
        }
      } else if (nodeName === "span") {
        if (node.classList.contains("spoiler")) {
          const spoilerText = node.querySelector("span.spoiler-text");
          if (spoilerText) {
            transformNode(spoilerText);
          }
        } else if (node.classList.contains("spoiler-text")) {
          const spoilerText = node.textContent;
          const codeMatches = spoilerText.match(ADDRESS_REGEX);
          if (codeMatches?.length) {
            codeMatches.forEach(async (address) => {
              handleAutoBuy(address);
              const bloomBtn = createBloomButton(address);
              node.parentElement.insertAdjacentElement("afterend", bloomBtn);
            });
          }
        }
      } else if (nodeName === "pre") {
        const codeElement = node.querySelector("code");
        if (codeElement) {
          transformNode(codeElement);
        }
      } else if (nodeName === "code") {
        const codeText = node.textContent;
        const codeMatches = codeText.match(ADDRESS_REGEX);

        if (codeMatches?.length) {
          codeMatches.forEach(async (address) => {
            if (address === address.toLowerCase()) {
              return;
            }

            handleAutoBuy(address);
            const bloomBtn = createBloomButton(address);
            const targetElement = node.closest("pre");
            (targetElement || node).insertAdjacentElement("afterend", bloomBtn);
          });
          return;
        }
      } else {
        const text = node.textContent;
        const textMatches = text.match(ADDRESS_REGEX);
        if (textMatches?.length) {
          textMatches.forEach(async (address) => {
            handleAutoBuy(address);

            const bloomBtn = createBloomButton(address);
            node.insertAdjacentElement("afterend", bloomBtn);
          });
        }
      }
    }
  }

  function createBloomButton(address) {
    const buttonContainer = document.createElement("span");
    buttonContainer.style.display = "inline-flex";
    buttonContainer.style.gap = "4px";
    buttonContainer.style.marginLeft = "4px";
    buttonContainer.classList.add("bloom-button-container");

    const bloomButton = document.createElement("button");
    bloomButton.classList.add("bloom-buy-qt-btn");

    bloomButton.style.display = "inline-flex";
    bloomButton.style.alignItems = "center";
    bloomButton.style.justifyContent = "center";
    bloomButton.style.gap = "4px";
    bloomButton.style.background = "transparent";
    bloomButton.style.border = "1px solid #EEA7ED";
    bloomButton.style.borderRadius = "4px";
    bloomButton.style.cursor = "pointer";
    bloomButton.style.color = "white";
    bloomButton.style.padding = "4px 6px";
    bloomButton.style.transition = "all 0.2s ease";

    bloomButton.innerHTML = `
    <svg width="14" height="14" viewBox="0 0 72 72" fill="none" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" style="margin-right: 4px;">
<rect width="72" height="72" fill="url(#pattern0_8_20121)"/>
<defs>
<pattern id="pattern0_8_20121" patternContentUnits="objectBoundingBox" width="1" height="1">
<use xlink:href="#image0_8_20121" transform="scale(0.0138889)"/>
</pattern>
<image id="image0_8_20121" width="72" height="72" xlink:href="data:image/png;base64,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"/>
</defs>
</svg>`;

    const textSpan = document.createElement("span");
    textSpan.textContent = quickBuyAmount;

    bloomButton.appendChild(textSpan);

    bloomButton.onclick = async (evt) => {
      evt.stopPropagation();
      evt.preventDefault();
      const token = await getBloomToken();
      if (!token) {
        return chrome.runtime.sendMessage({
          message: "openTab",
          url: `https://t.me/BloomSolana_bot?start=ref_QT_ca_${address}`,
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
          address,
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

    const panelButton = document.createElement("button");
    panelButton.classList.add("bloom-panel-btn");
    panelButton.style.display = "inline-flex";
    panelButton.style.alignItems = "center";
    panelButton.style.justifyContent = "center";
    panelButton.style.gap = "4px";
    panelButton.style.background = "transparent";
    panelButton.style.border = "1px solid #EEA7ED";
    panelButton.style.borderRadius = "4px";
    panelButton.style.cursor = "pointer";
    panelButton.style.color = "white";
    panelButton.style.padding = "4px 6px";
    panelButton.style.transition = "all 0.2s ease";

    panelButton.innerHTML = `
    <svg width="16" height="16.8" viewBox="0 0 20 21" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M11.6158 12.2868C13.6109 12.3565 15.2818 11.5917 16.4435 10.3827C18.5888 8.15279 19.0029 4.41422 16.5326 1.62946L14.6886 2.72176C14.148 3.04231 13.4573 2.85155 13.145 2.29669C12.8386 1.75315 12.4008 1.29498 11.8653 0.990978C9.49341 -0.381804 6.69215 1.27668 5.75952 4.21562C7.68587 3.38551 8.81792 3.42296 9.51208 3.74003H9.51293C9.64022 3.79752 9.75224 3.86459 9.85237 3.93776C10.1654 4.16383 10.4379 4.52126 10.6973 4.86154C11.2114 5.53603 11.6742 6.14316 12.2998 5.52656C12.5679 5.21037 12.4839 4.70341 12.332 4.22782C12.2722 4.03956 12.2017 3.8561 12.1384 3.69099C12.0067 3.34805 11.9055 3.08432 11.9926 3.02141C12.1716 2.89162 13.4157 3.75832 14.0309 5.26524C14.0785 5.37935 14.1209 5.49694 14.1599 5.61889C15.0637 8.54912 13.0576 11.3635 11.6158 12.2868Z" fill="white"/>
      <path d="M3.42924 12.0429C3.32486 12.5638 3.34947 12.9375 3.44451 12.9828C3.49713 13.008 3.57265 12.9532 3.666 12.8504C3.74471 12.7652 3.83638 12.6469 3.93875 12.5149C4.31868 12.0249 4.84594 11.3449 5.4048 11.4567C6.23708 11.705 5.95657 12.4194 5.64476 13.2136C5.4873 13.6146 5.32186 14.0359 5.2877 14.4279C5.25715 14.7554 5.30297 15.1404 5.49815 15.5838C5.78583 16.2344 6.39683 17.0132 7.56876 17.9269C4.62238 18.5671 1.82282 16.9069 1.79481 14.1117C1.79481 14.1021 1.7946 14.0923 1.79439 14.0825C1.79418 14.0727 1.79396 14.0629 1.79396 14.0533C1.79396 13.4453 1.96029 12.8486 2.25731 12.3208C2.56959 11.7659 2.38375 11.0569 1.84318 10.7363L0 9.64403C0.914803 6.69551 3.34777 5.15548 5.82487 5.13894C7.99646 5.125 10.2029 6.28176 11.4503 8.685C9.94996 7.86534 6.57249 7.48904 4.55195 9.75727C3.89597 10.509 3.56077 11.3905 3.42924 12.0429Z" fill="white"/>
      <path d="M17.9006 16.5036C17.3753 16.8276 16.7702 16.987 16.1584 16.987C15.5466 16.987 15.028 17.507 15.028 18.1473V20.3327C11.9187 21.0305 9.28805 19.4382 8.11781 17.0314C7.20725 15.1604 7.17925 12.7964 8.49374 10.6336C8.5523 12.3765 9.92365 15.5672 12.848 16.2292C12.9854 16.2588 13.1212 16.2815 13.2562 16.2971C14.8159 16.4844 16.1423 15.8233 16.1236 15.6012C16.0975 15.4926 15.8157 15.4472 15.4575 15.3896C15.1865 15.3459 14.8718 15.2953 14.591 15.2048C14.0793 15.0402 13.6805 14.7441 13.8629 14.1186C14.1635 13.645 14.6632 13.5862 15.2239 13.5202C15.4088 13.4985 15.6003 13.4759 15.7935 13.4375C16.7932 13.2371 17.8361 12.6108 18.2324 9.46285C20.2462 11.7616 20.2445 15.0803 17.9006 16.5036Z" fill="white"/>
    </svg>
  `;

    panelButton.onclick = async (evt) => {
      evt.stopPropagation();
      evt.preventDefault();
      removeBloomQuickPanels();
      createQuickTradingPanel(panelButton, address, tabId, "telegram");
    };

    buttonContainer.appendChild(bloomButton);
    buttonContainer.appendChild(panelButton);
    return buttonContainer;
  }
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
    boxSizing: "border-box",
  });
}

function addAutoBuyToggleButton(titleContainer) {
  const existingToggleBtn = titleContainer.querySelector(
    ".bloom-auto-buy-toggle"
  );
  if (existingToggleBtn) {
    existingToggleBtn.remove();
  }

  const toggleButton = document.createElement("button");
  toggleButton.classList.add("bloom-auto-buy-toggle");
  toggleButton.style.background = "transparent";
  toggleButton.style.border = "1px solid #EEA7ED";
  toggleButton.style.color = "#EEA7ED";
  toggleButton.style.cursor = "pointer";
  toggleButton.style.borderRadius = "4px";
  toggleButton.style.fontWeight = "600";
  toggleButton.style.fontSize = "12px";
  toggleButton.style.display = "inline-flex";
  toggleButton.style.alignItems = "center";
  toggleButton.style.justifyContent = "center";
  toggleButton.style.padding = "4px 8px";
  toggleButton.style.marginLeft = "8px";
  toggleButton.style.whiteSpace = "nowrap";

  toggleButton.addEventListener("mouseenter", () => {
    toggleButton.style.background = "rgba(238, 167, 237, 0.1)";
  });
  toggleButton.addEventListener("mouseleave", () => {
    toggleButton.style.background = "transparent";
  });

  updateToggleButtonText(toggleButton);

  toggleButton.addEventListener("click", (ev) => {
    ev.stopPropagation();
    ev.preventDefault();

    if (autoBuyStartedAt) {
      autoBuyStartedAt = 0;
    } else {
      autoBuyStartedAt = Date.now();
    }
    updateToggleButtonText(toggleButton);
    if (autoBuyStartedAt) {
      showToast(`Auto Buy started with ${autoBuyAmount} SOL!`);
    } else {
      showToast("Auto Buy stopped!");
    }
  });

  insertBefore(titleContainer.firstChild, toggleButton);

  function updateToggleButtonText(btn) {
    if (autoBuyStartedAt) {
      btn.textContent = "Stop Auto Buy";
    } else {
      btn.textContent = "Start Auto Buy";
    }
  }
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
      showSplitToast({
        id: `split-error-${Date.now()}`,
        status: 4,
        side: "Split",
        error: "Please select a sender wallet!"
      });
      return;
    }

    if (receivers.length === 0) {
      showSplitToast({
        id: `split-error-${Date.now()}`,
        status: 4,
        side: "Split",
        error: "Please select at least one receiver wallet!"
      });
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
        padding: "6px 12px",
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

      checkbox.addEventListener("click", (e) => {
        e.stopPropagation();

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
  const region = await chrome.storage.local.get("bloom.activeRegion")?.['bloom.activeRegion'] || "eu1";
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
