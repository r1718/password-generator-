/**
 * generator.js — Gotham Security Password Generator
 * Core cryptographic password generation engine.
 * Uses the Web Crypto API (window.crypto.getRandomValues) for
 * cryptographically secure random number generation — equivalent
 * to Python's `secrets` module.
 */

'use strict';

// ── Character sets ──────────────────────────────────────────
const CHARSET = {
  upper:   'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  lower:   'abcdefghijklmnopqrstuvwxyz',
  digits:  '0123456789',
  symbols: '!@#$%^&*()_+-=[]{}|;:,.<>?~`',
};

// Characters visually similar / commonly confused
const SIMILAR_CHARS = new Set(['O', '0', 'l', 'I', '1', '|']);

// Batman-themed passphrase word list
const PASSPHRASE_WORDS = [
  'gotham','batman','joker','alfred','robin','bane','catwoman','penguin',
  'arkham','wayne','batcave','justice','shadow','knight','dark','vigilante',
  'gordon','scarecrow','riddler','ivy','oracle','nightwing','detective','cowl',
  'gadget','utility','belt','grapple','batarang','cape','mask','signal','city',
  'crime','hero','rogue','villain','league','vengeance','silent','guardian',
  'nocturnal','steel','iron','void','abyss','cryptic','cipher','fortress',
];

/**
 * Cryptographically secure random integer in [0, max)
 * Uses Web Crypto API — never Math.random().
 * @param {number} max
 * @returns {number}
 */
function cryptoRandInt(max) {
  const array = new Uint32Array(1);
  // Rejection sampling to avoid modulo bias
  const limit = 0xFFFFFFFF - (0xFFFFFFFF % max);
  let value;
  do {
    window.crypto.getRandomValues(array);
    value = array[0];
  } while (value > limit);
  return value % max;
}

/**
 * Pick a cryptographically random element from an array or string.
 * @param {string|Array} pool
 * @returns {*}
 */
function cryptoChoice(pool) {
  return pool[cryptoRandInt(pool.length)];
}

/**
 * Cryptographic shuffle (Fisher-Yates via Web Crypto).
 * @param {Array} arr
 * @returns {Array}
 */
function cryptoShuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = cryptoRandInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Generate a single password.
 * @param {Object} options
 * @param {number}  options.length         - Password length
 * @param {boolean} options.upper          - Include uppercase
 * @param {boolean} options.lower          - Include lowercase
 * @param {boolean} options.digits         - Include digits
 * @param {boolean} options.symbols        - Include symbols
 * @param {boolean} options.excludeSimilar - Exclude O,0,l,I,1
 * @param {string}  options.excludeChars   - Additional chars to exclude
 * @returns {string}
 */
function generatePassword(options) {
  const {
    length = 16,
    upper = true,
    lower = true,
    digits = true,
    symbols = true,
    excludeSimilar = false,
    excludeChars = '',
  } = options;

  // Build exclusion set
  const excluded = new Set(excludeChars.split(''));
  if (excludeSimilar) SIMILAR_CHARS.forEach(c => excluded.add(c));

  // Filter each charset
  const filter = str => str.split('').filter(c => !excluded.has(c)).join('');

  const pools = [];
  if (upper)   pools.push(filter(CHARSET.upper));
  if (lower)   pools.push(filter(CHARSET.lower));
  if (digits)  pools.push(filter(CHARSET.digits));
  if (symbols) pools.push(filter(CHARSET.symbols));

  // Remove empty pools after filtering
  const validPools = pools.filter(p => p.length > 0);

  if (validPools.length === 0) {
    throw new Error('No characters available. Enable at least one character type.');
  }

  // Guarantee at least one character from each selected category
  const required = validPools.map(pool => cryptoChoice(pool));

  // Build full character pool
  const fullPool = validPools.join('');

  // Fill remaining slots
  const remaining = length - required.length;
  if (remaining < 0) {
    // Length too short for required — just take first `length` required chars
    return cryptoShuffle(required).slice(0, length).join('');
  }

  const extras = Array.from({ length: remaining }, () => cryptoChoice(fullPool));

  // Shuffle everything together
  return cryptoShuffle([...required, ...extras]).join('');
}

/**
 * Generate a passphrase (word-based).
 * @param {Object} options
 * @param {number} options.length - Controls number of words (4–8)
 * @returns {string}
 */
function generatePassphrase(options) {
  const wordCount = Math.max(4, Math.min(8, Math.floor(options.length / 5)));
  const words = Array.from({ length: wordCount }, () => cryptoChoice(PASSPHRASE_WORDS));

  // Add a number and symbol for strength
  const separator = cryptoChoice('-_.@#');
  const number    = cryptoRandInt(9000) + 1000;

  return words.join(separator) + separator + number;
}

/**
 * Calculate password entropy (bits).
 * Entropy = log2(poolSize ^ length) = length * log2(poolSize)
 * @param {string} password
 * @returns {number}
 */
function calcEntropy(password) {
  const chars = new Set(password.split(''));
  let poolSize = 0;
  if ([...chars].some(c => CHARSET.upper.includes(c)))   poolSize += 26;
  if ([...chars].some(c => CHARSET.lower.includes(c)))   poolSize += 26;
  if ([...chars].some(c => CHARSET.digits.includes(c)))  poolSize += 10;
  if ([...chars].some(c => CHARSET.symbols.includes(c))) poolSize += CHARSET.symbols.length;
  if (poolSize === 0) poolSize = 26;
  return Math.floor(password.length * Math.log2(poolSize));
}

/**
 * Assess password strength based on entropy and composition.
 * @param {string} password
 * @returns {{ label: string, className: string, score: number }}
 */
function assessStrength(password) {
  const entropy = calcEntropy(password);
  const len = password.length;

  let score = 0;
  if (len >= 8)  score++;
  if (len >= 12) score++;
  if (len >= 16) score++;
  if (len >= 20) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[a-z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;
  if (entropy >= 40) score++;
  if (entropy >= 60) score++;
  if (entropy >= 80) score++;

  if (score <= 3)       return { label: 'WEAK',        className: 'strength-weak',        score };
  if (score <= 5)       return { label: 'FAIR',         className: 'strength-fair',        score };
  if (score <= 7)       return { label: 'MEDIUM',       className: 'strength-medium',      score };
  if (score <= 9)       return { label: 'STRONG',       className: 'strength-strong',      score };
  return                       { label: 'VERY STRONG',  className: 'strength-very-strong', score };
}

// Export for use in other modules
window.GothamGen = {
  generatePassword,
  generatePassphrase,
  calcEntropy,
  assessStrength,
  cryptoRandInt,
};
