/**
 * ui.js — Gotham Security Password Generator
 * UI controller: handles GUI interactions, rendering, history,
 * clipboard, export, background bats animation.
 */

'use strict';

// ── State ───────────────────────────────────────────────────
const state = {
  passwords: [],   // currently generated passwords
  history:   [],   // all-time history (session)
};

// ── DOM refs ─────────────────────────────────────────────────
const $ = id => document.getElementById(id);

const lengthRange    = $('lengthRange');
const lengthDisplay  = $('lengthDisplay');
const countInput     = $('countInput');
const countDisplay   = $('countDisplay');
const chkUpper       = $('chkUpper');
const chkLower       = $('chkLower');
const chkDigits      = $('chkDigits');
const chkSymbols     = $('chkSymbols');
const chkExclude     = $('chkExcludeSimilar');
const chkPassphrase  = $('chkPassphrase');
const excludeInput   = $('excludeInput');
const btnGenerate    = $('btnGenerate');
const btnClear       = $('btnClear');
const btnExportTxt   = $('btnExportTxt');
const btnExportCsv   = $('btnExportCsv');
const exportBtns     = $('exportBtns');
const outputArea     = $('passwordOutputArea');
const historyList    = $('historyList');
const btnClearHistory = $('btnClearHistory');
const toast          = $('toast');

// ── Sliders ──────────────────────────────────────────────────
lengthRange.addEventListener('input', () => {
  lengthDisplay.textContent = lengthRange.value;
  updateSliderFill(lengthRange);
});

countInput.addEventListener('input', () => {
  countDisplay.textContent = countInput.value;
  updateSliderFill(countInput);
});

function updateSliderFill(slider) {
  const min = +slider.min, max = +slider.max, val = +slider.value;
  const pct = ((val - min) / (max - min)) * 100;
  slider.style.background =
    `linear-gradient(to right, var(--gold) ${pct}%, var(--border) ${pct}%)`;
}

// Init slider fills
updateSliderFill(lengthRange);
updateSliderFill(countInput);

// ── Tabs ─────────────────────────────────────────────────────
document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
    btn.classList.add('active');
    $(`tab-${btn.dataset.tab}`).classList.add('active');
  });
});

// ── Generate ─────────────────────────────────────────────────
btnGenerate.addEventListener('click', generateAll);

function getOptions() {
  return {
    length:         +lengthRange.value,
    upper:          chkUpper.checked,
    lower:          chkLower.checked,
    digits:         chkDigits.checked,
    symbols:        chkSymbols.checked,
    excludeSimilar: chkExclude.checked,
    excludeChars:   excludeInput.value,
    passphrase:     chkPassphrase.checked,
    count:          +countInput.value,
  };
}

function generateAll() {
  const opts = getOptions();

  if (!opts.upper && !opts.lower && !opts.digits && !opts.symbols && !opts.passphrase) {
    showToast('⚠️ Enable at least one character type!');
    return;
  }

  state.passwords = [];
  outputArea.innerHTML = '';

  try {
    for (let i = 0; i < opts.count; i++) {
      const pw = opts.passphrase
        ? window.GothamGen.generatePassphrase(opts)
        : window.GothamGen.generatePassword(opts);

      state.passwords.push(pw);
      renderPassword(pw, i);
      addToHistory(pw);
    }

    exportBtns.style.display = state.passwords.length > 1 ? 'flex' : 'none';
    renderHistory();
    showToast(`🦇 ${opts.count} password${opts.count > 1 ? 's' : ''} generated`);

    // Bat signal flash
    flashBatSignal();

  } catch (err) {
    showToast('⚠️ ' + err.message);
  }
}

// ── Render a single password entry ───────────────────────────
function renderPassword(pw, index) {
  const entropy  = window.GothamGen.calcEntropy(pw);
  const strength = window.GothamGen.assessStrength(pw);

  const entry = document.createElement('div');
  entry.className = 'password-entry';
  entry.innerHTML = `
    <div class="password-text" id="pw-text-${index}">${escapeHtml(pw)}</div>
    <div class="password-meta">
      <div class="strength-bar-wrap ${strength.className}">
        <div class="strength-label">${strength.label}</div>
        <div class="strength-bar"><div class="strength-fill"></div></div>
      </div>
      <span class="entropy-badge">~${entropy} bits</span>
      <button class="btn-copy-pw" data-index="${index}" data-pw="${escapeAttr(pw)}">
        Copy
      </button>
    </div>
  `;
  outputArea.appendChild(entry);

  // Animate strength bar fill after render
  requestAnimationFrame(() => {
    const fill = entry.querySelector('.strength-fill');
    fill.style.width = '0%';
    setTimeout(() => { fill.style.width = ''; }, 50);
  });
}

// ── Copy single password ──────────────────────────────────────
outputArea.addEventListener('click', e => {
  const btn = e.target.closest('.btn-copy-pw');
  if (!btn) return;
  const pw = btn.dataset.pw;
  copyToClipboard(pw, () => {
    btn.textContent = 'Copied ✓';
    btn.classList.add('copied');
    setTimeout(() => {
      btn.textContent = 'Copy';
      btn.classList.remove('copied');
    }, 2000);
  });
});

