/* MiniMax H3 Studio - LLM conversation trace store & renderer
 * Records every model interaction (prompts sent, streamed reply, steps, timing,
 * token usage, errors) and renders it as an inline "conversation process" view.
 * Runs entirely in the browser; persisted traces are trimmed in localStorage.
 * Never stores API keys, request headers, or reference image payloads.
 */
(function (global) {
  'use strict';

  var STORAGE_KEY = 'h3-llm-trace-v1';
  var MAX_PROMPT_STORE = 8000;
  var MAX_REPLY_STORE = 12000;
  var STORE_CHANNELS = { recognition: true, optimize: true, settings: true };
  var MODE_LABELS = {
    vision: '看图识别',
    text: '文字推断',
    'text-fallback': '文字推断 · 降级',
    optimize: '提示词优化',
    test: '连接测试',
    discover: '模型列表',
    chat: '模型对话',
    config: '未调用模型'
  };
  var PROTOCOL_LABELS = {
    'openai-completions': 'OpenAI Chat Completions',
    'anthropic-messages': 'Anthropic Messages',
    'google-generative-ai': 'Gemini generateContent'
  };

  var channels = {};
  var listeners = [];
  var seq = 0;
  var saveTimer = null;
  var bound = false;

  function now() { return Date.now(); }

  function channelOf(name) {
    if (!channels[name]) channels[name] = { rounds: [], collapsed: false };
    return channels[name];
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function fmtInt(value) {
    var n = Number(value);
    if (!isFinite(n)) return '0';
    return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  function fmtDuration(ms) {
    var n = Math.max(0, Number(ms) || 0);
    if (n < 1000) return Math.round(n) + 'ms';
    if (n < 60000) return (n / 1000).toFixed(1) + 's';
    return Math.floor(n / 60000) + 'm' + Math.round((n % 60000) / 1000) + 's';
  }

  function fmtBytes(bytes) {
    var n = Number(bytes) || 0;
    if (n < 1024) return n + ' B';
    if (n < 1024 * 1024) return (n / 1024).toFixed(0) + ' KB';
    return (n / 1024 / 1024).toFixed(1) + ' MB';
  }

  function modeLabel(kind) { return MODE_LABELS[kind] || '模型对话'; }
  function protocolLabel(protocol) { return PROTOCOL_LABELS[protocol] || protocol || ''; }

  function elapsedMs(round) {
    if (!round) return 0;
    if (round.status === 'running') return Math.max(0, now() - round.startedAt);
    return Math.max(0, (round.endedAt || round.startedAt) - round.startedAt);
  }

  function findStep(round, key) {
    for (var i = 0; i < round.steps.length; i += 1) {
      if (round.steps[i].key === key) return round.steps[i];
    }
    return null;
  }

  function findRound(channel, roundId) {
    var ch = channels[channel];
    if (!ch) return null;
    for (var i = 0; i < ch.rounds.length; i += 1) {
      if (ch.rounds[i].id === roundId) return ch.rounds[i];
    }
    return null;
  }

  /* -------------------------- mutation API --------------------------- */

  function beginRound(channel, init) {
    init = init || {};
    var ch = channelOf(channel);
    ch.collapsed = false;
    var round = {
      id: 'r' + (++seq) + '-' + now().toString(36),
      channel: channel,
      title: init.title || '模型调用',
      kind: init.kind || 'chat',
      providerId: init.provider && init.provider.id ? String(init.provider.id) : '',
      providerName: init.provider ? String(init.provider.name || init.provider.id || '') : '',
      protocol: init.provider && init.provider.protocol ? String(init.provider.protocol) : '',
      baseURL: init.provider && init.provider.baseURL ? String(init.provider.baseURL) : '',
      model: init.model ? String(init.model) : '',
      systemPrompt: String(init.systemPrompt || ''),
      userPrompt: String(init.userPrompt || ''),
      images: Array.isArray(init.images) ? init.images.slice(0, 9) : [],
      request: init.request || null,
      note: String(init.note || ''),
      steps: (Array.isArray(init.steps) ? init.steps : []).map(function (step, index) {
        return {
          key: step.key || ('step-' + index),
          label: step.label || '步骤',
          status: step.status || 'pending',
          detail: String(step.detail || '')
        };
      }),
      status: 'running',
      streamed: false,
      streamText: '',
      reasoningText: '',
      replyText: '',
      usage: null,
      error: '',
      startedAt: now(),
      firstTokenAt: 0,
      endedAt: 0,
      ui: { systemOpen: false, userOpen: false, thinkingOpen: false }
    };
    if (!round.steps.length) {
      round.steps.push({ key: 'request', label: '请求模型', status: 'active', detail: '' });
    }
    ch.rounds.push(round);
    notify();
    return round;
  }

  function step(round, key, status, detail) {
    if (!round || !key) return;
    var target = findStep(round, key);
    if (!target) {
      target = { key: key, label: key, status: status || 'pending', detail: '' };
      round.steps.push(target);
    }
    if (status) target.status = status;
    if (detail !== undefined) target.detail = String(detail || '');
    notify();
  }

  function addStep(round, def) {
    if (!round || !def) return;
    var existing = def.key ? findStep(round, def.key) : null;
    if (existing) {
      if (def.label) existing.label = def.label;
      existing.status = def.status || 'done';
      if (def.detail !== undefined) existing.detail = String(def.detail || '');
    } else {
      round.steps.push({
        key: def.key || ('step-' + round.steps.length),
        label: def.label || '步骤',
        status: def.status || 'done',
        detail: def.detail !== undefined ? String(def.detail || '') : ''
      });
    }
    notify();
  }

  function appendText(round, chunk) {
    if (!round || !chunk) return;
    round.streamed = true;
    round.streamText = (round.streamText || '') + String(chunk);
    if (!round.firstTokenAt) round.firstTokenAt = now();
    var receive = findStep(round, 'receive');
    if (receive) {
      receive.status = 'active';
      receive.detail = '正在接收回复… 已收到 ' + fmtInt(round.streamText.length) + ' 字符';
    }
    notify();
  }

  function appendReasoning(round, chunk) {
    if (!round || !chunk) return;
    round.reasoningText = (round.reasoningText || '') + String(chunk);
    if (!round.firstTokenAt) round.firstTokenAt = now();
    var receive = findStep(round, 'receive');
    if (receive) {
      receive.status = 'active';
      var textLen = round.streamText ? round.streamText.length : 0;
      receive.detail = '模型思考中… 已收到思考 ' + fmtInt(round.reasoningText.length) + ' 字符' +
        (textLen ? '，回复 ' + fmtInt(textLen) + ' 字符' : '');
    }
    notify();
  }

  function complete(round, info) {
    if (!round) return;
    info = info || {};
    var reply = info.replyText !== undefined ? String(info.replyText || '') : (round.streamText || round.replyText || '');
    round.replyText = reply;
    round.streamText = '';
    if (info.reasoning !== undefined) round.reasoningText = String(info.reasoning || '');
    if (info.usage) round.usage = info.usage;
    if (info.streamed !== undefined) round.streamed = Boolean(info.streamed);
    round.endedAt = now();
    round.status = 'done';
    round.error = '';
    var receive = findStep(round, 'receive');
    if (receive) {
      receive.status = 'done';
      var bits = [];
      if (round.usage && round.usage.reasoning != null) bits.push('思考 tokens ' + fmtInt(round.usage.reasoning));
      if (round.reasoningText) bits.push('思考 ' + fmtInt(round.reasoningText.length) + ' 字符');
      bits.push('收到 ' + fmtInt(round.replyText.length) + ' 字符');
      bits.push('用时 ' + fmtDuration(elapsedMs(round)));
      if (round.streamed) bits.push('流式');
      if (round.firstTokenAt) bits.push('首字 ' + fmtDuration(round.firstTokenAt - round.startedAt));
      receive.detail = bits.join(' · ');
    }
    notify();
  }

  function fail(round, message, stepOrKey, stepDetail) {
    if (!round) return;
    var msg = String(message || '请求失败').slice(0, 500);
    round.error = msg;
    round.status = 'error';
    if (!round.endedAt) round.endedAt = now();
    if (round.streamText && !round.replyText) round.replyText = round.streamText;
    round.streamText = '';
    var detail = stepDetail !== undefined ? String(stepDetail || '') : msg;
    if (stepOrKey && typeof stepOrKey === 'object') {
      var defined = findStep(round, stepOrKey.key);
      if (defined) {
        defined.status = 'error';
        defined.detail = detail;
        if (stepOrKey.label) defined.label = stepOrKey.label;
      } else {
        round.steps.push({
          key: stepOrKey.key || 'error',
          label: stepOrKey.label || '失败',
          status: 'error',
          detail: detail
        });
      }
    } else if (typeof stepOrKey === 'string' && stepOrKey) {
      var target = findStep(round, stepOrKey);
      if (target) {
        target.status = 'error';
        target.detail = detail;
      } else {
        round.steps.push({ key: stepOrKey, label: '请求失败', status: 'error', detail: detail });
      }
    } else {
      var marked = false;
      round.steps.forEach(function (item) {
        if (item.status === 'active') {
          item.status = 'error';
          item.detail = item.detail || detail;
          marked = true;
        }
      });
      if (!marked) round.steps.push({ key: 'error', label: '请求失败', status: 'error', detail: detail });
    }
    notify();
  }

  function errorRound(channel, info) {
    info = info || {};
    var round = beginRound(channel, {
      title: info.title || '模型调用',
      kind: info.kind || 'chat',
      provider: info.provider || null,
      model: info.model || '',
      systemPrompt: info.systemPrompt || '',
      userPrompt: info.userPrompt || '',
      steps: [{
        key: info.stepKey || 'prepare',
        label: info.stepLabel || '检查模型配置',
        status: 'active',
        detail: ''
      }]
    });
    fail(round, info.error || '请求未发送', info.stepKey || 'prepare', info.stepDetail || info.error || '请求未发送');
    return round;
  }

  function clear(channel) {
    var ch = channels[channel];
    if (!ch) return;
    var had = ch.rounds.length > 0;
    ch.rounds = [];
    ch.collapsed = false;
    if (had) notify();
  }

  function resetAll() {
    channels = {};
    notify();
  }

  function last(channel) {
    var ch = channels[channel];
    return ch && ch.rounds.length ? ch.rounds[ch.rounds.length - 1] : null;
  }

  function count(channel) {
    var ch = channels[channel];
    return ch ? ch.rounds.length : 0;
  }

  function hasRunning() {
    var names = Object.keys(channels);
    for (var i = 0; i < names.length; i += 1) {
      var rounds = channels[names[i]].rounds;
      for (var j = 0; j < rounds.length; j += 1) {
        if (rounds[j].status === 'running') return true;
      }
    }
    return false;
  }

  /* --------------------------- rendering ----------------------------- */

  function providerLine(round) {
    var parts = [];
    if (round.providerName) parts.push(round.providerName);
    if (round.model) parts.push('模型 ' + round.model);
    if (round.protocol) parts.push(protocolLabel(round.protocol));
    return parts.join(' · ');
  }

  function usageText(usage) {
    if (!usage) return '';
    var prompt = usage.prompt != null ? fmtInt(usage.prompt) : '';
    var completion = usage.completion != null ? fmtInt(usage.completion) : '';
    var reasoning = usage.reasoning != null ? fmtInt(usage.reasoning) : '';
    var extra = reasoning ? '（思考 ' + reasoning + '）' : '';
    if (prompt && completion) return 'tokens ' + prompt + ' → ' + completion + extra;
    if (usage.total != null) return 'tokens ' + fmtInt(usage.total) + extra;
    if (completion) return '输出 ' + completion + ' tokens' + extra;
    if (prompt) return '输入 ' + prompt + ' tokens';
    return '';
  }

  function stepsHtml(round) {
    return '<ol class="llm-steps">' + round.steps.map(function (item) {
      return '<li class="llm-step is-' + escapeHtml(item.status || 'pending') + '">' +
        '<span class="llm-step-dot" aria-hidden="true"></span>' +
        '<span class="llm-step-label">' + escapeHtml(item.label) + '</span>' +
        (item.detail ? '<span class="llm-step-detail">' + escapeHtml(item.detail) + '</span>' : '') +
        '</li>';
    }).join('') + '</ol>';
  }

  function conversationHtml(round) {
    var attrBase = round.channel + ':' + round.id;
    var parts = [];

    if (round.systemPrompt) {
      parts.push('<details class="llm-msg llm-msg-system" data-trace-detail="' + escapeHtml(attrBase + ':system') + '"' +
        (round.ui.systemOpen ? ' open' : '') + '>' +
        '<summary><span class="llm-role">SYSTEM</span><span class="llm-msg-title">系统提示词</span>' +
        '<span class="llm-msg-meta">' + fmtInt(round.systemPrompt.length) + ' 字符</span></summary>' +
        '<pre class="llm-msg-text is-scroll">' + escapeHtml(round.systemPrompt) + '</pre></details>');
    }

    if (round.userPrompt || round.images.length) {
      var imageChips = round.images.length
        ? '<div class="llm-images">' + round.images.map(function (img, index) {
            var info = '参考图 ' + (index + 1) + ' · ' + (img.type || 'image');
            if (img.bytes) info += ' · ≈ ' + fmtBytes(img.bytes);
            return '<span class="llm-img-chip">' + escapeHtml(info) + '</span>';
          }).join('') + '</div>'
        : '';
      var userMeta = [];
      if (round.userPrompt) userMeta.push(fmtInt(round.userPrompt.length) + ' 字符');
      if (round.images.length) userMeta.push('附 ' + round.images.length + ' 张参考图');
      parts.push('<details class="llm-msg llm-msg-user" data-trace-detail="' + escapeHtml(attrBase + ':user') + '"' +
        (round.ui.userOpen ? ' open' : '') + '>' +
        '<summary><span class="llm-role">USER</span><span class="llm-msg-title">用户消息</span>' +
        '<span class="llm-msg-meta">' + escapeHtml(userMeta.join(' · ')) + '</span></summary>' +
        (round.userPrompt ? '<pre class="llm-msg-text is-scroll">' + escapeHtml(round.userPrompt) + '</pre>' : '') +
        imageChips + '</details>');
    }

    if (round.request) {
      parts.push('<div class="llm-msg llm-msg-request"><span class="llm-role">REQUEST</span>' +
        '<span class="llm-msg-title">请求</span>' +
        '<code>' + escapeHtml((round.request.method || 'POST') + ' ' + (round.request.path || '/')) + '</code></div>');
    }

    if (round.reasoningText) {
      parts.push('<details class="llm-msg llm-msg-thinking" data-trace-detail="' + escapeHtml(attrBase + ':thinking') + '"' +
        (round.ui.thinkingOpen || (round.status === 'running' && !round.streamText && !round.replyText) ? ' open' : '') + '>' +
        '<summary><span class="llm-role">THINK</span><span class="llm-msg-title">模型思考过程</span>' +
        '<span class="llm-msg-meta">' + fmtInt(round.reasoningText.length) + ' 字符</span></summary>' +
        '<pre class="llm-msg-text is-scroll">' + escapeHtml(round.reasoningText) + '</pre></details>');
    }

    var replyText = round.replyText || round.streamText || '';
    var assistantBody = '';
    if (replyText) {
      assistantBody += '<pre class="llm-msg-text llm-reply-text' + (round.status === 'running' ? ' is-streaming' : '') + '">' +
        escapeHtml(replyText) + '</pre>';
    } else if (round.status === 'running') {
      assistantBody += '<div class="llm-waiting"><span class="llm-typing" aria-hidden="true"><i></i><i></i><i></i></span>' +
        '<span>正在等待模型返回…</span></div>';
    }
    if (round.error) {
      assistantBody += '<div class="llm-error">' + escapeHtml(round.error) + '</div>';
    }
    var replyMeta = '';
    if (round.status === 'done') replyMeta = fmtInt(replyText.length) + ' 字符';
    else if (round.status === 'running') replyMeta = replyText ? (fmtInt(replyText.length) + ' 字符 · 接收中') : '等待响应';
    else replyMeta = '未完成';
    parts.push('<div class="llm-msg llm-msg-assistant">' +
      '<div class="llm-assistant-head"><span class="llm-role">ASSISTANT</span>' +
      '<span class="llm-msg-title">模型回复</span>' +
      '<span class="llm-msg-meta">' + escapeHtml(replyMeta) + '</span></div>' +
      assistantBody + '</div>');

    return '<div class="llm-conversation">' + parts.join('') + '</div>';
  }

  function roundHtml(round, index) {
    var usage = usageText(round.usage);
    var statusHtml = '';
    if (round.status === 'running') {
      statusHtml = '进行中 · <span data-trace-timer="' + escapeHtml(round.channel + ':' + round.id) + '">' +
        fmtDuration(elapsedMs(round)) + '</span>';
    } else if (round.status === 'error') {
      statusHtml = '失败 · ' + fmtDuration(elapsedMs(round));
    } else {
      statusHtml = '完成 · ' + fmtDuration(elapsedMs(round));
    }
    var line = providerLine(round);
    return '<section class="llm-round is-' + escapeHtml(round.status) + '" data-round-id="' + escapeHtml(round.id) + '">' +
      '<div class="llm-round-head">' +
        '<div class="llm-round-title"><span class="llm-round-index">第 ' + index + ' 轮</span><strong>' + escapeHtml(round.title) + '</strong></div>' +
        '<div class="llm-round-meta">' +
          '<span class="llm-tag">' + escapeHtml(modeLabel(round.kind)) + '</span>' +
          (usage ? '<span class="llm-tag">' + escapeHtml(usage) + '</span>' : '') +
          '<span class="llm-round-status is-' + escapeHtml(round.status) + '">' + statusHtml + '</span>' +
        '</div>' +
      '</div>' +
      (line ? '<div class="llm-round-model">调用模型：' + escapeHtml(line) + '</div>' : '') +
      (round.note ? '<div class="llm-round-note">' + escapeHtml(round.note) + '</div>' : '') +
      stepsHtml(round) +
      conversationHtml(round) +
      '</section>';
  }

  function html(channel) {
    var ch = channels[channel];
    if (!ch || !ch.rounds.length) return '';
    var totalMs = 0;
    ch.rounds.forEach(function (round) { totalMs += elapsedMs(round); });
    var lastRound = ch.rounds[ch.rounds.length - 1];
    var bits = [];
    var line = providerLine(lastRound);
    if (line) bits.push(line);
    bits.push(ch.rounds.length > 1 ? (ch.rounds.length + ' 轮对话') : '1 轮对话');
    bits.push('总耗时 ' + fmtDuration(totalMs));
    var sub = bits.join(' · ');
    var roundsHtml = ch.rounds.map(function (round, index) { return roundHtml(round, index + 1); }).join('');
    return '<div class="llm-trace' + (ch.collapsed ? ' is-collapsed' : '') + '" data-channel="' + escapeHtml(channel) + '">' +
      '<div class="llm-trace-head">' +
        '<div class="llm-trace-heading">' +
          '<span class="llm-trace-spark" aria-hidden="true">✦</span>' +
          '<div class="llm-trace-heading-text">' +
            '<strong>与模型对话过程</strong>' +
            '<span class="llm-trace-sub" title="' + escapeHtml(sub) + '">' + escapeHtml(sub) + '</span>' +
          '</div>' +
        '</div>' +
        '<button type="button" class="llm-trace-toggle" data-trace-toggle="' + escapeHtml(channel) + '" aria-expanded="' + (ch.collapsed ? 'false' : 'true') + '">' +
          (ch.collapsed ? '展开' : '收起') + '</button>' +
      '</div>' +
      (ch.collapsed ? '' : '<div class="llm-trace-body">' + roundsHtml + '</div>') +
      '</div>';
  }

  function refreshTimers(root) {
    if (!root || !root.querySelectorAll) return;
    root.querySelectorAll('[data-trace-timer]').forEach(function (el) {
      var attr = String(el.getAttribute('data-trace-timer') || '');
      var sep = attr.indexOf(':');
      if (sep < 0) return;
      var round = findRound(attr.slice(0, sep), attr.slice(sep + 1));
      if (round) el.textContent = fmtDuration(elapsedMs(round));
    });
  }

  /* ------------------------- persistence ----------------------------- */

  function capText(text, max) {
    var value = String(text || '');
    if (value.length <= max) return value;
    return value.slice(0, max) + '\n…（已截断保存，仅保留前 ' + max + ' 字符）';
  }

  function serializeRound(round) {
    var running = round.status === 'running';
    return {
      id: round.id,
      title: round.title,
      kind: round.kind,
      providerId: round.providerId,
      providerName: round.providerName,
      protocol: round.protocol,
      baseURL: round.baseURL,
      model: round.model,
      systemPrompt: capText(round.systemPrompt, MAX_PROMPT_STORE),
      userPrompt: capText(round.userPrompt, MAX_PROMPT_STORE),
      images: round.images,
      request: round.request,
      note: round.note,
      steps: round.steps,
      status: running ? 'error' : round.status,
      streamed: Boolean(round.streamed),
      reasoningText: capText(round.reasoningText, MAX_PROMPT_STORE),
      replyText: capText(round.replyText || round.streamText, MAX_REPLY_STORE),
      usage: round.usage,
      error: running ? '页面刷新，本次对话过程中断，请重新发起。' : capText(round.error, 500),
      startedAt: round.startedAt,
      firstTokenAt: round.firstTokenAt,
      endedAt: round.endedAt || now(),
      ui: round.ui
    };
  }

  function save() {
    var payload = {};
    Object.keys(channels).forEach(function (name) {
      if (!STORE_CHANNELS[name]) return;
      var ch = channels[name];
      if (!ch.rounds.length) return;
      payload[name] = { collapsed: Boolean(ch.collapsed), rounds: ch.rounds.slice(-6).map(serializeRound) };
    });
    try {
      if (Object.keys(payload).length) global.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      else global.localStorage.removeItem(STORAGE_KEY);
    } catch (error) { /* storage unavailable or quota exceeded */ }
  }

  function scheduleSave() {
    if (saveTimer) return;
    saveTimer = global.setTimeout(function () {
      saveTimer = null;
      save();
    }, 350);
  }

  function hydrateRound(raw) {
    if (!raw || typeof raw !== 'object') return null;
    var wasRunning = raw.status === 'running' || !raw.status;
    var status = raw.status === 'done' ? 'done' : 'error';
    var round = {
      id: String(raw.id || ('r' + (++seq))),
      channel: '',
      title: String(raw.title || '模型调用'),
      kind: String(raw.kind || 'chat'),
      providerId: String(raw.providerId || ''),
      providerName: String(raw.providerName || ''),
      protocol: String(raw.protocol || ''),
      baseURL: String(raw.baseURL || ''),
      model: String(raw.model || ''),
      systemPrompt: String(raw.systemPrompt || ''),
      userPrompt: String(raw.userPrompt || ''),
      images: Array.isArray(raw.images) ? raw.images : [],
      request: raw.request && typeof raw.request === 'object' ? raw.request : null,
      note: String(raw.note || ''),
      steps: (Array.isArray(raw.steps) ? raw.steps : []).map(function (item, index) {
        return {
          key: String(item && item.key || ('step-' + index)),
          label: String(item && item.label || '步骤'),
          status: String(item && item.status || 'pending'),
          detail: String(item && item.detail || '')
        };
      }),
      status: status,
      streamed: Boolean(raw.streamed),
      streamText: '',
      reasoningText: String(raw.reasoningText || ''),
      replyText: String(raw.replyText || ''),
      usage: raw.usage && typeof raw.usage === 'object' ? raw.usage : null,
      error: String(raw.error || (wasRunning ? '页面刷新，本次对话过程中断，请重新发起。' : '')),
      startedAt: Number(raw.startedAt) || now(),
      firstTokenAt: Number(raw.firstTokenAt) || 0,
      endedAt: Number(raw.endedAt) || now(),
      ui: {
        systemOpen: !!(raw.ui && raw.ui.systemOpen),
        userOpen: !!(raw.ui && raw.ui.userOpen),
        thinkingOpen: !!(raw.ui && raw.ui.thinkingOpen)
      }
    };
    if (wasRunning) {
      round.steps.forEach(function (item) {
        if (item.status === 'active') {
          item.status = 'error';
          item.detail = item.detail || '页面刷新，对话过程中断';
        }
      });
    }
    if (!round.steps.length) round.steps.push({ key: 'request', label: '请求模型', status: status === 'error' ? 'error' : 'done', detail: '' });
    return round;
  }

  function load() {
    var raw = null;
    try { raw = global.localStorage.getItem(STORAGE_KEY); } catch (error) { raw = null; }
    if (!raw) return;
    try {
      var payload = JSON.parse(raw);
      Object.keys(payload || {}).forEach(function (name) {
        if (!STORE_CHANNELS[name]) return;
        var saved = payload[name] || {};
        var rounds = (Array.isArray(saved.rounds) ? saved.rounds : []).map(hydrateRound).filter(Boolean);
        rounds.forEach(function (round) { round.channel = name; });
        if (!rounds.length) return;
        var ch = channelOf(name);
        ch.rounds = rounds;
        ch.collapsed = Boolean(saved.collapsed);
      });
    } catch (error) { /* ignore corrupt trace storage */ }
  }

  /* --------------------------- events -------------------------------- */

  function notify() {
    listeners.slice().forEach(function (fn) {
      try { fn(); } catch (error) { /* listener errors must not break tracing */ }
    });
    try { scheduleSave(); } catch (error) { /* timers unavailable in some test env */ }
  }

  function onChange(fn) {
    if (typeof fn !== 'function') return function () {};
    listeners.push(fn);
    return function () {
      listeners = listeners.filter(function (item) { return item !== fn; });
    };
  }

  function bindDom() {
    if (bound || !global.document || !global.document.addEventListener) return;
    bound = true;
    global.document.addEventListener('click', function (event) {
      var target = event.target;
      var btn = target && target.closest ? target.closest('[data-trace-toggle]') : null;
      if (!btn) return;
      var channel = btn.getAttribute('data-trace-toggle');
      if (!channels[channel]) return;
      channels[channel].collapsed = !channels[channel].collapsed;
      notify();
    });
    global.document.addEventListener('toggle', function (event) {
      var el = event.target;
      if (!el || !el.getAttribute) return;
      var attr = el.getAttribute('data-trace-detail');
      if (!attr) return;
      var parts = String(attr).split(':');
      if (parts.length < 3) return;
      var round = findRound(parts[0], parts[1]);
      if (!round) return;
      var field = parts[2];
      if (field === 'system') round.ui.systemOpen = Boolean(el.open);
      else if (field === 'user') round.ui.userOpen = Boolean(el.open);
      else if (field === 'thinking') round.ui.thinkingOpen = Boolean(el.open);
    }, true);
  }

  load();
  bindDom();

  global.LLMTrace = {
    STORAGE_KEY: STORAGE_KEY,
    beginRound: beginRound,
    step: step,
    addStep: addStep,
    appendText: appendText,
    appendReasoning: appendReasoning,
    complete: complete,
    fail: fail,
    errorRound: errorRound,
    clear: clear,
    resetAll: resetAll,
    last: last,
    count: count,
    hasRunning: hasRunning,
    html: html,
    refreshTimers: refreshTimers,
    onChange: onChange
  };
})(window);
