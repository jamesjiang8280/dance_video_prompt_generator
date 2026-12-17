/* MiniMax H3 Studio - local service health monitor.
 * The page is static and can stay open after the local server / terminal is
 * closed. This module polls a tiny same-origin health file so the UI can show
 * "服务中断" when the service stops, and recover automatically once it is
 * reachable again. No DOM access; the UI renders from onChange/getState.
 */
(function (global) {
  'use strict';

  var HEALTH_PATH = 'assets/health.txt';
  var DEFAULT_INTERVAL = 3000;
  var DEFAULT_TIMEOUT = 2000;

  var snapshot = {
    state: 'checking', // checking | online | offline | file
    reason: '',
    origin: '',
    lastCheckedAt: 0,
    lastOkAt: 0,
    failures: 0,
    healthUrl: ''
  };
  var options = { intervalMs: DEFAULT_INTERVAL, timeoutMs: DEFAULT_TIMEOUT };
  var listeners = [];
  var running = false;
  var timer = null;
  var inFlight = null;
  var eventsBound = false;

  function now() { return Date.now(); }

  function getLocation() {
    return global.location || null;
  }

  function isFileMode() {
    var loc = getLocation();
    return Boolean(loc && loc.protocol === 'file:');
  }

  function resolveOrigin() {
    var loc = getLocation();
    if (!loc) return '';
    if (loc.origin && loc.origin !== 'null') return loc.origin;
    if (loc.protocol === 'file:') return 'file://';
    return loc.href || '';
  }

  function buildHealthUrl() {
    var loc = getLocation();
    var base = loc && loc.href ? loc.href : '';
    try {
      if (base) return new URL(HEALTH_PATH, base).href;
    } catch (error) { /* fall through */ }
    return HEALTH_PATH;
  }

  function cloneSnapshot() {
    return {
      state: snapshot.state,
      reason: snapshot.reason,
      origin: snapshot.origin,
      lastCheckedAt: snapshot.lastCheckedAt,
      lastOkAt: snapshot.lastOkAt,
      failures: snapshot.failures,
      healthUrl: snapshot.healthUrl
    };
  }

  function emit() {
    var current = cloneSnapshot();
    listeners.slice().forEach(function (fn) {
      try { fn(current); } catch (error) { /* a broken listener must not stop polling */ }
    });
  }

  function setStatus(nextState, nextReason) {
    var reason = nextReason || '';
    var changed = snapshot.state !== nextState || snapshot.reason !== reason;
    snapshot.state = nextState;
    snapshot.reason = reason;
    if (changed) emit();
  }

  function clearTimer() {
    if (timer) {
      global.clearTimeout(timer);
      timer = null;
    }
  }

  function scheduleNext() {
    clearTimer();
    if (!running || isFileMode()) return;
    timer = global.setTimeout(function () {
      timer = null;
      checkOnce();
    }, options.intervalMs);
  }

  function visibilityHandler() {
    var doc = global.document;
    if (running && !isFileMode() && doc && doc.visibilityState === 'visible') checkNow();
  }

  function onlineHandler() {
    if (running && !isFileMode()) checkNow();
  }

  function bindEvents() {
    if (eventsBound) return;
    eventsBound = true;
    var doc = global.document;
    if (doc && doc.addEventListener) doc.addEventListener('visibilitychange', visibilityHandler);
    if (global.addEventListener) global.addEventListener('online', onlineHandler);
  }

  function unbindEvents() {
    if (!eventsBound) return;
    eventsBound = false;
    var doc = global.document;
    if (doc && doc.removeEventListener) doc.removeEventListener('visibilitychange', visibilityHandler);
    if (global.removeEventListener) global.removeEventListener('online', onlineHandler);
  }

  function checkOnce() {
    if (inFlight) return inFlight;
    if (isFileMode()) {
      snapshot.state = 'file';
      snapshot.reason = '';
      snapshot.origin = 'file://';
      snapshot.healthUrl = '';
      snapshot.lastCheckedAt = now();
      emit();
      return Promise.resolve(cloneSnapshot());
    }
    if (!snapshot.origin) snapshot.origin = resolveOrigin();
    if (!snapshot.healthUrl) snapshot.healthUrl = buildHealthUrl();

    var controller = typeof global.AbortController === 'function' ? new global.AbortController() : null;
    var timedOut = false;
    var timeoutId = null;
    var timeoutMs = options.timeoutMs;
    var url = snapshot.healthUrl + (snapshot.healthUrl.indexOf('?') === -1 ? '?' : '&') + '_=' + now();
    var init = { method: 'HEAD', cache: 'no-store', credentials: 'same-origin' };
    if (controller) init.signal = controller.signal;

    inFlight = new Promise(function (resolve) {
      var settled = false;

      function finish(ok, reason) {
        if (settled) return;
        settled = true;
        if (timeoutId) global.clearTimeout(timeoutId);
        inFlight = null;
        snapshot.lastCheckedAt = now();
        if (ok) {
          snapshot.failures = 0;
          snapshot.lastOkAt = snapshot.lastCheckedAt;
          setStatus('online', '');
        } else {
          snapshot.failures += 1;
          setStatus('offline', reason || '无法连接');
        }
        scheduleNext();
        resolve(cloneSnapshot());
      }

      timeoutId = global.setTimeout(function () {
        timedOut = true;
        if (controller) {
          try { controller.abort(); } catch (error) { /* ignore */ }
        }
        finish(false, '请求超时');
      }, timeoutMs);

      if (typeof global.fetch !== 'function') {
        finish(false, '浏览器不支持网络检测');
        return;
      }
      var request;
      try {
        request = global.fetch(url, init);
      } catch (error) {
        finish(false, '无法连接');
        return;
      }
      Promise.resolve(request).then(function (response) {
        if (response && response.ok) finish(true, '');
        else finish(false, 'HTTP ' + (response && response.status ? response.status : '异常'));
      }, function () {
        finish(false, timedOut ? '请求超时' : '无法连接');
      });
    });
    return inFlight;
  }

  function start(config) {
    config = config || {};
    if (typeof config.onChange === 'function' && listeners.indexOf(config.onChange) === -1) {
      listeners.push(config.onChange);
    }
    if (isFinite(Number(config.intervalMs)) && Number(config.intervalMs) >= 50) {
      options.intervalMs = Number(config.intervalMs);
    }
    if (isFinite(Number(config.timeoutMs)) && Number(config.timeoutMs) >= 50) {
      options.timeoutMs = Number(config.timeoutMs);
    }
    if (running) return cloneSnapshot();
    running = true;
    snapshot.origin = resolveOrigin();
    snapshot.healthUrl = isFileMode() ? '' : buildHealthUrl();
    bindEvents();
    if (isFileMode()) {
      snapshot.state = 'file';
      snapshot.reason = '';
      snapshot.lastCheckedAt = now();
      emit();
      return cloneSnapshot();
    }
    snapshot.state = 'checking';
    snapshot.reason = '';
    emit();
    checkOnce();
    return cloneSnapshot();
  }

  function stop() {
    running = false;
    clearTimer();
    unbindEvents();
  }

  function checkNow() {
    if (isFileMode()) return checkOnce();
    if (!inFlight) clearTimer();
    return checkOnce();
  }

  function onChange(fn) {
    if (typeof fn !== 'function') return function () {};
    listeners.push(fn);
    return function () {
      var index = listeners.indexOf(fn);
      if (index !== -1) listeners.splice(index, 1);
    };
  }

  function getState() {
    return cloneSnapshot();
  }

  var API = {
    HEALTH_PATH: HEALTH_PATH,
    DEFAULT_INTERVAL: DEFAULT_INTERVAL,
    DEFAULT_TIMEOUT: DEFAULT_TIMEOUT,
    start: start,
    stop: stop,
    checkNow: checkNow,
    onChange: onChange,
    getState: getState
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  global.ServiceMonitor = API;
})(typeof window !== 'undefined' ? window : globalThis);
