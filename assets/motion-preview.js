/* Mini motion previews for step 06 (动作).
 * Hovering a card in 导演模板 / 剧情运镜灵感卡 / 动作质感 / 动作焦点 /
 * 起始姿态 / 动作库 pops a popover. Top half shows the real reference photo
 * (assets/previews/motion/<scene>.jpg); the bottom strip keeps a looped inline
 * SVG motion schematic. Cinematic idea cards use a 2x2 quad (运镜 / 灯光 /
 * 光形 / 转场) on top instead of a single photo.
 * Mechanics mirror LookPreview: 250ms entry delay, 120ms leave, viewport
 * flip, re-render resilience, keyboard focus, 300ms anchor watcher.
 */
(function (global) {
  'use strict';

  var SHOW_DELAY = 250;
  var HIDE_DELAY = 120;

  var GROUPS = {
    move:    { dataKey: 'moves',          tag: '动作预览',   prefix: 'move' },
    start:   { dataKey: 'startPoses',     tag: '起始姿态',   prefix: 'start' },
    quality: { dataKey: 'moveQualities',  tag: '动作质感',   prefix: 'quality' },
    focus:   { dataKey: 'bodyFocuses',    tag: '动作焦点',   prefix: 'focus' },
    preset:  { dataKey: 'presets',        tag: '导演模板',   prefix: 'preset' },
    idea:    { dataKey: 'cinematicIdeas', tag: '灵感卡四格', prefix: 'idea' }
  };

  var GRID_GROUP = {
    moveGrid: 'move',
    startPoseGrid: 'start',
    moveQualityGrid: 'quality',
    bodyFocusGrid: 'focus',
    presetGrid: 'preset',
    cinematicIdeaGrid: 'idea'
  };

  /* Per-id animation families; CSS defines one keyframe recipe per family. */
  var ANIM = {
    head_tilt: 'headtilt', chin_lift: 'chinlift', gaze_lift: 'gaze',
    hair_flip: 'hairflip', hair_whip_freeze: 'hairflip',
    shoulder_roll: 'shoulder', shoulder_shrug: 'shoulder', shoulder_pop: 'shpop',
    body_wave: 'wave', rib_isolation: 'wave', chest_pop: 'chest',
    torso_twist: 'twist', lean_back: 'leanback', lean_forward: 'leanfwd',
    hip_shift: 'hip', hip_sway: 'hip', hip_pop: 'hip', hip_dip: 'hip', hip_circle: 'hipcircle',
    arm_wave: 'armwave', arm_frame: 'armwave', arm_trace: 'armwave',
    hand_hair: 'hand', hand_neck: 'hand', hand_hip: 'hand', finger_jaw: 'hand', point_camera: 'hand',
    step_touch: 'step', side_step: 'step', step_forward: 'step', cross_step: 'step', low_glide: 'step',
    knee_lift: 'kick', high_kick: 'kick', side_lunge: 'kick', low_squat: 'squat',
    bounce: 'bounce',
    quarter_turn: 'turn', slow_turn: 'turn', controlled_spin: 'spin', mirror_turn: 'turn',
    leg_cross: 'pose', change_legs: 'pose', hand_chair: 'pose', freeze_pose: 'pose',
    /* start poses */
    front: 'pose', s_curve: 'hip', hand_hair: 'hand', side_step: 'hip',
    quarter_turn: 'turn', look_back: 'turn', chair: 'pose', side_lunge: 'kick', arms_ready: 'armwave', profile: 'pose',
    /* qualities */
    sharp: 'qsharp', smooth: 'qsmooth', controlled: 'qcontrolled', loose: 'qloose',
    weighted: 'qweighted', freeze: 'qfreeze', isolation: 'qisolation', elastic: 'qelastic',
    sustained: 'qsustained', percussive: 'qpercussive',
    /* focuses */
    full_body: 'focusfull', hips: 'focuship', shoulders: 'focusshoulder', hands: 'focushand',
    legs: 'focusleg', gaze: 'focusgaze', silhouette: 'focusfull', core: 'focuscore', weight_transfer: 'focuship'
  };

  /* Representative action in the bottom schematic for each director preset. */
  var PRESET_ANIM = {
    sweet_beat: 'hip', girlgroup_fancam: 'hand', jazz_groove: 'wave',
    slow_cool: 'hip', chair_dance: 'pose', bedroom_playful: 'hip',
    street_groove: 'shpop', stage_set: 'turn', close_tease: 'hand',
    fitness_groove: 'bounce', vogue_pose: 'armwave', heels_slow: 'step',
    afro_groove: 'hipcircle', drop_explosive: 'hairflip'
  };

  var TRANSITION_KIND = {
    cut: 'cut', match: 'cut', flow: 'flow', motion_match: 'cut',
    whip_pan: 'wipe', occlusion: 'split', focus_pull: 'wipe',
    fade: 'fade', flash: 'flash', split: 'split',
    mirror_shatter: 'shatter', fire_to_night: 'fade',
    footstep_cut: 'cut', pupil_push: 'wipe', lens_wipe: 'wipe'
  };

  function esc(text) {
    return String(text == null ? '' : text).replace(/[&<>"']/g, function (ch) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch];
    });
  }

  function dataList(key) {
    return (global.HOT_DANCE_DATA && global.HOT_DANCE_DATA[key]) || [];
  }

  function itemById(key, id) {
    var list = dataList(key);
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  function resolve(key) {
    var parts = String(key || '').split(':');
    var group = parts[0];
    var id = parts.slice(1).join(':');
    var g = GROUPS[group];
    if (!g) return null;
    var item = itemById(g.dataKey, id);
    if (!item) return null;
    var anim = group === 'preset'
      ? (PRESET_ANIM[id] || 'hip')
      : (group === 'idea' ? 'idea' : (ANIM[id] || (item.region === 'leg' ? 'step' : 'hip')));
    return {
      group: group,
      id: id,
      item: item,
      scene: g.prefix + '-' + id.replace(/[^a-z0-9_]+/gi, '-'),
      tag: g.tag,
      name: item.name,
      nameEn: item.nameEn || '',
      hint: item.desc || '',
      anim: anim,
      quad: group === 'idea'
    };
  }

  /* ---------- inline animated schematic ---------- */

  var ZONE = {
    head: [130, 30, 20, 20], shoulders: [130, 50, 30, 16],
    hips: [130, 78, 26, 16], hands: [130, 74, 46, 30],
    legs: [130, 106, 28, 26], gaze: [130, 30, 18, 14],
    core: [130, 62, 18, 28], full_body: [130, 76, 40, 56],
    silhouette: [130, 76, 40, 56], weight_transfer: [130, 94, 30, 38]
  };

  function figureSvg(info) {
    var z = info.group === 'focus' ? (ZONE[info.id] || ZONE.core) : null;
    var zone = z
      ? '<ellipse class="mp-zone" cx="' + z[0] + '" cy="' + z[1] + '" rx="' + z[2] + '" ry="' + z[3] + '"/>'
      : '';
    var trace = info.group === 'preset'
      ? '<g class="mp-beats"><i></i><i></i><i></i><i></i></g>'
      : '';
    var chain = info.group === 'idea'
      ? '<g class="mp-chain"><rect x="10" y="120" width="240" height="14" rx="7"/>' +
        '<path class="mp-chain-flow" d="M18 127 L242 127"/></g>'
      : '';
    return '<svg class="mp-art" viewBox="0 0 260 146" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
      '<defs><linearGradient id="mpG" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#ffd8e8"/><stop offset="1" stop-color="#ff5c9e"/>' +
      '</linearGradient></defs>' +
      '<ellipse class="mp-shadow" cx="130" cy="130" rx="22" ry="3.6" fill="rgba(0,0,0,.42)"/>' +
      '<g class="mp-figure">' +
        '<g class="mp-legs" stroke="url(#mpG)" stroke-width="7.5" stroke-linecap="round" fill="none">' +
          '<path class="mp-leg-l" d="M124 76 L119 102 L116 126"/>' +
          '<path class="mp-leg-r" d="M136 76 L141 102 L144 126"/>' +
        '</g>' +
        '<g class="mp-torso">' +
          '<path d="M120 44 Q130 40 140 44 L142 78 Q130 83 118 78 Z" fill="url(#mpG)"/>' +
        '</g>' +
        '<g class="mp-arms" stroke="url(#mpG)" stroke-width="6.4" stroke-linecap="round" fill="none">' +
          '<path class="mp-arm-l" d="M120 49 L105 66 L99 80"/>' +
          '<path class="mp-arm-r" d="M140 49 L155 66 L161 80"/>' +
        '</g>' +
        '<g class="mp-head">' +
          '<circle cx="130" cy="30" r="9.2" fill="#ffe2ee"/>' +
          '<path class="mp-hair" d="M121 31 C120 19 140 19 139 31 C136 25 124 25 121 31 Z" fill="#22131e"/>' +
        '</g>' +
        zone +
      '</g>' +
      '<path class="mp-trace" d="M78 96 Q130 58 182 96" fill="none" stroke="#ff7eb8" stroke-width="1.6" stroke-dasharray="6 7" opacity=".72"/>' +
      trace + chain +
      '</svg>';
  }

  /* ---------- cinematic idea quad (运镜 / 灯光 / 光形 / 转场) ---------- */

  function quadCell(label, name, body, cls) {
    return '<div class="mp-qcell ' + cls + '">' +
      '<div class="mp-qstage">' + body + '</div>' +
      '<span class="mp-qlabel">' + esc(label) + '</span>' +
      '<span class="mp-qname">' + esc(name) + '</span>' +
      '</div>';
  }

  function miniCamSvg() {
    return '<svg viewBox="0 0 120 68" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
      '<g class="mp-qgrid" stroke="rgba(255,255,255,.16)" stroke-width="1">' +
        '<path d="M20 0 L20 68 M40 0 L40 68 M60 0 L60 68 M80 0 L80 68 M100 0 L100 68"/>' +
        '<path d="M0 18 L120 18 M0 36 L120 36 M0 54 L120 54"/>' +
      '</g>' +
      '<g class="mp-qfigure"><circle cx="60" cy="24" r="5" fill="#ffd6ea"/>' +
        '<path d="M60 30 L60 48 M60 35 L50 43 M60 35 L70 43 M60 48 L53 61 M60 48 L67 61" ' +
        'stroke="#ff7eb8" stroke-width="3.4" stroke-linecap="round" fill="none"/></g>' +
      '</svg>';
  }

  function quadHtml(info) {
    var it = info.item;
    var cam = itemById('cameras', it.cameraId);
    var light = itemById('lightings', it.lightingId);
    var shape = itemById('lightShapes', it.lightShapeId);
    var trans = itemById('shotTransitions', it.transition);
    var transKind = TRANSITION_KIND[it.transition] || 'cut';
    var camAnim = (global.CameraPreview && global.CameraPreview.PREVIEWS && global.CameraPreview.PREVIEWS[it.cameraId])
      ? global.CameraPreview.PREVIEWS[it.cameraId].anim.replace(/^cp-/, '') : 'static';

    var camBody = '<div class="mp-qcam mp-qcam-' + esc(camAnim) + '">' + miniCamSvg() + '</div>';
    var lightBody = '<img src="' + esc('assets/previews/stage/lighting-' + it.lightingId + '.jpg') +
      '" alt="" draggable="false" decoding="async">';
    var shapeBody = '<img src="' + esc('assets/previews/stage/shape-' + it.lightShapeId + '.jpg') +
      '" alt="" draggable="false" decoding="async">';
    var transBody = '<div class="mp-qtrans mp-qt-' + transKind + '">' +
      '<span class="mp-qt-a"></span><span class="mp-qt-b"></span><span class="mp-qt-flash"></span></div>';

    return '<div class="mp-quad">' +
      quadCell('运镜', cam ? cam.name : '—', camBody, 'mp-qcell-cam') +
      quadCell('灯光', light ? light.name : '—', lightBody, 'mp-qcell-light') +
      quadCell('光形', shape ? shape.name : '—', shapeBody, 'mp-qcell-shape') +
      quadCell('转场', trans ? trans.name : '—', transBody, 'mp-qcell-trans') +
      '</div>';
  }

  function metaHtml(info) {
    return '<div class="mp-meta">' +
      '<div class="mp-stage mp-' + info.group + ' mp-a-' + esc(info.anim) + '" data-scene="' + esc(info.scene) + '">' +
        '<div class="mp-scene">' + figureSvg(info) + '</div>' +
        '<span class="mp-tag">' + esc(info.tag) + '</span>' +
      '</div>' +
      '<div class="mp-caption">' +
        '<strong>' + esc(info.name) + '</strong><span class="mp-en">' + esc(info.nameEn) + '</span>' +
        '<em>' + esc(info.hint) + '</em>' +
      '</div>' +
      '</div>';
  }

  function build(key) {
    var info = resolve(key);
    if (!info) return '';
    var top = info.quad
      ? quadHtml(info)
      : '<div class="mp-real"><img src="' + esc('assets/previews/motion/' + info.scene + '.jpg') +
        '" alt="" draggable="false" decoding="async"></div>';
    return top + metaHtml(info);
  }

  /* Missing reference photo falls back to the schematic-only layout. */
  function wireReal(el) {
    var images = el.querySelectorAll('.mp-real img, .mp-qcell img');
    for (var i = 0; i < images.length; i++) {
      (function (img) {
        function drop() {
          var box = img.parentNode;
          if (img.classList && img.classList.contains('mp-qimg')) return;
          if (box && box.classList && box.classList.contains('mp-real')) {
            if (box.parentNode) box.parentNode.removeChild(box);
            el.classList.add('no-real');
          } else if (box) {
            img.style.display = 'none';
            var cell = box.closest ? box.closest('.mp-qcell') : null;
            if (cell) cell.classList.add('no-img');
          }
        }
        img.addEventListener('error', drop);
        if (img.complete && img.naturalWidth === 0) drop();
      })(images[i]);
    }
  }

  function allKeys() {
    var out = [];
    Object.keys(GROUPS).forEach(function (group) {
      dataList(GROUPS[group].dataKey).forEach(function (item) { out.push(group + ':' + item.id); });
    });
    return out;
  }

  /* ---------- hover card ---------- */

  var pop = null;
  var currentKey = '';
  var lastAnchor = null;
  var anchorMeta = null;
  var showTimer = 0;
  var hideTimer = 0;
  var watchTimer = 0;
  var pointer = { x: -1, y: -1 };
  var pointerMoved = 0;

  function ensurePop() {
    if (pop) return pop;
    pop = document.createElement('div');
    pop.id = 'motionPreviewPop';
    pop.className = 'motion-preview-pop';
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
    if (watchTimer) { clearInterval(watchTimer); watchTimer = 0; }
    currentKey = '';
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

  function scheduleShow(anchor, key, root, finder, delay) {
    if (!resolve(key)) { scheduleHide(0); return; }
    clearTimeout(hideTimer);
    clearTimeout(showTimer);
    showTimer = setTimeout(function () {
      showTimer = 0;
      var fresh = anchor;
      if (!fresh || !fresh.isConnected) fresh = root && finder ? finder(root) : null;
      if (fresh) open(fresh, key, root, finder);
    }, delay == null ? SHOW_DELAY : delay);
  }

  function open(anchor, key, root, finder) {
    if (!anchor || !anchor.isConnected) return;
    var info = resolve(key);
    if (!info) { hide(); return; }
    if (currentKey === key && lastAnchor === anchor && pop && pop.classList.contains('is-open')) return;
    var el = ensurePop();
    el.classList.remove('no-real');
    el.classList.toggle('is-quad', Boolean(info.quad));
    el.innerHTML = build(key);
    wireReal(el);
    el.setAttribute('data-preview', key);
    el.setAttribute('aria-hidden', 'false');
    el.classList.remove('is-open');
    place(el, anchor);
    el.classList.add('is-open');
    currentKey = key;
    lastAnchor = anchor;
    anchorMeta = { root: root || null, finder: finder || null, pv: pointerMoved };
    bindGlobal();
    if (watchTimer) clearInterval(watchTimer);
    watchTimer = setInterval(function () {
      if (!lastAnchor || !anchorMeta) return;
      if (!lastAnchor.isConnected) {
        var fresh = anchorMeta.root && anchorMeta.finder ? anchorMeta.finder(anchorMeta.root) : null;
        if (!fresh) { hide(); return; }
        lastAnchor = fresh;
        if (pop) place(pop, fresh);
        return;
      }
      if (pointer.x >= 0 && !showTimer && pointerMoved !== anchorMeta.pv) {
        var r = lastAnchor.getBoundingClientRect();
        var inside = pointer.x >= r.left && pointer.x <= r.right &&
          pointer.y >= r.top && pointer.y <= r.bottom;
        if (!inside && currentKey) { hide(); return; }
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
      pointerMoved++;
    }, true);
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') hide();
    });
    document.addEventListener('click', function () {
      if (currentKey) scheduleHide(0);
    });
  }

  function hoverCapable() {
    if (!global.matchMedia) return true;
    return global.matchMedia('(hover: hover)').matches || global.matchMedia('(any-pointer: fine)').matches;
  }

  function cardFinder(group, id) {
    return function (grid) {
      return grid.querySelector('.choice-card[data-id="' + id + '"]');
    };
  }

  function attachGrid(grid) {
    if (!grid || grid.__mpBound || !hoverCapable()) return;
    var group = GRID_GROUP[grid.id];
    if (!group) return;
    grid.__mpBound = true;

    function cardOf(target) {
      return target && target.closest ? target.closest('.choice-card') : null;
    }
    function idOf(card) {
      return card ? card.getAttribute('data-id') : '';
    }

    grid.addEventListener('mouseover', function (event) {
      var card = cardOf(event.target);
      if (!card || !grid.contains(card) || card.disabled) return;
      var id = idOf(card);
      var key = group + ':' + id;
      if (!resolve(key)) return;
      scheduleShow(card, key, grid, cardFinder(group, id), SHOW_DELAY);
    });

    grid.addEventListener('mouseout', function (event) {
      var card = cardOf(event.target);
      if (!card) return;
      var to = event.relatedTarget;
      if (to && card.contains(to)) return;
      if (resolve(group + ':' + idOf(card))) scheduleHide(HIDE_DELAY);
    });

    grid.addEventListener('focusin', function (event) {
      var card = cardOf(event.target);
      if (!card || card.disabled) return;
      var id = idOf(card);
      var key = group + ':' + id;
      if (resolve(key)) scheduleShow(card, key, grid, cardFinder(group, id), SHOW_DELAY);
    });

    grid.addEventListener('focusout', function (event) {
      if (cardOf(event.target)) scheduleHide(HIDE_DELAY);
    });

    grid.addEventListener('click', function () { scheduleHide(0); });
  }

  global.MotionPreview = {
    GROUPS: GROUPS,
    GRID_GROUP: GRID_GROUP,
    SHOW_DELAY: SHOW_DELAY,
    HIDE_DELAY: HIDE_DELAY,
    attachGrid: attachGrid,
    resolve: resolve,
    build: build,
    keys: allKeys,
    open: open,
    hide: hide
  };
})(typeof window !== 'undefined' ? window : this);
