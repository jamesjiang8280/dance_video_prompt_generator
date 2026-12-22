/* Mini camera-movement previews.
 * Hovering a camera card (step 05 main camera) or a per-shot camera select
 * (step 07 shot cards) pops a small looped schematic of the move. Everything
 * is CSS keyframes on layered divs, so there are no images / video to load
 * and it works from file:// as well.
 */
(function (global) {
  'use strict';

  var PREVIEWS = {
    static:     { anim: 'cp-static',    hint: '画面几乎不动，只有人物轻微呼吸；适合复杂动作与全身。' },
    slow_push:  { anim: 'cp-push',      hint: '镜头持续靠近，人物逐渐变大、占满画面。' },
    slow_truck: { anim: 'cp-truck',     hint: '镜头水平平移，前景与背景产生视差。' },
    arc:        { anim: 'cp-arc',       hint: '镜头绕人物走一段弧线，立体感增强。' },
    tilt_up:    { anim: 'cp-tilt',      hint: '镜头从下往上摇，从脚部揭示到脸部。' },
    pull_back:  { anim: 'cp-pull',      hint: '镜头逐渐后拉，人物变小、露出环境。' },
    handheld:   { anim: 'cp-handheld',  hint: '不规则轻微抖动，带现场临场感。' },
    dolly_zoom: { anim: 'cp-dolly',     hint: '人物大小不变，背景被压缩 / 膨胀（眩晕感）。' },
    crane:      { anim: 'cp-crane',     hint: '机位垂直升降，画面上下扫过空间。' },
    whip_pan:   { anim: 'cp-whip',      hint: '快速横甩带运动模糊，最后落到新构图。' },
    orbit:      { anim: 'cp-orbit',     hint: '镜头绕人物转一整圈，展示全身与空间。' },
    steadicam:  { anim: 'cp-steadicam', hint: '稳定器贴身跟随，人物移动时画面顺滑。' }
  };

  var SHOW_DELAY = 250;
  var HIDE_DELAY = 120;
  var PIN_MS = 1800;

  var FIGURE = '<svg viewBox="0 0 80 150" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
    '<g fill="currentColor"><circle cx="40" cy="17" r="10"/><rect x="30" y="29" width="20" height="38" rx="9"/></g>' +
    '<g fill="none" stroke="currentColor" stroke-width="6.5" stroke-linecap="round">' +
    '<path d="M33 36 L17 21"/><path d="M47 36 L62 47 L66 63"/>' +
    '<path d="M35 65 L28 97 L24 133"/><path d="M45 65 L52 97 L58 131"/>' +
    '</g></svg>';

  var pop = null;
  var currentId = '';
  var lastAnchor = null;
  var anchorMeta = null;
  var showTimer = 0;
  var hideTimer = 0;
  var pinTimer = 0;
  var watchTimer = 0;
  var pointer = { x: -1, y: -1 };

  function cameras() {
    return (global.HOT_DANCE_DATA && global.HOT_DANCE_DATA.cameras) || [];
  }

  function meta(id) {
    var list = cameras();
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  function previewable(id) {
    return Boolean(id) && id !== 'custom' && Boolean(PREVIEWS[id]);
  }

  function esc(text) {
    return String(text == null ? '' : text).replace(/[&<>"']/g, function (ch) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch];
    });
  }

  function ensurePop() {
    if (pop) return pop;
    pop = document.createElement('div');
    pop.id = 'cameraPreviewPop';
    pop.className = 'camera-preview-pop';
    pop.setAttribute('role', 'tooltip');
    pop.setAttribute('aria-hidden', 'true');
    document.body.appendChild(pop);
    return pop;
  }

  function place(el, anchor) {
    var r = anchor.getBoundingClientRect();
    var pw = el.offsetWidth;
    var ph = el.offsetHeight;
    var gap = 10;
    var vw = global.innerWidth;
    var vh = global.innerHeight;
    var top = r.top - gap - ph;
    if (top < 8) top = r.bottom + gap;
    if (top + ph > vh - 8) top = Math.max(8, vh - ph - 8);
    var left = r.left + r.width / 2 - pw / 2;
    left = Math.min(Math.max(8, left), Math.max(8, vw - pw - 8));
    el.style.top = Math.round(top) + 'px';
    el.style.left = Math.round(left) + 'px';
  }

  function hide() {
    clearTimeout(showTimer); showTimer = 0;
    clearTimeout(hideTimer); hideTimer = 0;
    clearTimeout(pinTimer); pinTimer = 0;
    if (watchTimer) { clearInterval(watchTimer); watchTimer = 0; }
    currentId = '';
    lastAnchor = null;
    anchorMeta = null;
    if (pop) {
      pop.classList.remove('is-open');
      pop.setAttribute('aria-hidden', 'true');
    }
  }

  function scheduleHide(delay) {
    clearTimeout(showTimer); showTimer = 0;
    clearTimeout(hideTimer);
    hideTimer = setTimeout(hide, delay == null ? HIDE_DELAY : delay);
  }

  function scheduleShow(anchor, id, delay) {
    if (!previewable(id)) { scheduleHide(0); return; }
    clearTimeout(hideTimer);
    clearTimeout(showTimer);
    // The grids re-render on sync, which can detach the hovered node before
    // the delay elapses; remember enough to look the fresh node up again.
    var token = {
      anchor: anchor,
      card: Boolean(anchor && anchor.getAttribute && anchor.getAttribute('data-id')),
      index: anchor && anchor.getAttribute ? anchor.getAttribute('data-shot-index') : null
    };
    showTimer = setTimeout(function () {
      var fresh = token.anchor;
      if (!fresh || !fresh.isConnected) {
        if (token.card) {
          fresh = document.querySelector('#cameraGrid .choice-card[data-id="' + id + '"]');
        } else if (token.index != null) {
          fresh = document.querySelector('#shotList select[data-shot-field="cameraId"][data-shot-index="' + token.index + '"]');
        }
      }
      if (fresh) open(fresh, id);
    }, delay == null ? SHOW_DELAY : delay);
  }

  function open(anchor, id) {
    if (!anchor || !anchor.isConnected) return;
    if (!previewable(id)) { hide(); return; }
    if (currentId === id && lastAnchor === anchor && pop && pop.classList.contains('is-open')) return;
    var info = PREVIEWS[id];
    var item = meta(id) || { name: id, nameEn: '' };
    var el = ensurePop();
    el.innerHTML =
      '<div class="cp-stage ' + info.anim + '">' +
        '<div class="cp-cam">' +
          '<div class="cp-far">' +
            '<div class="cp-bg"></div>' +
            '<div class="cp-glow"></div>' +
            '<i class="cp-pillar cp-pillar-l"></i>' +
            '<i class="cp-pillar cp-pillar-r"></i>' +
            '<i class="cp-wall cp-wall-l"></i>' +
            '<i class="cp-wall cp-wall-r"></i>' +
            '<div class="cp-floor"></div>' +
          '</div>' +
          '<div class="cp-figure">' + FIGURE + '</div>' +
        '</div>' +
        '<span class="cp-tag">运镜预览</span>' +
      '</div>' +
      '<div class="cp-caption">' +
        '<strong>' + esc(item.name) + '</strong><span class="cp-en">' + esc(item.nameEn || '') + '</span>' +
        '<em>' + esc(info.hint) + '</em>' +
      '</div>';
    el.setAttribute('data-preview', id);
    el.setAttribute('aria-hidden', 'false');
    el.classList.remove('is-open');
    place(el, anchor);
    el.classList.add('is-open');
    currentId = id;
    lastAnchor = anchor;
    anchorMeta = (anchor.matches && anchor.matches('select[data-shot-field="cameraId"]'))
      ? { kind: 'select', index: anchor.getAttribute('data-shot-index') }
      : { kind: 'card', id: id };
    bindGlobal();
    if (watchTimer) clearInterval(watchTimer);
    // The grid / shot list re-renders on every sync, which detaches the anchor.
    // Follow it onto the fresh node (and close when a hovered card is no longer
    // under the pointer) instead of leaving the popup on stale geometry.
    watchTimer = setInterval(function () {
      if (!lastAnchor || !anchorMeta) return;
      if (!lastAnchor.isConnected) {
        var fresh = null;
        if (anchorMeta.kind === 'card') {
          fresh = document.querySelector('#cameraGrid .choice-card[data-id="' + anchorMeta.id + '"]');
        } else if (anchorMeta.index != null) {
          fresh = document.querySelector('#shotList select[data-shot-field="cameraId"][data-shot-index="' + anchorMeta.index + '"]');
        }
        if (!fresh) { hide(); return; }
        lastAnchor = fresh;
        if (pop) place(pop, fresh);
        return;
      }
      if (anchorMeta.kind === 'card') {
        // Use the tracked pointer instead of :hover — a re-rendered node under a
        // stationary cursor does not get :hover until the next mouse move.
        // When the pointer already moved onto another card, do not cancel the
        // pending preview for that card (showTimer): only close if nothing newer
        // is queued and this card is still the one on screen.
        if (pointer.x >= 0 && !showTimer) {
          var r = lastAnchor.getBoundingClientRect();
          var inside = pointer.x >= r.left && pointer.x <= r.right &&
            pointer.y >= r.top && pointer.y <= r.bottom;
          if (!inside && currentId === anchorMeta.id) { hide(); return; }
        }
      }
    }, 300);
  }

  function bindGlobal() {
    if (bindGlobal.done) return;
    bindGlobal.done = true;
    global.addEventListener('scroll', function () { hide(); }, true);
    global.addEventListener('resize', function () { hide(); });
    document.addEventListener('mousemove', function (event) {
      pointer.x = event.clientX;
      pointer.y = event.clientY;
    }, true);
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') hide();
    });
    document.addEventListener('click', function () {
      if (currentId) scheduleHide(0);
    });
  }

  function hoverCapable() {
    if (!global.matchMedia) return true;
    return global.matchMedia('(hover: hover)').matches || global.matchMedia('(any-pointer: fine)').matches;
  }

  /* Step 05: the main camera option grid (custom card is skipped). */
  function attachGrid(grid) {
    if (!grid || grid.__cpBound || !hoverCapable()) return;
    grid.__cpBound = true;

    function cardOf(target) {
      return target && target.closest ? target.closest('.choice-card') : null;
    }

    grid.addEventListener('mouseover', function (event) {
      var card = cardOf(event.target);
      if (!card || !grid.contains(card) || card.disabled) return;
      var id = card.getAttribute('data-id');
      if (!previewable(id)) return;
      scheduleShow(card, id, SHOW_DELAY);
    });

    grid.addEventListener('mouseout', function (event) {
      var card = cardOf(event.target);
      if (!card) return;
      var to = event.relatedTarget;
      if (to && card.contains(to)) return;
      if (previewable(card.getAttribute('data-id'))) scheduleHide(HIDE_DELAY);
    });

    grid.addEventListener('focusin', function (event) {
      var card = cardOf(event.target);
      if (!card || card.disabled) return;
      var id = card.getAttribute('data-id');
      if (previewable(id)) scheduleShow(card, id, SHOW_DELAY);
    });

    grid.addEventListener('focusout', function (event) {
      if (cardOf(event.target)) scheduleHide(HIDE_DELAY);
    });

    grid.addEventListener('click', function () { scheduleHide(0); });
  }

  /* Step 07: per-shot camera <select>s. Native option lists cannot be hovered
   * from script, so hover previews the current value and a change (mouse pick
   * or keyboard arrows) previews the new value right away. */
  function attachSelect(root) {
    if (!root || root.__cpSelectBound || !hoverCapable()) return;
    root.__cpSelectBound = true;

    function selectOf(target) {
      return target && target.closest ? target.closest('select[data-shot-field="cameraId"]') : null;
    }

    root.addEventListener('mouseover', function (event) {
      var sel = selectOf(event.target);
      if (!sel || sel.disabled || sel.__cpHover) return;
      sel.__cpHover = true;
      var id = sel.value;
      if (!previewable(id)) { scheduleHide(0); return; }
      scheduleShow(sel, id, SHOW_DELAY);
    });

    root.addEventListener('mouseout', function (event) {
      var sel = selectOf(event.target);
      if (!sel) return;
      var to = event.relatedTarget;
      if (to && sel.contains(to)) return;
      sel.__cpHover = false;
      scheduleHide(HIDE_DELAY);
    });

    root.addEventListener('change', function (event) {
      var sel = selectOf(event.target);
      if (!sel) return;
      var idx = sel.getAttribute('data-shot-index');
      clearTimeout(pinTimer); pinTimer = 0;
      clearTimeout(hideTimer); hideTimer = 0;
      clearTimeout(showTimer); showTimer = 0;
      // The app re-renders the shot list on change, so look the select up again.
      setTimeout(function () {
        var fresh = sel.isConnected ? sel
          : root.querySelector('select[data-shot-field="cameraId"][data-shot-index="' + idx + '"]');
        if (!fresh) { hide(); return; }
        var id = fresh.value;
        if (!previewable(id)) { hide(); return; }
        open(fresh, id);
        var hovered = false;
        try { hovered = fresh.matches(':hover, :focus'); } catch (e) { hovered = false; }
        if (!hovered) pinTimer = setTimeout(hide, PIN_MS);
      }, 0);
    });

    root.addEventListener('focusout', function (event) {
      if (selectOf(event.target)) scheduleHide(HIDE_DELAY);
    });
  }

  global.CameraPreview = {
    PREVIEWS: PREVIEWS,
    attachGrid: attachGrid,
    attachSelect: attachSelect,
    open: open,
    hide: hide
  };
})(typeof window !== 'undefined' ? window : this);
