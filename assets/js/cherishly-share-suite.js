/**
 * Cherishly Compact & Responsive Interactive Share Suite
 * Optimized to fit 100% on any mobile screen without cutting out.
 * Features:
 * - Single encrypted Admin access strictly inside the checkout/payment popup modal
 * - Direct, 100% working recipient link generation (?d= payload) that opens the surprise directly
 * - Automatic prevention of sticky share modal on fresh builder page visits
 * - 1-tap presets and native sharing for WhatsApp & Instagram
 */

(function () {
  'use strict';

  const PRESETS_BY_CATEGORY = {
    birthday: [
      { id: 'party', label: '🎉 Party', text: "Happy Birthday! 🎉 I made a tiny interactive world with candles & memories just for you. Open it here:" },
      { id: 'sweet', label: '🎂 Sweet', text: "Happy Birthday cutie! 🎂 Made something special to make you smile today. Tap to unlock:" },
      { id: 'tears', label: '🎈 Balloons', text: "A special birthday delivery for you 🎈 Blow the candles and see what's waiting inside:" }
    ],
    girlfriend: [
      { id: 'love', label: '💕 Romantic', text: "From me to you, my love. I built a private museum of all the reasons I love you 🌹 Open it here:" },
      { id: 'sweet', label: '🌹 Sweet', text: "To the girl who makes my world brighter every day ✨ Tap to break the seal and read your letter:" },
      { id: 'forever', label: '💖 Forever', text: "A special surprise sealed just for you. Pinky promise you'll open it right away? 💕" }
    ],
    apology: [
      { id: 'sincere', label: '🥺 Sincere', text: "I am genuinely so sorry... 🥺 I made this from the bottom of my heart. Please unseal it here:" },
      { id: 'gentle', label: '❤️ Gentle', text: "I hate when things are off between us. I wrote you something honest. Please open it:" },
      { id: 'hug', label: '🫂 Hugs', text: "Can you please forgive me? 🥺 Tap the envelope to see what I wrote for you:" }
    ],
    friendship: [
      { id: 'roast', label: '🤪 Roast', text: "To my favorite idiot! 😂 See our friendship timeline, photos, and rules here:" },
      { id: 'bff', label: '🐱‍👓 BFF Pass', text: "Certified Partners-in-Crime! 🐱‍👓 Your best friend surprise pass is ready. Tap to open:" },
      { id: 'ride', label: '🚗💨 No Refunds', text: "No refunds on this friendship! 🚗💨 Check out our private memories museum:" }
    ],
    anniversary: [
      { id: 'anniv1', label: '🥂 Milestone', text: "Happy Anniversary, my love! 🥂 Here's our beautiful journey together, sealed with all my love:" },
      { id: 'anniv2', label: '💍 Always', text: "Another year of choosing each other. Take a stroll down memory lane with me 💕" }
    ],
    puzzle: [
      { id: 'puzz1', label: '🧩 Solve It', text: "I made a secret puzzle game just for you! 🧩 Solve the pieces to unlock your surprise:" },
      { id: 'puzz2', label: '🕵️ Mystery', text: "Think you can crack this? Solve the puzzle to reveal what's hidden inside 🎁" }
    ],
    surprise: [
      { id: 'surp1', label: '🎁 Surprise', text: "Someone made a secret interactive surprise just for you! 🎁 Tap to unlock:" },
      { id: 'surp2', label: '✨ Mystery', text: "Mystery delivery! ✨ Tap to open your personalized surprise experience:" }
    ]
  };

  function detectCategory() {
    const path = window.location.pathname.toLowerCase();
    for (const cat of Object.keys(PRESETS_BY_CATEGORY)) {
      if (path.includes('/' + cat)) return cat;
    }
    return 'anniversary';
  }

  function isRecipientMode() {
    try {
      const params = new URLSearchParams(window.location.search);
      return params.has('d') || params.has('wish') || window.location.pathname.includes('/s/');
    } catch (e) {
      return window.location.search.includes('d=') ||
             window.location.search.includes('wish=') ||
             window.location.pathname.includes('/s/');
    }
  }

  function trackGrowthEvent(fbEvent, fbParams, gaEvent, gaParams, isCustomFb) {
    try {
      if (typeof window.fbq === 'function' && fbEvent) {
        const method = isCustomFb ? 'trackCustom' : 'track';
        if (fbParams && fbParams._eventID) {
          const eid = fbParams._eventID;
          const cleanParams = Object.assign({}, fbParams);
          delete cleanParams._eventID;
          window.fbq(method, fbEvent, cleanParams, { eventID: eid });
        } else {
          window.fbq(method, fbEvent, fbParams || {});
        }
      }
    } catch (e) {}
    try {
      if (typeof window.gtag === 'function' && gaEvent) {
        window.gtag('event', gaEvent, gaParams || {});
      }
    } catch (e) {}
  }

  // Track builder ViewContent once on load
  (function fireInitialBuilderTracking() {
    if (isRecipientMode()) return;
    const cat = detectCategory();
    if (window.location.pathname.toLowerCase().includes('/rakshabandhan')) return;
    if (window._chTrackedViewContent) return;
    window._chTrackedViewContent = true;
    trackGrowthEvent('ViewContent', {
      content_name: cat,
      content_category: 'occasion_builder',
      value: 49.00,
      currency: 'INR'
    }, 'view_item', {
      currency: 'INR',
      value: 49.00,
      items: [{ item_id: cat, item_name: cat, price: 49.00, quantity: 1 }]
    });
  })();

  function trackAddToCartOnce() {
    if (isRecipientMode() || isAdmin() || window._chTrackedAddToCart) return;
    window._chTrackedAddToCart = true;
    const cat = detectCategory();
    trackGrowthEvent('AddToCart', {
      content_name: cat,
      content_type: 'product',
      value: 49.00,
      currency: 'INR'
    }, 'add_to_cart', {
      currency: 'INR',
      value: 49.00,
      items: [{ item_id: cat, item_name: cat, price: 49.00, quantity: 1 }]
    });
  }
  // Clear sticky flags so reopening website does not auto-pop the share modal
  function resetStickyOrderState() {
    try {
      sessionStorage.removeItem('cherishly_just_generated');
      const allKeys = [
        'OM_ANNIVERSARY_DATA',
        'OM_GIRLFRIEND_DATA',
        'OM_BIRTHDAY_DATA',
        'OM_FRIENDSHIP_DATA',
        'OM_APOLOGY_DATA',
        'OM_PUZZLE_DATA',
        'OM_SURPRISE_DATA'
      ];
      allKeys.forEach(k => {
        const item = localStorage.getItem(k);
        if (item) {
          const parsed = JSON.parse(item);
          if (parsed) {
            parsed.paid = false;
            parsed.code = '';
            parsed.createInFlight = false;
            localStorage.setItem(k, JSON.stringify(parsed));
          }
        }
      });
      // Also scrub any internal template order recovery tokens
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const key = localStorage.key(i);
        if (key && (key.startsWith('om_') || key.includes('order') || key.includes('paid') || key.includes('recover'))) {
          try {
            const val = localStorage.getItem(key);
            if (val && (val.includes('"status"') || val.includes('"order"') || val.includes('"pid"'))) {
              localStorage.removeItem(key);
            }
          } catch (e) {}
        }
      }
      for (let i = sessionStorage.length - 1; i >= 0; i--) {
        const key = sessionStorage.key(i);
        if (key && (key.startsWith('om_') || key.includes('order') || key.includes('paid'))) {
          sessionStorage.removeItem(key);
        }
      }
    } catch (e) {}
  }

  // Forcibly close share modal if page is freshly visited (user didn't just generate in this session)
  function closeStuckModalsOnLoad() {
    const isRecipient = isRecipientMode();

    if (isRecipient) {
      document.documentElement.setAttribute('data-om-recipient', '1');
    } else {
      document.documentElement.setAttribute('data-om-builder', '1');
      // Forcibly suppress any broken/expired link cards on builder pages
      document.querySelectorAll('.om-bday-expired, .om-anniv-expired, .om-gf-expired, .om-frnd-expired, .om-apol-expired, .om-puzz-expired, .om-surp-expired, [id$="-expired"], [class*="-expired"]').forEach(el => {
        el.style.setProperty('display', 'none', 'important');
      });
    }

    if (!window.location.search.includes('?d=') && !window.location.search.includes('?wish=') && !window.location.hash.includes('#draft=')) {
      if (!sessionStorage.getItem('cherishly_just_generated')) {
        resetStickyOrderState();
        // ONLY target SHARE modals, NEVER unlock / payment modals!
        const shareModals = document.querySelectorAll('[id$="-share-modal"], [id*="share-modal"], .om-sh2, .om-sh2-sheet');
        shareModals.forEach(m => {
          m.classList.remove('is-open');
          m.style.display = 'none';
        });
        // Ensure all unlock / payment modals have clean display styles so they open when "Create the Link" is clicked!
        const unlockModals = document.querySelectorAll('[id*="unlock-modal"], [class*="unlock-modal"], [id*="paywall"]');
        unlockModals.forEach(m => {
          m.style.display = '';
        });
      }
    }
  }

  // Run immediately and after load
  closeStuckModalsOnLoad();
  window.addEventListener('DOMContentLoaded', closeStuckModalsOnLoad);

  // Bulletproof global click listener for "Create the Link" button across all templates
  document.addEventListener('click', function (e) {
    const genBtn = e.target.closest('#om-anniv-generate-btn, #om-bday-generate-btn, #om-gf-generate-btn, #om-frnd-generate-btn, #om-apol-generate-btn, #om-puzz-generate-btn, #om-surp-generate-btn, [id*="generate-btn"], button[id*="generate"], .om-cinema-bar button, .om-anniv-btn[id*="generate"]');
    if (genBtn) {
      // Find the unlock/payment modal on the current page
      const unlockModal = document.querySelector('#om-anniv-unlock-modal, #om-bday-unlock-modal, #om-gf-unlock-modal, #om-frnd-unlock-modal, #om-apol-unlock-modal, #om-puzz-unlock-modal, #om-surp-unlock-modal, [id*="unlock-modal"], [class*="unlock-modal"], [id*="paywall"]');
      if (unlockModal) {
        unlockModal.style.display = 'flex';
        unlockModal.classList.add('is-open');
        injectAdminIntoModals();
        trackAddToCartOnce();
      }
    }
  }, true);

  const css = `
    /* Never show expired / broken-link screen while in builder mode */
    html[data-om-builder] .om-bday-expired,
    html[data-om-builder] .om-anniv-expired,
    html[data-om-builder] .om-gf-expired,
    html[data-om-builder] .om-frnd-expired,
    html[data-om-builder] .om-apol-expired,
    html[data-om-builder] .om-puzz-expired,
    html[data-om-builder] .om-surp-expired,
    html[data-om-builder] [id$="-expired"],
    html[data-om-builder] [class*="-expired"] {
      display: none !important;
    }

    /* Modal Card Constraints */
    .om-bday-modal-sheet, .om-frnd-modal-card, .om-gf-modal-card,
    .om-apol-modal-card, .om-anniv-modal-card, .om-puzz-modal-card, .om-surp-modal-card,
    .om-anniv-modal-sheet {
      max-height: 90vh !important;
      overflow-y: auto !important;
      padding: 18px 16px 16px !important;
      box-sizing: border-box !important;
      border-radius: 22px !important;
    }

    /* Hide legacy duplicate button rows when suite is loaded */
    .om-share-suite-active .om-bday-share-btns,
    .om-share-suite-active .om-bday-share-url,
    .om-share-suite-active .om-bday-modal-note,
    .om-share-suite-active .om-bday-share-preview,
    .om-share-suite-active .om-frnd-share-row,
    .om-share-suite-active .om-frnd-share-btns,
    .om-share-suite-active .om-frnd-midnight,
    .om-share-suite-active .om-gf-share-row,
    .om-share-suite-active .om-gf-share-btns,
    .om-share-suite-active .om-gf-midnight,
    .om-share-suite-active .om-apol-share-actions,
    .om-share-suite-active .om-apol-share-btns,
    .om-share-suite-active .om-apol-share-preview,
    .om-share-suite-active .om-apol-share-url,
    .om-share-suite-active .om-puzz-share-row,
    .om-share-suite-active .om-puzz-share-btns,
    .om-share-suite-active .om-surp-share-actions,
    .om-share-suite-active .om-surp-share-btns,
    .om-share-suite-active .om-surp-share-preview,
    .om-share-suite-active .om-surp-share-url,
    .om-share-suite-active .om-anniv-share-btns,
    .om-share-suite-active .om-sh2-wa,
    .om-share-suite-active .om-sh2-cp,
    .om-share-suite-active .om-sh2-btns {
      display: none !important;
    }

    /* Bulletproof immunity against template hiding scripts and row flex squishing */
    .om-share-suite,
    #om-anniv-share-modal .om-share-suite,
    #om-bday-share-modal .om-share-suite,
    #om-gf-share-modal .om-share-suite,
    #om-apol-share-modal .om-share-suite,
    #om-frnd-share-modal .om-share-suite,
    #om-puzz-share-modal .om-share-suite,
    #om-surp-share-modal .om-share-suite,
    [id*="-share-modal"] .om-share-suite {
      display: flex !important;
      flex-direction: column !important;
      align-items: stretch !important;
      justify-content: flex-start !important;
      visibility: visible !important;
      opacity: 1 !important;
      margin-top: 10px !important;
      text-align: left !important;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;
      width: 100% !important;
      max-width: 100% !important;
      border: none !important;
      background: transparent !important;
      padding: 0 !important;
      min-height: auto !important;
      box-sizing: border-box !important;
    }
    .om-share-suite > * {
      width: 100% !important;
      max-width: 100% !important;
      box-sizing: border-box !important;
      flex-shrink: 0 !important;
    }
    .om-share-suite * { box-sizing: border-box !important; visibility: visible !important; }

    /* Compact Link Bar */
    .om-share-suite .om-ss-link-bar {
      display: flex !important;
      align-items: center;
      justify-content: space-between;
      background: #FFF5F7;
      border: 1.5px dashed #FFCCD7;
      border-radius: 12px;
      padding: 6px 10px;
      margin-bottom: 8px;
      gap: 8px;
    }
    .om-ss-link-text {
      font-size: 11.5px;
      font-weight: 700;
      color: #E23B67;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      flex: 1;
    }
    .om-ss-copy-badge {
      font-size: 11px;
      font-weight: 800;
      background: #E23B67;
      color: #FFF;
      border: none;
      padding: 4px 10px;
      border-radius: 8px;
      cursor: pointer;
      white-space: nowrap;
      transition: opacity 0.2s;
    }
    .om-ss-copy-badge:active { opacity: 0.8; }

    /* 14 Days Validity Badge */
    .om-ss-validity-badge {
      display: flex !important;
      align-items: center;
      justify-content: center;
      gap: 6px;
      font-size: 11px;
      font-weight: 700;
      color: #795548;
      margin-bottom: 10px;
      opacity: 0.88;
    }

    /* Preset Chips */
    .om-ss-chips-label {
      font-size: 11px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: #795548;
      margin-bottom: 6px;
      display: flex !important;
      justify-content: space-between;
    }
    .om-ss-chips-label small {
      font-weight: 600;
      color: #9E7D73;
      text-transform: none;
    }
    .om-share-suite .om-ss-chips {
      display: flex !important;
      gap: 6px;
      overflow-x: auto;
      padding-bottom: 6px;
      margin-bottom: 8px;
      scrollbar-width: none;
    }
    .om-ss-chips::-webkit-scrollbar { display: none; }
    .om-ss-chip {
      background: #FFF;
      border: 1.5px solid #E0D3C1;
      color: #5D4037;
      font-size: 11px;
      font-weight: 700;
      padding: 4px 10px;
      border-radius: 999px;
      cursor: pointer;
      white-space: nowrap;
      transition: all 0.2s;
    }
    .om-ss-chip.is-active {
      background: #E23B67;
      border-color: #E23B67;
      color: #FFF;
      box-shadow: 0 2px 6px rgba(226, 59, 103, 0.25);
    }

    /* Editable Textarea */
    .om-ss-textarea {
      width: 100%;
      height: 58px;
      background: #FFFDF9;
      border: 1.5px solid #E8DCCF;
      border-radius: 12px;
      padding: 8px 10px;
      font-size: 12px;
      line-height: 1.4;
      color: #3E2723;
      resize: none;
      outline: none;
      font-family: inherit;
      margin-bottom: 10px;
      transition: border-color 0.2s;
    }
    .om-ss-textarea:focus {
      border-color: #E23B67;
      box-shadow: 0 0 0 2px rgba(226, 59, 103, 0.12);
    }

    /* Action Buttons Row */
    .om-share-suite .om-ss-actions {
      display: grid !important;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
      margin-bottom: 8px;
    }
    .om-ss-btn {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 5px;
      padding: 10px 8px;
      border-radius: 12px;
      border: none;
      font-size: 12px;
      font-weight: 800;
      cursor: pointer;
      transition: transform 0.15s;
    }
    .om-ss-btn:active { transform: scale(0.97); }
    .om-ss-btn-wa {
      background: linear-gradient(135deg, #25D366, #128C7E);
      color: #FFF;
      box-shadow: 0 3px 10px rgba(37, 211, 102, 0.25);
    }
    .om-ss-btn-ig {
      background: linear-gradient(135deg, #833AB4, #FD1D1D, #FCB045);
      color: #FFF;
      box-shadow: 0 3px 10px rgba(225, 48, 108, 0.25);
    }

    /* Bottom Preview / Link Only */
    .om-share-suite .om-ss-footer-row {
      display: flex !important;
      gap: 8px;
    }
    .om-ss-footer-btn {
      flex: 1;
      background: #F7F3EE;
      color: #6D4C41;
      border: 1px solid #E0D3C1;
      padding: 8px 10px;
      border-radius: 10px;
      font-size: 11.5px;
      font-weight: 700;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 4px;
      transition: background 0.2s;
    }
    .om-ss-footer-btn:hover { background: #EFE8E1; }

    /* Toast */
    .om-ss-toast {
      position: fixed;
      bottom: 20px;
      left: 50%;
      transform: translateX(-50%) translateY(20px);
      background: rgba(30, 20, 25, 0.94);
      color: #FFF;
      padding: 9px 18px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 700;
      box-shadow: 0 8px 24px rgba(0,0,0,0.35);
      opacity: 0;
      pointer-events: none;
      transition: all 0.25s ease-out;
      z-index: 999999;
      white-space: nowrap;
    }
    /* Printable QR Card Button */
    .om-ss-btn-qr {
      width: 100%;
      background: linear-gradient(135deg, #242038 0%, #1A1A2E 100%);
      color: #FFF;
      box-shadow: 0 4px 12px rgba(26, 26, 46, 0.22);
      margin-bottom: 8px;
      padding: 10px 12px;
      font-size: 12px;
    }

    /* QR Card Preview Modal */
    .om-qr-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(15, 12, 25, 0.78);
      backdrop-filter: blur(8px);
      -webkit-backdrop-filter: blur(8px);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 1000010;
      padding: 16px;
    }
    .om-qr-box {
      width: 100%;
      max-width: 370px;
      max-height: 92vh;
      overflow-y: auto;
      background: #FFF;
      border-radius: 22px;
      padding: 18px;
      box-shadow: 0 24px 60px rgba(0, 0, 0, 0.4);
      font-family: 'Outfit', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      text-align: center;
      color: #1A1A2E;
      box-sizing: border-box;
    }
    .om-qr-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 10px;
    }
    .om-qr-head h3 {
      margin: 0;
      font-size: 15px;
      font-weight: 800;
      color: #1A1A2E;
    }
    .om-qr-close {
      background: #F5F5F7;
      border: none;
      width: 30px;
      height: 30px;
      border-radius: 50%;
      font-size: 18px;
      line-height: 1;
      color: #555;
      cursor: pointer;
    }
    .om-qr-preview-img {
      width: 100%;
      max-width: 265px;
      height: auto;
      border-radius: 14px;
      border: 1px solid #F3DCE4;
      box-shadow: 0 8px 24px rgba(194, 24, 91, 0.14);
      margin: 4px auto 12px;
      display: block;
    }
    .om-qr-actions {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
    }
    .om-qr-dl {
      background: linear-gradient(135deg, #FF3366 0%, #D81B60 100%);
      color: #FFF;
      border: none;
      padding: 11px 10px;
      border-radius: 12px;
      font-size: 12.5px;
      font-weight: 800;
      cursor: pointer;
      text-decoration: none;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 5px;
    }
    .om-qr-print {
      background: #1A1A2E;
      color: #FFF;
      border: none;
      padding: 11px 10px;
      border-radius: 12px;
      font-size: 12.5px;
      font-weight: 800;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 5px;
    }
    .om-qr-tip {
      margin: 10px 0 0;
      font-size: 11px;
      color: #6B7280;
      line-height: 1.4;
    }

    /* Recipient Viral CTA Pill */
    .om-viral-pill {
      position: fixed;
      left: 50%;
      bottom: max(14px, env(safe-area-inset-bottom));
      transform: translateX(-50%) translateY(24px);
      z-index: 9500;
      display: inline-flex;
      align-items: center;
      gap: 8px;
      background: rgba(24, 24, 34, 0.90);
      backdrop-filter: blur(12px);
      -webkit-backdrop-filter: blur(12px);
      border: 1px solid rgba(255, 255, 255, 0.18);
      box-shadow: 0 10px 28px rgba(0, 0, 0, 0.35);
      border-radius: 999px;
      padding: 6px 8px 6px 12px;
      color: #FFFFFF;
      font-family: 'Outfit', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.4s ease, transform 0.4s ease;
      max-width: calc(100vw - 24px);
    }
    .om-viral-pill.is-visible {
      opacity: 1;
      transform: translateX(-50%) translateY(0);
      pointer-events: auto;
    }
    .om-viral-link {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      color: #FFFFFF;
      text-decoration: none;
      font-size: 12px;
      font-weight: 700;
      white-space: nowrap;
      letter-spacing: -0.01em;
    }
    .om-viral-link b {
      color: #FF8EA7;
      font-weight: 800;
    }
    .om-viral-close {
      background: rgba(255, 255, 255, 0.14);
      border: none;
      color: #E5E7EB;
      width: 22px;
      height: 22px;
      border-radius: 50%;
      font-size: 14px;
      line-height: 1;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex: none;
      padding: 0;
    }
    .om-ss-toast.is-show {
      opacity: 1;
      transform: translateX(-50%) translateY(0);
    }
  `;

  const styleEl = document.createElement('style');
  styleEl.textContent = css;
  document.head.appendChild(styleEl);

  function showToast(msg) {
    let t = document.getElementById('om-ss-toast');
    if (!t) {
      t = document.createElement('div');
      t.id = 'om-ss-toast';
      t.className = 'om-ss-toast';
      document.body.appendChild(t);
    }
    t.innerHTML = msg;
    t.classList.add('is-show');
    clearTimeout(t._timer);
    t._timer = setTimeout(() => t.classList.remove('is-show'), 2400);
  }

  // Construct URL-safe Base64 direct recipient payload (?d=...)
  function buildDirectRecipientUrl() {
    try {
      const category = detectCategory();

      // 1. Template-specific direct link functions
      if (category === 'girlfriend' && typeof window._omGfGetDirectUrl === 'function') {
        const u = window._omGfGetDirectUrl();
        if (u && (u.includes('?d=') || u.includes('/s/'))) return u;
      }
      if (category === 'friendship' && typeof window._omFrndGetDirectUrl === 'function') {
        const u = window._omFrndGetDirectUrl();
        if (u && (u.includes('?d=') || u.includes('/s/'))) return u;
      }
      if (category === 'birthday' && typeof window._omBdayGetDirectUrl === 'function') {
        const u = window._omBdayGetDirectUrl();
        if (u && (u.includes('?d=') || u.includes('/s/'))) return u;
      }
      if (category === 'apology' && typeof window._omApolGetDirectUrl === 'function') {
        const u = window._omApolGetDirectUrl();
        if (u && (u.includes('?d=') || u.includes('/s/'))) return u;
      }
      if (category === 'puzzle' && typeof window._omPuzzGetDirectUrl === 'function') {
        const u = window._omPuzzGetDirectUrl();
        if (u && (u.includes('?d=') || u.includes('/s/'))) return u;
      }
      if (category === 'surprise' && typeof window._omSurpGetDirectUrl === 'function') {
        const u = window._omSurpGetDirectUrl();
        if (u && (u.includes('?d=') || u.includes('/s/'))) return u;
      }
      if (category === 'anniversary' && typeof window._omAnnivGetDirectUrl === 'function') {
        const u = window._omAnnivGetDirectUrl();
        if (u && (u.includes('?d=') || u.includes('/s/'))) return u;
      }

      // 2. If page hash has #draft=... (e.g. preview mode)
      if (window.location.hash && window.location.hash.includes('#draft=')) {
        const payload = window.location.hash.split('#draft=')[1].split('&')[0];
        if (payload && payload.length > 10) {
          let path = window.location.pathname.replace(/\/index\.html$/, '');
          if (!path.endsWith('/')) path += '/';
          return `${window.location.origin}${path}?d=${payload}`;
        }
      }

      // 3. Check localStorage for template data
      const storageKey = 'OM_' + category.toUpperCase() + '_DATA';
      let raw = localStorage.getItem(storageKey);
      if (!raw) {
        for (const k of Object.keys(localStorage)) {
          if (k.startsWith('OM_') && k.endsWith('_DATA') && k.toLowerCase().includes(category)) {
            raw = localStorage.getItem(k);
            break;
          }
        }
      }

      const gfData = window._omGfBuilderData || window.OM_GIRLFRIEND_DATA;
      if (!raw && category === 'girlfriend' && gfData) {
        const g = gfData;
        const d = {
          n: g.name || '',
          f: g.from || '',
          k: g.kind || 'gf',
          v: g.vibe || '',
          o: g.occasion || '',
          g: '3',
          sl: g.seal || '',
          st: g.sticker || '',
          vo: g.voiceUrl || '',
          sd: g.since || '',
          rs: Array.isArray(g.notes) ? g.notes : [],
          p: Array.isArray(g.photos) ? g.photos : [],
          lt: g.msg || '',
          t: Date.now()
        };
        const jsonStr = JSON.stringify(d);
        const b64 = btoa(unescape(encodeURIComponent(jsonStr)))
          .replace(/\+/g, '-')
          .split('/').join('_')
          .replace(/=+$/, '');
        let path = window.location.pathname.replace(/\/index\.html$/, '');
        if (!path.endsWith('/')) path += '/';
        return `${window.location.origin}${path}?d=${b64}`;
      }

      if (!raw) return null;
      const parsed = JSON.parse(raw);
      const data = JSON.parse(JSON.stringify(parsed));
      data.t = Date.now();
      delete data.paid;
      delete data.paymentId;
      delete data.pid;
      delete data.order;
      delete data.createInFlight;
      delete data.shareUrl;

      // Ensure minimal required fields for the template to recognize it
      if (!data.n && !data.name && !data.f && !data.from && !data.lt) return null;

      const jsonStr = JSON.stringify(data);
      const b64 = btoa(unescape(encodeURIComponent(jsonStr)))
        .replace(/\+/g, '-')
        .split('/').join('_')
        .replace(/=+$/, '');

      let path = window.location.pathname.replace(/\/index\.html$/, '');
      if (!path.endsWith('/')) path += '/';
      return `${window.location.origin}${path}?d=${b64}`;
    } catch (e) {
      return null;
    }
  }

  // Extract plain draft object for short link API creation
  function getDraftPayloadObject() {
    try {
      const category = detectCategory();

      // Check page hash #draft=
      if (window.location.hash && window.location.hash.includes('#draft=')) {
        let b64 = window.location.hash.split('#draft=')[1].split('&')[0];
        if (b64 && b64.length > 10) {
          b64 = b64.replace(/-/g, '+').replace(/_/g, '/');
          while (b64.length % 4) b64 += '=';
          const parsed = JSON.parse(decodeURIComponent(escape(atob(b64))));
          parsed.product = category;
          if (category === 'birthday' && window.__omBdayVoice && window.__omBdayVoice.url) {
            parsed.vo = window.__omBdayVoice.url;
            parsed.isSong = !!window.__omBdayVoice.isSong;
            parsed.songTitle = window.__omBdayVoice.name || '';
          }
          return parsed;
        }
      }

      // Check localStorage
      const storageKey = 'OM_' + category.toUpperCase() + '_DATA';
      let raw = localStorage.getItem(storageKey);
      if (!raw) {
        for (const k of Object.keys(localStorage)) {
          if (k.startsWith('OM_') && k.endsWith('_DATA') && k.toLowerCase().includes(category)) {
            raw = localStorage.getItem(k);
            break;
          }
        }
      }

      if (raw) {
        const parsed = JSON.parse(raw);
        parsed.product = category;
        if (category === 'birthday' && window.__omBdayVoice && window.__omBdayVoice.url) {
          parsed.vo = window.__omBdayVoice.url;
          parsed.isSong = !!window.__omBdayVoice.isSong;
          parsed.songTitle = window.__omBdayVoice.name || '';
        }
        return parsed;
      }

      if (category === 'birthday') {
        if (typeof window._omBdayGetDirectUrl === 'function') {
          try {
            var bdayUrl = window._omBdayGetDirectUrl();
            if (bdayUrl && bdayUrl.includes('?d=')) {
              var b64b = bdayUrl.split('?d=')[1];
              b64b = b64b.replace(/-/g, '+').replace(/_/g, '/');
              while (b64b.length % 4) b64b += '=';
              var bdayParsed = JSON.parse(decodeURIComponent(escape(atob(b64b))));
              bdayParsed.product = 'birthday';
              if (window.__omBdayVoice && window.__omBdayVoice.url) {
                bdayParsed.vo = window.__omBdayVoice.url;
                bdayParsed.isSong = !!window.__omBdayVoice.isSong;
                bdayParsed.songTitle = window.__omBdayVoice.name || '';
              }
              return bdayParsed;
            }
          } catch(e) {}
        }
      }

      const gfData = window._omGfBuilderData || window.OM_GIRLFRIEND_DATA;
      if (category === 'girlfriend' && gfData) {
        return {
          product: 'girlfriend',
          n: gfData.name || '',
          f: gfData.from || '',
          k: gfData.kind || 'gf',
          v: gfData.vibe || '',
          o: gfData.occasion || '',
          g: '3',
          sl: gfData.seal || '',
          st: gfData.sticker || '',
          vo: gfData.voiceUrl || '',
          sd: gfData.since || '',
          rs: Array.isArray(gfData.notes) ? gfData.notes : [],
          p: Array.isArray(gfData.photos) ? gfData.photos : [],
          lt: gfData.msg || '',
          t: Date.now()
        };
      }
      return null;
    } catch (e) {
      return null;
    }
  }

    function resolveWorkingShareUrl(candidateUrl) {
    let url = candidateUrl ? String(candidateUrl).trim() : '';

    let path = window.location.pathname.replace(/\/index\.html$/, '');
    if (!path.endsWith('/')) path += '/';

    // 1. If candidateUrl is raw base64 payload (e.g. starts with eyJ or wiZn or raw string without / or ?)
    if (url && !url.includes('/') && !url.includes('?') && url.length > 20) {
      return `${window.location.origin}${path}?d=${url}`;
    }

    // 2. If it starts with a protocol-relative '//', prepend https:
    if (url.startsWith('//')) {
      url = 'https:' + url;
    }

    // 3. If it starts with any domain name without protocol (e.g. cherishly-in.vercel.app or cherishly.in)
    if (/^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}(\/.*)?$/i.test(url)) {
      url = 'https://' + url;
    }

    // 4. Fix any cherishly.in / vercel domain to current window origin
    if (url.includes('cherishly.in') || url.includes('cherishly.in')) {
      url = url.replace(/https?:\/\/[a-zA-Z0-9.-]*cherishly\.live/i, window.location.origin);
    }

    // 5. Clean relative paths
    if (url.startsWith('/s/')) {
      url = window.location.origin + url;
    } else if (url.startsWith('/')) {
      url = window.location.origin + url;
    } else if (url && !url.startsWith('http://') && !url.startsWith('https://')) {
      url = window.location.origin + '/' + url;
    }

    // 6. Clean any duplicate domain in pathname (e.g. https://domain.com/domain.com/path or https://domain.com/cherishly-in.vercel.app/path)
    url = url.replace(/(https?:\/\/[^\/]+)\/(?:[a-zA-Z0-9.-]+\.(?:vercel\.app|live))\//i, '$1/');
    if (url.startsWith(window.location.origin + '/' + window.location.host + '/')) {
      url = url.replace(window.location.origin + '/' + window.location.host + '/', window.location.origin + '/');
    }

    // 7. If candidateUrl is a short link, ALWAYS PREFER IT!
    if (url && url.includes('/s/')) {
      return url;
    }

    // 8. If candidateUrl already has ?d=, prefer it with the right origin
    if (url && url.includes('?d=')) {
      return url;
    }

    // 9. Fall back to direct recipient payload link built from draft
    const directUrl = buildDirectRecipientUrl();
    if (directUrl) return directUrl;

    return url || (window.location.origin + path);
  }

  function closeAllUnlockModals() {
    const unlockModals = document.querySelectorAll('#om-anniv-unlock-modal, #om-bday-unlock-modal, #om-gf-unlock-modal, #om-frnd-unlock-modal, #om-apol-unlock-modal, #om-puzz-unlock-modal, #om-surp-unlock-modal, [id*="unlock-modal"], [class*="unlock-modal"], [id*="paywall"]');
    unlockModals.forEach(m => {
      m.classList.remove('is-open');
      m.style.setProperty('display', 'none', 'important');
    });
  }

  window.initCherishlyShareSuite = function (container, currentShareUrl) {
    if (!container) return;

    // Immediately close ANY payment/unlock modal that might be open behind
    closeAllUnlockModals();

    // Remove existing if any
    const existing = container.querySelector('.om-share-suite');
    if (existing) existing.remove();

    // Mark parent modal card as active suite to hide legacy duplicate buttons
    container.classList.add('om-share-suite-active');
    const modalParent = container.closest('.om-frnd-modal, .om-bday-modal, .om-gf-modal, .om-apol-modal, .om-anniv-modal, .om-puzz-modal, .om-surp-modal, [id*="-share-modal"]');
    if (modalParent) {
      modalParent.classList.add('om-share-suite-active');
      modalParent.style.display = 'flex';
      modalParent.classList.add('is-open');

      // Unhide header/title elements in modalParent that template scripts might have hidden
      modalParent.querySelectorAll('.om-gf-modal-h, .om-gf-modal-s, .om-frnd-modal-h, .om-frnd-modal-s, .om-bday-share-title, .om-bday-share-sub, .om-apol-modal-title, .om-apol-modal-sub, .om-surp-modal-title, .om-surp-modal-sub, [class*="modal-h"], [class*="modal-s"], [class*="modal-title"], [class*="modal-sub"], [class*="drop-emoji"]').forEach(el => {
        el.removeAttribute('data-omsh-hide');
      });
    }

    const category = detectCategory();
    const presets = PRESETS_BY_CATEGORY[category] || PRESETS_BY_CATEGORY.birthday;
    let selectedPreset = presets[0];

    let cleanUrl = resolveWorkingShareUrl(currentShareUrl);

    function getFullMessage(text) {
      return `${text.trim()}\n\n👉 Open here: ${cleanUrl}`;
    }

    const suiteWrap = document.createElement('div');
    suiteWrap.className = 'om-share-suite';
    suiteWrap.setAttribute('data-omsh-fix', '1');
    suiteWrap.removeAttribute('data-omsh-hide');

    suiteWrap.innerHTML = `
      <div class="om-ss-link-bar">
        <span class="om-ss-link-text">${cleanUrl}</span>
        <button class="om-ss-copy-badge" id="om-ss-quick-copy" type="button">Copy</button>
      </div>

      <div class="om-ss-validity-badge">
        <span>🕒 Valid for 14 days</span>
        <span>•</span>
        <span>∞ Unlimited opens</span>
      </div>

      <div class="om-ss-chips-label">
        <span>✨ 1-Tap Message Presets:</span>
        <small>Tap to choose</small>
      </div>
      <div class="om-ss-chips" id="om-ss-chips"></div>

      <textarea class="om-ss-textarea" id="om-ss-text" placeholder="Type a message to go with your link..."></textarea>

      <div class="om-ss-actions">
        <button class="om-ss-btn om-ss-btn-wa" id="om-ss-btn-wa" type="button">
          <span>🟢 WhatsApp</span>
        </button>
        <button class="om-ss-btn om-ss-btn-ig" id="om-ss-btn-ig" type="button">
          <span>📸 Instagram</span>
        </button>
      </div>

      <button class="om-ss-btn om-ss-btn-qr" id="om-ss-btn-qr" type="button">
        <span>🖨️ Printable QR Gift Card (Free)</span>
      </button>
      <div class="om-ss-footer-row">
        <button class="om-ss-footer-btn" id="om-ss-btn-copy-only" type="button">
          <span>📋 Copy Link Only</span>
        </button>
        <button class="om-ss-footer-btn" id="om-ss-btn-preview" type="button">
          <span>👁️ Preview Link</span>
        </button>
      </div>
    `;

    // Ensure suiteWrap is inserted into container
    container.appendChild(suiteWrap);

    // Watch for template attempting to set data-omsh-hide on suiteWrap (guarded against re-entrancy)
    let hideGuardActive = false;
    const hideGuard = new MutationObserver(() => {
      if (hideGuardActive) return;
      if (suiteWrap.hasAttribute('data-omsh-hide')) {
        hideGuardActive = true;
        suiteWrap.removeAttribute('data-omsh-hide');
        hideGuardActive = false;
      }
    });
    hideGuard.observe(suiteWrap, { attributes: true, attributeFilter: ['data-omsh-hide'] });

    let isUpdatingUI = false;
    function updateUrlAcrossUI(newCandidateUrl) {
      if (isUpdatingUI) return;
      isUpdatingUI = true;
      try {
        const resolved = resolveWorkingShareUrl(newCandidateUrl);
        if (!resolved) return;
        cleanUrl = resolved;

        // Update link bar
        const barText = suiteWrap.querySelector('.om-ss-link-text');
        if (barText && barText.textContent !== cleanUrl) {
          barText.textContent = cleanUrl;
        }

        // Update textarea with current preset
        const ta = suiteWrap.querySelector('#om-ss-text');
        if (ta) ta.value = getFullMessage(selectedPreset.text);

        // Update parent ticket elements if present (e.g. .om-sh2)
        if (modalParent) {
          const ticketUrlEl = modalParent.querySelector('.om-sh2-url, [id*="share-url-display"]');
          if (ticketUrlEl) {
            let displayVal = cleanUrl.replace(/^https?:\/\//, '');
            if (cleanUrl.includes('?d=')) {
              displayVal = cleanUrl.replace(/^https?:\/\//, '').replace(/\?d=.*$/, '/?d=...');
            }
            if (ticketUrlEl.textContent !== displayVal) {
              ticketUrlEl.textContent = displayVal;
            }
            ticketUrlEl.title = cleanUrl;
          }
        }
      } finally {
        isUpdatingUI = false;
      }
    }

    // Sanitize any validity text in parent modal to 14 days
    if (modalParent) {
      const ticketUrlEl = modalParent.querySelector('.om-sh2-url, [id*="share-url-display"]');
      if (ticketUrlEl) {
        if (cleanUrl.includes('/s/')) {
          ticketUrlEl.textContent = cleanUrl.replace(/^https?:\/\//, '');
        } else if (cleanUrl.includes('?d=')) {
          const displayPart = cleanUrl.replace(/^https?:\/\//, '').replace(/\?d=.*$/, '/?d=...');
          ticketUrlEl.textContent = displayPart;
        } else {
          ticketUrlEl.textContent = cleanUrl.replace(/^https?:\/\//, '');
        }
        ticketUrlEl.title = cleanUrl;
      }

      modalParent.querySelectorAll('*').forEach(el => {
        if (el.children.length === 0 && (el.textContent.includes('3 months') || el.textContent.includes('30 days') || el.textContent.includes('90 days'))) {
          el.textContent = el.textContent
            .replace(/3\s*months/gi, '14 days')
            .replace(/30\s*days/gi, '14 days')
            .replace(/90\s*days/gi, '14 days');
        }
      });

      // Hook ticket click to copy cleanUrl
      const ticketCard = modalParent.querySelector('.om-sh2-tk');
      if (ticketCard && !ticketCard._omHooked) {
        ticketCard._omHooked = true;
        ticketCard.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          copyLink();
        });
      }

      // Hook "+ Create another gift" or close buttons
      const anotherBtns = modalParent.querySelectorAll('.om-sh2-btn-gh, #om-gf-share-another, [data-close-modal], [data-close], .om-anniv-unlock-close, .om-bday-modal-close, .om-pw2-x');
      anotherBtns.forEach(btn => {
        if (!btn._omHooked) {
          btn._omHooked = true;
          btn.addEventListener('click', () => {
            resetStickyOrderState();
            modalParent.classList.remove('is-open');
            modalParent.style.display = 'none';
          });
        }
      });
    }

    // Populate chips & actions
    const chipsEl = suiteWrap.querySelector('#om-ss-chips');
    const textareaEl = suiteWrap.querySelector('#om-ss-text');
    const waBtn = suiteWrap.querySelector('#om-ss-btn-wa');
    const igBtn = suiteWrap.querySelector('#om-ss-btn-ig');
    const quickCopy = suiteWrap.querySelector('#om-ss-quick-copy');
    const copyOnlyBtn = suiteWrap.querySelector('#om-ss-btn-copy-only');
    const previewBtn = suiteWrap.querySelector('#om-ss-btn-preview');

    presets.forEach((p, idx) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = `om-ss-chip ${idx === 0 ? 'is-active' : ''}`;
      chip.textContent = p.label;
      chip.addEventListener('click', () => {
        suiteWrap.querySelectorAll('.om-ss-chip').forEach(c => c.classList.remove('is-active'));
        chip.classList.add('is-active');
        selectedPreset = p;
        textareaEl.value = getFullMessage(p.text);
      });
      chipsEl.appendChild(chip);
    });

    textareaEl.value = getFullMessage(selectedPreset.text);

    function copyLink() {
      navigator.clipboard.writeText(cleanUrl).then(() => {
        showToast('📋 Link copied to clipboard!');
      }).catch(() => {
        prompt('Copy your link:', cleanUrl);
      });
    }

    quickCopy.addEventListener('click', copyLink);
    copyOnlyBtn.addEventListener('click', copyLink);

    previewBtn.addEventListener('click', () => {
      window.open(cleanUrl, '_blank');
    });

    waBtn.addEventListener('click', () => {
      const fullText = textareaEl.value;
      window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(fullText)}`, '_blank');
    });

    igBtn.addEventListener('click', async () => {
      const fullText = textareaEl.value;
      try {
        await navigator.clipboard.writeText(fullText);
        showToast('💌 Message & Link Copied! Opening Instagram...');
      } catch (e) {
        showToast('💌 Ready to paste on Instagram!');
      }
      setTimeout(() => {
        window.open('https://instagram.com/direct/inbox/', '_blank');
      }, 600);
    });

    // URL synchronization handled directly by requestShortLink & updateUrlAcrossUI

    // Automatically request a short link from the Cloudflare Worker if we only have a direct ?d= link
    async function requestShortLink(force) {
      if (!force && cleanUrl && cleanUrl.includes('/s/')) return;
      try {
        const payloadData = getDraftPayloadObject();
        if (!payloadData) return;
        const res = await fetch('https://cherishly-backend.manas0000singh.workers.dev/wp-json/om/v1/create', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ product: category, data: payloadData })
        });
        const json = await res.json();
        if (json && (json.code || json.slug)) {
          const shortCode = json.code || json.slug;
          const shortUrl = `${window.location.origin}/s/${shortCode}`;
          updateUrlAcrossUI(shortUrl);
        }
      } catch (err) {
        console.warn('Auto-shortlink fetch error:', err);
      }
    }

    const qrBtn = suiteWrap.querySelector('#om-ss-btn-qr');
    let shortLinkPromise = requestShortLink();

    if (qrBtn) {
      qrBtn.addEventListener('click', async () => {
        const origHtml = qrBtn.innerHTML;
        qrBtn.disabled = true;
        qrBtn.innerHTML = '<span>⏳ Creating QR Card...</span>';
        try {
          if (shortLinkPromise) {
            await shortLinkPromise;
          }
          if (!cleanUrl || (!cleanUrl.includes('/s/') && cleanUrl.length > 180)) {
            shortLinkPromise = requestShortLink(true);
            await shortLinkPromise;
          }
          if (!cleanUrl || cleanUrl.length > 210) {
            showToast('⏳ Short link is still loading — please tap again in a second!');
            return;
          }
          const payload = getDraftPayloadObject();
          const recipName = (payload && (payload.n || payload.name || payload.to || payload.recipient)) || '';
          openQrCardModal(cleanUrl, category, recipName);
          trackGrowthEvent('QrCardDownload', { occasion: category }, 'qr_card_generated', { occasion: category }, true);
        } catch (err) {
          console.error('QR card error:', err);
          showToast('Could not generate QR card. Please try again.');
        } finally {
          qrBtn.disabled = false;
          qrBtn.innerHTML = origHtml;
        }
      });
    }
  };

  // ============================================================
  // PURE-JS ISO/IEC 18004 QR GENERATOR & PRINTABLE KEEPSAKE CARD
  // (100% client-side, zero external dependencies, zero server storage)
  // ============================================================
  const QR_SPEC_M = [
    null,
    [16, 10, [16], 0],
    [28, 16, [28], 7],
    [44, 26, [44], 7],
    [64, 18, [32, 32], 7],
    [86, 24, [43, 43], 7],
    [108, 16, [27, 27, 27, 27], 7],
    [124, 18, [31, 31, 31, 31], 0],
    [154, 22, [38, 38, 39, 39], 0],
    [182, 22, [36, 36, 36, 37, 37], 0],
    [216, 26, [43, 43, 43, 43, 44], 0]
  ];
  const QR_ALIGN_COORDS = [
    null,
    [],
    [6, 18],
    [6, 22],
    [6, 26],
    [6, 30],
    [6, 34],
    [6, 22, 38],
    [6, 24, 42],
    [6, 26, 46],
    [6, 28, 50]
  ];

  const GF_EXP = new Uint8Array(512);
  const GF_LOG = new Uint8Array(256);
  (function initGF() {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      GF_EXP[i] = x;
      GF_LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
  })();

  function gfMul(a, b) {
    if (a === 0 || b === 0) return 0;
    return GF_EXP[GF_LOG[a] + GF_LOG[b]];
  }

  function rsGeneratorPoly(ecLen) {
    let poly = [1];
    for (let i = 0; i < ecLen; i++) {
      const next = new Array(poly.length + 1).fill(0);
      const factor = GF_EXP[i];
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], factor);
      }
      poly = next;
    }
    return poly;
  }

  function rsComputeEC(data, ecLen) {
    const gen = rsGeneratorPoly(ecLen);
    const res = new Array(data.length + ecLen).fill(0);
    for (let i = 0; i < data.length; i++) res[i] = data[i];
    for (let i = 0; i < data.length; i++) {
      const coef = res[i];
      if (coef !== 0) {
        for (let j = 0; j < gen.length; j++) {
          res[i + j] ^= gfMul(gen[j], coef);
        }
      }
    }
    return res.slice(data.length);
  }

  function qrFormatBits(mask) {
    // EC Level M = 00
    let d = mask << 10;
    let rem = d;
    for (let i = 4; i >= 0; i--) {
      if (rem & (1 << (i + 10))) rem ^= (0x537 << i);
    }
    return ((mask << 10) | rem) ^ 0x5412;
  }

  function qrVersionBits(ver) {
    let rem = ver << 12;
    for (let i = 5; i >= 0; i--) {
      if (rem & (1 << (i + 12))) rem ^= (0x1f25 << i);
    }
    return (ver << 12) | rem;
  }

  function buildQrMatrix(text) {
    const bytes = new TextEncoder().encode(text);
    let ver = 0;
    for (let v = 1; v <= 10; v++) {
      const capBits = QR_SPEC_M[v][0] * 8;
      const headerBits = 4 + (v < 10 ? 8 : 16);
      if (headerBits + bytes.length * 8 <= capBits) {
        ver = v;
        break;
      }
    }
    if (!ver) throw new Error('URL too long for QR');

    const [totalData, ecLen, blockSizes, remBits] = QR_SPEC_M[ver];
    const bits = [];
    const pushBits = (val, len) => {
      for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
    };

    pushBits(0b0100, 4); // Byte mode
    pushBits(bytes.length, ver < 10 ? 8 : 16);
    for (let i = 0; i < bytes.length; i++) pushBits(bytes[i], 8);

    const maxBits = totalData * 8;
    const termLen = Math.min(4, maxBits - bits.length);
    for (let i = 0; i < termLen; i++) bits.push(0);
    while (bits.length % 8 !== 0) bits.push(0);

    const dataBytes = [];
    for (let i = 0; i < bits.length; i += 8) {
      let b = 0;
      for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
      dataBytes.push(b);
    }
    const padBytes = [0xec, 0x11];
    let padIdx = 0;
    while (dataBytes.length < totalData) {
      dataBytes.push(padBytes[padIdx % 2]);
      padIdx++;
    }

    // Split into RS blocks & interleave
    const dataBlocks = [];
    const ecBlocks = [];
    let offset = 0;
    for (const bs of blockSizes) {
      const blk = dataBytes.slice(offset, offset + bs);
      offset += bs;
      dataBlocks.push(blk);
      ecBlocks.push(rsComputeEC(blk, ecLen));
    }

    const finalBytes = [];
    const maxDataLen = Math.max(...blockSizes);
    for (let i = 0; i < maxDataLen; i++) {
      for (const blk of dataBlocks) {
        if (i < blk.length) finalBytes.push(blk[i]);
      }
    }
    for (let i = 0; i < ecLen; i++) {
      for (const blk of ecBlocks) {
        if (i < blk.length) finalBytes.push(blk[i]);
      }
    }

    const codeBits = [];
    for (const b of finalBytes) {
      for (let i = 7; i >= 0; i--) codeBits.push((b >> i) & 1);
    }
    for (let i = 0; i < remBits; i++) codeBits.push(0);

    const size = ver * 4 + 17;
    const mat = Array.from({ length: size }, () => new Int8Array(size));
    const fn = Array.from({ length: size }, () => new Uint8Array(size));

    function setFn(r, c, dark) {
      if (r >= 0 && r < size && c >= 0 && c < size) {
        mat[r][c] = dark ? 1 : 0;
        fn[r][c] = 1;
      }
    }

    function drawFinder(r0, c0) {
      for (let dr = -1; dr <= 7; dr++) {
        for (let dc = -1; dc <= 7; dc++) {
          const r = r0 + dr, c = c0 + dc;
          if (r < 0 || r >= size || c < 0 || c >= size) continue;
          const dark = (dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6) &&
            (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
          setFn(r, c, dark);
        }
      }
    }

    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);

    // Alignment patterns
    const coords = QR_ALIGN_COORDS[ver];
    for (const ar of coords) {
      for (const ac of coords) {
        if ((ar <= 8 && ac <= 8) || (ar <= 8 && ac >= size - 9) || (ar >= size - 9 && ac <= 8)) continue;
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            const dark = Math.abs(dr) === 2 || Math.abs(dc) === 2 || (dr === 0 && dc === 0);
            setFn(ar + dr, ac + dc, dark);
          }
        }
      }
    }

    // Timing patterns
    for (let i = 8; i < size - 8; i++) {
      const dark = i % 2 === 0;
      if (!fn[6][i]) setFn(6, i, dark);
      if (!fn[i][6]) setFn(i, 6, dark);
    }

    // Dark module + reserve format info
    setFn(size - 8, 8, true);
    for (let i = 0; i < 9; i++) {
      if (!fn[8][i]) setFn(8, i, false);
      if (!fn[i][8]) setFn(i, 8, false);
    }
    for (let i = 0; i < 8; i++) {
      if (!fn[8][size - 1 - i]) setFn(8, size - 1 - i, false);
      if (!fn[size - 1 - i][8]) setFn(size - 1 - i, 8, false);
    }

    // Version info for ver >= 7
    if (ver >= 7) {
      const vbits = qrVersionBits(ver);
      for (let i = 0; i < 18; i++) {
        const dark = ((vbits >> i) & 1) === 1;
        const a = Math.floor(i / 3);
        const b = i % 3;
        setFn(a, size - 11 + b, dark);
        setFn(size - 11 + b, a, dark);
      }
    }

    // Place data bits in zig-zag
    let bitIdx = 0;
    let upward = true;
    for (let col = size - 1; col >= 1; col -= 2) {
      if (col === 6) col--;
      for (let step = 0; step < size; step++) {
        const r = upward ? (size - 1 - step) : step;
        for (let dx = 0; dx < 2; dx++) {
          const c = col - dx;
          if (!fn[r][c]) {
            mat[r][c] = (bitIdx < codeBits.length ? codeBits[bitIdx] : 0);
            bitIdx++;
          }
        }
      }
      upward = !upward;
    }

    const maskPreds = [
      (r, c) => (r + c) % 2 === 0,
      (r) => r % 2 === 0,
      (r, c) => c % 3 === 0,
      (r, c) => (r + c) % 3 === 0,
      (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
      (r, c) => ((r * c) % 2 + (r * c) % 3) === 0,
      (r, c) => (((r * c) % 2 + (r * c) % 3) % 2) === 0,
      (r, c) => (((r + c) % 2 + (r * c) % 3) % 2) === 0
    ];

    function applyFormat(grid, m) {
      const fmt = qrFormatBits(m);
      for (let i = 0; i < 15; i++) {
        const dark = ((fmt >> (14 - i)) & 1) ? 1 : 0;
        if (i < 6) grid[8][i] = dark;
        else if (i === 6) grid[8][7] = dark;
        else if (i === 7) grid[8][8] = dark;
        else if (i === 8) grid[7][8] = dark;
        else grid[14 - i][8] = dark;

        if (i < 7) grid[size - 1 - i][8] = dark;
        else grid[8][size - 15 + i] = dark;
      }
    }

    function scoreGrid(grid) {
      let pen = 0;
      for (let r = 0; r < size; r++) {
        let run = 1;
        for (let c = 1; c < size; c++) {
          if (grid[r][c] === grid[r][c - 1]) {
            run++;
            if (run === 5) pen += 3;
            else if (run > 5) pen += 1;
          } else run = 1;
        }
      }
      for (let c = 0; c < size; c++) {
        let run = 1;
        for (let r = 1; r < size; r++) {
          if (grid[r][c] === grid[r - 1][c]) {
            run++;
            if (run === 5) pen += 3;
            else if (run > 5) pen += 1;
          } else run = 1;
        }
      }
      for (let r = 0; r < size - 1; r++) {
        for (let c = 0; c < size - 1; c++) {
          const v = grid[r][c];
          if (v === grid[r][c + 1] && v === grid[r + 1][c] && v === grid[r + 1][c + 1]) pen += 3;
        }
      }
      let darkCount = 0;
      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          if (grid[r][c]) darkCount++;
        }
      }
      const pct = (darkCount * 100) / (size * size);
      pen += Math.floor(Math.abs(pct - 50) / 5) * 10;
      return pen;
    }

    let bestMask = 0;
    let bestScore = Infinity;
    let bestGrid = null;

    for (let m = 0; m < 8; m++) {
      const pred = maskPreds[m];
      const testGrid = mat.map((row, r) => row.map((val, c) => fn[r][c] ? val : (pred(r, c) ? (val ^ 1) : val)));
      applyFormat(testGrid, m);
      const s = scoreGrid(testGrid);
      if (s < bestScore) {
        bestScore = s;
        bestMask = m;
        bestGrid = testGrid;
      }
    }
    return bestGrid;
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function renderQrCardDataUrl(targetUrl, category, recipientName) {
    const grid = buildQrMatrix(targetUrl);
    const W = 900, H = 1260;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    // Soft cream-blush keepsake card background
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, '#FFF9FB');
    bgGrad.addColorStop(1, '#FFF0F5');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Subtle outer border
    ctx.strokeStyle = '#F5C2D1';
    ctx.lineWidth = 4;
    drawRoundedRect(ctx, 28, 28, W - 56, H - 56, 36);
    ctx.stroke();

    // Inner dashed stationery frame
    ctx.save();
    ctx.setLineDash([10, 10]);
    ctx.strokeStyle = 'rgba(226, 59, 103, 0.25)';
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, 48, 48, W - 96, H - 96, 28);
    ctx.stroke();
    ctx.restore();

    const OCC_LABELS = {
      birthday: 'BIRTHDAY SURPRISE',
      girlfriend: 'SPECIAL SURPRISE',
      apology: 'FROM THE HEART',
      anniversary: 'ANNIVERSARY KEEPSAKE',
      friendship: 'BEST FRIEND PASS',
      puzzle: 'SECRET PUZZLE',
      surprise: 'SECRET SURPRISE'
    };
    const pillText = OCC_LABELS[category] || 'A SPECIAL SURPRISE';

    // Top occasion pill
    ctx.fillStyle = '#FFE4EC';
    drawRoundedRect(ctx, (W - 380) / 2, 105, 380, 52, 26);
    ctx.fill();
    ctx.fillStyle = '#C2185B';
    ctx.font = '700 22px Outfit, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(pillText, W / 2, 132);

    // Title
    ctx.fillStyle = '#1A1A2E';
    ctx.font = '700 50px Georgia, serif';
    const cleanName = (recipientName || '').trim();
    const heading = cleanName ? `For ${cleanName.slice(0, 18)}` : 'Scan To Unwrap';
    ctx.fillText(heading, W / 2, 222);

    ctx.fillStyle = '#6B5B6E';
    ctx.font = '500 24px Outfit, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText('Someone handcrafted a private gift link for you', W / 2, 275);

    // White QR Card Box with quiet zone
    const boxSize = 540;
    const boxX = (W - boxSize) / 2;
    const boxY = 335;
    ctx.save();
    ctx.shadowColor = 'rgba(194, 24, 91, 0.16)';
    ctx.shadowBlur = 32;
    ctx.shadowOffsetY = 12;
    ctx.fillStyle = '#FFFFFF';
    drawRoundedRect(ctx, boxX, boxY, boxSize, boxSize, 32);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = '#F7D4E0';
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, boxX, boxY, boxSize, boxSize, 32);
    ctx.stroke();

    // Draw QR modules with generous quiet zone
    const modules = grid.length;
    const quiet = 4;
    const cell = (boxSize - 64) / (modules + quiet * 2);
    const startX = boxX + 32 + quiet * cell;
    const startY = boxY + 32 + quiet * cell;
    ctx.fillStyle = '#1A1A2E';
    for (let r = 0; r < modules; r++) {
      for (let c = 0; c < modules; c++) {
        if (grid[r][c]) {
          ctx.fillRect(
            Math.floor(startX + c * cell),
            Math.floor(startY + r * cell),
            Math.ceil(cell),
            Math.ceil(cell)
          );
        }
      }
    }

    // Instructions below QR
    ctx.fillStyle = '#E23B67';
    ctx.font = '700 28px Outfit, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText('Open Phone Camera & Scan', W / 2, 945);

    ctx.fillStyle = '#4A4A6A';
    ctx.font = '600 21px Outfit, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    const shortDisplay = targetUrl.replace(/^https?:\/\//, '');
    ctx.fillText(shortDisplay, W / 2, 995);

    // Cut / Keepsake note
    ctx.fillStyle = '#8A8AA3';
    ctx.font = '500 19px Outfit, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText('Print & tuck inside a gift box, bouquet, or chocolate bar', W / 2, 1055);

    // Bottom Brand Footer
    ctx.strokeStyle = 'rgba(226, 59, 103, 0.18)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(220, 1118);
    ctx.lineTo(W - 220, 1118);
    ctx.stroke();

    const bx = (W / 2) - 115;
    const by = 1146;
    ctx.fillStyle = '#18181B';
    drawRoundedRect(ctx, bx, by, 38, 38, 10);
    ctx.fill();
    // Exact 0.5x scaled Icon 4A ribbon mark
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(bx + 13, by + 24);
    ctx.bezierCurveTo(bx + 10, by + 20, bx + 10, by + 14, bx + 16, by + 12);
    ctx.bezierCurveTo(bx + 22, by + 10, bx + 27, by + 14, bx + 24, by + 19);
    ctx.bezierCurveTo(bx + 21, by + 24, bx + 14, by + 23, bx + 13, by + 18);
    ctx.bezierCurveTo(bx + 12, by + 13, bx + 20, by + 11, bx + 25, by + 14);
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#1A1A2E';
    ctx.font = '700 24px Outfit, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText('cherishly.in', (W / 2) - 66, 1166);

    return canvas.toDataURL('image/png');
  }

  function openQrCardModal(targetUrl, category, recipientName) {
    const dataUrl = renderQrCardDataUrl(targetUrl, category, recipientName);
    let modal = document.getElementById('om-qr-card-modal');
    if (modal) modal.remove();

    modal = document.createElement('div');
    modal.id = 'om-qr-card-modal';
    modal.className = 'om-qr-backdrop';
    modal.innerHTML = `
      <div class="om-qr-box">
        <div class="om-qr-head">
          <h3>🖨️ Your Printable QR Gift Card</h3>
          <button type="button" class="om-qr-close" id="om-qr-close" aria-label="Close">&times;</button>
        </div>
        <img src="${dataUrl}" alt="Printable Cherishly QR Gift Card" class="om-qr-preview-img" />
        <div class="om-qr-actions">
          <a href="${dataUrl}" download="Cherishly-QR-Gift-Card.png" class="om-qr-dl" id="om-qr-dl-btn">⬇️ Save Card</a>
          <button type="button" class="om-qr-print" id="om-qr-print-btn">🖨️ Print Card</button>
        </div>
        <p class="om-qr-tip">Tip: Save to your phone or print &amp; slip it inside a gift box, bouquet, or chocolate!</p>
      </div>
    `;
    document.body.appendChild(modal);

    const closeModal = () => modal.remove();
    modal.querySelector('#om-qr-close').addEventListener('click', closeModal);
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });

    modal.querySelector('#om-qr-dl-btn').addEventListener('click', () => {
      showToast('📥 Downloading QR Gift Card...');
    });

    modal.querySelector('#om-qr-print-btn').addEventListener('click', () => {
      const pw = window.open('', '_blank');
      if (pw) {
        pw.document.write('<!DOCTYPE html><html><head><title>Cherishly QR Gift Card</title><style>body{margin:0;display:flex;align-items:center;justify-content:center;min-height:100vh;background:#fff;}img{max-width:460px;width:90%;height:auto;border-radius:12px;}</style></head><body><img src="' + dataUrl + '" onload="setTimeout(function(){window.print();},200)"/></body></html>');
        pw.document.close();
      } else {
        window.print();
      }
    });

    // Trigger instant auto-download on desktop/Android cleanly
    try {
      const autoA = document.createElement('a');
      autoA.href = dataUrl;
      autoA.download = 'Cherishly-QR-Gift-Card.png';
      document.body.appendChild(autoA);
      autoA.click();
      autoA.remove();
    } catch (e) {}
  }
  // ============================================================
  // SECURE ENCRYPTED ADMIN AUTHENTICATION (Single-Session Only)
  // ============================================================
  const ADMIN_SESSION_KEY = 'cherishly_sec_admin_auth';
  const VALID_DIGESTS = [
    'b9f619ef9cb17b740687933d1f2769c350a614a8def7f315a5eb601322ef13f0', // admin:Cherishly@Admin2026!
    '0e11e01baca8d5d59476d4d5f77cd1cb95848175863a4b70bad86c3be7548a07'  // cherishly:Cherishly@Admin2026!
  ];

  async function sha256Hex(msg) {
    if (window.crypto && window.crypto.subtle) {
      const data = new TextEncoder().encode(msg);
      const hashBuffer = await crypto.subtle.digest('SHA-256', data);
      return Array.from(new Uint8Array(hashBuffer)).map(b => b.toString(16).padStart(2, '0')).join('');
    }
    let hash = 0;
    for (let i = 0; i < msg.length; i++) {
      hash = ((hash << 5) - hash) + msg.charCodeAt(i);
      hash |= 0;
    }
    return String(hash);
  }

  function isAdmin() {
    try {
      return sessionStorage.getItem(ADMIN_SESSION_KEY) === 'authenticated';
    } catch (e) {
      return false;
    }
  }

  function logoutAdmin() {
    try {
      sessionStorage.removeItem(ADMIN_SESSION_KEY);
      showToast('Admin logged out.');
      refreshAdminUI();
    } catch (e) {}
  }

  // Intercept Razorpay to support instantaneous bypass only when authenticated
  function wrapRazorpay() {
    if (window._rzpWrapped) return;
    if (typeof window.Razorpay !== 'function') {
      setTimeout(wrapRazorpay, 200);
      return;
    }
    window._rzpWrapped = true;
    const OriginalRazorpay = window.Razorpay;

    window.Razorpay = function (options) {
      const category = detectCategory();
      // Mark session as generated & fire Purchase on genuine payment
      if (options && typeof options.handler === 'function') {
        const origHandler = options.handler;
        options.handler = function(res) {
          sessionStorage.setItem('cherishly_just_generated', '1');
          const pid = res && res.razorpay_payment_id ? String(res.razorpay_payment_id) : ('ch_' + Date.now());
          const isRealCustomer = !isAdmin() && !pid.startsWith('pay_adm_');
          if (isRealCustomer && !sessionStorage.getItem('ch_tracked_pid_' + pid)) {
            sessionStorage.setItem('ch_tracked_pid_' + pid, '1');
            trackGrowthEvent('Purchase', {
              _eventID: pid,
              value: 49.00,
              currency: 'INR',
              content_name: category,
              content_type: 'product',
              contents: [{ id: category, quantity: 1 }]
            }, 'purchase', {
              transaction_id: pid,
              value: 49.00,
              currency: 'INR',
              items: [{ item_id: category, item_name: category, price: 49.00, quantity: 1 }]
            });
          }
          origHandler(res);
        };
      }

      const instance = new OriginalRazorpay(options);
      const originalOpen = instance.open.bind(instance);

      instance.open = function () {
        if (isAdmin()) {
          console.log('[Cherishly Admin] Authorized session: link generated.');
          sessionStorage.setItem('cherishly_just_generated', '1');
          showToast('⚡ Generating admin test link...');
          if (options && typeof options.handler === 'function') {
            setTimeout(() => {
              options.handler({
                razorpay_payment_id: 'pay_adm_' + Date.now(),
                razorpay_order_id: options.order_id || ('order_adm_' + Date.now()),
                razorpay_signature: 'sig_adm_authorized'
              });
            }, 300);
            return;
          }
        }
        if (!window._chTrackedCheckoutOpen) {
          window._chTrackedCheckoutOpen = true;
          setTimeout(() => { window._chTrackedCheckoutOpen = false; }, 3000);
          trackGrowthEvent('InitiateCheckout', {
            content_name: category,
            content_type: 'product',
            value: 49.00,
            currency: 'INR',
            num_items: 1
          }, 'begin_checkout', {
            currency: 'INR',
            value: 49.00,
            items: [{ item_id: category, item_name: category, price: 49.00, quantity: 1 }]
          });
        }
        return originalOpen();
      };

      return instance;
    };
  }

  function refreshAdminUI() {
    const isAuthed = isAdmin();
    document.querySelectorAll('.om-admin-bypass-btn').forEach(b => {
      b.style.display = isAuthed ? 'block' : 'none';
    });
    document.querySelectorAll('.om-admin-session-bar').forEach(b => {
      b.style.display = isAuthed ? 'flex' : 'none';
    });
    document.querySelectorAll('.om-admin-trigger-wrap').forEach(b => {
      b.style.display = isAuthed ? 'none' : 'block';
    });
  }

  // Construct and display the secure Admin Gateway Modal
  function openAdminModal() {
    let modal = document.getElementById('om-admin-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'om-admin-modal';
      modal.innerHTML = `
        <div class="om-adm-backdrop" style="
          position: fixed;
          inset: 0;
          background: rgba(15, 12, 25, 0.72);
          backdrop-filter: blur(8px);
          -webkit-backdrop-filter: blur(8px);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1000000;
          padding: 16px;
          opacity: 0;
          transition: opacity 0.25s ease;
        ">
          <div class="om-adm-box" style="
            width: 100%;
            max-width: 360px;
            background: #FFFFFF;
            border-radius: 20px;
            padding: 24px;
            box-shadow: 0 24px 60px rgba(0, 0, 0, 0.35);
            font-family: 'Outfit', -apple-system, system-ui, sans-serif;
            text-align: left;
            transform: scale(0.95);
            transition: transform 0.25s ease;
          ">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;">
              <div style="display:flex;align-items:center;gap:8px;">
                <span style="display:flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:10px;background:#FFF0F3;color:#E11D48;">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                </span>
                <div>
                  <h3 style="margin:0;font-size:16px;font-weight:700;color:#181829;">Admin Gateway</h3>
                  <p style="margin:1px 0 0;font-size:11.5px;color:#8E8EA0;">Encrypted single-session access</p>
                </div>
              </div>
              <button type="button" id="om-adm-close" style="background:none;border:none;font-size:22px;color:#A0A0B2;cursor:pointer;line-height:1;padding:4px;">&times;</button>
            </div>

            <form id="om-adm-form" style="display:flex;flex-direction:column;gap:12px;margin-top:16px;">
              <div>
                <label style="display:block;font-size:12px;font-weight:600;color:#4B4B60;margin-bottom:5px;">Admin ID</label>
                <input type="text" id="om-adm-user" required autocomplete="off" placeholder="Enter Admin ID" style="
                  width: 100%;
                  box-sizing: border-box;
                  padding: 10px 14px;
                  border-radius: 12px;
                  border: 1.5px solid #E5E7EB;
                  font-size: 14px;
                  color: #1F2937;
                  background: #F9FAFB;
                  outline: none;
                  transition: border-color 0.2s;
                " />
              </div>

              <div>
                <label style="display:block;font-size:12px;font-weight:600;color:#4B4B60;margin-bottom:5px;">Password</label>
                <input type="password" id="om-adm-pwd" required autocomplete="off" placeholder="Enter Password" style="
                  width: 100%;
                  box-sizing: border-box;
                  padding: 10px 14px;
                  border-radius: 12px;
                  border: 1.5px solid #E5E7EB;
                  font-size: 14px;
                  color: #1F2937;
                  background: #F9FAFB;
                  outline: none;
                  transition: border-color 0.2s;
                " />
              </div>

              <div id="om-adm-err" style="display:none;color:#E11D48;font-size:12px;font-weight:600;background:#FFF1F2;padding:8px 12px;border-radius:8px;"></div>

              <div style="display:flex;gap:8px;margin-top:6px;">
                <button type="submit" id="om-adm-submit" style="
                  flex: 1;
                  padding: 11px;
                  border-radius: 999px;
                  border: none;
                  background: linear-gradient(135deg, #FF3366 0%, #D81B60 100%);
                  color: #FFF;
                  font-size: 13.5px;
                  font-weight: 700;
                  cursor: pointer;
                  box-shadow: 0 4px 14px rgba(225, 29, 72, 0.3);
                ">Authenticate ⚡</button>
              </div>
            </form>
          </div>
        </div>
      `;
      document.body.appendChild(modal);

      const backdrop = modal.querySelector('.om-adm-backdrop');
      const box = modal.querySelector('.om-adm-box');
      const closeBtn = modal.querySelector('#om-adm-close');
      const form = modal.querySelector('#om-adm-form');
      const userIn = modal.querySelector('#om-adm-user');
      const pwdIn = modal.querySelector('#om-adm-pwd');
      const errBox = modal.querySelector('#om-adm-err');

      function hide() {
        backdrop.style.opacity = '0';
        box.style.transform = 'scale(0.95)';
        setTimeout(() => { modal.style.display = 'none'; }, 220);
      }

      closeBtn.addEventListener('click', hide);
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) hide();
      });

      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        errBox.style.display = 'none';
        const usr = (userIn.value || '').trim().toLowerCase();
        const pwd = (pwdIn.value || '').trim();

        if (!usr || !pwd) {
          errBox.textContent = 'Please enter both ID and password.';
          errBox.style.display = 'block';
          return;
        }

        const digest = await sha256Hex(`${usr}:${pwd}`);
        if (VALID_DIGESTS.includes(digest)) {
          sessionStorage.setItem(ADMIN_SESSION_KEY, 'authenticated');
          hide();
          showToast('⚡ Admin Authenticated!');
          refreshAdminUI();
        } else {
          errBox.textContent = 'Invalid credentials. Access denied.';
          errBox.style.display = 'block';
          pwdIn.value = '';
          box.animate([
            { transform: 'translateX(-6px)' },
            { transform: 'translateX(6px)' },
            { transform: 'translateX(-4px)' },
            { transform: 'translateX(4px)' },
            { transform: 'translateX(0)' }
          ], { duration: 320 });
        }
      });
    }

    modal.style.display = 'block';
    setTimeout(() => {
      const backdrop = modal.querySelector('.om-adm-backdrop');
      const box = modal.querySelector('.om-adm-box');
      backdrop.style.opacity = '1';
      box.style.transform = 'scale(1)';
      const userIn = modal.querySelector('#om-adm-user');
      if (userIn) userIn.focus();
    }, 20);
  }

  // Inject Admin access trigger ONLY inside the checkout/unlock payment modal
  function injectAdminIntoModals() {
    const paywalls = document.querySelectorAll('[id*="unlock-modal"], [class*="unlock-modal"], [id*="paywall"]');
    paywalls.forEach(modal => {
      if (modal.querySelector('.om-admin-bypass-btn')) return;

      const payBtn = modal.querySelector('.om-pw2-pay, button[id*="pay"], [id*="pay-btn"], button[class*="pay"]');
      if (!payBtn) return;

      const container = payBtn.closest('.om-pw2-ft') || payBtn.parentNode;

      // 1. Prominent Admin Pass button (shown ONLY when authenticated)
      const bypassBtn = document.createElement('button');
      bypassBtn.type = 'button';
      bypassBtn.className = 'om-admin-bypass-btn';
      bypassBtn.innerHTML = '⚡ Admin: Generate Live Link (Free) &rarr;';
      bypassBtn.style.cssText = `
        display: ${isAdmin() ? 'block' : 'none'};
        width: 100%;
        margin-top: 10px;
        padding: 10px 14px;
        background: linear-gradient(135deg, #10B981 0%, #059669 100%);
        color: #FFF;
        border: none;
        border-radius: 999px;
        font-size: 12px;
        font-weight: 800;
        letter-spacing: 0.02em;
        cursor: pointer;
        box-shadow: 0 4px 14px rgba(16, 185, 129, 0.35);
        transition: transform 0.15s ease;
      `;

      bypassBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        sessionStorage.setItem('cherishly_just_generated', '1');
        payBtn.click();
      });

      // 2. Active admin indicator bar with Log Out
      const sessionBar = document.createElement('div');
      sessionBar.className = 'om-admin-session-bar';
      sessionBar.style.cssText = `
        display: ${isAdmin() ? 'flex' : 'none'};
        align-items: center;
        justify-content: center;
        gap: 8px;
        margin-top: 8px;
        font-size: 11px;
        color: #059669;
        font-weight: 700;
      `;
      sessionBar.innerHTML = `
        <span>● Admin Session Active</span>
        <button type="button" class="om-admin-logout-btn" style="
          background: none;
          border: none;
          color: #E11D48;
          font-size: 11px;
          font-weight: 700;
          text-decoration: underline;
          cursor: pointer;
          padding: 0;
        ">Log Out</button>
      `;

      sessionBar.querySelector('.om-admin-logout-btn').addEventListener('click', (e) => {
        e.preventDefault();
        logoutAdmin();
      });

      // 3. Subtle trigger link placed at bottom of paywall card
      const triggerWrap = document.createElement('div');
      triggerWrap.className = 'om-admin-trigger-wrap';
      triggerWrap.style.cssText = `
        display: ${isAdmin() ? 'none' : 'block'};
        text-align: center;
        margin-top: 14px;
        margin-bottom: 6px;
      `;
      triggerWrap.innerHTML = `
        <button type="button" class="om-admin-trigger-btn" style="
          background: none;
          border: none;
          color: #9E9EA7;
          font-size: 11px;
          font-weight: 600;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          gap: 4px;
          opacity: 0.75;
          padding: 4px 8px;
          border-radius: 6px;
          transition: opacity 0.2s;
        ">
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
          Admin Login
        </button>
      `;

      triggerWrap.querySelector('.om-admin-trigger-btn').addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        openAdminModal();
      });

      payBtn.parentNode.insertBefore(bypassBtn, payBtn.nextSibling);
      payBtn.parentNode.insertBefore(sessionBar, bypassBtn.nextSibling);
      container.appendChild(triggerWrap);
    });
  }

  function initRecipientViralPill() {
    if (!isRecipientMode()) return;
    if (sessionStorage.getItem('ch_viral_dismissed') === '1') return;
    if (document.getElementById('om-viral-pill')) return;

    const category = detectCategory();
    const pill = document.createElement('div');
    pill.id = 'om-viral-pill';
    pill.className = 'om-viral-pill';
    const targetHref = 'https://www.cherishly.in/?utm_source=recipient_viral&utm_medium=gift_pill&utm_campaign=' + encodeURIComponent(category);

    pill.innerHTML = `
      <a href="${targetHref}" target="_blank" rel="noopener" class="om-viral-link" id="om-viral-cta-link">
        <span>✨ Loved this? <b>Make a surprise like this &rarr;</b></span>
      </a>
      <button type="button" class="om-viral-close" id="om-viral-close" aria-label="Hide">&times;</button>
    `;
    document.body.appendChild(pill);

    pill.querySelector('#om-viral-cta-link').addEventListener('click', () => {
      trackGrowthEvent('RecipientViralClick', { from_occasion: category }, 'recipient_viral_click', { occasion: category }, true);
    });
    pill.querySelector('#om-viral-close').addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      sessionStorage.setItem('ch_viral_dismissed', '1');
      pill.classList.remove('is-visible');
      setTimeout(() => { if (pill.parentNode) pill.remove(); }, 400);
    });

    function isAnyRevealVisible() {
      const expiredVisible = Array.from(document.querySelectorAll('[id$="-expired"], [class*="-expired"]')).some(el => el.offsetParent !== null);
      if (expiredVisible) return false;
      const finaleEls = document.querySelectorAll('[id*="finale"], [id*="forgiven"], [id*="final-card"], [id*="celebration-view"], [id*="letter-paper"], [id*="letter-stage"]');
      return Array.from(finaleEls).some(el => {
        if (!el) return false;
        const st = window.getComputedStyle(el);
        return st.display !== 'none' && st.visibility !== 'hidden' && el.offsetHeight > 0;
      });
    }

    let revealed = false;
    const showPill = () => {
      if (revealed || sessionStorage.getItem('ch_viral_dismissed') === '1') return;
      const expiredVisible = Array.from(document.querySelectorAll('[id$="-expired"], [class*="-expired"]')).some(el => el.offsetParent !== null);
      if (expiredVisible) return;
      revealed = true;
      pill.classList.add('is-visible');
      clearInterval(pollTimer);
    };

    const pollTimer = setInterval(() => {
      if (isAnyRevealVisible()) showPill();
    }, 1500);

    // Fallback reveal after 11 seconds (e.g. Puzzle or users still reading)
    setTimeout(showPill, 11000);
  }
  function observeModals() {
    wrapRazorpay();
    injectAdminIntoModals();
    closeStuckModalsOnLoad();
    initRecipientViralPill();

    const modalIds = [
      'om-bday-share-modal',
      'om-gf-share-modal',
      'om-apol-share-modal',
      'om-frnd-share-modal',
      'om-anniv-share-modal',
      'om-puzz-share-modal',
      'om-surp-share-modal'
    ];

    modalIds.forEach(id => {
      const modal = document.getElementById(id);
      if (!modal) return;

      let isHandlingMutation = false;
      const observer = new MutationObserver(() => {
        if (isHandlingMutation) return;
        isHandlingMutation = true;
        try {
          const isOpen = modal.classList.contains('is-open') || modal.style.display === 'flex' || modal.style.display === 'block';
          if (isOpen) {
            // If not genuinely just generated in this session and builder page without draft, close it
            if (!window.location.search.includes('?d=') && 
                !window.location.search.includes('?wish=') && 
                !window.location.hash.includes('#draft=') && 
                !sessionStorage.getItem('cherishly_just_generated')) {
              modal.classList.remove('is-open');
              modal.style.display = 'none';
              resetStickyOrderState();
              return;
            }

          // Close all payment/unlock modals so they never show behind the share card
          closeAllUnlockModals();

          const urlEl = modal.querySelector('.om-sh2-url, [id*="share-url"], .om-share-url');
          let currentUrl = (urlEl && urlEl.textContent && !urlEl.textContent.includes('Creating') && !urlEl.textContent.includes('...'))
            ? urlEl.textContent.trim()
            : '';

          // Sanitize validity text to 14 days
          modal.querySelectorAll('*').forEach(el => {
            if (el.children.length === 0 && (el.textContent.includes('3 months') || el.textContent.includes('30 days') || el.textContent.includes('90 days'))) {
              el.textContent = el.textContent
                .replace(/3\s*months/gi, '14 days')
                .replace(/30\s*days/gi, '14 days')
                .replace(/90\s*days/gi, '14 days');
            }
          });

          const card = modal.querySelector('.om-anniv-modal-body') || modal.querySelector('.om-bday-modal-body') || modal.querySelector('[class*="modal-card"]') || modal.querySelector('.om-anniv-modal-sheet') || modal.firstElementChild;
          if (card && !card.querySelector('.om-share-suite')) {
            window.initCherishlyShareSuite(card, currentUrl);
          }
        }
        } finally {
          isHandlingMutation = false;
        }
      });

      observer.observe(modal, { attributes: true, attributeFilter: ['class', 'style'] });
    });

    // Observe paywall/unlock modals so AddToCart fires regardless of how the paywall opens
    document.querySelectorAll('[id*="unlock-modal"], [class*="unlock-modal"], [id*="paywall"]').forEach(um => {
      if (um._omAtcObs) return;
      um._omAtcObs = true;
      const uObs = new MutationObserver(() => {
        const st = window.getComputedStyle(um);
        const visible = um.classList.contains('is-open') || (st.display !== 'none' && st.visibility !== 'hidden');
        if (visible) trackAddToCartOnce();
      });
      uObs.observe(um, { attributes: true, attributeFilter: ['class', 'style'] });
    });

  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', observeModals);
  } else {
    observeModals();
  }
})();
