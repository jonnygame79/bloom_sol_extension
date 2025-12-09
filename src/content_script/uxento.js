const activeObservers = {};
const platform = "uxento";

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
  if (request.message === "uxento-aio") {
    const token = await getBloomToken();
    if (!token && request.event === "onCompleted") {
      showToast(
        "Log in to the Bloom extension to enhance your experience!",
        "top-center"
      );
    }
    const observers = activeObservers["aio"] || [];
    observers.forEach((observer) => observer.disconnect());
    currentPage = request.message;
    handleTokens("aio");
  } else if (request.message === "uxento-vision") {
    const token = await getBloomToken();
    if (!token && request.event === "onCompleted") {
      showToast(
        "Log in to the Bloom extension to enhance your experience!",
        "top-center"
      );
    }
    const observers = activeObservers["vision"] || [];
    observers.forEach((observer) => observer.disconnect());
    currentPage = request.message;
    handleTokens("vision");
  } else if (request.message === "quickBuyAmount") {
    if (
      currentPage === "uxento-aio" ||
      currentPage === "uxento-vision"
    ) {
      const container = await findTokenContainer();
      const cards = Array.from(container.querySelectorAll("a[href*='/lp/']"));
      cards.forEach((card) => addDiscoverTrendingBuyButton(card));
    }
  }
});

// HANDLERS

async function handleTokens(page) {
  const allCaSpans = Array.from(document.querySelectorAll('.font-mono.break-all'));
  allCaSpans.forEach((caSpan) => {
    const parent = caSpan.parentElement
    if (!parent) return
    parent.style.display = 'flex'
    addButtons(parent, caSpan, true);
  });

  const observer = new MutationObserver((mutations) => {
    mutations.forEach((mutation) => {
      mutation.addedNodes.forEach((node) => {
        if (node.nodeName === 'P' && node.classList.contains('font-mono') && node.classList.contains('break-all')) {
          const parent = node.parentElement
          if (!parent) return
          parent.style.display = 'flex'
          addButtons(parent, node, false);
        } else if (node.querySelector) {
          const caSpan = node.querySelector('.font-mono.break-all');
          if (!caSpan) return
          const parent = caSpan.parentElement
          if (!parent) return
          parent.style.display = 'flex'
          addButtons(parent, caSpan, false);
        }
      });
    });
  });
  observer.observe(document.body, { childList: true, subtree: true });
  activeObservers[page] = [observer];
}

// INJECTORS

function addButtons(caParent, caSpan, reload = false) {
  const existingBuyButton = caParent.querySelector(".bloom-buy-qt-btn");
  if (existingBuyButton) {
    if (reload) {
      existingBuyButton.remove();
    } else {
      return;
    }
  }

  addBuyButton(caSpan, caSpan.textContent, quickBuyAmount);
}

function addBuyButton(caSpan, tokenMint, quickBuyAmount) {
  const buttonText = `◎ ${quickBuyAmount}`;

  const bloomButton = document.createElement("button");
  bloomButton.innerHTML = buttonText;
  bloomButton.type = "button";
  bloomButton.classList.add("bloom-buy-qt-btn");

  Object.assign(bloomButton.style, {
    border: '1px solid #EEA7ED',
    marginLeft: '6px',
    padding: '0px 4px',
    borderRadius: '4px',
    zIndex: '1000',
    backgroundColor: 'transparent',
    cursor: 'pointer',
    transition: 'background-color 0.2s ease'
  });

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

  insertAfter(caSpan, bloomButton);
}