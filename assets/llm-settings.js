/* MiniMax H3 Studio - LLM provider configuration store
 * Provider metadata + API keys are persisted separately in localStorage.
 * Keys are write-only in the UI: only a masked descriptor is ever rendered.
 * This file is dependency-free so it works from file:// as well.
 */
(function (global) {
  'use strict';

  var SETTINGS_KEY = 'h3-llm-settings-v1';
  var CREDENTIALS_KEY = 'h3-llm-credentials-v1';

  // 协议：openai-completions | anthropic-messages | google-generative-ai
  var PROTOCOLS = [
    { id: 'openai-completions', name: 'OpenAI Chat Completions', desc: '兼容 /v1/chat/completions，覆盖大多数厂商与网关' },
    { id: 'anthropic-messages', name: 'Anthropic Messages', desc: '官方 /v1/messages 协议' },
    { id: 'google-generative-ai', name: 'Gemini generateContent', desc: 'Google AI Studio /v1beta 协议' }
  ];

  // 内置目录：提供端点、协议和默认模型，用户只需填 key。
  var BUILTIN_PROVIDERS = [
    {
      id: 'deepseek', name: 'DeepSeek', baseURL: 'https://api.deepseek.com',
      protocol: 'openai-completions', models: ['deepseek-chat', 'deepseek-reasoner'],
      keyHint: 'sk-…', docs: 'https://platform.deepseek.com/api_keys'
    },
    {
      id: 'openai', name: 'OpenAI', baseURL: 'https://api.openai.com/v1',
      protocol: 'openai-completions', models: ['gpt-4o', 'gpt-4o-mini', 'gpt-4.1'],
      keyHint: 'sk-…', docs: 'https://platform.openai.com/api-keys'
    },
    {
      id: 'anthropic', name: 'Anthropic', baseURL: 'https://api.anthropic.com/v1',
      protocol: 'anthropic-messages', models: ['claude-sonnet-4-5', 'claude-opus-4-1', 'claude-haiku-4-5'],
      keyHint: 'sk-ant-…', docs: 'https://console.anthropic.com/settings/keys'
    },
    {
      id: 'moonshot', name: 'Moonshot · Kimi', baseURL: 'https://api.moonshot.cn/v1',
      protocol: 'openai-completions', models: ['moonshot-v1-8k', 'kimi-k2'],
      keyHint: 'sk-…', docs: 'https://platform.moonshot.cn/console/api-keys'
    },
    {
      id: 'zhipu', name: '智谱 GLM', baseURL: 'https://open.bigmodel.cn/api/paas/v4',
      protocol: 'openai-completions', models: ['glm-4.6', 'glm-4.5-air', 'glm-4-flash'],
      keyHint: '', docs: 'https://open.bigmodel.cn/usercenter/apikeys'
    },
    {
      id: 'dashscope', name: '阿里通义千问', baseURL: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
      protocol: 'openai-completions', models: ['qwen-plus', 'qwen-max', 'qwen-turbo'],
      keyHint: 'sk-…', docs: 'https://dashscope.console.aliyun.com/apiKey'
    },
    {
      id: 'minimax', name: 'MiniMax', baseURL: 'https://api.minimax.chat/v1',
      protocol: 'openai-completions', models: ['MiniMax-Text-01', 'abab6.5s-chat'],
      keyHint: '', docs: 'https://platform.minimaxi.com/user-center/basic-information/interface-key'
    },
    {
      id: 'google', name: 'Google Gemini', baseURL: 'https://generativelanguage.googleapis.com/v1beta',
      protocol: 'google-generative-ai', models: ['gemini-2.5-pro', 'gemini-2.5-flash', 'gemini-2.0-flash'],
      keyHint: 'AIza…', docs: 'https://aistudio.google.com/app/apikey'
    },
    {
      id: 'groq', name: 'Groq', baseURL: 'https://api.groq.com/openai/v1',
      protocol: 'openai-completions', models: ['llama-3.3-70b-versatile', 'mixtral-8x7b-32768'],
      keyHint: 'gsk_…', docs: 'https://console.groq.com/keys'
    },
    {
      id: 'ollama', name: 'Ollama（本地）', baseURL: 'http://localhost:11434/v1',
      protocol: 'openai-completions', models: ['qwen2.5:7b', 'llama3.1:8b'],
      keyHint: '随便填，如 ollama', docs: 'https://ollama.com'
    }
  ];

  function clone(value) { return JSON.parse(JSON.stringify(value)); }

  function readJSON(key, fallback) {
    try {
      var raw = global.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : clone(fallback);
    } catch (error) {
      return clone(fallback);
    }
  }

  function writeJSON(key, value) {
    try { global.localStorage.setItem(key, JSON.stringify(value)); return true; }
    catch (error) { return false; }
  }

  function defaultSettings() {
    return { providers: [], activeProviderId: '', activeModel: '', temperature: 0.7, maxTokens: 8192 };
  }

  function normalizeProvider(raw) {
    if (!raw || typeof raw !== 'object') return null;
    var id = String(raw.id || '').trim().toLowerCase();
    if (!/^[a-z0-9][a-z0-9_-]{0,39}$/.test(id)) return null;
    var protocol = PROTOCOLS.some(function (p) { return p.id === raw.protocol; })
      ? raw.protocol : 'openai-completions';
    var models = Array.isArray(raw.models)
      ? raw.models.map(function (m) { return String(m || '').trim(); }).filter(Boolean)
      : [];
    return {
      id: id,
      name: String(raw.name || id).slice(0, 60),
      baseURL: String(raw.baseURL || '').trim().replace(/\/+$/, ''),
      protocol: protocol,
      models: models,
      builtinId: raw.builtinId || '',
      apiMode: raw.apiMode === 'env' ? 'env' : 'key'
    };
  }

  function getSettings() {
    var settings = readJSON(SETTINGS_KEY, defaultSettings());
    if (!settings || typeof settings !== 'object') settings = defaultSettings();
    settings.providers = (settings.providers || []).map(normalizeProvider).filter(Boolean);
    settings.activeProviderId = String(settings.activeProviderId || '');
    settings.activeModel = String(settings.activeModel || '');
    settings.temperature = Number(settings.temperature);
    if (!isFinite(settings.temperature)) settings.temperature = 0.7;
    settings.maxTokens = Number(settings.maxTokens);
    if (!isFinite(settings.maxTokens) || settings.maxTokens < 128) settings.maxTokens = 8192;
    // 旧默认值 2048 会被思考型模型（如 deepseek-flash）全部耗在推理上导致正文为空，自动迁移。
    if (settings.maxTokens === 2048) settings.maxTokens = 8192;
    return settings;
  }

  function saveSettings(settings) {
    return writeJSON(SETTINGS_KEY, settings);
  }

  function getCredentials() {
    var creds = readJSON(CREDENTIALS_KEY, {});
    return creds && typeof creds === 'object' ? creds : {};
  }

  function getKey(providerId) {
    var creds = getCredentials();
    return typeof creds[providerId] === 'string' ? creds[providerId] : '';
  }

  function setKey(providerId, key) {
    var creds = getCredentials();
    if (key) creds[providerId] = String(key);
    else delete creds[providerId];
    return writeJSON(CREDENTIALS_KEY, creds);
  }

  // 只显示前 5 后 4 位，中间至少遮蔽 8 位；短密钥全部遮蔽。
  function maskKey(key) {
    var value = String(key || '');
    if (!value) return '';
    var hyphen = value.search(/[-_]/);
    var prefix = hyphen > 0 ? value.slice(0, hyphen + 1) : '';
    if (value.length <= 17) return '•'.repeat(Math.min(value.length, 12));
    var head = prefix + value.slice(prefix.length, prefix.length + (hyphen > 0 ? 4 : 5));
    var tail = value.slice(-4);
    var hidden = value.length - head.length - tail.length;
    if (hidden < 8) return '•'.repeat(Math.min(value.length, 12));
    return head + '•'.repeat(Math.min(hidden, 12)) + tail;
  }

  function getProvider(id) {
    return getSettings().providers.find(function (p) { return p.id === id; }) || null;
  }

  function getActiveProvider() {
    var settings = getSettings();
    return settings.providers.find(function (p) { return p.id === settings.activeProviderId; }) || null;
  }

  function isConfigured() {
    var provider = getActiveProvider();
    if (!provider) return false;
    if (!provider.models.length || !settingsHasModel()) return false;
    if (provider.apiMode === 'env') return true;
    return Boolean(getKey(provider.id));
  }

  function settingsHasModel() {
    var settings = getSettings();
    var provider = getActiveProvider();
    return Boolean(provider && settings.activeModel && provider.models.indexOf(settings.activeModel) !== -1);
  }

  // 从内置目录实例化一个 provider；同名存在时返回 null。
  function addBuiltin(builtinId) {
    var builtin = BUILTIN_PROVIDERS.find(function (p) { return p.id === builtinId; });
    if (!builtin) return null;
    var settings = getSettings();
    if (settings.providers.some(function (p) { return p.id === builtin.id; })) return null;
    var provider = normalizeProvider(builtin);
    settings.providers.push(provider);
    if (!settings.activeProviderId) {
      settings.activeProviderId = provider.id;
      settings.activeModel = provider.models[0] || '';
    }
    saveSettings(settings);
    return provider;
  }

  function addCustom(spec) {
    var provider = normalizeProvider(spec);
    if (!provider || !provider.baseURL || !provider.models.length) return null;
    var settings = getSettings();
    if (settings.providers.some(function (p) { return p.id === provider.id; })) return null;
    settings.providers.push(provider);
    if (!settings.activeProviderId) {
      settings.activeProviderId = provider.id;
      settings.activeModel = provider.models[0];
    }
    saveSettings(settings);
    return provider;
  }

  function updateProvider(id, patch) {
    var settings = getSettings();
    var index = settings.providers.findIndex(function (p) { return p.id === id; });
    if (index < 0) return null;
    var merged = Object.assign({}, settings.providers[index], patch || {});
    merged.id = id; // Provider ID 永久不可改
    var normalized = normalizeProvider(merged);
    if (!normalized) return null;
    settings.providers[index] = normalized;
    if (settings.activeProviderId === id && normalized.models.indexOf(settings.activeModel) === -1) {
      settings.activeModel = normalized.models[0] || '';
    }
    saveSettings(settings);
    return normalized;
  }

  function removeProvider(id) {
    var settings = getSettings();
    settings.providers = settings.providers.filter(function (p) { return p.id !== id; });
    if (settings.activeProviderId === id) {
      settings.activeProviderId = settings.providers.length ? settings.providers[0].id : '';
      settings.activeModel = settings.providers.length ? (settings.providers[0].models[0] || '') : '';
    }
    saveSettings(settings);
    setKey(id, '');
    return true;
  }

  function setActive(id, model) {
    var settings = getSettings();
    var provider = settings.providers.find(function (p) { return p.id === id; });
    if (!provider) return false;
    if (model && provider.models.indexOf(model) === -1) return false;
    settings.activeProviderId = id;
    settings.activeModel = model || provider.models[0] || '';
    saveSettings(settings);
    return true;
  }

  function setOptions(options) {
    var settings = getSettings();
    if (options && isFinite(Number(options.temperature))) settings.temperature = Math.max(0, Math.min(2, Number(options.temperature)));
    if (options && isFinite(Number(options.maxTokens))) settings.maxTokens = Math.max(128, Math.min(32768, Number(options.maxTokens)));
    saveSettings(settings);
    return settings;
  }

  global.LLMSettings = {
    PROTOCOLS: PROTOCOLS,
    BUILTIN_PROVIDERS: BUILTIN_PROVIDERS,
    getSettings: getSettings,
    saveSettings: saveSettings,
    getCredentials: getCredentials,
    getKey: getKey,
    setKey: setKey,
    maskKey: maskKey,
    getProvider: getProvider,
    getActiveProvider: getActiveProvider,
    isConfigured: isConfigured,
    addBuiltin: addBuiltin,
    addCustom: addCustom,
    updateProvider: updateProvider,
    removeProvider: removeProvider,
    setActive: setActive,
    setOptions: setOptions
  };
})(window);
