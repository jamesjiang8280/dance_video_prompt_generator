/* MiniMax H3 Studio - LLM API client
 * Handles 3 wire protocols: OpenAI Chat Completions, Anthropic Messages,
 * Google Gemini generateContent. Runs entirely in the browser.
 */
(function (global) {
  'use strict';

  var Settings = global.LLMSettings;
  var DEFAULT_TIMEOUT = 45000;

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
    return new Error(label + (message ? '：' + message : ''));
  }

  function parseBody(text) {
    try { return text ? JSON.parse(text) : null; }
    catch (error) { return text ? text.slice(0, 500) : null; }
  }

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

  function chatWithVision(providerId, model, systemPrompt, userPrompt, images, options) {
    var provider = Settings.getProvider(providerId);
    var key = Settings.getKey(providerId);
    validateProvider(provider, key);
    if (!model) throw new Error('请先选择模型');
    var built = buildVisionRequest(provider, key, model, systemPrompt, userPrompt, images, options);
    return request(built.url, built.options, options && options.timeout).then(function (body) {
      var text = extractText(provider, body);
      if (!text) throw new Error('模型返回了空内容，请换一个多模态模型');
      return text;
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

  function chat(providerId, model, systemPrompt, userPrompt, options) {
    var provider = Settings.getProvider(providerId);
    var key = Settings.getKey(providerId);
    validateProvider(provider, key);
    if (!model) throw new Error('请先选择模型');
    var built = buildChatRequest(provider, key, model, systemPrompt, userPrompt, options);
    return request(built.url, built.options, options && options.timeout).then(function (body) {
      var text = extractText(provider, body);
      if (!text) throw new Error('模型返回了空内容，请换一个模型或调整提示词');
      return text;
    });
  }

  function discoverModels(providerId) {
    var provider = Settings.getProvider(providerId);
    var key = Settings.getKey(providerId);
    validateProvider(provider, key);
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
    return request(url, { method: 'GET', headers: headers }).then(function (body) {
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
      return Array.from(new Set(ids)).sort();
    });
  }

  function testConnection(providerId, model) {
    var provider = Settings.getProvider(providerId);
    var target = model || (provider && provider.models[0]);
    if (!target) return Promise.reject(new Error('请先填写至少一个模型 ID'));
    return chat(providerId, target, 'You are a connectivity test endpoint.', 'Reply with the single word: OK', {
      maxTokens: 16, timeout: 20000
    });
  }

  global.LLMClient = {
    chat: chat,
    chatWithVision: chatWithVision,
    discoverModels: discoverModels,
    testConnection: testConnection,
    extractText: extractText,
    buildChatRequest: buildChatRequest,
    buildVisionRequest: buildVisionRequest,
    parseDataUrl: parseDataUrl,
    normalizeError: normalizeError
  };
})(window);