// ── Clear output ─────────────────────────────────────────────
btnClear.addEventListener('click', () => {
  state.passwords = [];
  outputArea.innerHTML = '';
  exportBtns.style.display = 'none';
  showToast('Output cleared');
});

// ── History ───────────────────────────────────────────────────
function addToHistory(pw) {
  const strength = window.GothamGen.assessStrength(pw);
  state.history.unshift({
    pw,
    strength,
    time: new Date().toLocaleTimeString(),
  });
  // Cap history at 50
  if (state.history.length > 50) state.history.pop();
}

function renderHistory() {
  if (state.history.length === 0) {
    historyList.innerHTML = '<p class="empty-msg">No passwords generated yet, Dark Knight.</p>';
    return;
  }

  historyList.innerHTML = state.history.map((item, i) => `
    <div class="history-item">
      <span class="history-pw">${escapeHtml(item.pw)}</span>
      <span class="history-strength hs-${item.strength.className.replace('strength-', '')}">${item.strength.label}</span>
      <span class="history-time">${item.time}</span>
      <button class="btn-copy-pw" data-pw="${escapeAttr(item.pw)}" title="Copy">⧉</button>
    </div>
  `).join('');
}

historyList.addEventListener('click', e => {
  const btn = e.target.closest('.btn-copy-pw');
  if (!btn) return;
  copyToClipboard(btn.dataset.pw, () => showToast('🦇 Copied to clipboard'));
});

btnClearHistory.addEventListener('click', () => {
  state.history = [];
  renderHistory();
  showToast('History cleared');
});

// ── Export ────────────────────────────────────────────────────
btnExportTxt.addEventListener('click', () => {
  const content = state.passwords.join('\n');
  downloadFile('gotham_passwords.txt', content, 'text/plain');
  showToast('⬇ TXT exported');
});

btnExportCsv.addEventListener('click', () => {
  const header  = 'Index,Password,Entropy (bits),Strength\n';
  const rows    = state.passwords.map((pw, i) => {
    const e = window.GothamGen.calcEntropy(pw);
    const s = window.GothamGen.assessStrength(pw).label;
    return `${i + 1},"${pw}",${e},${s}`;
  }).join('\n');
  downloadFile('gotham_passwords.csv', header + rows, 'text/csv');
  showToast('⬇ CSV exported');
});

function downloadFile(filename, content, mime) {
  const blob = new Blob([content], { type: mime });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

// ── Clipboard ─────────────────────────────────────────────────
function copyToClipboard(text, callback) {
  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(text).then(callback).catch(() => fallbackCopy(text, callback));
  } else {
    fallbackCopy(text, callback);
  }
}

function fallbackCopy(text, callback) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.cssText = 'position:fixed;opacity:0;top:0;left:0;';
  document.body.appendChild(ta);
  ta.focus();
  ta.select();
  try { document.execCommand('copy'); callback && callback(); }
  catch { /* silent */ }
  document.body.removeChild(ta);
}

// ── Toast ──────────────────────────────────────────────────────
let toastTimer = null;
function showToast(msg) {
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2400);
}

// ── Bat Signal flash ──────────────────────────────────────────
function flashBatSignal() {
  const signal = $('batSignal');
  signal.style.opacity = '1';
  signal.style.transition = 'opacity 0.3s';
  setTimeout(() => { signal.style.opacity = ''; }, 600);
}

// ── Escape helpers ────────────────────────────────────────────
function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeAttr(str) {
  return str.replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

// ── Animated background bats ───────────────────────────────────
(function spawnBats() {
  const container = $('bgBats');
  const batSvgPath = `M10 5 C8 5, 6 7, 4 6 C2 5, 0 8, 0 11
    C2 10, 4 11, 6 13 C7 14, 8 15, 10 14
    C12 15, 13 14, 14 13 C16 11, 18 10, 20 11
    C20 8, 18 5, 16 6 C14 7, 12 5, 10 5Z`;

  function createBat() {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 20 16');
    svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    const size = 12 + Math.random() * 24;
    svg.style.cssText = `
      position:absolute;
      width:${size}px; height:${size * 0.8}px;
      top:${Math.random() * 80}%;
      left:-${size + 10}px;
      fill: #FFD700;
    `;
    svg.classList.add('bat');

    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', batSvgPath);
    svg.appendChild(path);

    const duration = 12 + Math.random() * 18;
    svg.style.animationDuration = duration + 's';
    svg.style.animationDelay    = (Math.random() * 10) + 's';

    container.appendChild(svg);

    // Remove after animation
    setTimeout(() => svg.remove(), (duration + 12) * 1000);
  }

  // Spawn initial bats
  for (let i = 0; i < 6; i++) createBat();
  // Keep spawning
  setInterval(createBat, 3000);
})();

// ── Keyboard shortcut: Enter to generate ─────────────────────
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && document.activeElement !== $('terminalInput') && document.activeElement !== excludeInput) {
    generateAll();
  }
});
