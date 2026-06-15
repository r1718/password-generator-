/**
 * terminal.js — Gotham Security Password Generator
 * Interactive terminal/CLI simulation panel.
 * Supports menu-driven commands mirroring the Python CLI spec.
 */

'use strict';

const terminalInput = document.getElementById('terminalInput');
const terminalBody  = document.getElementById('terminalBody');

// ── Terminal state ─────────────────────────────────────────────
const termState = {
  history: [],
  histIndex: -1,
  // Current session settings
  opts: {
    length:         16,
    upper:          true,
    lower:          true,
    digits:         true,
    symbols:        true,
    excludeSimilar: false,
    excludeChars:   '',
    passphrase:     false,
    count:          1,
  },
  savedPasswords: [],
};

// ── Command registry ──────────────────────────────────────────
const COMMANDS = {
  help:         cmdHelp,
  generate:     cmdGenerate,
  gen:          cmdGenerate,
  g:            cmdGenerate,
  set:          cmdSet,
  show:         cmdShow,
  config:       cmdShow,
  clear:        cmdClear,
  cls:          cmdClear,
  history:      cmdHistory,
  hist:         cmdHistory,
  save:         cmdSave,
  export:       cmdExport,
  strength:     cmdStrength,
  passphrase:   cmdPassphrase,
  reset:        cmdReset,
  batman:       cmdBatman,
  gotham:       cmdGotham,
  menu:         cmdMenu,
};

// ── Input handler ─────────────────────────────────────────────
terminalInput.addEventListener('keydown', e => {
  if (e.key === 'Enter') {
    const raw = terminalInput.value.trim();
    if (!raw) return;

    // Add to history
    termState.history.unshift(raw);
    termState.histIndex = -1;

    // Echo input line
    appendLine(`<span class="prompt">gotham@batcave:~$</span> <span class="cmd">${escapeHtml(raw)}</span>`);

    // Parse and execute
    const [cmd, ...args] = raw.split(/\s+/);
    executeCommand(cmd.toLowerCase(), args);

    terminalInput.value = '';
  }

  // Command history navigation
  if (e.key === 'ArrowUp') {
    e.preventDefault();
    termState.histIndex = Math.min(termState.histIndex + 1, termState.history.length - 1);
    terminalInput.value = termState.history[termState.histIndex] || '';
  }
  if (e.key === 'ArrowDown') {
    e.preventDefault();
    termState.histIndex = Math.max(termState.histIndex - 1, -1);
    terminalInput.value = termState.histIndex >= 0 ? termState.history[termState.histIndex] : '';
  }
});

function executeCommand(cmd, args) {
  if (COMMANDS[cmd]) {
    COMMANDS[cmd](args);
  } else if (cmd === '') {
    // do nothing
  } else {
    appendLine(`<span class="error-line">Command not found: ${escapeHtml(cmd)}. Type <span class="highlight-text">help</span> for commands.</span>`);
  }
  scrollBottom();
}

// ── Commands ───────────────────────────────────────────────────

function cmdMenu() {
  appendLines([
    '<span class="highlight-text">╔══════════════════════════════════════════╗</span>',
    '<span class="highlight-text">║   🦇  GOTHAM SECURITY — MAIN MENU  🦇   ║</span>',
    '<span class="highlight-text">╚══════════════════════════════════════════╝</span>',
    '  <span class="highlight-text">1.</span> generate       — Generate password(s)',
    '  <span class="highlight-text">2.</span> set            — Configure settings',
    '  <span class="highlight-text">3.</span> show           — Show current config',
    '  <span class="highlight-text">4.</span> strength &lt;pw&gt;  — Check password strength',
    '  <span class="highlight-text">5.</span> history        — Show session history',
    '  <span class="highlight-text">6.</span> save           — Save to file (download)',
    '  <span class="highlight-text">7.</span> reset          — Reset to defaults',
    '  <span class="highlight-text">8.</span> help           — Full help',
    '  <span class="highlight-text">9.</span> clear          — Clear terminal',
    '',
  ]);
}

