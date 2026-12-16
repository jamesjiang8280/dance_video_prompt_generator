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

  var FRAMINGS = ['full', 'knee', 'waist', 'close'];
  var POSTURES = ['standing', 'seated', 'unknown'];
  var START_POSES = ['front', 's_curve', 'hand_hair', 'side_step', 'quarter_turn', 'look_back', 'chair'];

  var SYSTEM_PROMPT = [
    'You are a cinematographer who classifies dance-video framing and posture.',
    'Reply with ONLY one JSON object and nothing else - no markdown, no comments, no prose.',
    'The JSON must contain exactly these keys:',
    '- "refFraming": one of "full","knee","waist","close" (how much of the body is visible in the reference image).',
    '- "refPosture": one of "standing","seated","unknown" (posture of the person in the reference image).',
    '- "framing": one of "full","knee","waist","close" (best main framing for the dance video).',
    '- "startPoseId": one of "front","s_curve","hand_hair","side_step","quarter_turn","look_back","chair".',
    '- "shotFramings": an array of framing strings, exactly N items, one per shot, in shot order.',
    '- "outfit": concise English phrase describing her complete outfit (garments, cut, fabric, footwear), max 18 words.',
    '- "hair": concise English phrase describing her hairstyle, hair color and texture, max 18 words.',
    '- "makeup": concise English phrase describing her makeup look, max 18 words.',
    '- "scene": concise English phrase describing the environment, background, surfaces and props, max 18 words.',
    '- "lighting": concise English phrase describing the key light source, direction, quality and shadows, max 18 words.',
    '- "color": concise English phrase describing the color palette and color grade, max 18 words.',
    'Framing rule: full = both feet and floor visible; knee = knees up; waist = waist up; close = chest/face only.',
    'Choose "chair" start pose ONLY if the person is seated; otherwise avoid it.',
    'The six visual fields (outfit, hair, makeup, scene, lighting, color) must be plain English noun phrases that can be pasted directly into a MiniMax H3 video prompt.',
    'If an image is attached, judge refFraming, refPosture and the six visual fields from the image.',
    'If no image is attached, infer all values conservatively from the text brief.',
    'Never leave a visual field empty: if something is not visible, use a conservative neutral phrase instead.',
    'If unsure about posture use "unknown" and framing use "full".'
  ].join('\n');

  function list(dataKey) {
    var items = DATA && DATA[dataKey];
    return Array.isArray(items) ? items : [];
  }

  function idOf(item) { return item && item.id; }

  function labelList(items) {
    return items.map(function (item) {
      return '"' + idOf(item) + '"(' + (item.name || idOf(item)) + ')';
    }).join(', ');
  }

  function buildUserPrompt(state, shotCount, hasImage) {
    function name(dataKey, id, fallback) {
      var found = list(dataKey).find(function (item) { return idOf(item) === id; });
      return found ? (found.name || id) : (fallback || id || '-');
    }
    var refModeLabel = name('refModes', state.refMode, '无参考图');
    var lines = [];
    lines.push('Task: classify framing and posture for a MiniMax H3 dance video brief.');
    lines.push(hasImage
      ? 'A reference image is attached. Judge refFraming, refPosture and the six visual fields from it; choose the rest to match.'
      : 'No reference image is attached. Infer everything conservatively from the brief below and expand the six visual fields from the selections above.');
    lines.push('Duration: ' + state.duration + 's. Aspect: ' + state.aspect + '. Reference mode: ' + refModeLabel + '.');
    lines.push('Dance genre: ' + name('genres', state.genreId) + '; scene: ' + name('scenes', state.sceneId) +
      '; outfit: ' + name('outfits', state.outfitId) + '; hairstyle: ' + name('hairstyles', state.hairId) +
      '; makeup: ' + name('makeups', state.makeupId) + '; lighting: ' + name('lightings', state.lightingId) + '.');
    lines.push('Shots: ' + shotCount + '. Output exactly ' + shotCount + ' shotFramings entries.');
    lines.push('Allowed refFraming/framing: ' + labelList(list('framings')) + '.');
    lines.push('Allowed refPosture: ' + labelList(list('refPostures')) + '.');
    lines.push('Allowed startPoseId: ' + labelList(list('startPoses')) + '.');
    lines.push('Required visual text fields: outfit, hair, makeup, scene, lighting, color - concise English phrases, max 18 words each, no line breaks.');
    lines.push('Return JSON only.');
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

  function pick(value, allowed, fallback) {
    return allowed.indexOf(value) !== -1 ? value : fallback;
  }

  function cleanPhrase(value, maxLength) {
    if (typeof value !== 'string') return '';
    return value.replace(/[\r\n\t]+/g, ' ').replace(/\s{2,}/g, ' ').trim().slice(0, maxLength || 180);
  }

  function sanitize(parsed, shotCount) {
    if (!parsed || typeof parsed !== 'object') return null;
    var shotFramings = Array.isArray(parsed.shotFramings) ? parsed.shotFramings : [];
    var shots = [];
    for (var i = 0; i < shotCount; i += 1) shots.push(pick(shotFramings[i], FRAMINGS, 'full'));
    return {
      refFraming: pick(parsed.refFraming, FRAMINGS, 'full'),
      refPosture: pick(parsed.refPosture, POSTURES, 'unknown'),
      framing: pick(parsed.framing, FRAMINGS, 'full'),
      startPoseId: pick(parsed.startPoseId, START_POSES, 'front'),
      shotFramings: shots,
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

  function recognize(state, images, shotCount) {
    var config = activeConfig();
    var pictureList = Array.isArray(images) ? images.filter(function (img) { return img && img.dataUrl; }) : [];
    var userPrompt = buildUserPrompt(state, Number(shotCount) || 1, pictureList.length > 0);
    var options = { maxTokens: 1200, temperature: 0 };

    function parseAndSanitize(text) {
      var parsed = extractJson(text);
      var values = sanitize(parsed, Number(shotCount) || 1);
      if (!values) throw new Error('模型返回的内容无法解析为有效的景别/姿态 JSON');
      return { values: values, source: pictureList.length ? 'vision' : 'text' };
    }

    if (!pictureList.length) {
      return Client.chat(config.provider.id, config.model, SYSTEM_PROMPT, userPrompt, options).then(parseAndSanitize);
    }

    return Client.chatWithVision(config.provider.id, config.model, SYSTEM_PROMPT, userPrompt, pictureList, options)
      .then(parseAndSanitize)
      .catch(function (visionError) {
        // A model may reject images or lack vision support; degrade to text-only inference.
        return Client.chat(config.provider.id, config.model, SYSTEM_PROMPT, userPrompt, options)
          .then(function (text) {
            var result = parseAndSanitize(text);
            result.source = 'text-fallback';
            result.fallbackReason = visionError && visionError.message ? visionError.message : String(visionError);
            return result;
          });
      });
  }

  global.VisualRecognizer = {
    recognize: recognize,
    extractJson: extractJson,
    sanitize: sanitize,
    buildUserPrompt: buildUserPrompt,
    SYSTEM_PROMPT: SYSTEM_PROMPT
  };
})(window);
