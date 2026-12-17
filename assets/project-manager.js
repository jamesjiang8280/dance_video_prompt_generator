/* MiniMax H3 Studio - project storage client.
 * Talks to the local server's /api/projects endpoints and serializes the full
 * 01–08 wizard state into a readable Markdown file. The Markdown always keeps
 * a machine-readable JSON block so loading restores every field exactly.
 */
(function (global) {
  'use strict';

  var API_BASE = 'api/projects';
  var STATE_BEGIN = '<!-- H3_STATE_JSON_BEGIN -->';
  var STATE_END = '<!-- H3_STATE_JSON_END -->';
  var LIBRARY_BEGIN = '<!-- H3_CUSTOM_LIBRARY_BEGIN -->';
  var LIBRARY_END = '<!-- H3_CUSTOM_LIBRARY_END -->';
  var NAME_RE = /^[A-Za-z0-9\u4e00-\u9fff_\- ]{1,60}$/;

  function jsonRequest(action, data) {
    var url = API_BASE + (action ? '/' + action : '');
    var options = {
      method: data == null ? 'GET' : 'POST',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json; charset=utf-8' }
    };
    if (data != null) options.body = JSON.stringify(data);
    if (typeof global.fetch !== 'function') {
      return Promise.reject(new Error('当前浏览器不支持本地项目服务请求'));
    }
    return global.fetch(url, options).then(function (response) {
      return response.json().catch(function () { return {}; }).then(function (body) {
        if (!response.ok || !body || body.ok === false) {
          throw new Error((body && body.error) || ('请求失败（HTTP ' + response.status + '）'));
        }
        return body;
      });
    }, function () {
      throw new Error('无法连接本地服务，请先运行启动脚本');
    });
  }

  function list() { return jsonRequest(''); }
  function create(name, content) { return jsonRequest('create', { name: name, content: content }); }
  function open(folder) { return jsonRequest('open', { folder: folder }); }
  function save(folder, content) { return jsonRequest('save', { folder: folder, content: content }); }
  function remove(folder) { return jsonRequest('delete', { folder: folder }); }

  function isOnline() {
    if (!global.ServiceMonitor || typeof global.ServiceMonitor.getState !== 'function') return false;
    return global.ServiceMonitor.getState().state === 'online';
  }

  function validName(name) {
    var value = String(name == null ? '' : name).trim();
    if (!value) return '请输入项目名称';
    if (!NAME_RE.test(value)) return '项目名称只能使用中英文、数字、空格、下划线和连字符（最多 60 字）';
    return '';
  }

  function cell(value) {
    return String(value == null ? '' : value).replace(/\|/g, '\\|').replace(/[\r\n]+/g, ' ');
  }

  function timeLabel() {
    var date = new Date();
    var pad = function (value) { return String(value).padStart(2, '0'); };
    return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate()) +
      ' ' + pad(date.getHours()) + ':' + pad(date.getMinutes()) + ':' + pad(date.getSeconds());
  }

  function buildMarkdown(projectName, state, options) {
    var config = options || {};
    var rows = Array.isArray(config.summary) ? config.summary : [];
    var table = rows.map(function (row) {
      return '| ' + cell(row[0]) + ' | ' + cell(row[1]) + ' |';
    }).join('\n');

    var markdown = [
      '# H3 项目配置 · ' + String(projectName || '未命名项目'),
      '',
      '> 由 H3 热舞分镜工坊生成，包含 01 目标 → 08 提示词的完整配置，可重新加载还原。',
      '',
      '- 项目名称：' + String(projectName || '未命名项目'),
      '- 保存时间：' + timeLabel(),
      '- 目标模型：MiniMax H3',
      '- 配置版本：' + (state && state.version ? state.version : 2),
      '',
      '## 配置速览',
      '',
      '| 步骤 | 当前配置 |',
      '| --- | --- |',
      table,
      '',
      '## 全量配置（机器读取，请勿手动修改）',
      '',
      STATE_BEGIN,
      JSON.stringify(state, null, 2),
      STATE_END,
      '',
      '## 自定义库（机器读取）',
      '',
      LIBRARY_BEGIN,
      JSON.stringify(config.customLibrary || {}, null, 2),
      LIBRARY_END,
      ''
    ];

    if (config.resultText) {
      markdown.push('## 08 提示词结果（留存）', '', '~~~~text', config.resultText, '~~~~', '');
    }
    return markdown.join('\n');
  }

  function extractJson(text, begin, end) {
    var start = text.indexOf(begin);
    if (start < 0) return null;
    var from = start + begin.length;
    var stop = text.indexOf(end, from);
    if (stop < 0) return null;
    var segment = text.slice(from, stop).trim();
    if (!segment) return null;
    try { return JSON.parse(segment); } catch (error) { return null; }
  }

  function parseMarkdown(text) {
    var raw = String(text == null ? '' : text).trim();
    if (!raw) throw new Error('配置文件为空');
    if (raw.charAt(0) === '{') {
      var direct = JSON.parse(raw);
      return { state: direct, customLibrary: null };
    }
    var state = extractJson(raw, STATE_BEGIN, STATE_END);
    if (!state || typeof state !== 'object' || Array.isArray(state)) {
      throw new Error('配置文件缺少可解析的全量配置');
    }
    return {
      state: state,
      customLibrary: extractJson(raw, LIBRARY_BEGIN, LIBRARY_END)
    };
  }

  var API = {
    API_BASE: API_BASE,
    STATE_BEGIN: STATE_BEGIN,
    STATE_END: STATE_END,
    LIBRARY_BEGIN: LIBRARY_BEGIN,
    LIBRARY_END: LIBRARY_END,
    NAME_RE: NAME_RE,
    list: list,
    create: create,
    open: open,
    save: save,
    remove: remove,
    isOnline: isOnline,
    validName: validName,
    buildMarkdown: buildMarkdown,
    parseMarkdown: parseMarkdown
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  global.ProjectManager = API;
})(typeof window !== 'undefined' ? window : globalThis);
