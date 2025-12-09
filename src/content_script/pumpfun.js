const platform = "pumpfun";
let profileObservers = [];

async function getTokenMint() {
  const tokenMint = window.location.pathname.split("/").pop();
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
  return tokenMint;
}

async function getPoolId() {
  return getTokenMint();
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
  if (sitePreferences[platform] === false) return;
  if (request.message === "pumpfun-board") {
    quickBuyAmount =
      (await chrome.storage.local.get("bloom.quickBuyAmount"))?.[
      "bloom.quickBuyAmount"
      ] || 0.5;
    currentPage = "pumpfun-board";
    const container = await findBoardContainer();
    if (container) {
      const allCards = Array.from(container.children);
      allCards.forEach((card) => {
        addBoardButtons(card);
      });
      const observer = new MutationObserver((mutations) => {
        for (const m of mutations) {
          if (m.addedNodes.length > 0) {
            m.addedNodes.forEach((n) => {
              addBoardButtons(n);
            });
          }
        }
      });
      observer.observe(container, { childList: true });
    }
  } else if (request.message === "pumpfun-profile") {
    quickBuyAmount =
      (await chrome.storage.local.get("bloom.quickBuyAmount"))?.[
      "bloom.quickBuyAmount"
      ] || 0.5;
    currentPage = "pumpfun-profile";
    const container = await findProfileContainer();
    if (container) {
      addProfileButtons(container);
      const observer = new MutationObserver((mutations) => {
        if (
          Array.from(mutations).find(
            (m) =>
              m.addedNodes.length > 0 &&
              Array.from(m.addedNodes).every(
                (n) => n.nodeName.toLowerCase() !== "button"
              )
          )
        ) {
          addProfileButtons(container);
        }
      });
      observer.observe(container, { childList: true, subtree: true });
    }
  } else if (request.message === "pumpfun-advanced") {
    quickBuyAmount =
      (await chrome.storage.local.get("bloom.quickBuyAmount"))?.[
      "bloom.quickBuyAmount"
      ] || 0.5;
    currentPage = "pumpfun-advanced";
    const main = await findMain();
    if (main) {
      const tBody = await findTableBody(main);
      if (tBody) {
        const tds = tBody.querySelectorAll("td.sticky");
        tds.forEach((td) => {
          const card = td.parentElement;
          addAdvancedButton(card, td);
        });
      }
      const observer = new MutationObserver((mutations) => {
        for (const m of mutations) {
          if (m.addedNodes.length > 0) {
            const addedTds = Array.from(m.addedNodes).filter(
              (n) =>
                n.nodeName.toLowerCase() === "td" &&
                n.classList.contains("sticky")
            );
            addedTds.forEach((td) => {
              const card = td.parentElement;
              addAdvancedButton(card, td);
            });
            const addedTrs = Array.from(m.addedNodes).filter(
              (n) => n.nodeName.toLowerCase() === "tr"
            );
            addedTrs.forEach((tr) => {
              const td = tr.querySelector("td.sticky");
              addAdvancedButton(tr, td);
            });
          }
        }
      });
      observer.observe(main, { childList: true, subtree: true });
    }
  } else if (request.message === "pumpfun-token") {
    currentPage = "pumpfun-token";
    addBloomQuickPanel(getPoolId, getTokenMint, tabId);
  } else if (request.message === "quickBuyAmount") {
    quickBuyAmount =
      (await chrome.storage.local.get("bloom.quickBuyAmount"))?.[
      "bloom.quickBuyAmount"
      ] || 0.5;
    if (currentPage === "pumpfun-board") {
      const container = await findBoardContainer();
      if (container) {
        const allCards = Array.from(container.children);
        allCards.forEach((card) => {
          addBoardButtons(card, quickBuyAmount);
        });
      }
    } else if (currentPage === "pumpfun-profile") {
      const container = await findProfileContainer();
      if (container) {
        addProfileButtons(container);
      }
    } else if (currentPage === "pumpfun-advanced") {
      const main = await findMain();
      if (main) {
        const tBody = await findTableBody(main);
        if (tBody) {
          const tds = tBody.querySelectorAll("td.sticky");
          tds.forEach((td) => {
            const card = td.parentElement;
            addAdvancedButton(card, td, quickBuyAmount);
          });
        }
      }
    }
  } else if (request.message === "reset" && currentPage === "pumpfun-token") {
    addBloomQuickPanel(getPoolId, getTokenMint, tabId);
  } else {
    currentPage = "other";
  }
});

async function findBoardContainer(timeout = 5000) {
  for (let i = 0; i < timeout / 500; i++) {
    const container = document.querySelector("div.grid-col-1.gap-4");
    if (container) return container;
    await new Promise((r) => setTimeout(r, 500));
  }
  return null;
}

async function findProfileContainer(timeout = 5000) {
  for (let i = 0; i < timeout / 500; i++) {
    const container = document.querySelector("div.grid.items-start");
    if (container) return container;
    await new Promise((r) => setTimeout(r, 500));
  }
  return null;
}

async function findMain(timeout = 5000) {
  for (let i = 0; i < timeout / 500; i++) {
    const container = document.querySelector("main");
    if (container) return container;
    await new Promise((r) => setTimeout(r, 500));
  }
  return null;
}

