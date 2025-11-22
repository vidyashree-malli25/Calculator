// Improved calculator_script.js
// Features: scientific functions, DEG/RAD toggle, nice final-result styling,
// live preview that shows last valid value for expressions that end with operator,
// reset-after-equals behavior, keyboard support.

(function () {
  const exprEl = document.getElementById('expr');
  const resEl  = document.getElementById('res');
  const keys   = document.getElementById('keys');
  const sci    = document.getElementById('sci');     // scientific button container
  const degRad = document.getElementById('degRad'); // DEG/RAD button (id in your HTML)

  let expr = '';
  let resetNext = false;  // if true, next numeric input starts a new expr
  let useDegrees = true;  // DEG mode by default

  // ---------- helpers ----------
  function sanitize(s) {
    // allow digits, operators, parentheses, percent, dot and exponent operator **
    return String(s).replace(/[^0-9+\-*/%.() *]/g, '');
  }

  function evalSafe(s) {
    const safe = sanitize(s);
    // simple evaluation for calculator learning purposes
    return Function('"use strict"; return (' + safe + ')')();
  }

  function fmt(v) {
    if (!Number.isFinite(v)) return 'Error';
    // trim floating noise
    return Math.round((v + Number.EPSILON) * 1e12) / 1e12;
  }

  function getTrimmed() {
    // remove trailing operators/dots/spaces so we evaluate only the valid part
    return expr.replace(/[+\-*/%.\s]+$/g, '');
  }

  // ---------- UI update ----------
  function update() {
    exprEl.textContent = expr || '\u00A0';

    const trimmed = getTrimmed();
    if (!trimmed) {
      // if user typed something like "9*" show last numeric token (9)
      const lastNum = expr.match(/(\d+(\.\d+)?)$/);
      resEl.textContent = lastNum ? lastNum[0] : '0';
      return;
    }

    try {
      const v = evalSafe(trimmed);
      resEl.textContent = Number.isFinite(v) ? fmt(v) : '0';
    } catch (e) {
      resEl.textContent = '0';
    }
  }

  function clearFinalStyle() {
    resEl.classList.remove('result-final');
  }

  // ---------- input logic ----------
  function insert(token) {
    // remove final styling on any input
    clearFinalStyle();

    // if we just showed final result and user types a number or '.' start fresh
    if (resetNext && /[0-9.]/.test(token)) {
      expr = token;
      resetNext = false;
      update();
      return;
    }
    // if user types operator after final result just continue from result
    if (resetNext) resetNext = false;

    const last = expr.slice(-1);
    if (/[-+*/%.]/.test(token) && /[-+*/%.]/.test(last)) {
      // replace last operator with new one (keeps expression tidy)
      expr = expr.slice(0, -1) + token;
    } else {
      expr += token;
    }
    update();
  }

  // ---------- scientific helpers ----------
  function factorial(n) {
    n = Math.floor(n);
    if (n < 0) return NaN;
    if (n <= 1) return 1;
    let f = 1;
    for (let i = 2; i <= n; i++) f *= i;
    return f;
  }

  function applyUnary(fn) {
    clearFinalStyle();
    const trimmed = getTrimmed();
    if (!trimmed) return;

    try {
      const base = evalSafe(trimmed);
      let result = NaN;
      const toRad = x => useDegrees ? x * Math.PI / 180 : x;
      const fromRad = x => useDegrees ? x * 180 / Math.PI : x;

      switch (fn) {
        case 'sin':  result = Math.sin(toRad(base)); break;
        case 'cos':  result = Math.cos(toRad(base)); break;
        case 'tan':  result = Math.tan(toRad(base)); break;
        case 'sqrt': result = Math.sqrt(base); break;
        case 'inv':  result = 1 / base; break;
        case 'ln':   result = Math.log(base); break;
        case 'log10': result = Math.log10 ? Math.log10(base) : Math.log(base) / Math.LN10; break;
        case 'fact': result = factorial(base); break;
        case 'neg':  result = -base; break;
        default: return;
      }

      expr = String(fmt(result));
      update();
      resetNext = true;
      resEl.classList.add('result-final');
    } catch (e) {
      resEl.textContent = 'Error';
    }
  }

  // ---------- event handlers ----------
  // keypad main
  keys.addEventListener('click', function (e) {
    const btn = e.target.closest('button');
    if (!btn) return;
    const value = btn.getAttribute('data-value');
    const action = btn.getAttribute('data-action');

    if (value) {
      insert(value);
      return;
    }
    if (!action) return;

    if (action === 'clear') {
      expr = '';
      update();
      clearFinalStyle();
      resetNext = false;
      return;
    }
    if (action === 'back') {
      expr = expr.slice(0, -1);
      update();
      return;
    }
    if (action === '%' || action === 'percent') {
      try {
        const v = evalSafe(expr || '0');
        expr = String(v / 100);
        update();
        resetNext = true;
        resEl.classList.add('result-final');
      } catch {
        resEl.textContent = 'Error';
      }
      return;
    }
    if (action === '=') {
      try {
        const v = evalSafe(expr || '0');
        expr = String(fmt(v));
        update();
        resetNext = true;
        resEl.classList.add('result-final');
      } catch {
        resEl.textContent = 'Error';
      }
      return;
    }

    // operator
    insert(action);
  });

  // scientific panel (if present)
  if (sci) {
    sci.addEventListener('click', function (e) {
      const btn = e.target.closest('button');
      if (!btn) return;
      const sciAction = btn.getAttribute('data-sci') || btn.id;
      if (!sciAction) return;

      // constants and insertables
      if (sciAction === 'pi') { insert(String(Math.PI)); return; }
      if (sciAction === 'e')  { insert(String(Math.E)); return; }
      if (sciAction === 'pow') { insert('**'); return; } // exponent
      if (sciAction === 'degRad') {
        useDegrees = !useDegrees;
        // visual toggle, button text flips (DEG/RAD)
        btn.textContent = useDegrees ? 'DEG' : 'RAD';
        btn.classList.toggle('active', !useDegrees);
        return;
      }

      // other unary actions
      if (['sin','cos','tan','sqrt','inv','ln','log10','fact','neg'].includes(sciAction)) {
        applyUnary(sciAction);
      }
    });
  }

  // keyboard support
  window.addEventListener('keydown', function (e) {
    const k = e.key;
    if ((k >= '0' && k <= '9') || ['+','-','*','/','.','%','(',')'].includes(k)) {
      e.preventDefault();
      insert(k);
      return;
    }
    if (k === 'Enter') {
      e.preventDefault();
      try {
        const v = evalSafe(expr || '0');
        expr = String(fmt(v));
        update();
        resetNext = true;
        resEl.classList.add('result-final');
      } catch {
        resEl.textContent = 'Error';
      }
      return;
    }
    if (k === 'Backspace') {
      e.preventDefault();
      expr = expr.slice(0, -1);
      update();
      return;
    }
    if (k === 'Escape') {
      e.preventDefault();
      expr = '';
      update();
      clearFinalStyle();
      resetNext = false;
      return;
    }
  });

  // Initial render
  update();
})();
// -------------------------------------
// Dark/Light Theme Toggle
// -------------------------------------
const themeToggle = document.getElementById('themeToggle');

// Load saved theme
if (localStorage.getItem('theme') === 'dark') {
  document.documentElement.classList.add('dark');
  themeToggle.textContent = '☀️';
}

themeToggle.addEventListener('click', () => {
  document.documentElement.classList.toggle('dark');

  const isDark = document.documentElement.classList.contains('dark');
  themeToggle.textContent = isDark ? '☀️' : '🌙';
  localStorage.setItem('theme', isDark ? 'dark' : 'light');
});
// ---------- Ripple effect (small) ----------
function createRipple(e) {
  const btn = e.currentTarget;
  const circle = document.createElement('span');
  circle.classList.add('ripple');
  const d = Math.max(btn.clientWidth, btn.clientHeight);
  circle.style.width = circle.style.height = d + 'px';
  const rect = btn.getBoundingClientRect();
  circle.style.left = (e.clientX - rect.left - d/2) + 'px';
  circle.style.top  = (e.clientY - rect.top  - d/2) + 'px';
  btn.appendChild(circle);
  setTimeout(()=> circle.remove(), 600);
}
// attach to all keys + sbtns
document.querySelectorAll('button').forEach(b => {
  b.addEventListener('click', createRipple);
});
