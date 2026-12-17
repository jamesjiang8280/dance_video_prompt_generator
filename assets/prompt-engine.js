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
    bodyMode: 'params',
    bodyBuildId: 'balanced',
    bodyArmsId: 'toned',
    bodyBustId: 'medium',
    bodyWaistId: 'slim',
    bodyHipsId: 'balanced',
    bodyButtocksId: 'toned',
    bodyLegsId: 'balanced',
    framing: 'full',
    angleId: 'eye_level',
    cameraId: 'static',
    lensId: 'auto',
    angleCustom: '',
    cameraCustom: '',
    lensCustom: '',
    cameraMainSet: false,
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
  const CUSTOM_CAMERA_FIELDS = {
    angle: { idKey: 'angleId', textKey: 'angleCustom', dataKey: 'angles', fallbackId: 'eye_level' },
    camera: { idKey: 'cameraId', textKey: 'cameraCustom', dataKey: 'cameras', fallbackId: 'static' },
    lens: { idKey: 'lensId', textKey: 'lensCustom', dataKey: 'lenses', fallbackId: 'auto' }
  };
  const CUSTOM_FIELDS = Object.assign({}, CUSTOM_LOOK_FIELDS, CUSTOM_CAMERA_FIELDS);

  // "与参考图一致" option for look / stage fields. When selected, the prompt
  // explicitly states that the outfit / surroundings / etc. match the
  // reference picture instead of describing a new selection.
  const MATCH_REF_ID = 'match_ref';
  const MATCH_REF_PHRASES = {
    outfit: { en: 'the same outfit as in {pic}', zh: '与参考图一致的服装', nounEn: 'outfit', nounZh: '服饰', stage: false },
    hair: { en: 'the same hairstyle as in {pic}', zh: '与参考图一致的发型', nounEn: 'hairstyle', nounZh: '发型', stage: false },
    makeup: { en: 'the same makeup as in {pic}', zh: '与参考图一致的妆容', nounEn: 'makeup', nounZh: '妆容', stage: false },
    scene: { en: 'the same surroundings as in {pic}', zh: '与参考图一致的周围环境', nounEn: 'surrounding environment', nounZh: '周围环境', stage: true },
    lighting: { en: 'the same lighting as in {pic}', zh: '与参考图一致的光线', nounEn: 'lighting', nounZh: '光线', stage: true },
    color: { en: 'the same color palette as in {pic}', zh: '与参考图一致的色调', nounEn: 'color palette', nounZh: '色调', stage: true }
  };
  const MATCH_REF_ROLE = { outfit: 'outfit', hair: 'person', makeup: 'person', scene: 'scene', lighting: 'scene', color: 'scene' };
  const BODY_PARAMS = Array.isArray(DATA.bodyParams) ? DATA.bodyParams : [];
  const BODY_FIELD_KEYS = ['build', 'arms', 'bust', 'waist', 'hips', 'buttocks', 'legs'];

  function bodyParamKey(paramId) {
    const id = String(paramId || '');
    return 'body' + id.charAt(0).toUpperCase() + id.slice(1) + 'Id';
  }

  function findBodyOption(paramId, optionId) {
    const param = BODY_PARAMS.find(function (item) { return item.id === paramId; });
    if (!param) return null;
    return (param.options || []).find(function (option) { return option.id === optionId; }) || (param.options || [])[0] || null;
  }

  function hasReferenceImage(state) {
    return Boolean(state && state.refMode && state.refMode !== 'none');
  }

  function referenceLabelFor(state, name) {
    if (isMultiRef(state)) {
      const plan = getMultiRefPlan(state);
      const role = (name === 'body' ? 'person' : MATCH_REF_ROLE[name]) || 'person';
      const match = plan.find(function (entry) { return entry.role === role; }) ||
        plan.find(function (entry) { return entry.role === 'person'; }) || plan[0];
      if (match) return match.pictureLabel;
    }
    return '<Picture 1>';
  }

  function isMatchRef(state, name) {
    if (!state) return false;
    if (name === 'body') return state.bodyMode === 'match_ref';
    const field = CUSTOM_FIELDS[name];
    return Boolean(field && MATCH_REF_PHRASES[name] && state[field.idKey] === MATCH_REF_ID);
  }

  function describeBody(state) {
    if (!state) return { zh: '', en: '', matchRef: false, summary: '' };
    if (isMatchRef(state, 'body')) {
      const pic = referenceLabelFor(state, 'body');
      return {
        zh: '身材比例与参考图一致。',
        en: 'Her body proportions and figure match ' + pic + '.',
        matchRef: true,
        summary: '与参考图一致'
      };
    }
    const partsZh = [];
    const partsEn = [];
    let buildName = '';
    let legsName = '';
    BODY_PARAMS.forEach(function (param) {
      const chosen = findBodyOption(param.id, state[bodyParamKey(param.id)]);
      if (!chosen) return;
      partsZh.push(chosen.zh);
      partsEn.push(chosen.en);
      if (param.id === 'build') buildName = chosen.name;
      if (param.id === 'legs') legsName = chosen.name;
    });
    const zh = partsZh.length ? '身材：' + partsZh.join('，') + '。' : '';
    let en = '';
    if (partsEn.length) {
      if (partsEn.length === 1) en = 'She has ' + partsEn[0] + '.';
      else en = 'She has ' + partsEn[0] + ', with ' + partsEn.slice(1, -1).join(', ') + ', and ' + partsEn[partsEn.length - 1] + '.';
    }
    return {
      zh: zh,
      en: en,
      matchRef: false,
      summary: buildName ? (buildName + '身型 · 腿长' + legsName) : ''
    };
  }

  function matchRefGroups(state) {
    const groups = {};
    Object.keys(MATCH_REF_PHRASES).forEach(function (name) {
      if (!isMatchRef(state, name)) return;
      const pic = referenceLabelFor(state, name);
      if (!groups[pic]) groups[pic] = { look: [], stage: [] };
      groups[pic][MATCH_REF_PHRASES[name].stage ? 'stage' : 'look'].push(name);
    });
    return groups;
  }

  function joinEn(list) {
    if (!list || !list.length) return '';
    if (list.length === 1) return list[0];
    if (list.length === 2) return list[0] + ' and ' + list[1];
    return list.slice(0, -1).join(', ') + ', and ' + list[list.length - 1];
  }

  function matchRefSentenceEn(state) {
    const groups = matchRefGroups(state);
    const sentences = [];
    Object.keys(groups).forEach(function (pic) {
      const group = groups[pic];
      if (group.look.length) {
        if (group.look.length === 1) {
          const name = group.look[0];
          if (name === 'outfit') sentences.push('Her outfit matches ' + pic + '.');
          else if (name === 'hair') sentences.push('Her hairstyle matches ' + pic + '.');
          else if (name === 'makeup') sentences.push('Her makeup matches ' + pic + '.');
        } else {
          sentences.push('Her ' + joinEn(group.look.map(function (n) { return MATCH_REF_PHRASES[n].nounEn; })) + ' match ' + pic + '.');
        }
      }
      if (group.stage.length) {
        if (group.stage.indexOf('scene') !== -1) {
          const extra = group.stage.filter(function (n) { return n !== 'scene'; })
            .map(function (n) { return MATCH_REF_PHRASES[n].nounEn; });
          sentences.push('The surrounding environment' + (extra.length ? ' (including ' + joinEn(extra) + ')' : '') + ' matches ' + pic + '.');
        } else {
          sentences.push('The ' + joinEn(group.stage.map(function (n) { return MATCH_REF_PHRASES[n].nounEn; })) + ' match ' + pic + '.');
        }
      }
    });
    return sentences.join(' ');
  }

  function matchRefSentenceZh(state) {
    const groups = matchRefGroups(state);
    const sentences = [];
    Object.keys(groups).forEach(function (pic) {
      const group = groups[pic];
      if (group.look.length) {
        sentences.push('她的' + group.look.map(function (n) { return MATCH_REF_PHRASES[n].nounZh; }).join('、') + '与参考图一致');
      }
      if (group.stage.length) {
        if (group.stage.indexOf('scene') !== -1) {
          const extra = group.stage.filter(function (n) { return n !== 'scene'; })
            .map(function (n) { return MATCH_REF_PHRASES[n].nounZh; });
          sentences.push('周围环境' + (extra.length ? '（含' + extra.join('、') + '）' : '') + '与参考图一致');
        } else {
          sentences.push(group.stage.map(function (n) { return MATCH_REF_PHRASES[n].nounZh; }).join('、') + '与参考图一致');
        }
      }
    });
    return sentences.length ? sentences.join('；') + '。' : '';
  }

  function cleanCustomText(value) {
    return String(value == null ? '' : value).replace(/[\r\n\t]+/g, ' ').replace(/\s{2,}/g, ' ').trim().slice(0, 200);
  }

  function isCustomFilled(state, name) {
    const field = CUSTOM_FIELDS[name];
    return Boolean(field && state && state[field.idKey] === CUSTOM_ID && cleanCustomText(state[field.textKey]));
  }

  // Resolve a look/stage/camera item; when the user chose "自定义" and typed
  // text, the text becomes both the zh and en description used in the prompt.
  function resolveLook(state, name) {
    const field = CUSTOM_FIELDS[name];
    if (!field || !state) return null;
    if (name !== 'body' && isMatchRef(state, name)) {
      const phrase = MATCH_REF_PHRASES[name];
      const pic = referenceLabelFor(state, name);
      return {
        id: MATCH_REF_ID,
        name: '与参考图一致',
        nameEn: 'Match reference',
        desc: '提示词中写明' + phrase.zh + '（引用 ' + pic + '）',
        zh: phrase.zh,
        en: phrase.en.replace('{pic}', pic),
        color: '#2c4a5e',
        swatch: 'linear-gradient(135deg,#9bdcff,#24506b)'
      };
    }
    const text = cleanCustomText(state[field.textKey]);
    if (state[field.idKey] === CUSTOM_ID && text) {
      const resolved = {
        id: CUSTOM_ID,
        name: '自定义·' + (text.length > 16 ? text.slice(0, 16) + '…' : text),
        nameEn: 'Custom',
        desc: text,
        zh: text,
        en: text,
        color: '#4c3a56',
        swatch: 'linear-gradient(135deg,#5d476b,#1b1622)'
      };
      if (name === 'camera') {
        resolved.allowed = ['full', 'knee', 'waist', 'close'];
        resolved.phraseZh = text;
        resolved.phraseEn = text;
      }
      if (name === 'angle' || name === 'lens') {
        resolved.phraseZh = text;
        resolved.phraseEn = text;
      }
      return resolved;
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

  // Allowed action count follows the storyboard shot count: each shot takes
  // 1–2 moves, so the action library ceiling is shots × 2.
  function maxMovesForShots(shotCount) {
    const n = Number(shotCount);
    const shots = Number.isFinite(n) ? Math.max(1, Math.min(6, Math.round(n))) : 1;
    return shots * 2;
  }

  function resolveShotCount(state) {
    const input = (state && state.storyboard) || {};
    const template = getStoryboardTemplate(input.templateId);
    if (template.single) return 1;
    const fallback = (template.shots || []).length || 3;
    return Math.max(2, Math.min(maxShots(state && state.duration), Number(input.shotCount) || fallback));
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

  // Every option is selectable: compatibility hints (framing / styling /
  // reference posture) never disable a card. The chosen item is written into
  // the prompt as-is.
  function getMoveStatus(move, state) {
    if (!move) return { ok: false, reason: '不存在的动作' };
    return { ok: true, reason: '' };
  }

  function getStartPoseStatus(pose, state) {
    if (!pose) return { ok: false, reason: '不存在的起始姿态' };
    return { ok: true, reason: '' };
  }

  function getCameraStatus(camera, state) {
    if (!camera) return { ok: false, reason: '不存在的运镜' };
    return { ok: true, reason: '' };
  }

  function getEffectiveMoves(state) {
    return (state.moves || []).map(getMove).filter(Boolean);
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
    return { ok: true, reason: '' };
  }

  /* ---------------------- storyboard model ------------------------ */

  function shotCameraAllowed(state, cameraId, framing) {
    if (cameraId === CUSTOM_ID) return Boolean(state && state.cameraId === CUSTOM_ID);
    return Boolean(getCamera(cameraId));
  }

  // The main camera chosen in step 05 becomes shot 1's camera once the user
  // has explicitly changed it (cameraMainSet). Later shots still follow the
  // storyboard template / per-shot overrides.
  function applyMainCameraToShots(state, shots) {
    if (!state || !state.cameraMainSet || !Array.isArray(shots) || !shots.length) return shots;
    const first = shots[0];
    if (!first) return shots;
    if (shotCameraAllowed(state, state.cameraId, first.framing)) first.cameraId = state.cameraId;
    return shots;
  }

  function buildStoryboardShots(state, templateId, count) {
    const template = getStoryboardTemplate(templateId);
    const moves = ((state && state.moves) || []).filter(function (id) { return Boolean(getMove(id)); });
    const n = template.single ? 1 : Math.max(2, Math.min(6, Number(count) || template.shots.length));
    const used = [];
    function pickMove() {
      const chosen = moves.find(function (id) { return used.indexOf(id) === -1; }) || '';
      if (chosen) used.push(chosen);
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
        moveId: pickMove(),
        focus: base.focus || '',
        handoff: base.handoff || ''
      };
    });
    applyMainCameraToShots(state, shots);
    /* 未被镜头直接选中的动作并入最后一个镜头，保证全部写入提示词。 */
    moves.filter(function (id) { return used.indexOf(id) === -1; }).forEach(function (id) {
      const target = shots.find(function (shot) { return !shot.extraMoveIds || !shot.extraMoveIds.length; }) || shots[shots.length - 1];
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
    const count = resolveShotCount(state);
    let saved = Array.isArray(input.shots) ? input.shots : [];
    if (!saved.length || saved.length !== count) saved = buildStoryboardShots(state, templateId, count);
    state.storyboard = {
      templateId: templateId,
      shotCount: count,
      shots: saved.slice(0, count).map(function (raw, index) {
        const base = template.shots[index % template.shots.length] || template.shots[0];
        const framing = getFraming(raw.framing) ? raw.framing : base.framing;
        const keepsCustomCamera = raw.cameraId === CUSTOM_ID && state.cameraId === CUSTOM_ID;
        const camera = getCamera(raw.cameraId) || getCamera(base.cameraId) || getCamera('static');
        const moveId = getMove(raw.moveId) ? raw.moveId : '';
        const extra = Array.isArray(raw.extraMoveIds)
          ? raw.extraMoveIds.filter(function (id) { return Boolean(getMove(id)); })
          : [];
        return {
          role: base.role,
          framing: framing,
          cameraId: keepsCustomCamera ? CUSTOM_ID : (camera ? camera.id : 'static'),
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

  // Reconcile the action selection (step 07) into the storyboard shots
  // (step 06): every shot carries at most two distinct moves (primary moveId
  // + one extraMoveId) and every selected move is placed once. Existing valid
  // per-shot assignments are kept; missing moves fill empty shots first and
  // then add a second move, keeping each shot at 1–2 actions.
  function syncMovesToStoryboard(state) {
    const shots = Array.isArray(state.storyboard && state.storyboard.shots) ? state.storyboard.shots : [];
    if (!shots.length) return state;
    const seenSelected = {};
    const selected = (state.moves || []).filter(function (id) {
      if (!getMove(id) || seenSelected[id]) return false;
      seenSelected[id] = true;
      return true;
    });
    const allowed = {};
    selected.forEach(function (id) { allowed[id] = true; });
    const present = {};
    shots.forEach(function (shot) {
      if (shot.moveId && allowed[shot.moveId] && !present[shot.moveId]) {
        present[shot.moveId] = true;
      } else {
        shot.moveId = '';
      }
      let extra = '';
      (shot.extraMoveIds || []).forEach(function (id) {
        if (extra || !allowed[id] || present[id]) return;
        extra = id;
        present[id] = true;
      });
      shot.extraMoveIds = extra ? [extra] : [];
    });
    const missing = selected.filter(function (id) { return !present[id]; });
    shots.forEach(function (shot) {
      if (!shot.moveId && missing.length) shot.moveId = missing.shift();
    });
    shots.forEach(function (shot) {
      if (shot.moveId && !shot.extraMoveIds.length && missing.length) {
        shot.extraMoveIds = [missing.shift()];
      }
    });
    /* Defensive fallback: normalizeState caps the list at shots × 2, so this
       only runs for callers that bypass normalization. */
    if (missing.length) {
      const last = shots[shots.length - 1];
      last.extraMoveIds = (last.extraMoveIds || []).concat(missing);
    }
    return state;
  }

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
        camera: shot.cameraId === CUSTOM_ID ? resolveLook(s, 'camera') : getCamera(shot.cameraId),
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
    Object.keys(CUSTOM_FIELDS).forEach(function (name) {
      const field = CUSTOM_FIELDS[name];
      s[field.textKey] = cleanCustomText(s[field.textKey]);
      if (s[field.idKey] !== CUSTOM_ID && s[field.idKey] !== MATCH_REF_ID && !find(field.dataKey, s[field.idKey])) {
        s[field.idKey] = field.fallbackId;
      }
    });
    BODY_PARAMS.forEach(function (param) {
      const key = bodyParamKey(param.id);
      const options = param.options || [];
      if (!options.some(function (option) { return option.id === s[key]; })) {
        const fallback = options.find(function (option) { return option.id === DEFAULT_STATE[key]; }) || options[0];
        s[key] = fallback ? fallback.id : '';
      }
    });
    s.bodyMode = s.bodyMode === 'match_ref' ? 'match_ref' : 'params';
    s.cameraMainSet = Boolean(s.cameraMainSet);
    // "custom" with empty text stays selected while the user is typing; the
    // prompt builders fall back to the field default until text exists.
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
    s.bodyMode = s.bodyMode === 'match_ref' ? 'match_ref' : 'params';

    if (s.cameraId !== CUSTOM_ID && !getCamera(s.cameraId)) s.cameraId = 'static';
    if (usesStartPose(s) && !getStartPose(s.startPoseId)) s.startPoseId = 'front';

    const hadMoveList = Array.isArray(s.moves) && s.moves.length > 0;
    let ids = hadMoveList ? s.moves.filter(function (id) { return Boolean(getMove(id)); }) : [];
    if (!ids.length && hadMoveList) {
      ids = (genre.moves || []).filter(function (id) { return Boolean(getMove(id)); });
    }
    if (!ids.length && !hadMoveList && !Array.isArray(s.moves)) {
      ids = (genre.moves || []).filter(function (id) { return Boolean(getMove(id)); });
    }
    const seenMoves = {};
    ids = ids.filter(function (id) {
      if (seenMoves[id]) return false;
      seenMoves[id] = true;
      return true;
    }).slice(0, maxMovesForShots(resolveShotCount(s)));
    s.moves = ids;

    s.multiRefs = normalizeMultiRefs(s);

    normalizeStoryboard(s);
    syncMovesToStoryboard(s);
    return s;
  }

  function applyVisualRecognition(state, result) {
    const values = result && result.values ? result.values : {};
    const framingIds = list('framings').map(function (item) { return item.id; });
    const postureIds = list('refPostures').map(function (item) { return item.id; });
    const poseIds = list('startPoses').map(function (item) { return item.id; });
    const angleIds = list('angles').map(function (item) { return item.id; });
    const cameraIds = list('cameras').map(function (item) { return item.id; });
    const lensIds = list('lenses').map(function (item) { return item.id; });
    const pick = function (value, allowed, fallback) { return allowed.indexOf(value) !== -1 ? value : fallback; };

    state.refFraming = pick(values.refFraming, framingIds, state.refFraming);
    state.refPosture = pick(values.refPosture, postureIds, state.refPosture);
    state.framing = pick(values.framing, framingIds, state.framing);
    state.startPoseId = pick(values.startPoseId, poseIds, state.startPoseId);

    const shotFramings = Array.isArray(values.shotFramings) ? values.shotFramings : [];
    const shots = state.storyboard && Array.isArray(state.storyboard.shots) ? state.storyboard.shots : [];
    shots.forEach(function (shot, index) {
      if (index < shotFramings.length) {
        shot.framing = pick(shotFramings[index], framingIds, shot.framing);
      }
    });

    // Recognized styling / stage descriptions become the "自定义" selection,
    // but never overwrite text the user has already typed manually. Text that
    // still equals the previous AI recognition result is refreshed so a new
    // recognition can replace stale model output (e.g. after a prompt change).
    const previousValues = state.visualRecognition && state.visualRecognition.values
      ? state.visualRecognition.values
      : {};
    const kept = [];
    Object.keys(CUSTOM_LOOK_FIELDS).forEach(function (name) {
      if (isMatchRef(state, name)) { kept.push(name); return; }
      const field = CUSTOM_LOOK_FIELDS[name];
      const prevText = cleanCustomText(previousValues[name]);
      const currentText = cleanCustomText(state[field.textKey]);
      const fromPreviousRecognition = state[field.idKey] === CUSTOM_ID && currentText && prevText && currentText === prevText;
      if (isCustomFilled(state, name) && !fromPreviousRecognition) { kept.push(name); return; }
      const text = cleanCustomText(values[name]);
      if (!text) return;
      state[field.idKey] = CUSTOM_ID;
      state[field.textKey] = text;
    });

    // Camera step: user custom angle / camera / lens text always wins.
    if (!isCustomFilled(state, 'angle')) {
      state.angleId = pick(values.angleId, angleIds, state.angleId);
    }
    if (!isCustomFilled(state, 'lens')) {
      state.lensId = pick(values.lensId, lensIds, state.lensId);
    }
    if (!isCustomFilled(state, 'camera')) {
      const nextCamera = pick(values.cameraId, cameraIds, '');
      if (nextCamera) {
        state.cameraId = nextCamera;
        const firstShot = shots[0];
        if (firstShot) {
          firstShot.cameraId = nextCamera;
          state.cameraMainSet = true;
        }
      }
    }

    state.visualRecognition = {
      status: result && result.source ? 'ok' : 'idle',
      source: (result && result.source) || '',
      mode: (result && result.mode) || '',
      error: '',
      values: values,
      kept: kept,
      at: Date.now()
    };
    return state;
  }

  function applyPreset(input, preset) {
    const s = normalizeState(clone(input));
    if (!preset) return s;
    // Director templates only set the action style (genre, BPM and move
    // chain); the target duration chosen in step 01 is never overridden.
    s.genreId = preset.genreId;
    s.bpm = preset.bpm;
    if (preset.genreId === 'chair' && usesStartPose(s)) s.startPoseId = 'chair';
    if (preset.genreId !== 'chair' && s.startPoseId === 'chair') s.startPoseId = 'front';
    s.moves = (preset.moves || []).slice(0, maxMovesForShots(resolveShotCount(s)));
    return normalizeState(s);
  }

  function getSummary(state) {
    const s = normalizeState(state);
    const genre = getGenre(s.genreId);
    const heat = getHeat(s.heat);
    const refMode = getRefMode(s.refMode);
    const camera = resolveLook(s, 'camera');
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
    rows.push({ label: '造型', value: resolveLook(s, 'outfit').name + ' / ' + resolveLook(s, 'hair').name });
    const body = describeBody(s);
    if (body.summary) rows.push({ label: '身材', value: body.summary });
    rows.push({ label: '场景', value: resolveLook(s, 'scene').name + ' / ' + resolveLook(s, 'lighting').name });
    rows.push({ label: '主镜头', value: framing.name + ' / ' + camera.name });
    rows.push({ label: '机位 / 焦段', value: resolveLook(s, 'angle').name + ' / ' + resolveLook(s, 'lens').name });
    rows.push({ label: '动作', value: moves.length + ' / ' + maxMovesForShots(s.storyboard.shotCount) + ' 个 · ' + s.bpm + ' BPM' });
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

  function endSentence(text) {
    const value = String(text == null ? '' : text).trim();
    if (!value) return '';
    return /[.!?。！？]$/.test(value) ? value : value + '.';
  }

  // Film-level camera setup (main angle + lens). Reference-frame modes inherit
  // both from the reference picture, so they are intentionally omitted there.
  function cameraSetupEn(state) {
    const parts = [];
    if (isCustomFilled(state, 'angle')) {
      parts.push('Camera angle: ' + cleanCustomText(state.angleCustom) + '.');
    } else if (state.angleId !== 'eye_level') {
      const angle = getAngle(state.angleId);
      if (angle && angle.en) parts.push('Camera angle: ' + angle.en + '.');
    }
    if (isCustomFilled(state, 'lens')) {
      parts.push('Lens: ' + cleanCustomText(state.lensCustom) + '.');
    } else if (state.lensId !== 'auto') {
      const lens = getLens(state.lensId);
      if (lens && lens.en) parts.push('Lens: ' + lens.en + '.');
    }
    return parts.join(' ');
  }

  function cameraSetupZh(state) {
    const parts = [];
    if (isCustomFilled(state, 'angle')) {
      parts.push('机位角度：' + cleanCustomText(state.angleCustom) + '。');
    } else if (state.angleId !== 'eye_level') {
      const angle = getAngle(state.angleId);
      if (angle && angle.zh) parts.push('机位角度：' + angle.zh + '。');
    }
    if (isCustomFilled(state, 'lens')) {
      parts.push('焦段：' + cleanCustomText(state.lensCustom) + '。');
    } else if (state.lensId !== 'auto') {
      const lens = getLens(state.lensId);
      if (lens && lens.zh) parts.push('焦段：' + lens.zh + '。');
    }
    return parts.join('');
  }

  function shotCameraSentenceEn(item, ctx) {
    const shot = item.shot;
    if (shot.cameraId === CUSTOM_ID) {
      const text = cleanCustomText(ctx.state.cameraCustom);
      return text ? endSentence(text) : 'The camera holds a static shot.';
    }
    if (item.index === 0 && ctx.firstFrame && shot.cameraId === 'static') {
      return 'The camera keeps the reference framing and stays static.';
    }
    return CAMERA_SENTENCE_EN[shot.cameraId] || 'The camera holds a static shot.';
  }

  function shotCameraSentenceZh(item, ctx) {
    const shot = item.shot;
    if (shot.cameraId === CUSTOM_ID) {
      const text = cleanCustomText(ctx.state.cameraCustom);
      return text ? (/[。！？.!?]$/.test(text) ? text : text + '。') : '镜头保持固定。';
    }
    return (CAMERA_SENTENCE_ZH[shot.cameraId] || '镜头保持固定') + '。';
  }

  // Reference-frame modes: looks and stage are no longer locked to the picture.
  // Anything the user changed is appended so every selection reaches the prompt.
  function referenceLookEn(s, ctx) {
    const parts = [];
    if (!isMatchRef(s, 'hair')) parts.push('Her hair is ' + ctx.hair.en + '.');
    if (!isMatchRef(s, 'makeup')) parts.push('Makeup: ' + ctx.makeup.en + '.');
    if (!isMatchRef(s, 'outfit')) parts.push('She is wearing ' + ctx.outfit.en + '.');
    if (ctx.body && ctx.body.en) parts.push(ctx.body.en);
    if (!isMatchRef(s, 'scene')) parts.push('The setting is ' + ctx.scene.en + '.');
    if (!isMatchRef(s, 'lighting')) parts.push('Lighting: ' + ctx.lighting.en + '.');
    if (!isMatchRef(s, 'color')) parts.push('Color palette: ' + ctx.color.en + '.');
    const match = matchRefSentenceEn(s);
    if (match) parts.push(match);
    return parts.join(' ');
  }

  function referenceLookZh(s, ctx) {
    const sentences = [];
    const look = [];
    if (!isMatchRef(s, 'hair')) look.push(ctx.hair.zh);
    if (!isMatchRef(s, 'makeup')) look.push(ctx.makeup.zh);
    if (!isMatchRef(s, 'outfit')) look.push('穿' + ctx.outfit.zh);
    if (look.length) sentences.push('一位成年女性，' + look.join('，') + '。');
    if (ctx.body && ctx.body.zh) sentences.push(ctx.body.zh);
    const stage = [];
    if (!isMatchRef(s, 'scene')) stage.push('场景：' + ctx.scene.zh);
    if (!isMatchRef(s, 'lighting')) stage.push('灯光：' + ctx.lighting.zh);
    if (!isMatchRef(s, 'color')) stage.push('色调：' + ctx.color.zh);
    if (stage.length) sentences.push(stage.join('；') + '。');
    const match = matchRefSentenceZh(s);
    if (match) sentences.push(match);
    return sentences.join('');
  }

  function shotLineEn(item, ctx) {
    const shot = item.shot;
    const parts = [];
    if (item.index === 0) {
      parts.push('[Shot 1] Live-action, ' + ctx.state.aspect + ', ' + item.framing.phraseEn + '.');
      const setup = cameraSetupEn(ctx.state);
      if (setup) parts.push(setup);
    } else {
      parts.push('At ' + item.timeCode + ', ' + item.transition.phraseEn + ' ' + item.framing.phraseEn + '.');
    }
    parts.push(capitalize(item.position.phraseEn) + '.');

    if (item.index === 0) {
      if (ctx.firstFrame) {
        parts.push('The adult woman from <Picture 1> is fully referenced at 0.00 seconds. Preserve her face, hairstyle, outfit, body proportions, background, lighting and framing.');
        const look = referenceLookEn(ctx.state, ctx);
        if (look) parts.push(look);
      } else if (ctx.firstAndLast) {
        parts.push('The shot begins on Picture 1; the same adult woman and the same space link both anchors.');
        const look = referenceLookEn(ctx.state, ctx);
        if (look) parts.push(look);
      } else if (ctx.lastFrame) {
        const look = referenceLookEn(ctx.state, ctx);
        if (look) parts.push(look);
      } else if (ctx.characterRef || ctx.multiRef) {
        parts.push('The dancer is ' + (ctx.personLabel || 'an adult woman in her mid-20s') + '.');
      } else {
        parts.push('An adult woman in her mid-20s with ' + ctx.hair.en + ', ' + ctx.makeup.en + ', wearing ' + ctx.outfit.en + '.');
        if (ctx.body && ctx.body.en) parts.push(ctx.body.en);
        parts.push('Starting pose: ' + ctx.startPose.phraseEn + '. The setting is ' + ctx.scene.en + '.');
        parts.push('Lighting: ' + ctx.lighting.en + '. Color palette: ' + ctx.color.en + '.');
        const matchSentence = matchRefSentenceEn(ctx.state);
        if (matchSentence) parts.push(matchSentence);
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
    parts.push(capitalize(shotCameraSentenceEn(item, ctx)));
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
      const setup = cameraSetupZh(ctx.state);
      if (setup) parts.push(setup);
      if (ctx.firstFrame) {
        parts.push('以参考图为首帧，保留图中成年女性的脸、发型、服装、身材比例、背景、光线与构图。');
        const look = referenceLookZh(ctx.state, ctx);
        if (look) parts.push(look);
      } else if (ctx.firstAndLast) {
        parts.push('从第一张参考图的姿势与构图开始，同一位成年女性贯穿全片。');
        const look = referenceLookZh(ctx.state, ctx);
        if (look) parts.push(look);
      } else if (ctx.lastFrame) {
        const look = referenceLookZh(ctx.state, ctx);
        if (look) parts.push(look);
      } else {
        parts.push('一位成年女性，' + ctx.hair.zh + '，' + ctx.makeup.zh + '，穿' + ctx.outfit.zh + '。');
        if (ctx.body && ctx.body.zh) parts.push(ctx.body.zh);
        parts.push('起始姿态：' + ctx.startPose.phraseZh + '。');
        parts.push('场景：' + ctx.scene.zh + '；灯光：' + ctx.lighting.zh + '；色调：' + ctx.color.zh + '。');
        const matchSentenceZh = matchRefSentenceZh(ctx.state);
        if (matchSentenceZh) parts.push(matchSentenceZh);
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
    parts.push(shotCameraSentenceZh(item, ctx));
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
    const hairSentence = isMatchRef(s, 'hair')
      ? 'Her hairstyle matches ' + referenceLabelFor(s, 'hair') + '.'
      : 'Her hair is ' + ctx.hair.en + '.';
    const makeupSentence = isMatchRef(s, 'makeup')
      ? 'Her makeup matches ' + referenceLabelFor(s, 'makeup') + '.'
      : 'Makeup: ' + ctx.makeup.en + '.';
    const bodySentence = ctx.body && ctx.body.en ? ' ' + ctx.body.en : '';
    const matchSentence = matchRefSentenceEn(s);
    const summaryMatchBits = [];
    if (byRole.outfit && isMatchRef(s, 'outfit')) {
      summaryMatchBits.push('Her outfit matches ' + referenceLabelFor(s, 'outfit') + '.');
    }
    if (byRole.scene && isMatchRef(s, 'scene')) {
      summaryMatchBits.push('The surrounding environment matches ' + referenceLabelFor(s, 'scene') + '.');
    }
    const summaryMatch = summaryMatchBits.join(' ');
    const summaryText = '[reference generation] A ' + s.duration + '-second ' + s.aspect +
      ' dance video in ' + plan.length + ' shots showing ' + personPhrase + ' performing a ' +
      ctx.genre.nameEn + ' routine, wearing ' + outfitPhrase + ' in ' + scenePhrase + '.' +
      ' ' + hairSentence + ' ' + makeupSentence + bodySentence +
      ' Lighting: ' + ctx.lighting.en + '. Color palette: ' + ctx.color.en + '.' +
      (summaryMatch ? ' ' + summaryMatch : '');
    const retention = refPlan.map(function (entry) { return h3RoleRetention(entry.role, entry.subjectLabel, plan); });

    const desc = [matchSentence, plan.map(function (item) { return shotLineEn(item, ctx); }).join(' '), continuityEn()]
      .filter(Boolean).join(' ');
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
      body: describeBody(s),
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
    MATCH_REF_ID: MATCH_REF_ID,
    MATCH_REF_PHRASES: MATCH_REF_PHRASES,
    CUSTOM_LOOK_FIELDS: CUSTOM_LOOK_FIELDS,
    CUSTOM_CAMERA_FIELDS: CUSTOM_CAMERA_FIELDS,
    CUSTOM_FIELDS: CUSTOM_FIELDS,
    isCustomFilled: isCustomFilled,
    isMatchRef: isMatchRef,
    referenceLabelFor: referenceLabelFor,
    describeBody: describeBody,
    bodyParamKey: bodyParamKey,
    matchRefSentenceEn: matchRefSentenceEn,
    matchRefSentenceZh: matchRefSentenceZh,
    shotCameraAllowed: shotCameraAllowed,
    applyMainCameraToShots: applyMainCameraToShots,
    getEffectiveAngle: function (state) { return resolveLook(state, 'angle'); },
    getEffectiveCamera: function (state) { return resolveLook(state, 'camera'); },
    getEffectiveLens: function (state) { return resolveLook(state, 'lens'); },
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
    maxMoves: maxMovesForShots,
    maxMovesForShots: maxMovesForShots,
    getMaxMoves: function (state) { return maxMovesForShots(resolveShotCount(state)); },
    maxShots: maxShots,
    getEffectiveFraming: getEffectiveFraming,
    getEffectiveMoves: getEffectiveMoves,
    syncMovesToStoryboard: syncMovesToStoryboard,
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
