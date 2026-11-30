(() => {
  const CART_KEY = "sky_garden_cart_v1";

  function loadCart() {
    try {
      const raw = localStorage.getItem(CART_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (_) {
      return [];
    }
  }

  function saveCart(cart) {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch (_) {}
  }

  function findDishById(id) {
    for (const cat of window.SKY_GARDEN_MENU || []) {
      const found = cat.items.find((it) => it.id === id);
      if (found) return { ...found, category: cat.title };
    }
    return null;
  }

  let toastTimer = null;
  function showToast(msg) {
    let el = document.getElementById("sgToast");
    if (!el) {
      el = document.createElement("div");
      el.id = "sgToast";
      el.className = "toast";
      el.setAttribute("role", "status");
      el.setAttribute("aria-live", "polite");
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2400);
  }

  function addToCart(item, qty = 1) {
    const cart = loadCart();
    const existing = cart.find((c) => c.id === item.id);
    if (existing) {
      existing.qty = Math.min(20, existing.qty + qty);
    } else {
      cart.push({ id: item.id, name: item.name, price: item.price, veg: !!item.veg, qty });
    }
    saveCart(cart);
    syncCartUI();
    showToast(`Added ${qty} × ${item.name} to basket`);
  }

  function setCartQty(id, nextQty) {
    let cart = loadCart();
    if (nextQty <= 0) {
      cart = cart.filter((c) => c.id !== id);
    } else {
      const existing = cart.find((c) => c.id === id);
      if (existing) existing.qty = Math.min(20, nextQty);
    }
    saveCart(cart);
    syncCartUI();
  }

  function getItemQty(id) {
    const cart = loadCart();
    const found = cart.find((c) => c.id === id);
    return found ? found.qty : 0;
  }

  function syncCartUI() {
    const cart = loadCart();
    const totalCount = cart.reduce((sum, item) => sum + item.qty, 0);
    const totalPrice = cart.reduce((sum, item) => sum + item.price * item.qty, 0);

    document.querySelectorAll("[data-cart-count]").forEach((badge) => {
      badge.textContent = String(totalCount);
      badge.style.display = totalCount > 0 ? "grid" : "none";
    });

    document.querySelectorAll("[data-cart-btn]").forEach((btn) => {
      btn.setAttribute("aria-label", `Order basket, ${totalCount} items`);
    });

    const body = document.getElementById("drawerBody");
    const totalEl = document.getElementById("drawerTotal");
    if (body && totalEl) {
      totalEl.textContent = `₹${totalPrice.toLocaleString("en-IN")}`;
      if (cart.length === 0) {
        body.innerHTML = `<div class="empty-state"><p style="margin:0 0 12px;font-weight:700;">Your order basket is empty</p><p style="margin:0;font-size:13px;color:var(--accent);">Add dishes from any menu category to review your takeaway or dine-in order.</p></div>`;
      } else {
        body.innerHTML = cart
          .map(
            (item) => `
          <div class="drawer-item">
            <div>
              <div class="drawer-item-name">${item.name}</div>
              <div class="drawer-item-sub">₹${item.price} × ${item.qty} = ₹${item.price * item.qty}</div>
            </div>
            <div class="card-stepper">
              <button type="button" data-drawer-dec="${item.id}" aria-label="Decrease ${item.name}">−</button>
              <span>${item.qty}</span>
              <button type="button" data-drawer-inc="${item.id}" aria-label="Increase ${item.name}">+</button>
            </div>
          </div>`
          )
          .join("");
      }
    }

    // Refresh any live menu card controls
    document.querySelectorAll("[data-dish-control]").forEach((slot) => {
      const id = slot.getAttribute("data-dish-control");
      const q = getItemQty(id);
      if (q > 0) {
        slot.innerHTML = `<div class="card-stepper"><button type="button" data-card-dec="${id}" aria-label="Remove one">−</button><span>${q}</span><button type="button" data-card-inc="${id}" aria-label="Add one">+</button></div>`;
      } else {
        slot.innerHTML = `<button type="button" class="add-btn" data-card-add="${id}">+ Add</button>`;
      }
    });
  }

  function logoSVG() {
    return `
      <svg viewBox="0 0 215 82" overflow="visible" aria-hidden="true">
        <g stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none">
          <path d="M18 22 L11 15"/>
          <path d="M35 13 L33 4"/>
          <path d="M56 11 L60 2"/>
          <path d="M77 16 L85 9"/>
          <path d="M132 71 L126 78"/>
          <path d="M153 69 L156 78"/>
          <path d="M174 63 L182 69"/>
        </g>
        <text x="6" y="56" font-family="'Kaushan Script', cursive" font-size="38" fill="#fff" transform="rotate(-4 95 50)">Sky Garden</text>
      </svg>`;
  }

  function injectHeaderAndFooter(pageId, isHeroPage) {
    const pages = window.SKY_GARDEN_PAGES || [];
    const meta = window.SKY_GARDEN_META || {};

    if (!isHeroPage) {
      const headerHost = document.getElementById("siteHeader");
      if (headerHost) {
        headerHost.className = "site-header";
        headerHost.innerHTML = `
          <a class="brand-logo" href="index.html" aria-label="Sky Garden Family Restaurant home">
            ${logoSVG()}
          </a>
          <nav class="top-nav" aria-label="Main">
            ${pages
              .map(
                (p) =>
                  `<a href="${p.href}" class="${p.id === pageId ? "active" : ""}">${p.label}</a>`
              )
              .join("")}
          </nav>
          <div class="top-actions">
            <a class="ic call" href="${meta.phoneHref}" aria-label="Call Sky Garden at ${meta.phone}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.79 19.79 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.58 2.81.7A2 2 0 0 1 22 16.92z"/>
              </svg>
            </a>
            <button type="button" class="ic cart" data-cart-btn aria-label="Order basket, 0 items">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M3.5 9h17l-1.6 10.2a1.5 1.5 0 0 1-1.5 1.3H6.6a1.5 1.5 0 0 1-1.5-1.3z"/>
                <path d="M8 9l2.5-5M16 9l-2.5-5M9 13v4M12 13v4M15 13v4"/>
              </svg>
              <span class="badge" data-cart-count>0</span>
            </button>
          </div>`;
      }
    }

    const footerHost = document.getElementById("siteFooter");
    if (footerHost) {
      footerHost.className = "site-footer";
      footerHost.innerHTML = `
        <div class="footer-inner">
          <div>
            <strong>${meta.name}</strong><br>
            Located in: ${meta.locatedIn}<br>
            ${meta.address}
          </div>
          <div>
            <strong>Hours & Reservations</strong><br>
            ${meta.hours} (${meta.hoursFull})<br>
            Phone: <a href="${meta.phoneHref}" style="text-decoration:underline;">${meta.phone}</a> · Rated ${meta.rating} ★ (${meta.reviews} reviews)
          </div>
          <div class="footer-links">
            ${pages.map((p) => `<a href="${p.href}">${p.label}</a>`).join("")}
          </div>
        </div>`;
    }

    // Drawer markup
    const backdrop = document.createElement("div");
    backdrop.id = "drawerBackdrop";
    backdrop.className = "drawer-backdrop";

    const drawer = document.createElement("aside");
    drawer.id = "orderDrawer";
    drawer.className = "drawer";
    drawer.setAttribute("aria-label", "Order Basket");
    drawer.innerHTML = `
      <div class="drawer-head">
        <h2>Your Sky Garden Order</h2>
        <button type="button" class="drawer-close" id="drawerClose" aria-label="Close basket">✕</button>
      </div>
      <div class="drawer-body" id="drawerBody"></div>
      <div class="drawer-foot">
        <div class="drawer-total">
          <span>Estimated Total</span>
          <span id="drawerTotal">₹0</span>
        </div>
        <div class="btn-row">
          <a class="btn-pill primary" style="flex:1;" href="${meta.phoneHref}">Call ${meta.phone} to Order</a>
          <button type="button" class="btn-pill ghost" id="clearCartBtn">Clear</button>
        </div>
      </div>`;

    document.body.appendChild(backdrop);
    document.body.appendChild(drawer);

    const openDrawer = () => {
      backdrop.classList.add("open");
      drawer.classList.add("open");
    };
    const closeDrawer = () => {
      backdrop.classList.remove("open");
      drawer.classList.remove("open");
    };

    document.addEventListener("click", (e) => {
      if (e.target.closest("[data-cart-btn]")) {
        openDrawer();
        return;
      }
      if (e.target === backdrop || e.target.closest("#drawerClose")) {
        closeDrawer();
        return;
      }
      const addBtn = e.target.closest("[data-card-add]");
      if (addBtn) {
        const dish = findDishById(addBtn.getAttribute("data-card-add"));
        if (dish) addToCart(dish, 1);
        return;
      }
      const incBtn = e.target.closest("[data-card-inc], [data-drawer-inc]");
      if (incBtn) {
        const id = incBtn.getAttribute("data-card-inc") || incBtn.getAttribute("data-drawer-inc");
        setCartQty(id, getItemQty(id) + 1);
        return;
      }
      const decBtn = e.target.closest("[data-card-dec], [data-drawer-dec]");
      if (decBtn) {
        const id = decBtn.getAttribute("data-card-dec") || decBtn.getAttribute("data-drawer-dec");
        setCartQty(id, getItemQty(id) - 1);
        return;
      }
      if (e.target.closest("#clearCartBtn")) {
        saveCart([]);
        syncCartUI();
        showToast("Basket cleared");
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeDrawer();
    });

    syncCartUI();
  }

  function initHero() {
    const hero = document.querySelector(".hero");
    if (!hero) return;

    const SLIDES = [
      {
        id: "bir-chicken-dum",
        veg: false,
        color: "#B84A39",
        accent: "#FFE4D6",
        cat: "Biryani & Pulao",
        nameLine1: "Chicken Dum",
        nameLine2: "Biryani",
        spec: "Saffron Basmati + Tender Chicken + Mirchi Ka Salan + Mint",
        pills: ["Bestseller", "Slow Dum"],
        price: 410
      },
      {
        id: "snv-dragon-chicken",
        veg: false,
        color: "#7D3456",
        accent: "#FFD8E8",
        cat: "Starters (Non-Veg)",
        nameLine1: "Dragon",
        nameLine2: "Chicken",
        spec: "Crispy Strips + Roasted Cashews + Red Chili Glaze + Drums",
        pills: ["Spicy", "Chef Special"],
        price: 420
      },
      {
        id: "tv-malai-paneer-tikka",
        veg: true,
        color: "#2C6B58",
        accent: "#D7F5EA",
        cat: "Tandoor (Veg)",
        nameLine1: "Malai Paneer",
        nameLine2: "Tikka",
        spec: "Charcoal Paneer + Cream Marinade + Peppers + Mint Chutney",
        pills: ["Vegetarian", "Tandoor"],
        price: 380
      }
    ];

    const root = document.documentElement;
    const bgA = document.getElementById("bgA");
    const bgB = document.getElementById("bgB");
    const bloom = document.getElementById("bloom");
    const frame = document.getElementById("frame");
    const w1 = document.getElementById("w1");
    const w2 = document.getElementById("w2");
    const logo = hero.querySelector(".logo");
    const navLinks = Array.from(hero.querySelectorAll(".links a"));
    const icons = Array.from(hero.querySelectorAll(".icons .ic"));
    const para = hero.querySelector(".para");
    const restFloat = hero.querySelector(".rest-float");
    const infoEl = hero.querySelector(".info");
    const slideCat = document.getElementById("slideCat");
    const nameEl = document.getElementById("slideName");
    const specEl = document.getElementById("slideSpec");
    const pillsEl = document.getElementById("slidePills");
    const priceEl = document.getElementById("slidePrice");
    const stepEl = hero.querySelector(".buy .step");
    const cta = document.getElementById("heroOrderBtn");
    const minus = document.getElementById("minus");
    const plus = document.getElementById("plus");
    const qtyEl = document.getElementById("qty");
    const prevBtn = document.getElementById("slidePrev");
    const nextBtn = document.getElementById("slideNext");
    const dots = Array.from(document.querySelectorAll("[data-slide-dot]"));

    const pairs = [0, 1, 2].map((i) => ({
      small: hero.querySelector(".bowl.small.s" + i),
      big: hero.querySelector(".bowl.big.s" + i)
    }));

    const reducedMQ = window.matchMedia("(prefers-reduced-motion: reduce)");

    let cur = 0;
    let qty = 1;
    let introAnims = [];
    let activeTransition = null;
    let autoplayTimer = null;
    let loadFinished = false;

    const hardFailsafe = setTimeout(() => root.classList.remove("pre"), 5000);

    function fUnit() {
      return parseFloat(getComputedStyle(frame).width) / 1440;
    }

    function decay(k, T) {
      const eT = Math.exp(-k * T);
      const denom = 1 - eT;
      return (t) => (Math.exp(-k * t) - eT) / denom;
    }

    function sampleCurve(durationMs, buildFrame) {
      const frames = [];
      const stepMs = 20;
      for (let tMs = 0; tMs < durationMs; tMs += stepMs) {
        const p = tMs / durationMs;
        frames.push({ offset: p, ...buildFrame(tMs / 1000, p) });
      }
      frames.push({ offset: 1, ...buildFrame(durationMs / 1000, 1) });
      return frames;
    }

    function fade(el, delay, duration, y) {
      return el.animate(
        [
          { opacity: 0, transform: "translateY(" + y + "px)" },
          { opacity: 1, transform: "none" }
        ],
        { delay, duration, fill: "both", easing: "cubic-bezier(.2,.75,.25,1)" }
      );
    }

    function clearAutoplay() {
      if (autoplayTimer !== null) {
        clearTimeout(autoplayTimer);
        autoplayTimer = null;
      }
    }

    function scheduleAutoplay(delayMs) {
      clearAutoplay();
      if (reducedMQ.matches || document.hidden || !loadFinished) return;
      autoplayTimer = setTimeout(() => {
        autoplayTimer = null;
        go(1);
      }, delayMs);
    }

    function updateSlideText(index) {
      const s = SLIDES[index];
      root.style.setProperty("--c", s.color);
      root.style.setProperty("--accent", s.accent);
      slideCat.textContent = s.cat;
      nameEl.innerHTML = `<span>${s.nameLine1} </span><span>${s.nameLine2}</span>`;
      specEl.textContent = s.spec;
      pillsEl.innerHTML = s.pills.map((p) => `<span class="pill">${p}</span>`).join("");
      priceEl.textContent = `₹${s.price}`;
      dots.forEach((d, idx) => d.classList.toggle("active", idx === index));
    }

    function finishIntroNow() {
      for (const anim of introAnims) {
        try { anim.cancel(); } catch (_) {}
      }
      introAnims = [];
      root.classList.remove("pre");
      loadFinished = true;
    }

    function runLoadSequence() {
      clearTimeout(hardFailsafe);
      if (reducedMQ.matches) {
        root.classList.remove("pre");
        loadFinished = true;
        return;
      }

      const f = fUnit();
      const w1Rect = w1.getBoundingClientRect();
      const w2Rect = w2.getBoundingClientRect();
      const s0 = pairs[0].small;
      const b0 = pairs[0].big;
      const sRect = s0.getBoundingClientRect();
      const bRect = b0.getBoundingClientRect();

      const w1StartX = -(w1Rect.right + 4);
      const w2StartX = window.innerWidth - w2Rect.left + 4;
      const sY0 = Math.max(window.innerHeight - sRect.top + 10, 120);
      const bY0 = Math.max(window.innerHeight - bRect.top + 10, 120);

      const wordCurve = decay(5.5, 1.0);
      const bowlSlow = decay(4.6, 0.9);
      const sL = 160 * f;
      const bL = 60 * f;

      const anims = [];

      anims.push(bloom.animate(
        [
          { opacity: 1, transform: "scale(1.06)" },
          { opacity: 0, transform: "scale(0.86)" }
        ],
        { delay: 0, duration: 260, fill: "both", easing: "cubic-bezier(.3,.6,.3,1)" }
      ));

      anims.push(logo.animate([{ opacity: 0 }, { opacity: 1 }], { delay: 167, duration: 300, fill: "both", easing: "ease-out" }));
      navLinks.forEach((link, i) => anims.push(fade(link, 233 + 50 * i, 350, 6)));

      anims.push(w1.animate(
        sampleCurve(1000, (t, p) => ({ transform: "translateX(" + (p === 1 ? 0 : w1StartX * wordCurve(t)).toFixed(2) + "px)" })),
        { delay: 233, duration: 1000, fill: "both", easing: "linear" }
      ));

      anims.push(w2.animate(
        sampleCurve(1000, (t, p) => ({ transform: "translateX(" + (p === 1 ? 0 : w2StartX * wordCurve(t)).toFixed(2) + "px)" })),
        { delay: 300, duration: 1000, fill: "both", easing: "linear" }
      ));

      anims.push(s0.animate(
        sampleCurve(900, (t, p) => {
          if (p === 1) return { transform: "translate(0px, 0px) rotate(-7deg)" };
          const s = bowlSlow(t);
          const y = (sY0 - sL) * Math.exp(-14 * t) + sL * s;
          const x = 53 * f * s;
          const rot = -7 + 6 * s;
          return { transform: `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) rotate(${rot.toFixed(3)}deg)` };
        }),
        { delay: 400, duration: 900, fill: "both", easing: "linear" }
      ));

      anims.push(b0.animate(
        sampleCurve(900, (t, p) => {
          if (p === 1) return { transform: "translate(0px, 0px) rotate(-10deg)" };
          const s = bowlSlow(t);
          const y = (bY0 - bL) * Math.exp(-14 * t) + bL * s;
          const x = -25 * f * s;
          const rot = -10 - 8 * s;
          return { transform: `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) rotate(${rot.toFixed(3)}deg)` };
        }),
        { delay: 430, duration: 900, fill: "both", easing: "linear" }
      ));

      anims.push(fade(para, 560, 420, 8));
      if (restFloat) anims.push(fade(restFloat, 660, 480, 14));
      icons.forEach((ic, i) => anims.push(fade(ic, 700 + 67 * i, 320, 6)));
      Array.from(infoEl.children).forEach((child, i) => anims.push(fade(child, 730 + 70 * i, 420, 12)));
      anims.push(fade(priceEl, 920, 420, 14));
      anims.push(fade(stepEl, 990, 420, 14));
      anims.push(fade(cta, 1060, 420, 14));

      introAnims = anims;
      root.classList.remove("pre");

      anims.forEach((anim) => {
        anim.finished.then(() => {
          if (introAnims.includes(anim)) {
            try { anim.cancel(); } catch (_) {}
          }
        }).catch(() => {});
      });

      Promise.all(anims.map((a) => a.finished)).then(() => {
        introAnims = [];
        loadFinished = true;
        scheduleAutoplay(2800);
      }).catch(() => {});
    }

    function goToIndex(nextIndex, dir = 1) {
      if (nextIndex === cur) return;
      if (introAnims.length) finishIntroNow();
      if (activeTransition) activeTransition.finishNow();

      const oldIndex = cur;
      const oldPair = pairs[oldIndex];
      const newPair = pairs[nextIndex];

      if (reducedMQ.matches) {
        oldPair.small.classList.remove("on");
        oldPair.big.classList.remove("on");
        newPair.small.classList.add("on");
        newPair.big.classList.add("on");
        bgA.style.setProperty("--bc", SLIDES[nextIndex].color);
        updateSlideText(nextIndex);
        cur = nextIndex;
        return;
      }

      clearAutoplay();
      const f = fUnit();
      const oldSRect = oldPair.small.getBoundingClientRect();
      const oldBRect = oldPair.big.getBoundingClientRect();
      const newSRect = newPair.small.getBoundingClientRect();
      const newBRect = newPair.big.getBoundingClientRect();

      newPair.small.classList.add("on");
      newPair.big.classList.add("on");

      const outSmallY = dir > 0 ? -(oldSRect.bottom + 40) : (window.innerHeight - oldSRect.top + 40);
      const outBigY = dir > 0 ? -(oldBRect.bottom + 40) : (window.innerHeight - oldBRect.top + 40);
      const enterSmallY = dir > 0 ? Math.max(window.innerHeight - newSRect.top + 10, 120) : -(newSRect.bottom + 40);
      const enterBigY = dir > 0 ? Math.max(window.innerHeight - newBRect.top + 10, 120) : -(newBRect.bottom + 40);
      const enterCurve = decay(7.5, 0.75);

      const exitSmallAnim = oldPair.small.animate(
        sampleCurve(280, (_, p) => {
          const q = Math.pow(p, 1.5);
          return { transform: `translate(${(-50 * q).toFixed(2)}px, ${(outSmallY * q).toFixed(2)}px) rotate(${(-7 - 8 * p).toFixed(3)}deg)` };
        }),
        { delay: 0, duration: 280, fill: "both", easing: "linear" }
      );

      const exitBigAnim = oldPair.big.animate(
        sampleCurve(280, (_, p) => {
          const q = Math.pow(p, 1.5);
          return { transform: `translate(${(15 * q).toFixed(2)}px, ${(outBigY * q).toFixed(2)}px) rotate(${(-10 + 10 * p).toFixed(3)}deg)` };
        }),
        { delay: 15, duration: 280, fill: "both", easing: "linear" }
      );

      const enterSmallAnim = newPair.small.animate(
        sampleCurve(750, (t, p) => {
          if (p === 1) return { transform: "translate(0px, 0px) rotate(-7deg)" };
          const e = enterCurve(t);
          return { transform: `translate(${(53 * f * e).toFixed(2)}px, ${(enterSmallY * e).toFixed(2)}px) rotate(${(-7 + 6 * e).toFixed(3)}deg)` };
        }),
        { delay: 120, duration: 750, fill: "both", easing: "linear" }
      );

      const enterBigAnim = newPair.big.animate(
        sampleCurve(750, (t, p) => {
          if (p === 1) return { transform: "translate(0px, 0px) rotate(-10deg)" };
          const e = enterCurve(t);
          return { transform: `translate(${(-25 * f * e).toFixed(2)}px, ${(enterBigY * e).toFixed(2)}px) rotate(${(-10 - 8 * e).toFixed(3)}deg)` };
        }),
        { delay: 150, duration: 750, fill: "both", easing: "linear" }
      );

      bgB.style.setProperty("--bc", SLIDES[nextIndex].color);
      const bgBAnim = bgB.animate([{ opacity: 0 }, { opacity: 1 }], { delay: 470, duration: 230, fill: "both", easing: "ease-in-out" });

      const colorTimer = setTimeout(() => updateSlideText(nextIndex), 470);

      let cleaned = false;
      const finishNow = () => {
        if (cleaned) return;
        cleaned = true;
        clearTimeout(colorTimer);
        bgA.style.setProperty("--bc", SLIDES[nextIndex].color);
        updateSlideText(nextIndex);
        try { bgBAnim.cancel(); } catch (_) {}
        oldPair.small.classList.remove("on");
        oldPair.big.classList.remove("on");
        newPair.small.classList.add("on");
        newPair.big.classList.add("on");
        try { exitSmallAnim.cancel(); } catch (_) {}
        try { exitBigAnim.cancel(); } catch (_) {}
        try { enterSmallAnim.cancel(); } catch (_) {}
        try { enterBigAnim.cancel(); } catch (_) {}
        cur = nextIndex;
        if (activeTransition && activeTransition.finishNow === finishNow) activeTransition = null;
      };

      cur = nextIndex;
      activeTransition = { finishNow };

      Promise.all([
        exitSmallAnim.finished,
        exitBigAnim.finished,
        enterSmallAnim.finished,
        enterBigAnim.finished,
        bgBAnim.finished
      ]).then(finishNow).catch(() => {});

      scheduleAutoplay(1030 + 2800);
    }

    function go(dir) {
      const nextIndex = (cur + dir + SLIDES.length) % SLIDES.length;
      goToIndex(nextIndex, dir);
    }

    minus.addEventListener("click", () => {
      if (qty > 1) {
        qty -= 1;
        qtyEl.textContent = String(qty);
      }
    });

    plus.addEventListener("click", () => {
      if (qty < 9) {
        qty += 1;
        qtyEl.textContent = String(qty);
      }
    });

    cta.addEventListener("click", () => {
      const s = SLIDES[cur];
      addToCart({ id: s.id, name: `${s.nameLine1} ${s.nameLine2}`, price: s.price, veg: s.veg }, qty);
    });

    prevBtn.addEventListener("click", () => go(-1));
    nextBtn.addEventListener("click", () => go(1));
    dots.forEach((dot) => {
      dot.addEventListener("click", () => {
        const idx = Number(dot.getAttribute("data-slide-dot"));
        goToIndex(idx, idx >= cur ? 1 : -1);
      });
    });

    // Floating Restaurant Card photo switcher
    const restPhotos = [
      { src: "assets/photos/interior_main.jpg", label: "Garden Dining Hall" },
      { src: "assets/photos/exterior_front.jpg", label: "Sri Square Entrance" },
      { src: "assets/photos/vibe_3.jpg", label: "Arched Family Booths" }
    ];
    const floatImg = document.getElementById("restFloatImg");
    const floatTag = document.getElementById("restFloatTag");
    const floatTabs = Array.from(document.querySelectorAll("[data-float-tab]"));
    floatTabs.forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.getAttribute("data-float-tab"));
        const chosen = restPhotos[idx];
        if (!chosen) return;
        floatImg.src = chosen.src;
        floatImg.alt = chosen.label;
        floatTag.textContent = chosen.label;
        floatTabs.forEach((b, i) => b.classList.toggle("active", i === idx));
      });
    });

    // Horizontal swipe on hero (vertical scroll remains free!)
    let drag = null;
    hero.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      if (e.target.closest("a, button")) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
      clearAutoplay();
    });

    window.addEventListener("pointerup", (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      drag = null;

      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
        go(dx < 0 ? 1 : -1);
      } else {
        scheduleAutoplay(activeTransition ? 3830 : 2800);
      }
    });

    window.addEventListener("pointercancel", (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      drag = null;
      scheduleAutoplay(activeTransition ? 3830 : 2800);
    });

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) clearAutoplay();
      else scheduleAutoplay(2800);
    });

    reducedMQ.addEventListener("change", () => {
      if (reducedMQ.matches) {
        clearAutoplay();
        finishIntroNow();
        if (activeTransition) activeTransition.finishNow();
      } else if (loadFinished) {
        scheduleAutoplay(2800);
      }
    });

    if (reducedMQ.matches) {
      clearTimeout(hardFailsafe);
      root.classList.remove("pre");
      loadFinished = true;
      return;
    }

    const imgPromises = [
      "assets/dishes/biryani.webp",
      "assets/dishes/salan.webp"
    ].map((src) => {
      const im = new Image();
      im.src = src;
      return (im.decode ? im.decode() : new Promise((res) => { im.onload = res; im.onerror = res; })).catch(() => {});
    });

    const fontsReady = Promise.all([
      document.fonts.ready,
      document.fonts.load("400 38px 'Kaushan Script'"),
      document.fonts.load("400 100px 'League Gothic'"),
      document.fonts.load("800 128px 'Manrope'"),
      document.fonts.load("500 16px 'Manrope'")
    ]).catch(() => {});

    let started = false;
    const startOnce = () => {
      if (started) return;
      started = true;
      runLoadSequence();
    };
    const startTimer = setTimeout(startOnce, 3400);
    const loaderWait = window.__sgLoaderPromise || Promise.resolve();
    Promise.all([fontsReady, ...imgPromises, loaderWait]).then(() => {
      clearTimeout(startTimer);
      startOnce();
    });
  }

  function initMenuPage(categoryIds) {
    const main = document.getElementById("menuMain");
    const catChips = document.getElementById("catChips");
    const searchInput = document.getElementById("menuSearch");
    const filterButtons = Array.from(document.querySelectorAll("[data-diet-filter]"));
    if (!main) return;

    const categories = (window.SKY_GARDEN_MENU || []).filter((c) => categoryIds.includes(c.id));
    let activeCat = "all";
    let activeFilter = "all";
    let searchTerm = "";

    if (catChips) {
      catChips.innerHTML =
        `<button type="button" class="chip active" data-cat-jump="all">All Sections</button>` +
        categories
          .map((c) => `<button type="button" class="chip" data-cat-jump="${c.id}">${c.title} (${c.items.length})</button>`)
          .join("");

      catChips.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-cat-jump]");
        if (!btn) return;
        activeCat = btn.getAttribute("data-cat-jump");
        catChips.querySelectorAll(".chip").forEach((b) => b.classList.toggle("active", b === btn));
        render();
      });
    }

    filterButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        activeFilter = btn.getAttribute("data-diet-filter");
        filterButtons.forEach((b) => b.classList.toggle("active", b === btn));
        render();
      });
    });

    if (searchInput) {
      searchInput.addEventListener("input", () => {
        searchTerm = searchInput.value.trim().toLowerCase();
        render();
      });
    }

    function matchesFilter(item) {
      if (activeFilter === "veg" && !item.veg) return false;
      if (activeFilter === "nonveg" && item.veg) return false;
      if (activeFilter === "popular" && !item.popular) return false;
      if (activeFilter === "spicy" && !item.spicy) return false;
      if (searchTerm) {
        const hay = `${item.name} ${item.desc}`.toLowerCase();
        if (!hay.includes(searchTerm)) return false;
      }
      return true;
    }

    function render() {
      const visibleCats = categories.filter((c) => activeCat === "all" || c.id === activeCat);
      const htmlBlocks = [];

      visibleCats.forEach((cat) => {
        const items = cat.items.filter(matchesFilter);
        if (items.length === 0) return;

        htmlBlocks.push(`
          <section class="cat-section" id="sec-${cat.id}">
            <div class="cat-header">
              <h2 class="cat-title">${cat.title}</h2>
              <span class="cat-count">${items.length} ${items.length === 1 ? "item" : "items"}</span>
              <p class="cat-sub">${cat.subtitle}</p>
            </div>
            <div class="dish-grid">
              ${items
                .map(
                  (item) => `
                <article class="dish-card">
                  <div class="dish-top">
                    <div>
                      <div class="dish-badges">
                        <span class="diet-dot ${item.veg ? "" : "nonveg"}" title="${item.veg ? "Vegetarian" : "Non-Vegetarian"}"></span>
                        ${item.popular ? `<span class="mini-tag pop">Highlight</span>` : ""}
                        ${item.spicy ? `<span class="mini-tag spicy">Spicy</span>` : ""}
                      </div>
                      <h3 class="dish-name">${item.name}</h3>
                      <p class="dish-desc">${item.desc}</p>
                    </div>
                    ${item.img ? `<img class="dish-thumb" src="${item.img}" alt="${item.name}" loading="lazy">` : ""}
                  </div>
                  <div class="dish-foot">
                    <span class="dish-price">₹${item.price}</span>
                    <div data-dish-control="${item.id}"></div>
                  </div>
                </article>`
                )
                .join("")}
            </div>
          </section>`);
      });

      if (htmlBlocks.length === 0) {
        main.innerHTML = `<div class="empty-state"><h3 style="margin:0 0 8px;">No dishes match your filter</h3><p style="margin:0;color:var(--accent);">Try clearing the search box or switching back to All.</p></div>`;
      } else {
        main.innerHTML = htmlBlocks.join("");
      }

      syncCartUI();
    }

    render();
  }

  function initVisitPage() {
    const form = document.getElementById("reserveForm");
    const msg = document.getElementById("reserveMsg");
    if (!form || !msg) return;

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const data = new FormData(form);
      const guest = data.get("guestName") || "Guest";
      const count = data.get("guests") || "4";
      const time = data.get("timeSlot") || "7:30 PM";
      const zone = data.get("zone") || "Garden Booth";
      msg.textContent = `Request noted for ${guest} (${count} guests · ${time} · ${zone}). Please call 078912 88999 to confirm instant table availability.`;
      msg.classList.add("show");
      showToast("Reservation details prepared");
    });
  }

  function initLoader({ isHero = false, loaderLabel = "CONNPLEX CINEMAS SIGNATURE · KADAKATLA" } = {}) {
    let loaderEl = document.getElementById("sgLoader");
    const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!loaderEl) {
      if (reduced) return Promise.resolve();
      loaderEl = document.createElement("div");
      loaderEl.id = "sgLoader";
      loaderEl.className = "sg-loader";
      loaderEl.setAttribute("aria-hidden", "true");
      loaderEl.innerHTML = `<div class="sg-loader-inner"><div id="sgLoaderText"></div><p class="sg-loader-sub">${loaderLabel}</p></div>`;
      document.body.prepend(loaderEl);
    }

    if (reduced) {
      loaderEl.remove();
      return Promise.resolve();
    }

    const sub = loaderEl.querySelector(".sg-loader-sub");
    if (sub && loaderLabel) sub.textContent = loaderLabel;

    const host = document.getElementById("sgLoaderText");
    const accent = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || "#FFE4D6";

    return new Promise((resolve) => {
      let finished = false;
      let strokeInstance = null;

      const finish = () => {
        if (finished) return;
        finished = true;
        clearTimeout(failsafe);
        loaderEl.classList.add("done");
        resolve();
        setTimeout(() => {
          if (strokeInstance) strokeInstance.destroy();
          loaderEl.remove();
        }, 460);
      };

      const failsafe = setTimeout(finish, 3000);

      if (host && window.StrokeText) {
        strokeInstance = window.StrokeText.mount(host, {
          text: "Sky Garden",
          strokeColor: accent,
          fillColor: "#FFFFFF",
          strokeWidth: 1.8,
          strokeStyle: "solid",
          drawDuration: isHero ? 0.95 : 0.65,
          fillDelay: isHero ? 0.14 : 0.08,
          stagger: isHero ? 0.045 : 0.03,
          ease: "power2.out",
          trigger: "mount",
          fillMode: "wipe",
          wipeFrom: "left",
          fontSize: 128,
          fontWeight: 800,
          fontFamily: '"Manrope", system-ui, sans-serif',
          letterSpacing: -4,
          shadow: true,
          shadowColor: "rgba(18, 6, 8, 0.42)",
          hoverRedraw: false,
          onComplete: () => setTimeout(finish, 140)
        });
      } else {
        setTimeout(finish, 400);
      }
    });
  }

  window.SKY_GARDEN_APP = {
    initPage({ pageId, isHero = false, categoryIds = [], themeColor, themeAccent, loaderLabel }) {
      if (themeColor) document.documentElement.style.setProperty("--c", themeColor);
      if (themeAccent) document.documentElement.style.setProperty("--accent", themeAccent);

      window.__sgLoaderPromise = initLoader({ isHero, loaderLabel });
      injectHeaderAndFooter(pageId, isHero);
      if (isHero) initHero();
      if (categoryIds.length) initMenuPage(categoryIds);
      if (pageId === "visit") initVisitPage();
    }
  };
})();
