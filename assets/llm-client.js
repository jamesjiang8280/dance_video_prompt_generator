/* MiniMax H3 Studio - LLM API client
 * Handles 3 wire protocols: OpenAI Chat Completions, Anthropic Messages,
 * Google Gemini generateContent. Runs entirely in the browser.
 * Chat calls stream over SSE when the endpoint supports it (with automatic
 * non-stream fallback) and report every step to LLMTrace when traced.
 */
(function (global) {
  'use strict';

  var Settings = global.LLMSettings;
  var DEFAULT_TIMEOUT = 45000;

  var MODE_DEFAULT_TITLES = {
    vision: '景别、姿态与造型识别（看图）',
    text: '景别、姿态与造型识别（文字推断）',
    'text-fallback': '景别、姿态与造型识别（文字降级）',
    optimize: 'AI 优化 H3 提示词',
    test: '测试模型连接',
    discover: '获取可用模型列表',
    audio: '音乐风格音频识别',
    chat: '模型对话'
  };

  function normalizeError(status, body, networkError) {
    var message = '';
    if (body) {
      if (typeof body === 'string') message = body;
      else if (body.error) {
        if (typeof body.error === 'string') message = body.error;
        else message = body.error.message || body.error.type || '';
      } else if (body.message) message = body.message;
    }
    message = String(message || '').slice(0, 500);
    var label = status ? ('HTTP ' + status) : '网络错误';
    if (status === 401 || status === 403) label = '认证失败（请检查 API Key）';
    else if (status === 404) label = '端点或模型不存在';
    else if (status === 429) label = '请求过于频繁或额度不足';
    else if (status >= 500) label = '服务端错误';
    else if (networkError) label = '无法连接（检查地址/网络/CORS）';
    var error = new Error(label + (message ? '：' + message : ''));
    error.statusCode = status || 0;
    return error;
  }

  function parseBody(text) {
    try { return text ? JSON.parse(text) : null; }
    catch (error) { return text ? text.slice(0, 500) : null; }
  }

  /* --------------------------- trace helpers ------------------------- */

  function traceOf(options) {
    return global.LLMTrace && options && options.traceChannel ? global.LLMTrace : null;
  }

  function summarizeImages(images) {
    if (!Array.isArray(images)) return [];
    var list = [];
    for (var i = 0; i < images.length; i += 1) {
      var dataUrl = images[i] && images[i].dataUrl ? String(images[i].dataUrl) : '';
      var type = 'image';
      var bytes = 0;
      var match = /^data:([^;,]+)/.exec(dataUrl);
      if (match) type = match[1];
      var comma = dataUrl.indexOf(',');
      if (comma !== -1) bytes = Math.round((dataUrl.length - comma - 1) * 3 / 4);
      list.push({ type: type, bytes: bytes });
    }
    return list;
  }

  function defaultPrepareDetail(systemPrompt, userPrompt, images) {
    var total = String(systemPrompt || '').length + String(userPrompt || '').length;
    if (Array.isArray(images) && images.length) {
      return '已整理提示词 ' + total + ' 字符，附带 ' + images.length + ' 张参考图（仅本次识别发送）';
    }
    return '已整理系统提示词与用户消息，共 ' + total + ' 字符';
  }

  function endpointLabel(provider, url) {
    var base = provider ? baseFor(provider) : '';
    var clean = String(url || '').split('?')[0].split('#')[0];
    if (base && clean.indexOf(base) === 0) clean = clean.slice(base.length);
    return clean || '/';
  }

  function startChatRound(ctx) {
    var Trace = traceOf(ctx.options);
    if (!Trace) return null;
    var mode = ctx.options.traceMode || 'chat';
    return Trace.beginRound(ctx.options.traceChannel, {
      title: ctx.options.traceTitle || MODE_DEFAULT_TITLES[mode] || MODE_DEFAULT_TITLES.chat,
      kind: mode,
      provider: ctx.provider || (ctx.providerId ? { id: ctx.providerId, name: ctx.providerId } : null),
      model: ctx.model || '',
      systemPrompt: ctx.systemPrompt || '',
      userPrompt: ctx.userPrompt || '',
      images: ctx.audioMode ? summarizeAudio(ctx.audio) : summarizeImages(ctx.images),
      request: ctx.options.traceRequest || null,
      note: ctx.options.traceNote || '',
      steps: [
        { key: 'prepare', label: ctx.options.tracePrepareLabel || '准备请求', status: 'active', detail: '' },
        { key: 'send', label: ctx.options.traceSendLabel || '发送给模型', status: 'pending', detail: '' },
        { key: 'receive', label: ctx.options.traceReceiveLabel || '接收模型回复', status: 'pending', detail: '' }
      ]
    });
  }

  /* --------------------------- usage / detail ------------------------ */

  function numberOrNull(value) {
    return typeof value === 'number' && isFinite(value) ? value : null;
  }

  function cleanUsage(usage) {
    if (!usage) return null;
    var prompt = numberOrNull(usage.prompt);
    var completion = numberOrNull(usage.completion);
    var total = numberOrNull(usage.total);
    var reasoning = numberOrNull(usage.reasoning);
    if (prompt == null && completion == null && total == null && reasoning == null) return null;
    if (total == null && prompt != null && completion != null) total = prompt + completion;
    var out = { prompt: prompt, completion: completion, total: total };
    if (reasoning != null) out.reasoning = reasoning;
    return out;
  }

  function mergeUsage(base, next) {
    if (!next) return base;
    var out = {
      prompt: base ? base.prompt : null,
      completion: base ? base.completion : null,
      total: base ? base.total : null,
      reasoning: base && base.reasoning != null ? base.reasoning : null
    };
    if (next.prompt != null) out.prompt = next.prompt;
    if (next.completion != null) out.completion = next.completion;
    if (next.total != null) out.total = next.total;
    if (next.reasoning != null) out.reasoning = next.reasoning;
    if (next.total == null && out.prompt != null && out.completion != null) out.total = out.prompt + out.completion;
    return out;
  }

  function extractUsage(protocol, body) {
    if (!body || typeof body !== 'object') return null;
    if (protocol === 'anthropic-messages') {
      var usage = body.usage || (body.message && body.message.usage);
      if (!usage) return null;
      var prompt = numberOrNull(usage.input_tokens);
      var completion = numberOrNull(usage.output_tokens);
      return cleanUsage({
        prompt: prompt,
        completion: completion,
        total: prompt != null && completion != null ? prompt + completion : null
      });
    }
    if (protocol === 'google-generative-ai') {
      var meta = body.usageMetadata;
      if (!meta) return null;
      return cleanUsage({
        prompt: numberOrNull(meta.promptTokenCount),
        completion: numberOrNull(meta.candidatesTokenCount),
        total: numberOrNull(meta.totalTokenCount),
        reasoning: numberOrNull(meta.thoughtsTokenCount)
      });
    }
    var standard = body.usage;
    if (!standard) return null;
    var details = standard.completion_tokens_details;
    var reasoningTokens = details ? numberOrNull(details.reasoning_tokens) : null;
    if (reasoningTokens == null) reasoningTokens = numberOrNull(standard.reasoning_tokens);
    return cleanUsage({
      prompt: numberOrNull(standard.prompt_tokens),
      completion: numberOrNull(standard.completion_tokens),
      total: numberOrNull(standard.total_tokens),
      reasoning: reasoningTokens
    });
  }

  function extractDetail(protocol, body) {
    if (!body || typeof body !== 'object') return { text: '', reasoning: '', usage: null, finishReason: '' };
    var usage = extractUsage(protocol, body);
    if (protocol === 'anthropic-messages') {
      var blocks = body.content || [];
      var texts = [];
      var thoughts = [];
      blocks.forEach(function (block) {
        if (!block) return;
        if (block.type === 'text' && block.text) texts.push(block.text);
        else if (block.type === 'thinking' && block.thinking) thoughts.push(block.thinking);
      });
      return {
        text: texts.join('\n').trim(),
        reasoning: thoughts.join('\n').trim(),
        usage: usage,
        finishReason: String(body.stop_reason || '')
      };
    }
    if (protocol === 'google-generative-ai') {
      var candidates = body.candidates || [];
      var parts = candidates.length && candidates[0].content ? (candidates[0].content.parts || []) : [];
      var text = '';
      var reasoning = '';
      parts.forEach(function (part) {
        if (!part) return;
        if (part.thought === true) reasoning += (part.text || '');
        else if (typeof part.text === 'string') text += part.text;
      });
      var googleFinish = candidates.length && candidates[0].finishReason ? String(candidates[0].finishReason).toLowerCase() : '';
      return { text: text.trim(), reasoning: reasoning.trim(), usage: usage, finishReason: googleFinish };
    }
    var choices = body.choices || [];
    if (choices.length && choices[0].message) {
      var message = choices[0].message;
      var content = typeof message.content === 'string' ? message.content : '';
      if (!content && Array.isArray(message.content)) {
        content = message.content.map(function (part) {
          return typeof part === 'string' ? part : (part && (part.text || '') || '');
        }).join('');
      }
      var thought = typeof message.reasoning_content === 'string'
        ? message.reasoning_content
        : (typeof message.reasoning === 'string' ? message.reasoning : '');
      return {
        text: String(content || '').trim(),
        reasoning: String(thought || '').trim(),
        usage: usage,
        finishReason: String(choices[0].finish_reason || '')
      };
    }
    return { text: '', reasoning: '', usage: usage, finishReason: '' };
  }

  function parseStreamEvent(protocol, json) {
    if (!json || typeof json !== 'object') return { text: '', reasoning: '', usage: null };
    if (protocol === 'anthropic-messages') {
      var type = json.type;
      if (type === 'content_block_delta' && json.delta) {
        if (json.delta.type === 'text_delta') return { text: json.delta.text || '', reasoning: '', usage: null, finishReason: '' };
        if (json.delta.type === 'thinking_delta') return { text: '', reasoning: json.delta.thinking || '', usage: null, finishReason: '' };
        return { text: '', reasoning: '', usage: null, finishReason: '' };
      }
      if (type === 'content_block_start' && json.content_block) {
        if (json.content_block.type === 'text') return { text: json.content_block.text || '', reasoning: '', usage: null, finishReason: '' };
        if (json.content_block.type === 'thinking') return { text: '', reasoning: json.content_block.thinking || '', usage: null, finishReason: '' };
        return { text: '', reasoning: '', usage: null, finishReason: '' };
      }
      if (type === 'message_delta') {
        var stopReason = json.delta && json.delta.stop_reason ? String(json.delta.stop_reason) : '';
        if (json.usage || stopReason) {
          return {
            text: '',
            reasoning: '',
            usage: json.usage ? extractUsage(protocol, { usage: json.usage }) : null,
            finishReason: stopReason === 'max_tokens' ? 'length' : stopReason
          };
        }
      }
      if (type === 'message_start' && json.message && json.message.usage) {
        return { text: '', reasoning: '', usage: extractUsage(protocol, { usage: json.message.usage }), finishReason: '' };
      }
      return { text: '', reasoning: '', usage: null, finishReason: '' };
    }
    if (protocol === 'google-generative-ai') {
      var candidates = json.candidates || [];
      var parts = candidates.length && candidates[0].content ? (candidates[0].content.parts || []) : [];
      var text = '';
      var reasoning = '';
      parts.forEach(function (part) {
        if (!part) return;
        if (part.thought === true) reasoning += (part.text || '');
        else if (typeof part.text === 'string') text += part.text;
      });
      var finish = candidates.length && candidates[0].finishReason ? String(candidates[0].finishReason).toLowerCase() : '';
      if (finish === 'max_tokens') finish = 'length';
      return { text: text, reasoning: reasoning, usage: extractUsage(protocol, json), finishReason: finish };
    }
    var choices = json.choices || [];
    var delta = choices.length ? (choices[0].delta || choices[0].message || {}) : {};
    var out = '';
    if (typeof delta.content === 'string') out = delta.content;
    else if (Array.isArray(delta.content)) {
      out = delta.content.map(function (part) {
        return typeof part === 'string' ? part : (part && (part.text || '') || '');
      }).join('');
    }
    var thought = '';
    if (typeof delta.reasoning_content === 'string') thought = delta.reasoning_content;
    else if (typeof delta.reasoning === 'string') thought = delta.reasoning;
    var finishReason = choices.length && choices[0].finish_reason ? String(choices[0].finish_reason) : '';
    return { text: out, reasoning: thought, usage: extractUsage(protocol, json), finishReason: finishReason };
  }

  /* --------------------------- transport ----------------------------- */

  function request(url, options, timeout) {
    var controller = new AbortController();
    var timer = global.setTimeout(function () { controller.abort(); }, timeout || DEFAULT_TIMEOUT);
    options.signal = controller.signal;
    return global.fetch(url, options).then(function (response) {
      global.clearTimeout(timer);
      return response.text().then(function (text) {
        var body = parseBody(text);
        if (!response.ok) throw normalizeError(response.status, body, false);
        return body;
      });
    }).catch(function (error) {
      global.clearTimeout(timer);
      if (error && error.name === 'AbortError') throw new Error('请求超时或被取消');
      if (error instanceof Error) throw error;
      throw normalizeError(0, null, true);
    });
  }

  function readSse(response, protocol, arm, hooks) {
    var reader = response.body.getReader();
    var decoder = typeof global.TextDecoder === 'function' ? new global.TextDecoder('utf-8') : null;
    var buffer = '';
    var text = '';
    var reasoning = '';
    var usage = null;
    var finishReason = '';

    function handleJson(json) {
      var parsed = parseStreamEvent(protocol, json);
      if (parsed.usage) usage = mergeUsage(usage, parsed.usage);
      if (parsed.finishReason) finishReason = parsed.finishReason;
      if (parsed.reasoning) {
        reasoning += parsed.reasoning;
        if (hooks.onReasoning) hooks.onReasoning(parsed.reasoning);
      }
      if (parsed.text) {
        text += parsed.text;
        if (hooks.onDelta) hooks.onDelta(parsed.text);
      }
    }

    function processLine(rawLine) {
      var line = String(rawLine || '').replace(/\r$/, '');
      if (!line || line.charAt(0) === ':') return;
      if (line.indexOf('data:') !== 0) return;
      var data = line.slice(5).trim();
      if (!data || data === '[DONE]') return;
      var json;
      try { json = JSON.parse(data); } catch (error) { return; }
      handleJson(json);
    }

    function pump() {
      return reader.read().then(function (chunk) {
        if (chunk.done) {
          var tail = buffer;
          buffer = '';
          if (tail) tail.split('\n').forEach(processLine);
          if (decoder) {
            var flushed = decoder.decode();
            if (flushed) flushed.split('\n').forEach(processLine);
          }
          return { text: text, reasoning: reasoning, usage: usage, finishReason: finishReason, streamed: true };
        }
        arm();
        var piece = decoder ? decoder.decode(chunk.value, { stream: true }) : '';
        if (piece) {
          buffer += piece;
          var lines = buffer.split('\n');
          buffer = lines.pop() || '';
          lines.forEach(processLine);
        }
        return pump();
      });
    }

    return pump();
  }

  function sendRequest(url, options, timeout, protocol, hooks) {
    hooks = hooks || {};
    var controller = new AbortController();
    var timer = null;
    function arm() {
      if (timer) global.clearTimeout(timer);
      timer = global.setTimeout(function () { controller.abort(); }, timeout || DEFAULT_TIMEOUT);
    }
    function done() {
      if (timer) { global.clearTimeout(timer); timer = null; }
    }
    arm();
    var fetchOptions = {};
    Object.keys(options || {}).forEach(function (key) { fetchOptions[key] = options[key]; });
    fetchOptions.signal = controller.signal;

    return global.fetch(url, fetchOptions).then(function (response) {
      var contentType = '';
      try { contentType = (response.headers && response.headers.get ? response.headers.get('content-type') : '') || ''; }
      catch (error) { contentType = ''; }
      var isSse = /text\/event-stream/i.test(contentType) &&
        Boolean(response.body && typeof response.body.getReader === 'function');
      if (hooks.onOpen) hooks.onOpen(response.status, contentType, isSse);
      if (!response.ok) {
        return response.text().then(function (text) {
          done();
          throw normalizeError(response.status, parseBody(text), false);
        });
      }
      if (isSse) {
        return readSse(response, protocol, arm, hooks).then(function (result) {
          done();
          return result;
        });
      }
      return response.text().then(function (text) {
        done();
        var body = parseBody(text);
        var detail = extractDetail(protocol, body);
        if (detail.reasoning && hooks.onReasoning) hooks.onReasoning(detail.reasoning);
        if (detail.text && hooks.onDelta) hooks.onDelta(detail.text);
        return { text: detail.text, reasoning: detail.reasoning, usage: detail.usage, finishReason: detail.finishReason || '', streamed: false };
      });
    }).catch(function (error) {
      done();
      if (error && error.name === 'AbortError') {
        var aborted = new Error('请求超时或被取消');
        aborted.code = 'LLM_ABORTED';
        throw aborted;
      }
      if (error instanceof Error) throw error;
      throw normalizeError(0, null, true);
    });
  }

  /* --------------------------- request builders ---------------------- */

  function headersFor(provider, key) {
    var headers = { 'Content-Type': 'application/json' };
    if (provider.protocol === 'anthropic-messages') {
      headers['x-api-key'] = key;
      headers['anthropic-version'] = '2023-06-01';
      headers['anthropic-dangerous-direct-browser-access'] = 'true';
    } else if (provider.protocol === 'google-generative-ai') {
      // key 走查询参数
    } else {
      headers['Authorization'] = 'Bearer ' + key;
    }
    return headers;
  }

  function baseFor(provider) {
    return String(provider.baseURL || '').replace(/\/+$/, '');
  }

  function buildChatRequest(provider, key, model, systemPrompt, userPrompt, options) {
    var settings = Settings.getSettings();
    var temperature = options && isFinite(Number(options.temperature)) ? Number(options.temperature) : settings.temperature;
    var maxTokens = options && isFinite(Number(options.maxTokens)) ? Number(options.maxTokens) : settings.maxTokens;
    var url, body, headers;

    if (provider.protocol === 'anthropic-messages') {
      url = baseFor(provider) + '/messages';
      headers = headersFor(provider, key);
      body = {
        model: model,
        max_tokens: maxTokens,
        temperature: temperature,
        system: systemPrompt,
        messages: [{ role: 'user', content: userPrompt }]
      };
    } else if (provider.protocol === 'google-generative-ai') {
      url = baseFor(provider) + '/models/' + encodeURIComponent(model) + ':generateContent';
      if (key) url += '?key=' + encodeURIComponent(key);
      headers = headersFor(provider, key);
      body = {
        system_instruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig: { temperature: temperature, maxOutputTokens: maxTokens }
      };
    } else {
      url = baseFor(provider) + '/chat/completions';
      headers = headersFor(provider, key);
      body = {
        model: model,
        temperature: temperature,
        max_tokens: maxTokens,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ]
      };
    }
    return { url: url, options: { method: 'POST', headers: headers, body: JSON.stringify(body) } };
  }

  function parseDataUrl(dataUrl) {
    var match = /^data:([^;,]+);base64,([\s\S]*)$/.exec(String(dataUrl || ''));
    if (!match) return null;
    return { mediaType: match[1], data: match[2] };
  }

  function estimateDataUrlBytes(dataUrl) {
    var comma = String(dataUrl || '').indexOf(',');
    if (comma === -1) return 0;
    return Math.round((dataUrl.length - comma - 1) * 3 / 4);
  }

  function summarizeAudio(audio) {
    if (!audio || !audio.dataUrl) return [];
    var parsed = parseDataUrl(audio.dataUrl);
    return [{
      type: parsed ? parsed.mediaType : 'audio',
      bytes: estimateDataUrlBytes(audio.dataUrl),
      name: audio.name || ''
    }];
  }

  // OpenAI input_audio format only accepts wav / mp3.
  function openAudioFormat(mediaType, name) {
    var mt = String(mediaType || '').toLowerCase();
    if (mt.indexOf('mpeg') !== -1 || mt.indexOf('mp3') !== -1 || /\.mp3$/i.test(name || '')) return 'mp3';
    return 'wav';
  }

  function audioUserContent(provider, userPrompt, audio) {
    var parsed = parseDataUrl(audio && audio.dataUrl);
    var mediaType = parsed ? parsed.mediaType : 'audio/wav';
    var name = audio && audio.name ? String(audio.name) : '';
    if (provider.protocol === 'anthropic-messages') {
      throw new Error('Anthropic Claude 目前不支持音频输入，无法据此识别音乐风格。请切换到 Gemini 或支持音频的 OpenAI 模型，或改用本地分析。');
    }
    if (provider.protocol === 'google-generative-ai') {
      var parts = [{ text: userPrompt }];
      if (parsed) parts.push({ inline_data: { mime_type: parsed.mediaType, data: parsed.data } });
      return parts;
    }
    // OpenAI chat completions with an audio-capable model (e.g. gpt-4o-audio-preview).
    var openaiParts = [{ type: 'text', text: userPrompt }];
    if (parsed) {
      openaiParts.push({
        type: 'input_audio',
        input_audio: { data: parsed.data, format: openAudioFormat(mediaType, name) }
      });
    }
    return openaiParts;
  }

  function visionUserContent(provider, userPrompt, images) {
    var list = Array.isArray(images) ? images.filter(function (img) { return img && img.dataUrl; }) : [];
    if (provider.protocol === 'anthropic-messages') {
      var blocks = [{ type: 'text', text: userPrompt }];
      list.forEach(function (img) {
        var parsed = parseDataUrl(img.dataUrl);
        if (parsed) blocks.push({ type: 'image', source: { type: 'base64', media_type: parsed.mediaType, data: parsed.data } });
      });
      return blocks;
    }
    if (provider.protocol === 'google-generative-ai') {
      var parts = [{ text: userPrompt }];
      list.forEach(function (img) {
        var parsed = parseDataUrl(img.dataUrl);
        if (parsed) parts.push({ inline_data: { mime_type: parsed.mediaType, data: parsed.data } });
      });
      return parts;
    }
    var openaiParts = [{ type: 'text', text: userPrompt }];
    list.forEach(function (img) { openaiParts.push({ type: 'image_url', image_url: { url: img.dataUrl } }); });
    return openaiParts;
  }

  function buildVisionRequest(provider, key, model, systemPrompt, userPrompt, images, options) {
    var settings = Settings.getSettings();
    var temperature = options && isFinite(Number(options.temperature)) ? Number(options.temperature) : settings.temperature;
    var maxTokens = options && isFinite(Number(options.maxTokens)) ? Number(options.maxTokens) : settings.maxTokens;
    var content = visionUserContent(provider, userPrompt, images);
    var url, body, headers;

    if (provider.protocol === 'anthropic-messages') {
      url = baseFor(provider) + '/messages';
      headers = headersFor(provider, key);
      body = { model: model, max_tokens: maxTokens, temperature: temperature, system: systemPrompt, messages: [{ role: 'user', content: content }] };
    } else if (provider.protocol === 'google-generative-ai') {
      url = baseFor(provider) + '/models/' + encodeURIComponent(model) + ':generateContent';
      if (key) url += '?key=' + encodeURIComponent(key);
      headers = headersFor(provider, key);
      body = {
        system_instruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: 'user', parts: content }],
        generationConfig: { temperature: temperature, maxOutputTokens: maxTokens }
      };
    } else {
      url = baseFor(provider) + '/chat/completions';
      headers = headersFor(provider, key);
      body = {
        model: model, temperature: temperature, max_tokens: maxTokens,
        messages: [{ role: 'system', content: systemPrompt }, { role: 'user', content: content }]
      };
    }
    return { url: url, options: { method: 'POST', headers: headers, body: JSON.stringify(body) } };
  }

  function buildAudioRequest(provider, key, model, systemPrompt, userPrompt, audio, options) {
    var settings = Settings.getSettings();
    var temperature = options && isFinite(Number(options.temperature)) ? Number(options.temperature) : settings.temperature;
    var maxTokens = options && isFinite(Number(options.maxTokens)) ? Number(options.maxTokens) : settings.maxTokens;
    var content = audioUserContent(provider, userPrompt, audio);
    var url, body, headers;

    if (provider.protocol === 'google-generative-ai') {
      url = baseFor(provider) + '/models/' + encodeURIComponent(model) + ':generateContent';
      if (key) url += '?key=' + encodeURIComponent(key);
      headers = headersFor(provider, key);
      body = {
        system_instruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: 'user', parts: content }],
        generationConfig: { temperature: temperature, maxOutputTokens: maxTokens }
      };
    } else if (provider.protocol === 'openai-completions') {
      url = baseFor(provider) + '/chat/completions';
      headers = headersFor(provider, key);
      body = {
        model: model, temperature: temperature, max_tokens: maxTokens,
        messages: [{ role: 'system', content: systemPrompt }, { role: 'user', content: content }]
      };
    } else {
      throw new Error('该提供方协议（' + (provider.protocol || '-') + '）不支持音频输入识别音乐风格。');
    }
    return { url: url, options: { method: 'POST', headers: headers, body: JSON.stringify(body) } };
  }

  function toStreamingRequest(built, provider) {
    var body;
    try { body = JSON.parse(built.options.body); } catch (error) { return built; }
    var url = built.url;
    if (provider.protocol === 'google-generative-ai') {
      if (url.indexOf(':generateContent') !== -1) url = url.replace(':generateContent', ':streamGenerateContent');
      url += (url.indexOf('?') === -1 ? '?' : '&') + 'alt=sse';
    } else {
      body.stream = true;
    }
    return {
      url: url,
      options: { method: 'POST', headers: built.options.headers, body: JSON.stringify(body) }
    };
  }

  /* --------------------------- chat execution ------------------------ */

  function executeChat(ctx) {
    var Trace = traceOf(ctx.options);
    var round = startChatRound(ctx);
    var stage = 'prepare';
    var streaming = !ctx.options || ctx.options.stream !== false;
    var received = '';
    var reasoning = '';
    var usage = null;
    var protocol = ctx.provider && ctx.provider.protocol ? ctx.provider.protocol : 'openai-completions';

    try {
      validateProvider(ctx.provider, ctx.key);
      if (!ctx.model) throw new Error('请先选择模型');
    } catch (error) {
      if (round) Trace.fail(round, error && error.message ? error.message : String(error), 'prepare');
      return Promise.reject(error);
    }
    if (round) {
      Trace.step(round, 'prepare', 'done', (ctx.options && ctx.options.tracePrepare) ||
        defaultPrepareDetail(ctx.systemPrompt, ctx.userPrompt, ctx.images));
    }

    var MAX_AUTO_BUDGET = 32768;
    var budget = effectiveBudget(null);
    var retries = 0;
    var finishReason = '';
    var emptyHadReasoning = false;

    function effectiveBudget(override) {
      if (override != null && isFinite(Number(override))) return Number(override);
      if (ctx.options && ctx.options.maxTokens != null && isFinite(Number(ctx.options.maxTokens))) return Number(ctx.options.maxTokens);
      return Settings.getSettings().maxTokens;
    }

    function requestOnce(allowStream, budgetOverride) {
      var built;
      var reqOptions = {};
      Object.keys(ctx.options || {}).forEach(function (key) { reqOptions[key] = ctx.options[key]; });
      reqOptions.maxTokens = budgetOverride;
      try {
        if (ctx.audioMode) {
          built = buildAudioRequest(ctx.provider, ctx.key, ctx.model, ctx.systemPrompt, ctx.userPrompt, ctx.audio, reqOptions);
        } else if (ctx.vision) {
          built = buildVisionRequest(ctx.provider, ctx.key, ctx.model, ctx.systemPrompt, ctx.userPrompt, ctx.images, reqOptions);
        } else {
          built = buildChatRequest(ctx.provider, ctx.key, ctx.model, ctx.systemPrompt, ctx.userPrompt, reqOptions);
        }
      } catch (error) {
        return Promise.reject(error);
      }
      var label = 'POST ' + endpointLabel(ctx.provider, built.url);
      if (allowStream) {
        built = toStreamingRequest(built, ctx.provider);
        label += '（流式）';
      }
      if (round) {
        Trace.step(round, 'send', 'active', label + (ctx.model ? ' · ' + ctx.model : '') +
          (retries ? ' · max_tokens=' + budgetOverride : ''));
      }
      stage = 'send';
      var hooks = {
        onOpen: function (status, contentType, isSse) {
          if (!round || status < 200 || status >= 300) return;
          Trace.step(round, 'send', 'done', label + ' · HTTP ' + status);
          stage = 'receive';
          Trace.step(round, 'receive', 'active', isSse ? '已建立流式连接，等待模型输出…' : '等待模型返回完整结果…');
        },
        onDelta: function (chunk) {
          received += chunk;
          if (round) Trace.appendText(round, chunk);
        },
        onReasoning: function (chunk) {
          reasoning += chunk;
          if (round) Trace.appendReasoning(round, chunk);
        }
      };
      return sendRequest(built.url, built.options, ctx.options && ctx.options.timeout, protocol, hooks).then(function (result) {
        if (result.text) received = result.text;
        if (result.reasoning) reasoning = result.reasoning;
        if (result.usage) usage = result.usage;
        if (result.finishReason) finishReason = result.finishReason;
        return result;
      });
    }

    function runAttempt(budgetOverride) {
      var allowStream = streaming;
      var attempt = requestOnce(allowStream, budgetOverride);
      if (!allowStream) return attempt;
      return attempt.catch(function (error) {
        var status = error && error.statusCode;
        if (received || (status !== 400 && status !== 415 && status !== 422)) throw error;
        if (round) {
          Trace.step(round, 'receive', 'pending', '');
          Trace.step(round, 'send', 'active', '端点未接受流式请求（HTTP ' + status + '），改用普通请求重试…');
        }
        streaming = false;
        return requestOnce(false, budgetOverride);
      });
    }

    function nextBudget(current) {
      if (current < 8192) return 8192;
      if (current < 16384) return 16384;
      if (current < MAX_AUTO_BUDGET) return MAX_AUTO_BUDGET;
      return 0;
    }

    function emptyContentError() {
      var suffix = finishReason ? '（finish_reason=' + finishReason + '）' : '';
      if (finishReason === 'length') {
        return new Error('模型的输出额度被思考过程耗尽，没有生成正文（max_tokens=' + budget +
          (retries ? '，已自动提高上限重试 ' + retries + ' 次仍不足' : '') +
          '，finish_reason=length）。请提高输出上限或改用非思考模型。');
      }
      if (finishReason === 'content_filter') {
        return new Error('模型输出被内容安全策略拦截，正文为空' + suffix + '。请调整提示词后重试。');
      }
      if (emptyHadReasoning) {
        return new Error('模型只输出了思考内容，没有返回正文' + suffix + '。请换一个模型或调整提示词。');
      }
      var emptyHint = ctx.audioMode
        ? '模型返回了空内容，请换一个支持音频理解的多模态模型（如 Gemini）'
        : (ctx.vision ? '模型返回了空内容，请换一个多模态模型' : '模型返回了空内容，请换一个模型或调整提示词');
      return new Error(emptyHint + suffix);
    }

    function finalize(result) {
      var text = String(result && result.text != null ? result.text : received).trim();
      if (text) {
        var validationMessage = '';
        var valid = true;
        if (ctx.options && typeof ctx.options.validateResult === 'function') {
          try {
            valid = Boolean(ctx.options.validateResult(text));
          } catch (error) {
            valid = false;
            validationMessage = error && error.message ? error.message : String(error);
          }
        }
        if (valid) {
          if (round) {
            Trace.complete(round, {
              replyText: text,
              reasoning: reasoning || '',
              usage: (result && result.usage) || usage,
              streamed: Boolean(result && result.streamed)
            });
          }
          return text;
        }
        var boostedInvalid = retries < 2 ? nextBudget(budget) : 0;
        if (boostedInvalid) {
          retries += 1;
          var note = validationMessage || (ctx.options && ctx.options.validationError) || '模型返回内容未通过校验';
          if (round) {
            Trace.addStep(round, {
              key: 'retry-invalid-' + retries,
              label: '返回内容不完整，自动提高上限重试（第 ' + retries + ' 次）',
              status: 'done',
              detail: note + '；max_tokens ' + budget + ' → ' + boostedInvalid +
                (finishReason ? '（finish_reason=' + finishReason + '）' : '')
            });
          }
          budget = boostedInvalid;
          received = '';
          reasoning = '';
          usage = null;
          finishReason = '';
          return runAttempt(budget).then(finalize);
        }
        var invalidError = (validationMessage || (ctx.options && ctx.options.validationError) || '模型返回内容未通过校验') +
          (finishReason ? '（finish_reason=' + finishReason + '）' : '') +
          (retries ? '；已自动提高上限重试 ' + retries + ' 次仍失败' : '');
        throw new Error(invalidError);
      }
      emptyHadReasoning = Boolean(reasoning) || emptyHadReasoning;
      var boosted = retries < 2 && finishReason === 'length' ? nextBudget(budget) : 0;
      if (boosted) {
        retries += 1;
        if (round) {
          Trace.addStep(round, {
            key: 'retry-budget-' + retries,
            label: '输出额度不足，自动提高上限重试（第 ' + retries + ' 次）',
            status: 'done',
            detail: '思考过程耗尽了 max_tokens=' + budget + '（finish_reason=length），自动提高到 ' + boosted + ' 重新请求'
          });
        }
        budget = boosted;
        received = '';
        reasoning = '';
        usage = null;
        finishReason = '';
        return runAttempt(budget).then(finalize);
      }
      throw emptyContentError();
    }

    return runAttempt(budget).then(finalize).catch(function (error) {
      if (round && round.status === 'running') {
        var key = stage === 'receive' ? 'receive' : (stage === 'send' ? 'send' : 'prepare');
        Trace.fail(round, error && error.message ? error.message : String(error), key);
      }
      throw error;
    });
  }

  function chat(providerId, model, systemPrompt, userPrompt, options) {
    var provider = Settings.getProvider(providerId);
    var key = Settings.getKey(providerId);
    return executeChat({
      provider: provider,
      providerId: providerId,
      key: key,
      model: model,
      systemPrompt: systemPrompt,
      userPrompt: userPrompt,
      images: null,
      vision: false,
      options: options || {}
    });
  }

  function chatWithVision(providerId, model, systemPrompt, userPrompt, images, options) {
    var provider = Settings.getProvider(providerId);
    var key = Settings.getKey(providerId);
    return executeChat({
      provider: provider,
      providerId: providerId,
      key: key,
      model: model,
      systemPrompt: systemPrompt,
      userPrompt: userPrompt,
      images: images,
      vision: true,
      options: options || {}
    });
  }

  function chatWithAudio(providerId, model, systemPrompt, userPrompt, audio, options) {
    var provider = Settings.getProvider(providerId);
    var key = Settings.getKey(providerId);
    return executeChat({
      provider: provider,
      providerId: providerId,
      key: key,
      model: model,
      systemPrompt: systemPrompt,
      userPrompt: userPrompt,
      audio: audio || null,
      audioMode: true,
      options: options || {}
    });
  }

  function extractText(provider, body) {
    if (!body || typeof body !== 'object') return '';
    if (provider.protocol === 'anthropic-messages') {
      var blocks = body.content || [];
      return blocks.filter(function (b) { return b && b.type === 'text' && b.text; })
        .map(function (b) { return b.text; }).join('\n').trim();
    }
    if (provider.protocol === 'google-generative-ai') {
      var candidates = body.candidates || [];
      var parts = candidates.length && candidates[0].content ? (candidates[0].content.parts || []) : [];
      return parts.map(function (p) { return p.text || ''; }).join('').trim();
    }
    var choices = body.choices || [];
    if (choices.length && choices[0].message) return String(choices[0].message.content || '').trim();
    return '';
  }

  function validateProvider(provider, key) {
    if (!provider) throw new Error('没有选中的模型提供方');
    if (!provider.baseURL) throw new Error('提供方缺少 Base URL');
    if (!key && provider.apiMode !== 'env') throw new Error('请先填写该提供方的 API Key');
  }

  function discoverModels(providerId, options) {
    var Trace = global.LLMTrace;
    var provider = Settings.getProvider(providerId);
    var key = Settings.getKey(providerId);
    var traced = Boolean(Trace && options && options.traceChannel);
    var round = null;
    if (traced) {
      round = Trace.beginRound(options.traceChannel, {
        title: options.traceTitle || MODE_DEFAULT_TITLES.discover,
        kind: 'discover',
        provider: provider || { id: providerId, name: providerId || '未选择提供方' },
        model: '',
        systemPrompt: '',
        userPrompt: '',
        steps: [
          { key: 'prepare', label: '检查提供方配置', status: 'active', detail: '' },
          { key: 'send', label: options.traceSendLabel || '请求模型列表接口', status: 'pending', detail: '' },
          { key: 'receive', label: options.traceReceiveLabel || '接收模型列表', status: 'pending', detail: '' }
        ]
      });
    }
    try {
      validateProvider(provider, key);
    } catch (error) {
      if (round) Trace.fail(round, error && error.message ? error.message : String(error), 'prepare');
      return Promise.reject(error);
    }
    var url, headers = {};
    if (provider.protocol === 'anthropic-messages') {
      url = baseFor(provider) + '/models?limit=100';
      headers = headersFor(provider, key);
    } else if (provider.protocol === 'google-generative-ai') {
      url = baseFor(provider) + '/models';
      if (key) url += '?key=' + encodeURIComponent(key) + '&pageSize=100';
    } else {
      url = baseFor(provider) + '/models';
      headers = headersFor(provider, key);
    }
    var label = 'GET ' + endpointLabel(provider, url);
    if (round) {
      Trace.step(round, 'prepare', 'done', options.tracePrepare || ('已读取提供方配置 · 协议 ' + (provider.protocol || '-')));
      Trace.step(round, 'send', 'active', label);
    }
    return request(url, { method: 'GET', headers: headers }, options && options.timeout).then(function (body) {
      var items = (body && body.data) || (body && body.models) || [];
      if (!Array.isArray(items)) items = [];
      var ids = items.map(function (item) {
        if (typeof item === 'string') return item;
        if (item && item.id) return item.id;
        if (item && item.name) return String(item.name).replace(/^models\//, '');
        return '';
      }).filter(Boolean);
      if (provider.protocol === 'google-generative-ai') {
        ids = ids.filter(function (id) { return /gemini|gemma/.test(id); });
      }
      ids = Array.from(new Set(ids)).sort();
      if (round) {
        Trace.step(round, 'send', 'done', label);
        Trace.complete(round, {
          replyText: ids.length ? ids.join('\n') : '（端点未返回任何模型）'
        });
        Trace.step(round, 'receive', 'done', '返回 ' + ids.length + ' 个模型 ID');
      }
      return ids;
    }).catch(function (error) {
      if (round && round.status === 'running') {
        var sendStep = round.steps.filter(function (item) { return item.key === 'send'; })[0];
        Trace.fail(round, error && error.message ? error.message : String(error), sendStep && sendStep.status === 'done' ? 'receive' : 'send');
      }
      throw error;
    });
  }

  function testConnection(providerId, model, options) {
    var provider = Settings.getProvider(providerId);
    var target = model || (provider && provider.models[0]);
    if (!target) {
      var error = new Error('请先填写至少一个模型 ID');
      var Trace = global.LLMTrace;
      if (Trace && options && options.traceChannel) {
        Trace.errorRound(options.traceChannel, {
          title: options.traceTitle || MODE_DEFAULT_TITLES.test,
          kind: 'test',
          provider: provider || null,
          error: error.message,
          stepLabel: '检查模型列表',
          stepDetail: '提供方尚未填写任何模型 ID'
        });
      }
      return Promise.reject(error);
    }
    var opts = {};
    Object.keys(options || {}).forEach(function (key) { opts[key] = options[key]; });
    opts.maxTokens = 16;
    opts.timeout = (options && options.timeout) || 20000;
    if (!opts.traceTitle) opts.traceTitle = MODE_DEFAULT_TITLES.test + ' · ' + target;
    if (!opts.traceMode) opts.traceMode = 'test';
    if (!opts.tracePrepare) opts.tracePrepare = '发送最小对话请求（max_tokens=16）验证端点、密钥与模型';
    return chat(providerId, target, 'You are a connectivity test endpoint.', 'Reply with the single word: OK', opts);
  }

  global.LLMClient = {
    chat: chat,
    chatWithVision: chatWithVision,
    chatWithAudio: chatWithAudio,
    discoverModels: discoverModels,
    testConnection: testConnection,
    extractText: extractText,
    buildChatRequest: buildChatRequest,
    buildVisionRequest: buildVisionRequest,
    parseDataUrl: parseDataUrl,
    normalizeError: normalizeError
  };
})(window);