function cmdHelp() {
  appendLines([
    '<span class="highlight-text">GOTHAM SECURITY — Command Reference</span>',
    '<span class="dim">──────────────────────────────────────────────────────</span>',
    '<span class="highlight-text">generate</span> [count]              Generate password(s)',
    '<span class="highlight-text">set</span> length &lt;n&gt;                 Set password length',
    '<span class="highlight-text">set</span> upper|lower|digits|symbols on|off',
    '<span class="highlight-text">set</span> exclude &lt;chars&gt;            Exclude characters',
    '<span class="highlight-text">set</span> similar on|off            Exclude similar chars (O,0,l,I)',
    '<span class="highlight-text">set</span> passphrase on|off         Toggle passphrase mode',
    '<span class="highlight-text">set</span> count &lt;n&gt;                  How many to generate',
    '<span class="highlight-text">show</span>                          Show current settings',
    '<span class="highlight-text">strength</span> &lt;password&gt;           Analyse a password',
    '<span class="highlight-text">history</span>                       Show session history',
    '<span class="highlight-text">save</span>                          Download passwords as TXT',
    '<span class="highlight-text">reset</span>                         Reset settings to defaults',
    '<span class="highlight-text">menu</span>                          Show main menu',
    '<span class="highlight-text">batman</span>                        🦇',
    '<span class="highlight-text">clear</span>                         Clear screen',
    '',
    '<span class="dim">Examples:</span>',
    '  generate 5',
    '  set length 24',
    '  set symbols off',
    '  set exclude "O0lI1"',
    '  strength "myP@ss123"',
    '',
  ]);
}

function cmdGenerate(args) {
  const count = parseInt(args[0]) || termState.opts.count;

  if (!termState.opts.upper && !termState.opts.lower &&
      !termState.opts.digits && !termState.opts.symbols &&
      !termState.opts.passphrase) {
    appendLine('<span class="error-line">⚠  Enable at least one character type. Use: set upper on</span>');
    return;
  }

  appendLine(`Generating <span class="highlight-text">${count}</span> password${count > 1 ? 's' : ''} (length: <span class="highlight-text">${termState.opts.length}</span>)...`);
  appendLine('<span class="dim">──────────────────────────────────────────</span>');

  const generated = [];
  for (let i = 0; i < count; i++) {
    try {
      const pw = termState.opts.passphrase
        ? window.GothamGen.generatePassphrase(termState.opts)
        : window.GothamGen.generatePassword(termState.opts);

      const entropy  = window.GothamGen.calcEntropy(pw);
      const strength = window.GothamGen.assessStrength(pw);
      const color    = strengthColor(strength.className);

      appendLine(`  <span class="highlight-text">${i + 1}.</span> <span style="color:${color};font-family:var(--font-mono)">${escapeHtml(pw)}</span>`);
      appendLine(`     <span class="dim">Entropy: ${entropy} bits &nbsp;|&nbsp; Strength: <span style="color:${color}">${strength.label}</span></span>`);

      generated.push(pw);
      termState.savedPasswords.push(pw);
    } catch (err) {
      appendLine(`<span class="error-line">Error: ${err.message}</span>`);
    }
  }

  appendLine('<span class="dim">──────────────────────────────────────────</span>');
  appendLine(`<span class="success-line">✓ Done. Type <span class="highlight-text">save</span> to download.</span>`);
  appendLine('');
}

