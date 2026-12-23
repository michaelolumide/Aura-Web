const sanitizeHtml = require('sanitize-html');

/**
 * Every field is reduced to plain text. Nothing in the current admin
 * dashboard or public site renders user-entered fields as raw HTML — all
 * of it goes through escapeHtml()/escapeCmsHtml() and is inserted as text
 * — so allowing a "rich text" tag whitelist here would just mean tags show
 * up as literal, visible text on the page instead of being disabled. This
 * keeps the security model simple: everything typed into a form field is
 * treated as data, never as markup.
 */
const PLAIN_TEXT_OPTIONS = { allowedTags: [], allowedAttributes: {} };

/**
 * sanitize-html serializes its output as an HTML fragment, so plain text
 * comes back HTML-entity-encoded (e.g. "&" -> "&amp;"). That's the right
 * format if the caller inserts it via innerHTML directly, but this app
 * escapes values again at render time (escapeHtml / textContent safety),
 * which would double-encode them. Decoding back to raw characters here
 * keeps the database holding plain text, with exactly one encoding pass
 * happening downstream at render time.
 */
const ENTITY_MAP = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'" };
function decodeEntities(str) {
  return str.replace(/&amp;|&lt;|&gt;|&quot;|&#39;/g, (m) => ENTITY_MAP[m]);
}

function cleanValue(key, value) {
  if (typeof value !== 'string') return value;
  return decodeEntities(sanitizeHtml(value, PLAIN_TEXT_OPTIONS)).trim();
}

function deepSanitize(obj) {
  if (Array.isArray(obj)) {
    return obj.map((item) => (typeof item === 'object' && item !== null ? deepSanitize(item) : item));
  }
  if (obj && typeof obj === 'object') {
    const result = {};
    for (const [key, value] of Object.entries(obj)) {
      if (value && typeof value === 'object') {
        result[key] = deepSanitize(value);
      } else {
        result[key] = cleanValue(key, value);
      }
    }
    return result;
  }
  return obj;
}

function sanitizeBody(req, res, next) {
  if (req.body && typeof req.body === 'object') {
    req.body = deepSanitize(req.body);
  }
  next();
}

module.exports = { sanitizeBody };
