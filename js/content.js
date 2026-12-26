(function () {
  window.EARN = window.EARN || {};

  var textCache = new Map();
  var docCache = new Map();
  var sourceMode = 'loading';

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function readSessionCache(cleanPath) {
    try {
      return window.sessionStorage.getItem(window.EARN.config.sessionCachePrefix + cleanPath);
    } catch (_err) {
      return null;
    }
  }

  function writeSessionCache(cleanPath, text) {
    try {
      window.sessionStorage.setItem(window.EARN.config.sessionCachePrefix + cleanPath, text);
    } catch (_err) {}
  }

  function fetchWithTimeout(url, timeoutMs, cacheMode) {
    var mode = cacheMode || 'default';
    if (typeof AbortController === 'undefined') {
      return fetch(url, { cache: mode });
    }
    var controller = new AbortController();
    var timer = setTimeout(function () { controller.abort(); }, timeoutMs);
    return fetch(url, { signal: controller.signal, cache: mode }).finally(function () {
      clearTimeout(timer);
    });
  }

  async function tryFetchText(url, timeoutMs, cacheMode) {
    var res = await fetchWithTimeout(url, timeoutMs, cacheMode);
    if (!res.ok) throw new Error('HTTP ' + res.status + ' for ' + url);
    return await res.text();
  }

  async function fetchText(relPath) {
    var cleanPath = String(relPath || '').replace(/^\/+/, '');
    if (textCache.has(cleanPath)) return textCache.get(cleanPath);

    var cfg = window.EARN.config;
    var text = null;
    try {
      text = await tryFetchText(cfg.toLocalUrl(cleanPath), cfg.localTimeoutMs, 'no-cache');
      sourceMode = 'local';
    } catch (localErr) {
      if (cfg.remoteEnabled) {
        try {
          text = await tryFetchText(cfg.toRemoteUrl(cleanPath), cfg.remoteTimeoutMs, 'no-cache');
          sourceMode = 'github';
        } catch (remoteErr) {
          text = readSessionCache(cleanPath);
          if (text === null) throw remoteErr;
        }
      } else {
        text = readSessionCache(cleanPath);
        if (text === null) throw localErr;
      }
    }

    textCache.set(cleanPath, text);
    writeSessionCache(cleanPath, text);
    return text;
  }

  function parseScalar(raw) {
    var val = raw.trim();
    if (val === '[]') return [];
    if (val === 'true') return true;
    if (val === 'false') return false;
    if (val === 'null' || val === '~') return null;
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      return val.slice(1, -1);
    }
    if (val.startsWith('[') && val.endsWith(']')) {
      var inner = val.slice(1, -1).trim();
      if (!inner) return [];
      return inner.split(',').map(function (item) { return parseScalar(item); });
    }
    if (/^-?\d+(\.\d+)?$/.test(val)) return Number(val);
    return val;
  }

  function parseFrontmatter(rawText) {
    var normalized = String(rawText || '').replace(/\r\n/g, '\n');
    if (!normalized.startsWith('---\n')) return { meta: {}, body: normalized };

    var endIndex = normalized.indexOf('\n---\n', 4);
    var endMarkerLen = 5;
    if (endIndex === -1 && normalized.endsWith('\n---')) {
      endIndex = normalized.length - 4;
      endMarkerLen = 4;
    }
    if (endIndex === -1) return { meta: {}, body: normalized };

    var yamlBlock = normalized.slice(4, endIndex);
    var body = normalized.slice(endIndex + endMarkerLen).replace(/^\n+/, '');
    var meta = {};
    var currentListKey = null;

    yamlBlock.split('\n').forEach(function (line) {
      var trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) return;
      if (currentListKey && trimmed.startsWith('- ')) {
        meta[currentListKey].push(parseScalar(trimmed.slice(2)));
        return;
      }
      var colonIdx = line.indexOf(':');
      if (colonIdx === -1) return;
      var key = line.slice(0, colonIdx).trim();
      var rest = line.slice(colonIdx + 1).trim();
      if (rest === '') {
        meta[key] = [];
        currentListKey = key;
      } else {
        meta[key] = parseScalar(rest);
        currentListKey = null;
      }
    });

    return { meta: meta, body: body };
  }

  function wrapTablesForMobile(html) {
    return String(html || '').replace(/<table([\s\S]*?)<\/table>/gi, function (match) {
      return '<div class="table-scroll">' + match + '</div>';
    });
  }

  function renderMarkdown(markdownText) {
    var rawHtml = '';
    if (window.marked && typeof window.marked.parse === 'function') {
      rawHtml = window.marked.parse(markdownText, { gfm: true, breaks: false });
    } else {
      rawHtml = '<pre>' + escapeHtml(markdownText) + '</pre>';
    }
    var clean = window.DOMPurify && typeof window.DOMPurify.sanitize === 'function'
      ? window.DOMPurify.sanitize(rawHtml)
      : rawHtml;
    return wrapTablesForMobile(clean);
  }

  async function loadManifest() {
    var raw = await fetchText(window.EARN.config.contentRoot + '/manifest.json');
    return JSON.parse(raw);
  }

  async function loadMarkdown(relPath) {
    var cleanPath = String(relPath || '').replace(/^\/+/, '');
    if (docCache.has(cleanPath)) return docCache.get(cleanPath);
    var raw = await fetchText(cleanPath);
    var parsed = parseFrontmatter(raw);
    var doc = {
      path: cleanPath,
      meta: parsed.meta,
      body: parsed.body,
      html: renderMarkdown(parsed.body)
    };
    docCache.set(cleanPath, doc);
    return doc;
  }

  window.EARN.content = {
    getSourceMode: function () { return sourceMode; },
    escapeHtml: escapeHtml,
    loadManifest: loadManifest,
    loadMarkdown: loadMarkdown
  };
})();
