// Prosty logger z czasem i prefiksem modułu.

const COLORS = { info: '\x1b[36m', warn: '\x1b[33m', error: '\x1b[31m', success: '\x1b[32m' };
const RESET = '\x1b[0m';

function write(level, scope, args) {
  const time = new Date().toLocaleTimeString('pl-PL', { hour12: false });
  const tag = `${COLORS[level] ?? ''}${level.toUpperCase().padEnd(7)}${RESET}`;
  const out = level === 'error' ? console.error : level === 'warn' ? console.warn : console.log;
  out(`[${time}] ${tag} [${scope}]`, ...args);
}

function createLogger(scope = 'bot') {
  return {
    info: (...a) => write('info', scope, a),
    warn: (...a) => write('warn', scope, a),
    error: (...a) => write('error', scope, a),
    success: (...a) => write('success', scope, a),
    child: (sub) => createLogger(`${scope}:${sub}`),
  };
}

module.exports = createLogger('bot');
