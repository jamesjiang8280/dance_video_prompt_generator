/* Hot Dance Prompt Studio - UI controller
 * State is local-only. No network calls. No image analysis.
 */

(function () {
  'use strict';

  const DATA = window.HOT_DANCE_DATA;
  const ENGINE = window.PromptEngine;
  const STORAGE_KEY = 'hot-dance-prompt-studio-v1';
  const BPM_OPTIONS = [70, 80, 85, 90, 100, 105, 110, 115, 120, 125, 130];

  const NEED_LABEL = { close: '特写', waist: '半身', knee: '膝上', full: '全身' };
  const PROP_LABEL = { chair: '椅子', sofa: '沙发', mirror: '镜子' };

  const REGION_SWATCH = {
    head: 'linear-gradient(135deg,#ffc1cc,#7b2e4b)',
    shoulder: 'linear-gradient(135deg,#ffb08b,#75352f)',
    torso: 'linear-gradient(135deg,#ff8fae,#452444)',
    hip: 'linear-gradient(135deg,#d58cff,#4d245a)',
    arm: 'linear-gradient(135deg,#ffd38a,#7a4d2e)',
    leg: 'linear-gradient(135deg,#8edbd1,#275b5e)',
    full: 'linear-gradient(135deg,#ff5b7f,#643140)',
    seated: 'linear-gradient(135deg,#c69b6d,#4a2f2d)'
  };

  const STEPS = [
    {
      short: '目标',
      kicker: 'STEP 01 / TARGET',
      title: '先把镜头目标定下来',
      desc: '决定视频或静态写真、目标平台、时长、画幅和参考图关系。首帧/尾帧/首尾帧会锁定对应外观与构图；H3 还支持多参考图。',
      footer: '目标确定后，后续库只会展示可用的内容。'
    },
    {
      short: '气质',
      kicker: 'STEP 02 / MOOD',
      title: '选一个舞种和她的气场',
      desc: '舞种决定推荐动作、BPM 和音乐；辣度只改变语气、眼神与镜头张力，不改变成年边界。',
      footer: '切换舞种会更新推荐动作；BPM 默认跟随舞种。'
    },
    {
      short: '造型',
      kicker: 'STEP 03 / LOOK',
      title: '从造型库挑一套完整 look',
      desc: '服装、发型和妆容各选一个。让它们与场景、灯光和舞种对得上，不要在一张画面里堆两套风格。',
      footer: '一套主造型，最多两个配饰。'
    },
    {
      short: '舞台',
      kicker: 'STEP 04 / SET',
      title: '搭建场景、灯光和色调',
      desc: '从场景库和灯光库中各选一个，再决定色调。一次生成只保留一个场景、一个主光方向。',
      footer: '避免柔光、硬光、霓虹、烛光同时出现。'
    },
    {
      short: '镜头',
      kicker: 'STEP 05 / CAMERA',
      title: '用什么景别和机位拍她',
      desc: '景别决定哪些动作可见；运镜只选一个。参考帧模式只允许改运镜，不改构图。',
      footer: '半身图不写脚步；全身动作保留脚和地面。'
    },
    {
      short: '动作',
      kicker: 'STEP 06 / MOTION',
      title: '把热辣感拆成可执行的动作',
      desc: '选导演模板，或自己组合 3–5 个动作。每个动作都要有身体部位、方向、重心和节拍；静态写真只选一个姿势。',
      footer: '一个动作只做一件事；别把旋转、跳跃、下蹲连写。'
    },
    {
      short: '提示词',
      kicker: 'STEP 07 / PROMPT',
      title: '提示词已经写好了',
      desc: '中文版和 English 版都已生成。按平台选择推荐版本，复制到目标工具即可。',
      footer: '提示词只描述成年女性，不生成图片或视频。'
    }
  ];

  let state = loadState();
  let currentStep = 0;
  let toastTimer = null;
  let lastResult = null;
  let pendingRefSlot = null;
  const refImages = {
    first: null,
    last: null,
    character: null,
    'multi:0': null,
    'multi:1': null,
    'multi:2': null,
    'multi:3': null
  };

  const $ = function (id) { return document.getElementById(id); };

  function clone(value) { return JSON.parse(JSON.stringify(value)); }

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function showToast(message) {
    const toast = $('toast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('is-visible');
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toast.classList.remove('is-visible');
    }, 2300);
  }

  function saveState() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
      /* file:// or privacy mode may disable storage; the builder still works in-memory. */
    }
  }

  function loadState() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) return ENGINE.normalizeState(JSON.parse(raw));
    } catch (error) {
      /* ignore unavailable / corrupt localStorage */
    }
    return ENGINE.makeDefaultState();
  }

  function sync(options) {
    state = ENGINE.normalizeState(state);
    render();
    saveState();
    if (options && options.toast) showToast(options.toast);
  }

  function centerActiveStep(behavior) {
    const nav = $('stepper');
    if (!nav) return;
    const active = nav.querySelector('.step-tab.is-current');
    if (!active) return;
    const navRect = nav.getBoundingClientRect();
    const tabRect = active.getBoundingClientRect();
    if (tabRect.left < navRect.left + 8 || tabRect.right > navRect.right - 8) {
      const target = nav.scrollLeft + (tabRect.left - navRect.left) - (nav.clientWidth - tabRect.width) / 2;
      nav.scrollTo({ left: Math.max(0, target), behavior: behavior || 'smooth' });
    }
  }

  function setStep(index, options) {
    const next = Math.max(0, Math.min(STEPS.length - 1, index));
    const changed = next !== currentStep;
    currentStep = next;
    render();
    updateHash();
    if (changed) centerActiveStep('smooth');
    if (changed && options && options.scroll && window.scrollY > 80) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  function parseHash() {
    const match = window.location.hash.match(/step=(\d+)/);
    if (!match) return null;
    const n = Number(match[1]);
    if (n < 1 || n > STEPS.length) return null;
    return n - 1;
  }

  function updateHash() {
    try {
      window.history.replaceState(null, '', '#step=' + (currentStep + 1));
    } catch (error) {
      /* Some file:// contexts refuse history updates; navigation still works. */
    }
  }

  /* ---------------------------------------------------------------- */
  /* generic renderers                                                */
  /* ---------------------------------------------------------------- */

  function renderChoiceGrid(el, items, options) {
    if (!el) return;
    if (!items.length) {
      el.innerHTML = '<p class="field-note">当前没有可用选项。</p>';
      return;
    }

    el.innerHTML = items.map(function (item) {
      const id = String(item.id);
      const selected = options.isSelected(item);
      const status = options.getStatus ? options.getStatus(item) : { ok: true, reason: '' };
      const badges = options.getBadges ? options.getBadges(item, selected) : [];
      if (!status.ok && status.reason) badges.push({ text: status.reason, className: 'tag-warn' });
      const subtitle = options.getSub ? options.getSub(item) : (item.nameEn || '');
      const description = options.getDesc ? options.getDesc(item) : (item.desc || '');
      const swatch = options.getSwatch ? options.getSwatch(item) : '';
      const extraClass = options.getClass ? options.getClass(item) : '';

      return (
        '<button type="button" class="choice-card ' +
        (selected ? 'is-selected ' : '') +
        (status.ok ? '' : 'is-disabled ') +
        extraClass +
        '" data-id="' + esc(id) + '" ' +
        (status.ok ? '' : 'disabled ') +
        'title="' + esc(status.ok ? (subtitle || item.name) : (status.reason || '不可用')) + '" ' +
        'aria-pressed="' + (selected ? 'true' : 'false') + '">' +
          '<span class="card-top">' +
            (swatch ? '<span class="swatch" style="--swatch:' + esc(swatch) + '"></span>' : '') +
            '<span class="card-copy">' +
              '<span class="card-title">' + esc(item.name || id) + '</span>' +
              (subtitle ? '<span class="card-sub">' + esc(subtitle) + '</span>' : '') +
            '</span>' +
          '</span>' +
          (description ? '<span class="card-desc">' + esc(description) + '</span>' : '') +
          (badges.length ? '<span class="card-tags">' + badges.map(function (badge) {
            if (typeof badge === 'string') return '<span class="tag">' + esc(badge) + '</span>';
            return '<span class="tag ' + esc(badge.className || '') + '">' + esc(badge.text) + '</span>';
          }).join('') + '</span>' : '') +
        '</button>'
      );
    }).join('');

    el.querySelectorAll('.choice-card').forEach(function (button) {
      button.addEventListener('click', function () {
        if (button.disabled) return;
        options.onSelect(button.getAttribute('data-id'));
      });
    });
  }

  function renderPills(el, items, selectedValue, onSelect) {
    if (!el) return;
    el.innerHTML = items.map(function (item) {
      const selected = String(item.value) === String(selectedValue);
      return '<button type="button" class="pill ' + (selected ? 'is-selected' : '') +
        '" data-value="' + esc(item.value) + '" aria-pressed="' + (selected ? 'true' : 'false') + '">' +
        esc(item.label) + '</button>';
    }).join('');

    el.querySelectorAll('.pill').forEach(function (button) {
      button.addEventListener('click', function () {
        onSelect(button.getAttribute('data-value'));
      });
    });
  }

  function populateSelect(select, options, value) {
    if (!select) return;
    select.innerHTML = options.map(function (option) {
      return '<option value="' + esc(option.value) + '">' + esc(option.label) + '</option>';
    }).join('');
    select.value = String(value);
  }

  function buildStepper() {
    const stepper = $('stepper');
    if (!stepper) return;
    stepper.innerHTML = STEPS.map(function (step, index) {
      return '<button type="button" class="step-tab" data-step="' + index + '">' +
        '<span class="step-number">' + String(index + 1).padStart(2, '0') + '</span>' +
        '<span class="step-label">' + esc(step.short) + '</span>' +
        '</button>';
    }).join('');
  }

  /* ---------------------------------------------------------------- */
  /* state actions                                                    */
  /* ---------------------------------------------------------------- */

  function movesMatchGenre(current, genre) {
    if (!genre) return false;
    const test = Object.assign({}, current, {
      genreId: genre.id,
      moves: (genre.moves || []).slice()
    });
    const recommended = ENGINE.getEffectiveMoves(test).map(function (move) { return move.id; }).sort();
    const selected = (current.moves || []).slice().sort();
    return recommended.length === selected.length &&
      recommended.every(function (id, index) { return id === selected[index]; });
  }

  function setKind(kind) {
    if (state.kind === kind) return;
    if (kind === 'image') {
      state.kind = 'image';
      state.platformId = 'sd';
      state.aspect = '3:4';
      state.refMode = state.refMode === 'none' ? 'none' : 'reference';
      state.cameraId = 'static';
      state.lensId = 'auto';
      state.dofId = 'auto';
      if (state.genreId === 'chair') {
        state.poseId = 'chair';
        state.framing = 'full';
      }
    } else {
      state.kind = 'video';
      state.platformId = 'seedance';
      state.aspect = '9:16';
      state.duration = 8;
      state.refMode = state.refMode === 'reference' ? 'character' : 'none';
      state.cameraId = 'slow_push';
      state.startPoseId = state.genreId === 'chair' ? 'chair' : 'front';
      state.includeAudio = true;
      state.lensId = 'auto';
      state.dofId = 'auto';
    }
    sync({ toast: kind === 'image' ? '已切换到静态写真' : '已切换到视频' });
  }

  function setPlatform(id) {
    const oldRef = state.refMode;
    state.platformId = id;
    sync();
    if (oldRef !== state.refMode) {
      const ref = ENGINE.getRefMode(state.refMode);
      showToast('当前平台不支持原来的参考方式，已切换为：' + (ref ? ref.name : '无参考图'));
    }
  }

  function setGenre(id) {
    const oldGenre = ENGINE.getGenre(state.genreId);
    const newGenre = ENGINE.getGenre(id);
    if (!newGenre) return;
    if (oldGenre && oldGenre.id === newGenre.id) return;

    const updateMoves = newGenre.id === 'chair' || movesMatchGenre(state, oldGenre);
    const updateBpm = newGenre.id === 'chair' || (oldGenre && Number(state.bpm) === Number(oldGenre.bpm));

    state.genreId = newGenre.id;
    if (updateMoves) state.moves = (newGenre.moves || []).slice();
    if (updateBpm) state.bpm = newGenre.bpm;

    if (newGenre.id === 'chair') {
      if (state.kind === 'video') {
        if (ENGINE.usesStartPose(state)) state.startPoseId = 'chair';
        if (!ENGINE.locksVisuals(state)) state.framing = 'full';
      } else {
        state.poseId = 'chair';
        state.framing = 'full';
      }
    } else if (state.kind === 'video' && state.startPoseId === 'chair') {
      state.startPoseId = 'front';
    }

    sync({ toast: '已切换舞种：' + newGenre.name });
  }

  function setRefMode(id) {
    state.refMode = id;
    if (ENGINE.locksVisuals(state)) state.framing = state.refFraming;
    sync();
  }

  function setRefFraming(id) {
    state.refFraming = id;
    if (ENGINE.locksVisuals(state)) state.framing = id;
    sync();
  }

  function setMove(id) {
    const move = ENGINE.getMove(id);
    if (!move) return;
    const status = ENGINE.getMoveStatus(move, state);
    if (!status.ok) return;
    const selected = state.moves.includes(id);
    const max = ENGINE.maxMoves(state.duration);

    if (selected) {
      if (state.moves.length === 1) {
        showToast('至少保留一个动作');
        return;
      }
      state.moves = state.moves.filter(function (item) { return item !== id; });
    } else {
      if (state.moves.length >= max) {
        showToast('当前时长最多 ' + max + ' 个动作，请先取消一个');
        return;
      }
      state.moves = state.moves.concat(id);
      if (move.chair && state.kind === 'video' && ENGINE.usesStartPose(state)) {
        state.startPoseId = 'chair';
      }
    }
    sync();
  }

  function recommendMoves() {
    const genre = ENGINE.getGenre(state.genreId);
    if (!genre) return;
    state.moves = (genre.moves || []).slice();
    if (state.genreId === 'chair' && state.kind === 'video' && ENGINE.usesStartPose(state)) {
      state.startPoseId = 'chair';
    }
    sync({ toast: '已填入推荐动作' });
  }

  function applyPreset(id) {
    const preset = ENGINE.getPreset(id);
    if (!preset) return;
    const status = ENGINE.getPresetStatus(preset, state);
    if (!status.ok) {
      showToast(status.reason || '当前设置下不能套用这个模板');
      return;
    }
    state = ENGINE.applyPreset(state, preset);
    sync({ toast: '已套用模板：' + preset.name });
  }

  function setSimple(field, value) {
    state[field] = value;
    sync();
  }

  function resetAll() {
    if (!window.confirm('重置当前所有选择？')) return;
    state = ENGINE.makeDefaultState();
    currentStep = 0;
    clearAllReferenceImages();
    render();
    saveState();
    updateHash();
    centerActiveStep('smooth');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    showToast('已重置为默认方案');
  }

  function switchToCharacter() {
    if (state.kind !== 'video' || !ENGINE.locksVisuals(state)) return;
    const platform = ENGINE.getPlatform(state.platformId);
    if (!platform || platform.refModes.indexOf('character') === -1) {
      setStep(0, { scroll: true });
      showToast('当前平台不支持角色参考，请回到目标步骤切换参考关系');
      return;
    }
    state.refMode = 'character';
    sync({ toast: '已改为角色参考，造型与场景设置现在生效' });
  }

  /* ---------------------------------------------------------------- */
  /* reference slots (local preview only)                             */
  /* ---------------------------------------------------------------- */

  function clearRefImageByKey(key) {
    const image = refImages[key];
    if (image && image.url) window.URL.revokeObjectURL(image.url);
    refImages[key] = null;
  }

  function clearAllReferenceImages() {
    Object.keys(refImages).forEach(function (key) {
      clearRefImageByKey(key);
    });
    pendingRefSlot = null;
  }

  function getReferenceKeysForMode() {
    if (state.kind === 'video') {
      if (state.refMode === 'first_frame') return ['first'];
      if (state.refMode === 'last_frame') return ['last'];
      if (state.refMode === 'first_and_last') return ['first', 'last'];
      if (state.refMode === 'character') return ['character'];
      if (state.refMode === 'multi_ref') {
        return ENGINE.getMultiRefSlots(state).filter(function (slot) { return slot.active; }).map(function (slot) {
          return 'multi:' + slot.index;
        });
      }
    }
    if (state.kind === 'image' && state.refMode === 'reference') return ['character'];
    return [];
  }

  function getReferenceDescriptors() {
    const descriptors = [];
    if (state.kind === 'video') {
      if (state.refMode === 'first_frame') {
        descriptors.push({ key: 'first', title: '首帧', label: 'Picture 1', desc: '视频从这张图开始。' });
      } else if (state.refMode === 'last_frame') {
        descriptors.push({ key: 'last', title: '尾帧', label: 'Picture 1', desc: '视频结束于这张图。' });
      } else if (state.refMode === 'first_and_last') {
        descriptors.push({ key: 'first', title: '首帧', label: 'Picture 1', desc: '视频开头。' });
        descriptors.push({ key: 'last', title: '尾帧', label: 'Picture 2', desc: '视频结尾。' });
      } else if (state.refMode === 'character') {
        descriptors.push({ key: 'character', title: '角色参考', label: 'Picture 1', desc: '保留五官和身材比例。' });
      } else if (state.refMode === 'multi_ref') {
        ENGINE.getMultiRefSlots(state).forEach(function (slot) {
          descriptors.push({
            key: 'multi:' + slot.index,
            title: slot.roleInfo.name,
            label: slot.active ? 'Picture ' + slot.pictureIndex : '未启用',
            desc: slot.roleInfo.desc,
            active: slot.active,
            toggleIndex: slot.index
          });
        });
      }
    } else if (state.kind === 'image' && state.refMode === 'reference') {
      descriptors.push({ key: 'character', title: '角色参考', label: 'Picture 1', desc: '保留五官和身材比例。' });
    }
    return descriptors;
  }

  function getReferenceModeHint() {
    if (state.kind === 'video') {
      if (state.refMode === 'first_frame') return '1 张 · 首帧';
      if (state.refMode === 'last_frame') return '1 张 · 尾帧';
      if (state.refMode === 'first_and_last') return '2 张 · 首帧 / 尾帧';
      if (state.refMode === 'character') return '1 张 · 角色参考';
      if (state.refMode === 'multi_ref') return 'H3 Ref2VA · 按角色启用';
    }
    if (state.kind === 'image' && state.refMode === 'reference') return '1 张 · 角色参考';
    return '';
  }

  function uploadReferenceSlot(key) {
    pendingRefSlot = key;
    const input = $('refImageInput');
    if (!input) return;
    input.value = '';
    input.click();
  }

  function removeReferenceSlot(key) {
    if (!refImages[key]) return;
    clearRefImageByKey(key);
    renderTarget();
    showToast('已移除参考图');
  }

  function handleReferenceFile(event) {
    const input = event.target;
    const file = input.files && input.files[0];
    if (!file || !pendingRefSlot) {
      input.value = '';
      return;
    }
    if (!file.type || file.type.indexOf('image/') !== 0) {
      showToast('请选择图片文件');
      input.value = '';
      pendingRefSlot = null;
      return;
    }
    const key = pendingRefSlot;
    pendingRefSlot = null;
    clearRefImageByKey(key);
    refImages[key] = {
      url: window.URL.createObjectURL(file),
      name: file.name
    };
    input.value = '';
    renderTarget();
    showToast('参考图已加载（仅在本机预览）');
  }

  function toggleMultiRefSlot(index, active) {
    const next = state.multiRefs.map(function (entry, entryIndex) {
      return entryIndex === index ? Object.assign({}, entry, { active: active }) : entry;
    });
    if (!next.some(function (entry) { return entry.active; })) {
      showToast('至少保留一个参考角色');
      renderTarget();
      return;
    }
    state.multiRefs = next;
    sync();
  }

  function renderReferenceSlots() {
    const descriptors = getReferenceDescriptors();
    const group = $('referenceImagesGroup');
    if (!group) return;
    group.hidden = descriptors.length === 0;
    $('referenceSlots').classList.toggle('is-multi', state.refMode === 'multi_ref');
    $('referenceImagesHint').textContent = getReferenceModeHint();
    if (!descriptors.length) {
      $('referenceSlots').innerHTML = '';
      return;
    }

    $('referenceSlots').innerHTML = descriptors.map(function (descriptor) {
      const image = refImages[descriptor.key];
      const isActive = descriptor.active !== false;
      const label = descriptor.label || '';
      const toggle = typeof descriptor.toggleIndex === 'number'
        ? '<label class="switch" title="启用或停用这个参考角色">' +
            '<input type="checkbox" data-ref-toggle="' + descriptor.toggleIndex + '" ' +
            (isActive ? 'checked ' : '') + 'aria-label="启用 ' + esc(descriptor.title) + ' 参考">' +
            '<span class="switch-track" aria-hidden="true"></span>' +
          '</label>'
        : '';
      return '<div class="ref-slot ' + (isActive ? '' : 'is-inactive') + '" data-ref-key="' + esc(descriptor.key) + '">' +
        '<div class="ref-slot-head">' +
          '<div class="ref-slot-title"><strong>' + esc(descriptor.title) + '</strong>' +
            (label ? '<span class="ref-slot-label">' + esc(label) + '</span>' : '') +
          '</div>' +
          toggle +
        '</div>' +
        (descriptor.desc ? '<p class="ref-slot-desc">' + esc(descriptor.desc) + '</p>' : '') +
        '<div class="ref-slot-body">' +
          '<div class="ref-slot-thumb">' +
            (image ? '<img src="' + esc(image.url) + '" alt="' + esc(descriptor.title) + ' 预览">' : '＋') +
          '</div>' +
          '<div class="ref-slot-meta">' +
            '<strong>' + (image ? esc(image.name) : '尚未选择图片') + '</strong>' +
            '<span>' + (image ? '仅本地预览' : '只在本机读取') + '</span>' +
            '<div class="ref-slot-actions">' +
              '<button class="btn btn-small btn-ghost" type="button" data-ref-action="upload" data-ref-key="' + esc(descriptor.key) + '">' +
                (image ? '更换图片' : '选择图片') +
              '</button>' +
              (image ? '<button class="btn btn-small btn-ghost" type="button" data-ref-action="remove" data-ref-key="' + esc(descriptor.key) + '">移除</button>' : '') +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';
    }).join('');
  }

  function getReferenceCoverageText() {
    const keys = getReferenceKeysForMode();
    if (!keys.length) return '';
    const loaded = keys.filter(function (key) { return Boolean(refImages[key]); }).length;
    return '已选参考图 ' + loaded + ' / ' + keys.length + ' 张。';
  }

  /* ---------------------------------------------------------------- */
  /* render: target                                                   */
  /* ---------------------------------------------------------------- */

  function renderTarget() {
    const platform = ENGINE.getPlatform(state.platformId);
    const platformList = DATA.platforms.filter(function (item) { return item.kind === state.kind; });
    const frameMode = state.kind === 'video' && ENGINE.locksVisuals(state);

    renderChoiceGrid($('kindGrid'), DATA.kinds, {
      isSelected: function (item) { return item.id === state.kind; },
      onSelect: setKind,
      getSub: function (item) { return item.en; },
      getSwatch: function (item) {
        return item.id === 'video'
          ? 'linear-gradient(135deg,#ff3d81,#6d2bff)'
          : 'linear-gradient(135deg,#f6c56b,#ff7a59)';
      },
      getDesc: function (item) { return item.desc; }
    });

    renderChoiceGrid($('platformGrid'), platformList, {
      isSelected: function (item) { return item.id === state.platformId; },
      onSelect: setPlatform,
      getSub: function () { return ''; },
      getBadges: function (item) {
        const tags = [
          { text: item.recommendedLang === 'zh' ? '中文优先' : '英文优先', className: 'tag-accent' }
        ];
        if (item.audio) tags.push({ text: '音频', className: '' });
        if (item.refModes.indexOf('first_and_last') !== -1 || item.refModes.indexOf('multi_ref') !== -1) {
          tags.push({ text: '多模式', className: 'tag-warn' });
        } else if (item.refModes.indexOf('first_frame') !== -1) {
          tags.push({ text: '首帧', className: '' });
        }
        return tags;
      }
    });

    const kindLabel = state.kind === 'video' ? '视频' : '图片';
    $('platformHint').textContent = kindLabel + '平台 · 推荐' +
      (platform.recommendedLang === 'zh' ? '中文' : '英文') +
      (platform.audio ? ' · 支持音频' : ' · 无音频');
    $('platformNote').textContent = platform.desc + ' ' + platform.note;

    $('durationGroup').hidden = state.kind !== 'video';
    if (state.kind === 'video') {
      renderPills($('durationGrid'), platform.durations.map(function (duration) {
        return { value: duration, label: duration + ' 秒' };
      }), state.duration, function (value) {
        setSimple('duration', Number(value));
      });
    }

    renderPills($('aspectGrid'), platform.aspects.map(function (aspect) {
      return { value: aspect, label: aspect };
    }), state.aspect, function (value) {
      setSimple('aspect', value);
    });

    const refModes = DATA.refModes.filter(function (mode) {
      return platform.refModes.indexOf(mode.id) !== -1;
    });
    renderChoiceGrid($('refModeGrid'), refModes, {
      isSelected: function (item) { return item.id === state.refMode; },
      onSelect: setRefMode,
      getSub: function (item) { return item.nameEn; },
      getDesc: function (item) { return item.desc; }
    });

    const refMode = ENGINE.getRefMode(state.refMode);
    let refNote = refMode ? refMode.desc : '';
    if (state.refMode === 'first_frame') {
      refNote += ' 首帧模式会锁定造型、场景、光线和构图；动作仍可编排。';
    } else if (state.refMode === 'last_frame') {
      refNote += ' 尾帧模式锁定结尾的外观、场景、光线和构图；前面的动作从选定起始姿态向它收敛。';
    } else if (state.refMode === 'first_and_last') {
      refNote += ' 首尾帧模式用两张图固定开头和结尾；外观、场景和构图从两张图继承，中间动作由动作链补全。';
    } else if (state.refMode === 'character') {
      refNote += ' 只继承五官和身材比例；造型、场景和动作按你的选择。';
    } else if (state.refMode === 'reference') {
      refNote += ' 只继承五官和身材比例；姿势、服装和场景按你的选择。';
    } else if (state.refMode === 'multi_ref') {
      refNote += ' 多参考图按角色引用；人物参考只覆盖脸与身材比例，服装或场景参考覆盖对应选择，未指定角色仍使用下方造型与舞台。';
    } else {
      refNote += ' 完全按你的选择生成。';
    }
    const coverage = getReferenceCoverageText();
    if (coverage) refNote += ' ' + coverage;
    $('refModeNote').textContent = refNote;

    $('firstFrameFields').hidden = !frameMode;
    $('firstFrameFields').classList.toggle('is-single', state.refMode === 'last_frame');
    if (frameMode) {
      $('refFramingLabel').textContent = state.refMode === 'last_frame' ? '尾帧景别' : '首帧景别';
      $('refFramingNote').textContent = state.refMode === 'last_frame'
        ? '最终画面构图由尾帧参考图决定；动作按该景别过滤。'
        : (state.refMode === 'first_and_last'
          ? '按第一张图的构图过滤动作；最终落到第二张图。'
          : '首帧模式会沿用参考图的构图。');
      renderChoiceGrid($('refFramingGrid'), DATA.framings, {
        isSelected: function (item) { return item.id === state.refFraming; },
        onSelect: setRefFraming,
        getSwatch: function (item) { return item.color; },
        getDesc: function (item) { return item.desc; }
      });

      $('refPostureGroup').hidden = !ENGINE.usesRefPosture(state);
      if (ENGINE.usesRefPosture(state)) {
        $('refPostureLabel').textContent = '首帧姿态';
        $('refPostureNote').textContent = '首帧坐姿只安排坐姿动作。';
        renderChoiceGrid($('refPostureGrid'), DATA.refPostures, {
          isSelected: function (item) { return item.id === state.refPosture; },
          onSelect: function (id) { setSimple('refPosture', id); },
          getSub: function (item) { return item.nameEn; }
        });
      }
    }

    renderReferenceSlots();
    $('audioToggleRow').hidden = !(state.kind === 'video' && platform.audio);
    $('includeAudio').checked = Boolean(state.includeAudio);
  }

  /* ---------------------------------------------------------------- */
  /* render: mood                                                     */
  /* ---------------------------------------------------------------- */

  function renderMood() {
    renderChoiceGrid($('genreGrid'), DATA.genres, {
      isSelected: function (item) { return item.id === state.genreId; },
      onSelect: setGenre,
      getStatus: function (item) {
        if (item.id === 'chair' && state.kind === 'video' && ENGINE.usesRefPosture(state) && state.refPosture !== 'seated') {
          return { ok: false, reason: '首帧需为坐姿' };
        }
        return { ok: true, reason: '' };
      },
      getSwatch: function (item) { return item.color; },
      getBadges: function (item) {
        const tags = [{ text: '建议辣度 ' + item.heatHint, className: 'tag-accent' }];
        if (state.kind === 'video') tags.push({ text: item.bpm + ' BPM', className: '' });
        return tags;
      }
    });

    renderChoiceGrid($('heatGrid'), DATA.heatLevels, {
      isSelected: function (item) { return Number(item.id) === Number(state.heat); },
      onSelect: function (id) { setSimple('heat', Number(id)); },
      getSub: function (item) { return item.nameEn; },
      getSwatch: function (item) { return item.color; },
      getBadges: function (item) {
        return [{ text: '辣度 ' + item.id, className: 'tag-accent' }];
      }
    });

    renderChoiceGrid($('expressionGrid'), DATA.expressions, {
      isSelected: function (item) { return item.id === state.expressionId; },
      onSelect: function (id) { setSimple('expressionId', id); },
      getSub: function (item) { return item.nameEn; },
      getBadges: function (item) {
        return item.id === 'auto' ? [{ text: '跟随辣度', className: 'tag-muted' }] : [];
      }
    });

    $('bpmGroup').hidden = state.kind !== 'video';
    if (state.kind === 'video') {
      const values = BPM_OPTIONS.concat([Number(state.bpm)]).filter(function (value, index, array) {
        return array.indexOf(value) === index;
      }).sort(function (a, b) { return a - b; });
      populateSelect($('bpmSelect'), values.map(function (value) {
        return { value: value, label: value + ' BPM' };
      }), state.bpm);
    }
  }

  /* ---------------------------------------------------------------- */
  /* render: look                                                     */
  /* ---------------------------------------------------------------- */

  function renderLook() {
    const locked = ENGINE.locksVisuals(state);
    $('lookLock').hidden = !locked;
    const lockStatus = function () {
      return locked ? { ok: false, reason: '参考帧模式继承参考图' } : { ok: true, reason: '' };
    };

    renderChoiceGrid($('outfitGrid'), DATA.outfits, {
      isSelected: function (item) { return item.id === state.outfitId; },
      onSelect: function (id) { setSimple('outfitId', id); },
      getStatus: lockStatus,
      getSwatch: function (item) { return item.swatch; }
    });

    renderChoiceGrid($('hairGrid'), DATA.hairstyles, {
      isSelected: function (item) { return item.id === state.hairId; },
      onSelect: function (id) { setSimple('hairId', id); },
      getStatus: lockStatus
    });

    renderChoiceGrid($('makeupGrid'), DATA.makeups, {
      isSelected: function (item) { return item.id === state.makeupId; },
      onSelect: function (id) { setSimple('makeupId', id); },
      getStatus: lockStatus
    });
  }

  /* ---------------------------------------------------------------- */
  /* render: stage                                                    */
  /* ---------------------------------------------------------------- */

  function renderStage() {
    const locked = ENGINE.locksVisuals(state);
    $('stageLock').hidden = !locked;
    const lockStatus = function () {
      return locked ? { ok: false, reason: '参考帧模式继承参考图' } : { ok: true, reason: '' };
    };

    renderChoiceGrid($('sceneGrid'), DATA.scenes, {
      isSelected: function (item) { return item.id === state.sceneId; },
      onSelect: function (id) { setSimple('sceneId', id); },
      getStatus: lockStatus,
      getSwatch: function (item) { return item.swatch; }
    });

    renderChoiceGrid($('lightingGrid'), DATA.lightings, {
      isSelected: function (item) { return item.id === state.lightingId; },
      onSelect: function (id) { setSimple('lightingId', id); },
      getStatus: lockStatus,
      getSwatch: function (item) { return item.swatch; }
    });

    renderChoiceGrid($('colorGrid'), DATA.colors, {
      isSelected: function (item) { return item.id === state.colorId; },
      onSelect: function (id) { setSimple('colorId', id); },
      getStatus: lockStatus,
      getSwatch: function (item) { return item.swatch; }
    });
  }

  /* ---------------------------------------------------------------- */
  /* render: camera                                                   */
  /* ---------------------------------------------------------------- */

  function renderCamera() {
    const frameLocked = ENGINE.locksVisuals(state);
    const lockedStatus = function () {
      return frameLocked ? { ok: false, reason: '参考帧模式继承参考图' } : { ok: true, reason: '' };
    };

    $('cameraLock').hidden = !frameLocked;

    renderChoiceGrid($('framingGrid'), DATA.framings, {
      isSelected: function (item) { return item.id === state.framing; },
      onSelect: function (id) { setSimple('framing', id); },
      getStatus: lockedStatus,
      getSwatch: function (item) { return item.color; }
    });

    const framing = ENGINE.getFraming(ENGINE.getEffectiveFraming(state));
    if (frameLocked) {
      if (state.refMode === 'first_frame') {
        $('framingNote').textContent = '首帧模式：景别继承参考图（' + framing.name + '）。';
      } else if (state.refMode === 'last_frame') {
        $('framingNote').textContent = '尾帧模式：最终景别落到参考图（' + framing.name + '）。';
      } else {
        $('framingNote').textContent = '首尾帧模式：按首帧景别（' + framing.name + '）过滤动作，最终落到第二张图。';
      }
    } else if (state.kind === 'video') {
      $('framingNote').textContent = '当前景别下，动作库会自动禁用不可见动作。';
    } else {
      $('framingNote').textContent = '静态写真按所选景别取景；与景别冲突的姿势会被禁用。';
    }

    renderChoiceGrid($('angleGrid'), DATA.angles, {
      isSelected: function (item) { return item.id === state.angleId; },
      onSelect: function (id) { setSimple('angleId', id); },
      getStatus: lockedStatus
    });

    $('cameraMoveGroup').hidden = state.kind !== 'video';
    if (state.kind === 'video') {
      renderChoiceGrid($('cameraGrid'), DATA.cameras, {
        isSelected: function (item) { return item.id === state.cameraId; },
        onSelect: function (id) { setSimple('cameraId', id); },
        getStatus: function (item) {
          return ENGINE.getCameraStatus(item, state);
        }
      });
      $('cameraNote').textContent = frameLocked
        ? '参考帧模式只允许改运镜，构图、角度和焦段继承参考图。'
        : '只选一个运镜；当前景别不支持的运动会置灰。';
    }

    populateSelect($('lensSelect'), DATA.lenses.map(function (item) {
      return { value: item.id, label: item.name + (item.nameEn && item.id !== 'auto' ? ' · ' + item.nameEn : '') };
    }), state.lensId);
    $('lensSelect').disabled = frameLocked;

    $('dofGroup').hidden = state.kind !== 'image';
    if (state.kind === 'image') {
      populateSelect($('dofSelect'), DATA.dofs.map(function (item) {
        return { value: item.id, label: item.name + (item.nameEn && item.id !== 'auto' ? ' · ' + item.nameEn : '') };
      }), state.dofId);
    }
  }

  /* ---------------------------------------------------------------- */
  /* render: action                                                   */
  /* ---------------------------------------------------------------- */

  function nearestPlatformDuration(preset) {
    const platform = ENGINE.getPlatform(state.platformId);
    if (!platform || !platform.durations.length) return preset.duration;
    return platform.durations.reduce(function (best, value) {
      if (best === null) return value;
      return Math.abs(value - preset.duration) < Math.abs(best - preset.duration) ? value : best;
    }, null);
  }

  function isPresetActive(preset) {
    if (state.genreId !== preset.genreId) return false;
    if (Number(state.duration) !== Number(nearestPlatformDuration(preset))) return false;
    if (Number(state.bpm) !== Number(preset.bpm)) return false;
    const current = state.moves.slice().sort();
    const presetMoves = preset.moves.slice().sort();
    return current.length === presetMoves.length &&
      current.every(function (id, index) { return id === presetMoves[index]; });
  }

  function renderAction() {
    const video = state.kind === 'video';
    $('videoAction').hidden = !video;
    $('imageAction').hidden = video;

    if (video) {
      const noStartPose = !ENGINE.usesStartPose(state);
      const genre = ENGINE.getGenre(state.genreId);
      const framing = ENGINE.getFraming(ENGINE.getEffectiveFraming(state));
      const max = ENGINE.maxMoves(state.duration);
      const recommended = new Set(ENGINE.getMoveRecommendationIds(state));

      renderChoiceGrid($('presetGrid'), DATA.presets, {
        isSelected: isPresetActive,
        onSelect: applyPreset,
        getSub: function (item) { return item.nameEn; },
        getStatus: function (item) { return ENGINE.getPresetStatus(item, state); },
        getBadges: function (item) {
          const info = ENGINE.getPresetInfo(item, state);
          const genreInfo = ENGINE.getGenre(item.genreId);
          return [
            { text: genreInfo ? genreInfo.name : '—', className: 'tag-accent' },
            { text: item.duration + 's', className: '' },
            { text: ENGINE.getFraming(info.framing).name, className: '' }
          ];
        }
      });

      $('startPoseGroup').hidden = noStartPose;
      $('firstFramePoseNote').hidden = !noStartPose;
      if (noStartPose) {
        $('firstFramePoseNote').textContent = state.refMode === 'first_and_last'
          ? '首尾帧模式从第一张参考图的姿势开始，最终落到第二张图；不需要另选起始姿态。'
          : '首帧模式从参考图中的当前姿势开始，不需要另选起始姿态。';
      }
      if (!noStartPose) {
        renderChoiceGrid($('startPoseGrid'), DATA.startPoses, {
          isSelected: function (item) { return item.id === state.startPoseId; },
          onSelect: function (id) { setSimple('startPoseId', id); },
          getStatus: function (item) { return ENGINE.getStartPoseStatus(item, state); },
          getBadges: function (item) {
            const tags = [{ text: NEED_LABEL[item.need] || item.need, className: 'tag-muted' }];
            if (item.chair) tags.push({ text: '椅子舞', className: 'tag-warn' });
            return tags;
          }
        });
      }

      $('moveHint').textContent = '可见范围：' + framing.name + ' · 推荐：' + (genre ? genre.name : '—');
      renderChoiceGrid($('moveGrid'), DATA.moves, {
        isSelected: function (item) { return state.moves.indexOf(item.id) !== -1; },
        onSelect: setMove,
        getStatus: function (item) { return ENGINE.getMoveStatus(item, state); },
        getSwatch: function (item) { return REGION_SWATCH[item.region] || ''; },
        getBadges: function (item) {
          const tags = [];
          if (recommended.has(item.id)) tags.push({ text: '推荐', className: 'tag-accent' });
          tags.push({ text: DATA.regions[item.region] || item.region, className: 'tag-muted' });
          tags.push({ text: '难度 ' + '●'.repeat(item.diff) + '○'.repeat(Math.max(0, 3 - item.diff)), className: '' });
          if (item.chair) tags.push({ text: '需椅子', className: 'tag-warn' });
          return tags;
        }
      });

      $('moveCount').textContent = '已选 ' + state.moves.length + ' / ' + max;
      $('moveLimitNote').textContent = '最多 ' + max + ' 个动作，按时间码顺序执行。';
      $('recommendMovesBtn').disabled = false;
      $('finalHoldRow').hidden = false;
      $('finalHold').checked = Boolean(state.finalHold);
    } else {
      renderChoiceGrid($('poseGrid'), DATA.poses, {
        isSelected: function (item) { return item.id === state.poseId; },
        onSelect: function (id) { setSimple('poseId', id); },
        getStatus: function (item) { return ENGINE.getPoseStatus(item, state); },
        getBadges: function (item) {
          const tags = [{ text: NEED_LABEL[item.need] || item.need, className: 'tag-muted' }];
          (item.props || []).forEach(function (prop) {
            tags.push({ text: PROP_LABEL[prop] || prop, className: 'tag-warn' });
          });
          return tags;
        }
      });
    }
  }

  /* ---------------------------------------------------------------- */
  /* render: sidebar + result                                         */
  /* ---------------------------------------------------------------- */

  function summaryRows() {
    return ENGINE.getSummary(state);
  }

  function renderSidebar() {
    const rows = summaryRows();
    $('summaryList').innerHTML = rows.map(function (row) {
      return '<div class="summary-row"><span class="summary-label">' + esc(row.label) +
        '</span><span class="summary-value">' + esc(row.value) + '</span></div>';
    }).join('');

    $('summaryCounter').textContent = (currentStep + 1) + ' / ' + STEPS.length;

    let preview;
    if (ENGINE.locksVisuals(state)) {
      preview = 'radial-gradient(circle at 22% 34%, #d8a8b8 0, transparent 55%), ' +
        'radial-gradient(circle at 78% 28%, #57426a 0, transparent 55%), ' +
        'linear-gradient(140deg, #2a1d2d, #0b0910)';
    } else {
      const outfit = ENGINE.getOutfit(state.outfitId);
      const scene = ENGINE.getScene(state.sceneId);
      const lighting = ENGINE.getLighting(state.lightingId);
      preview = 'radial-gradient(circle at 22% 34%, ' + outfit.color + ' 0, transparent 55%), ' +
        'radial-gradient(circle at 78% 28%, ' + scene.color + ' 0, transparent 55%), ' +
        'linear-gradient(140deg, ' + lighting.color + ', #0b0910)';
    }
    $('summaryPreview').style.background = preview;
  }

  function promptCardHtml(lang, data) {
    const label = lang === 'zh' ? '中文版' : 'English';
    const recommended = data.recommended
      ? '<span class="prompt-badge">推荐</span>'
      : '';
    const copyLabel = data.separateNegative ? '复制正向' : '复制';
    const note = data.note ? '<p class="prompt-note">' + esc(data.note) + '</p>' : '';
    const negative = data.separateNegative
      ? '<div class="negative-block">' +
          '<div class="negative-head"><strong>Negative prompt</strong>' +
          '<button class="btn btn-ghost btn-small" type="button" data-act="copy-negative" data-lang="' + lang + '">复制负面</button></div>' +
          '<p class="negative-text">' + esc(data.negative) + '</p>' +
        '</div>'
      : '';
    return '<div class="prompt-card ' + (data.recommended ? 'is-recommended' : '') + '">' +
      '<div class="prompt-card-head">' +
        '<div class="prompt-title">' + label + ' ' + recommended + '</div>' +
        '<div class="prompt-copy-wrap">' +
          '<button class="btn btn-ghost btn-small" type="button" data-act="copy" data-lang="' + lang + '">' + copyLabel + '</button>' +
        '</div>' +
      '</div>' +
      '<div class="prompt-body"><pre class="prompt-text">' + esc(data.text) + '</pre></div>' +
      note +
      negative +
    '</div>';
  }

  function renderResult() {
    const result = ENGINE.generate(state);
    lastResult = result;
    const platform = result.platform;
    const summary = result.summary;
    const chips = summary.map(function (row) {
      return '<span class="chip"><b>' + esc(row.label) + '</b> ' + esc(row.value) + '</span>';
    }).join('');

    let footerNote = '';
    if (result.meta.frameAnchored) footerNote += '参考帧模式：造型、场景、光线和构图继承参考图。 ';
    if (result.meta.multiRef) footerNote += '多参考图：角色引用优先，未指定角色仍按造型与舞台选择。 ';
    if (result.meta.separateNegative) footerNote += 'SD 需要分别填写正向和 negative prompt。 ';
    else if (result.meta.h3) footerNote += 'H3 使用固定字段；参考标签以提示词内为准。 ';
    else if (platform.negativeMode === 'flags') footerNote += 'MJ 参数和 --no 已写入提示词末尾。 ';
    else footerNote += '排除项已写入提示词末尾。 ';
    if (result.meta.includeAudio) footerNote += '含 BPM 与音乐建议。 ';

    $('resultArea').innerHTML =
      '<div class="result-head">' +
        '<div>' +
          '<p class="eyebrow">FINAL PROMPT</p>' +
          '<h3>提示词已生成</h3>' +
          '<p>' + esc(platform.name) + ' · ' + esc(state.kind === 'video' ? '视频' : '静态写真') +
            ' · ' + esc(state.aspect) + (state.kind === 'video' ? ' · ' + esc(state.duration) + ' 秒' : '') + '</p>' +
        '</div>' +
        '<div class="result-head-actions">' +
          '<button class="btn btn-ghost btn-small" type="button" data-act="back">← 返回修改</button>' +
          '<button class="btn btn-primary btn-small" type="button" data-act="download">下载 TXT</button>' +
        '</div>' +
      '</div>' +
      '<div class="result-chips">' + chips + '</div>' +
      '<div class="result-grid">' +
        promptCardHtml('zh', result.zh) +
        promptCardHtml('en', result.en) +
      '</div>' +
      '<div class="result-bottom">' +
        '<p class="field-note">' + esc(footerNote + platform.note) + '</p>' +
        '<button class="btn btn-primary btn-small" type="button" data-act="download">下载 TXT</button>' +
      '</div>';
  }

  /* ---------------------------------------------------------------- */
  /* render: root                                                     */
  /* ---------------------------------------------------------------- */

  function renderStepper() {
    document.querySelectorAll('.step-tab').forEach(function (tab, index) {
      tab.classList.toggle('is-current', index === currentStep);
      tab.classList.toggle('is-past', index < currentStep);
      if (index === currentStep) tab.setAttribute('aria-current', 'step');
      else tab.removeAttribute('aria-current');
    });
    $('progressBar').style.width = (((currentStep + 1) / STEPS.length) * 100) + '%';
  }

  function renderPanelVisibility() {
    document.querySelectorAll('.step-panel').forEach(function (panel) {
      panel.hidden = Number(panel.getAttribute('data-step')) !== currentStep;
    });
  }

  function renderPanelHeader() {
    const step = STEPS[currentStep];
    $('panelHead').hidden = currentStep === STEPS.length - 1;
    $('panelKicker').textContent = step.kicker;
    $('panelTitle').textContent = step.title;
    $('panelDesc').textContent = step.desc;
  }

  function renderFooter() {
    $('prevBtn').disabled = currentStep === 0;
    const last = currentStep === STEPS.length - 1;
    $('nextBtn').hidden = last;
    $('nextBtn').textContent = currentStep === STEPS.length - 2 ? '生成提示词 →' : '下一步 →';
    $('footerHint').textContent = STEPS[currentStep].footer;
    $('generateBtn').innerHTML = last
      ? '下载 TXT <span aria-hidden="true">↓</span>'
      : '生成提示词 <span aria-hidden="true">→</span>';
  }

  function updateLockButtons() {
    const platform = ENGINE.getPlatform(state.platformId);
    const canCharacter = platform && platform.refModes.indexOf('character') !== -1;
    ['lookLock', 'stageLock', 'cameraLock'].forEach(function (id) {
      const banner = $(id);
      if (!banner) return;
      const button = banner.querySelector('[data-action="switch-character"]');
      if (button) button.hidden = !canCharacter;
    });
  }

  function render() {
    renderStepper();
    renderPanelVisibility();
    renderPanelHeader();
    renderTarget();
    renderMood();
    renderLook();
    renderStage();
    renderCamera();
    renderAction();
    renderSidebar();
    renderFooter();
    updateLockButtons();
    if (currentStep === STEPS.length - 1) renderResult();
  }

  /* ---------------------------------------------------------------- */
  /* copy / download                                                  */
  /* ---------------------------------------------------------------- */

  function fallbackCopy(text) {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-1000px';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (error) { ok = false; }
    document.body.removeChild(textarea);
    return ok;
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (error) {
      /* fall through to execCommand */
    }
    return fallbackCopy(text);
  }

  function downloadResult() {
    if (!lastResult) return;
    const platform = lastResult.platform;
    const lines = [];
    lines.push('HOT DANCE PROMPT STUDIO');
    lines.push('Platform: ' + platform.name);
    lines.push('Kind: ' + (state.kind === 'video' ? 'Video' : 'Image'));
    lines.push('Aspect: ' + state.aspect);
    if (state.kind === 'video') lines.push('Duration: ' + state.duration + 's');
    lines.push('Dance: ' + (ENGINE.getGenre(state.genreId).nameEn || ''));
    lines.push('Heat: ' + state.heat);
    if (state.refMode !== 'none') {
      const mode = ENGINE.getRefMode(state.refMode);
      lines.push('Reference mode: ' + (mode ? mode.nameEn : state.refMode));
      if (state.refMode === 'multi_ref') {
        lines.push('Reference roles: ' + ENGINE.getMultiRefPlan(state).map(function (item) {
          return item.roleInfo.nameEn + '(' + item.pictureLabel + ')';
        }).join(', '));
      }
    }
    lines.push('');
    lines.push('--- 中文版 ---');
    lines.push(lastResult.zh.text);
    if (lastResult.zh.separateNegative) {
      lines.push('');
      lines.push('Negative prompt:');
      lines.push(lastResult.zh.negative);
    }
    lines.push('');
    lines.push('--- English ---');
    lines.push(lastResult.en.text);
    if (lastResult.en.separateNegative) {
      lines.push('');
      lines.push('Negative prompt:');
      lines.push(lastResult.en.negative);
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'hot-dance-prompt-' + platform.id + '-' + state.aspect.replace(':', 'x') + '.txt';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
    showToast('TXT 已开始下载');
  }

  /* ---------------------------------------------------------------- */
  /* events                                                           */
  /* ---------------------------------------------------------------- */

  function bindEvents() {
    $('stepper').addEventListener('click', function (event) {
      const tab = event.target.closest('.step-tab');
      if (!tab) return;
      setStep(Number(tab.getAttribute('data-step')), { scroll: false });
    });

    $('prevBtn').addEventListener('click', function () {
      if (currentStep > 0) setStep(currentStep - 1, { scroll: true });
    });

    $('nextBtn').addEventListener('click', function () {
      if (currentStep < STEPS.length - 1) setStep(currentStep + 1, { scroll: true });
    });

    $('generateBtn').addEventListener('click', function () {
      if (currentStep === STEPS.length - 1) {
        downloadResult();
        return;
      }
      setStep(STEPS.length - 1, { scroll: true });
    });

    $('resetBtn').addEventListener('click', resetAll);

    $('includeAudio').addEventListener('change', function (event) {
      state.includeAudio = event.target.checked;
      sync();
    });

    $('bpmSelect').addEventListener('change', function (event) {
      state.bpm = Number(event.target.value);
      sync();
    });

    $('lensSelect').addEventListener('change', function (event) {
      setSimple('lensId', event.target.value);
    });

    $('dofSelect').addEventListener('change', function (event) {
      setSimple('dofId', event.target.value);
    });

    $('finalHold').addEventListener('change', function (event) {
      state.finalHold = event.target.checked;
      sync();
    });

    $('recommendMovesBtn').addEventListener('click', recommendMoves);

    $('referenceSlots').addEventListener('click', function (event) {
      const button = event.target.closest('[data-ref-action]');
      if (!button) return;
      const action = button.getAttribute('data-ref-action');
      const key = button.getAttribute('data-ref-key');
      if (action === 'upload') uploadReferenceSlot(key);
      else if (action === 'remove') removeReferenceSlot(key);
    });

    $('referenceSlots').addEventListener('change', function (event) {
      const input = event.target.closest('[data-ref-toggle]');
      if (!input) return;
      toggleMultiRefSlot(Number(input.getAttribute('data-ref-toggle')), input.checked);
    });

    $('refImageInput').addEventListener('change', handleReferenceFile);

    document.addEventListener('click', function (event) {
      const action = event.target.closest('[data-action]');
      if (action && action.getAttribute('data-action') === 'switch-character') {
        switchToCharacter();
      }
    });

    $('resultArea').addEventListener('click', async function (event) {
      const button = event.target.closest('[data-act]');
      if (!button || !lastResult) return;
      const act = button.getAttribute('data-act');

      if (act === 'copy' || act === 'copy-negative') {
        const lang = button.getAttribute('data-lang');
        const data = lastResult[lang];
        if (!data) return;
        const text = act === 'copy' ? data.text : data.negative;
        const ok = await copyText(text);
        showToast(ok ? (act === 'copy' ? (lang === 'zh' ? '中文版已复制' : 'English copied') : 'Negative prompt 已复制') : '复制失败，请手动选择文本');
        return;
      }

      if (act === 'download') {
        downloadResult();
        return;
      }

      if (act === 'back') {
        setStep(STEPS.length - 2, { scroll: true });
      }
    });

    window.addEventListener('hashchange', function () {
      const index = parseHash();
      if (index !== null && index !== currentStep) {
        currentStep = index;
        render();
        centerActiveStep('smooth');
      }
    });
  }

  function init() {
    state = ENGINE.normalizeState(state);
    buildStepper();
    bindEvents();
    const hashStep = parseHash();
    if (hashStep !== null) currentStep = hashStep;
    render();
    updateHash();
    centerActiveStep('auto');
  }

  init();
})();
