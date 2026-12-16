/* MiniMax H3 Hot Dance Storyboard Studio - prompt engine
 * Pure data -> state normalization and H3 prompt generation.
 * No DOM, no external calls. Works in browser and Node.
 *
 * Structure follows the public MiniMax H3 guidance: shot table first, then
 * integrated_multimodal_description (timeline) + overall_soundscape +
 * non_diegetic_music, or the six-field Ref2VA format for reference modes.
 */

(function (global) {
  const DATA = global.HOT_DANCE_DATA || (typeof require !== 'undefined' ? require('./data.js') : null);
  if (!DATA) throw new Error('HOT_DANCE_DATA is missing');

  const FRAME_RANK = { close: 1, waist: 2, knee: 3, full: 4 };
  const NEED_LABEL = { close: '特写', waist: '半身', knee: '膝上', full: '全身' };

  const DEFAULT_STATE = {
    version: 2,
    kind: 'video',
    platformId: 'h3',
    duration: 8,
    aspect: '9:16',
    refMode: 'none',
    refFraming: 'full',
    refPosture: 'standing',
    visualRecognition: {
      status: 'idle',
      source: '',
      mode: '',
      error: '',
      values: null,
      at: 0
    },
    includeAudio: true,
    genreId: 'girlgroup_stage',
    heat: 2,
    expressionId: 'auto',
    bpm: 120,
    outfitId: 'stage_bodysuit',
    hairId: 'long_straight',
    makeupId: 'red_lip',
    sceneId: 'stage',
    lightingId: 'overhead',
    colorId: 'fancam',
    outfitCustom: '',
    hairCustom: '',
    makeupCustom: '',
    sceneCustom: '',
    lightingCustom: '',
    colorCustom: '',
    framing: 'full',
    angleId: 'eye_level',
    cameraId: 'slow_push',
    lensId: 'auto',
    startPoseId: 'front',
    moves: ['side_step', 'shoulder_pop', 'point_camera', 'quarter_turn'],
    finalHold: true,
    multiRefs: [
      { id: 1, role: 'person', active: true }
    ],
    storyboard: {
      templateId: 'establish_action_close',
      shotCount: 3,
      shots: []
    }
  };

  const CAMERA_SENTENCE_EN = {
    static: 'The camera holds a static shot.',
    slow_push: 'The camera pushes in slowly.',
    slow_truck: 'The camera trucks slowly to the side.',
    arc: 'The camera arcs gently around her.',
    tilt_up: 'The camera tilts up slowly from a low position.',
    pull_back: 'The camera pulls back slowly.',
    handheld: 'The camera has a subtle handheld energy.'
  };

  const CAMERA_SENTENCE_ZH = {
    static: '镜头保持固定',
    slow_push: '镜头缓慢推近',
    slow_truck: '镜头缓慢向侧面横移',
    arc: '镜头轻微绕着她移动',
    tilt_up: '镜头从低处缓慢上摇',
    pull_back: '镜头缓慢拉远',
    handheld: '镜头带一点轻微的手持晃动'
  };

  function clone(value) { return JSON.parse(JSON.stringify(value)); }

  function makeDefaultState() {
    const s = clone(DEFAULT_STATE);
    s.storyboard.shots = buildStoryboardShots(s, s.storyboard.templateId, s.storyboard.shotCount);
    return s;
  }

  function list(name) { return DATA[name] || []; }

  function find(name, id) {
    return list(name).find(function (item) { return item.id === id; });
  }

  function getPlatform(id) { return find('platforms', id); }
  function getKind(id) { return find('kinds', id); }
  function getGenre(id) { return find('genres', id); }
  function getHeat(id) { return find('heatLevels', Number(id)); }
  function getFraming(id) { return find('framings', id); }
  function getRefMode(id) { return find('refModes', id); }
  function getRefPosture(id) { return find('refPostures', id); }
  function getOutfit(id) { return find('outfits', id); }
  function getHair(id) { return find('hairstyles', id); }
  function getMakeup(id) { return find('makeups', id); }
  function getScene(id) { return find('scenes', id); }
  function getLighting(id) { return find('lightings', id); }
  function getColor(id) { return find('colors', id); }

  const CUSTOM_ID = 'custom';
  const CUSTOM_LOOK_FIELDS = {
    outfit: { idKey: 'outfitId', textKey: 'outfitCustom', dataKey: 'outfits', fallbackId: 'stage_bodysuit' },
    hair: { idKey: 'hairId', textKey: 'hairCustom', dataKey: 'hairstyles', fallbackId: 'long_straight' },
    makeup: { idKey: 'makeupId', textKey: 'makeupCustom', dataKey: 'makeups', fallbackId: 'red_lip' },
    scene: { idKey: 'sceneId', textKey: 'sceneCustom', dataKey: 'scenes', fallbackId: 'stage' },
    lighting: { idKey: 'lightingId', textKey: 'lightingCustom', dataKey: 'lightings', fallbackId: 'overhead' },
    color: { idKey: 'colorId', textKey: 'colorCustom', dataKey: 'colors', fallbackId: 'fancam' }
  };

  function cleanCustomText(value) {
    return String(value == null ? '' : value).replace(/[\r\n\t]+/g, ' ').replace(/\s{2,}/g, ' ').trim().slice(0, 200);
  }

  // Resolve a look/stage item; when the user chose "自定义" and typed text,
  // the text becomes both the zh and en description used in the H3 prompt.
  function resolveLook(state, name) {
    const field = CUSTOM_LOOK_FIELDS[name];
    if (!field || !state) return null;
    const text = cleanCustomText(state[field.textKey]);
    if (state[field.idKey] === CUSTOM_ID && text) {
      return {
        id: CUSTOM_ID,
        name: '自定义·' + (text.length > 16 ? text.slice(0, 16) + '…' : text),
        nameEn: 'Custom',
        desc: text,
        zh: text,
        en: text,
        color: '#4c3a56',
        swatch: 'linear-gradient(135deg,#5d476b,#1b1622)'
      };
    }
    return find(field.dataKey, state[field.idKey]) || find(field.dataKey, field.fallbackId) || {};
  }
  function getAngle(id) { return find('angles', id); }
  function getCamera(id) { return find('cameras', id); }
  function getLens(id) { return find('lenses', id); }
  function getDof(id) { return find('dofs', id); }
  function getPose(id) { return find('poses', id); }
  function getStartPose(id) { return find('startPoses', id); }
  function getMove(id) { return find('moves', id); }
  function getPreset(id) { return find('presets', id); }
  function getStoryboardTemplate(id) { return find('storyboardTemplates', id) || list('storyboardTemplates')[0]; }
  function getTransition(id) { return find('shotTransitions', id); }
  function getPosition(id) { return find('screenPositions', id); }

  function getEffectiveFraming(state) {
    if (locksVisuals(state)) return state.refFraming;
    return state.framing;
  }

  function isFirstFrame(state) { return state.refMode === 'first_frame'; }
  function isLastFrame(state) { return state.refMode === 'last_frame'; }
  function isFirstAndLast(state) { return state.refMode === 'first_and_last'; }
  function isMultiRef(state) { return state.refMode === 'multi_ref'; }
  function locksVisuals(state) {
    return ['first_frame', 'last_frame', 'first_and_last'].indexOf(state.refMode) !== -1;
  }
  function usesRefPosture(state) {
    return ['first_frame', 'first_and_last'].indexOf(state.refMode) !== -1;
  }
  function usesStartPose(state) { return !usesRefPosture(state); }
  function isCharacterRef(state) { return state.refMode === 'character'; }

  const MAX_MULTI_REF_IMAGES = 9;

  function normalizeMultiRefs(state) {
    const roles = list('multiRefRoles');
    const roleIds = roles.map(function (role) { return role.id; });
    const fallbackRole = roleIds[0] || 'person';
    const saved = Array.isArray(state.multiRefs) ? state.multiRefs : [];
    const usedIds = {};
    let maxId = 0;
    const entries = saved.slice(0, MAX_MULTI_REF_IMAGES).map(function (item, index) {
      const source = item && typeof item === 'object' ? item : {};
      const role = roleIds.indexOf(source.role) !== -1 ? source.role : (roleIds[index] || fallbackRole);
      let id = Number.isInteger(source.id) && source.id > 0 ? source.id : 0;
      if (!id || usedIds[id]) {
        id = 1;
        while (usedIds[id]) id += 1;
      }
      usedIds[id] = true;
      if (id > maxId) maxId = id;
      return { id: id, role: role, active: true };
    });
    if (!entries.length) return [{ id: 1, role: fallbackRole, active: true }];
    return entries;
  }

  function getMultiRefSlots(state) {
    const roles = list('multiRefRoles');
    const entries = normalizeMultiRefs(state);
    return entries.map(function (entry, index) {
      const roleInfo = find('multiRefRoles', entry.role) || roles[0] || { id: entry.role, name: entry.role, desc: '' };
      return {
        index: index,
        id: entry.id,
        role: entry.role,
        roleInfo: roleInfo,
        active: true,
        pictureIndex: index + 1
      };
    });
  }

  function addMultiRefImage(state) {
    const entries = normalizeMultiRefs(state);
    if (entries.length >= MAX_MULTI_REF_IMAGES) return null;
    const maxId = entries.reduce(function (max, entry) { return Math.max(max, entry.id); }, 0);
    const entry = { id: maxId + 1, role: 'person', active: true };
    state.multiRefs = entries.concat([entry]);
    return entry;
  }

  function removeMultiRefImage(state, id) {
    const entries = normalizeMultiRefs(state);
    if (entries.length <= 1) return false;
    state.multiRefs = entries.filter(function (entry) { return entry.id !== id; });
    return true;
  }

  function setMultiRefImageRole(state, id, role) {
    const roleIds = list('multiRefRoles').map(function (roleInfo) { return roleInfo.id; });
    if (roleIds.indexOf(role) === -1) return false;
    let changed = false;
    state.multiRefs = normalizeMultiRefs(state).map(function (entry) {
      if (entry.id !== id) return entry;
      changed = true;
      return Object.assign({}, entry, { role: role });
    });
    return changed;
  }

  function getMultiRefPlan(state) {
    return getMultiRefSlots(state).filter(function (slot) { return slot.active; }).map(function (slot) {
      return {
        role: slot.role,
        roleInfo: slot.roleInfo,
        pictureIndex: slot.pictureIndex,
        pictureLabel: '<Picture ' + slot.pictureIndex + '>',
        subjectLabel: '<Subject ' + slot.pictureIndex + '>'
      };
    });
  }

  function canSee(need, framing) {
    return (FRAME_RANK[framing] || 0) >= (FRAME_RANK[need] || 0);
  }

  function maxMoves(duration) {
    const d = Number(duration) || 5;
    if (d <= 5) return 3;
    if (d <= 8) return 4;
    return 5;
  }

  function maxShots(duration) {
    const d = Number(duration) || 8;
    if (d <= 5) return 3;
    if (d <= 8) return 4;
    if (d <= 10) return 5;
    return 6;
  }

  function nearestNumber(values, target) {
    if (!values || !values.length) return target;
    const n = Number(target);
    return values.reduce(function (best, value) {
      if (best === null) return value;
      return Math.abs(value - n) < Math.abs(best - n) ? value : best;
    }, null);
  }

  function getMoveStatus(move, state) {
    if (!move) return { ok: false, reason: '不存在的动作' };
    const framing = getEffectiveFraming(state);
    if (!canSee(move.need, framing)) {
      return { ok: false, reason: '需要' + (NEED_LABEL[move.need] || move.need) + '景别' };
    }
    if (move.chair && state.genreId !== 'chair') return { ok: false, reason: '需选择椅子舞' };
    if (usesRefPosture(state)) {
      if (move.chair && state.refPosture !== 'seated') return { ok: false, reason: '首帧需为坐姿' };
      if (move.posture === 'standing' && state.refPosture === 'seated') {
        return { ok: false, reason: '首帧是坐姿，不能做站姿动作' };
      }
    }
    return { ok: true, reason: '' };
  }

  function getStartPoseStatus(pose, state) {
    if (!pose) return { ok: false, reason: '不存在的起始姿态' };
    if (!canSee(pose.need, getEffectiveFraming(state))) {
      return { ok: false, reason: '需要' + (NEED_LABEL[pose.need] || pose.need) + '景别' };
    }
    if (pose.chair && state.genreId !== 'chair') return { ok: false, reason: '需选择椅子舞' };
    return { ok: true, reason: '' };
  }

  function getCameraStatus(camera, state) {
    if (!camera) return { ok: false, reason: '不存在的运镜' };
    const framing = getEffectiveFraming(state);
    if (camera.allowed.indexOf(framing) === -1) return { ok: false, reason: '当前景别不适合这个运镜' };
    return { ok: true, reason: '' };
  }

  function getEffectiveMoves(state) {
    const max = maxMoves(state.duration);
    let ids = (state.moves || []).filter(function (id) {
      const move = getMove(id);
      return move && getMoveStatus(move, state).ok;
    }).slice(0, max);
    if (!ids.length) {
      const genre = getGenre(state.genreId) || list('genres')[0];
      ids = (genre.moves || []).filter(function (id) {
        const move = getMove(id);
        return move && getMoveStatus(move, state).ok;
      }).slice(0, max);
    }
    if (!ids.length) {
      ids = list('moves').filter(function (move) {
        return getMoveStatus(move, state).ok;
      }).slice(0, max).map(function (move) { return move.id; });
    }
    return ids.map(function (id) { return getMove(id); }).filter(Boolean);
  }

  function getCompatibleStartPoses(state) {
    return list('startPoses').filter(function (pose) { return getStartPoseStatus(pose, state).ok; });
  }

  function resolveExpression(state) {
    if (state.expressionId && state.expressionId !== 'auto') {
      return find('expressions', state.expressionId) || find('expressions', 'auto');
    }
    const heat = getHeat(state.heat) || getHeat(2);
    return find('expressions', heat.expression) || find('expressions', 'auto');
  }

  function getPresetFraming(preset) {
    let need = 'close';
    (preset.moves || []).forEach(function (id) {
      const move = getMove(id);
      if (move && FRAME_RANK[move.need] > FRAME_RANK[need]) need = move.need;
    });
    const entry = list('framings').find(function (framing) { return framing.rank === FRAME_RANK[need]; });
    return entry ? entry.id : 'full';
  }

  function getPresetStatus(preset, state) {
    if (!preset) return { ok: false, reason: '不存在的组合' };
    const test = Object.assign({}, state, { genreId: preset.genreId });
    if (usesRefPosture(state) && preset.genreId === 'chair' && state.refPosture !== 'seated') {
      return { ok: false, reason: '首帧需为坐姿' };
    }
    for (const id of preset.moves) {
      const status = getMoveStatus(getMove(id), test);
      if (!status.ok) return status;
    }
    return { ok: true, reason: '' };
  }

  /* ---------------------- storyboard model ------------------------ */

  function buildStoryboardShots(state, templateId, count) {
    const template = getStoryboardTemplate(templateId);
    const moves = (state && state.moves) || [];
    const n = template.single ? 1 : Math.max(2, Math.min(6, Number(count) || template.shots.length));
    const used = [];
    function visibleMoves(framing) {
      return moves.filter(function (id) {
        const move = getMove(id);
        return move && canSee(move.need, framing);
      });
    }
    function pickMove(framing) {
      const visible = visibleMoves(framing);
      const chosen = visible.find(function (id) { return used.indexOf(id) === -1; }) || visible[0] || '';
      if (chosen && used.indexOf(chosen) === -1) used.push(chosen);
      return chosen;
    }
    const shots = Array.from({ length: n }, function (_, index) {
      const base = template.shots[index % template.shots.length] || template.shots[0];
      return {
        role: base.role,
        framing: base.framing,
        cameraId: base.cameraId,
        position: base.position,
        transition: index === 0 ? 'cut' : (base.transition || 'cut'),
        moveId: pickMove(base.framing),
        focus: base.focus || '',
        handoff: base.handoff || ''
      };
    });
    /* 剩余动作并入第一个可见的镜头，避免把半身动作塞进特写。 */
    moves.filter(function (id) { return used.indexOf(id) === -1; }).forEach(function (id) {
      const need = (getMove(id) || {}).need;
      const candidates = shots.filter(function (shot) { return canSee(need, shot.framing); });
      const target = candidates.find(function (shot) { return !shot.extraMoveIds || !shot.extraMoveIds.length; }) || candidates[0];
      if (!target) return;
      target.extraMoveIds = (target.extraMoveIds || []).concat(id);
      used.push(id);
    });
    return shots;
  }

  function normalizeStoryboard(state) {
    const input = state.storyboard || {};
    const template = getStoryboardTemplate(input.templateId);
    const templateId = template.id;
    let count = template.single ? 1 : Math.max(2, Math.min(maxShots(state.duration), Number(input.shotCount) || template.shots.length));
    let saved = Array.isArray(input.shots) ? input.shots : [];
    if (!saved.length || saved.length !== count) saved = buildStoryboardShots(state, templateId, count);
    state.storyboard = {
      templateId: templateId,
      shotCount: count,
      shots: saved.slice(0, count).map(function (raw, index) {
        const base = template.shots[index % template.shots.length] || template.shots[0];
        const framing = getFraming(raw.framing) ? raw.framing : base.framing;
        let camera = getCamera(raw.cameraId);
        if (!camera || camera.allowed.indexOf(framing) === -1) camera = getCamera(base.cameraId);
        if (!camera || camera.allowed.indexOf(framing) === -1) camera = getCamera('static');
        const moveId = getMove(raw.moveId) ? raw.moveId : '';
        const extra = Array.isArray(raw.extraMoveIds)
          ? raw.extraMoveIds.filter(function (id) { return Boolean(getMove(id)); })
          : [];
        return {
          role: base.role,
          framing: framing,
          cameraId: camera ? camera.id : 'static',
          position: getPosition(raw.position) ? raw.position : (base.position || 'center'),
          transition: index === 0 ? 'cut' : (getTransition(raw.transition) ? raw.transition : 'cut'),
          moveId: moveId,
          extraMoveIds: extra,
          focus: typeof raw.focus === 'string' ? raw.focus.slice(0, 160) : '',
          handoff: typeof raw.handoff === 'string' ? raw.handoff.slice(0, 160) : ''
        };
      })
    };
    return state;
  }

  function timecode(seconds) {
    const ms = Math.max(0, Math.round(Number(seconds) * 1000));
    const mm = String(Math.floor(ms / 60000)).padStart(2, '0');
    const ss = String(Math.floor((ms % 60000) / 1000)).padStart(2, '0');
    const rest = String(ms % 1000).padStart(3, '0');
    return mm + ':' + ss + '.' + rest;
  }

  function sec(value) { return (Math.round(value * 10) / 10).toFixed(1); }

  function rangeLabel(start, end) { return sec(start) + '–' + sec(end) + 's'; }

  function getStoryboardPlan(state) {
    const s = normalizeState(state);
    const duration = Number(s.duration);
    const shots = s.storyboard.shots;
    const count = shots.length;
    const slice = duration / count;
    return shots.map(function (shot, index) {
      const start = index * slice;
      const end = index === count - 1 ? duration : (index + 1) * slice;
      const move = getMove(shot.moveId);
      const extraMoves = (shot.extraMoveIds || []).map(function (id) { return getMove(id); }).filter(Boolean);
      const warnings = [];
      if (slice < 2.5 && count > 1) warnings.push('单镜约 ' + sec(slice) + ' 秒，切镜偏快；建议减少镜头数。');
      if (index > 0 && shots[index - 1].framing === shot.framing && shot.transition === 'cut') {
        warnings.push('相邻镜头景别相同且硬切；考虑改用运镜或换一个景别。');
      }
      if (move) {
        const testState = Object.assign({}, s, { refMode: 'none', framing: shot.framing });
        const status = getMoveStatus(move, testState);
        if (!status.ok) warnings.push('动作与景别冲突：' + status.reason);
      }
      const warning = warnings.join(' ');
      return {
        index: index,
        number: index + 1,
        shot: shot,
        role: shot.role,
        start: start,
        end: end,
        range: rangeLabel(start, end),
        timeCode: timecode(start),
        framing: getFraming(shot.framing),
        camera: getCamera(shot.cameraId),
        position: getPosition(shot.position),
        transition: getTransition(shot.transition),
        move: move,
        extraMoves: extraMoves,
        final: index === count - 1,
        warning: warning
      };
    });
  }

  /* ---------------------- state normalization --------------------- */

  function normalizeState(input) {
    const s = Object.assign({}, DEFAULT_STATE, clone(input || {}));
    const platform = getPlatform('h3');
    s.version = 2;
    s.kind = 'video';
    s.platformId = platform.id;

    if (!getGenre(s.genreId)) s.genreId = 'girlgroup_stage';
    s.heat = Number(s.heat);
    if (!getHeat(s.heat)) s.heat = 2;
    if (!find('expressions', s.expressionId)) s.expressionId = 'auto';
    Object.keys(CUSTOM_LOOK_FIELDS).forEach(function (name) {
      const field = CUSTOM_LOOK_FIELDS[name];
      s[field.textKey] = cleanCustomText(s[field.textKey]);
      if (s[field.idKey] !== CUSTOM_ID && !find(field.dataKey, s[field.idKey])) {
        s[field.idKey] = field.fallbackId;
      }
    });
    if (!getAngle(s.angleId)) s.angleId = 'eye_level';
    if (!getLens(s.lensId)) s.lensId = 'auto';
    if (!getFraming(s.refFraming)) s.refFraming = 'full';
    if (!getRefPosture(s.refPosture)) s.refPosture = 'standing';
    if (!getFraming(s.framing)) s.framing = 'full';
    s.finalHold = Boolean(s.finalHold);
    s.includeAudio = Boolean(s.includeAudio);

    const genre = getGenre(s.genreId);
    s.bpm = Number(s.bpm);
    if (!Number.isFinite(s.bpm)) s.bpm = genre.bpm;
    s.bpm = Math.max(60, Math.min(150, s.bpm));

    s.duration = nearestNumber(platform.durations, s.duration || 8);
    if (platform.aspects.indexOf(s.aspect) === -1) s.aspect = '9:16';
    if (platform.refModes.indexOf(s.refMode) === -1) s.refMode = 'none';
    if (locksVisuals(s)) s.framing = s.refFraming;

    const camera = getCamera(s.cameraId);
    if (!getCameraStatus(camera, s).ok) {
      const fallback = getCamera('static');
      s.cameraId = fallback && fallback.allowed.indexOf(getEffectiveFraming(s)) !== -1
        ? fallback.id
        : (list('cameras').find(function (item) { return item.allowed.indexOf(getEffectiveFraming(s)) !== -1; }) || {}).id || 'static';
    }

    if (usesStartPose(s)) {
      let start = getStartPose(s.startPoseId);
      if (!start || !getStartPoseStatus(start, s).ok) {
        const candidates = getCompatibleStartPoses(s);
        start = candidates[0] || null;
        s.startPoseId = start ? start.id : 'front';
      }
    }

    const max = maxMoves(s.duration);
    let ids = Array.isArray(s.moves) ? s.moves.slice() : [];
    ids = ids.filter(function (id) {
      const move = getMove(id);
      return move && getMoveStatus(move, s).ok;
    }).slice(0, max);
    if (!ids.length) {
      ids = (genre.moves || []).filter(function (id) {
        const move = getMove(id);
        return move && getMoveStatus(move, s).ok;
      }).slice(0, max);
    }
    if (!ids.length) {
      ids = list('moves').filter(function (move) {
        return getMoveStatus(move, s).ok;
      }).slice(0, max).map(function (move) { return move.id; });
    }
    s.moves = ids;

    s.multiRefs = normalizeMultiRefs(s);

    return normalizeStoryboard(s);
  }

  function applyVisualRecognition(state, result) {
    const values = result && result.values ? result.values : {};
    const framingIds = list('framings').map(function (item) { return item.id; });
    const postureIds = list('refPostures').map(function (item) { return item.id; });
    const poseIds = list('startPoses').map(function (item) { return item.id; });
    const pick = function (value, allowed, fallback) { return allowed.indexOf(value) !== -1 ? value : fallback; };

    state.refFraming = pick(values.refFraming, framingIds, state.refFraming);
    state.refPosture = pick(values.refPosture, postureIds, state.refPosture);
    state.framing = pick(values.framing, framingIds, state.framing);
    state.startPoseId = pick(values.startPoseId, poseIds, state.startPoseId);
    if (locksVisuals(state)) state.framing = state.refFraming;

    const shotFramings = Array.isArray(values.shotFramings) ? values.shotFramings : [];
    const shots = Array.isArray(state.storyboard.shots) ? state.storyboard.shots : [];
    shots.forEach(function (shot, index) {
      if (index < shotFramings.length) {
        const framing = pick(shotFramings[index], framingIds, shot.framing);
        shot.framing = framing;
        const camera = getCamera(shot.cameraId);
        if (!camera || camera.allowed.indexOf(framing) === -1) shot.cameraId = 'static';
      }
    });

    // Recognized styling / stage descriptions become the "自定义" selection.
    Object.keys(CUSTOM_LOOK_FIELDS).forEach(function (name) {
      const field = CUSTOM_LOOK_FIELDS[name];
      const text = cleanCustomText(values[name]);
      if (!text) return;
      state[field.idKey] = CUSTOM_ID;
      state[field.textKey] = text;
    });

    state.visualRecognition = {
      status: result && result.source ? 'ok' : 'idle',
      source: (result && result.source) || '',
      mode: (result && result.mode) || '',
      error: '',
      values: values,
      at: Date.now()
    };
    return state;
  }

  function applyPreset(input, preset) {
    const s = normalizeState(clone(input));
    if (!preset) return s;
    s.genreId = preset.genreId;
    s.bpm = preset.bpm;
    s.duration = nearestNumber(getPlatform('h3').durations, preset.duration);
    if (preset.genreId === 'chair' && usesStartPose(s)) s.startPoseId = 'chair';
    if (preset.genreId !== 'chair' && s.startPoseId === 'chair') s.startPoseId = 'front';
    s.moves = preset.moves.slice();
    return normalizeState(s);
  }

  function getSummary(state) {
    const s = normalizeState(state);
    const genre = getGenre(s.genreId);
    const heat = getHeat(s.heat);
    const refMode = getRefMode(s.refMode);
    const camera = getCamera(s.cameraId);
    const framing = getFraming(getEffectiveFraming(s));
    const moves = getEffectiveMoves(s);
    let refLabel = refMode ? refMode.name : '无参考图';
    if (usesRefPosture(s)) refLabel += ' · ' + getRefPosture(s.refPosture).name;
    if (isMultiRef(s)) {
      refLabel += ' · ' + getMultiRefPlan(s).map(function (item) { return item.roleInfo.name; }).join(' / ');
    }
    const template = getStoryboardTemplate(s.storyboard.templateId);
    const rows = [
      { label: '模型', value: 'MiniMax H3 · 视频' },
      { label: '画幅', value: s.aspect + ' · ' + s.duration + ' 秒' },
      { label: '分镜', value: s.storyboard.shotCount + ' 镜 · ' + template.name },
      { label: '风格', value: genre.name + ' · 辣度 ' + heat.id + ' ' + heat.name },
      { label: '参考', value: refLabel }
    ];
    if (locksVisuals(s)) {
      rows.push({ label: '造型 / 场景', value: '继承参考图' });
    } else {
      rows.push({ label: '造型', value: resolveLook(s, 'outfit').name + ' / ' + resolveLook(s, 'hair').name });
      rows.push({ label: '场景', value: resolveLook(s, 'scene').name + ' / ' + resolveLook(s, 'lighting').name });
    }
    rows.push({ label: '主镜头', value: framing.name + ' / ' + camera.name });
    rows.push({ label: '动作', value: moves.length + ' 个 · ' + s.bpm + ' BPM' });
    return rows;
  }

  /* ---------------------- prompt builders ------------------------- */

  function cameraTail(id) {
    switch (id) {
      case 'slow_push': return 'pushes in slowly';
      case 'slow_truck': return 'trucks slowly to the side';
      case 'arc': return 'arcs gently around her';
      case 'tilt_up': return 'tilts up slowly from a low position';
      case 'pull_back': return 'pulls back slowly';
      case 'handheld': return 'adds a subtle handheld energy';
      default: return 'holds a static shot';
    }
  }

  function h3Duration(s) { return Number(s.duration).toFixed(2); }

  function continuityEn() {
    return 'Continuity across all shots: the same adult woman with a stable face, hairstyle, outfit and body proportions, one consistent space and light direction, crisp focus, natural grounded movement, and a clear ending pose.';
  }

  function continuityZh() {
    return '全片一致性：同一位成年女性，五官、发型、服装与身材比例稳定；空间与光线方向连续；焦点清晰，动作自然落地，结尾有明确姿势。';
  }

  function soundFields(s, ctx) {
    if (!ctx.includeAudio) {
      return [
        'overall_soundscape: N/A',
        'non_diegetic_music: N/A'
      ];
    }
    return [
      'overall_soundscape: Low room tone, soft fabric movement, light heel clicks on the beat, and a quiet breath.',
      'non_diegetic_music: Instrumental ' + ctx.genre.musicEn + ' at ' + s.bpm + ' BPM, steady rhythm, ending on a soft accent with the final pose.'
    ];
  }

  function shotLineEn(item, ctx) {
    const shot = item.shot;
    const parts = [];
    if (item.index === 0) {
      parts.push('[Shot 1] Live-action, ' + ctx.state.aspect + ', ' + item.framing.phraseEn + '.');
    } else {
      parts.push('At ' + item.timeCode + ', ' + item.transition.phraseEn + ' ' + item.framing.phraseEn + '.');
    }
    parts.push(capitalize(item.position.phraseEn) + '.');

    if (item.index === 0) {
      if (ctx.firstFrame) {
        parts.push('The adult woman from <Picture 1> is fully referenced at 0.00 seconds. Preserve her face, hairstyle, outfit, body proportions, background, lighting and framing.');
      } else if (ctx.firstAndLast) {
        parts.push('The shot begins on Picture 1; the same adult woman and the same space link both anchors.');
      } else if (ctx.lastFrame) {
        parts.push('An adult woman in her mid-20s with ' + ctx.hair.en + ', ' + ctx.makeup.en + ', wearing ' + ctx.outfit.en + '.');
      } else if (ctx.characterRef || ctx.multiRef) {
        parts.push('The dancer is ' + (ctx.personLabel || 'an adult woman in her mid-20s') + '.');
      } else {
        parts.push('An adult woman in her mid-20s with ' + ctx.hair.en + ', ' + ctx.makeup.en + ', wearing ' + ctx.outfit.en + '.');
        parts.push('Starting pose: ' + ctx.startPose.phraseEn + '. The setting is ' + ctx.scene.en + '.');
        parts.push('Lighting: ' + ctx.lighting.en + '. Color palette: ' + ctx.color.en + '.');
      }
      parts.push('Expression: ' + ctx.expression.en + '. Dance style: ' + ctx.genre.nameEn + '. Overall mood: ' + ctx.heat.toneEn + '.');
    } else if (ctx.lastFrame && item.final) {
      parts.push('The final composition matches <Picture 1> at ' + h3Duration(ctx.state) + ' seconds, including her face, outfit, lighting and framing.');
    }

    if (item.move) {
      parts.push(capitalize(item.move.phraseEn) + '.');
      item.extraMoves.forEach(function (move) { parts.push('Then ' + move.phraseEn + '.'); });
    } else {
      parts.push('She holds a clear dance pose while the camera reveals the space.');
    }
    const cameraSentence = item.index === 0 && ctx.firstFrame && shot.cameraId === 'static'
      ? 'The camera keeps the reference framing and stays static.'
      : (CAMERA_SENTENCE_EN[shot.cameraId] || 'The camera holds a static shot.');
    parts.push(capitalize(cameraSentence));
    if (shot.focus) parts.push('[Focus: ' + shot.focus + ']');
    if (item.final && ctx.state.finalHold) parts.push('The final second settles into a clear ending pose.');
    if (shot.handoff) {
      parts.push('[Handoff: ' + shot.handoff + ']');
    } else if (!item.final) {
      parts.push('This shot ends in a stable pose that the next shot continues from.');
    }
    return parts.join(' ');
  }

  function shotLineZh(item, ctx) {
    const shot = item.shot;
    const parts = ['镜头 ' + item.number + '（' + item.range + '）：' + item.framing.phraseZh + '。'];
    parts.push(item.position.phraseZh + '。');
    if (item.index === 0) {
      if (ctx.firstFrame) {
        parts.push('以参考图为首帧，保留图中成年女性的脸、发型、服装、身材比例、背景、光线与构图。');
      } else if (ctx.firstAndLast) {
        parts.push('从第一张参考图的姿势与构图开始，同一位成年女性贯穿全片。');
      } else if (ctx.lastFrame) {
        parts.push('一位成年女性，' + ctx.hair.zh + '，' + ctx.makeup.zh + '，穿' + ctx.outfit.zh + '。');
      } else {
        parts.push('一位成年女性，' + ctx.hair.zh + '，' + ctx.makeup.zh + '，穿' + ctx.outfit.zh + '。');
        parts.push('起始姿态：' + ctx.startPose.phraseZh + '。');
        parts.push('场景：' + ctx.scene.zh + '；灯光：' + ctx.lighting.zh + '；色调：' + ctx.color.zh + '。');
      }
      parts.push('神情：' + ctx.expression.zh + '；舞种：' + ctx.genre.name + '；气质：' + ctx.heat.toneZh + '。');
    } else if (ctx.lastFrame && item.final) {
      parts.push('最终构图对齐尾帧参考图，保留其中的脸、服装、光线与机位。');
    }
    if (item.move) {
      parts.push(item.move.phraseZh + '。');
      item.extraMoves.forEach(function (move) { parts.push('随后' + move.phraseZh + '。'); });
    } else {
      parts.push('保持清晰的舞蹈姿势，由镜头揭示空间。');
    }
    parts.push(CAMERA_SENTENCE_ZH[shot.cameraId] || '镜头保持固定');
    parts.push('。');
    if (shot.focus) parts.push('画面重点：' + shot.focus + '。');
    if (item.final && ctx.state.finalHold) parts.push('最后 1 秒停在清晰的 ending pose。');
    if (shot.handoff) parts.push('交接：' + shot.handoff + '。');
    return parts.join('');
  }

  function buildH3BasePrompt(s, ctx, plan) {
    const duration = h3Duration(s);
    let instr = '';
    if (ctx.firstFrame) {
      instr = 'For the target video, at 0.00 seconds into the target video, <Picture 1> (from [Shot 1]) is fully referenced.\n\n';
    } else if (ctx.lastFrame) {
      instr = 'How the reference pictures align with the target video — <Picture 1> (from [Shot ' + plan.length + ']) aligns with the ' + duration + '-second mark of the target video.\n\n';
    } else if (ctx.firstAndLast) {
      instr = 'How the reference pictures align with the target video — Picture 1 (from Shot 1) aligns with the 0.00-second mark; Picture 2 (from Shot ' + plan.length + ') aligns with the ' + duration + '-second mark.\n\n';
    }

    const timeline = plan.map(function (item) { return shotLineEn(item, ctx); }).join(' ');
    const fields = [
      'integrated_multimodal_description: ' + timeline + ' ' + continuityEn(),
      soundFields(s, ctx)[0],
      soundFields(s, ctx)[1]
    ];
    return instr + fields.join('\n\n');
  }

  function h3RoleRetention(role, label, plan) {
    const shots = plan.map(function (item) { return '[Shot ' + item.number + ']'; }).join(', ');
    if (role === 'person') return label + ' (appears in ' + shots + '): fully_preserved - the adult woman\'s face and body proportions are retained.';
    if (role === 'outfit') return label + ' (appears in ' + shots + '): fully_preserved - the outfit and its key details are retained.';
    if (role === 'scene') return label + ' (appears in ' + shots + '): fully_preserved - the environment and its spatial character are retained.';
    return label + ': weak_reference - overall lighting, color and image texture only.';
  }

  function buildH3RefPrompt(s, ctx, plan) {
    const refPlan = ctx.refPlan;
    const byRole = {};
    refPlan.forEach(function (entry) { byRole[entry.role] = entry; });

    const subjectDefs = refPlan.map(function (entry) {
      if (entry.role === 'person') return entry.subjectLabel + ' is the adult woman in ' + entry.pictureLabel + '; preserve her face and body proportions.';
      if (entry.role === 'outfit') return entry.subjectLabel + ' is the outfit shown in ' + entry.pictureLabel + '; preserve its cut, color, fabric and details.';
      if (entry.role === 'scene') return entry.subjectLabel + ' is the environment in ' + entry.pictureLabel + '; preserve its layout, surfaces and atmosphere.';
      return entry.subjectLabel + ' is the visual style reference in ' + entry.pictureLabel + '; use it as a weak reference for lighting, color and texture.';
    });
    const personPhrase = byRole.person ? byRole.person.subjectLabel : 'an adult woman in her mid-20s';
    const outfitPhrase = byRole.outfit ? byRole.outfit.subjectLabel : ctx.outfit.en;
    const scenePhrase = byRole.scene ? byRole.scene.subjectLabel : ctx.scene.en;
    const summaryText = '[reference generation] A ' + s.duration + '-second ' + s.aspect +
      ' dance video in ' + plan.length + ' shots showing ' + personPhrase + ' performing a ' +
      ctx.genre.nameEn + ' routine, wearing ' + outfitPhrase + ' in ' + scenePhrase + '.';
    const retention = refPlan.map(function (entry) { return h3RoleRetention(entry.role, entry.subjectLabel, plan); });

    const desc = [plan.map(function (item) { return shotLineEn(item, ctx); }).join(' '), continuityEn()].join(' ');
    const sounds = soundFields(s, ctx);
    return [
      'subject_definitions:\n' + subjectDefs.join('\n'),
      'summary:\n' + summaryText,
      'retention_analysis:\n' + retention.join('\n'),
      'detailed_description:\n' + desc,
      sounds[0],
      sounds[1]
    ].join('\n\n');
  }

  function buildZhPrompt(s, ctx, plan) {
    const lines = ['真人实拍风格，' + s.aspect + '，' + s.duration + ' 秒，共 ' + plan.length + ' 个镜头。'];
    lines.push('分镜时间线：');
    plan.forEach(function (item) { lines.push(shotLineZh(item, ctx)); });
    lines.push(continuityZh());
    if (ctx.includeAudio) {
      lines.push('声音：低频环境底噪、衣料摩擦、与节拍同步的轻鞋跟声与呼吸声。');
      lines.push('配乐：' + s.bpm + ' BPM 的' + ctx.genre.musicZh + '，纯器乐，最后随定格落下轻音。');
    } else {
      lines.push('声音：无。');
    }
    return lines.join('\n');
  }

  function capitalize(text) {
    return text ? text.charAt(0).toUpperCase() + text.slice(1) : text;
  }

  function generate(state) {
    const s = normalizeState(clone(state));
    const refPlan = isMultiRef(s) ? getMultiRefPlan(s)
      : (isCharacterRef(s)
        ? [{ role: 'person', roleInfo: find('multiRefRoles', 'person'), pictureIndex: 1, pictureLabel: '<Picture 1>', subjectLabel: '<Subject 1>' }]
        : []);
    const plan = getStoryboardPlan(s);
    const ctx = {
      state: s,
      firstFrame: isFirstFrame(s),
      lastFrame: isLastFrame(s),
      firstAndLast: isFirstAndLast(s),
      multiRef: isMultiRef(s),
      characterRef: isCharacterRef(s),
      refPlan: refPlan,
      personLabel: refPlan.find(function (entry) { return entry.role === 'person'; }),
      genre: getGenre(s.genreId),
      heat: getHeat(s.heat),
      expression: resolveExpression(s),
      hair: resolveLook(s, 'hair'),
      makeup: resolveLook(s, 'makeup'),
      outfit: resolveLook(s, 'outfit'),
      scene: resolveLook(s, 'scene'),
      lighting: resolveLook(s, 'lighting'),
      color: resolveLook(s, 'color'),
      startPose: getStartPose(s.startPoseId),
      includeAudio: s.includeAudio,
      finalHold: s.finalHold
    };
    ctx.personLabel = ctx.personLabel ? ctx.personLabel.subjectLabel : null;

    const useRefFormat = ctx.characterRef || ctx.multiRef;
    const enText = useRefFormat ? buildH3RefPrompt(s, ctx, plan) : buildH3BasePrompt(s, ctx, plan);
    const zhText = buildZhPrompt(s, ctx, plan);
    const warnings = plan.map(function (item) { return item.warning; }).filter(Boolean);

    return {
      state: s,
      platform: getPlatform('h3'),
      summary: getSummary(s),
      storyboard: {
        template: getStoryboardTemplate(s.storyboard.templateId),
        plan: plan,
        warnings: warnings
      },
      zh: {
        text: zhText,
        recommended: false,
        note: '中文分镜稿：便于你检查镜头顺序、时间码和交接状态。'
      },
      en: {
        text: enText,
        recommended: true,
        note: useRefFormat
          ? 'H3 Ref2VA 六段字段（推荐）：按镜头顺序书写 detailed_description。'
          : 'H3 三字段格式（推荐）：时间线 + 环境声 + 配乐。'
      },
      meta: {
        refMode: s.refMode,
        includeAudio: s.includeAudio,
        duration: s.duration,
        aspect: s.aspect,
        shotCount: plan.length,
        refFormat: useRefFormat,
        frameAnchored: locksVisuals(s),
        multiRef: ctx.multiRef,
        characterRef: ctx.characterRef,
        warnings: warnings
      }
    };
  }

  const API = {
    DATA: DATA,
    FRAME_RANK: FRAME_RANK,
    makeDefaultState: makeDefaultState,
    normalizeState: normalizeState,
    applyPreset: applyPreset,
    generate: generate,
    getSummary: getSummary,
    getPlatform: getPlatform,
    getKind: getKind,
    getGenre: getGenre,
    getHeat: getHeat,
    getFraming: getFraming,
    getRefMode: getRefMode,
    getRefPosture: getRefPosture,
    getOutfit: getOutfit,
    getHair: getHair,
    getMakeup: getMakeup,
    getScene: getScene,
    getLighting: getLighting,
    getColor: getColor,
    getEffectiveLook: resolveLook,
    CUSTOM_ID: CUSTOM_ID,
    CUSTOM_LOOK_FIELDS: CUSTOM_LOOK_FIELDS,
    getAngle: getAngle,
    getCamera: getCamera,
    getLens: getLens,
    getDof: getDof,
    getPose: getPose,
    getStartPose: getStartPose,
    getMove: getMove,
    getPreset: getPreset,
    getStoryboardTemplate: getStoryboardTemplate,
    getStoryboardTemplates: function () { return list('storyboardTemplates'); },
    getStoryboardPlan: getStoryboardPlan,
    buildStoryboardShots: buildStoryboardShots,
    getTransitions: function () { return list('shotTransitions'); },
    getPositions: function () { return list('screenPositions'); },
    getCaptureTransition: getTransition,
    getPosition: getPosition,
    maxMoves: maxMoves,
    maxShots: maxShots,
    getEffectiveFraming: getEffectiveFraming,
    getEffectiveMoves: getEffectiveMoves,
    getMoveStatus: getMoveStatus,
    getStartPoseStatus: getStartPoseStatus,
    getCameraStatus: getCameraStatus,
    getPresetStatus: getPresetStatus,
    getPresetInfo: function (preset, state) {
      return { framing: getPresetFraming(preset), status: getPresetStatus(preset, state) };
    },
    getPresetFraming: getPresetFraming,
    getMoveRecommendationIds: function (state) {
      return ((getGenre(state.genreId) || list('genres')[0]).moves || []).slice();
    },
    getCompatibleStartPoses: getCompatibleStartPoses,
    isFirstFrame: isFirstFrame,
    isLastFrame: isLastFrame,
    isFirstAndLast: isFirstAndLast,
    isMultiRef: isMultiRef,
    locksVisuals: locksVisuals,
    usesRefPosture: usesRefPosture,
    usesStartPose: usesStartPose,
    getMultiRefSlots: getMultiRefSlots,
    getMultiRefPlan: getMultiRefPlan,
    normalizeMultiRefs: normalizeMultiRefs,
    applyVisualRecognition: applyVisualRecognition,
    addMultiRefImage: addMultiRefImage,
    removeMultiRefImage: removeMultiRefImage,
    setMultiRefImageRole: setMultiRefImageRole,
    MAX_MULTI_REF_IMAGES: MAX_MULTI_REF_IMAGES,
    isCharacterRef: isCharacterRef,
    resolveExpression: resolveExpression,
    CAMERA_SENTENCE_EN: CAMERA_SENTENCE_EN,
    CAMERA_SENTENCE_ZH: CAMERA_SENTENCE_ZH
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  global.PromptEngine = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
