// ==UserScript==
// @name         Gmail תגובה מהירה
// @namespace    store-gmail-quick-reply
// @version      1.2
// @description  כפתורי תגובה מהירה ב-Gmail
// @match        https://mail.google.com/*
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_addStyle
// @run-at       document-idle
// @homepageURL  https://github.com/6274703-cmyk/gmail-quick-reply
// @updateURL    https://raw.githubusercontent.com/6274703-cmyk/gmail-quick-reply/main/gmail-quick-reply.user.js
// @downloadURL  https://raw.githubusercontent.com/6274703-cmyk/gmail-quick-reply/main/gmail-quick-reply.user.js
// ==/UserScript==

(() => {
  'use strict';

  const DEFAULT_REPLIES = [
    "העבודה שהזמנתם מוכנה",
    "הזמנתך בטיפול",
    "מוכן בשוק",
    "מוכן ותלוי על הדלת",
    "לא צורף קובץ"
  ];

  const INJECTED_ATTR = 'data-qr-injected';
  const FONT_SIZE_KEY = 'qrFontSize';
  const REPLIES_KEY = 'qrReplies';
  const DEFAULT_FONT_SIZE = 13; // px

  GM_addStyle(`
    .qr-bar {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      padding: 10px 16px;
      direction: rtl;
      border: 2px solid #e0e0e0;
      border-radius: 100px;
      background: #f1f3f4;
      margin-top: 12px;
      width: fit-content;
      margin-right: auto;
      margin-left: 0;
    }
    .qr-btn {
      display: inline-flex;
      align-items: center;
      padding: 8px 18px;
      border: 2px solid #1a73e8;
      border-radius: 20px;
      background: #fff;
      color: #1a73e8;
      font-family: 'Google Sans', Arial, sans-serif;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      transition: background 0.15s, color 0.15s, transform 0.1s;
      white-space: nowrap;
      outline: none;
      user-select: none;
      min-height: 36px;
    }
    .qr-btn:hover {
      background: #e8f0fe;
      border-color: #1557b0;
      color: #1557b0;
    }
    .qr-btn:active { transform: scale(0.96); }
    .qr-btn:disabled { opacity: 0.5; cursor: not-allowed; }
    .qr-settings-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 36px;
      height: 36px;
      border: 2px solid #ccc;
      border-radius: 50%;
      background: #fff;
      color: #5f6368;
      cursor: pointer;
      font-size: 16px;
      padding: 0;
    }
    .qr-settings-btn:hover { background: #f1f3f4; }

    /* חלון ההגדרות */
    .qr-overlay {
      position: fixed;
      inset: 0;
      background: rgba(0,0,0,0.35);
      z-index: 2147483000;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .qr-dialog {
      direction: rtl;
      background: #fff;
      border-radius: 16px;
      box-shadow: 0 8px 32px rgba(0,0,0,0.25);
      width: 460px;
      max-width: 92vw;
      max-height: 85vh;
      display: flex;
      flex-direction: column;
      font-family: 'Google Sans', Arial, sans-serif;
      color: #202124;
    }
    .qr-dialog h2 {
      margin: 0;
      padding: 18px 22px 10px;
      font-size: 18px;
      font-weight: 600;
    }
    .qr-dialog-body {
      padding: 6px 22px 10px;
      overflow-y: auto;
    }
    .qr-section-title {
      font-size: 13px;
      font-weight: 600;
      color: #5f6368;
      margin: 10px 0 8px;
    }
    .qr-row {
      display: flex;
      align-items: center;
      gap: 6px;
      margin-bottom: 8px;
    }
    .qr-row input[type="text"] {
      flex: 1;
      padding: 8px 10px;
      border: 1px solid #dadce0;
      border-radius: 8px;
      font-size: 14px;
      font-family: inherit;
      direction: rtl;
    }
    .qr-row input[type="text"]:focus {
      outline: none;
      border-color: #1a73e8;
    }
    .qr-icon-btn {
      width: 32px;
      height: 32px;
      border: 1px solid #dadce0;
      border-radius: 8px;
      background: #fff;
      cursor: pointer;
      font-size: 14px;
      padding: 0;
      color: #5f6368;
    }
    .qr-icon-btn:hover { background: #f1f3f4; }
    .qr-icon-btn:disabled { opacity: 0.35; cursor: default; }
    .qr-del-btn { color: #d93025; }
    .qr-add-btn {
      margin-top: 4px;
      padding: 7px 14px;
      border: 1px dashed #1a73e8;
      border-radius: 8px;
      background: #fff;
      color: #1a73e8;
      cursor: pointer;
      font-size: 14px;
      font-family: inherit;
    }
    .qr-add-btn:hover { background: #e8f0fe; }
    .qr-font-row {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 14px;
    }
    .qr-font-row input {
      width: 70px;
      padding: 6px 8px;
      border: 1px solid #dadce0;
      border-radius: 8px;
      font-size: 14px;
    }
    .qr-dialog-footer {
      display: flex;
      gap: 8px;
      justify-content: space-between;
      padding: 12px 22px 18px;
      border-top: 1px solid #eee;
    }
    .qr-footer-main { display: flex; gap: 8px; }
    .qr-primary, .qr-secondary, .qr-link-btn {
      padding: 8px 18px;
      border-radius: 18px;
      font-size: 14px;
      font-family: inherit;
      cursor: pointer;
    }
    .qr-primary { background: #1a73e8; color: #fff; border: none; }
    .qr-primary:hover { background: #1557b0; }
    .qr-secondary { background: #fff; color: #1a73e8; border: 1px solid #dadce0; }
    .qr-secondary:hover { background: #f1f3f4; }
    .qr-link-btn { background: none; border: none; color: #5f6368; padding: 8px 4px; }
    .qr-link-btn:hover { text-decoration: underline; }
    .qr-empty { color: #5f6368; font-size: 13px; margin: 4px 0 8px; }
  `);

  let fontSize = GM_getValue(FONT_SIZE_KEY, DEFAULT_FONT_SIZE);
  let replies = loadReplies();

  function loadReplies() {
    const saved = GM_getValue(REPLIES_KEY, null);
    if (Array.isArray(saved)) return saved.filter(t => typeof t === 'string');
    return DEFAULT_REPLIES.slice();
  }

  function escapeHtml(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function sendQuickReply(amrDiv, text) {
    const replyBtn = amrDiv.querySelector('.ams.bkH');
    if (!replyBtn) return;

    replyBtn.click();

    let attempts = 0;
    const interval = setInterval(() => {
      attempts++;
      if (attempts > 40) { clearInterval(interval); return; }

      let targetEditor = null;
      document.querySelectorAll('[contenteditable="true"]').forEach(ed => {
        if (ed.offsetParent !== null && ed.isContentEditable && !targetEditor) {
          targetEditor = ed;
        }
      });

      if (targetEditor) {
        clearInterval(interval);

        targetEditor.focus();

        // הצבת הסמן בתחילת חלון התגובה, בלי למחוק את מה שכבר כתוב בו
        const range = document.createRange();
        range.selectNodeContents(targetEditor);
        range.collapse(true);
        const sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);

        const hasContent = targetEditor.textContent.trim() !== '';
        document.execCommand('insertHTML', false,
          `<span style="font-family:Arial,Helvetica,sans-serif;font-size:${fontSize}px">${escapeHtml(text)}</span>` +
          (hasContent ? '<br><br>' : ''));
        targetEditor.dispatchEvent(new Event('input', { bubbles: true }));

        setTimeout(() => {
          let sent = false;
          document.querySelectorAll('[data-tooltip]').forEach(btn => {
            if (!sent && btn.offsetParent !== null) {
              const tip = btn.getAttribute('data-tooltip') || '';
              if (tip.includes('שליחה')) {
                btn.click();
                sent = true;
              }
            }
          });
        }, 200);
      }
    }, 150);
  }

  // ---------- חלון ההגדרות ----------

  function openSettings() {
    if (document.querySelector('.qr-overlay')) return;

    let draft = replies.slice();

    const overlay = document.createElement('div');
    overlay.className = 'qr-overlay';

    const dialog = document.createElement('div');
    dialog.className = 'qr-dialog';
    dialog.setAttribute('dir', 'rtl');
    overlay.appendChild(dialog);

    // שלא יפעלו קיצורי מקלדת של Gmail בזמן הקלדה בחלון
    ['keydown', 'keypress', 'keyup'].forEach(type => {
      dialog.addEventListener(type, e => {
        if (type === 'keydown' && e.key === 'Escape') close();
        e.stopPropagation();
      });
    });

    const title = document.createElement('h2');
    title.textContent = 'הגדרות תגובה מהירה';
    dialog.appendChild(title);

    const body = document.createElement('div');
    body.className = 'qr-dialog-body';
    dialog.appendChild(body);

    const repliesTitle = document.createElement('div');
    repliesTitle.className = 'qr-section-title';
    repliesTitle.textContent = 'תגובות מהירות';
    body.appendChild(repliesTitle);

    const list = document.createElement('div');
    body.appendChild(list);

    const addBtn = document.createElement('button');
    addBtn.className = 'qr-add-btn';
    addBtn.textContent = '+ הוסף תגובה';
    addBtn.addEventListener('click', () => {
      draft.push('');
      renderList();
      const inputs = list.querySelectorAll('input[type="text"]');
      if (inputs.length) inputs[inputs.length - 1].focus();
    });
    body.appendChild(addBtn);

    const fontTitle = document.createElement('div');
    fontTitle.className = 'qr-section-title';
    fontTitle.textContent = 'גודל גופן להודעות שנשלחות';
    body.appendChild(fontTitle);

    const fontRow = document.createElement('div');
    fontRow.className = 'qr-font-row';
    const fontInput = document.createElement('input');
    fontInput.type = 'number';
    fontInput.min = '8';
    fontInput.max = '40';
    fontInput.value = fontSize;
    const fontLabel = document.createElement('span');
    fontLabel.textContent = 'פיקסלים';
    fontRow.appendChild(fontInput);
    fontRow.appendChild(fontLabel);
    body.appendChild(fontRow);

    function renderList() {
      list.replaceChildren();
      if (draft.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'qr-empty';
        empty.textContent = 'אין תגובות. לחץ "הוסף תגובה" כדי ליצור אחת.';
        list.appendChild(empty);
      }
      draft.forEach((text, i) => {
        const row = document.createElement('div');
        row.className = 'qr-row';

        const input = document.createElement('input');
        input.type = 'text';
        input.value = text;
        input.placeholder = 'טקסט התגובה';
        input.addEventListener('input', () => { draft[i] = input.value; });

        const up = document.createElement('button');
        up.className = 'qr-icon-btn';
        up.textContent = '▲';
        up.title = 'הזז למעלה';
        up.disabled = i === 0;
        up.addEventListener('click', () => {
          [draft[i - 1], draft[i]] = [draft[i], draft[i - 1]];
          renderList();
        });

        const down = document.createElement('button');
        down.className = 'qr-icon-btn';
        down.textContent = '▼';
        down.title = 'הזז למטה';
        down.disabled = i === draft.length - 1;
        down.addEventListener('click', () => {
          [draft[i + 1], draft[i]] = [draft[i], draft[i + 1]];
          renderList();
        });

        const del = document.createElement('button');
        del.className = 'qr-icon-btn qr-del-btn';
        del.textContent = '✕';
        del.title = 'הסר תגובה';
        del.addEventListener('click', () => {
          draft.splice(i, 1);
          renderList();
        });

        row.appendChild(input);
        row.appendChild(up);
        row.appendChild(down);
        row.appendChild(del);
        list.appendChild(row);
      });
    }
    renderList();

    const footer = document.createElement('div');
    footer.className = 'qr-dialog-footer';

    const resetBtn = document.createElement('button');
    resetBtn.className = 'qr-link-btn';
    resetBtn.textContent = 'שחזר ברירת מחדל';
    resetBtn.addEventListener('click', () => {
      draft = DEFAULT_REPLIES.slice();
      fontInput.value = DEFAULT_FONT_SIZE;
      renderList();
    });

    const main = document.createElement('div');
    main.className = 'qr-footer-main';

    const saveBtn = document.createElement('button');
    saveBtn.className = 'qr-primary';
    saveBtn.textContent = 'שמור';
    saveBtn.addEventListener('click', () => {
      replies = draft.map(t => t.trim()).filter(t => t !== '');
      GM_setValue(REPLIES_KEY, replies);

      const parsed = parseInt(fontInput.value, 10);
      if (!isNaN(parsed) && parsed > 0) {
        fontSize = parsed;
        GM_setValue(FONT_SIZE_KEY, parsed);
      }

      refreshAllBars();
      close();
    });

    const cancelBtn = document.createElement('button');
    cancelBtn.className = 'qr-secondary';
    cancelBtn.textContent = 'ביטול';
    cancelBtn.addEventListener('click', close);

    main.appendChild(saveBtn);
    main.appendChild(cancelBtn);
    footer.appendChild(main);
    footer.appendChild(resetBtn);
    dialog.appendChild(footer);

    overlay.addEventListener('mousedown', e => {
      if (e.target === overlay) close();
    });

    function close() {
      overlay.remove();
    }

    document.body.appendChild(overlay);
    const first = list.querySelector('input[type="text"]');
    if (first) first.focus();
  }

  // ---------- פס הכפתורים ----------

  function fillBar(bar, amrDiv) {
    bar.replaceChildren();

    replies.forEach(text => {
      const btn = document.createElement('button');
      btn.className = 'qr-btn';
      btn.textContent = text;

      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        btn.disabled = true;
        sendQuickReply(amrDiv, text);
        setTimeout(() => { btn.disabled = false; }, 3000);
      });

      bar.appendChild(btn);
    });

    const settingsBtn = document.createElement('button');
    settingsBtn.className = 'qr-settings-btn';
    settingsBtn.textContent = '⚙️';
    settingsBtn.title = 'הגדרות תגובה מהירה';
    settingsBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      openSettings();
    });
    bar.appendChild(settingsBtn);
  }

  function refreshAllBars() {
    document.querySelectorAll('.qr-bar').forEach(bar => {
      if (bar._qrAmr) fillBar(bar, bar._qrAmr);
    });
  }

  function injectButtons(amrDiv) {
    if (amrDiv.getAttribute(INJECTED_ATTR)) return;
    amrDiv.setAttribute(INJECTED_ATTR, '1');

    const bar = document.createElement('div');
    bar.className = 'qr-bar';
    bar.setAttribute('dir', 'rtl');
    bar._qrAmr = amrDiv;
    fillBar(bar, amrDiv);

    amrDiv.parentElement.insertBefore(bar, amrDiv.nextSibling);
  }

  function scan() {
    document.querySelectorAll('div.amr').forEach(amrDiv => {
      if (amrDiv.querySelector('.ams.bkH') && amrDiv.offsetParent !== null) {
        injectButtons(amrDiv);
      }
    });
  }

  // אם נשמרו שינויים בלשונית אחרת של Gmail - לעדכן גם כאן
  window.addEventListener('focus', () => {
    const fresh = loadReplies();
    const freshSize = GM_getValue(FONT_SIZE_KEY, DEFAULT_FONT_SIZE);
    if (JSON.stringify(fresh) !== JSON.stringify(replies) || freshSize !== fontSize) {
      replies = fresh;
      fontSize = freshSize;
      refreshAllBars();
    }
  });

  const observer = new MutationObserver(() => scan());
  observer.observe(document.body, { childList: true, subtree: true });
  scan();
})();
