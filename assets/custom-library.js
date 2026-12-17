/* MiniMax H3 Studio - saved custom entries library.
 * Stores reusable user-authored descriptions per field in localStorage so they
 * survive resets and can be re-applied across sessions. No DOM, no network.
 */
(function (global) {
  'use strict';

  var STORAGE_KEY = 'h3-custom-library-v1';
  var FIELD_NAMES = ['outfit', 'hair', 'makeup', 'scene', 'lighting', 'color', 'angle', 'camera', 'lens'];
  var MAX_PER_FIELD = 20;
  var MAX_TEXT = 200;
  var seq = 0;

  function cleanText(value) {
    return String(value == null ? '' : value).replace(/[\r\n\t]+/g, ' ').replace(/\s{2,}/g, ' ').trim().slice(0, MAX_TEXT);
  }

  function emptyLibrary() {
    var out = {};
    FIELD_NAMES.forEach(function (name) { out[name] = []; });
    return out;
  }

  function sanitize(raw) {
    var out = emptyLibrary();
    if (!raw || typeof raw !== 'object') return out;
    FIELD_NAMES.forEach(function (name) {
      var items = Array.isArray(raw[name]) ? raw[name] : [];
      var seen = {};
      items.forEach(function (item) {
        if (!item || typeof item !== 'object') return;
        var text = cleanText(item.text);
        if (!text || seen[text]) return;
        seen[text] = true;
        var id = typeof item.id === 'string' && item.id ? item.id.slice(0, 40) : newId();
        out[name].push({ id: id, text: text, at: Number(item.at) || 0 });
      });
      out[name] = out[name].slice(0, MAX_PER_FIELD);
    });
    return out;
  }

  function newId() {
    seq += 1;
    return 'c' + Date.now().toString(36) + seq.toString(36);
  }

  function read() {
    try {
      var raw = global.localStorage && global.localStorage.getItem(STORAGE_KEY);
      return sanitize(raw ? JSON.parse(raw) : null);
    } catch (error) {
      return emptyLibrary();
    }
  }

  function write(library) {
    try {
      if (global.localStorage) global.localStorage.setItem(STORAGE_KEY, JSON.stringify(library));
    } catch (error) { /* storage may be unavailable */ }
  }

  function list(field) {
    if (FIELD_NAMES.indexOf(field) === -1) return [];
    return read()[field].slice();
  }

  function save(field, text) {
    if (FIELD_NAMES.indexOf(field) === -1) return null;
    var clean = cleanText(text);
    if (!clean) return null;
    var library = read();
    var existing = library[field].find(function (item) { return item.text === clean; });
    if (existing) return { entry: existing, duplicate: true };
    var entry = { id: newId(), text: clean, at: Date.now() };
    library[field].unshift(entry);
    library[field] = library[field].slice(0, MAX_PER_FIELD);
    write(library);
    return { entry: entry, duplicate: false };
  }

  function remove(field, id) {
    if (FIELD_NAMES.indexOf(field) === -1) return false;
    var library = read();
    var before = library[field].length;
    library[field] = library[field].filter(function (item) { return item.id !== id; });
    if (library[field].length === before) return false;
    write(library);
    return true;
  }

  function clear(field) {
    var library = read();
    if (field) {
      if (FIELD_NAMES.indexOf(field) === -1) return;
      library[field] = [];
    } else {
      library = emptyLibrary();
    }
    write(library);
  }

  global.CustomLibrary = {
    STORAGE_KEY: STORAGE_KEY,
    FIELD_NAMES: FIELD_NAMES,
    MAX_PER_FIELD: MAX_PER_FIELD,
    cleanText: cleanText,
    list: list,
    save: save,
    remove: remove,
    clear: clear,
    snapshot: read,
    restore: function (library) { write(sanitize(library)); }
  };
})(typeof window !== 'undefined' ? window : globalThis);
