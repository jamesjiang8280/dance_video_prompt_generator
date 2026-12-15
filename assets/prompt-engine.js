/* Hot Dance Prompt Studio - prompt engine
 * Pure data -> state normalization and prompt generation.
 * No DOM, no external calls. Works in browser and Node.
 */

(function (global) {
  const DATA = global.HOT_DANCE_DATA || (typeof require !== 'undefined' ? require('./data.js') : null);
  if (!DATA) throw new Error('HOT_DANCE_DATA is missing');

  const FRAME_RANK = { close: 1, waist: 2, knee: 3, full: 4 };
  const NEED_LABEL = { close: '特写', waist: '半身', knee: '膝上', full: '全身' };

  const DEFAULT_STATE = {
    version: 1,
    kind: 'video',
    platformId: 'seedance',
    duration: 8,
    aspect: '9:16',
    refMode: 'none',
    refFraming: 'full',
    refPosture: 'standing',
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
    framing: 'full',
    angleId: 'eye_level',
    cameraId: 'slow_push',
    lensId: 'auto',
    dofId: 'auto',
    poseId: 's_curve',
    startPoseId: 'front',
    moves: ['side_step', 'shoulder_pop', 'point_camera', 'quarter_turn'],
    finalHold: true,
    multiRefs: [
      { role: 'person', active: true },
      { role: 'outfit', active: true },
      { role: 'scene', active: true },
      { role: 'style', active: false }
    ]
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

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function makeDefaultState() {
    return clone(DEFAULT_STATE);
  }

  function list(name) {
    return DATA[name] || [];
  }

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
  function getAngle(id) { return find('angles', id); }
  function getCamera(id) { return find('cameras', id); }
  function getLens(id) { return find('lenses', id); }
  function getDof(id) { return find('dofs', id); }
  function getPose(id) { return find('poses', id); }
  function getStartPose(id) { return find('startPoses', id); }
  function getMove(id) { return find('moves', id); }
  function getPreset(id) { return find('presets', id); }

  function getEffectiveFraming(state) {
    if (state.kind === 'video' && ['first_frame', 'last_frame', 'first_and_last'].indexOf(state.refMode) !== -1) {
      return state.refFraming;
    }
    return state.framing;
  }

  function isFirstFrame(state) {
    return state.kind === 'video' && state.refMode === 'first_frame';
  }

  function isLastFrame(state) {
    return state.kind === 'video' && state.refMode === 'last_frame';
  }

  function isFirstAndLast(state) {
    return state.kind === 'video' && state.refMode === 'first_and_last';
  }

  function isMultiRef(state) {
    return state.kind === 'video' && state.refMode === 'multi_ref';
  }

  function locksVisuals(state) {
    return state.kind === 'video' &&
      ['first_frame', 'last_frame', 'first_and_last'].indexOf(state.refMode) !== -1;
  }

  function usesRefPosture(state) {
    return state.kind === 'video' &&
      ['first_frame', 'first_and_last'].indexOf(state.refMode) !== -1;
  }

  function usesStartPose(state) {
    if (state.kind !== 'video') return false;
    return ['first_frame', 'first_and_last'].indexOf(state.refMode) === -1;
  }

  function isCharacterRef(state) {
    return (state.kind === 'video' && state.refMode === 'character') ||
      (state.kind === 'image' && state.refMode === 'reference');
  }

  function getMultiRefSlots(state) {
    const roles = list('multiRefRoles');
    const saved = Array.isArray(state.multiRefs) ? state.multiRefs : [];
    const slots = roles.map(function (role, index) {
      const entry = saved.find(function (item) { return item.role === role.id; }) ||
        saved[index] || {};
      return {
        index: index,
        role: role.id,
        roleInfo: role,
        active: entry.active !== false
      };
    });
    if (!slots.some(function (slot) { return slot.active; })) {
      if (slots[0]) slots[0].active = true;
    }
    let pictureIndex = 0;
    return slots.map(function (slot) {
      if (!slot.active) return slot;
      pictureIndex += 1;
      return Object.assign({}, slot, { pictureIndex: pictureIndex });
    });
  }

  function getMultiRefPlan(state) {
    return getMultiRefSlots(state).filter(function (slot) { return slot.active; }).map(function (slot) {
      return {
        role: slot.role,
        roleInfo: slot.roleInfo,
        pictureIndex: slot.pictureIndex,
        subjectIndex: slot.pictureIndex,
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
    if (move.chair && state.genreId !== 'chair') {
      return { ok: false, reason: '需选择椅子舞' };
    }
    if (usesRefPosture(state)) {
      if (move.chair && state.refPosture !== 'seated') {
        return { ok: false, reason: '首帧需为坐姿' };
      }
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
    if (pose.chair && state.genreId !== 'chair') {
      return { ok: false, reason: '需选择椅子舞' };
    }
    return { ok: true, reason: '' };
  }

  function getPoseStatus(pose, state) {
    if (!pose) return { ok: false, reason: '不存在的姿势' };
    if (!canSee(pose.need, state.framing)) {
      return { ok: false, reason: '需要' + (NEED_LABEL[pose.need] || pose.need) + '景别' };
    }
    return { ok: true, reason: '' };
  }

  function getCameraStatus(camera, state) {
    if (!camera) return { ok: false, reason: '不存在的运镜' };
    if (state.kind !== 'video') return { ok: true, reason: '' };
    const framing = getEffectiveFraming(state);
    if (!camera.allowed.includes(framing)) {
      return { ok: false, reason: '当前景别不适合这个运镜' };
    }
    return { ok: true, reason: '' };
  }

  function getMoveCandidates(state) {
    return list('moves').map(function (move) {
      return {
        move: move,
        status: getMoveStatus(move, state)
      };
    });
  }

  function getEffectiveMoves(state) {
    const max = maxMoves(state.duration);
    let ids = (state.moves || []).filter(function (id) {
      const move = getMove(id);
      return move && getMoveStatus(move, state).ok;
    });
    ids = ids.slice(0, max);
    if (!ids.length) {
      const genre = getGenre(state.genreId) || list('genres')[0];
      ids = (genre.moves || []).filter(function (id) {
        const move = getMove(id);
        return move && getMoveStatus(move, state).ok;
      }).slice(0, max);
      if (!ids.length) {
        ids = list('moves').filter(function (move) {
          return getMoveStatus(move, state).ok;
        }).slice(0, max).map(function (move) { return move.id; });
      }
    }
    return ids.map(function (id) { return getMove(id); }).filter(Boolean);
  }

  function getCompatibleStartPoses(state) {
    return list('startPoses').filter(function (pose) {
      return getStartPoseStatus(pose, state).ok;
    });
  }

  function getCompatiblePoses(state) {
    return list('poses').filter(function (pose) {
      return getPoseStatus(pose, state).ok;
    });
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
    const entry = list('framings').find(function (framing) {
      return framing.rank === FRAME_RANK[need];
    });
    return entry ? entry.id : 'full';
  }

  function getPresetStatus(preset, state) {
    if (!preset) return { ok: false, reason: '不存在的组合' };
    const test = Object.assign({}, state, { genreId: preset.genreId });
    if (usesRefPosture(state) && preset.genreId === 'chair' && state.refPosture !== 'seated') {
      return { ok: false, reason: '首帧需为坐姿' };
    }
    for (const id of preset.moves) {
      const move = getMove(id);
      if (!move) return { ok: false, reason: '动作缺失' };
      const status = getMoveStatus(move, test);
      if (!status.ok) return status;
    }
    return { ok: true, reason: '' };
  }

  function normalizeState(input) {
    const s = Object.assign({}, DEFAULT_STATE, clone(input || {}));
    s.kind = s.kind === 'image' ? 'image' : 'video';
    s.version = 1;

    const platformList = list('platforms').filter(function (p) { return p.kind === s.kind; });
    const platform = platformList.find(function (p) { return p.id === s.platformId; }) || platformList[0];
    s.platformId = platform.id;

    /* validate general ids */
    if (!getGenre(s.genreId)) s.genreId = 'girlgroup_stage';
    s.heat = Number(s.heat);
    if (!getHeat(s.heat)) s.heat = 2;
    if (!find('expressions', s.expressionId)) s.expressionId = 'auto';
    if (!getOutfit(s.outfitId)) s.outfitId = 'stage_bodysuit';
    if (!getHair(s.hairId)) s.hairId = 'long_straight';
    if (!getMakeup(s.makeupId)) s.makeupId = 'red_lip';
    if (!getScene(s.sceneId)) s.sceneId = 'stage';
    if (!getLighting(s.lightingId)) s.lightingId = 'overhead';
    if (!getColor(s.colorId)) s.colorId = 'fancam';
    if (!getAngle(s.angleId)) s.angleId = 'eye_level';
    if (!getCamera(s.cameraId)) s.cameraId = 'slow_push';
    if (!getLens(s.lensId)) s.lensId = 'auto';
    if (!getDof(s.dofId)) s.dofId = 'auto';
    if (!getPose(s.poseId)) s.poseId = 's_curve';
    if (!getStartPose(s.startPoseId)) s.startPoseId = 'front';
    s.finalHold = Boolean(s.finalHold);
    s.includeAudio = Boolean(s.includeAudio);

    const roles = list('multiRefRoles');
    const savedRefs = Array.isArray(s.multiRefs) ? s.multiRefs : [];
    s.multiRefs = roles.map(function (role, index) {
      const entry = savedRefs.find(function (item) { return item && item.role === role.id; }) ||
        savedRefs[index] || {};
      return { role: role.id, active: entry.active !== false };
    });
    if (!s.multiRefs.some(function (entry) { return entry.active; }) && s.multiRefs[0]) {
      s.multiRefs[0].active = true;
    }

    const genre = getGenre(s.genreId);
    s.bpm = Number(s.bpm);
    if (!Number.isFinite(s.bpm)) s.bpm = genre.bpm;
    s.bpm = Math.max(60, Math.min(150, s.bpm));

    if (s.kind === 'video') {
      s.duration = nearestNumber(platform.durations, s.duration || 8);
      if (!platform.aspects.includes(s.aspect)) s.aspect = '9:16';
      if (!platform.refModes.includes(s.refMode)) s.refMode = 'none';
      if (!getFraming(s.refFraming)) s.refFraming = 'full';
      if (!getRefPosture(s.refPosture)) s.refPosture = 'standing';
      if (!getFraming(s.framing)) s.framing = 'full';
      if (locksVisuals(s)) s.framing = s.refFraming;
    } else {
      if (!platform.aspects.includes(s.aspect)) s.aspect = '3:4';
      if (!platform.refModes.includes(s.refMode)) s.refMode = 'none';
      if (!getFraming(s.framing)) s.framing = 'full';
    }

    /* camera movement must fit visible range for video */
    const camera = getCamera(s.cameraId);
    if (s.kind === 'video' && !getCameraStatus(camera, s).ok) {
      const framing = getEffectiveFraming(s);
      const staticCamera = getCamera('static');
      if (staticCamera && staticCamera.allowed.includes(framing)) {
        s.cameraId = 'static';
      } else {
        const fallback = list('cameras').find(function (c) { return c.allowed.includes(framing); });
        s.cameraId = fallback ? fallback.id : 'static';
      }
    }

    /* video start pose */
    if (s.kind === 'video' && usesStartPose(s)) {
      let start = getStartPose(s.startPoseId);
      if (!start || !getStartPoseStatus(start, s).ok) {
        const candidates = getCompatibleStartPoses(s);
        start = candidates[0] || null;
        s.startPoseId = start ? start.id : 'front';
      }
    }

    /* image pose */
    if (s.kind === 'image') {
      let pose = getPose(s.poseId);
      if (!pose || !getPoseStatus(pose, s).ok) {
        const candidates = getCompatiblePoses(s);
        pose = candidates[0] || null;
        s.poseId = pose ? pose.id : 's_curve';
      }
    }

    /* action chain: keep visible, cap count, fill a useful fallback */
    const max = maxMoves(s.duration);
    let ids = Array.isArray(s.moves) ? s.moves.slice() : [];
    ids = ids.filter(function (id) {
      const move = getMove(id);
      return move && getMoveStatus(move, s).ok;
    });
    ids = ids.slice(0, max);
    if (!ids.length) {
      const recommended = (genre.moves || []).filter(function (id) {
        const move = getMove(id);
        return move && getMoveStatus(move, s).ok;
      }).slice(0, max);
      ids = recommended.length ? recommended : list('moves').filter(function (move) {
        return getMoveStatus(move, s).ok;
      }).slice(0, max).map(function (move) { return move.id; });
    }
    s.moves = ids;

    return s;
  }

  function applyPreset(input, preset) {
    const s = normalizeState(clone(input));
    if (!preset) return s;
    s.genreId = preset.genreId;
    s.bpm = preset.bpm;
    if (s.kind === 'video') {
      const platform = getPlatform(s.platformId);
      if (platform.durations.length) s.duration = nearestNumber(platform.durations, preset.duration);
      if (preset.genreId === 'chair' && usesStartPose(s)) s.startPoseId = 'chair';
      if (preset.genreId !== 'chair' && s.startPoseId === 'chair') s.startPoseId = 'front';
    } else if (preset.genreId === 'chair') {
      s.poseId = 'chair';
      s.framing = 'full';
    }
    s.moves = preset.moves.slice();
    return normalizeState(s);
  }

  function getSummary(state) {
    const s = normalizeState(state);
    const platform = getPlatform(s.platformId);
    const genre = getGenre(s.genreId);
    const heat = getHeat(s.heat);
    const frameAnchored = locksVisuals(s);
    const moves = getEffectiveMoves(s);
    const framing = getFraming(getEffectiveFraming(s));
    const camera = getCamera(s.cameraId);
    const refMode = getRefMode(s.refMode);
    const pose = getPose(s.poseId);
    const startPose = getStartPose(s.startPoseId);
    const outfit = getOutfit(s.outfitId);
    const hair = getHair(s.hairId);
    const scene = getScene(s.sceneId);
    const lighting = getLighting(s.lightingId);
    let refLabel = refMode ? refMode.name : '无参考图';
    if (usesRefPosture(s)) refLabel += ' · ' + getRefPosture(s.refPosture).name;
    if (isMultiRef(s)) {
      const roleNames = getMultiRefPlan(s).map(function (item) { return item.roleInfo.name; });
      refLabel += ' · ' + roleNames.join(' / ');
    }

    const rows = [
      { label: '输出', value: getKind(s.kind).name + ' · ' + platform.name },
      { label: '画幅', value: s.kind === 'video' ? s.aspect + ' · ' + s.duration + ' 秒' : s.aspect },
      { label: '风格', value: genre.name + ' · 辣度 ' + heat.id + ' ' + heat.name },
      { label: '参考', value: refLabel }
    ];

    if (frameAnchored) {
      rows.push({ label: '造型', value: '继承参考图' });
      rows.push({ label: '场景', value: '继承参考图' });
      rows.push({ label: '镜头', value: '继承构图 / ' + camera.name });
      if (s.kind === 'video') rows.push({ label: '动作', value: moves.length + ' 个动作' });
    } else {
      rows.push({ label: '造型', value: outfit.name + ' / ' + hair.name });
      rows.push({ label: '场景', value: scene.name + ' / ' + lighting.name });
      rows.push({ label: '镜头', value: framing.name + ' / ' + camera.name });
      if (s.kind === 'video') {
        rows.push({ label: '动作', value: moves.length + ' 个动作' });
      } else {
        rows.push({ label: '姿势', value: pose.name });
      }
    }

    if (s.kind === 'video') rows.push({ label: '节奏', value: s.bpm + ' BPM' });

    return rows;
  }

  function timelineSegments(duration, moves, finalHold) {
    const segments = [];
    if (!moves.length) {
      return finalHold ? [{ type: 'hold', start: 0, end: duration }] : [];
    }
    const hold = finalHold && duration > 1 ? 1 : 0;
    const moveTime = Math.max(0.2, duration - hold);
    const slice = moveTime / moves.length;
    moves.forEach(function (move, index) {
      segments.push({
        type: 'move',
        move: move,
        start: index * slice,
        end: (index + 1) * slice
      });
    });
    if (hold) segments.push({ type: 'hold', start: moveTime, end: duration });
    return segments;
  }

  function sec(value) {
    return (Math.round(value * 10) / 10).toFixed(1);
  }

  function rangeLabel(start, end, lang) {
    return sec(start) + '–' + sec(end) + (lang === 'zh' ? ' 秒' : 's');
  }

  function timelineLines(segments, lang, finalRef) {
    return segments.map(function (segment) {
      const range = rangeLabel(segment.start, segment.end, lang);
      if (segment.type === 'move') {
        return lang === 'zh'
          ? range + '：' + segment.move.phraseZh + '。'
          : range + ': ' + segment.move.phraseEn + '.';
      }
      if (finalRef) {
        return lang === 'zh'
          ? range + '：她落到' + finalRef.zh + '的最终姿势与构图。'
          : range + ': she settles into the final pose and framing established by ' + finalRef.en + '.';
      }
      return lang === 'zh'
        ? range + '：她保持最终姿势，看向镜头。'
        : range + ': she holds the final pose and keeps eye contact.';
    });
  }

  function timelineH3(segments, finalRef) {
    return segments.map(function (segment) {
      const range = sec(segment.start) + '–' + sec(segment.end) + ' seconds';
      if (segment.type === 'move') {
        return 'At ' + range + ', ' + segment.move.phraseEn + '.';
      }
      if (finalRef) {
        return 'At ' + range + ', she settles into the final pose and framing established by ' + finalRef.en + '.';
      }
      return 'At ' + range + ', she holds the final pose and keeps eye contact.';
    }).join(' ');
  }

  function capitalizeFirst(text) {
    return text ? text.charAt(0).toUpperCase() + text.slice(1) : text;
  }

  function appendNegative(text, lang, platform, negative) {
    if (platform.negativeMode !== 'append') return text;
    if (lang === 'zh') return text + '\n\n排除：' + negative.zh + '。';
    return text + '\n\nAvoid ' + negative.en + '.';
  }

  function negativeSet(state, platform) {
    if (state.kind === 'video') {
      const full = {
        zh: '模糊，低清，噪点，水印，文字，logo，扭曲，变形，五官崩坏，动作僵硬，画面抖动，比例失调，多手多脚，脚部滑步，换脸，换装，背景闪烁，多余人物，儿童化，未成年感，校服',
        en: 'lowres, blurry, watermark, text, logo, distorted faces, bad hands, extra fingers, extra limbs, face morphing, identity drift, foot sliding, floating feet, cropping, jitter, flickering background, extra people, outfit change, childlike, underage, school uniform'
      };
      return {
        full: full,
        short: {
          zh: '多手多脚，手部扭曲，五官变形，脚部滑步，文字，水印',
          en: 'extra limbs, bad hands, face morphing, foot sliding, text, logos'
        }
      };
    }
    const full = {
      zh: '低清，模糊，水印，文字，logo，多手多脚，手指扭曲，五官变形，比例失调，儿童化，未成年感，校服，塑料皮肤，多余人物',
      en: 'lowres, blurry, bad anatomy, bad hands, extra fingers, fused fingers, missing fingers, extra limbs, deformed feet, duplicate body, extra people, childlike, underage, school uniform, distorted face, watermark, text, logo, plastic skin'
    };
    return {
      full: full,
      short: {
        zh: '多手多脚，手指扭曲，五官变形，文字，水印',
        en: 'extra limbs, bad hands, child, text, watermark'
      }
    };
  }

  function buildVideoZh(s, ctx) {
    const lines = [];
    const roleMap = {};
    (ctx.multiRefPlan || []).forEach(function (entry) { roleMap[entry.role] = entry; });

    lines.push('真人实拍风格，' + s.aspect + ' 画幅，' + s.duration + ' 秒。');

    if (ctx.firstFrame) {
      lines.push('以参考图为首帧，参考图中的人物为成年女性；保留她的脸、发型、服装、身材比例、背景、光线和构图。');
      lines.push('从她当前的' + (s.refPosture === 'seated' ? '坐姿' : '姿势') + '开始。');
      lines.push('舞种：' + ctx.genre.name + '。');
      lines.push('整体气质：' + ctx.heat.toneZh + '。');
    } else if (ctx.lastFrame) {
      lines.push('视频结尾必须对齐参考图；参考图中的人物为成年女性。保留她的脸、发型、服装、身材比例、背景、光线和构图。');
      lines.push('视频从一个合理的前序状态开始：' + ctx.startPose.phraseZh + '。');
      lines.push('舞种：' + ctx.genre.name + '。');
      lines.push('整体气质：' + ctx.heat.toneZh + '。');
    } else if (ctx.firstAndLast) {
      lines.push('第一张参考图作为视频开头，第二张参考图作为结尾；两张图中的人物为成年女性。');
      lines.push('视频从第一张图的姿势与构图开始，经过下面的动作链，最终落到第二张图的姿势与构图。');
      lines.push('舞种：' + ctx.genre.name + '。');
      lines.push('整体气质：' + ctx.heat.toneZh + '。');
    } else if (ctx.multiRef) {
      lines.push('多参考图模式：');
      (ctx.multiRefPlan || []).forEach(function (entry) {
        if (entry.role === 'person') {
          lines.push('- 人物参考 ' + entry.pictureLabel + '：保留成年女性的五官与身材比例；发型和妆容按下面的造型选择。');
        } else if (entry.role === 'outfit') {
          lines.push('- 服装参考 ' + entry.pictureLabel + '：保留服装的剪裁、颜色、材质与细节。');
        } else if (entry.role === 'scene') {
          lines.push('- 场景参考 ' + entry.pictureLabel + '：保留环境的布局、材质与氛围。');
        } else if (entry.role === 'style') {
          lines.push('- 风格参考 ' + entry.pictureLabel + '：只作为整体视觉风格的弱参考。');
        }
      });
      lines.push('一位成年女性，' + ctx.hair.zh + '；妆容：' + ctx.makeup.zh + '。');
      lines.push('服装：' + (roleMap.outfit ? '按服装参考图' : ctx.outfit.zh) + '。');
      lines.push('神情：' + ctx.expression.zh + '。');
      lines.push('场景：' + (roleMap.scene ? '按场景参考图' : ctx.scene.zh) + '。');
      lines.push('灯光：' + ctx.lighting.zh + '。');
      lines.push('色调：' + ctx.color.zh + '。');
      lines.push('起始姿态：' + ctx.startPose.phraseZh + '。');
      lines.push('整体气质：' + ctx.heat.toneZh + '。');
      lines.push('舞种：' + ctx.genre.name + '。');
    } else {
      if (ctx.characterRef) {
        lines.push('仅将上传的参考图作为角色参考，保留她的五官与身材比例。');
      }
      lines.push('一位成年女性，' + ctx.hair.zh + '。');
      lines.push('妆容：' + ctx.makeup.zh + '。');
      lines.push('服装：' + ctx.outfit.zh + '。');
      lines.push('神情：' + ctx.expression.zh + '。');
      lines.push('场景：' + ctx.scene.zh + '。');
      lines.push('灯光：' + ctx.lighting.zh + '。');
      lines.push('色调：' + ctx.color.zh + '。');
      lines.push('起始姿态：' + ctx.startPose.phraseZh + '。');
      lines.push('整体气质：' + ctx.heat.toneZh + '。');
      lines.push('舞种：' + ctx.genre.name + '。');
    }

    lines.push('动作时间线：');
    lines.push.apply(lines, timelineLines(ctx.segments, 'zh', ctx.finalRef));

    if (ctx.firstFrame) {
      lines.push('镜头：保持参考图的构图与机位，' + ctx.camera.zh + '。');
      lines.push('保持她的脸、服装、背景和光线一致。');
    } else if (ctx.lastFrame) {
      lines.push('镜头：最终落到参考图的构图与机位，' + ctx.camera.zh + '。');
      lines.push('保持参考图中的脸、服装、背景和光线一致。');
    } else if (ctx.firstAndLast) {
      lines.push('镜头：从第一张参考图的构图开始，最终落到第二张参考图的构图，' + ctx.camera.zh + '。');
      lines.push('保持两张参考图中的人物身份、服装和场景连续。');
    } else {
      let cameraLine = '镜头：' + ctx.framing.phraseZh + '；' + ctx.angle.zh + '；' + ctx.camera.zh;
      if (s.lensId !== 'auto') cameraLine += '；' + ctx.lens.zh;
      cameraLine += '。';
      lines.push(cameraLine);
      lines.push(ctx.multiRef
        ? '保持参考角色与场景连续；脸、手、脚和服装不要漂移。'
        : '保持脸、手、脚、服装和场景一致。');
    }

    if (ctx.includeAudio) {
      lines.push('音乐：' + s.bpm + ' BPM ' + ctx.genre.musicZh + '，无人声、无对白。');
    }

    return lines.join('\n');
  }

  function buildVideoEn(s, ctx) {
    const lines = [];
    lines.push('Live-action, ' + s.aspect + ', ' + s.duration + ' seconds.');

    if (ctx.firstFrame) {
      lines.push('Use the uploaded reference image as the first frame; the subject is an adult woman. Preserve her face, hairstyle, outfit, body proportions, background, lighting, and framing.');
      lines.push('Starting from her current ' + (s.refPosture === 'seated' ? 'seated pose' : 'pose') + '.');
      lines.push('Dance style: ' + ctx.genre.nameEn + '.');
      lines.push('Overall mood: ' + ctx.heat.toneEn + '.');
    } else {
      if (ctx.characterRef) {
        lines.push('Use the uploaded image only as a character reference. Preserve her face and body proportions.');
      }
      lines.push('An adult woman in her mid-20s with ' + ctx.hair.en + '.');
      lines.push('Makeup: ' + ctx.makeup.en + '.');
      lines.push('Outfit: ' + ctx.outfit.en + '.');
      lines.push('Expression: ' + ctx.expression.en + '.');
      lines.push('Setting: ' + ctx.scene.en + '.');
      lines.push('Lighting: ' + ctx.lighting.en + '.');
      lines.push('Color palette: ' + ctx.color.en + '.');
      lines.push('Starting pose: ' + ctx.startPose.phraseEn + '.');
      lines.push('Overall mood: ' + ctx.heat.toneEn + '.');
      lines.push('Dance style: ' + ctx.genre.nameEn + '.');
    }

    lines.push('Choreography:');
    lines.push.apply(lines, timelineLines(ctx.segments, 'en'));

    if (ctx.firstFrame) {
      lines.push('Camera: keep the reference framing and camera position; ' + ctx.camera.en + '.');
      lines.push('Keep her face, outfit, background, and lighting consistent.');
    } else {
      let cameraLine = 'Camera: ' + ctx.framing.phraseEn + '; ' + ctx.angle.nameEn.toLowerCase() + '; ' + ctx.camera.en;
      if (s.lensId !== 'auto') cameraLine += '; shot on ' + ctx.lens.en;
      cameraLine += '.';
      lines.push(cameraLine);
      lines.push('Keep her face, hands, feet, outfit, and the setting consistent.');
    }

    if (ctx.includeAudio) {
      lines.push('Music: instrumental ' + ctx.genre.musicEn + ' at ' + s.bpm + ' BPM; no vocals, no dialogue.');
    }

    return lines.join('\n');
  }

  function buildImageZh(s, ctx) {
    const lines = [];
    lines.push('真人实拍写真，' + s.aspect + ' 画幅。');
    if (s.refMode === 'reference') {
      lines.push('仅将上传的参考图作为角色参考，保留她的五官与身材比例，重新生成下面的姿势。');
    }
    lines.push('一位成年女性，' + ctx.hair.zh + '。');
    lines.push('妆容：' + ctx.makeup.zh + '。');
    lines.push('服装：' + ctx.outfit.zh + '。');
    lines.push('神情：' + ctx.expression.zh + '。');
    lines.push('舞种：' + ctx.genre.name + '。');
    lines.push(ctx.pose.phraseZh + '。');
    lines.push('场景：' + ctx.scene.zh + '。');
    lines.push('灯光：' + ctx.lighting.zh + '。');
    lines.push('色调：' + ctx.color.zh + '。');

    let cameraLine = '镜头：' + ctx.framing.phraseZh + '；' + ctx.angle.zh;
    if (s.lensId !== 'auto') cameraLine += '；' + ctx.lens.zh;
    if (s.dofId !== 'auto') cameraLine += '；' + ctx.dof.zh;
    cameraLine += '。';
    lines.push(cameraLine);
    lines.push('整体气质：' + ctx.heat.toneZh + '。');

    return lines.join('\n');
  }

  function buildImageEnNatural(s, ctx) {
    const lines = [];
    lines.push('A ' + s.aspect + ' editorial photograph, live-action, of an adult woman in her mid-20s with ' + ctx.hair.en + '.');
    if (s.refMode === 'reference') {
      lines.push('Use the uploaded image only as a character reference, preserving her face and body proportions, and generate the pose described below.');
    }
    lines.push('Makeup: ' + ctx.makeup.en + '.');
    lines.push('Outfit: ' + ctx.outfit.en + '.');
    lines.push('Expression: ' + ctx.expression.en + '.');
    lines.push('Dance style: ' + ctx.genre.nameEn + '.');
    lines.push(ctx.pose.phraseEn + '.');
    lines.push('The setting is ' + ctx.scene.en + '.');
    lines.push('Lighting: ' + ctx.lighting.en + '.');
    lines.push('Color palette: ' + ctx.color.en + '.');

    let cameraLine = 'Camera: ' + ctx.framing.phraseEn + '; ' + ctx.angle.nameEn.toLowerCase();
    if (s.lensId !== 'auto') cameraLine += '; shot on ' + ctx.lens.en;
    if (s.dofId !== 'auto') cameraLine += '; ' + ctx.dof.en;
    cameraLine += '.';
    lines.push(cameraLine);
    lines.push('Overall mood: ' + ctx.heat.toneEn + '.');
    lines.push('No text, no logos.');

    return lines.join('\n');
  }

  function buildImageSd(s, ctx) {
    const frameTags = {
      full: 'full body',
      knee: 'knees up',
      waist: 'waist-up',
      close: 'close-up'
    };
    const parts = [
      'masterpiece',
      'best quality',
      'photorealistic',
      'high detail',
      'adult woman in her mid-20s',
      ctx.hair.en,
      ctx.makeup.en,
      ctx.outfit.en,
      ctx.pose.tagsEn,
      ctx.expression.en,
      ctx.scene.en,
      ctx.lighting.en,
      ctx.color.en,
      ctx.angle.nameEn.toLowerCase(),
      frameTags[ctx.framing.id] || 'full body'
    ];
    if (s.lensId !== 'auto') parts.push(ctx.lens.en);
    if (s.dofId !== 'auto') parts.push(ctx.dof.en);
    if (ctx.framing.id === 'full') parts.push('shoes visible', 'floor visible');
    return parts.join(', ');
  }

  function h3Duration(s) {
    return Number(s.duration).toFixed(2);
  }

  function h3SoundFields(s, ctx) {
    return [
      'overall_soundscape: ' + (ctx.includeAudio ? 'Low room tone, soft fabric movement, light heel clicks on the floor, and a subtle breath.' : 'N/A'),
      'non_diegetic_music: ' + (ctx.includeAudio ? 'Instrumental ' + ctx.genre.musicEn + ' at ' + s.bpm + ' BPM; no vocals, no dialogue, ending on a soft accent with the final pose.' : 'N/A')
    ];
  }

  function buildH3BaseEn(s, ctx) {
    const duration = h3Duration(s);
    let instr = '';
    if (ctx.firstFrame) {
      instr = 'For the target video, at 0.00 seconds into the target video, <Picture 1> (from [Shot 1]) is fully referenced.\n\n';
    } else if (ctx.lastFrame) {
      instr = 'How the reference pictures align with the target video — <Picture 1> (from [Shot 1]) aligns with the ' + duration + '-second mark of the target video.\n\n';
    } else if (ctx.firstAndLast) {
      instr = 'How the reference pictures align with the target video — Picture 1 (from Shot 1) aligns with the 0.00-second mark of the target video; Picture 2 (from Shot 1) aligns with the ' + duration + '-second mark of the target video.\n\n';
    }

    const lines = [];
    lines.push('[Shot 1] Live-action, ' + s.aspect + ', ' + ctx.framing.phraseEn + '.');

    if (ctx.firstFrame) {
      lines.push('The adult woman from the reference image is fully referenced at 0.00 seconds. Preserve her face, hairstyle, outfit, body proportions, background, lighting, and framing. Starting from her current ' + (s.refPosture === 'seated' ? 'seated pose' : 'pose') + ', she begins to dance.');
      lines.push('Dance style: ' + ctx.genre.nameEn + '. Overall mood: ' + ctx.heat.toneEn + '.');
    } else if (ctx.lastFrame) {
      lines.push('The video ends on the adult woman, pose, framing, lighting, and composition found in <Picture 1> at ' + duration + ' seconds.');
      lines.push('It begins in a plausible earlier state: ' + ctx.startPose.phraseEn + '. Her appearance, outfit, and setting must match <Picture 1> throughout.');
      lines.push('Dance style: ' + ctx.genre.nameEn + '. Overall mood: ' + ctx.heat.toneEn + '.');
    } else if (ctx.firstAndLast) {
      lines.push('The shot begins in the exact pose and framing of Picture 1 and must end on Picture 2 at ' + duration + ' seconds; the same adult woman and the same continuous space link both anchors.');
      lines.push('Dance style: ' + ctx.genre.nameEn + '. Overall mood: ' + ctx.heat.toneEn + '.');
    } else {
      lines.push('An adult woman in her mid-20s with ' + ctx.hair.en + ', ' + ctx.makeup.en + ', wearing ' + ctx.outfit.en + '.');
      lines.push('Starting pose: ' + ctx.startPose.phraseEn + '. The setting is ' + ctx.scene.en + '.');
      lines.push('Her expression is ' + ctx.expression.en + '.');
      lines.push('Dance style: ' + ctx.genre.nameEn + '. Overall mood: ' + ctx.heat.toneEn + '.');
      lines.push('Lighting: ' + ctx.lighting.en + '. Color palette: ' + ctx.color.en + '.');
    }

    lines.push(timelineH3(ctx.segments, ctx.finalRef));
    lines.push(ctx.cameraH3);
    if (ctx.includeAudio) {
      lines.push('Soft room tone, fabric movement, and quiet heel clicks punctuate the movement.');
    }
    lines.push('Avoid ' + ctx.negativeShort.en + '.');

    const fields = [
      'integrated_multimodal_description: ' + lines.join(' ')
    ].concat(h3SoundFields(s, ctx));

    return instr + fields.join('\n\n');
  }

  function h3RoleRetention(role, label) {
    if (role === 'person') {
      return label + ' (appears in [Shot 1]): fully_preserved - the woman\'s face and body proportions are retained.';
    }
    if (role === 'outfit') {
      return label + ' (appears in [Shot 1]): fully_preserved - the outfit and its key details are retained.';
    }
    if (role === 'scene') {
      return label + ' (appears in [Shot 1]): fully_preserved - the environment and its spatial character are retained.';
    }
    return label + ': weak_reference - the target video takes a weak reference from it for overall visual treatment.';
  }

  function buildH3RefEn(s, ctx) {
    const plan = s.refMode === 'character'
      ? [{
          role: 'person',
          roleInfo: find('multiRefRoles', 'person'),
          pictureIndex: 1,
          subjectIndex: 1,
          pictureLabel: '<Picture 1>',
          subjectLabel: '<Subject 1>'
        }]
      : (ctx.multiRefPlan || []);
    const byRole = {};
    plan.forEach(function (entry) { byRole[entry.role] = entry; });

    const subjectDefs = plan.map(function (entry) {
      if (entry.role === 'person') {
        return entry.subjectLabel + ' is the adult woman in ' + entry.pictureLabel + '; preserve her face and body proportions.';
      }
      if (entry.role === 'outfit') {
        return entry.subjectLabel + ' is the outfit shown in ' + entry.pictureLabel + '; preserve its cut, color, fabric, and key details.';
      }
      if (entry.role === 'scene') {
        return entry.subjectLabel + ' is the environment shown in ' + entry.pictureLabel + '; preserve its layout, surfaces, and atmosphere.';
      }
      return entry.subjectLabel + ' is the visual style reference in ' + entry.pictureLabel + '; use it as a weak reference for overall lighting, color, and image texture.';
    });

    const personPhrase = byRole.person ? byRole.person.subjectLabel : 'an adult woman in her mid-20s';
    const outfitPhrase = byRole.outfit ? byRole.outfit.subjectLabel : ctx.outfit.en;
    const scenePhrase = byRole.scene ? byRole.scene.subjectLabel : ctx.scene.en;
    let summaryText = '[reference generation] The target video shows ' + personPhrase +
      ' performing a ' + ctx.genre.nameEn + ' routine, wearing ' + outfitPhrase +
      ' in ' + scenePhrase + '.';
    if (byRole.style) {
      summaryText += ' The visual treatment takes a weak reference from ' + byRole.style.subjectLabel + '.';
    }

    const retention = plan.map(function (entry) {
      return h3RoleRetention(entry.role, entry.subjectLabel);
    });

    const desc = [];
    desc.push('The target video uses a live-action dance-editorial style, ' + s.aspect + ', with ' + ctx.lighting.en + ' and ' + ctx.color.en + '.');
    desc.push('[Shot 1] ' + ctx.framing.phraseEn + '.');

    if (byRole.person) {
      desc.push('The dancer is ' + byRole.person.subjectLabel + ', the adult woman from ' + byRole.person.pictureLabel + '; preserve her face and body proportions.');
      desc.push('She has ' + ctx.hair.en + ' and ' + ctx.makeup.en + '.');
    } else {
      desc.push('An adult woman in her mid-20s with ' + ctx.hair.en + ' and ' + ctx.makeup.en + ' is the dancer.');
    }

    if (byRole.outfit) {
      desc.push('She wears ' + byRole.outfit.subjectLabel + ', the outfit from ' + byRole.outfit.pictureLabel + '.');
    } else {
      desc.push('She wears ' + ctx.outfit.en + '.');
    }

    if (byRole.scene) {
      desc.push('The setting is ' + byRole.scene.subjectLabel + ', the environment from ' + byRole.scene.pictureLabel + '.');
    } else {
      desc.push('The setting is ' + ctx.scene.en + '.');
    }

    if (byRole.style) {
      desc.push('The overall visual treatment takes a weak reference from ' + byRole.style.subjectLabel + '.');
    }

    desc.push('Her expression is ' + ctx.expression.en + '. Dance style: ' + ctx.genre.nameEn + '. Overall mood: ' + ctx.heat.toneEn + '.');
    desc.push('Starting pose: ' + ctx.startPose.phraseEn + '.');
    desc.push(timelineH3(ctx.segments, ctx.finalRef));
    desc.push(ctx.cameraH3);
    if (ctx.includeAudio) {
      desc.push('Soft room tone, fabric movement, and quiet heel clicks punctuate the movement.');
    }
    desc.push('Avoid ' + ctx.negativeShort.en + '.');

    return [
      'subject_definitions:\n' + subjectDefs.join('\n'),
      'summary:\n' + summaryText,
      'retention_analysis:\n' + retention.join('\n'),
      'detailed_description:\n' + desc.join(' ')
    ].concat(h3SoundFields(s, ctx)).join('\n\n');
  }

  function buildH3En(s, ctx) {
    if (s.refMode === 'character' || s.refMode === 'multi_ref') {
      return buildH3RefEn(s, ctx);
    }
    return buildH3BaseEn(s, ctx);
  }

  function generate(state) {
    const s = normalizeState(clone(state));
    const platform = getPlatform(s.platformId);
    const genre = getGenre(s.genreId);
    const heat = getHeat(s.heat);
    const expression = resolveExpression(s);
    const framing = getFraming(getEffectiveFraming(s));
    const angle = getAngle(s.angleId);
    const camera = getCamera(s.cameraId);
    const lens = getLens(s.lensId);
    const dof = getDof(s.dofId);
    const outfit = getOutfit(s.outfitId);
    const hair = getHair(s.hairId);
    const makeup = getMakeup(s.makeupId);
    const scene = getScene(s.sceneId);
    const lighting = getLighting(s.lightingId);
    const color = getColor(s.colorId);
    const pose = getPose(s.poseId);
    const startPose = getStartPose(s.startPoseId);
    const moves = getEffectiveMoves(s);
    const segments = s.kind === 'video'
      ? timelineSegments(Number(s.duration), moves, s.finalHold)
      : [];
    const firstFrame = isFirstFrame(s);
    const lastFrame = isLastFrame(s);
    const firstAndLast = isFirstAndLast(s);
    const multiRef = isMultiRef(s);
    const frameAnchored = locksVisuals(s);
    const characterRef = isCharacterRef(s);
    const multiRefPlan = multiRef ? getMultiRefPlan(s) : [];
    const finalRef = s.kind === 'video'
      ? (lastFrame
        ? { zh: '参考图', en: '<Picture 1>' }
        : (firstAndLast ? { zh: '第二张参考图', en: 'Picture 2' } : null))
      : null;
    const includeAudio = s.kind === 'video' && platform.audio && s.includeAudio;

    const negative = negativeSet(s, platform);

    const ctx = {
      firstFrame: firstFrame,
      lastFrame: lastFrame,
      firstAndLast: firstAndLast,
      frameAnchored: frameAnchored,
      multiRef: multiRef,
      multiRefPlan: multiRefPlan,
      finalRef: finalRef,
      characterRef: characterRef,
      framing: framing,
      angle: angle,
      camera: camera,
      lens: lens,
      dof: dof,
      outfit: outfit,
      hair: hair,
      makeup: makeup,
      scene: scene,
      lighting: lighting,
      color: color,
      pose: pose,
      startPose: startPose,
      expression: expression,
      genre: genre,
      heat: heat,
      includeAudio: includeAudio,
      segments: segments,
      negativeShort: negative.short,
      cameraH3: ''
    };

    if (s.kind === 'video') {
      if (firstFrame) {
        ctx.cameraH3 = s.cameraId === 'static'
          ? 'The camera keeps the reference framing and stays static.'
          : 'The camera keeps the reference framing, then ' + cameraSentenceTail(s.cameraId) + '.';
      } else if (lastFrame) {
        ctx.cameraH3 = s.cameraId === 'static'
          ? 'The camera keeps a static shot that ends on the framing and angle of <Picture 1>.'
          : (CAMERA_SENTENCE_EN[s.cameraId] || 'The camera holds a static shot.') + ' The final framing and angle must match <Picture 1>.';
      } else if (firstAndLast) {
        ctx.cameraH3 = s.cameraId === 'static'
          ? 'The camera holds a static shot that begins in the framing of Picture 1 and ends on Picture 2.'
          : (CAMERA_SENTENCE_EN[s.cameraId] || 'The camera holds a static shot.') + ' The shot begins in the framing of Picture 1 and ends on Picture 2.';
      } else {
        ctx.cameraH3 = CAMERA_SENTENCE_EN[s.cameraId] || 'The camera holds a static shot.';
      }
    }

    let zhPositive = '';
    let enPositive = '';
    let zhText = '';
    let enText = '';
    let enNote = platform.recommendedLang === 'en' ? 'English recommended' : 'English version';
    let zhNote = platform.recommendedLang === 'zh' ? '中文推荐版' : '中文参考版';

    if (s.kind === 'video') {
      zhPositive = buildVideoZh(s, ctx);
      enPositive = buildVideoEn(s, ctx);

      if (platform.writer === 'h3') {
        enText = buildH3En(s, ctx);
        enNote = (multiRef || characterRef)
          ? 'H3 Ref2VA 六段字段（推荐英文）'
          : 'H3 固定字段（推荐英文）';
        zhText = zhPositive + '\n\n排除：' + negative.full.zh + '。';
        zhNote = '中文参考（非 H3 固定字段）';
      } else {
        zhText = appendNegative(zhPositive, 'zh', platform, negative.full);
        enText = appendNegative(enPositive, 'en', platform, negative.full);
      }
    } else {
      zhPositive = buildImageZh(s, ctx);
      const enLines = buildImageEnNatural(s, ctx);

      if (platform.writer === 'sd') {
        zhText = zhPositive;
        zhNote = '中文自然语言参考；SD 通常推荐英文';
        enPositive = buildImageSd(s, ctx);
        enText = enPositive;
        enNote = 'SD 关键词式正向，负向单独填写';
      } else if (platform.writer === 'mj') {
        zhText = zhPositive.split('\n').join(' ') + ' --ar ' + s.aspect + ' --style raw --no ' + negative.short.en;
        enPositive = enLines;
        enText = enLines.split('\n').join(' ') + ' --ar ' + s.aspect + ' --style raw --no ' + negative.short.en;
        zhNote = '中文参考；MJ 通常使用英文 + 参数';
        enNote = 'MJ 参数已写入';
      } else {
        zhText = appendNegative(zhPositive, 'zh', platform, negative.full);
        enPositive = enLines;
        enText = appendNegative(enLines, 'en', platform, negative.full);
        zhNote = '中文自然语言';
        enNote = 'English natural language';
      }
    }

    const recommendedLang = platform.recommendedLang;
    const summary = getSummary(s);

    return {
      state: s,
      platform: platform,
      summary: summary,
      zh: {
        text: zhText,
        positive: zhPositive,
        negative: negative.full.zh,
        recommended: recommendedLang === 'zh',
        note: zhNote,
        separateNegative: platform.negativeMode === 'separate'
      },
      en: {
        text: enText,
        positive: enPositive,
        negative: negative.full.en,
        recommended: recommendedLang === 'en',
        note: enNote,
        separateNegative: platform.negativeMode === 'separate'
      },
      meta: {
        firstFrame: firstFrame,
        lastFrame: lastFrame,
        firstAndLast: firstAndLast,
        multiRef: multiRef,
        frameAnchored: frameAnchored,
        characterRef: characterRef,
        includeAudio: includeAudio,
        duration: s.duration,
        aspect: s.aspect,
        framing: framing,
        moves: moves.map(function (move) { return move.name; }),
        negativeMode: platform.negativeMode,
        recommendedLang: recommendedLang,
        h3: platform.writer === 'h3',
        separateNegative: platform.negativeMode === 'separate'
      }
    };
  }

  function cameraSentenceTail(id) {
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

  function getPresetInfo(preset, state) {
    return {
      framing: getPresetFraming(preset),
      status: getPresetStatus(preset, state)
    };
  }

  function getMoveRecommendationIds(state) {
    const genre = getGenre(state.genreId) || list('genres')[0];
    return (genre.moves || []).slice();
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
    getAngle: getAngle,
    getCamera: getCamera,
    getLens: getLens,
    getDof: getDof,
    getPose: getPose,
    getStartPose: getStartPose,
    getMove: getMove,
    getPreset: getPreset,
    getEffectiveFraming: getEffectiveFraming,
    getEffectiveMoves: getEffectiveMoves,
    getMoveStatus: getMoveStatus,
    getStartPoseStatus: getStartPoseStatus,
    getPoseStatus: getPoseStatus,
    getCameraStatus: getCameraStatus,
    getPresetStatus: getPresetStatus,
    getPresetInfo: getPresetInfo,
    getMoveRecommendationIds: getMoveRecommendationIds,
    getCompatibleStartPoses: getCompatibleStartPoses,
    getCompatiblePoses: getCompatiblePoses,
    maxMoves: maxMoves,
    isFirstFrame: isFirstFrame,
    isLastFrame: isLastFrame,
    isFirstAndLast: isFirstAndLast,
    isMultiRef: isMultiRef,
    locksVisuals: locksVisuals,
    usesRefPosture: usesRefPosture,
    usesStartPose: usesStartPose,
    getMultiRefSlots: getMultiRefSlots,
    getMultiRefPlan: getMultiRefPlan,
    isCharacterRef: isCharacterRef,
    resolveExpression: resolveExpression,
    getPresetFraming: getPresetFraming,
    CAMERA_SENTENCE_EN: CAMERA_SENTENCE_EN,
    CAMERA_SENTENCE_ZH: CAMERA_SENTENCE_ZH
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  global.PromptEngine = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