async function findTableBody(main, timeout = 5000) {
  for (let i = 0; i < timeout / 500; i++) {
    const container = main.querySelector(
      'tbody[data-testid="virtuoso-item-list"]'
    );
    if (container) return container;
    await new Promise((r) => setTimeout(r, 500));
  }
  return null;
}

function addBoardButtons(card) {
  try {
    const existingBuyButton = card.querySelector(".bloom-buy-qt-btn");
    if (existingBuyButton) existingBuyButton.remove();

    const poolLink = card.querySelector('a[href*="/coin/"]');
    if (!poolLink) return;

    const hfit = card.querySelector(".grid.h-fit");
    if (!hfit) return;
    const actionArea = hfit.firstElementChild;
    if (!actionArea) return;

    hfit.style.width = "100%";

    const buttonClass = "bloom-buy-qt-btn";
    const buttonText = `🌸 ${quickBuyAmount}`;

    const bloomButton = document.createElement("button");

    bloomButton.innerHTML = buttonText;
    bloomButton.type = "button";
    bloomButton.classList.add(buttonClass);

    bloomButton.style.border = "1px solid #EEA7ED";
    bloomButton.style.zIndex = 1000;
    bloomButton.style.marginLeft = "auto";
    bloomButton.style.marginRight = "48px";
    bloomButton.style.borderRadius = "4px";
    bloomButton.style.padding = "4px 8px";
    const tokenMint = poolLink.href.split("/").pop();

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

    actionArea.appendChild(bloomButton);
  } catch (error) {
    console.error("Failed to add Bloom button:", error);
  }
}

function addProfileButtons(container) {
  if (profileObservers.length) {
    profileObservers.forEach((observer) => observer.disconnect());
    profileObservers = [];
  }
  const lastChild = container.lastChild;
  const isHeldTab = lastChild.classList.contains("grid");
  const isCreatedTab = lastChild.classList.contains("max-w-[400px]");
  if (!isHeldTab && !isCreatedTab) return;

  function addCoinButton(coin) {
    coin.firstElementChild.style =
      "display: flex; justify-content: space-between; align-items: center;";
    const existingBuyButton = coin.querySelector(".bloom-buy-qt-btn");
    if (existingBuyButton) return;
    const tokenMint = coin?.href.split("/").pop();
    if (!tokenMint) return;
    const bloomButton = document.createElement("button");
    bloomButton.innerHTML = `🌸 ${quickBuyAmount}`;
    bloomButton.type = "button";
    bloomButton.classList.add("bloom-buy-qt-btn");
    bloomButton.style.border = "1px solid #EEA7ED";
    bloomButton.style.zIndex = 1000;
    bloomButton.style.marginLeft = "auto";
    bloomButton.style.borderRadius = "4px";
    bloomButton.style.padding = "4px 8px";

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

    coin.firstElementChild.appendChild(bloomButton);
  }
  const allCoins = container.querySelectorAll("a[href*='/coin/']");
  allCoins.forEach((coin) => {
    addCoinButton(coin);
  });
  const observer = new MutationObserver((mutations) => {
    const allCoins = container.querySelectorAll("a[href*='/coin/']");
    allCoins.forEach((coin) => {
      addCoinButton(coin);
    });
  });
  observer.observe(container, { childList: true, subtree: true });
  profileObservers.push(observer);
}

async function addAdvancedButton(card, td) {
  const existingBuyButton = card.querySelector(".bloom-buy-qt-btn");
  if (existingBuyButton) existingBuyButton.remove();

  const tokenMint = card
    .querySelector("a[href*='/coin/']")
    ?.href.split("/")
    .pop();
  if (!tokenMint) return;

  const currentBuyButton = td.querySelector("button");
  if (!currentBuyButton) return;

  const bloomButton = currentBuyButton.cloneNode(true);
  const p = document.createElement("p");
  p.textContent = `🌸`;
  p.classList.add("mr-2");
  const img = bloomButton.querySelector("img");
  if (!img) return;
  insertBefore(img, p);
  img.remove();
  const previousSpan = bloomButton.querySelector("span");
  if (!previousSpan) return;
  const span = previousSpan.cloneNode(true);
  span.textContent = `${quickBuyAmount}`;
  previousSpan.remove();
  bloomButton.classList.add("bloom-buy-qt-btn");
  bloomButton.style.background = "none";
  bloomButton.style.border = "1px solid #EEA7ED";
  bloomButton.style.zIndex = 1000;
  bloomButton.style.borderRadius = "4px";
  bloomButton.style.marginTop = "12px";
  bloomButton.style.color = "white";
  bloomButton.style.padding = 0;

  const textWrapper = document.createElement("div");
  textWrapper.style.display = "flex";
  textWrapper.style.alignItems = "center";
  textWrapper.style.margin = "auto";
  textWrapper.appendChild(p);
  textWrapper.appendChild(span);
  bloomButton.appendChild(textWrapper);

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
      if (order?.status === "success") {
        showToast("Order placed successfully!");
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

  insertAfter(currentBuyButton, bloomButton);
}