function cmdSet(args) {
  const [key, value] = args;
  if (!key) { cmdShow(); return; }

  const boolVal = value === 'on' || value === 'true' || value === '1' || value === 'yes';

  switch (key) {
    case 'length': {
      const n = parseInt(value);
      if (isNaN(n) || n < 4 || n > 128) {
        appendLine('<span class="error-line">Length must be between 4 and 128.</span>');
      } else {
        termState.opts.length = n;
        appendLine(`<span class="success-line">✓ Length set to ${n}</span>`);
        // Sync GUI slider
        document.getElementById('lengthRange').value = n;
        document.getElementById('lengthDisplay').textContent = n;
      }
      break;
    }
    case 'upper':
      termState.opts.upper = boolVal;
      appendLine(`<span class="success-line">✓ Uppercase: ${boolVal ? 'ON' : 'OFF'}</span>`);
      document.getElementById('chkUpper').checked = boolVal;
      break;
    case 'lower':
      termState.opts.lower = boolVal;
      appendLine(`<span class="success-line">✓ Lowercase: ${boolVal ? 'ON' : 'OFF'}</span>`);
      document.getElementById('chkLower').checked = boolVal;
      break;
    case 'digits':
    case 'numbers':
      termState.opts.digits = boolVal;
      appendLine(`<span class="success-line">✓ Digits: ${boolVal ? 'ON' : 'OFF'}</span>`);
      document.getElementById('chkDigits').checked = boolVal;
      break;
    case 'symbols':
    case 'special':
      termState.opts.symbols = boolVal;
      appendLine(`<span class="success-line">✓ Symbols: ${boolVal ? 'ON' : 'OFF'}</span>`);
      document.getElementById('chkSymbols').checked = boolVal;
      break;
    case 'similar':
      termState.opts.excludeSimilar = boolVal;
      appendLine(`<span class="success-line">✓ Exclude similar chars: ${boolVal ? 'ON' : 'OFF'}</span>`);
      break;
    case 'passphrase':
      termState.opts.passphrase = boolVal;
      appendLine(`<span class="success-line">✓ Passphrase mode: ${boolVal ? 'ON' : 'OFF'}</span>`);
      break;
    case 'exclude': {
      const excl = args.slice(1).join(' ').replace(/^["']|["']$/g, '');
      termState.opts.excludeChars = excl;
      appendLine(`<span class="success-line">✓ Excluded chars: "${escapeHtml(excl)}"</span>`);
      break;
    }
    case 'count': {
      const n = parseInt(value);
      if (isNaN(n) || n < 1 || n > 50) {
        appendLine('<span class="error-line">Count must be between 1 and 50.</span>');
      } else {
        termState.opts.count = n;
        appendLine(`<span class="success-line">✓ Count set to ${n}</span>`);
      }
      break;
    }
    default:
      appendLine(`<span class="error-line">Unknown setting: ${escapeHtml(key)}. Try: length, upper, lower, digits, symbols, exclude, similar, passphrase, count</span>`);
  }
  appendLine('');
}

function cmdShow() {
  const o = termState.opts;
  appendLines([
    '<span class="highlight-text">Current Configuration:</span>',
    '<span class="dim">──────────────────────────────────</span>',
    `  Length        : <span class="highlight-text">${o.length}</span>`,
    `  Uppercase     : <span style="color:${o.upper   ? 'var(--green)' : 'var(--red)'}">${o.upper   ? 'ON' : 'OFF'}</span>`,
    `  Lowercase     : <span style="color:${o.lower   ? 'var(--green)' : 'var(--red)'}">${o.lower   ? 'ON' : 'OFF'}</span>`,
    `  Digits        : <span style="color:${o.digits  ? 'var(--green)' : 'var(--red)'}">${o.digits  ? 'ON' : 'OFF'}</span>`,
    `  Symbols       : <span style="color:${o.symbols ? 'var(--green)' : 'var(--red)'}">${o.symbols ? 'ON' : 'OFF'}</span>`,
    `  Exclude Similar: <span style="color:${o.excludeSimilar ? 'var(--green)' : 'var(--red)'}">${o.excludeSimilar ? 'ON' : 'OFF'}</span>`,
    `  Passphrase    : <span style="color:${o.passphrase ? 'var(--green)' : 'var(--red)'}">${o.passphrase ? 'ON' : 'OFF'}</span>`,
    `  Custom Exclude: <span class="highlight-text">"${escapeHtml(o.excludeChars) || 'none'}"</span>`,
    `  Count         : <span class="highlight-text">${o.count}</span>`,
    '',
  ]);
}

function cmdStrength(args) {
  const pw = args.join(' ').replace(/^["']|["']$/g, '');
  if (!pw) {
    appendLine('<span class="error-line">Usage: strength &lt;password&gt;</span>');
    return;
  }
  const entropy  = window.GothamGen.calcEntropy(pw);
  const strength = window.GothamGen.assessStrength(pw);
  const color    = strengthColor(strength.className);

  appendLines([
    `  Password : <span class="highlight-text" style="font-family:var(--font-mono)">${escapeHtml(pw)}</span>`,
    `  Length   : <span class="highlight-text">${pw.length}</span>`,
    `  Entropy  : <span class="highlight-text">~${entropy} bits</span>`,
    `  Strength : <span style="color:${color};font-weight:700">${strength.label}</span>`,
    `  Has Upper: <span style="color:${/[A-Z]/.test(pw)?'var(--green)':'var(--red)'}">${/[A-Z]/.test(pw)?'Yes':'No'}</span>`,
    `  Has Lower: <span style="color:${/[a-z]/.test(pw)?'var(--green)':'var(--red)'}">${/[a-z]/.test(pw)?'Yes':'No'}</span>`,
    `  Has Digit: <span style="color:${/[0-9]/.test(pw)?'var(--green)':'var(--red)'}">${/[0-9]/.test(pw)?'Yes':'No'}</span>`,
    `  Has Symbol: <span style="color:${/[^A-Za-z0-9]/.test(pw)?'var(--green)':'var(--red)'}">${/[^A-Za-z0-9]/.test(pw)?'Yes':'No'}</span>`,
    '',
  ]);
}

function cmdHistory() {
  if (!termState.savedPasswords.length) {
    appendLine('<span class="dim">No passwords generated this session yet.</span>');
    appendLine('');
    return;
  }
  appendLine(`<span class="highlight-text">Session History (${termState.savedPasswords.length} passwords):</span>`);
  appendLine('<span class="dim">──────────────────────────────────</span>');
  termState.savedPasswords.forEach((pw, i) => {
    const s = window.GothamGen.assessStrength(pw);
    const color = strengthColor(s.className);
    appendLine(`  <span class="dim">${String(i+1).padStart(2,'0')}.</span> <span style="color:${color};font-family:var(--font-mono)">${escapeHtml(pw)}</span>`);
  });
  appendLine('');
}

function cmdSave() {
  if (!termState.savedPasswords.length) {
    appendLine('<span class="error-line">No passwords to save. Run generate first.</span>');
    appendLine('');
    return;
  }
  const content = '# Gotham Security — Generated Passwords\n' +
    '# Generated: ' + new Date().toLocaleString() + '\n\n' +
    termState.savedPasswords.join('\n');
  const blob = new Blob([content], { type: 'text/plain' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = 'gotham_passwords.txt';
  a.click();
  URL.revokeObjectURL(url);
  appendLine(`<span class="success-line">✓ Saved ${termState.savedPasswords.length} passwords to gotham_passwords.txt</span>`);
  appendLine('');
}

function cmdExport(args) {
  cmdSave(args);
}

function cmdClear() {
  terminalBody.innerHTML = '';
  appendLine('<span class="dim">Terminal cleared. Type <span class="highlight-text">help</span> for commands.</span>');
  appendLine('');
}

function cmdReset() {
  termState.opts = {
    length: 16, upper: true, lower: true,
    digits: true, symbols: true,
    excludeSimilar: false, excludeChars: '',
    passphrase: false, count: 1,
  };
  appendLine('<span class="success-line">✓ Settings reset to defaults.</span>');
  appendLine('');
  // Sync GUI
  document.getElementById('lengthRange').value  = 16;
  document.getElementById('lengthDisplay').textContent = 16;
  ['chkUpper','chkLower','chkDigits','chkSymbols'].forEach(id => document.getElementById(id).checked = true);
  document.getElementById('chkExcludeSimilar').checked = false;
  document.getElementById('chkPassphrase').checked = false;
  document.getElementById('excludeInput').value = '';
}

function cmdPassphrase(args) {
  const on = !args[0] || args[0] === 'on';
  termState.opts.passphrase = on;
  appendLine(`<span class="success-line">✓ Passphrase mode: ${on ? 'ON' : 'OFF'}</span>`);
  appendLine('');
}

function cmdBatman() {
  appendLines([
    '<span style="color:var(--gold)">',
    '     /\\/\\   /\\   /\\   /\\   /\\',
    '    (    \\ /  \\ /  \\ /  \\ /  )',
    '     \\    V    V    V    V    /',
    '      \\_____________________ /',
    '       |  🦇  BATMAN  🦇   |',
    '        \\___________________/',
    '    "I am the night. I am vengeance."',
    '</span>',
    '',
  ]);
}

function cmdGotham() {
  appendLines([
    '<span style="color:var(--gold)">Welcome to Gotham, Detective.</span>',
    '<span class="dim">The city never sleeps — neither does its security.</span>',
    '<span class="dim">Type <span class="highlight-text">menu</span> to begin.</span>',
    '',
  ]);
}

// ── Helpers ────────────────────────────────────────────────────
function appendLine(html) {
  const div = document.createElement('div');
  div.className = 'terminal-line output';
  div.innerHTML = html;
  terminalBody.appendChild(div);
}

function appendLines(lines) {
  lines.forEach(l => appendLine(l));
}

function scrollBottom() {
  terminalBody.scrollTop = terminalBody.scrollHeight;
}

function strengthColor(className) {
  const map = {
    'strength-weak':        'var(--red)',
    'strength-fair':        'var(--orange)',
    'strength-medium':      '#e9c46a',
    'strength-strong':      'var(--green)',
    'strength-very-strong': 'var(--gold)',
  };
  return map[className] || 'var(--text-primary)';
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// ── Boot message ───────────────────────────────────────────────
(function boot() {
  appendLines([
    '<span style="color:var(--gold)">  ██████╗  █████╗ ████████╗███╗   ███╗ █████╗ ███╗   ██╗</span>',
    '<span style="color:var(--gold)">  ██╔══██╗██╔══██╗╚══██╔══╝████╗ ████║██╔══██╗████╗  ██║</span>',
    '<span style="color:var(--gold)">  ██████╔╝███████║   ██║   ██╔████╔██║███████║██╔██╗ ██║</span>',
    '<span style="color:var(--gold)">  ██╔══██╗██╔══██║   ██║   ██║╚██╔╝██║██╔══██║██║╚██╗██║</span>',
    '<span style="color:var(--gold)">  ██████╔╝██║  ██║   ██║   ██║ ╚═╝ ██║██║  ██║██║ ╚████║</span>',
    '<span style="color:var(--gold)">  ╚═════╝ ╚═╝  ╚═╝   ╚═╝   ╚═╝     ╚═╝╚═╝  ╚═╝╚═╝  ╚═══╝</span>',
    '<span class="dim">            Gotham Security — Password Generator v2.0</span>',
    '<span class="dim">            Cryptographically Secure | Web Crypto API</span>',
    '<span class="dim">────────────────────────────────────────────────────────</span>',
    'Type <span class="highlight-text">menu</span> for options or <span class="highlight-text">generate</span> to create a password.',
    '',
  ]);
})();
