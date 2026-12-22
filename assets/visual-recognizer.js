/* MiniMax H3 Studio - visual/text recognizer for framing & posture.
 * Uses the configured LLM: with reference images it calls a multimodal chat;
 * without images it infers from the text brief. Returns strict, sanitized JSON.
 * Runs in the browser only. No state mutation here - the caller applies values.
 */
(function (global) {
  'use strict';

  var Settings = global.LLMSettings;
  var Client = global.LLMClient;
  var DATA = global.HOT_DANCE_DATA;
  var ENGINE = global.PromptEngine;

  var SYSTEM_PROMPT = [
    '你是舞蹈视频的镜头分析助手，负责判断参考帧景别、参考帧姿态、主景别、起始姿态、分镜景别，以及造型、舞台、机位与运镜。',
    '【语言要求】你的思考过程（reasoning）与最终回复必须全部使用简体中文，不要用英文思考和作答；只有焦段等技术名称中的 mm 可以保留。',
    '最终只输出一个 JSON 对象，不要输出任何解释文字、Markdown 或代码围栏。',
    'JSON 必须使用以下中文键名：',
    '- "参考帧景别"：参考图中人物露出的范围，从「全身、膝上、半身、特写」中选一个。',
    '- "参考帧姿态"：参考图中人物的姿态，从「站姿、坐姿、看不清 / 不确定」中选一个。',
    '- "主景别"：整段视频的主景别，从「全身、膝上、半身、特写」中选一个。',
    '- "起始姿态"：从用户消息中「允许的起始姿态」里选一个中文名称。',
    '- "分镜景别"：数组，长度必须等于镜头数量，每项从「全身、膝上、半身、特写」中选一个，按镜头顺序排列。',
    '- "机位角度"：主镜头的机位角度，从「允许的机位角度」里选一个中文名称；不确定填 ""。',
    '- "主运镜"：第 1 镜的主运镜，从「允许的主运镜」里选一个中文名称；不确定填 ""。',
    '- "焦段"：从「允许的焦段」里选一个名称；不确定填 ""。',
    '- "服装"：用简洁的简体中文短语描述她完整的服装（款式、剪裁、面料、鞋履），不超过 30 个汉字。',
    '- "发型"：用简洁的简体中文短语描述发型、发色与发质，不超过 30 个汉字。',
    '- "妆容"：用简洁的简体中文短语描述妆容，不超过 30 个汉字。',
    '- "场景"：用简洁的简体中文短语描述环境、背景、地面与道具，不超过 30 个汉字。',
    '- "灯光"：用简洁的简体中文短语描述主光来源、方向、质感与阴影，不超过 30 个汉字。',
    '- "色调"：用简洁的简体中文短语描述配色与调色风格，不超过 30 个汉字。',
    '景别规则：全身 = 双脚与地面可见；膝上 = 膝盖以上；半身 = 腰部以上；特写 = 胸部或脸部。',
    '只有人物坐着时才选「坐姿」作为起始姿态，否则不要选。',
    '六项文字字段（服装、发型、妆容、场景、灯光、色调）必须是可直接放进视频提示词的中文名词短语，每项不超过 30 个汉字，不要换行。',
    '所有枚举值必须严格照抄上面和用户消息里给出的中文名称，不要输出 full、knee、waist、close 这类英文 ID。',
    '用户消息中标记为 [用户自定义 - 原样保留] 的字段由用户固定，必须尊重，并对同一字段原样抄回该文本，不得替换或违背。',
    '用户消息中标记为 [与参考图一致 - 原样保留] 的字段由用户固定为与参考图一致：必须尊重该选择，仍需为该字段返回描述，但不得违背该选择。',
    '提供了参考图时：除非字段是用户自定义，否则按图判断参考帧景别、参考帧姿态和六项造型/舞台字段。',
    '没有参考图时：根据文字简报保守地推断全部值。',
    '六项文字字段都不能留空：若图上看不清，用保守、中性的中文描述补上。',
    '姿态不确定填「看不清 / 不确定」，景别不确定填「全身」。'
  ].join('\n');

  function list(dataKey) {
    var items = DATA && DATA[dataKey];
    return Array.isArray(items) ? items : [];
  }

  function idOf(item) { return item && item.id; }

  function labelList(items) {
    return items.map(function (item) {
      return item.name || idOf(item);
    }).join('、');
  }

  function labelOf(dataKey, id) {
    var found = list(dataKey).find(function (item) { return idOf(item) === id; });
    return found ? (found.name || id) : (id || '-');
  }

  function normalizeKey(value) {
    return String(value == null ? '' : value).trim().replace(/[\s_\-·/]+/g, '').toLowerCase();
  }

  // The model is asked to answer with Chinese keys / Chinese option names, but
  // older English keys and raw IDs are still accepted so nothing breaks when a
  // model ignores part of the language instruction.
  var KEY_ALIASES = {};
  function addKeyAliases(names, canonical) {
    names.forEach(function (name) { KEY_ALIASES[normalizeKey(name)] = canonical; });
  }
  addKeyAliases(['refFraming', 'ref_framing', '参考帧景别', '参考景别', '首帧景别', '尾帧景别', '参考图景别'], 'refFraming');
  addKeyAliases(['refPosture', 'ref_posture', '参考帧姿态', '参考姿态', '首帧姿态', '参考图姿态', '姿态'], 'refPosture');
  addKeyAliases(['framing', 'mainFraming', '主景别', '景别'], 'framing');
  addKeyAliases(['startPoseId', 'startPose', '起始姿态'], 'startPoseId');
  addKeyAliases(['shotFramings', 'shot_framings', '分镜景别', '镜头景别', '分镜'], 'shotFramings');
  addKeyAliases(['angleId', 'angle', '机位角度', '机位', '拍摄角度', '角度'], 'angleId');
  addKeyAliases(['cameraId', 'camera', '主运镜', '运镜', '运镜方式'], 'cameraId');
  addKeyAliases(['lensId', 'lens', '焦段', '镜头焦段'], 'lensId');
  addKeyAliases(['outfit', '服装', '服饰', '穿搭'], 'outfit');
  addKeyAliases(['hair', 'hairstyle', '发型', '头发'], 'hair');
  addKeyAliases(['makeup', '妆容', '化妆'], 'makeup');
  addKeyAliases(['scene', '场景', '环境'], 'scene');
  addKeyAliases(['lighting', '灯光', '光线'], 'lighting');
  addKeyAliases(['color', '色调', '配色', '色彩'], 'color');

  function canonicalize(parsed) {
    var out = {};
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return out;
    Object.keys(parsed).forEach(function (key) {
      var canonical = KEY_ALIASES[normalizeKey(key)];
      if (!canonical) return;
      var value = parsed[key];
      if (value == null) return;
      if (out[canonical] === undefined || out[canonical] === '') out[canonical] = value;
    });
    return out;
  }

  function resolveItemId(value, dataKey) {
    if (typeof value !== 'string') return '';
    var raw = value.trim();
    if (!raw) return '';
    var items = list(dataKey);
    var direct = items.find(function (item) { return idOf(item) === raw; });
    if (direct) return direct.id;
    var key = normalizeKey(raw);
    var match = items.find(function (item) {
      if (!item) return false;
      return normalizeKey(item.name) === key || normalizeKey(item.nameEn) === key;
    });
    return match ? match.id : '';
  }

  function pickItem(value, dataKey, fallback) {
    var resolved = resolveItemId(value, dataKey);
    return resolved || fallback;
  }

  var LOOK_KEYS = [
    ['outfit', 'outfits'],
    ['hair', 'hairstyles'],
    ['makeup', 'makeups'],
    ['scene', 'scenes'],
    ['lighting', 'lightings'],
    ['color', 'colors']
  ];
  var CAMERA_KEYS = [
    ['angle', 'angles'],
    ['camera', 'cameras'],
    ['lens', 'lenses']
  ];

  var LOOK_LABELS = { outfit: '服装', hair: '发型', makeup: '妆容', scene: '场景', lighting: '灯光', color: '色调' };
  var CAMERA_LABELS = { angle: '机位角度', camera: '主运镜', lens: '焦段' };

  function buildUserPrompt(state, shotCount, hasImage) {
    function name(dataKey, id, fallback) {
      var found = list(dataKey).find(function (item) { return idOf(item) === id; });
      return found ? (found.name || id) : (fallback || id || '-');
    }
    function fieldValue(state, field, dataKey, label) {
      var custom = cleanPhrase(state[field + 'Custom']);
      if (state[field + 'Id'] === 'match_ref') {
        return '[与参考图一致 - 原样保留] ' + label + '与参考图保持一致';
      }
      if (state[field + 'Id'] === 'custom' && custom) return '[用户自定义 - 原样保留] ' + custom;
      return name(dataKey, state[field + 'Id']);
    }
    var refModeLabel = name('refModes', state.refMode, '无参考图');
    var lines = [];
    lines.push('任务：为一支 MiniMax H3 舞蹈视频简报判断景别、姿态、造型与机位。');
    lines.push(hasImage
      ? '已附参考图：请按参考图判断「参考帧景别」「参考帧姿态」和六项造型/舞台字段，其余字段按简报选择最匹配的。'
      : '未附参考图：请根据下方简报保守地推断全部字段，并按当前选项把六项造型/舞台字段展开为中文描述。');
    lines.push('时长：' + state.duration + ' 秒。画幅：' + state.aspect + '。参考模式：' + refModeLabel + '。');
    lines.push('舞种：' + name('genres', state.genreId) + '。');
    lines.push('造型与舞台：' + LOOK_KEYS.map(function (pair) {
      return LOOK_LABELS[pair[0]] + ' = ' + fieldValue(state, pair[0], pair[1], LOOK_LABELS[pair[0]]);
    }).join('；') + '。');
    lines.push('镜头：' + CAMERA_KEYS.map(function (pair) {
      return CAMERA_LABELS[pair[0]] + ' = ' + fieldValue(state, pair[0], pair[1], CAMERA_LABELS[pair[0]]);
    }).join('；') + '。');
    lines.push('镜头数量：' + shotCount + '。请输出 ' + shotCount + ' 个「分镜景别」。');
    lines.push('允许的景别：' + labelList(list('framings')) + '。');
    lines.push('允许的参考帧姿态：' + labelList(list('refPostures')) + '。');
    lines.push('允许的起始姿态：' + labelList(list('startPoses')) + '。');
    lines.push('允许的机位角度：' + labelList(list('angles')) + '。');
    lines.push('允许的主运镜：' + labelList(list('cameras')) + '。');
    lines.push('允许的焦段：' + labelList(list('lenses')) + '。');
    lines.push('六项文字字段（服装、发型、妆容、场景、灯光、色调）：每项用简洁的简体中文短语描述，不超过 30 个汉字，不要换行。');
    lines.push('再次提醒：请全程使用简体中文思考和作答，只用上述中文键名返回 JSON。');
    return lines.join('\n');
  }

  function extractJson(text) {
    var raw = String(text || '').trim();
    var fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(raw);
    if (fenced) raw = fenced[1].trim();
    var start = raw.indexOf('{');
    var end = raw.lastIndexOf('}');
    if (start === -1 || end === -1 || end < start) return null;
    try { return JSON.parse(raw.slice(start, end + 1)); }
    catch (error) { return null; }
  }

  function looksTruncated(text) {
    var raw = String(text || '').trim();
    var fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(raw);
    if (fenced) raw = fenced[1].trim();
    if (!raw) return false;
    var opens = (raw.match(/{/g) || []).length;
    var closes = (raw.match(/}/g) || []).length;
    var bracketsOpen = (raw.match(/\[/g) || []).length;
    var bracketsClose = (raw.match(/\]/g) || []).length;
    return opens > closes || bracketsOpen > bracketsClose ||
      (/[,:]\s*["'][^"']*$/.test(raw)) || /[a-zA-Z0-9一二三四五六七八九十]$/.test(raw) && raw.indexOf('{') !== -1 && closes === 0;
  }

  function cleanPhrase(value, maxLength) {
    if (typeof value !== 'string') return '';
    return value.replace(/[\r\n\t]+/g, ' ').replace(/\s{2,}/g, ' ').trim().slice(0, maxLength || 180);
  }

  function sanitize(parsedInput, shotCount) {
    if (!parsedInput || typeof parsedInput !== 'object' || Array.isArray(parsedInput)) return null;
    var parsed = canonicalize(parsedInput);
    if (!Object.keys(parsed).length) return null;
    var rawShots = parsed.shotFramings;
    var shotList = Array.isArray(rawShots) ? rawShots : (typeof rawShots === 'string' ? rawShots.split(/[，,、/|]+/) : []);
    var shots = [];
    for (var i = 0; i < shotCount; i += 1) shots.push(pickItem(shotList[i], 'framings', 'full'));
    return {
      refFraming: pickItem(parsed.refFraming, 'framings', 'full'),
      refPosture: pickItem(parsed.refPosture, 'refPostures', 'unknown'),
      framing: pickItem(parsed.framing, 'framings', 'full'),
      startPoseId: pickItem(parsed.startPoseId, 'startPoses', 'front'),
      shotFramings: shots,
      angleId: resolveItemId(parsed.angleId, 'angles'),
      cameraId: resolveItemId(parsed.cameraId, 'cameras'),
      lensId: resolveItemId(parsed.lensId, 'lenses'),
      outfit: cleanPhrase(parsed.outfit),
      hair: cleanPhrase(parsed.hair),
      makeup: cleanPhrase(parsed.makeup),
      scene: cleanPhrase(parsed.scene),
      lighting: cleanPhrase(parsed.lighting),
      color: cleanPhrase(parsed.color)
    };
  }

  function activeConfig() {
    if (!Settings || !Client) throw new Error('模型配置模块未加载');
    if (typeof Settings.isConfigured === 'function' && !Settings.isConfigured()) {
      throw new Error('尚未配置大模型，请先在「模型设置」中启用一个提供方');
    }
    var provider = Settings.getActiveProvider && Settings.getActiveProvider();
    var settings = Settings.getSettings && Settings.getSettings();
    var model = settings && settings.activeModel;
    if (!provider) throw new Error('尚未选择模型提供方');
    if (!model) throw new Error('尚未选择模型');
    return { provider: provider, model: model };
  }

  function estimateDataUrlBytes(dataUrl) {
    var value = String(dataUrl || '');
    var comma = value.indexOf(',');
    return comma === -1 ? 0 : Math.round((value.length - comma - 1) * 3 / 4);
  }

  function recognize(state, images, shotCount, options) {
    options = options || {};
    var config = activeConfig();
    var count = Number(shotCount) || 1;
    var pictureList = Array.isArray(images) ? images.filter(function (img) { return img && img.dataUrl; }) : [];
    var userPrompt = buildUserPrompt(state, count, pictureList.length > 0);
    var Trace = global.LLMTrace;
    var channel = options.traceChannel || '';

    // 识别需要一次返回 14 个字段的完整 JSON；思考型模型会先消耗输出额度。
    // 这里不再用固定的 1200 max_tokens，而是沿用「模型设置」中的上限，
    // 并由 LLMClient 在未通过校验时自动提高额度重试。
    function isValidResult(text) {
      return Boolean(sanitize(extractJson(text), count));
    }

    function traceOptions(fields) {
      var merged = {
        temperature: 0,
        validateResult: isValidResult,
        validationError: '模型返回的景别/姿态 JSON 不完整或无法解析（通常是思考过程占用了输出额度）'
      };
      if (channel) {
        Object.keys(fields).forEach(function (key) { merged[key] = fields[key]; });
        merged.traceChannel = channel;
      }
      return merged;
    }

    function lastRound() {
      return Trace && channel ? Trace.last(channel) : null;
    }

    function parseAndSanitize(text, source) {
      var round = lastRound();
      try {
        var parsed = extractJson(text);
        var values = sanitize(parsed, count);
        if (!values) throw new Error('模型返回的内容无法解析为有效的景别/姿态 JSON');
        if (round) {
          Trace.addStep(round, {
            key: 'parse',
            label: '解析模型返回的 JSON',
            status: 'done',
            detail: '参考帧景别 ' + labelOf('framings', values.refFraming) + ' · 姿态 ' + labelOf('refPostures', values.refPosture) +
              ' · 主景别 ' + labelOf('framings', values.framing) + ' · 起始姿态 ' + labelOf('startPoses', values.startPoseId) +
              ' · 分镜景别 ' + values.shotFramings.map(function (id) { return labelOf('framings', id); }).join(' / ') +
              (values.angleId ? ' · 机位 ' + labelOf('angles', values.angleId) : '') +
              (values.cameraId ? ' · 主运镜 ' + labelOf('cameras', values.cameraId) : '') +
              (values.lensId ? ' · 焦段 ' + labelOf('lenses', values.lensId) : '')
          });
        }
        return { values: values, source: source };
      } catch (error) {
        var reason = error && error.message ? error.message : String(error);
        if (looksTruncated(text)) {
          reason = '模型输出在 JSON 中途被截断（输出额度不足或思考过程占用额度）；已自动提高上限重试仍失败。';
        }
        if (round) {
          Trace.fail(round, reason, {
            key: 'parse',
            label: '解析模型返回的 JSON',
            detail: reason
          });
        }
        throw new Error(reason);
      }
    }

    if (!pictureList.length) {
      return Client.chat(config.provider.id, config.model, SYSTEM_PROMPT, userPrompt, traceOptions({
        traceMode: 'text',
        traceTitle: '景别、姿态与造型识别（文字推断）',
        tracePrepare: '无参考图 · 按当前舞种、场景与 ' + count + ' 镜结构组装文字推断提示词'
      })).then(function (text) {
        return parseAndSanitize(text, 'text');
      });
    }

    var totalBytes = 0;
    pictureList.forEach(function (img) { totalBytes += estimateDataUrlBytes(img.dataUrl); });

    return Client.chatWithVision(config.provider.id, config.model, SYSTEM_PROMPT, userPrompt, pictureList, traceOptions({
      traceMode: 'vision',
      traceTitle: '景别、姿态与造型识别（看图）',
      tracePrepare: '已读取 ' + pictureList.length + ' 张参考图（约 ' + Math.max(1, Math.round(totalBytes / 1024)) + ' KB），将随消息发送给视觉模型'
    })).then(function (text) {
      return parseAndSanitize(text, 'vision');
    }).catch(function (visionError) {
      // A model may reject images or lack vision support; degrade to text-only inference.
      var reason = visionError && visionError.message ? visionError.message : String(visionError);
      var shortReason = reason.slice(0, 140);
      return Client.chat(config.provider.id, config.model, SYSTEM_PROMPT, userPrompt, traceOptions({
        traceMode: 'text-fallback',
        traceTitle: '景别、姿态与造型识别（视觉失败后改文字推断）',
        traceNote: '第 1 轮视觉识别未成功（' + shortReason + '），自动降级为纯文字推断。若需看图识别，请换用支持视觉的模型。',
        tracePrepare: '视觉请求不可用 · 改用纯文字提示词重试'
      })).then(function (text) {
        var result = parseAndSanitize(text, 'text-fallback');
        result.fallbackReason = reason;
        return result;
      });
    });
  }

  global.VisualRecognizer = {
    recognize: recognize,
    extractJson: extractJson,
    looksTruncated: looksTruncated,
    sanitize: sanitize,
    buildUserPrompt: buildUserPrompt,
    SYSTEM_PROMPT: SYSTEM_PROMPT
  };
})(window);
