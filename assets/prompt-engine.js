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
    visualMoodId: 'music_video',
    bpm: 120,
    musicStyleId: 'follow_genre',
    musicStyleCustom: '',
    bgmInstrumental: true,
    audioRef: { source: 'none', name: '', duration: 0, note: '', purpose: 'rhythm', analysis: null },
    videoMotionRef: { name: '', duration: 0, size: 0 },
    videoSubjectRef: { name: '', size: 0 },
    musicRecognition: { status: 'none', source: '', clipName: '', features: null, description: '', candidates: [], aiStyleId: '', aiReason: '', adoptedId: '', error: '', at: 0 },
    fabricId: 'satin',
    accessoryId: 'none',
    outfitId: 'stage_bodysuit',
    hairId: 'long_straight',
    makeupId: 'red_lip',
    sceneId: 'stage',
    faceAnchor: '',
    stageDepthId: 'layered',
    lightShapeId: 'soft',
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
    cameraSpeedId: 'auto',
    lensId: 'auto',
    dofId: 'auto',
    focusModeId: 'locked_face',
    stabilizationId: 'gimbal',
    angleCustom: '',
    cameraCustom: '',
    lensCustom: '',
    cameraMainSet: false,
    startPoseId: 'front',
    moves: ['side_step', 'shoulder_pop', 'point_camera', 'quarter_turn'],
    cutRhythmId: 'beat',
    moveQualityId: 'smooth',
    bodyFocusId: 'full_body',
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
    handheld: 'The camera has a subtle handheld energy.',
    dolly_zoom: 'The camera performs a dolly zoom, pushing in while zooming out.',
    crane: 'The camera rises and falls on a smooth crane move.',
    whip_pan: 'The camera whips across quickly.',
    orbit: 'The camera completes a full orbit around her.',
    steadicam: 'The camera follows her on a smooth steadicam glide.'
  };

  const CAMERA_SENTENCE_ZH = {
    static: '镜头保持固定',
    slow_push: '镜头缓慢推近',
    slow_truck: '镜头缓慢向侧面横移',
    arc: '镜头轻微绕着她移动',
    tilt_up: '镜头从低处缓慢上摇',
    pull_back: '镜头缓慢拉远',
    handheld: '镜头带一点轻微的手持晃动',
    dolly_zoom: '镜头做希区柯克变焦，推进同时焦段拉远',
    crane: '镜头随升降平滑上升或下降',
    whip_pan: '镜头快速横甩',
    orbit: '镜头围绕人物完成整圈环绕',
    steadicam: '镜头用斯坦尼康贴身平稳跟拍'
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
  function getMusicStyle(id) { return find('musicStyles', id); }
  function getHeat(id) { return find('heatLevels', Number(id)); }
  function getFraming(id) { return find('framings', id); }
  function getRefMode(id) { return find('refModes', id); }
  function getRefPosture(id) { return find('refPostures', id); }
  function getOutfit(id) { return find('outfits', id); }
  function getHair(id) { return find('hairstyles', id); }
  function getMakeup(id) { return find('makeups', id); }
  function getScene(id) { return find('scenes', id); }
  function getLighting(id) {
    const aliases = DATA.lightingAliases || {};
    return find('lightings', aliases[id] || id);
  }
  function getColor(id) { return find('colors', id); }
  function getVisualMood(id) { return find('visualMoods', id); }
  function getFabric(id) { return find('fabrics', id); }
  function getAccessory(id) { return find('accessories', id); }
  function getStageDepth(id) { return find('stageDepths', id); }
  function getLightShape(id) { return find('lightShapes', id); }
  function getDof(id) { return find('dofs', id); }
  function getFocusMode(id) { return find('focusModes', id); }
  function getStabilization(id) { return find('stabilizations', id); }
  function getCutRhythm(id) { return find('cutRhythms', id); }
  function getMoveQuality(id) { return find('moveQualities', id); }
  function getBodyFocus(id) { return find('bodyFocuses', id); }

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

  const SIMPLE_OPTION_FIELDS = [
    { idKey: 'visualMoodId', dataKey: 'visualMoods', fallbackId: 'music_video' },
    { idKey: 'fabricId', dataKey: 'fabrics', fallbackId: 'satin' },
    { idKey: 'accessoryId', dataKey: 'accessories', fallbackId: 'none' },
    { idKey: 'stageDepthId', dataKey: 'stageDepths', fallbackId: 'layered' },
    { idKey: 'lightShapeId', dataKey: 'lightShapes', fallbackId: 'soft' },
    { idKey: 'dofId', dataKey: 'dofs', fallbackId: 'auto' },
    { idKey: 'focusModeId', dataKey: 'focusModes', fallbackId: 'locked_face' },
    { idKey: 'stabilizationId', dataKey: 'stabilizations', fallbackId: 'gimbal' },
    { idKey: 'cutRhythmId', dataKey: 'cutRhythms', fallbackId: 'beat' },
    { idKey: 'moveQualityId', dataKey: 'moveQualities', fallbackId: 'smooth' },
    { idKey: 'bodyFocusId', dataKey: 'bodyFocuses', fallbackId: 'full_body' }
  ];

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

  // Per-shot expression falls back to the global (step 02) choice. Legacy
  // shots without expressionId therefore keep exactly their old behaviour.
  function resolveShotExpression(state, shot) {
    const global = resolveExpression(state);
    if (!shot || !shot.expressionId || shot.expressionId === 'auto') return global;
    return find('expressions', shot.expressionId) || global;
  }

  // Speed is a camera modifier: a per-shot choice overrides the step 05
  // default; 'auto' emits no extra sentence.
  function resolveShotSpeedId(state, shot) {
    const shotId = shot && shot.speedId;
    if (shotId && shotId !== 'auto' && find('shotSpeeds', shotId)) return shotId;
    return state.cameraSpeedId && find('shotSpeeds', state.cameraSpeedId) ? state.cameraSpeedId : 'auto';
  }

  function speedSentenceEn(state, shot) {
    const speed = find('shotSpeeds', resolveShotSpeedId(state, shot));
    return speed && speed.en ? speed.en : '';
  }

  function speedSentenceZh(state, shot) {
    const speed = find('shotSpeeds', resolveShotSpeedId(state, shot));
    return speed && speed.zh ? speed.zh : '';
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
        speedId: 'auto',
        expressionId: 'auto',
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
          speedId: find('shotSpeeds', raw.speedId) ? raw.speedId : 'auto',
          expressionId: find('expressions', raw.expressionId) ? raw.expressionId : 'auto',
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
    SIMPLE_OPTION_FIELDS.forEach(function (field) {
      if (!find(field.dataKey, s[field.idKey])) s[field.idKey] = field.fallbackId;
    });
    const lightingAliases = DATA.lightingAliases || {};
    Object.keys(CUSTOM_FIELDS).forEach(function (name) {
      const field = CUSTOM_FIELDS[name];
      s[field.textKey] = cleanCustomText(s[field.textKey]);
      if (name === 'lighting' && lightingAliases[s.lightingId]) s.lightingId = lightingAliases[s.lightingId];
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
    s.faceAnchor = cleanCustomText(s.faceAnchor).slice(0, 200);
    s.cameraMainSet = Boolean(s.cameraMainSet);
    // "custom" with empty text stays selected while the user is typing; the
    // prompt builders fall back to the field default until text exists.
    if (!getFraming(s.refFraming)) s.refFraming = 'full';
    if (!getRefPosture(s.refPosture)) s.refPosture = 'standing';
    if (!getFraming(s.framing)) s.framing = 'full';
    s.finalHold = Boolean(s.finalHold);
    s.includeAudio = Boolean(s.includeAudio);

    if (!getMusicStyle(s.musicStyleId)) s.musicStyleId = 'follow_genre';
    s.musicStyleCustom = cleanCustomText(s.musicStyleCustom);
    // BGM 是否不含人声语音：缺省（旧项目）按纯音乐伴奏处理。
    s.bgmInstrumental = s.bgmInstrumental !== false;
    const ref = s.audioRef && typeof s.audioRef === 'object' ? s.audioRef : {};
    const analysis = ref.analysis && typeof ref.analysis === 'object' ? {
      bpm: Number(ref.analysis.bpm) > 0 ? Math.round(Number(ref.analysis.bpm)) : 0,
      key: cleanCustomText(ref.analysis.key).slice(0, 24),
      energy: Number.isFinite(Number(ref.analysis.energy)) ? Math.max(0, Math.min(1, Number(ref.analysis.energy))) : 0,
      beatStrength: Number.isFinite(Number(ref.analysis.beatStrength)) ? Math.max(0, Math.min(1, Number(ref.analysis.beatStrength))) : 0
    } : null;
    s.audioRef = {
      source: ['none', 'file', 'video'].indexOf(ref.source) !== -1 ? ref.source : 'none',
      name: cleanCustomText(ref.name).slice(0, 120),
      duration: Number.isFinite(Number(ref.duration)) ? Math.max(0, Number(ref.duration)) : 0,
      note: cleanCustomText(ref.note),
      // 旧项目（无 purpose 字段）默认按衔接处理，保持原有提示词语义；
      // 新上传由 applyAudioRef 显式写入 'rhythm'。
      purpose: ref.purpose === 'rhythm' ? 'rhythm' : 'bridge',
      analysis: analysis
    };
    if (s.audioRef.source === 'none') {
      s.audioRef.name = '';
      s.audioRef.duration = 0;
      s.audioRef.note = '';
      s.audioRef.analysis = null;
    }

    const videoRef = s.videoMotionRef && typeof s.videoMotionRef === 'object' ? s.videoMotionRef : {};
    s.videoMotionRef = {
      name: cleanCustomText(videoRef.name).slice(0, 120),
      duration: Number.isFinite(Number(videoRef.duration)) ? Math.max(0, Number(videoRef.duration)) : 0,
      size: Number.isFinite(Number(videoRef.size)) ? Math.max(0, Math.round(Number(videoRef.size))) : 0
    };
    const subjectRef = s.videoSubjectRef && typeof s.videoSubjectRef === 'object' ? s.videoSubjectRef : {};
    s.videoSubjectRef = {
      name: cleanCustomText(subjectRef.name).slice(0, 120),
      size: Number.isFinite(Number(subjectRef.size)) ? Math.max(0, Math.round(Number(subjectRef.size))) : 0
    };
    if (s.refMode !== 'video_motion') {
      s.videoMotionRef = { name: '', duration: 0, size: 0 };
      s.videoSubjectRef = { name: '', size: 0 };
    }

    const mr = s.musicRecognition && typeof s.musicRecognition === 'object' ? s.musicRecognition : {};
    const validStyles = ['slow_burn', 'dark_rnb', 'future_house', 'kpop_edm', 'hiphop', 'cinematic', 'lofi'];
    const candidates = Array.isArray(mr.candidates) ? mr.candidates.filter(function (c) {
      return c && validStyles.indexOf(c.id) !== -1;
    }).slice(0, 7).map(function (c) {
      return {
        id: c.id,
        score: Number.isFinite(Number(c.score)) ? Math.max(0, Math.min(100, Math.round(Number(c.score)))) : 0,
        reason: cleanCustomText(c.reason).slice(0, 160)
      };
    }) : [];
    const features = mr.features && typeof mr.features === 'object' ? mr.features : null;
    s.musicRecognition = {
      status: ['none', 'running', 'done', 'failed'].indexOf(mr.status) !== -1 ? mr.status : 'none',
      source: ['local', 'audio'].indexOf(mr.source) !== -1 ? mr.source : '',
      clipName: cleanCustomText(mr.clipName).slice(0, 120),
      features: features ? {
        bpm: Number.isFinite(Number(features.bpm)) ? Math.max(0, Math.min(300, Math.round(Number(features.bpm)))) : 0,
        key: cleanCustomText(features.key).slice(0, 20),
        energy: Number.isFinite(Number(features.energy)) ? Math.max(0, Math.min(1, Number(features.energy))) : 0,
        brightness: Number.isFinite(Number(features.brightness)) ? Math.max(0, Math.min(1, Number(features.brightness))) : 0,
        bassRatio: Number.isFinite(Number(features.bassRatio)) ? Math.max(0, Math.min(1, Number(features.bassRatio))) : 0,
        beatStrength: Number.isFinite(Number(features.beatStrength)) ? Math.max(0, Math.min(1, Number(features.beatStrength))) : 0,
        duration: Number.isFinite(Number(features.duration)) ? Math.max(0, Number(features.duration)) : 0
      } : null,
      description: cleanCustomText(mr.description).slice(0, 200),
      candidates: candidates,
      aiStyleId: validStyles.indexOf(mr.aiStyleId) !== -1 ? mr.aiStyleId : '',
      aiReason: cleanCustomText(mr.aiReason).slice(0, 200),
      adoptedId: validStyles.indexOf(mr.adoptedId) !== -1 ? mr.adoptedId : '',
      error: cleanCustomText(mr.error).slice(0, 180),
      at: Number.isFinite(Number(mr.at)) ? Number(mr.at) : 0
    };

    const genre = getGenre(s.genreId);
    s.bpm = Number(s.bpm);
    if (!Number.isFinite(s.bpm)) s.bpm = genre.bpm;
    s.bpm = Math.max(60, Math.min(150, s.bpm));

    s.duration = nearestNumber(platform.durations, s.duration || 8);
    if (platform.aspects.indexOf(s.aspect) === -1) s.aspect = '9:16';
    if (platform.refModes.indexOf(s.refMode) === -1) s.refMode = 'none';
    s.bodyMode = s.bodyMode === 'match_ref' ? 'match_ref' : 'params';
    s.faceAnchor = cleanCustomText(s.faceAnchor).slice(0, 200);

    if (s.cameraId !== CUSTOM_ID && !getCamera(s.cameraId)) s.cameraId = 'static';
    if (!find('shotSpeeds', s.cameraSpeedId)) s.cameraSpeedId = 'auto';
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
    if (hasVideoMotionRef(s)) refLabel += ' · ' + s.videoMotionRef.name;
    if (hasVideoSubjectRef(s)) refLabel += ' · 主角参考 ' + s.videoSubjectRef.name;
    const template = getStoryboardTemplate(s.storyboard.templateId);
    const rows = [
      { label: '模型', value: 'MiniMax H3 · 视频' },
      { label: '画幅', value: s.aspect + ' · ' + s.duration + ' 秒' },
      { label: '分镜', value: s.storyboard.shotCount + ' 镜 · ' + template.name },
      { label: '风格', value: genre.name + ' · 辣度 ' + heat.id + ' ' + heat.name },
      { label: '视觉气质', value: (getVisualMood(s.visualMoodId) || { name: '—' }).name },
      { label: '参考', value: refLabel }
    ];
    rows.push({ label: '造型', value: resolveLook(s, 'outfit').name + ' / ' + resolveLook(s, 'hair').name });
    rows.push({ label: '面料 / 配饰', value: (getFabric(s.fabricId) || { name: '—' }).name + ' / ' + (getAccessory(s.accessoryId) || { name: '—' }).name });
    const body = describeBody(s);
    if (body.summary) rows.push({ label: '身材', value: body.summary });
    if (s.faceAnchor) rows.push({ label: '五官锚点', value: s.faceAnchor });
    rows.push({ label: '场景', value: resolveLook(s, 'scene').name + ' / ' + resolveLook(s, 'lighting').name });
    rows.push({ label: '纵深 / 光形', value: (getStageDepth(s.stageDepthId) || { name: '—' }).name + ' / ' + (getLightShape(s.lightShapeId) || { name: '—' }).name });
    rows.push({ label: '主镜头', value: framing.name + ' / ' + camera.name });
    const speed = find('shotSpeeds', s.cameraSpeedId) || { name: '—' };
    const speedOverrides = (s.storyboard.shots || []).filter(function (shot) { return shot.speedId && shot.speedId !== 'auto'; }).length;
    rows.push({ label: '运镜速度', value: speed.name + (speedOverrides ? ' · ' + speedOverrides + ' 镜覆盖' : '') });
    const expressionOverrides = (s.storyboard.shots || []).filter(function (shot) { return shot.expressionId && shot.expressionId !== 'auto'; }).length;
    rows.push({ label: '表情', value: resolveExpression(s).name + (expressionOverrides ? ' · ' + expressionOverrides + ' 镜覆盖' : '') });
    rows.push({ label: '机位 / 焦段', value: resolveLook(s, 'angle').name + ' / ' + resolveLook(s, 'lens').name });
    rows.push({ label: '焦点 / 稳定', value: (getFocusMode(s.focusModeId) || { name: '—' }).name + ' / ' + (getStabilization(s.stabilizationId) || { name: '—' }).name });
    rows.push({ label: '动作', value: moves.length + ' / ' + maxMovesForShots(s.storyboard.shotCount) + ' 个 · ' + s.bpm + ' BPM' });
    rows.push({ label: '剪辑 / 质感', value: (getCutRhythm(s.cutRhythmId) || { name: '—' }).name + ' · ' + (getMoveQuality(s.moveQualityId) || { name: '—' }).name });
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

  function faceAnchorEn(s) {
    const text = cleanCustomText(s.faceAnchor);
    return text ? ' Her facial proportions and features stay consistent with this reference description: ' + text + '.' : '';
  }

  function faceAnchorZh(s) {
    const text = cleanCustomText(s.faceAnchor);
    return text ? '五官比例与特征全程保持稳定，以这段描述为准：' + text + '。' : '';
  }

  function continuityEn(s) {
    return 'Continuity across all shots: the same adult woman with a stable face, hairstyle, outfit and body proportions, one consistent space and light direction, crisp focus, natural grounded movement, and a clear ending pose.' +
      (s ? faceAnchorEn(s) : '');
  }

  function continuityZh(s) {
    return '全片一致性：同一位成年女性，五官、发型、服装与身材比例稳定；空间与光线方向连续；焦点清晰，动作自然落地，结尾有明确姿势。' +
      (s ? faceAnchorZh(s) : '');
  }

  // Resolve the user-selected music style. "follow_genre" inherits the genre's
  // default; "custom" uses the typed text and falls back to the genre if empty;
  // "use_audio_ref" keeps <Audio 1> as the whole soundtrack (only once uploaded).
  function resolveMusicStyle(s, genre) {
    const style = getMusicStyle(s.musicStyleId) || getMusicStyle('follow_genre');
    if (style && style.useAudioRef) {
      return { en: genre.musicEn, zh: genre.musicZh, custom: false, useRef: musicStyleUsesRef(s) };
    }
    if (style && style.custom) {
      const custom = cleanCustomText(s.musicStyleCustom);
      return {
        en: custom || genre.musicEn,
        zh: custom || genre.musicZh,
        custom: Boolean(custom)
      };
    }
    if (style && style.auto) {
      return { en: genre.musicEn, zh: genre.musicZh, custom: false };
    }
    return {
      en: (style && style.musicEn) || genre.musicEn,
      zh: (style && style.musicZh) || genre.musicZh,
      custom: false
    };
  }

  function hasAudioRef(s) { return Boolean(s.audioRef && s.audioRef.source !== 'none'); }

  // "完全使用参考音频1": the uploaded <Audio 1> becomes the final soundtrack.
  // Requires an actual audio reference; otherwise the genre default music applies.
  function musicStyleUsesRef(s) {
    const style = getMusicStyle(s && s.musicStyleId);
    return Boolean(style && style.useAudioRef && hasAudioRef(s));
  }

  // 'rhythm' = the target track the dancer follows; 'bridge' = tail of the previous
  // clip used only for continuity. Legacy configs with no purpose default to 'bridge'
  // so previously built prompts keep their original continuity wording.
  function audioRefPurpose(s) {
    return s.audioRef && s.audioRef.purpose === 'rhythm' ? 'rhythm' : 'bridge';
  }

  // Reference-audio role declaration. Keeps only measurable dimensions
  // (tempo/key/groove/texture/mood) and forbids copying recorded content.
  function audioReferenceLineEn(s) {
    if (musicStyleUsesRef(s)) {
      return 'audio_reference:\n' +
        '<Audio 1> is the complete soundtrack of the target video. Use <Audio 1> exactly as uploaded as the final audio track: ' +
        'keep its original melody, arrangement, tempo, key and mix unchanged, with any voice in the recording left exactly as recorded. ' +
        'Do not generate, replace, re-arrange, re-voice, speed up, slow down or loop the music, and do not layer extra music, ' +
        'foley or ambience over it. Trim or fade only at the very end if the target duration requires it. ' +
        'Every footfall, hair flip and body-wave accent lands on <Audio 1>\'s beat grid.';
    }
    if (audioRefPurpose(s) === 'rhythm') {
      return 'audio_reference:\n' +
        '<Audio 1> is the target dance track. Treat it as the beat grid and tempo anchor for the performance: ' +
        'match its BPM, key, groove density, instrumental texture and mood, and make the dancer move in sync with it. ' +
        'Keep the tempo and key steady so the routine reads as one continuous performance on <Audio 1>. ' +
        'Create original melodic content; do not reproduce any vocal, spoken line, lyric, ' +
        'or recorded room noise from <Audio 1>.';
    }
    return 'audio_reference:\n' +
      '<Audio 1> is a short tail excerpt from the previous video\'s soundtrack. ' +
      'Use it only as a reference for tempo, key, groove density, instrumental texture, and mood, ' +
      'so the music continues from the previous video instead of starting fresh. ' +
      'Create original melodic content; do not reproduce any vocal, spoken line, lyric, ' +
      'or recorded room noise from <Audio 1>. ' +
      'No fade-in at the beginning and no fade-out at the end of the music bed.';
  }

  function audioReferenceLineZh(s) {
    if (musicStyleUsesRef(s)) {
      return '音频参考：<Audio 1> 是成片的完整音轨，直接原样使用参考音频 1：保留它原本的旋律、编曲、速度、调性与混音，录音中的人声也原样保留，' +
        '不重新创作、不替换、不改编、不变声、不变速、不循环，也不额外叠加配乐、音效或环境声；' +
        '如需与目标时长对齐，只在结尾处做必要裁切或淡出；动作、脚步、甩发与身体律动全部踩在 <Audio 1> 的节拍网格上。';
    }
    if (audioRefPurpose(s) === 'rhythm') {
      return '音频参考：<Audio 1> 是本次的目标舞曲。以它作为节奏与速度锚点，让动作踩在它的节拍上、' +
        '速度、调性、律动密度、配器质感与情绪都与它一致，角色明显地跟着这首曲子跳舞；' +
        '全程保持速度与调性稳定，让整段表演读起来像踩着同一首曲子。请创作全新的旋律，' +
        '不要复制 <Audio 1> 中的人声、台词、歌词或环境底噪。';
    }
    return '音频参考：<Audio 1> 是上一段视频音轨的尾段片段。仅将它的速度、调性、律动密度、配器质感与情绪作为参考，' +
      '让音乐从上一段延续而不是重新起拍。请创作全新的旋律，不要复制 <Audio 1> 中的人声、台词、歌词或环境底噪；' +
      '音乐开头不淡入、结尾不淡出。';
  }

  function hasVideoMotionRef(s) {
    return s.refMode === 'video_motion' && Boolean(s.videoMotionRef && s.videoMotionRef.name);
  }

  function hasVideoSubjectRef(s) {
    return hasVideoMotionRef(s) && Boolean(s.videoSubjectRef && s.videoSubjectRef.name);
  }

  function videoMotionLineEn(s) {
    const subject = hasVideoSubjectRef(s)
      ? 'The lead performer in the target video is the adult woman shown in <Picture 1>. Preserve her face, hairstyle and body proportions consistently across every shot.\n'
      : '';
    const identity = hasVideoSubjectRef(s)
      ? 'Use <Video 1> only for motion: do not copy the reference video performer\'s identity, face, outfit, background or camera angles; the lead woman\'s identity comes solely from <Picture 1>. '
      : 'Use <Video 1> only for motion: do not copy the performer\'s identity, face, outfit, background or camera angles. ';
    return 'video_motion_reference:\n' + subject +
      '<Video 1> is the dance motion reference. Replicate the adult performer\'s poses, limb trajectories, ' +
      'weight shifts, step patterns, shoulder and hip isolations, timing and movement phrasing from the ' +
      'reference video as closely as possible; the resulting choreography should be identical or highly ' +
      'similar to <Video 1>. Maintain the same body orientation and hand paths, and carry the motion ' +
      'continuity across every shot transition. ' + identity +
      'Follow the wardrobe, stage, framing, camera moves and shot plan written in this prompt, and keep the selected duration.';
  }

  function videoMotionLineZh(s) {
    const subject = hasVideoSubjectRef(s) ? '人物主角以 <Picture 1> 为准：保留其五官、发型与身材比例，并贯穿所有镜头。' : '';
    const identity = hasVideoSubjectRef(s)
      ? '不要复制参考视频中人物的身份、脸部、服装、背景或机位；人物主角形象仅取自 <Picture 1>。'
      : '不要复制视频中的人物身份、脸部、服装、背景或机位。';
    return '动作参考视频：' + subject + '仅把 <Video 1> 作为舞蹈动作参考。复刻视频中成年女性的姿势、肢体轨迹、重心转移、步伐、肩胯律动、发力节奏与动作先后顺序，' +
      '让成片的舞蹈与参考视频相同或高度近似；身体朝向、手臂路径与镜头间的动作衔接也要保持一致。' +
      identity + '造型、舞台、景别、运镜与分镜仍按本提示词执行，并保持在所选时长内。';
  }

  function soundscapeEn(s, ctx) {
    if (musicStyleUsesRef(s)) {
      return 'The complete soundtrack is <Audio 1>, kept intact; no additional room tone, foley or sound effects are added.';
    }
    const base = 'Low room tone, soft fabric movement, light heel clicks on the beat, and a quiet breath.';
    if (!hasAudioRef(s)) return base;
    return 'Low room tone matching <Audio 1>, soft fabric movement, light heel clicks on <Audio 1>\'s beat, ' +
      'and a quiet breath. Keep the same ambient bed and spatial character across the cut; introduce no new room noise.';
  }

  function musicLineEn(s, ctx) {
    if (musicStyleUsesRef(s)) {
      return 'Use <Audio 1> in full as the soundtrack: the original uploaded audio at its own tempo and key, ' +
        'unchanged in melody, vocals, arrangement and mix; no newly generated music and nothing layered over it, ' +
        'with the final pose landing on a strong beat of <Audio 1>.';
    }
    const style = resolveMusicStyle(s, ctx.genre);
    const noVocals = s.bgmInstrumental !== false;
    const styleText = style.custom ? style.en : (noVocals ? 'Instrumental ' + style.en : style.en);
    // "BGM 不含人声" 勾选项：勾选 = 纯音乐伴奏；取消勾选 = 允许人声演唱 / 念白。
    const vocalText = noVocals
      ? (style.custom ? 'purely instrumental, no vocals, no lyrics, no spoken words' : 'no vocals, no lyrics, no spoken words')
      : 'vocals allowed where the style calls for them';
    const base = styleText + ' at ' + s.bpm + ' BPM, ' + vocalText + ', steady rhythm, ending on a soft accent with the final pose.';
    if (!hasAudioRef(s)) return base;
    if (audioRefPurpose(s) === 'rhythm') {
      return styleText + ' locked to <Audio 1>\'s tempo, key and beat grid (approximately ' + s.bpm + ' BPM), ' + vocalText + ', steady rhythm. ' +
        'The dance is performed in sync with <Audio 1>, with footfalls and accents on its beats, so the routine reads as one continuous performance on that track. ' +
        'Build to a soft accent on the final pose and hold the tempo and key steady through the ending. ' +
        'Create original melodic material; do not copy any melody, vocal, lyric, or recorded noise from <Audio 1>.';
    }
    return styleText + ' matching <Audio 1>\'s tempo and key (approximately ' + s.bpm + ' BPM), ' + vocalText + ', steady rhythm. ' +
      'Preserve the same key, groove density, and instrumental texture as <Audio 1> so the music reads as one continuous track across the cut. ' +
      'Begin mid-groove without a fresh downbeat, build to a soft accent on the final pose, and hold the tempo and key steady through the ending. ' +
      'Create original melodic material; do not copy any melody, vocal, lyric, or recorded noise from <Audio 1>.';
  }

  function soundFields(s, ctx) {
    if (!ctx.includeAudio) {
      return [
        'overall_soundscape: N/A',
        'non_diegetic_music: N/A'
      ];
    }
    return [
      'overall_soundscape: ' + soundscapeEn(s, ctx),
      'non_diegetic_music: ' + musicLineEn(s, ctx)
    ];
  }

  function beatGridLineEn() {
    return 'All footfalls, hair flips, and body-wave accents land on <Audio 1>\'s beat grid; ' +
      'any hard cut falls on a strong beat.';
  }

  function endSentence(text) {
    const value = String(text == null ? '' : text).trim();
    if (!value) return '';
    return /[.!?。！？]$/.test(value) ? value : value + '.';
  }

  // Film-level camera setup (main angle + lens). Reference-frame modes inherit
  // both from the reference picture, so they are intentionally omitted there.
  function cameraDetailEn(state) {
    const parts = [];
    const dof = getDof(state.dofId);
    const focus = getFocusMode(state.focusModeId);
    const stabilization = getStabilization(state.stabilizationId);
    if (dof && dof.en) parts.push('Depth of field: ' + dof.en + '.');
    if (focus && focus.en) parts.push('Focus strategy: ' + focus.en + '.');
    if (stabilization && stabilization.en) parts.push('Camera support: ' + stabilization.en + '.');
    return parts.join(' ');
  }

  function cameraDetailZh(state) {
    const parts = [];
    const dof = getDof(state.dofId);
    const focus = getFocusMode(state.focusModeId);
    const stabilization = getStabilization(state.stabilizationId);
    if (dof && dof.zh) parts.push('景深：' + dof.zh + '。');
    if (focus && focus.zh) parts.push('焦点策略：' + focus.zh + '。');
    if (stabilization && stabilization.zh) parts.push('稳定方式：' + stabilization.zh + '。');
    return parts.join('');
  }

  function lookDetailEn(state) {
    const parts = [];
    const fabric = getFabric(state.fabricId);
    const accessory = getAccessory(state.accessoryId);
    if (fabric && fabric.en) parts.push('Fabric finish: ' + fabric.en + '.');
    if (accessory && accessory.en) parts.push('Accessory: ' + accessory.en + '.');
    return parts.join(' ');
  }

  function lookDetailZh(state) {
    const parts = [];
    const fabric = getFabric(state.fabricId);
    const accessory = getAccessory(state.accessoryId);
    if (fabric && fabric.zh) parts.push('面料质感：' + fabric.zh + '。');
    if (accessory && accessory.zh) parts.push('配饰：' + accessory.zh + '。');
    return parts.join('');
  }

  function stageDetailEn(state) {
    const parts = [];
    const depth = getStageDepth(state.stageDepthId);
    const shape = getLightShape(state.lightShapeId);
    if (depth && depth.en) parts.push('Space and depth: ' + depth.en + '.');
    if (shape && shape.en) parts.push('Light shape: ' + shape.en + '.');
    return parts.join(' ');
  }

  function stageDetailZh(state) {
    const parts = [];
    const depth = getStageDepth(state.stageDepthId);
    const shape = getLightShape(state.lightShapeId);
    if (depth && depth.zh) parts.push('空间纵深：' + depth.zh + '。');
    if (shape && shape.zh) parts.push('光形光质：' + shape.zh + '。');
    return parts.join('');
  }

  function editingLineEn(state) {
    const rhythm = getCutRhythm(state.cutRhythmId);
    return rhythm && rhythm.en ? 'Editing rhythm: ' + rhythm.en + '.' : '';
  }

  function editingLineZh(state) {
    const rhythm = getCutRhythm(state.cutRhythmId);
    return rhythm && rhythm.zh ? '剪辑节奏：' + rhythm.zh + '。' : '';
  }

  function performanceLineEn(state) {
    const quality = getMoveQuality(state.moveQualityId);
    const focus = getBodyFocus(state.bodyFocusId);
    const parts = [];
    if (quality && quality.en) parts.push('Performance quality: ' + quality.en + '.');
    if (focus && focus.en) parts.push('Body focus: ' + focus.en + '.');
    return parts.join(' ');
  }

  function performanceLineZh(state) {
    const quality = getMoveQuality(state.moveQualityId);
    const focus = getBodyFocus(state.bodyFocusId);
    const parts = [];
    if (quality && quality.zh) parts.push('动作质感：' + quality.zh + '。');
    if (focus && focus.zh) parts.push('动作焦点：' + focus.zh + '。');
    return parts.join('');
  }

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
    const detail = cameraDetailEn(state);
    return (parts.join(' ') + (detail ? ' ' + detail : '')).trim();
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
    parts.push(cameraDetailZh(state));
    return parts.join('');
  }

  function shotCameraSentenceEn(item, ctx) {
    const shot = item.shot;
    let base;
    if (shot.cameraId === CUSTOM_ID) {
      const text = cleanCustomText(ctx.state.cameraCustom);
      base = text ? endSentence(text) : 'The camera holds a static shot.';
    } else if (item.index === 0 && ctx.firstFrame && shot.cameraId === 'static') {
      base = 'The camera keeps the reference framing and stays static.';
    } else {
      base = CAMERA_SENTENCE_EN[shot.cameraId] || 'The camera holds a static shot.';
    }
    const speed = speedSentenceEn(ctx.state, shot);
    return speed ? base + ' ' + speed : base;
  }

  function shotCameraSentenceZh(item, ctx) {
    const shot = item.shot;
    let base;
    if (shot.cameraId === CUSTOM_ID) {
      const text = cleanCustomText(ctx.state.cameraCustom);
      base = text ? (/[。！？.!?]$/.test(text) ? text : text + '。') : '镜头保持固定。';
    } else {
      base = (CAMERA_SENTENCE_ZH[shot.cameraId] || '镜头保持固定') + '。';
    }
    const speed = speedSentenceZh(ctx.state, shot);
    return speed ? base + speed + '。' : base;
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
    const lookDetails = lookDetailEn(s);
    if (lookDetails) parts.push(lookDetails);
    const stageDetails = stageDetailEn(s);
    if (stageDetails) parts.push(stageDetails);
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
    const lookDetails = lookDetailZh(s);
    if (lookDetails) sentences.push(lookDetails);
    const stageDetails = stageDetailZh(s);
    if (stageDetails) sentences.push(stageDetails);
    const match = matchRefSentenceZh(s);
    if (match) sentences.push(match);
    return sentences.join('');
  }

  // Three-part framing for first/last-frame modes: subject and environment are
  // split out of the combined reference look so each shot can be written as
  // camera movement / subject change / environment change.
  function referenceSubjectEn(s, ctx) {
    const parts = [];
    if (!isMatchRef(s, 'hair')) parts.push('Her hair is ' + ctx.hair.en + '.');
    if (!isMatchRef(s, 'makeup')) parts.push('Makeup: ' + ctx.makeup.en + '.');
    if (!isMatchRef(s, 'outfit')) parts.push('She is wearing ' + ctx.outfit.en + '.');
    if (ctx.body && ctx.body.en) parts.push(ctx.body.en);
    const lookDetails = lookDetailEn(s);
    if (lookDetails) parts.push(lookDetails);
    return parts.join(' ');
  }

  function referenceEnvironmentEn(s, ctx) {
    const parts = [];
    if (!isMatchRef(s, 'scene')) parts.push('The setting is ' + ctx.scene.en + '.');
    if (!isMatchRef(s, 'lighting')) parts.push('Lighting: ' + ctx.lighting.en + '.');
    if (!isMatchRef(s, 'color')) parts.push('Color palette: ' + ctx.color.en + '.');
    const stageDetails = stageDetailEn(s);
    if (stageDetails) parts.push(stageDetails);
    const match = matchRefSentenceEn(s);
    if (match) parts.push(match);
    return parts.join(' ');
  }

  function referenceSubjectZh(s, ctx) {
    const parts = [];
    const look = [];
    if (!isMatchRef(s, 'hair')) look.push(ctx.hair.zh);
    if (!isMatchRef(s, 'makeup')) look.push(ctx.makeup.zh);
    if (!isMatchRef(s, 'outfit')) look.push('穿' + ctx.outfit.zh);
    if (look.length) parts.push('一位成年女性，' + look.join('，') + '。');
    if (ctx.body && ctx.body.zh) parts.push(ctx.body.zh);
    const lookDetails = lookDetailZh(s);
    if (lookDetails) parts.push(lookDetails);
    return parts.join('');
  }

  function referenceEnvironmentZh(s, ctx) {
    const parts = [];
    const stage = [];
    if (!isMatchRef(s, 'scene')) stage.push('场景：' + ctx.scene.zh);
    if (!isMatchRef(s, 'lighting')) stage.push('灯光：' + ctx.lighting.zh);
    if (!isMatchRef(s, 'color')) stage.push('色调：' + ctx.color.zh);
    if (stage.length) parts.push(stage.join('；') + '。');
    const stageDetails = stageDetailZh(s);
    if (stageDetails) parts.push(stageDetails);
    const match = matchRefSentenceZh(s);
    if (match) parts.push(match);
    return parts.join('');
  }

  function framedShotLineEn(item, ctx) {
    const shot = item.shot;
    const head = [];
    const camera = [];
    const subject = [];
    const environment = [];

    if (item.index === 0) {
      head.push('[Shot 1] Live-action, ' + ctx.state.aspect + ', ' + item.framing.phraseEn + '.');
      const setup = cameraSetupEn(ctx.state);
      if (setup) camera.push(setup);
    } else {
      head.push('At ' + item.timeCode + ', ' + item.transition.phraseEn + ' ' + item.framing.phraseEn + '.');
    }
    head.push(capitalize(item.position.phraseEn) + '.');

    if (item.index === 0) {
      if (ctx.firstFrame) {
        subject.push('The adult woman from <Picture 1> is fully referenced at 0.00 seconds. Preserve her face, hairstyle, outfit, body proportions, background, lighting and framing.');
      } else if (ctx.firstAndLast) {
        subject.push('The shot begins on Picture 1; the same adult woman and the same space link both anchors.');
      }
      const subjectLook = referenceSubjectEn(ctx.state, ctx);
      if (subjectLook) subject.push(subjectLook);
      const env = referenceEnvironmentEn(ctx.state, ctx);
      if (env) environment.push(env);
      subject.push('Dance style: ' + ctx.genre.nameEn + '. Overall mood: ' + ctx.heat.toneEn + '.');
      const visualMood = getVisualMood(ctx.state.visualMoodId);
      if (visualMood && visualMood.en) subject.push('Visual mood: ' + visualMood.en + '.');
    } else if (ctx.lastFrame && item.final) {
      subject.push('The final composition matches <Picture 1> at ' + h3Duration(ctx.state) + ' seconds, including her face, outfit, lighting and framing.');
    }

    if (item.move) {
      subject.push(capitalize(item.move.phraseEn) + '.');
      item.extraMoves.forEach(function (move) { subject.push('Then ' + move.phraseEn + '.'); });
    } else {
      subject.push('She holds a clear dance pose while the camera reveals the space.');
    }
    camera.push(capitalize(shotCameraSentenceEn(item, ctx)));
    const expression = resolveShotExpression(ctx.state, shot);
    if (expression && expression.en) subject.push('Expression: ' + expression.en + '.');
    if (shot.focus) camera.push('[Focus: ' + shot.focus + ']');
    if (item.final && ctx.state.finalHold) subject.push('The final second settles into a clear ending pose.');
    if (shot.handoff) {
      subject.push('[Handoff: ' + shot.handoff + ']');
    } else if (!item.final) {
      subject.push('This shot ends in a stable pose that the next shot continues from.');
    }
    if (!environment.length) environment.push('The surrounding environment and lighting stay consistent within this shot.');

    return head.concat([
      '[Camera movement] ' + camera.join(' '),
      '[Subject change] ' + subject.join(' '),
      '[Environment change] ' + environment.join(' ')
    ]).join(' ');
  }

  function framedShotLineZh(item, ctx) {
    const shot = item.shot;
    const head = [];
    const camera = [];
    const subject = [];
    const environment = [];

    if (item.index === 0) {
      head.push('镜头 1（' + item.range + '）：' + item.framing.phraseZh + '。');
      const setup = cameraSetupZh(ctx.state);
      if (setup) camera.push(setup);
    } else {
      head.push('镜头 ' + item.number + '（' + item.range + '）：' + item.framing.phraseZh + '。');
    }
    head.push(item.position.phraseZh + '。');

    if (item.index === 0) {
      if (ctx.firstFrame) {
        subject.push('以参考图为首帧，保留图中成年女性的脸、发型、服装、身材比例、背景、光线与构图。');
      } else if (ctx.firstAndLast) {
        subject.push('从第一张参考图的姿势与构图开始，同一位成年女性贯穿全片。');
      }
      const subjectLook = referenceSubjectZh(ctx.state, ctx);
      if (subjectLook) subject.push(subjectLook);
      const env = referenceEnvironmentZh(ctx.state, ctx);
      if (env) environment.push(env);
      subject.push('舞种：' + ctx.genre.name + '；气质：' + ctx.heat.toneZh + '。');
      const visualMood = getVisualMood(ctx.state.visualMoodId);
      if (visualMood && visualMood.zh) subject.push('视觉气质：' + visualMood.zh + '。');
    } else if (ctx.lastFrame && item.final) {
      subject.push('最终构图对齐尾帧参考图，保留其中的脸、服装、光线与机位。');
    }

    if (item.move) {
      subject.push(item.move.phraseZh + '。');
      item.extraMoves.forEach(function (move) { subject.push('随后' + move.phraseZh + '。'); });
    } else {
      subject.push('保持清晰的舞蹈姿势，由镜头揭示空间。');
    }
    camera.push(shotCameraSentenceZh(item, ctx));
    const expression = resolveShotExpression(ctx.state, shot);
    if (expression && expression.zh) subject.push('神情：' + expression.zh + '。');
    if (shot.focus) camera.push('焦点：' + shot.focus + '。');
    if (item.final && ctx.state.finalHold) subject.push('最后 1 秒停在清晰的 ending pose。');
    if (shot.handoff) {
      subject.push('交接：' + shot.handoff + '。');
    } else if (!item.final) {
      subject.push('本镜以稳定姿势结束，下一镜从这里接续。');
    }
    if (!environment.length) environment.push('本镜周围环境与光线保持稳定。');

    return head.concat([
      '【镜头运动】' + camera.join(''),
      '【主体变化】' + subject.join(''),
      '【环境变化】' + environment.join('')
    ]).join('');
  }

  function shotLineEn(item, ctx) {
    if (ctx.firstFrame || ctx.lastFrame || ctx.firstAndLast) return framedShotLineEn(item, ctx);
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
        const lookDetails = lookDetailEn(ctx.state);
        if (lookDetails) parts.push(lookDetails);
        const stageDetails = stageDetailEn(ctx.state);
        if (stageDetails) parts.push(stageDetails);
        const matchSentence = matchRefSentenceEn(ctx.state);
        if (matchSentence) parts.push(matchSentence);
      }
      parts.push('Dance style: ' + ctx.genre.nameEn + '. Overall mood: ' + ctx.heat.toneEn + '.');
      const visualMood = getVisualMood(ctx.state.visualMoodId);
      if (visualMood && visualMood.en) parts.push('Visual mood: ' + visualMood.en + '.');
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
    const shotExpression = resolveShotExpression(ctx.state, shot);
    if (shotExpression && shotExpression.en) parts.push('Expression: ' + shotExpression.en + '.');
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
    if (ctx.firstFrame || ctx.lastFrame || ctx.firstAndLast) return framedShotLineZh(item, ctx);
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
        const lookDetails = lookDetailZh(ctx.state);
        if (lookDetails) parts.push(lookDetails);
        const stageDetails = stageDetailZh(ctx.state);
        if (stageDetails) parts.push(stageDetails);
        const matchSentenceZh = matchRefSentenceZh(ctx.state);
        if (matchSentenceZh) parts.push(matchSentenceZh);
      }
      parts.push('舞种：' + ctx.genre.name + '；气质：' + ctx.heat.toneZh + '。');
      const visualMood = getVisualMood(ctx.state.visualMoodId);
      if (visualMood && visualMood.zh) parts.push('视觉气质：' + visualMood.zh + '。');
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
    const shotExpressionZh = resolveShotExpression(ctx.state, shot);
    if (shotExpressionZh && shotExpressionZh.zh) parts.push('神情：' + shotExpressionZh.zh + '。');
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
    const sounds = soundFields(s, ctx);
    const fields = [];
    if (hasVideoMotionRef(s)) fields.push(videoMotionLineEn(s));
    if (ctx.includeAudio && hasAudioRef(s)) fields.push(audioReferenceLineEn(s));
    const extras = [editingLineEn(s), performanceLineEn(s)].filter(Boolean).join(' ');
    fields.push('integrated_multimodal_description: ' + timeline + ' ' +
      continuityEn(s) + (extras ? ' ' + extras : '') + (ctx.includeAudio && hasAudioRef(s) ? ' ' + beatGridLineEn() : ''));
    fields.push(sounds[0]);
    fields.push(sounds[1]);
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

    const useAudioRef = ctx.includeAudio && hasAudioRef(s);
    const extras = [editingLineEn(s), performanceLineEn(s)].filter(Boolean).join(' ');
    const desc = [matchSentence, plan.map(function (item) { return shotLineEn(item, ctx); }).join(' '),
      continuityEn(s) + (extras ? ' ' + extras : '') + (useAudioRef ? ' ' + beatGridLineEn() : '')]
      .filter(Boolean).join(' ');
    const sounds = soundFields(s, ctx);
    const blocks = ['subject_definitions:\n' + subjectDefs.join('\n')];
    if (hasVideoMotionRef(s)) blocks.push(videoMotionLineEn(s));
    if (useAudioRef) blocks.push(audioReferenceLineEn(s));
    blocks.push(
      'summary:\n' + summaryText + (useAudioRef
        ? (musicStyleUsesRef(s)
          ? ' The complete soundtrack is <Audio 1>, used in full as uploaded, with no added music.'
          : (audioRefPurpose(s) === 'rhythm'
            ? ' The dance is performed in sync with <Audio 1>, with footfalls and accents on its beat grid.'
            : ' Music and rhythm continue from <Audio 1> at the same tempo and key, without a new downbeat.'))
        : ''),
      'retention_analysis:\n' + retention.join('\n'),
      'detailed_description:\n' + desc,
      sounds[0],
      sounds[1]
    );
    return blocks.join('\n\n');
  }

  function buildZhPrompt(s, ctx, plan) {
    const lines = ['真人实拍风格，' + s.aspect + '，' + s.duration + ' 秒，共 ' + plan.length + ' 个镜头。'];
    if (hasVideoMotionRef(s)) lines.push(videoMotionLineZh(s));
    lines.push('分镜时间线：');
    plan.forEach(function (item) { lines.push(shotLineZh(item, ctx)); });
    lines.push(continuityZh(s));
    const editing = editingLineZh(s);
    const performance = performanceLineZh(s);
    if (editing) lines.push(editing);
    if (performance) lines.push(performance);
    if (ctx.includeAudio) {
      const style = resolveMusicStyle(s, ctx.genre);
      const vocalZh = s.bgmInstrumental !== false ? '纯音乐伴奏，不含人声、歌词或念白' : '允许出现人声演唱或念白';
      if (hasAudioRef(s)) {
        lines.push(audioReferenceLineZh(s));
        if (musicStyleUsesRef(s)) {
          lines.push('声音与配乐：成片音轨完全使用 <Audio 1>（参考音频 1），原样保留其旋律、人声、编曲、速度、调性与混音，不另创作配乐，也不叠加环境声、鞋跟声或音效；动作与剪辑全部踩在它的节拍上。');
        } else if (audioRefPurpose(s) === 'rhythm') {
          lines.push('声音：踩在 <Audio 1> 节拍上的轻鞋跟声、衣料摩擦与呼吸声，节奏与这首目标舞曲同步。');
          lines.push('配乐：以 <Audio 1> 为节奏与速度锚点的' + style.zh + '（约 ' + s.bpm + ' BPM），' + vocalZh + '，动作与音乐踩在同一个节拍网格上，舞者明显地跟着这首曲子跳；保持速度与调性稳定，让整段表演像踩着同一首曲子。创作全新旋律，不复制 <Audio 1> 中的旋律、人声、歌词或环境噪声。');
        } else {
          lines.push('声音：与上一段一致的环境底噪、衣料摩擦、踩在 <Audio 1> 节拍上的轻鞋跟声与呼吸声；剪点两侧保持相同的空间质感，不引入新的环境噪声。');
          lines.push('配乐：与 <Audio 1> 的速度与调性一致的' + style.zh + '（约 ' + s.bpm + ' BPM），' + vocalZh + '，保持相同的调性、律动密度与配器质感，让音乐在全片读起来像一条连贯的曲目；开头不重新起拍，结尾保持速度与调性不变。创作全新旋律，不复制 <Audio 1> 中的旋律、人声、歌词或环境噪声。');
        }
      } else {
        lines.push('声音：低频环境底噪、衣料摩擦、与节拍同步的轻鞋跟声与呼吸声。');
        lines.push('配乐：' + s.bpm + ' BPM 的' + style.zh + '，' + vocalZh + '，最后随定格落下轻音。');
      }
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
        videoMotionRef: hasVideoMotionRef(s),
        videoSubjectRef: hasVideoSubjectRef(s),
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

  // 剧情运镜灵感卡：只套用镜头语言（运镜/速度/转场/灯光/光形），
  // 不占导演模板位，不改变舞种、BPM 与动作链。
  function applyCinematicIdea(input, idea) {
    const s = normalizeState(clone(input));
    if (!idea) return s;
    if (getCamera(idea.cameraId)) s.cameraId = idea.cameraId;
    if (find('shotSpeeds', idea.speedId)) s.cameraSpeedId = idea.speedId;
    if (getLighting(idea.lightingId)) s.lightingId = idea.lightingId;
    if (getLightShape(idea.lightShapeId)) s.lightShapeId = idea.lightShapeId;
    const shots = s.storyboard.shots || [];
    shots.forEach(function (shot, index) {
      if (index > 0 && getTransition(idea.transition)) shot.transition = idea.transition;
    });
    return normalizeState(s);
  }

  // 角色设定图板提示词：用于前期生成参考图，不写入 H3 视频提示词。
  // 文章模板为 16:9 横版，左 40% 超大半身像 + 右 60% 三视图 + 底部局部特写。
  function buildCharacterSheetPrompt(state) {
    const s = normalizeState(state);
    const outfit = resolveLook(s, 'outfit');
    const hair = resolveLook(s, 'hair');
    const makeup = resolveLook(s, 'makeup');
    const body = describeBody(s);
    const anchor = cleanCustomText(s.faceAnchor);
    const parts = [];
    parts.push('塑造一位年轻东方女性，五官比例协调、柔和精致，皮肤保留真实细腻的纹理与自然光影层次，整体气质清透自然，具有高级时尚的镜头表现力。');
    if (anchor) parts.push('五官按以下比例与特征塑造，全程保持同一人：' + anchor + '。');
    if (hair && hair.zh) parts.push('发型：' + hair.zh + '。');
    if (makeup && makeup.zh) parts.push('妆容：' + makeup.zh + '。');
    if (outfit && outfit.zh) parts.push('穿着：' + outfit.zh + '。');
    if (body && body.zh) parts.push('身材：' + body.zh + '。');
    parts.push('生成一张 16:9 横版高清人物角色设定图，纯白摄影棚背景，采用专业时尚杂志人物档案排版：左侧约占画面 40%，展示超大比例半身肖像，重点突出面部五官、眼神、妆容与发型；右侧约占 60%，依次排列人物正面、90 度侧面及背面全身三视图，完整展示身材比例、服装与发型；底部横向排列五组局部细节特写，分别展示眼睛、嘴唇、面部妆容、服装领口与配饰细节。');
    parts.push('所有视角都严格保持同一人物的面部特征、五官比例、脸型、发型、肤色与身材一致，以超大半身肖像为准，各视角自然呈现同一人的稳定形象。');
    parts.push('采用柔和高品质的专业影棚光线，高清写实摄影质感，真实细腻的皮肤纹理与发丝细节，画面布局整洁、留白合理，整体呈现精致高级的商业时尚人物设定效果。');
    return parts.join('\n');
  }

  const API = {
    DATA: DATA,
    FRAME_RANK: FRAME_RANK,
    makeDefaultState: makeDefaultState,
    normalizeState: normalizeState,
    applyPreset: applyPreset,
    generate: generate,
    getSummary: getSummary,
    getCinematicIdeas: function () { return list('cinematicIdeas'); },
    applyCinematicIdea: applyCinematicIdea,
    buildCharacterSheetPrompt: buildCharacterSheetPrompt,
    getPlatform: getPlatform,
    getKind: getKind,
    getGenre: getGenre,
    getMusicStyle: getMusicStyle,
    resolveMusicStyle: function (s) { return resolveMusicStyle(s, getGenre(s.genreId)); },
    hasAudioRef: hasAudioRef,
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
    getExpressions: function () { return list('expressions'); },
    getShotSpeeds: function () { return list('shotSpeeds'); },
    resolveShotExpression: resolveShotExpression,
    resolveShotSpeedId: resolveShotSpeedId,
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
    hasVideoMotionRef: hasVideoMotionRef,
    hasVideoSubjectRef: hasVideoSubjectRef,
    resolveExpression: resolveExpression,
    CAMERA_SENTENCE_EN: CAMERA_SENTENCE_EN,
    CAMERA_SENTENCE_ZH: CAMERA_SENTENCE_ZH
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  global.PromptEngine = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
