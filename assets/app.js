/* MiniMax H3 Hot Dance Storyboard Studio - UI controller
 * State is local-only. Reference images are previewed locally and only sent to
 * the configured model when the user explicitly clicks "recognize".
 */

(function () {
  'use strict';

  const DATA = window.HOT_DANCE_DATA;
  const ENGINE = window.PromptEngine;
  const STORAGE_KEY = 'h3-storyboard-studio-v2';
  const PROJECT_KEY = 'h3-active-project-v1';
  const BPM_OPTIONS = [70, 80, 85, 90, 100, 105, 110, 115, 120, 125, 130];

  const NEED_LABEL = { close: '特写', waist: '半身', knee: '膝上', full: '全身' };

  const REGION_SWATCH = {
    head: 'linear-gradient(135deg,#ffc1cc,#7b2e4b)',
    shoulder: 'linear-gradient(135deg,#ffb08b,#75352f)',
    torso: 'linear-gradient(135deg,#ff8fae,#452444)',
    hip: 'linear-gradient(135deg,#d58cff,#4d245a)',
    arm: 'linear-gradient(135deg,#ffd38a,#7a4d2e)',
    leg: 'linear-gradient(135deg,#8edbd1,#275b5e)',
    full: 'linear-gradient(135deg,#ff5b7f,#643140)',
    seated: 'linear-gradient(135deg,#c69b6d,#4a2f2d)'
  };

  const CUSTOM_CARD = {
    id: 'custom',
    name: '自定义',
    nameEn: 'Custom',
    swatch: 'linear-gradient(135deg,#5d476b,#1b1622)',
    color: '#4c3a56'
  };

  const LOOK_CUSTOM_FIELDS = [
    { name: 'outfit', idKey: 'outfitId', textKey: 'outfitCustom', dataKey: 'outfits', label: '服装', gridId: 'outfitGrid', boxId: 'outfitCustomBox', inputId: 'outfitCustomInput', matchRef: true },
    { name: 'hair', idKey: 'hairId', textKey: 'hairCustom', dataKey: 'hairstyles', label: '发型', gridId: 'hairGrid', boxId: 'hairCustomBox', inputId: 'hairCustomInput', matchRef: true },
    { name: 'makeup', idKey: 'makeupId', textKey: 'makeupCustom', dataKey: 'makeups', label: '妆容', gridId: 'makeupGrid', boxId: 'makeupCustomBox', inputId: 'makeupCustomInput', matchRef: true },
    { name: 'scene', idKey: 'sceneId', textKey: 'sceneCustom', dataKey: 'scenes', label: '场景', gridId: 'sceneGrid', boxId: 'sceneCustomBox', inputId: 'sceneCustomInput', matchRef: true },
    { name: 'lighting', idKey: 'lightingId', textKey: 'lightingCustom', dataKey: 'lightings', label: '灯光', gridId: 'lightingGrid', boxId: 'lightingCustomBox', inputId: 'lightingCustomInput', matchRef: true },
    { name: 'color', idKey: 'colorId', textKey: 'colorCustom', dataKey: 'colors', label: '色调', gridId: 'colorGrid', boxId: 'colorCustomBox', inputId: 'colorCustomInput', matchRef: true }
  ];
  const BODY_PARAMS = DATA.bodyParams || [];
  function bodyParamKey(paramId) {
    const id = String(paramId || '');
    return 'body' + id.charAt(0).toUpperCase() + id.slice(1) + 'Id';
  }

  const CAMERA_CUSTOM_FIELDS = [
    { name: 'angle', idKey: 'angleId', textKey: 'angleCustom', dataKey: 'angles', label: '机位角度', gridId: 'angleGrid', boxId: 'angleCustomBox', inputId: 'angleCustomInput' },
    { name: 'camera', idKey: 'cameraId', textKey: 'cameraCustom', dataKey: 'cameras', label: '主运镜', gridId: 'cameraGrid', boxId: 'cameraCustomBox', inputId: 'cameraCustomInput' },
    { name: 'lens', idKey: 'lensId', textKey: 'lensCustom', dataKey: 'lenses', label: '焦段', gridId: '', boxId: 'lensCustomBox', inputId: 'lensCustomInput' }
  ];

  const CUSTOM_FIELDS = LOOK_CUSTOM_FIELDS.concat(CAMERA_CUSTOM_FIELDS);
  const CUSTOM_FIELD_BY_NAME = {};
  CUSTOM_FIELDS.forEach(function (field) { CUSTOM_FIELD_BY_NAME[field.name] = field; });

  const STEPS = [
    {
      short: '目标', kicker: 'STEP 01 / TARGET',
      title: '先把 H3 镜头目标定下来',
      desc: '只生成 MiniMax H3 视频：时长、画幅和参考图关系。所有选项均可自由选择，不受参考模式限制。',
      footer: '目标确定后，后续步骤的所有选项都可以自由选择。'
    },
    {
      short: '气质', kicker: 'STEP 02 / MOOD',
      title: '选一个舞种和她的气场',
      desc: '舞种决定推荐动作、BPM 和音乐；辣度只改变语气、眼神与镜头张力，不改变成年边界。',
      footer: '切换舞种会更新推荐动作；BPM 默认跟随舞种。'
    },
    {
      short: '造型', kicker: 'STEP 03 / LOOK',
      title: '从造型库挑一套完整 look',
      desc: '服装、发型、妆容各选一个，也可选「自定义」或「与参考图一致」；身材可配置身型、手臂、胸部、腰部、胯部、臀部与腿长。AI 识别后会预选「自定义」并自动填好识别到的造型描述。',
      footer: '「与参考图一致」会在提示词中写明该项与参考图保持一致；其余选择直接写入提示词。'
    },
    {
      short: '舞台', kicker: 'STEP 04 / SET',
      title: '搭建场景、灯光和色调',
      desc: '场景、灯光和色调各选一个，也可选「自定义」或「与参考图一致」；选「与参考图一致」时提示词会写明周围环境与参考图一致。AI 识别后会预选「自定义」并自动填好识别到的描述。',
      footer: '一次生成只保留一个场景、一个主光方向；自定义文本与「与参考图一致」都会直接写入 H3 提示词。'
    },
    {
      short: '镜头', kicker: 'STEP 05 / CAMERA',
      title: '定下主景别与主运镜',
      desc: '主景别、机位角度、主运镜与焦段全部可自由选择；分镜步骤会在此基础上安排每一镜的景别与运镜。',
      footer: '所有景别与运镜都可搭配，选择结果直接写入提示词。'
    },
    {
      short: '分镜',
      kicker: 'STEP 06 / STORYBOARD',
      title: '先拆好分镜时间线',
      desc: '选结构和镜头数，再逐镜调整景别、运镜、站位与交接。镜头数决定下一步动作库的可选上限：每镜 1–2 个动作，最多 镜头数 × 2 个。',
      footer: '每次切镜都要带来新主体、新空间或新状态；下一步按镜头数上限选动作。'
    },
    {
      short: '动作',
      kicker: 'STEP 07 / MOTION',
      title: '按分镜上限选动作',
      desc: '选导演模板或自由组合动作：可选数量按分镜镜头数设置（每镜 1–2 个动作，最多 镜头数 × 2 个）。导演模板只设置动作风格（舞种、BPM 与动作链），不改视频时长。',
      footer: '每个镜头安排 1–2 个动作；视频时长沿用步骤 01 的选择。'
    },
    {
      short: '提示词', kicker: 'STEP 08 / PROMPT',
      title: 'H3 提示词已经写好了',
      desc: '英文版按 H3 三字段或 Ref2VA 六段字段输出；中文版是便于审阅的分镜稿。',
      footer: '提示词只描述成年女性，不生成图片或视频。'
    }
  ];

  let state = loadState();
  let currentStep = 0;
  let toastTimer = null;
  let lastResult = null;
  let lastServiceState = '';
  let pendingRefSlot = null;
  let activeProject = loadActiveProject();
  let projectModalMode = '';
  const refImages = {
    first: null,
    last: null,
    character: null
  };

  const $ = function (id) { return document.getElementById(id); };

  /* ---------------------- LLM conversation trace -------------------- */

  let traceRefreshQueued = false;
  let traceTicker = null;

  function syncTraceTicker() {
    const running = Boolean(window.LLMTrace && window.LLMTrace.hasRunning());
    if (running && !traceTicker) {
      traceTicker = window.setInterval(function () {
        if (!window.LLMTrace || !window.LLMTrace.hasRunning()) {
          window.clearInterval(traceTicker);
          traceTicker = null;
          return;
        }
        window.LLMTrace.refreshTimers(document);
      }, 300);
    } else if (!running && traceTicker) {
      window.clearInterval(traceTicker);
      traceTicker = null;
    }
  }

  function refreshLlmTraces() {
    if (!window.LLMTrace) return;
    document.querySelectorAll('[data-llm-trace]').forEach(function (slot) {
      const channel = slot.getAttribute('data-llm-trace');
      const html = window.LLMTrace.html(channel);
      if (!html) {
        if (slot.innerHTML) slot.innerHTML = '';
        slot.hidden = true;
        return;
      }
      slot.hidden = false;
      slot.innerHTML = html;
      slot.querySelectorAll('.llm-round.is-running .llm-reply-text').forEach(function (pre) {
        pre.scrollTop = pre.scrollHeight;
      });
    });
    syncTraceTicker();
  }

  function revealTraceSlot(id) {
    window.setTimeout(function () {
      const slot = $(id);
      if (slot && !slot.hidden && slot.scrollIntoView) {
        slot.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    }, 160);
  }

  function queueTraceRefresh() {
    if (traceRefreshQueued) return;
    traceRefreshQueued = true;
    window.requestAnimationFrame(function () {
      traceRefreshQueued = false;
      refreshLlmTraces();
    });
  }

  function clone(value) { return JSON.parse(JSON.stringify(value)); }

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function showToast(message) {
    const toast = $('toast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('is-visible');
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { toast.classList.remove('is-visible'); }, 2300);
  }

  const SERVICE_LABELS = {
    checking: '检查本地服务…',
    online: '本地服务在线',
    offline: '服务中断',
    file: '本地文件模式'
  };

  function renderServiceStatus(info) {
    const status = info || { state: 'checking', reason: '', origin: '' };
    const st = SERVICE_LABELS[status.state] ? status.state : 'checking';
    const pill = $('serviceStatus');
    const label = $('serviceStatusText');
    const banner = $('serviceBanner');
    const bannerText = $('serviceBannerText');
    if (pill) {
      pill.setAttribute('data-state', st);
      if (st === 'online') {
        pill.title = '本地服务运行中' + (status.origin ? ' · ' + status.origin : '') + '（自动检测中）';
      } else if (st === 'offline') {
        pill.title = '无法连接本地服务' + (status.reason ? '：' + status.reason : '');
      } else if (st === 'file') {
        pill.title = '当前直接打开 index.html（file://），未使用本地服务';
      } else {
        pill.title = '正在检测本地服务连接状态…';
      }
    }
    if (label) label.textContent = SERVICE_LABELS[st];
    document.documentElement.setAttribute('data-service-state', st);
    if (banner) banner.hidden = st !== 'offline';
    if (bannerText && st === 'offline') {
      const reasonText = status.reason && status.reason !== '无法连接' ? '：' + status.reason : '';
      bannerText.textContent = '无法连接本地服务' + (status.origin ? '（' + status.origin + '）' : '') +
        reasonText +
        '。命令行窗口已关闭或本地服务端口已停止监听；当前页面仍可继续编辑，但刷新或重新打开前请先重新运行启动脚本（端口 16678）。';
    }
  }

  function handleServiceChange(info) {
    const prev = lastServiceState;
    const next = info ? info.state : '';
    lastServiceState = next;
    renderServiceStatus(info);
    if (prev === 'offline' && next === 'online') showToast('本地服务已恢复');
    else if (prev && prev !== 'offline' && next === 'offline') showToast('服务中断：本地服务已停止');
  }

  function saveState() {
    try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (error) { /* storage may be unavailable */ }
  }

  function loadState() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) return ENGINE.normalizeState(JSON.parse(raw));
    } catch (error) { /* ignore corrupt localStorage */ }
    return ENGINE.makeDefaultState();
  }

  /* ------------------------ projects ---------------------------- */

  function loadActiveProject() {
    try {
      const raw = window.localStorage.getItem(PROJECT_KEY);
      const value = raw ? JSON.parse(raw) : null;
      if (value && value.folder) {
        return { folder: String(value.folder), configFile: String(value.configFile || '') };
      }
    } catch (error) { /* ignore corrupt localStorage */ }
    return null;
  }

  function setActiveProject(folder, configFile) {
    activeProject = folder ? { folder: String(folder), configFile: String(configFile || '') } : null;
    try { window.localStorage.setItem(PROJECT_KEY, JSON.stringify(activeProject || {})); } catch (error) { /* ignore */ }
    renderActiveProject();
  }

  function renderActiveProject() {
    const folder = activeProject ? activeProject.folder : '';
    const railName = $('railProjectName');
    const railFile = $('railProjectFile');
    const badge = $('activeProjectBadge');
    if (railName) railName.textContent = folder || '未选择项目';
    if (railFile) railFile.textContent = folder
      ? (activeProject.configFile ? '配置：' + activeProject.configFile : '尚未保存配置')
      : '先新建或打开项目';
    if (badge) {
      badge.hidden = !folder;
      badge.textContent = folder ? '项目 · ' + folder : '';
    }
  }

  function requireProjectService() {
    const PM = window.ProjectManager;
    if (!PM) { showToast('项目管理模块未加载'); return false; }
    if (!PM.isOnline()) {
      showToast('项目操作需要本地服务在线，请先运行启动脚本');
      return false;
    }
    return true;
  }

  function nameOf(lookup, id) {
    const item = lookup(id);
    return item && item.name ? item.name : String(id || '');
  }

  function projectSummaryRows() {
    const s = ENGINE.normalizeState(state);
    const refMode = ENGINE.getRefMode(s.refMode);
    const heat = ENGINE.getHeat(s.heat);
    const genre = ENGINE.getGenre(s.genreId);
    const expression = (DATA.expressions || []).find(function (item) { return item.id === s.expressionId; });
    const body = ENGINE.describeBody(s);
    const template = ENGINE.getStoryboardTemplate(s.storyboard.templateId);
    const shots = (s.storyboard.shots || []).map(function (shot, index) {
      return '第 ' + (index + 1) + ' 镜：' + nameOf(ENGINE.getFraming, shot.framing) +
        ' / ' + nameOf(ENGINE.getCamera, shot.cameraId) + ' / ' + nameOf(ENGINE.getMove, shot.moveId);
    }).join('；');
    const moves = (s.moves || []).map(function (id) { return nameOf(ENGINE.getMove, id); }).join(' → ');
    const preset = (DATA.presets || []).find(function (item) {
      return Array.isArray(item.moves) && item.moves.length && item.moves[0] === (s.moves || [])[0];
    });
    return [
      ['01 目标', s.duration + ' 秒 · ' + s.aspect + ' · ' + (refMode ? refMode.name : '无参考') +
        ' · 参考帧 ' + nameOf(ENGINE.getFraming, s.refFraming) + ' / ' + nameOf(ENGINE.getRefPosture, s.refPosture) +
        ' · 环境声 ' + (s.includeAudio ? '开启' : '关闭') + ' · 参考图 ' + ((s.multiRefs || []).length) + ' 张'],
      ['02 气质', (genre ? genre.name : s.genreId) + ' · ' + (heat ? heat.name : s.heat) +
        ' · ' + (expression ? expression.name : s.expressionId) + ' · ' + s.bpm + ' BPM'],
      ['03 造型', nameOf(ENGINE.getOutfit, s.outfitId) + ' / ' + nameOf(ENGINE.getHair, s.hairId) +
        ' / ' + nameOf(ENGINE.getMakeup, s.makeupId) + (body.summary ? ' · ' + body.summary : '')],
      ['04 舞台', nameOf(ENGINE.getScene, s.sceneId) + ' / ' + nameOf(ENGINE.getLighting, s.lightingId) +
        ' / ' + nameOf(ENGINE.getColor, s.colorId)],
      ['05 镜头', nameOf(ENGINE.getFraming, ENGINE.getEffectiveFraming(s)) +
        ' · ' + nameOf(ENGINE.getAngle, ENGINE.getEffectiveAngle(s)) +
        ' · ' + nameOf(ENGINE.getCamera, ENGINE.getEffectiveCamera(s)) +
        ' · ' + nameOf(ENGINE.getLens, ENGINE.getEffectiveLens(s))],
      ['06 分镜', s.storyboard.shotCount + ' 镜 · ' + (template ? template.name : '') + (shots ? ' · ' + shots : '')],
      ['07 动作', moves + ' · ' + nameOf(ENGINE.getStartPose, s.startPoseId) +
        ' · 结尾定格 ' + (s.finalHold ? '开' : '关') + (preset ? ' · 模板 ' + preset.name : '')],
      ['08 提示词', '按以上配置重新生成 · ' + s.storyboard.shotCount + ' 段时间线 · ' + (s.aspect)]
    ];
  }

  function projectResultText() {
    const result = currentStep === STEPS.length - 1 && lastResult ? lastResult : ENGINE.generate(state);
    if (!result) return '';
    let text = 'English · H3\n' + (result.en && result.en.text ? result.en.text : '') +
      '\n\n中文分镜稿\n' + (result.zh && result.zh.text ? result.zh.text : '');
    if (aiResultText) text += '\n\nAI 优化版\n' + aiResultText;
    return text;
  }

  function buildProjectMarkdown(projectName) {
    const PM = window.ProjectManager;
    state = ENGINE.normalizeState(state);
    return PM.buildMarkdown(projectName, state, {
      summary: projectSummaryRows(),
      customLibrary: window.CustomLibrary && window.CustomLibrary.snapshot ? window.CustomLibrary.snapshot() : null,
      resultText: projectResultText()
    });
  }

  function projectModalError(message) {
    const box = $('projectModalError');
    if (!box) return;
    box.hidden = !message;
    box.textContent = message || '';
  }

  function openProjectModal(mode) {
    if (!requireProjectService()) return;
    projectModalMode = mode;
    $('projectModal').hidden = false;
    document.body.style.overflow = 'hidden';
    renderProjectModal(mode);
  }

  function closeProjectModal() {
    $('projectModal').hidden = true;
    projectModalMode = '';
    document.body.style.overflow = '';
  }

  function renderProjectModal(mode) {
    const config = {
      new: {
        title: '新建项目',
        sub: '项目会以文件夹形式保存到应用根目录的 Proj 文件夹，并写入当前 01–08 步完整配置。',
        foot: '项目名称用于文件夹名和配置文件名，创建后请避免手动改名。'
      },
      open: {
        title: '打开项目',
        sub: '选择 Proj 文件夹中的一个项目，加载其 *-config.md 配置；参考图需要重新选择。',
        foot: '标注「缺少配置」的文件夹没有可用的 *-config.md，不能直接加载。'
      },
      delete: {
        title: '删除项目',
        sub: '删除 Proj 文件夹中选中的项目文件夹及其中的全部配置文件。',
        foot: '删除不可恢复；如需保留，请先复制该文件夹。'
      }
    }[mode] || { title: '项目管理', sub: '', foot: '' };
    $('projectModalTitle').textContent = config.title;
    $('projectModalSub').textContent = config.sub;
    $('projectModalFoot').textContent = config.foot;
    projectModalError('');

    if (mode === 'new') {
      $('projectModalBody').innerHTML =
        '<div class="project-new">' +
        '<label class="setting-field"><span>项目名称</span>' +
        '<input class="txt-input" id="projectNameInput" type="text" maxlength="60" autocomplete="off" placeholder="例如：霓虹舞台 · 八镜版">' +
        '<small>支持中英文、数字、空格、下划线和连字符；同名项目不能重复创建。</small></label>' +
        '<p class="field-note">创建时会把当前页面所有选择写入 <code>项目名-时间戳-config.md</code>。</p>' +
        '<p class="project-error" id="projectModalError" hidden></p>' +
        '<div class="project-modal-actions"><button class="btn btn-primary btn-small" type="button" data-project-action="create">创建并保存</button></div>' +
        '</div>';
      const input = $('projectNameInput');
      if (input) input.focus();
      return;
    }

    $('projectModalBody').innerHTML = '<p class="project-loading">正在读取 Proj 文件夹…</p>';
    window.ProjectManager.list().then(function (data) {
      if (projectModalMode !== mode) return;
      renderProjectList(data.projects || [], mode);
    }, function (error) {
      if (projectModalMode !== mode) return;
      $('projectModalBody').innerHTML = '<p class="project-error">' + esc(error.message || String(error)) + '</p>';
    });
  }

  function renderProjectList(projects, mode) {
    const isDelete = mode === 'delete';
    const body = $('projectModalBody');
    if (!projects.length) {
      body.innerHTML = '<div class="project-empty"><strong>Proj 文件夹里还没有项目</strong>' +
        '<span>请先在左侧点击「新建项目」。</span></div>' +
        '<p class="project-error" id="projectModalError" hidden></p>';
      return;
    }
    body.innerHTML = '<div class="project-list">' + projects.map(function (project) {
      const active = activeProject && activeProject.folder === project.folder;
      const ready = Boolean(project.hasConfig);
      return '<div class="project-item' + (active ? ' is-active' : '') + '">' +
        '<div class="project-item-main"><strong>' + esc(project.name) + '</strong>' +
        '<small>' + esc(project.configFile || config0(project)) + ' · 更新 ' + esc(project.modifiedAt) + '</small></div>' +
        '<span class="project-badge' + (ready ? '' : ' is-warning') + '">' + (ready ? '已配置' : '缺少配置') + '</span>' +
        '<button class="btn btn-small ' + (isDelete ? 'btn-danger' : 'btn-primary') + '" type="button" ' +
        'data-project-action="' + (isDelete ? 'delete' : 'load') + '" data-folder="' + esc(project.folder) + '"' +
        (ready || isDelete ? '' : ' disabled title="缺少配置文件，无法加载"') + '>' +
        (isDelete ? '删除' : '加载') + '</button></div>';
    }).join('') + '</div><p class="project-error" id="projectModalError" hidden></p>';
  }

  function config0(project) {
    return project && project.configFile ? project.configFile : '无配置文件';
  }

  async function createProjectFromModal() {
    const PM = window.ProjectManager;
    const input = $('projectNameInput');
    const name = input ? input.value.trim() : '';
    const invalid = PM.validName(name);
    if (invalid) { projectModalError(invalid); if (input) input.focus(); return; }
    const button = $('projectModalBody').querySelector('[data-project-action="create"]');
    if (button) button.disabled = true;
    projectModalError('正在创建项目…');
    try {
      const response = await PM.create(name, buildProjectMarkdown(name));
      setActiveProject(response.project.name, response.project.configFile);
      closeProjectModal();
      showToast('项目已创建：' + response.project.name);
    } catch (error) {
      projectModalError(error.message || String(error));
      if (button) button.disabled = false;
    }
  }

  async function loadProject(folder) {
    const PM = window.ProjectManager;
    try {
      const response = await PM.open(folder);
      const parsed = PM.parseMarkdown(response.content);
      state = ENGINE.normalizeState(parsed.state);
      if (parsed.customLibrary && window.CustomLibrary && window.CustomLibrary.restore) {
        window.CustomLibrary.restore(parsed.customLibrary);
      }
      clearAllReferenceImages();
      aiResultText = '';
      aiInlineError = '';
      if (window.LLMTrace) {
        window.LLMTrace.clear('recognition');
        window.LLMTrace.clear('optimize');
      }
      setActiveProject(folder, response.project ? response.project.configFile : '');
      currentStep = 0;
      saveState();
      render();
      updateHash();
      centerActiveStep('auto');
      closeProjectModal();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      showToast('已加载项目：' + folder + '（参考图需重新选择）');
    } catch (error) {
      projectModalError(error.message || String(error));
    }
  }

  async function deleteProject(folder) {
    if (!window.confirm('确定删除项目「' + folder + '」及其文件夹？此操作不可恢复。')) return;
    try {
      await window.ProjectManager.remove(folder);
      if (activeProject && activeProject.folder === folder) setActiveProject(null);
      renderProjectModal('delete');
      showToast('项目已删除：' + folder);
    } catch (error) {
      projectModalError(error.message || String(error));
    }
  }

  async function saveCurrentProject() {
    const PM = window.ProjectManager;
    if (!requireProjectService()) return;
    if (!activeProject) {
      openProjectModal('new');
      showToast('请先新建一个项目，再保存配置');
      return;
    }
    const button = $('saveProjectBtn');
    if (button) button.disabled = true;
    try {
      const response = await PM.save(activeProject.folder, buildProjectMarkdown(activeProject.folder));
      setActiveProject(activeProject.folder, response.project ? response.project.configFile : '');
      showToast('已保存：' + (response.project ? response.project.configFile : '项目配置'));
    } catch (error) {
      showToast('保存失败：' + (error.message || String(error)));
    } finally {
      if (button) button.disabled = false;
    }
  }

  function bindProjectEvents() {
    const newBtn = $('newProjectBtn');
    const openBtn = $('openProjectBtn');
    const deleteBtn = $('deleteProjectBtn');
    if (newBtn) newBtn.addEventListener('click', function () { openProjectModal('new'); });
    if (openBtn) openBtn.addEventListener('click', function () { openProjectModal('open'); });
    if (deleteBtn) deleteBtn.addEventListener('click', function () { openProjectModal('delete'); });
    const saveBtn = $('saveProjectBtn');
    if (saveBtn) saveBtn.addEventListener('click', saveCurrentProject);

    const closeProjectModalBtn = $('closeProjectModal');
    if (closeProjectModalBtn) closeProjectModalBtn.addEventListener('click', closeProjectModal);
    const doneBtn = $('doneProjectModal');
    if (doneBtn) doneBtn.addEventListener('click', closeProjectModal);
    const overlay = $('projectModal');
    if (overlay) overlay.addEventListener('click', function (event) {
      if (event.target === overlay) closeProjectModal();
    });

    const body = $('projectModalBody');
    if (body) {
      body.addEventListener('click', function (event) {
        const button = event.target.closest('[data-project-action]');
        if (!button || button.disabled) return;
        const action = button.getAttribute('data-project-action');
        const folder = button.getAttribute('data-folder');
        if (action === 'create') createProjectFromModal();
        else if (action === 'load' && folder) loadProject(folder);
        else if (action === 'delete' && folder) deleteProject(folder);
      });
      body.addEventListener('keydown', function (event) {
        if (event.key !== 'Enter' || event.target.id !== 'projectNameInput') return;
        event.preventDefault();
        createProjectFromModal();
      });
    }
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && $('projectModal') && !$('projectModal').hidden) closeProjectModal();
    });
  }

  function sync(options) {
    state = ENGINE.normalizeState(state);
    render();
    saveState();
    if (options && options.toast) showToast(options.toast);
  }

  function centerActiveStep(behavior) {
    const nav = $('stepper');
    if (!nav) return;
    const active = nav.querySelector('.step-tab.is-current');
    if (!active) return;
    const navRect = nav.getBoundingClientRect();
    const tabRect = active.getBoundingClientRect();
    if (tabRect.left < navRect.left + 8 || tabRect.right > navRect.right - 8) {
      const target = nav.scrollLeft + (tabRect.left - navRect.left) - (nav.clientWidth - tabRect.width) / 2;
      nav.scrollTo({ left: Math.max(0, target), behavior: behavior || 'smooth' });
    }
  }

  function setStep(index, options) {
    const next = Math.max(0, Math.min(STEPS.length - 1, index));
    const changed = next !== currentStep;
    currentStep = next;
    render();
    updateHash();
    if (changed) centerActiveStep('smooth');
    if (changed && options && options.scroll && window.scrollY > 80) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  function parseHash() {
    const match = window.location.hash.match(/step=(\d+)/);
    if (!match) return null;
    const n = Number(match[1]);
    return n >= 1 && n <= STEPS.length ? n - 1 : null;
  }

  function updateHash() {
    try { window.history.replaceState(null, '', '#step=' + (currentStep + 1)); } catch (error) { /* noop */ }
  }

  /* ---------------------- generic renderers ----------------------- */

  function renderChoiceGrid(el, items, options) {
    if (!el) return;
    if (!items.length) {
      el.innerHTML = '<p class="field-note">当前没有可用选项。</p>';
      return;
    }
    el.innerHTML = items.map(function (item) {
      const id = String(item.id);
      const selected = options.isSelected(item);
      const status = options.getStatus ? options.getStatus(item) : { ok: true, reason: '' };
      const badges = options.getBadges ? options.getBadges(item, selected) : [];
      if (!status.ok && status.reason) badges.push({ text: status.reason, className: 'tag-warn' });
      const subtitle = options.getSub ? options.getSub(item) : (item.nameEn || '');
      const description = options.getDesc ? options.getDesc(item) : (item.desc || '');
      const swatch = options.getSwatch ? options.getSwatch(item) : '';
      return '<button type="button" class="choice-card ' + (selected ? 'is-selected ' : '') +
        (status.ok ? '' : 'is-disabled ') + '" data-id="' + esc(id) + '" ' +
        (status.ok ? '' : 'disabled ') + 'title="' + esc(status.ok ? (subtitle || item.name) : status.reason) +
        '" aria-pressed="' + (selected ? 'true' : 'false') + '">' +
        '<span class="card-top">' +
          (swatch ? '<span class="swatch" style="--swatch:' + esc(swatch) + '"></span>' : '') +
          '<span class="card-copy"><span class="card-title">' + esc(item.name || id) + '</span>' +
          (subtitle ? '<span class="card-sub">' + esc(subtitle) + '</span>' : '') + '</span>' +
        '</span>' +
        (description ? '<span class="card-desc">' + esc(description) + '</span>' : '') +
        (badges.length ? '<span class="card-tags">' + badges.map(function (badge) {
          if (typeof badge === 'string') return '<span class="tag">' + esc(badge) + '</span>';
          return '<span class="tag ' + esc(badge.className || '') + '">' + esc(badge.text) + '</span>';
        }).join('') + '</span>' : '') +
      '</button>';
    }).join('');
    el.querySelectorAll('.choice-card').forEach(function (button) {
      button.addEventListener('click', function () {
        if (!button.disabled) options.onSelect(button.getAttribute('data-id'));
      });
    });
  }

  function shortText(text, max) {
    const value = String(text == null ? '' : text);
    return value.length > max ? value.slice(0, max) + '…' : value;
  }

  function renderCustomSavedList(field, box, locked) {
    const listEl = box.querySelector('.custom-saved-list');
    if (!listEl) return;
    const entries = window.CustomLibrary ? window.CustomLibrary.list(field.name) : [];
    listEl.hidden = entries.length === 0;
    if (!entries.length) { listEl.innerHTML = ''; return; }
    const current = state[field.textKey] || '';
    listEl.innerHTML = '<span class="custom-saved-label">已保存</span>' + entries.map(function (entry) {
      const isCurrent = state[field.idKey] === 'custom' && entry.text === current;
      const disabledAttr = '';
      return '<span class="custom-saved-chip' + (isCurrent ? ' is-current' : '') + '">' +
        '<button class="custom-saved-apply" type="button" data-custom-apply="' + esc(field.name) +
          '" data-custom-id="' + esc(entry.id) + '" title="' + esc(entry.text) + '"' + disabledAttr + '>' +
          esc(shortText(entry.text, 28)) + '</button>' +
        '<button class="custom-saved-remove" type="button" data-custom-remove="' + esc(field.name) +
          '" data-custom-id="' + esc(entry.id) + '" aria-label="从自定义库移除" title="从自定义库移除"' + disabledAttr + '>×</button>' +
        '</span>';
    }).join('');
  }

  function renderCustomEntry(field, locked) {
    const box = $(field.boxId);
    const input = $(field.inputId);
    if (!box || !input) return;
    const active = state[field.idKey] === 'custom';
    box.hidden = !active;
    input.disabled = false;
    if (document.activeElement !== input) input.value = state[field.textKey] || '';
    const saveBtn = box.querySelector('[data-custom-save]');
    if (saveBtn) saveBtn.disabled = false;
    renderCustomSavedList(field, box, false);
  }

  function renderCustomizableGrid(field, locked, options) {
    const opts = options || {};
    const card = Object.assign({}, CUSTOM_CARD, {
      desc: '自己描述' + field.label + '；AI 识别后会预选此项并填好文本'
    });
    const items = [];
    if (field.matchRef) {
      items.push({
        id: ENGINE.MATCH_REF_ID,
        name: '与参考图一致',
        nameEn: 'Match reference',
        desc: '提示词写明' + field.label + '与参考图保持一致（无参考图时按 <Picture 1> 引用）',
        color: '#2c4a5e',
        swatch: 'linear-gradient(135deg,#9bdcff,#24506b)'
      });
    }
    (DATA[field.dataKey] || []).forEach(function (item) { items.push(item); });
    items.push(card);
    renderChoiceGrid($(field.gridId), items, {
      isSelected: function (item) { return item.id === state[field.idKey]; },
      onSelect: opts.onSelect || function (id) { setSimple(field.idKey, id); },
      getStatus: function (item) {
        if (opts.getStatus) return opts.getStatus(item);
        return { ok: true, reason: '' };
      },
      getSwatch: function (item) { return item.swatch; }
    });
    renderCustomEntry(field, false);
  }

  function renderPills(el, items, selectedValue, onSelect) {
    if (!el) return;
    el.innerHTML = items.map(function (item) {
      const selected = String(item.value) === String(selectedValue);
      return '<button type="button" class="pill ' + (selected ? 'is-selected' : '') +
        '" data-value="' + esc(item.value) + '" aria-pressed="' + (selected ? 'true' : 'false') + '">' +
        esc(item.label) + '</button>';
    }).join('');
    el.querySelectorAll('.pill').forEach(function (button) {
      button.addEventListener('click', function () { onSelect(button.getAttribute('data-value')); });
    });
  }

  function populateSelect(select, options, value) {
    if (!select) return;
    select.innerHTML = options.map(function (option) {
      return '<option value="' + esc(option.value) + '">' + esc(option.label) + '</option>';
    }).join('');
    select.value = String(value);
    if (select.value !== String(value) && options.length) select.value = String(options[0].value);
  }

  function buildStepper() {
    const stepper = $('stepper');
    if (!stepper) return;
    stepper.innerHTML = STEPS.map(function (step, index) {
      return '<button type="button" class="step-tab" data-step="' + index + '">' +
        '<span class="step-number">' + String(index + 1).padStart(2, '0') + '</span>' +
        '<span class="step-label">' + esc(step.short) + '</span></button>';
    }).join('');
  }

  /* ---------------------- state actions --------------------------- */

  function movesMatchGenre(current, genre) {
    if (!genre) return false;
    const test = Object.assign({}, current, { genreId: genre.id, moves: (genre.moves || []).slice() });
    const recommended = ENGINE.getEffectiveMoves(test).map(function (move) { return move.id; }).sort();
    const selected = (current.moves || []).slice().sort();
    return recommended.length === selected.length && recommended.every(function (id, index) { return id === selected[index]; });
  }

  function setGenre(id) {
    const oldGenre = ENGINE.getGenre(state.genreId);
    const newGenre = ENGINE.getGenre(id);
    if (!newGenre || (oldGenre && oldGenre.id === newGenre.id)) return;
    const maxMoves = ENGINE.maxMovesForShots(state.storyboard.shotCount);
    const updateMoves = newGenre.id === 'chair' || movesMatchGenre(state, oldGenre);
    const updateBpm = newGenre.id === 'chair' || (oldGenre && Number(state.bpm) === Number(oldGenre.bpm));
    state.genreId = newGenre.id;
    if (updateMoves) state.moves = (newGenre.moves || []).slice(0, maxMoves);
    if (updateBpm) state.bpm = newGenre.bpm;
    if (updateMoves) ENGINE.syncMovesToStoryboard(state);
    if (newGenre.id === 'chair') {
      if (ENGINE.usesStartPose(state)) state.startPoseId = 'chair';
      state.framing = 'full';
    } else if (state.startPoseId === 'chair') {
      state.startPoseId = 'front';
    }
    sync({ toast: '已切换舞种：' + newGenre.name });
  }

  function setRefMode(id) {
    state.refMode = id;
    sync();
  }

  function setRefFraming(id) {
    state.refFraming = id;
    sync();
  }

  function setMove(id) {
    const move = ENGINE.getMove(id);
    if (!move) return;
    const maxMoves = ENGINE.maxMovesForShots(state.storyboard.shotCount);
    const selected = state.moves.indexOf(id) !== -1;
    if (selected) {
      state.moves = state.moves.filter(function (item) { return item !== id; });
    } else {
      if (state.moves.length >= maxMoves) {
        showToast('当前 ' + state.storyboard.shotCount + ' 镜最多选 ' + maxMoves + ' 个动作（每镜 1–2 个），请先取消一个');
        return;
      }
      state.moves = state.moves.concat(id);
      if (move.chair && ENGINE.usesStartPose(state)) state.startPoseId = 'chair';
    }
    ENGINE.syncMovesToStoryboard(state);
    sync();
  }

  function recommendMoves() {
    const genre = ENGINE.getGenre(state.genreId);
    if (!genre) return;
    const maxMoves = ENGINE.maxMovesForShots(state.storyboard.shotCount);
    state.moves = (genre.moves || []).slice(0, maxMoves);
    if (state.genreId === 'chair' && ENGINE.usesStartPose(state)) state.startPoseId = 'chair';
    ENGINE.syncMovesToStoryboard(state);
    sync({ toast: '已填入推荐动作（最多 ' + maxMoves + ' 个）' });
  }

  function applyPreset(id) {
    const preset = ENGINE.getPreset(id);
    if (!preset) return;
    const shotCount = state.storyboard.shotCount;
    const maxMoves = ENGINE.maxMovesForShots(shotCount);
    const trimmed = (preset.moves || []).length > maxMoves;
    state = ENGINE.applyPreset(state, preset);
    ENGINE.syncMovesToStoryboard(state);
    sync({
      toast: '已套用导演模板：' + preset.name +
        (trimmed ? '（当前 ' + shotCount + ' 镜最多 ' + maxMoves + ' 个动作，已保留前 ' + maxMoves + ' 个）' : '') +
        ' · 时长保持 ' + state.duration + ' 秒'
    });
  }

  function setSimple(field, value) {
    state[field] = value;
    sync();
  }

  function updateFirstShotCamera() {
    const first = state.storyboard && state.storyboard.shots && state.storyboard.shots[0];
    if (!first || !ENGINE.shotCameraAllowed(state, state.cameraId, first.framing)) return;
    first.cameraId = state.cameraId;
  }

  function setMainCamera(id, options) {
    state.cameraId = id;
    state.cameraMainSet = true;
    updateFirstShotCamera();
    sync(options);
  }

  function setBodyMode(mode) {
    state.bodyMode = mode === 'match_ref' ? 'match_ref' : 'params';
    sync();
  }

  function setBodyParam(paramId, optionId) {
    const param = BODY_PARAMS.find(function (item) { return item.id === paramId; });
    if (!param || !(param.options || []).some(function (option) { return option.id === optionId; })) return;
    state[bodyParamKey(paramId)] = optionId;
    if (state.bodyMode === 'match_ref') state.bodyMode = 'params';
    sync();
  }

  function customEntryLocked(field) {
    return false;
  }

  function saveCustomField(fieldName) {
    const field = CUSTOM_FIELD_BY_NAME[fieldName];
    if (!field || !window.CustomLibrary) return;
    const input = $(field.inputId);
    const text = input ? input.value : (state[field.textKey] || '');
    if (!String(text).trim()) { showToast('先输入自定义' + field.label + '内容，再保存'); return; }
    const result = window.CustomLibrary.save(field.name, text);
    if (!result) { showToast('保存失败，请检查浏览器存储是否可用'); return; }
    showToast(result.duplicate ? '已在自定义' + field.label + '库中' : '已保存到自定义' + field.label + '库');
    renderCustomEntry(field, false);
  }

  function applySavedCustomField(fieldName, entryId) {
    const field = CUSTOM_FIELD_BY_NAME[fieldName];
    if (!field || !window.CustomLibrary) return;
    if (customEntryLocked(field)) { showToast('当前参考模式已锁定此项'); return; }
    const entry = window.CustomLibrary.list(field.name).find(function (item) { return item.id === entryId; });
    if (!entry) return;
    state[field.idKey] = 'custom';
    state[field.textKey] = entry.text;
    const toast = '已套用保存的' + field.label + '：' + shortText(entry.text, 16);
    if (field.name === 'camera') setMainCamera('custom', { toast: toast });
    else sync({ toast: toast });
  }

  function removeSavedCustomField(fieldName, entryId) {
    const field = CUSTOM_FIELD_BY_NAME[fieldName];
    if (!field || !window.CustomLibrary) return;
    if (customEntryLocked(field)) return;
    if (window.CustomLibrary.remove(field.name, entryId)) {
      showToast('已从自定义' + field.label + '库移除');
      renderCustomEntry(field, customEntryLocked(field));
    }
  }

  function setTemplate(id) {
    const template = ENGINE.getStoryboardTemplate(id);
    if (!template) return;
    state.storyboard.templateId = template.id;
    const nextCount = template.single
      ? 1
      : Math.max(2, Math.min(ENGINE.maxShots(state.duration), Number(state.storyboard.shotCount) > 1 ? Number(state.storyboard.shotCount) : (template.shots || []).length));
    state.storyboard.shotCount = nextCount;
    state.storyboard.shots = ENGINE.buildStoryboardShots(state, template.id, nextCount);
    const maxMoves = ENGINE.maxMovesForShots(nextCount);
    const trimmed = state.moves.length > maxMoves;
    ENGINE.syncMovesToStoryboard(state);
    sync({
      toast: '已套用分镜结构：' + template.name +
        (trimmed ? '（' + nextCount + ' 镜上限 ' + maxMoves + ' 个动作，已移除超出部分）' : '')
    });
  }

  function setShotCount(value) {
    const template = ENGINE.getStoryboardTemplate(state.storyboard.templateId);
    if (template.single) return;
    const n = Math.max(2, Math.min(ENGINE.maxShots(state.duration), Number(value)));
    const maxMoves = ENGINE.maxMovesForShots(n);
    const trimmed = state.moves.length > maxMoves;
    state.storyboard.shotCount = n;
    state.storyboard.shots = ENGINE.buildStoryboardShots(state, template.id, n);
    ENGINE.syncMovesToStoryboard(state);
    sync({
      toast: trimmed ? '已改为 ' + n + ' 镜：动作上限 ' + maxMoves + ' 个（每镜 1–2 个），已移除超出部分' : ''
    });
  }

  function updateShotField(index, field, value) {
    const shot = state.storyboard.shots[index];
    if (!shot) return;
    if (field === 'framing') {
      shot.framing = value;
    } else if (field === 'cameraId') {
      const camera = ENGINE.getCamera(value);
      if (!camera) return;
      shot.cameraId = value;
    } else if (field === 'moveId') {
      shot.moveId = value;
    } else if (field === 'transition') {
      shot.transition = value;
    } else if (field === 'position') {
      shot.position = value;
    } else if (field === 'focus' || field === 'handoff') {
      shot[field] = value.slice(0, 160);
    }
    sync();
  }

  function resetAll() {
    if (!window.confirm('重置当前所有选择？')) return;
    state = ENGINE.makeDefaultState();
    currentStep = 0;
    clearAllReferenceImages();
    aiResultText = '';
    aiInlineError = '';
    if (window.LLMTrace) {
      window.LLMTrace.clear('recognition');
      window.LLMTrace.clear('optimize');
    }
    render();
    saveState();
    updateHash();
    centerActiveStep('smooth');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    showToast('已重置为默认方案（已保存的自定义库保留）');
  }

  function switchToCharacter() {
    if (!ENGINE.locksVisuals(state)) return;
    state.refMode = 'character';
    sync({ toast: '已改为角色参考，造型与场景设置现在生效' });
  }

  /* ---------------------- reference images ------------------------ */

  function clearRefImageByKey(key) {
    const image = refImages[key];
    if (image && image.url) window.URL.revokeObjectURL(image.url);
    refImages[key] = null;
  }

  function clearAllReferenceImages() {
    Object.keys(refImages).forEach(function (key) { clearRefImageByKey(key); });
    pendingRefSlot = null;
  }

  function getReferenceKeysForMode() {
    if (state.refMode === 'first_frame') return ['first'];
    if (state.refMode === 'last_frame') return ['last'];
    if (state.refMode === 'first_and_last') return ['first', 'last'];
    if (state.refMode === 'character') return ['character'];
    if (state.refMode === 'multi_ref') {
      return ENGINE.getMultiRefSlots(state).filter(function (slot) { return slot.active; })
        .map(function (slot) { return 'multi:' + slot.id; });
    }
    return [];
  }

  function getReferenceDescriptors() {
    const descriptors = [];
    if (state.refMode === 'first_frame') {
      descriptors.push({ key: 'first', title: '首帧', label: 'Picture 1', desc: '视频从这张图开始。' });
    } else if (state.refMode === 'last_frame') {
      descriptors.push({ key: 'last', title: '尾帧', label: 'Picture 1', desc: '视频结束于这张图。' });
    } else if (state.refMode === 'first_and_last') {
      descriptors.push({ key: 'first', title: '首帧', label: 'Picture 1', desc: '视频开头。' });
      descriptors.push({ key: 'last', title: '尾帧', label: 'Picture 2', desc: '视频结尾。' });
    } else if (state.refMode === 'character') {
      descriptors.push({ key: 'character', title: '角色参考', label: 'Picture 1', desc: '保留五官和身材比例。' });
    } else if (state.refMode === 'multi_ref') {
      ENGINE.getMultiRefSlots(state).forEach(function (slot) {
        descriptors.push({
          key: 'multi:' + slot.id,
          title: '参考图 ' + slot.pictureIndex,
          label: 'Picture ' + slot.pictureIndex,
          desc: slot.roleInfo.desc,
          active: true,
          multi: true,
          slotId: slot.id,
          role: slot.role,
          removable: true
        });
      });
    }
    return descriptors;
  }

  function getReferenceModeHint() {
    if (state.refMode === 'first_frame') return '1 张 · 首帧';
    if (state.refMode === 'last_frame') return '1 张 · 尾帧';
    if (state.refMode === 'first_and_last') return '2 张 · 首帧 / 尾帧';
    if (state.refMode === 'character') return '1 张 · 角色参考';
    if (state.refMode === 'multi_ref') return 'H3 Ref2VA · 可增删 1–' + ENGINE.MAX_MULTI_REF_IMAGES + ' 张';
    return '';
  }

  function uploadReferenceSlot(key) {
    pendingRefSlot = key;
    const input = $('refImageInput');
    if (!input) return;
    input.value = '';
    input.click();
  }

  function removeReferenceSlot(key) {
    if (!refImages[key]) return;
    clearRefImageByKey(key);
    renderTarget();
    showToast('已移除参考图');
  }

  function handleReferenceFile(event) {
    const input = event.target;
    const file = input.files && input.files[0];
    if (!file || !pendingRefSlot) { input.value = ''; return; }
    if (!file.type || file.type.indexOf('image/') !== 0) {
      showToast('请选择图片文件');
      input.value = '';
      pendingRefSlot = null;
      return;
    }
    const key = pendingRefSlot;
    pendingRefSlot = null;
    clearRefImageByKey(key);
    refImages[key] = { url: window.URL.createObjectURL(file), name: file.name };
    input.value = '';
    renderTarget();
    showToast('参考图已加载（仅在本机预览）');
  }

  function addMultiRefSlot() {
    const added = ENGINE.addMultiRefImage(state);
    if (!added) {
      showToast('H3 最多支持 ' + ENGINE.MAX_MULTI_REF_IMAGES + ' 张参考图');
      return;
    }
    sync({ toast: '已增加参考图 ' + ENGINE.getMultiRefSlots(state).length });
  }

  function removeMultiRefSlot(slotId) {
    const key = 'multi:' + slotId;
    if (!ENGINE.removeMultiRefImage(state, slotId)) {
      showToast('至少保留一张参考图');
      return;
    }
    clearRefImageByKey(key);
    sync({ toast: '已移除参考图' });
  }

  function setMultiRefRole(slotId, role) {
    if (!ENGINE.setMultiRefImageRole(state, slotId, role)) return;
    sync();
  }

  function renderReferenceSlots() {
    const descriptors = getReferenceDescriptors();
    const group = $('referenceImagesGroup');
    if (!group) return;
    group.hidden = descriptors.length === 0;
    $('referenceSlots').classList.toggle('is-multi', state.refMode === 'multi_ref');
    $('referenceImagesHint').textContent = getReferenceModeHint();
    if (!descriptors.length) { $('referenceSlots').innerHTML = ''; return; }

    const roleOptions = DATA.multiRefRoles;
    const slotHtml = descriptors.map(function (descriptor) {
      const image = refImages[descriptor.key];
      const isActive = descriptor.active !== false;
      const label = descriptor.label || '';
      let headExtra = '';
      if (descriptor.multi) {
        const roleSelect = '<label class="ref-role-select" title="指定这张图提供的参考类型">' +
          '<select data-ref-role="' + descriptor.slotId + '" aria-label="参考图 ' + descriptor.slotId + ' 的参考类型">' +
          roleOptions.map(function (role) {
            return '<option value="' + esc(role.id) + '"' + (role.id === descriptor.role ? ' selected' : '') + '>' + esc(role.name) + '</option>';
          }).join('') + '</select></label>';
        const removeBtn = descriptor.removable
          ? '<button class="ref-slot-remove" type="button" data-ref-action="remove-slot" data-ref-slot="' +
            descriptor.slotId + '" aria-label="移除参考图 ' + descriptor.slotId + '" title="移除这张参考图">×</button>'
          : '';
        headExtra = roleSelect + removeBtn;
      }
      return '<div class="ref-slot ' + (isActive ? '' : 'is-inactive') + '" data-ref-key="' + esc(descriptor.key) + '">' +
        '<div class="ref-slot-head"><div class="ref-slot-title"><strong>' + esc(descriptor.title) + '</strong>' +
          (label ? '<span class="ref-slot-label">' + esc(label) + '</span>' : '') + '</div>' + headExtra + '</div>' +
        (descriptor.desc ? '<p class="ref-slot-desc">' + esc(descriptor.desc) + '</p>' : '') +
        '<div class="ref-slot-body"><div class="ref-slot-thumb">' +
          (image ? '<img src="' + esc(image.url) + '" alt="' + esc(descriptor.title) + ' 预览">' : '＋') + '</div>' +
          '<div class="ref-slot-meta"><strong>' + (image ? esc(image.name) : '尚未选择图片') + '</strong>' +
          '<span>' + (image ? '仅本地预览' : '只在本机读取') + '</span><div class="ref-slot-actions">' +
          '<button class="btn btn-small btn-ghost" type="button" data-ref-action="upload" data-ref-key="' + esc(descriptor.key) + '">' +
          (image ? '更换图片' : '选择图片') + '</button>' +
          (image && !descriptor.multi ? '<button class="btn btn-small btn-ghost" type="button" data-ref-action="remove" data-ref-key="' + esc(descriptor.key) + '">移除</button>' : '') +
          '</div></div></div></div>';
    }).join('');

    let addCard = '';
    if (state.refMode === 'multi_ref') {
      const full = descriptors.length >= ENGINE.MAX_MULTI_REF_IMAGES;
      addCard = '<button class="ref-add-card" type="button" data-ref-action="add-slot"' + (full ? ' disabled' : '') + '>' +
        '<span class="ref-add-plus" aria-hidden="true">＋</span>' +
        '<span class="ref-add-text"><strong>' + (full ? '已达上限' : '增加参考图') + '</strong>' +
        '<small>' + descriptors.length + ' / ' + ENGINE.MAX_MULTI_REF_IMAGES + ' 张' + (full ? ' · H3 上限' : ' · 点击添加') + '</small></span>' +
        '</button>';
    }
    $('referenceSlots').innerHTML = slotHtml + addCard;
  }

  function getReferenceCoverageText() {
    const keys = getReferenceKeysForMode();
    if (!keys.length) return '';
    const loaded = keys.filter(function (key) { return Boolean(refImages[key]); }).length;
    return '已选参考图 ' + loaded + ' / ' + keys.length + ' 张。';
  }

  /* ---------------------- visual recognition ----------------------- */

  function blobUrlToDataUrl(url) {
    return fetch(url).then(function (response) { return response.blob(); }).then(function (blob) {
      return new Promise(function (resolve, reject) {
        const reader = new FileReader();
        reader.onload = function () { resolve(reader.result); };
        reader.onerror = function () { reject(new Error('参考图读取失败')); };
        reader.readAsDataURL(blob);
      });
    });
  }

  function collectReferenceImages() {
    const keys = getReferenceKeysForMode();
    const loaded = keys.map(function (key) { return refImages[key]; }).filter(Boolean);
    if (!loaded.length) return Promise.resolve([]);
    // H3 vision: keep it light - cap at 3 images to limit payload.
    return Promise.all(loaded.slice(0, 3).map(function (image) {
      return blobUrlToDataUrl(image.url).then(function (dataUrl) { return { dataUrl: dataUrl }; });
    }));
  }

  function shotCountForRecognition() {
    const template = ENGINE.getStoryboardTemplate(state.storyboard.templateId);
    if (template && template.single) return 1;
    return Math.max(2, Math.min(ENGINE.maxShots(state.duration), Number(state.storyboard.shotCount) || 3));
  }

  function recognitionStatusText() {
    const rec = state.visualRecognition || {};
    if (rec.status === 'ok') {
      const source = rec.source === 'vision' ? '按参考图识别' : (rec.source === 'text-fallback' ? '图片识别不可用，已按文字推断' : '按文字推断');
      return '✓ ' + source;
    }
    if (rec.status === 'failed') return '识别失败 · 请用下方「手动调整」';
    return '尚未识别';
  }

  function renderRecognitionPanel() {
    const panel = $('visualRecognitionPanel');
    if (!panel) return;
    const rec = state.visualRecognition || {};
    panel.classList.toggle('is-ok', rec.status === 'ok');
    panel.classList.toggle('is-failed', rec.status === 'failed');
    $('recognitionStatus').textContent = recognitionStatusText();
    $('recognitionNote').textContent = rec.status === 'failed' && rec.error
      ? rec.error + '。可手动调整，或配置支持视觉的模型后重试。'
      : '有参考图时按图识别，无图时按舞种/场景推断；自动填好参考帧景别、姿态、主景别、起始姿态、分镜景别，以及造型、场景、机位角度、主运镜与焦段；空着的造型 6 项会写入「自定义」，不覆盖你已手动输入或已选「与参考图一致」的内容。';
    const btn = $('recognizeBtn');
    if (btn) btn.textContent = rec.status === 'ok' ? '↻ 重新识别' : '✦ 识别景别与姿态';

    function label(dataKey, id, fallback) {
      const item = (DATA[dataKey] || []).find(function (entry) { return entry.id === id; });
      return item ? item.name : (fallback || '—');
    }
    if (rec.status === 'ok' && rec.values) {
      const shots = Array.isArray(state.storyboard.shots) ? state.storyboard.shots : [];
      const lookChips = LOOK_CUSTOM_FIELDS.map(function (field) {
        if (state[field.idKey] === ENGINE.MATCH_REF_ID && state.refMode !== 'none') {
          return '<span class="rec-chip"><b>' + esc(field.label) + '</b><span class="rec-chip-text">与参考图一致</span></span>';
        }
        const text = state[field.textKey] || '';
        if (state[field.idKey] !== 'custom' || !text) return '';
        const shown = text.length > 24 ? text.slice(0, 24) + '…' : text;
        return '<span class="rec-chip" title="' + esc(text) + '"><b>' + esc(field.label) + '</b>' +
          '<span class="rec-chip-text">' + esc(shown) + '</span></span>';
      }).join('');
      $('recognitionValues').innerHTML =
        '<span class="rec-chip"><b>参考帧景别</b>' + esc(label('framings', state.refFraming)) + '</span>' +
        '<span class="rec-chip"><b>首帧姿态</b>' + esc(label('refPostures', state.refPosture)) + '</span>' +
        '<span class="rec-chip"><b>主景别</b>' + esc(label('framings', state.framing)) + '</span>' +
        '<span class="rec-chip"><b>起始姿态</b>' + esc(label('startPoses', state.startPoseId)) + '</span>' +
        '<span class="rec-chip"><b>分镜景别</b>' + esc(shots.map(function (shot) { return label('framings', shot.framing); }).join(' / ')) + '</span>' +
        lookChips;
    } else {
      $('recognitionValues').innerHTML = '<span class="rec-empty">未识别时使用默认景别与姿态（全身 / 站姿 / 正面站定），造型与场景沿用当前选项。</span>';
    }

    const setAuto = function (id, text) { if ($(id)) $(id).textContent = text; };
    setAuto('refFramingAuto', label('framings', state.refFraming));
    setAuto('refPostureAuto', label('refPostures', state.refPosture));
    setAuto('framingAuto', label('framings', state.framing) + '（当前景别）');
    setAuto('startPoseAuto', label('startPoses', state.startPoseId));
  }

  let recognizing = false;
  function runRecognition() {
    if (recognizing) return;
    const Trace = window.LLMTrace;
    const rec = state.visualRecognition || (state.visualRecognition = {});
    rec.status = 'running';
    if (Trace) Trace.clear('recognition');
    renderRecognitionPanel();
    recognizing = true;
    collectReferenceImages().then(function (images) {
      if (!window.VisualRecognizer) throw new Error('识别模块未加载');
      return window.VisualRecognizer.recognize(state, images, shotCountForRecognition(), {
        traceChannel: Trace ? 'recognition' : ''
      }).then(function (result) {
        state = ENGINE.applyVisualRecognition(state, Object.assign({ mode: images.length ? 'image' : 'text' }, result));
        if (Trace) {
          const round = Trace.last('recognition');
          if (round) {
            Trace.addStep(round, {
              key: 'apply',
              label: '写入表单并预选「自定义」',
              status: 'done',
              detail: result.source === 'vision'
                ? '已按参考图写入景别、姿态，识别造型与机位；空着的服装、发型、妆容、场景、灯光、色调已填为「自定义」，手动输入与「与参考图一致」的项未被覆盖'
                : '已按文字推断写入景别、姿态，识别造型与机位；空着的服装、发型、妆容、场景、灯光、色调已填为「自定义」，手动输入与「与参考图一致」的项未被覆盖'
            });
          }
        }
        sync({ toast: result.source === 'vision' ? '已按参考图识别景别、姿态与造型' : '已按文字推断景别、姿态与造型' });
      });
    }).catch(function (error) {
      const message = error && error.message ? error.message : String(error);
      if (Trace && Trace.count('recognition') === 0) {
        Trace.errorRound('recognition', {
          title: '景别、姿态与造型识别（未送达模型）',
          kind: 'config',
          error: message,
          stepLabel: '检查模型配置',
          stepDetail: message
        });
      }
      state.visualRecognition = {
        status: 'failed',
        source: '',
        mode: '',
        error: message.slice(0, 180),
        values: null,
        at: Date.now()
      };
      sync();
      document.querySelectorAll('.manual-detail').forEach(function (detail) { detail.open = true; });
      showToast('识别失败，请手动调整');
    }).then(function () { recognizing = false; });
  }

  /* ---------------------- render steps ---------------------------- */

  function renderTarget() {
    const platform = ENGINE.getPlatform(state.platformId);
    const frameMode = ENGINE.locksVisuals(state);
    $('modelHint').textContent = '5–15 秒 · 9:16 / 16:9 / 1:1 · ' + platform.note;

    renderPills($('durationGrid'), platform.durations.map(function (duration) {
      return { value: duration, label: duration + ' 秒' };
    }), state.duration, function (value) { setSimple('duration', Number(value)); });

    renderPills($('aspectGrid'), platform.aspects.map(function (aspect) {
      return { value: aspect, label: aspect };
    }), state.aspect, function (value) { setSimple('aspect', value); });

    const refModes = DATA.refModes.filter(function (mode) { return platform.refModes.indexOf(mode.id) !== -1; });
    renderChoiceGrid($('refModeGrid'), refModes, {
      isSelected: function (item) { return item.id === state.refMode; },
      onSelect: setRefMode,
      getSub: function (item) { return item.nameEn; },
      getDesc: function (item) { return item.desc; }
    });

    const refMode = ENGINE.getRefMode(state.refMode);
    let refNote = refMode ? refMode.desc : '';
    if (state.refMode === 'first_frame') refNote += ' 首帧模式从参考图开始；造型、场景、构图与镜头仍可自由修改。';
    else if (state.refMode === 'last_frame') refNote += ' 尾帧模式结束于参考图；造型、场景、构图与镜头仍可自由修改。';
    else if (state.refMode === 'first_and_last') refNote += ' 两张图固定开头和结尾，中间动作由分镜补全；造型、场景与镜头仍可自由修改。';
    else if (state.refMode === 'character') refNote += ' 只继承五官和身材比例；造型、场景和动作按你的选择。';
    else if (state.refMode === 'multi_ref') refNote += ' 默认一张，点「＋」最多可加至 ' + ENGINE.MAX_MULTI_REF_IMAGES + ' 张；每张可指定参考类型，按 Picture 顺序引用。';
    else refNote += ' 完全按你的选择生成。';
    const coverage = getReferenceCoverageText();
    if (coverage) refNote += ' ' + coverage;
    $('refModeNote').textContent = refNote;

    $('firstFrameFields').hidden = !frameMode;
    if (frameMode) {
      $('refFramingLabel').textContent = state.refMode === 'last_frame' ? '尾帧景别' : '首帧景别';
      $('refFramingNote').textContent = '参考帧景别可自由选择，动作与运镜不受景别限制。';
      renderChoiceGrid($('refFramingGrid'), DATA.framings, {
        isSelected: function (item) { return item.id === state.refFraming; },
        onSelect: setRefFraming,
        getSwatch: function (item) { return item.color; },
        getDesc: function (item) { return item.desc; }
      });
      $('refPostureGroup').hidden = !ENGINE.usesRefPosture(state);
      if (ENGINE.usesRefPosture(state)) {
        renderChoiceGrid($('refPostureGrid'), DATA.refPostures, {
          isSelected: function (item) { return item.id === state.refPosture; },
          onSelect: function (id) { setSimple('refPosture', id); },
          getSub: function (item) { return item.nameEn; }
        });
      }
    }

    renderReferenceSlots();
    $('audioToggleRow').hidden = false;
    $('includeAudio').checked = Boolean(state.includeAudio);
  }

  function renderMood() {
    renderChoiceGrid($('genreGrid'), DATA.genres, {
      isSelected: function (item) { return item.id === state.genreId; },
      onSelect: setGenre,
      getSwatch: function (item) { return item.color; },
      getBadges: function (item) {
        const tags = [{ text: '建议辣度 ' + item.heatHint, className: 'tag-accent' }, { text: item.bpm + ' BPM', className: '' }];
        return tags;
      }
    });

    renderChoiceGrid($('heatGrid'), DATA.heatLevels, {
      isSelected: function (item) { return Number(item.id) === Number(state.heat); },
      onSelect: function (id) { setSimple('heat', Number(id)); },
      getSub: function (item) { return item.nameEn; },
      getSwatch: function (item) { return item.color; },
      getBadges: function (item) { return [{ text: '辣度 ' + item.id, className: 'tag-accent' }]; }
    });

    renderChoiceGrid($('expressionGrid'), DATA.expressions, {
      isSelected: function (item) { return item.id === state.expressionId; },
      onSelect: function (id) { setSimple('expressionId', id); },
      getSub: function (item) { return item.nameEn; },
      getBadges: function (item) { return item.id === 'auto' ? [{ text: '跟随辣度', className: 'tag-muted' }] : []; }
    });

    const values = BPM_OPTIONS.concat([Number(state.bpm)]).filter(function (value, index, array) {
      return array.indexOf(value) === index;
    }).sort(function (a, b) { return a - b; });
    populateSelect($('bpmSelect'), values.map(function (value) { return { value: value, label: value + ' BPM' }; }), state.bpm);
  }

  function renderBody() {
    const canMatchRef = state.refMode !== 'none';
    const mode = state.bodyMode === 'match_ref' ? 'match_ref' : 'params';
    const modeRow = $('bodyModeRow');
    if (modeRow) {
      const options = [
        { value: 'params', label: '参数配置' },
        { value: 'match_ref', label: '与参考图一致' }
      ];
      modeRow.innerHTML = options.map(function (option) {
        const selected = option.value === mode;
        return '<button type="button" class="pill ' + (selected ? 'is-selected' : '') +
          '" data-body-mode="' + esc(option.value) + '" aria-pressed="' + (selected ? 'true' : 'false') + '">' + esc(option.label) + '</button>';
      }).join('');
    }
    const paramsEl = $('bodyParams');
    if (paramsEl) {
      paramsEl.innerHTML = BODY_PARAMS.map(function (param) {
        const current = state[bodyParamKey(param.id)];
        const options = param.options || [];
        const pills = options.map(function (option) {
          const selected = option.id === current;
          return '<button type="button" class="pill ' + (selected ? 'is-selected' : '') +
            '" data-body-param="' + esc(param.id) + '" data-body-option="' + esc(option.id) + '"' +
            ' aria-pressed="' + (selected ? 'true' : 'false') + '" title="' + esc(option.nameEn || option.name) + '">' +
            esc(option.name) + '</button>';
        }).join('');
        return '<div class="body-param-row' + (mode === 'match_ref' ? ' is-muted' : '') + '">' +
          '<span class="body-param-label">' + esc(param.name) + '</span>' +
          '<div class="pill-row">' + pills + '</div></div>';
      }).join('');
    }
    const note = $('bodyModeNote');
    if (note) {
      if (mode === 'match_ref') note.textContent = '已选「与参考图一致」：提示词会写明身材比例与参考图（' + ENGINE.referenceLabelFor(state, 'body') + '）一致，下方参数不生效。';
      else note.textContent = '按下方参数写入提示词：身型、手臂、胸部、腰部、胯部、臀部与腿长。' + (canMatchRef ? '' : '（无参考图时也可选「与参考图一致」，提示词按 <Picture 1> 引用。）');
    }
    const preview = $('bodyPreview');
    if (preview) {
      const body = ENGINE.describeBody(state);
      preview.textContent = '写入提示词：' + (body.zh || '（未配置）');
    }
  }

  function renderLook() {
    $('lookLock').hidden = true;
    LOOK_CUSTOM_FIELDS.slice(0, 3).forEach(function (field) {
      renderCustomizableGrid(field, false);
    });
    renderBody();
  }

  function renderStage() {
    $('stageLock').hidden = true;
    LOOK_CUSTOM_FIELDS.slice(3).forEach(function (field) {
      renderCustomizableGrid(field, false);
    });
  }

  function renderCamera() {
    $('cameraLock').hidden = true;
    renderChoiceGrid($('framingGrid'), DATA.framings, {
      isSelected: function (item) { return item.id === state.framing; },
      onSelect: function (id) { setSimple('framing', id); },
      getSwatch: function (item) { return item.color; }
    });
    $('framingNote').textContent = '所有景别与运镜均可自由选择，选择结果会直接写入提示词。';

    const angleField = CUSTOM_FIELD_BY_NAME.angle;
    const cameraField = CUSTOM_FIELD_BY_NAME.camera;
    const lensField = CUSTOM_FIELD_BY_NAME.lens;

    renderCustomizableGrid(angleField, false);

    renderCustomizableGrid(cameraField, false, {
      onSelect: function (id) { setMainCamera(id); }
    });
    $('cameraNote').textContent = '只选一个主运镜；全部运镜均可选，自定义文本会写入第 1 镜。';

    const lensOptions = DATA.lenses.map(function (item) {
      return { value: item.id, label: item.name + (item.nameEn && item.id !== 'auto' ? ' · ' + item.nameEn : '') };
    });
    lensOptions.push({ value: 'custom', label: '自定义焦段…' });
    populateSelect($('lensSelect'), lensOptions, state.lensId);
    $('lensSelect').disabled = false;
    renderCustomEntry(lensField, false);
  }

  function isPresetActive(preset) {
    if (state.genreId !== preset.genreId) return false;
    if (Number(state.bpm) !== Number(preset.bpm)) return false;
    const maxMoves = ENGINE.maxMovesForShots(state.storyboard.shotCount);
    const expected = (preset.moves || []).slice(0, maxMoves).sort();
    const current = state.moves.slice().sort();
    return current.length === expected.length && current.every(function (id, i) { return id === expected[i]; });
  }

  function renderAction() {
    const framing = ENGINE.getFraming(ENGINE.getEffectiveFraming(state));
    const genre = ENGINE.getGenre(state.genreId);
    const recommended = new Set(ENGINE.getMoveRecommendationIds(state));
    const noStartPose = !ENGINE.usesStartPose(state);
    const shotCount = state.storyboard.shotCount;
    const maxMoves = ENGINE.maxMovesForShots(shotCount);

    renderChoiceGrid($('presetGrid'), DATA.presets, {
      isSelected: isPresetActive,
      onSelect: applyPreset,
      getSub: function (item) { return item.nameEn; },
      getStatus: function (item) { return ENGINE.getPresetStatus(item, state); },
      getBadges: function (item) {
        const info = ENGINE.getPresetInfo(item, state);
        const genreInfo = ENGINE.getGenre(item.genreId);
        return [
          { text: genreInfo ? genreInfo.name : '—', className: 'tag-accent' },
          { text: (item.moves || []).length + ' 个动作', className: '' },
          { text: ENGINE.getFraming(info.framing).name, className: '' }
        ];
      }
    });

    $('startPoseGroup').hidden = noStartPose;
    $('firstFramePoseNote').hidden = !noStartPose;
    if (noStartPose) {
      $('firstFramePoseNote').textContent = state.refMode === 'first_and_last'
        ? '首尾帧模式从第一张参考图的姿势开始，最终落到第二张图。'
        : '首帧模式从参考图中的当前姿势开始。';
    }
    if (!noStartPose) {
      renderChoiceGrid($('startPoseGrid'), DATA.startPoses, {
        isSelected: function (item) { return item.id === state.startPoseId; },
        onSelect: function (id) { setSimple('startPoseId', id); },
        getStatus: function (item) { return ENGINE.getStartPoseStatus(item, state); },
        getBadges: function (item) {
          const tags = [{ text: NEED_LABEL[item.need] || item.need, className: 'tag-muted' }];
          if (item.chair) tags.push({ text: '椅子舞', className: 'tag-warn' });
          return tags;
        }
      });
    }

    $('moveHint').textContent = '每镜 1–2 个动作 · ' + shotCount + ' 镜最多 ' + maxMoves + ' 个 · 当前景别：' + framing.name + ' · 推荐：' + (genre ? genre.name : '—');
    renderChoiceGrid($('moveGrid'), DATA.moves, {
      isSelected: function (item) { return state.moves.indexOf(item.id) !== -1; },
      onSelect: setMove,
      getStatus: function (item) { return ENGINE.getMoveStatus(item, state); },
      getSwatch: function (item) { return REGION_SWATCH[item.region] || ''; },
      getBadges: function (item) {
        const tags = [];
        if (recommended.has(item.id)) tags.push({ text: '推荐', className: 'tag-accent' });
        tags.push({ text: DATA.regions[item.region] || item.region, className: 'tag-muted' });
        tags.push({ text: '难度 ' + '●'.repeat(item.diff) + '○'.repeat(Math.max(0, 3 - item.diff)), className: '' });
        if (item.chair) tags.push({ text: '需椅子', className: 'tag-warn' });
        return tags;
      }
    });
    $('moveCount').textContent = '已选 ' + state.moves.length + ' / 最多 ' + maxMoves + ' 个动作';
    $('moveLimitNote').textContent = '上限 = ' + shotCount + ' 镜 × 每镜最多 2 个 = ' + maxMoves + ' 个；选中动作会按每镜 1–2 个排入分镜。';
    $('finalHold').checked = Boolean(state.finalHold);
  }

  function renderStoryboard() {
    const template = ENGINE.getStoryboardTemplate(state.storyboard.templateId);
    const shotCount = state.storyboard.shotCount;
    const maxMoves = ENGINE.maxMovesForShots(shotCount);
    $('storyboardHint').textContent = template.desc + ' 当前 ' + shotCount + ' 镜 → 动作库最多 ' + maxMoves + ' 个（每镜 1–2 个动作）。H3 单段建议 5–15 秒；时间码是切点，不是动作时长。';
    renderChoiceGrid($('storyboardTemplateGrid'), ENGINE.getStoryboardTemplates(), {
      isSelected: function (item) { return item.id === state.storyboard.templateId; },
      onSelect: setTemplate,
      getSub: function (item) { return item.nameEn; },
      getDesc: function (item) { return item.desc; },
      getBadges: function (item) { return [{ text: item.badge, className: 'tag-accent' }]; }
    });

    $('storyboardCountRow').hidden = Boolean(template.single);
    if (!template.single) {
      const options = [];
      for (let i = 2; i <= ENGINE.maxShots(state.duration); i += 1) options.push({ value: i, label: i + ' 镜' });
      renderPills($('storyboardCountGrid'), options, state.storyboard.shotCount, setShotCount);
    }

    const result = ENGINE.generate(state);
    const plan = result.storyboard.plan;
    const warnings = result.storyboard.warnings;
    const warningBox = $('storyboardWarnings');
    warningBox.hidden = warnings.length === 0;
    warningBox.innerHTML = warnings.map(function (warning) {
      return '<p>⚠ ' + esc(warning) + '</p>';
    }).join('');

    $('shotList').innerHTML = plan.map(function (item) {
      const shot = item.shot;
      const cameras = DATA.cameras;
      const moveOptions = ['<option value="">保持姿态 / 镜头揭示</option>'].concat(state.moves.map(function (id) {
        const move = ENGINE.getMove(id);
        return '<option value="' + esc(id) + '"' + (id === shot.moveId ? ' selected' : '') + '>' + esc(move.name) + '</option>';
      })).join('');
      const transitionOptions = ENGINE.getTransitions().map(function (transition) {
        return '<option value="' + esc(transition.id) + '"' + (transition.id === shot.transition ? ' selected' : '') +
          (item.index === 0 ? ' disabled' : '') + '>' + esc(transition.name) + '</option>';
      }).join('');
      const positionOptions = ENGINE.getPositions().map(function (position) {
        return '<option value="' + esc(position.id) + '"' + (position.id === shot.position ? ' selected' : '') + '>' + esc(position.name) + '</option>';
      }).join('');
      const framingOptions = DATA.framings.map(function (framing) {
        return '<option value="' + esc(framing.id) + '"' + (framing.id === shot.framing ? ' selected' : '') + '>' + esc(framing.name) + '</option>';
      }).join('');
      const cameraOptions = cameras.map(function (camera) {
        return '<option value="' + esc(camera.id) + '"' + (camera.id === shot.cameraId ? ' selected' : '') + '>' + esc(camera.name) + '</option>';
      }).join('') + (shot.cameraId === 'custom'
        ? '<option value="custom" selected>自定义运镜（' + esc(shortText(state.cameraCustom, 14)) + '）</option>'
        : '');

      return '<div class="shot-card" data-shot-index="' + item.index + '">' +
        '<div class="shot-card-head"><span class="shot-no">SHOT ' + String(item.number).padStart(2, '0') + '</span>' +
          '<span class="shot-role">' + esc(item.role) + '</span>' +
          '<span class="shot-range">' + esc(item.range) + (item.index === 0 ? ' · 开场' : ' · ' + esc(item.timeCode) + ' 切入') + '</span></div>' +
        '<div class="shot-grid">' +
          '<div class="shot-field shot-auto-field"><span>景别 · AI 识别</span><b class="shot-auto-value">' + esc(item.framing.name) + '</b>' +
            '<details class="manual-detail"><summary>手动调整</summary><select data-shot-field="framing" data-shot-index="' + item.index + '">' + framingOptions + '</select></details></div>' +
          '<label class="shot-field"><span>运镜</span><select data-shot-field="cameraId" data-shot-index="' + item.index + '">' + cameraOptions + '</select></label>' +
          '<label class="shot-field"><span>站位</span><select data-shot-field="position" data-shot-index="' + item.index + '">' + positionOptions + '</select></label>' +
          '<label class="shot-field"><span>动作</span><select data-shot-field="moveId" data-shot-index="' + item.index + '">' + moveOptions + '</select></label>' +
          '<label class="shot-field shot-field-wide"><span>转场</span><select data-shot-field="transition" data-shot-index="' + item.index + '"' + (item.index === 0 ? ' disabled' : '') + '>' + transitionOptions + '</select></label>' +
        '</div>' +
        '<div class="shot-text-grid">' +
          '<label class="shot-field"><span>画面重点（可选）</span><input type="text" data-shot-field="focus" data-shot-index="' + item.index + '" value="' + esc(shot.focus) + '" placeholder="例：发丝掠过肩头，眼神落在镜头上"></label>' +
          '<label class="shot-field"><span>交接状态（可选）</span><input type="text" data-shot-field="handoff" data-shot-index="' + item.index + '" value="' + esc(shot.handoff) + '" placeholder="例：她背对镜头，右手仍搭在栏杆上"></label>' +
        '</div>' +
        (shot.extraMoveIds && shot.extraMoveIds.length ? '<p class="shot-extra">本镜第 2 个动作：' +
          esc(shot.extraMoveIds.map(function (id) { return ENGINE.getMove(id).name; }).join('、')) + '</p>' : '') +
        (item.warning ? '<p class="shot-warning">⚠ ' + esc(item.warning) + '</p>' : '') +
      '</div>';
    }).join('');

    $('storyboardTimeline').innerHTML = plan.map(function (item) {
      return '<div class="timeline-row"><span class="timeline-code">' + esc(item.timeCode) + '</span>' +
        '<span class="timeline-name">镜头 ' + item.number + ' · ' + esc(item.framing.name) + ' · ' +
        esc(shotActionText(item)) + (item.index === 0 ? '' : ' · ' + esc(item.transition.name)) + '</span>' +
        '<span class="timeline-range">' + esc(item.range) + '</span></div>';
    }).join('');
  }

  /* ---------------------- sidebar + result ------------------------ */

  function renderSidebar() {
    const rows = ENGINE.getSummary(state);
    $('summaryList').innerHTML = rows.map(function (row) {
      return '<div class="summary-row"><span class="summary-label">' + esc(row.label) +
        '</span><span class="summary-value">' + esc(row.value) + '</span></div>';
    }).join('');
    $('summaryCounter').textContent = (currentStep + 1) + ' / ' + STEPS.length;
    const outfit = ENGINE.getEffectiveLook(state, 'outfit');
    const scene = ENGINE.getEffectiveLook(state, 'scene');
    const lighting = ENGINE.getEffectiveLook(state, 'lighting');
    $('summaryPreview').style.background =
      'radial-gradient(circle at 22% 34%, ' + outfit.color + ' 0, transparent 55%), ' +
      'radial-gradient(circle at 78% 28%, ' + scene.color + ' 0, transparent 55%), ' +
      'linear-gradient(140deg, ' + lighting.color + ', #0b0910)';
  }

  function shotActionText(item) {
    const names = [];
    if (item.move) names.push(item.move.name);
    item.extraMoves.forEach(function (move) { names.push(move.name); });
    return names.length ? names.join(' + ') : '镜头揭示';
  }

  function promptCardHtml(lang, data) {
    const label = lang === 'zh' ? '中文分镜稿' : 'English · H3';
    const recommended = data.recommended ? '<span class="prompt-badge">推荐</span>' : '';
    const note = data.note ? '<p class="prompt-note">' + esc(data.note) + '</p>' : '';
    return '<div class="prompt-card ' + (data.recommended ? 'is-recommended' : '') + '">' +
      '<div class="prompt-card-head"><div class="prompt-title">' + label + ' ' + recommended + '</div>' +
      '<button class="btn btn-ghost btn-small" type="button" data-act="copy" data-lang="' + lang + '">复制</button></div>' +
      '<div class="prompt-body"><pre class="prompt-text">' + esc(data.text) + '</pre></div>' + note + '</div>';
  }

  function renderResult() {
    const result = ENGINE.generate(state);
    lastResult = result;
    const summary = result.summary;
    const chips = summary.map(function (row) {
      return '<span class="chip"><b>' + esc(row.label) + '</b> ' + esc(row.value) + '</span>';
    }).join('');
    const tableRows = result.storyboard.plan.map(function (item) {
      return '<tr><td>' + item.number + '</td><td>' + esc(item.timeCode) + '<small>' + esc(item.range) + '</small></td>' +
        '<td>' + esc(item.framing.name) + '</td><td>' + esc(shotActionText(item)) + '</td>' +
        '<td>' + esc(item.camera.name) + '</td><td>' + esc(item.shot.handoff || '稳定姿势接续') + '</td></tr>';
    }).join('');

    let footerNote = 'H3 提示词包含多镜头时间线、环境声与配乐字段。';
    if (result.meta.frameAnchored) footerNote += ' 参考帧模式的造型、场景与镜头设置也会写入提示词。';
    if (result.meta.refFormat) footerNote += ' 参考图模式使用 Ref2VA 六段字段。';
    if (!result.meta.includeAudio) footerNote += ' 声音字段为 N/A。';
    if (result.meta.warnings.length) footerNote += ' 分镜有 ' + result.meta.warnings.length + ' 条提示，请回分镜步骤检查。';

    $('resultArea').innerHTML =
      '<div class="result-head"><div><p class="eyebrow">FINAL PROMPT</p><h3>H3 提示词已生成</h3>' +
        '<p>MiniMax H3 · 视频 · ' + esc(state.aspect) + ' · ' + esc(state.duration) + ' 秒 · ' + result.meta.shotCount + ' 镜</p></div>' +
        '<div class="result-head-actions"><button class="btn btn-ghost btn-small" type="button" data-act="back">← 返回修改</button>' +
        '<button class="btn btn-primary btn-small" type="button" data-act="download">下载 TXT</button></div></div>' +
      '<div class="result-chips">' + chips + '</div>' +
      '<div class="storyboard-result"><div class="storyboard-result-head"><h4>分镜表</h4><span>' + esc(result.storyboard.template.name) + '</span></div>' +
        '<div class="shot-table-wrap"><table class="shot-table"><thead><tr><th>镜</th><th>切入</th><th>景别</th><th>动作</th><th>运镜</th><th>交接</th></tr></thead><tbody>' + tableRows + '</tbody></table></div></div>' +
      '<div class="result-grid">' + promptCardHtml('zh', result.zh) + promptCardHtml('en', result.en) + '</div>' +
      aiOptimizeHtml() +
      '<div class="result-bottom"><p class="field-note">' + esc(footerNote) + '</p>' +
        '<button class="btn btn-primary btn-small" type="button" data-act="download">下载 TXT</button></div>';
    refreshLlmTraces();
  }

  /* ---------------------- root render ----------------------------- */

  function renderStepper() {
    document.querySelectorAll('.step-tab').forEach(function (tab, index) {
      tab.classList.toggle('is-current', index === currentStep);
      tab.classList.toggle('is-past', index < currentStep);
      if (index === currentStep) tab.setAttribute('aria-current', 'step');
      else tab.removeAttribute('aria-current');
    });
    $('progressBar').style.width = (((currentStep + 1) / STEPS.length) * 100) + '%';
  }

  function renderPanelVisibility() {
    document.querySelectorAll('.step-panel').forEach(function (panel) {
      panel.hidden = Number(panel.getAttribute('data-step')) !== currentStep;
    });
  }

  function renderPanelHeader() {
    const step = STEPS[currentStep];
    $('panelHead').hidden = currentStep === STEPS.length - 1;
    $('panelKicker').textContent = step.kicker;
    $('panelTitle').textContent = step.title;
    $('panelDesc').textContent = step.desc;
  }

  function renderFooter() {
    $('prevBtn').disabled = currentStep === 0;
    const last = currentStep === STEPS.length - 1;
    $('nextBtn').hidden = last;
    $('nextBtn').textContent = currentStep === STEPS.length - 2 ? '生成提示词 →' : '下一步 →';
    $('footerHint').textContent = STEPS[currentStep].footer;
    $('generateBtn').innerHTML = last ? '下载 TXT <span aria-hidden="true">↓</span>' : '生成提示词 <span aria-hidden="true">→</span>';
  }

  function updateLockButtons() {
    ['lookLock', 'stageLock', 'cameraLock'].forEach(function (id) {
      const button = $(id).querySelector('[data-action="switch-character"]');
      if (button) button.hidden = state.refMode === 'character' || state.refMode === 'multi_ref';
    });
  }

  function render() {
    renderStepper();
    renderPanelVisibility();
    renderPanelHeader();
    renderTarget();
    renderMood();
    renderLook();
    renderStage();
    renderCamera();
    renderStoryboard();
    renderAction();
    renderSidebar();
    renderFooter();
    updateLockButtons();
    renderRecognitionPanel();
    if (currentStep === STEPS.length - 1) renderResult();
    refreshLlmTraces();
  }

  /* ---------------------- model settings -------------------------- */

  const LSET = window.LLMSettings;
  const LCLI = window.LLMClient;
  let editingProviderId = null;
  let isNewProvider = false;

  function protocolName(id) {
    const protocol = LSET.PROTOCOLS.find(function (p) { return p.id === id; });
    return protocol ? protocol.name : id;
  }

  function providerIsReady(provider) {
    return Boolean(provider && provider.models.length > 0 &&
      (provider.apiMode === 'env' || Boolean(LSET.getKey(provider.id))));
  }

  function renderActiveModelSelect() {
    const select = $('activeModelSelect');
    if (!select) return;
    const settings = LSET.getSettings();
    const hint = $('activeModelHint');
    if (!settings.providers.length) {
      select.innerHTML = '<option value="">请先添加提供方并保存 API Key</option>';
      select.disabled = true;
      if (hint) hint.textContent = '添加提供方并保存 API Key 后，这里会列出可选模型。';
      return;
    }
    const groups = [];
    const selectable = [];
    settings.providers.forEach(function (provider) {
      if (!provider.models.length) return;
      const ready = providerIsReady(provider);
      const options = provider.models.map(function (model) {
        const value = provider.id + '::' + model;
        if (ready) selectable.push(value);
        const selected = provider.id === settings.activeProviderId && model === settings.activeModel;
        return '<option value="' + esc(value) + '"' + (selected ? ' selected' : '') + (ready ? '' : ' disabled') + '>' +
          esc(provider.name + ' · ' + model + (ready ? '' : '（未填 API Key）')) + '</option>';
      }).join('');
      groups.push('<optgroup label="' + esc(provider.name) + '">' + options + '</optgroup>');
    });
    if (!groups.length) {
      select.innerHTML = '<option value="">请先在提供方中填写模型列表</option>';
      select.disabled = true;
      if (hint) hint.textContent = '请在提供方的「模型列表」中填写至少一个模型 ID 并保存。';
      return;
    }
    const currentValue = settings.activeProviderId && settings.activeModel
      ? settings.activeProviderId + '::' + settings.activeModel : '';
    const hasCurrent = currentValue && selectable.indexOf(currentValue) !== -1;
    const placeholder = selectable.length ? '选择要使用的大模型' : '尚未配置可用的 API Key';
    select.innerHTML = (hasCurrent ? '' : '<option value="">' + placeholder + '</option>') + groups.join('');
    select.disabled = selectable.length === 0;
    select.value = hasCurrent ? currentValue : '';
    if (hint) {
      const active = LSET.getActiveProvider();
      if (hasCurrent && active) {
        hint.textContent = '当前使用 ' + active.name + ' · ' + settings.activeModel + '；景别/造型识别与 AI 优化都会调用它。';
      } else if (selectable.length) {
        hint.textContent = '请选择一个可用模型；景别/造型识别与 AI 优化都会调用它。';
      } else {
        hint.textContent = '还没有可用模型：请为提供方填写 API Key 并保存。';
      }
    }
  }

  function renderProviderList() {
    const settings = LSET.getSettings();
    const list = $('providerList');
    if (!list) return;
    if (!settings.providers.length) {
      list.innerHTML = '<p class="field-note">还没有提供方，从下方添加。</p>';
      return;
    }
    list.innerHTML = settings.providers.map(function (provider) {
      const ready = providerIsReady(provider);
      const active = provider.id === settings.activeProviderId;
      return '<div class="provider-item' + (provider.id === editingProviderId ? ' is-selected' : '') + (ready ? ' is-ready' : '') + '"' +
        ' data-provider="' + esc(provider.id) + '" role="button" tabindex="0">' +
        '<span class="provider-item-dot"></span>' +
        '<span class="provider-item-main"><strong>' + esc(provider.name) + '</strong>' +
        '<small>' + esc(protocolName(provider.protocol)) + ' · ' + esc(provider.models.length ? provider.models.join(', ') : '未配置模型') + '</small></span>' +
        (active ? '<span class="provider-item-flag">使用中</span>' : '') + '</div>';
    }).join('');
  }

  function fillBuiltinSelect() {
    const select = $('builtinProviderSelect');
    if (!select) return;
    const existing = LSET.getSettings().providers.map(function (p) { return p.builtinId; });
    const available = LSET.BUILTIN_PROVIDERS.filter(function (b) { return existing.indexOf(b.id) === -1; });
    select.innerHTML = available.length
      ? available.map(function (b) { return '<option value="' + esc(b.id) + '">' + esc(b.name) + '</option>'; }).join('')
      : '<option value="">内置提供方已全部添加</option>';
    const addBtn = $('addBuiltinBtn');
    if (addBtn) addBtn.disabled = available.length === 0;
  }

  function fillProtocolSelect() {
    const select = $('editProtocol');
    if (!select) return;
    select.innerHTML = LSET.PROTOCOLS.map(function (p) {
      return '<option value="' + esc(p.id) + '">' + esc(p.name) + '</option>';
    }).join('');
  }

  function setProviderStatus(message, kind) {
    const box = $('providerStatus');
    if (!box) return;
    if (!message) { box.hidden = true; box.textContent = ''; box.className = 'provider-status'; return; }
    box.hidden = false;
    box.textContent = message;
    box.className = 'provider-status' + (kind ? ' is-' + kind : '');
  }

  function showProviderEditor(id, isNew) {
    editingProviderId = id;
    isNewProvider = Boolean(isNew);
    if (window.LLMTrace) window.LLMTrace.clear('settings');
    const provider = id ? LSET.getProvider(id) : null;
    const empty = $('providerDetailEmpty');
    const editor = $('providerEditor');
    if (empty) empty.hidden = Boolean(provider || isNew);
    if (editor) editor.hidden = !(provider || isNew);
    if (!provider && !isNew) { renderProviderList(); return; }

    const key = provider ? LSET.getKey(provider.id) : '';
    $('editorKind').textContent = isNew ? 'CUSTOM PROVIDER' : (provider.builtinId ? 'BUILTIN PROVIDER' : 'CUSTOM PROVIDER');
    $('editorTitle').textContent = isNew ? '自定义提供方' : provider.name;
    $('providerActiveBadge').hidden = !provider || provider.id !== LSET.getSettings().activeProviderId;
    $('editProviderId').value = provider ? provider.id : '';
    $('editProviderId').disabled = !isNew;
    $('editProviderName').value = provider ? provider.name : '';
    $('editBaseURL').value = provider ? provider.baseURL : '';
    $('editProtocol').value = provider ? provider.protocol : 'openai-completions';
    $('editApiKey').value = '';
    $('editModels').value = provider ? provider.models.join('\n') : '';
    $('editKeyHint').textContent = key
      ? '已保存密钥：' + LSET.maskKey(key) + '。留空表示沿用。'
      : '密钥只写：保存后只显示脱敏描述，不会回显明文。';
    $('removeProviderBtn').hidden = isNew;
    $('clearKeyBtn').hidden = isNew || !key;
    setProviderStatus('');
    renderProviderList();
  }

  function readProviderForm() {
    return {
      id: $('editProviderId').value,
      name: $('editProviderName').value,
      baseURL: $('editBaseURL').value,
      protocol: $('editProtocol').value,
      models: $('editModels').value.split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean)
    };
  }

  function saveProviderFromForm() {
    const form = readProviderForm();
    const key = $('editApiKey').value.trim();
    let provider;
    if (isNewProvider) {
      if (!/^[a-z0-9][a-z0-9_-]{0,39}$/.test(form.id)) {
        setProviderStatus('Provider ID 需以小写字母或数字开头，只用小写字母、数字、- 或 _。', 'error'); return;
      }
      if (!form.baseURL) { setProviderStatus('请填写 Base URL。', 'error'); return; }
      if (!form.models.length) { setProviderStatus('请至少填写一个模型 ID。', 'error'); return; }
      provider = LSET.addCustom(form);
      if (!provider) { setProviderStatus('添加失败：Provider ID 可能已被占用。', 'error'); return; }
    } else {
      provider = LSET.updateProvider(editingProviderId, form);
      if (!provider) { setProviderStatus('保存失败：请检查输入。', 'error'); return; }
    }
    if (key) LSET.setKey(provider.id, key);
    isNewProvider = false;
    editingProviderId = provider.id;
    fillBuiltinSelect();
    showProviderEditor(provider.id, false);
    renderActiveModelSelect();
    renderSettingsSummary();
    showToast('提供方已保存');
  }

  async function discoverModels() {
    const form = readProviderForm();
    const id = editingProviderId;
    if (!id) { setProviderStatus('请先保存提供方。', 'error'); return; }
    const key = $('editApiKey').value.trim();
    if (key) LSET.setKey(id, key);
    const Trace = window.LLMTrace;
    if (Trace) Trace.clear('settings');
    setProviderStatus('正在查询可用模型…');
    revealTraceSlot('settingsTrace');
    try {
      const ids = await LCLI.discoverModels(id, {
        traceChannel: Trace ? 'settings' : '',
        traceMode: 'discover',
        traceTitle: '获取可用模型列表',
        tracePrepare: '已读取提供方配置，准备查询模型列表接口'
      });
      if (!ids.length) {
        if (Trace) {
          const round = Trace.last('settings');
          if (round) {
            Trace.addStep(round, { key: 'apply', label: '填入模型列表', status: 'error', detail: '端点未返回任何模型 ID，需要手动填写' });
          }
        }
        setProviderStatus('端点未返回模型列表，请手动填写模型 ID。', 'error'); return;
      }
      $('editModels').value = ids.join('\n');
      if (Trace) {
        const round = Trace.last('settings');
        if (round) {
          Trace.addStep(round, { key: 'apply', label: '填入模型列表', status: 'done', detail: '已填入 ' + ids.length + ' 个模型 ID（点「保存提供方」后生效）' });
        }
      }
      setProviderStatus('找到 ' + ids.length + ' 个模型，已填入下方（记得点“保存提供方”）。', 'ok');
    } catch (error) {
      setProviderStatus(error.message || String(error), 'error');
    }
  }

  async function testProviderConnection() {
    const key = $('editApiKey').value.trim();
    const id = editingProviderId;
    if (!id) { setProviderStatus('请先保存提供方。', 'error'); return; }
    if (key) LSET.setKey(id, key);
    const form = readProviderForm();
    const model = form.models[0];
    const Trace = window.LLMTrace;
    if (Trace) Trace.clear('settings');
    setProviderStatus('正在测试连接…');
    revealTraceSlot('settingsTrace');
    try {
      const reply = await LCLI.testConnection(id, model, {
        traceChannel: Trace ? 'settings' : '',
        traceMode: 'test',
        traceTitle: '测试模型连接 · ' + (model || '未填写模型'),
        tracePrepare: '发送最小对话请求（max_tokens=16）验证端点、密钥与模型'
      });
      if (Trace) {
        const round = Trace.last('settings');
        if (round) {
          Trace.addStep(round, { key: 'apply', label: '检查连通性', status: 'done', detail: '连接成功，模型返回：' + reply.slice(0, 80) });
        }
      }
      setProviderStatus('连接成功 · ' + model + ' · 返回：' + reply.slice(0, 80), 'ok');
    } catch (error) {
      setProviderStatus(error.message || String(error), 'error');
    }
  }

  function renderSettingsSummary() {
    const settings = LSET.getSettings();
    const provider = LSET.getActiveProvider();
    const badge = $('activeModelBadge');
    if (!badge) return;
    if (provider && settings.activeModel) {
      badge.textContent = provider.name + ' · ' + settings.activeModel;
      badge.hidden = false;
    } else {
      badge.hidden = true;
    }
  }

  function openModelSettings() {
    fillBuiltinSelect();
    fillProtocolSelect();
    const settings = LSET.getSettings();
    $('settingTemperature').value = settings.temperature;
    $('settingMaxTokens').value = settings.maxTokens;
    const first = settings.providers[0];
    showProviderEditor(first ? first.id : null, false);
    renderActiveModelSelect();
    $('modelSettingsModal').hidden = false;
    document.body.style.overflow = 'hidden';
    refreshLlmTraces();
  }

  function closeModelSettings() {
    $('modelSettingsModal').hidden = true;
    document.body.style.overflow = '';
    renderSettingsSummary();
    // 配置可能在设置面板里变化，结果页的 AI 区块标签需要同步刷新。
    if (currentStep === STEPS.length - 1) renderResult();
  }

  function bindModelSettingsEvents() {
    if ($('railModelSettingsBtn')) $('railModelSettingsBtn').addEventListener('click', openModelSettings);
    if ($('closeModelSettings')) $('closeModelSettings').addEventListener('click', closeModelSettings);
    if ($('doneModelSettings')) $('doneModelSettings').addEventListener('click', closeModelSettings);
    if ($('modelSettingsModal')) {
      $('modelSettingsModal').addEventListener('click', function (event) {
        if (event.target === $('modelSettingsModal')) closeModelSettings();
      });
    }
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && $('modelSettingsModal') && !$('modelSettingsModal').hidden) closeModelSettings();
    });

    if ($('providerList')) {
      $('providerList').addEventListener('click', function (event) {
        const item = event.target.closest('[data-provider]');
        if (item) showProviderEditor(item.getAttribute('data-provider'), false);
      });
    }
    if ($('activeModelSelect')) {
      $('activeModelSelect').addEventListener('change', function (event) {
        const value = event.target.value;
        if (!value) return;
        const parts = value.split('::');
        const pid = parts[0];
        const model = parts.slice(1).join('::');
        if (!LSET.setActive(pid, model)) { showToast('切换模型失败，请重新选择'); renderActiveModelSelect(); return; }
        renderActiveModelSelect();
        renderProviderList();
        renderSettingsSummary();
        if (editingProviderId && $('providerActiveBadge')) {
          $('providerActiveBadge').hidden = editingProviderId !== pid;
        }
        if (currentStep === STEPS.length - 1) renderResult();
        const active = LSET.getActiveProvider();
        showToast('已切换模型：' + (active ? active.name : pid) + ' · ' + model);
      });
    }
    if ($('addBuiltinBtn')) {
      $('addBuiltinBtn').addEventListener('click', function () {
        const id = $('builtinProviderSelect').value;
        if (!id) return;
        const provider = LSET.addBuiltin(id);
        if (!provider) { showToast('该提供方已添加'); return; }
        fillBuiltinSelect();
        showProviderEditor(provider.id, false);
        renderActiveModelSelect();
        renderSettingsSummary();
        showToast('已添加 ' + provider.name);
      });
    }
    if ($('showCustomFormBtn')) {
      $('showCustomFormBtn').addEventListener('click', function () { showProviderEditor(null, true); });
    }
    if ($('saveProviderBtn')) $('saveProviderBtn').addEventListener('click', saveProviderFromForm);
    if ($('discoverModelsBtn')) $('discoverModelsBtn').addEventListener('click', discoverModels);
    if ($('testConnectionBtn')) $('testConnectionBtn').addEventListener('click', testProviderConnection);
    if ($('clearKeyBtn')) {
      $('clearKeyBtn').addEventListener('click', function () {
        if (!editingProviderId) return;
        LSET.setKey(editingProviderId, '');
        $('editApiKey').value = '';
        $('editKeyHint').textContent = '密钥已清除，请重新填写。';
        renderProviderList();
        renderActiveModelSelect();
        showToast('密钥已清除');
      });
    }
    if ($('removeProviderBtn')) {
      $('removeProviderBtn').addEventListener('click', function () {
        if (!editingProviderId) return;
        if (!window.confirm('确定删除这个提供方及其密钥？')) return;
        LSET.removeProvider(editingProviderId);
        editingProviderId = null;
        fillBuiltinSelect();
        const settings = LSET.getSettings();
        showProviderEditor(settings.providers[0] ? settings.providers[0].id : null, false);
        renderActiveModelSelect();
        renderSettingsSummary();
        showToast('提供方已删除');
      });
    }
    if ($('saveOptionsBtn')) {
      $('saveOptionsBtn').addEventListener('click', function () {
        LSET.setOptions({ temperature: $('settingTemperature').value, maxTokens: $('settingMaxTokens').value });
        showToast('调用参数已保存');
      });
    }
  }

  /* ---------------------- AI optimization ------------------------- */

  let aiResultText = '';
  let aiBusy = false;

  const AI_SYSTEM_PROMPT = [
    'You are an expert prompt engineer for MiniMax H3 video generation.',
    'Rewrite and polish the user-supplied H3 prompt so it is more precise, cinematic and internally consistent.',
    'Keep the exact same multi-shot structure: [Shot N] blocks with At MM:SS.mmm timecodes, the subject/motion descriptions, environment sound and non-diegetic music fields.',
    'If the prompt uses Ref2VA six-field structure, keep those field names intact.',
    'Keep all descriptions about an adult woman only. Do not add new characters.',
    'Preserve every hard constraint (framing, camera move, duration, aspect, reference relationships). Do not introduce contradictions.',
    'Prefer concise, concrete, film-language wording over vague adjectives. Output only the improved prompt with no explanation, no headings other than the original structure, and no code fences.'
  ].join(' ');

  function aiOptimizeHtml() {
    const provider = LSET.getActiveProvider();
    const settings = LSET.getSettings();
    const ready = LSET.isConfigured();
    const label = ready ? (provider.name + ' · ' + settings.activeModel) : '尚未配置模型';
    const error = aiInlineError ? '<div class="ai-inline-error">' + esc(aiInlineError) + '</div>' : '';
    const result = aiResultText
      ? '<div class="ai-result"><div class="ai-result-head"><strong>AI 优化版</strong>' +
        '<button class="btn btn-ghost btn-small" type="button" data-act="ai-copy">复制</button></div>' +
        '<pre>' + esc(aiResultText) + '</pre></div>'
      : '';
    const busy = aiBusy ? ' disabled' : '';
    return '<div class="ai-optimize">' +
      '<div class="ai-optimize-head"><div><h4>用 AI 优化提示词</h4>' +
        '<p>当前模型：' + esc(label) + ' · 会把上方英文 H3 提示词发送给该模型润色</p></div>' +
        '<div class="ai-optimize-actions">' +
        (ready ? '' : '<button class="btn btn-ghost btn-small" type="button" data-act="open-settings">去配置模型</button>') +
        (ready ? '<button class="btn btn-ghost btn-small" type="button" data-act="open-settings">切换模型</button>' : '') +
        '<button class="btn btn-primary btn-small" type="button" data-act="ai-optimize"' + busy + '>' +
        (aiBusy ? '优化中…' : (aiResultText ? '重新优化' : '用 AI 优化')) + '</button>' +
        '</div></div>' +
      '<div class="llm-trace-slot" id="optimizeTrace" data-llm-trace="optimize"></div>' +
      error + result + '</div>';
  }

  let aiInlineError = '';

  async function runAiOptimize() {
    const Trace = window.LLMTrace;
    if (Trace) Trace.clear('optimize');
    if (!LSET.isConfigured()) {
      aiInlineError = '请先在「模型设置」中启用一个提供方并填入 API Key。';
      if (Trace) {
        Trace.errorRound('optimize', {
          title: 'AI 优化 H3 提示词',
          kind: 'config',
          systemPrompt: AI_SYSTEM_PROMPT,
          userPrompt: lastResult ? lastResult.en.text : '',
          error: aiInlineError,
          stepLabel: '检查模型配置',
          stepDetail: '尚未配置可用的模型，未发送请求'
        });
      }
      renderResult();
      return;
    }
    if (!lastResult) return;
    aiBusy = true;
    aiInlineError = '';
    aiResultText = '';
    renderResult();
    try {
      const settings = LSET.getSettings();
      const improved = await LCLI.chat(
        settings.activeProviderId,
        settings.activeModel,
        AI_SYSTEM_PROMPT,
        lastResult.en.text,
        {
          traceChannel: 'optimize',
          traceMode: 'optimize',
          traceTitle: 'AI 优化 H3 提示词',
          tracePrepare: '已整理系统提示词与英文 H3 提示词（共 ' + (AI_SYSTEM_PROMPT.length + lastResult.en.text.length) + ' 字符）'
        }
      );
      aiResultText = improved;
      if (Trace) {
        const round = Trace.last('optimize');
        if (round) {
          Trace.addStep(round, {
            key: 'apply',
            label: '写入「AI 优化版」',
            status: 'done',
            detail: '已生成 ' + improved.length + ' 字符优化提示词，可在下方复制使用'
          });
        }
      }
      showToast('AI 优化完成');
    } catch (error) {
      aiInlineError = error && error.message ? error.message : String(error);
    } finally {
      aiBusy = false;
      renderResult();
    }
  }

  /* ---------------------- copy / download ------------------------- */

  function fallbackCopy(text) {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-1000px';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (error) { ok = false; }
    document.body.removeChild(textarea);
    return ok;
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (error) { /* fall through */ }
    return fallbackCopy(text);
  }

  function downloadResult() {
    if (!lastResult) return;
    const lines = [];
    lines.push('MINIMAX H3 HOT DANCE STORYBOARD STUDIO');
    lines.push('Model: MiniMax H3');
    lines.push('Aspect: ' + state.aspect + ' / Duration: ' + state.duration + 's');
    lines.push('Storyboard: ' + lastResult.storyboard.template.name + ' / ' + lastResult.meta.shotCount + ' shots');
    if (state.refMode !== 'none') {
      const mode = ENGINE.getRefMode(state.refMode);
      lines.push('Reference mode: ' + (mode ? mode.nameEn : state.refMode));
      if (state.refMode === 'multi_ref') {
        lines.push('Reference roles: ' + ENGINE.getMultiRefPlan(state).map(function (item) {
          return item.roleInfo.nameEn + '(' + item.pictureLabel + ')';
        }).join(', '));
      }
    }
    lines.push('');
    lines.push('--- 分镜表 ---');
    lastResult.storyboard.plan.forEach(function (item) {
      lines.push('Shot ' + item.number + ' | ' + item.timeCode + ' | ' + item.range + ' | ' + item.framing.name +
        ' | ' + shotActionText(item) + ' | ' + item.camera.name + ' | 交接：' + (item.shot.handoff || '稳定姿势接续'));
    });
    lines.push('');
    lines.push('--- 中文分镜稿 ---');
    lines.push(lastResult.zh.text);
    lines.push('');
    lines.push('--- English (H3) ---');
    lines.push(lastResult.en.text);
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'h3-dance-storyboard-' + state.aspect.replace(':', 'x') + '.txt';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
    showToast('TXT 已开始下载');
  }

  /* ---------------------- events ---------------------------------- */

  function bindEvents() {
    bindModelSettingsEvents();
    bindProjectEvents();
    $('stepper').addEventListener('click', function (event) {
      const tab = event.target.closest('.step-tab');
      if (tab) setStep(Number(tab.getAttribute('data-step')), { scroll: false });
    });
    $('prevBtn').addEventListener('click', function () {
      if (currentStep > 0) setStep(currentStep - 1, { scroll: true });
    });
    $('nextBtn').addEventListener('click', function () {
      if (currentStep < STEPS.length - 1) setStep(currentStep + 1, { scroll: true });
    });
    $('generateBtn').addEventListener('click', function () {
      if (currentStep === STEPS.length - 1) downloadResult();
      else setStep(STEPS.length - 1, { scroll: true });
    });
    $('resetBtn').addEventListener('click', resetAll);
    $('recognizeBtn').addEventListener('click', runRecognition);
    $('includeAudio').addEventListener('change', function (event) {
      state.includeAudio = event.target.checked;
      sync();
    });
    $('bpmSelect').addEventListener('change', function (event) { setSimple('bpm', Number(event.target.value)); });
    $('lensSelect').addEventListener('change', function (event) { setSimple('lensId', event.target.value); });
    $('finalHold').addEventListener('change', function (event) { setSimple('finalHold', event.target.checked); });
    $('recommendMovesBtn').addEventListener('click', recommendMoves);

    const bodyGroup = $('bodyGroup');
    if (bodyGroup) {
      bodyGroup.addEventListener('click', function (event) {
        const modeBtn = event.target.closest('[data-body-mode]');
        if (modeBtn && !modeBtn.disabled) {
          setBodyMode(modeBtn.getAttribute('data-body-mode'));
          return;
        }
        const optBtn = event.target.closest('[data-body-param]');
        if (optBtn && !optBtn.disabled) {
          setBodyParam(optBtn.getAttribute('data-body-param'), optBtn.getAttribute('data-body-option'));
        }
      });
    }

    CUSTOM_FIELDS.forEach(function (field) {
      const input = $(field.inputId);
      if (!input) return;
      input.addEventListener('input', function () {
        state[field.textKey] = input.value.slice(0, 200);
        saveState();
        renderSidebar();
      });
      input.addEventListener('change', function () {
        state[field.textKey] = input.value.replace(/\s+/g, ' ').trim().slice(0, 200);
        input.value = state[field.textKey];
        saveState();
        renderSidebar();
        renderCustomEntry(field, customEntryLocked(field));
      });
    });

    document.addEventListener('click', function (event) {
      const saveBtn = event.target.closest('[data-custom-save]');
      if (saveBtn && !saveBtn.disabled) {
        saveCustomField(saveBtn.getAttribute('data-custom-save'));
        return;
      }
      const applyBtn = event.target.closest('[data-custom-apply]');
      if (applyBtn && !applyBtn.disabled) {
        applySavedCustomField(applyBtn.getAttribute('data-custom-apply'), applyBtn.getAttribute('data-custom-id'));
        return;
      }
      const removeBtn = event.target.closest('[data-custom-remove]');
      if (removeBtn && !removeBtn.disabled) {
        removeSavedCustomField(removeBtn.getAttribute('data-custom-remove'), removeBtn.getAttribute('data-custom-id'));
      }
    });

    $('shotList').addEventListener('change', function (event) {
      const input = event.target.closest('[data-shot-field]');
      if (!input) return;
      updateShotField(Number(input.getAttribute('data-shot-index')), input.getAttribute('data-shot-field'), input.value);
    });

    $('referenceSlots').addEventListener('click', function (event) {
      const button = event.target.closest('[data-ref-action]');
      if (!button) return;
      const action = button.getAttribute('data-ref-action');
      const key = button.getAttribute('data-ref-key');
      if (action === 'upload') uploadReferenceSlot(key);
      else if (action === 'remove') removeReferenceSlot(key);
      else if (action === 'add-slot') addMultiRefSlot();
      else if (action === 'remove-slot') removeMultiRefSlot(Number(button.getAttribute('data-ref-slot')));
    });
    $('referenceSlots').addEventListener('change', function (event) {
      const select = event.target.closest('[data-ref-role]');
      if (select) setMultiRefRole(Number(select.getAttribute('data-ref-role')), select.value);
    });
    $('refImageInput').addEventListener('change', handleReferenceFile);

    document.addEventListener('click', function (event) {
      const action = event.target.closest('[data-action]');
      if (action && action.getAttribute('data-action') === 'switch-character') switchToCharacter();
      const jump = event.target.closest('[data-look-jump]');
      if (jump) {
        const target = $(jump.getAttribute('data-look-jump'));
        if (target && target.scrollIntoView) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });

    $('resultArea').addEventListener('click', async function (event) {
      const button = event.target.closest('[data-act]');
      if (!button || !lastResult) return;
      const act = button.getAttribute('data-act');
      if (act === 'copy') {
        const lang = button.getAttribute('data-lang');
        const data = lastResult[lang];
        if (!data) return;
        const ok = await copyText(data.text);
        showToast(ok ? (lang === 'zh' ? '中文分镜稿已复制' : 'H3 提示词已复制') : '复制失败，请手动选择文本');
      } else if (act === 'download') {
        downloadResult();
      } else if (act === 'back') {
        setStep(STEPS.length - 2, { scroll: true });
      } else if (act === 'open-settings') {
        openModelSettings();
      } else if (act === 'ai-optimize') {
        runAiOptimize();
      } else if (act === 'ai-copy') {
        if (!aiResultText) return;
        const ok = await copyText(aiResultText);
        showToast(ok ? 'AI 优化版已复制' : '复制失败，请手动选择文本');
      }
    });

    window.addEventListener('hashchange', function () {
      const index = parseHash();
      if (index !== null && index !== currentStep) {
        currentStep = index;
        render();
        centerActiveStep('smooth');
      }
    });

    const retryBtn = $('serviceRetryBtn');
    if (retryBtn) {
      retryBtn.addEventListener('click', function () {
        if (!window.ServiceMonitor) return;
        retryBtn.disabled = true;
        retryBtn.textContent = '检测中…';
        Promise.resolve(window.ServiceMonitor.checkNow()).then(function (info) {
          retryBtn.disabled = false;
          retryBtn.textContent = '立即重试';
          renderServiceStatus(info);
          if (!info || info.state !== 'online') showToast('仍无法连接本地服务');
        }, function () {
          retryBtn.disabled = false;
          retryBtn.textContent = '立即重试';
          showToast('仍无法连接本地服务');
        });
      });
    }
  }

  function init() {
    state = ENGINE.normalizeState(state);
    if (window.LLMTrace) window.LLMTrace.onChange(queueTraceRefresh);
    buildStepper();
    bindEvents();
    const hashStep = parseHash();
    if (hashStep !== null) currentStep = hashStep;
    render();
    updateHash();
    centerActiveStep('auto');
    renderSettingsSummary();
    renderActiveProject();
    if (window.ServiceMonitor) {
      window.ServiceMonitor.onChange(handleServiceChange);
      window.ServiceMonitor.start();
    } else {
      renderServiceStatus({
        state: window.location && window.location.protocol === 'file:' ? 'file' : 'offline',
        reason: window.location && window.location.protocol === 'file:' ? '' : '监测模块未加载',
        origin: window.location ? (window.location.origin || window.location.href || '') : ''
      });
    }
  }

  init();
})();
