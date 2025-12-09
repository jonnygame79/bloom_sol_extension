const activeObservers = {};
const platform = "padre";

async function getPoolId() {
  const urlParts = window.location.href.split("/trade/solana/");
  let poolId = "";
  if (urlParts.length > 1) {
    poolId = urlParts[1].split("?")[0];
  }
  if (!poolId) return showToast("Token not found!");
  return poolId;
}

async function getTokenMint() {
  const solscanAnchor = document.querySelector("a[href*='solscan.io/token']");
  if (!solscanAnchor) return showToast("Token mint not found!");

  const tokenMint = solscanAnchor.href.split("token/")[1].split("?")[0];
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
  activeObservers["memescope"]?.forEach((observer) => observer.disconnect());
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
  if (request.message === "padre-memescope") {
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
  } else if (request.message === "padre-token") {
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
    addBloomQuickPanel(getPoolId, getTokenMint, tabId);
  } else if (request.message === "quickBuyAmount") {
    if (currentPage === "padre-memescope") {
      const cards = Array.from(
        document.querySelectorAll("a[href*='x.com/search?q=(']")
      );
      cards.forEach((card) => {
        addMemescopeButtons(card.closest("div[role='gridcell']"), true);
      });
    }
  } else if (request.message === "reset" && currentPage === "padre-token") {
    addBloomQuickPanel(getPoolId, getTokenMint, tabId);
  }
});

// HANDLERS

async function handleMemescope() {
  quickBuyAmount =
    (await chrome.storage.local.get("bloom.quickBuyAmount"))?.[
    "bloom.quickBuyAmount"
    ] || 0.5;

  const allCards = Array.from(
    document.querySelectorAll("a[href*='x.com/search?q=(']")
  );
  allCards.forEach((card) => addMemescopeButtons(card.closest("div[role='gridcell']"), true));

  const observer = new MutationObserver((mutations) => {
    mutations.forEach((mutation) => {
      mutation.addedNodes.forEach((node) => {
        if (node.nodeName && node.nodeName.toLowerCase() === "div") {
          const lpLinks = node.querySelectorAll("a[href*='x.com/search?q=(']");
          lpLinks.forEach((lpLink) =>
            addMemescopeButtons(lpLink.closest("div[role='gridcell']"), true)
          );
        }
      });
    });
  });

  observer.observe(document.body, { childList: true, subtree: true });
  activeObservers["memescope"]
    ? activeObservers["memescope"].push(observer)
    : (activeObservers["memescope"] = [observer]);
}

function addMemescopeButtons(card, reload = false) {
  try {
    const existingBuyButton = card.querySelector(".bloom-buy-qt-btn");
    if (existingBuyButton && !reload) return
    else if (existingBuyButton) existingBuyButton.remove()

    const poolAnchor = card.querySelector("a[href*='x.com/search?q=(']");
    if (!poolAnchor) return;
    const poolUrl = poolAnchor.href;
    if (!poolUrl) return;
    const poolId = poolUrl
      ?.split("x.com/search?q=(")[1]
      ?.split("%20")[0]
    if (!poolId || poolId.startsWith("0x")) return;
    const actionArea = card.querySelector("button.trenches-quick-buy-hover");

    addMemescopeBuyButton(actionArea, poolId, quickBuyAmount);
  } catch (error) {
    console.error("Failed to add Bloom button:", error);
  }
}

function addMemescopeBuyButton(actionArea, poolId, quickBuyAmount) {
  const bloomButton = actionArea.cloneNode(true);
  bloomButton.classList.add("bloom-buy-qt-btn");
  bloomButton.style.zIndex = 99999;
  for (const className of bloomButton.classList) {
    if (className.includes("MuiButton")) {
      bloomButton.classList.remove(className);
    }
  }
  bloomButton.classList.remove('Mui-disabled')
  bloomButton.classList.add('MuiButton-secondarySuccess')
  bloomButton.disabled = false;
  bloomButton.style.color = 'rgb(17, 17, 17)'
  const firstSpan = bloomButton.querySelector("span");
  if (!firstSpan) return;
  firstSpan.textContent = "🌸";
  firstSpan.style.backgroundColor = "transparent";
  firstSpan.style.marginRight = "4px";

  const allSpans = Array.from(bloomButton.querySelectorAll("span"));
  const lastSpan = allSpans[allSpans.length - 1];
  if (!lastSpan) return;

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

  insertAfter(actionArea, bloomButton);
}
