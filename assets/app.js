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
  const APP_VERSION = '0.1.0';
  const BUILD_STAMP = '20261222t';
  const GITHUB_REPO = 'jamesjiang8280/dance_video_prompt_generator';
  const GITHUB_API = 'https://api.github.com/repos/' + GITHUB_REPO;
  const VERSION_CACHE_KEY = 'h3-version-check-v1';
  const BPM_OPTIONS = [70, 80, 85, 90, 100, 105, 110, 115, 120, 125, 130];

  const ASPECT_NAMES = {
    '1:1': 'Square（方形）',
    '2:3': 'Portrait Photo（竖构图）',
    '3:2': 'Photo（横构图）',
    '3:4': 'Portrait Standard（竖版）',
    '4:3': 'Standard（横版）',
    '9:16': 'Portrait Widescreen（竖屏宽幅）',
    '16:9': 'Widescreen（横屏宽幅）',
    '21:9': 'Ultrawide（超宽银幕）'
  };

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
      desc: '舞种决定推荐动作、BPM 和默认配乐；背景音乐风格可单独选择。视觉气质、辣度与表情是「全局默认」，表情还可在下方或 07 分镜逐镜覆盖。辣度只改变语气、眼神与镜头张力，不改变成年边界。',
      footer: '切换舞种会更新推荐动作；BPM 与音乐风格默认跟随舞种，可单独调整。'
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
      title: '定下主景别与主运镜的全局默认',
      desc: '主景别、机位角度、主运镜、速度与焦段均可自由选择；主景别 / 主运镜 / 速度是「全局默认」，可一键套用到全部镜头，也可保留 07 分镜的逐镜设置。',
      footer: '所有景别与运镜都可搭配；逐镜精修集中在 07 分镜的镜头卡里。'
    },
    {
      short: '动作', kicker: 'STEP 06 / MOTION',
      title: '先选全局动作池（上限由镜头数决定）',
      desc: '选导演模板或自由组合动作：可选数量按分镜镜头数设置（每镜 1–2 个动作，最多 镜头数 × 2 个）。这里的动作是全局动作池，选定后会自动填入 07 分镜的镜头卡，再到 07 逐镜精修中调整每镜动作。导演模板只设置动作风格（舞种、BPM 与动作链），不改视频时长。',
      footer: '动作在 07 分镜的镜头卡中按镜安排；视频时长沿用步骤 01 的选择。'
    },
    {
      short: '分镜', kicker: 'STEP 07 / STORYBOARD',
      title: '逐镜精修：每张镜头卡配完该镜所有字段',
      desc: '选结构与镜头数，再在每张镜头卡完成逐镜精修：景别、运镜、表情、速度、站位、转场与动作。镜头数决定上一步动作库上限（每镜 1–2 个动作，最多 镜头数 × 2 个）；缩小镜头数会裁掉超出上限的动作，并在提示中列出被移除的动作。',
      footer: '每次切镜都要带来新主体、新空间或新状态；动作已在 06 选好，这里逐镜安排。'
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
  // gate: no local project (or no active project / service offline) blocks the workspace
  let projectGate = { state: 'checking', count: 0, error: '' };
  let projectCheckSeq = 0;
  const refImages = {
    first: null,
    last: null,
    character: null
  };
  // Reference audio lives only in memory (blob URL); config stores metadata only.
  let audioRefBlobUrl = '';
  // Motion-reference video is also memory-only; config keeps name/duration only.
  let videoMotionUrl = '';
  // Lead performer reference image for video_motion mode; memory-only blob URL.
  let videoSubjectUrl = '';
  // Style-recognition clip + decoded buffer live only in memory (never saved).
  let musicRecBlobUrl = '';
  let musicRecAudioBuffer = null;
  let recognizingMusic = false;

  const $ = function (id) { return document.getElementById(id); };

  /* ----------------- global default / per-shot sync ---------------- */

  // 02 表情、05 主景别 / 主运镜 / 速度是「全局默认」。07 的镜头卡可以逐镜覆盖；
  // 修改全局值后若仍有镜头不跟随，就在字段下方给「仅改全局默认 / 全部套用新全局值」
  // 两个选择，并提供常驻的批量套用按钮。
  let pendingGlobalChoice = '';
  const GLOBAL_SYNC = [
    {
      key: 'expression', label: '表情', choiceId: 'expressionChoice',
      differs: function (shot) { return Boolean(shot.expressionId && shot.expressionId !== 'auto'); },
      describe: function (count) { return count + ' 个镜头单独设置了表情，不跟随全局默认'; },
      apply: function (shot) { shot.expressionId = 'auto'; },
      valueLabel: function () {
        const item = ENGINE.getExpressions().find(function (x) { return x.id === state.expressionId; });
        return item ? item.name : '跟随辣度';
      },
      toast: function (count) { return '已将全局表情套用到全部镜头（清除 ' + count + ' 个单独设置）'; }
    },
    {
      key: 'framing', label: '景别', choiceId: 'framingChoice',
      differs: function (shot) { return shot.framing !== state.framing; },
      describe: function (count) { return count + ' 个镜头的景别与全局主景别不同'; },
      apply: function (shot) { shot.framing = state.framing; },
      valueLabel: function () { const item = ENGINE.getFraming(state.framing); return item ? item.name : '—'; },
      toast: function (count) { return '已将主景别套用到全部镜头（更新 ' + count + ' 个镜头）'; }
    },
    {
      key: 'camera', label: '运镜', choiceId: 'cameraChoice',
      differs: function (shot) { return shot.cameraId !== state.cameraId; },
      describe: function (count) { return count + ' 个镜头的运镜与全局主运镜不同'; },
      apply: function (shot) { shot.cameraId = state.cameraId; },
      valueLabel: function () {
        if (state.cameraId === 'custom') return '自定义运镜';
        const item = ENGINE.getCamera(state.cameraId);
        return item ? item.name : '—';
      },
      toast: function (count) { return '已将主运镜套用到全部镜头（更新 ' + count + ' 个镜头）'; }
    },
    {
      key: 'speed', label: '速度', choiceId: 'speedChoice',
      differs: function (shot) { return Boolean(shot.speedId && shot.speedId !== 'auto'); },
      describe: function (count) { return count + ' 个镜头单独设置了运镜速度，不跟随全局默认'; },
      apply: function (shot) { shot.speedId = 'auto'; },
      valueLabel: function () {
        const item = ENGINE.getShotSpeeds().find(function (x) { return x.id === state.cameraSpeedId; });
        return item ? item.name : '自动';
      },
      toast: function (count) { return '已将全局运镜速度套用到全部镜头（清除 ' + count + ' 个单独设置）'; }
    }
  ];

  function globalSyncConfig(key) {
    return GLOBAL_SYNC.find(function (item) { return item.key === key; }) || null;
  }

  function globalShotList() {
    return state.storyboard && Array.isArray(state.storyboard.shots) ? state.storyboard.shots : [];
  }

  function globalSyncCount(config) {
    return globalShotList().filter(function (shot) { return config.differs(shot); }).length;
  }

  function noteGlobalChange(key) {
    if (!globalSyncConfig(key)) return;
    pendingGlobalChoice = key;
  }

  function renderGlobalChoices() {
    GLOBAL_SYNC.forEach(function (config) {
      const box = $(config.choiceId);
      if (!box) return;
      if (pendingGlobalChoice !== config.key) { box.hidden = true; box.innerHTML = ''; return; }
      const count = globalSyncCount(config);
      if (!count) { box.hidden = true; box.innerHTML = ''; return; }
      box.hidden = false;
      box.innerHTML =
        '<div class="global-choice-copy"><strong>已更新全局' + esc(config.label) + '：' + esc(config.valueLabel()) + '</strong>' +
          '<span>' + esc(config.describe(count)) + '</span></div>' +
        '<div class="global-choice-actions">' +
          '<button class="btn btn-small btn-ghost" type="button" data-global-choice="keep" data-global-field="' + esc(config.key) + '">仅改全局默认</button>' +
          '<button class="btn btn-small btn-primary" type="button" data-global-choice="apply" data-global-field="' + esc(config.key) + '">全部套用新全局值</button>' +
        '</div>';
    });
  }

  function applyGlobalToAllShots(key) {
    const config = globalSyncConfig(key);
    if (!config) return;
    const shots = globalShotList();
    if (!shots.length) return;
    const count = globalSyncCount(config);
    if (!count) {
      pendingGlobalChoice = '';
      render();
      showToast('全部镜头当前已与全局' + config.label + '一致');
      return;
    }
    shots.forEach(function (shot) { config.apply(shot); });
    pendingGlobalChoice = '';
    sync({ toast: config.toast(count) });
  }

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

  // Project context switch must not leak model conversations (including the
  // expanded reasoning text) from one project into another.
  function clearProjectTraces() {
    if (!window.LLMTrace) {
      document.querySelectorAll('[data-llm-trace]').forEach(function (slot) {
        slot.innerHTML = '';
        slot.hidden = true;
      });
      return;
    }
    window.LLMTrace.resetAll();
    refreshLlmTraces();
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
        '。命令行窗口已关闭或本地服务端口已停止监听；新建、打开、保存与删除项目都会失败，请重新运行启动脚本（端口 16678），恢复后会自动重新检测。';
    }
  }

  function handleServiceChange(info) {
    const prev = lastServiceState;
    const next = info ? info.state : '';
    lastServiceState = next;
    renderServiceStatus(info);
    if (prev === 'offline' && next === 'online') showToast('本地服务已恢复');
    else if (prev && prev !== 'offline' && next === 'offline') showToast('服务中断：本地服务已停止');
    if (next === 'online' && projectGate.state === 'offline') {
      checkLocalProjects();
    } else if (next === 'offline' && projectGate.state !== 'ready' && projectGate.state !== 'checking') {
      projectGate = { state: 'offline', count: 0, error: info && info.reason ? info.reason : '无法连接本地服务' };
      renderProjectGate();
    }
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
    const monitorState = window.ServiceMonitor && typeof window.ServiceMonitor.getState === 'function'
      ? window.ServiceMonitor.getState().state : '';
    if (!PM.isOnline() && monitorState !== 'checking') {
      showToast('项目操作需要本地服务在线，请先运行启动脚本');
      return false;
    }
    return true;
  }

  function isProjectGateBlocked() {
    return projectGate.state !== 'ready';
  }

  function projectGateViewModel() {
    const count = projectGate.count || 0;
    if (projectGate.state === 'empty') {
      return {
        kicker: 'LOCAL PROJECT REQUIRED',
        title: '请先新建项目',
        desc: '本地 Proj 文件夹里还没有项目。从 01 目标到 08 提示词的所有配置都会保存在项目里，因此需要先新建一个项目，才能继续操作。',
        points: [
          '项目保存在应用目录下的 Proj/ 文件夹，配置文件名为「项目名-日期_时间-config.md」',
          '创建时会立即写入当前 01–08 步的全部配置，之后可随时用右上角「保存项目」更新',
          '参考图与音频仅在当前页面生效，不会写入配置，加载项目后重新选择即可'
        ],
        actions: [{ action: 'new', label: '＋ 新建项目', primary: true }],
        note: '新建项目后工作区会自动解锁。'
      };
    }
    if (projectGate.state === 'no-active') {
      return {
        kicker: 'SELECT A PROJECT',
        title: '请先打开或新建项目',
        desc: '本地已有 ' + count + ' 个项目。打开一个已有项目继续编辑，或新建项目后再继续。',
        points: [
          '打开项目会还原 01–08 步完整配置与自定义库',
          '顶栏「保存项目」只写入当前已打开的项目',
          '删除项目会移除 Proj/ 下对应文件夹，且不可恢复'
        ],
        actions: [
          { action: 'open', label: '打开已有项目', primary: true },
          { action: 'new', label: '＋ 新建项目', primary: false }
        ],
        note: '创建或加载项目后工作区会自动解锁；参考图与音频需重新选择。'
      };
    }
    if (projectGate.state === 'offline') {
      const isFile = window.location && window.location.protocol === 'file:';
      return {
        kicker: 'LOCAL SERVICE REQUIRED',
        title: '无法读取本地项目',
        desc: isFile
          ? '当前是直接打开 index.html 的本地文件模式，无法读写 Proj 文件夹。请改用 start-mac.command（macOS）或 start.bat（Windows）启动本地服务后再继续。'
          : '无法连接本地服务，暂时不能确认 Proj 文件夹中的项目。请确认命令行窗口仍在运行（端口 16678），然后点击重试。',
        points: [
          '项目的新建、打开、保存与删除都需要本地服务在线',
          '本地服务恢复后会自动重新检测，无需刷新页面'
        ],
        actions: [{ action: 'retry', label: '重试检测', primary: true }],
        note: projectGate.error ? '错误信息：' + projectGate.error : '启动脚本固定使用端口 16678。'
      };
    }
    return {
      kicker: 'CHECKING LOCAL PROJECTS',
      title: '正在检查本地项目…',
      desc: '正在读取 Proj 文件夹中的项目列表，请稍候。',
      points: [],
      actions: [],
      note: '检查完成后会提示新建或打开项目。'
    };
  }

  function syncProjectGateControls() {
    const locked = isProjectGateBlocked();
    document.querySelectorAll('.step-tab').forEach(function (tab) {
      tab.disabled = locked;
      tab.setAttribute('aria-disabled', locked ? 'true' : 'false');
      if (locked) tab.tabIndex = -1;
      else tab.removeAttribute('tabindex');
    });
    const prevBtn = $('prevBtn');
    if (prevBtn) prevBtn.disabled = locked || currentStep === 0;
    const nextBtn = $('nextBtn');
    if (nextBtn) {
      const last = currentStep === STEPS.length - 1;
      nextBtn.hidden = last;
      nextBtn.disabled = locked || last;
    }
    const generateBtn = $('generateBtn');
    if (generateBtn) generateBtn.disabled = locked;
    const resetBtn = $('resetBtn');
    if (resetBtn) resetBtn.disabled = locked;
  }

  function renderProjectGate() {
    const gate = $('projectGate');
    const blocked = isProjectGateBlocked();
    document.body.classList.toggle('project-gate-open', blocked);
    if (gate) {
      gate.hidden = !blocked;
      if (blocked) {
        const vm = projectGateViewModel();
        gate.setAttribute('aria-label', '项目准入：' + vm.title);
        gate.innerHTML =
          '<div class="project-gate-card' + (projectGate.state === 'checking' ? ' is-checking' : '') + '">' +
            '<div class="project-gate-head">' +
              '<span class="project-gate-mark" aria-hidden="true">' +
                (projectGate.state === 'offline' ? '!' : (projectGate.state === 'empty' ? '＋' : 'H3')) +
              '</span>' +
              '<div>' +
                '<p class="eyebrow">' + esc(vm.kicker) + '</p>' +
                '<h2 id="projectGateTitle">' + esc(vm.title) + '</h2>' +
              '</div>' +
            '</div>' +
            '<p class="project-gate-desc">' + esc(vm.desc) + '</p>' +
            (vm.points.length ? '<ul class="project-gate-points">' + vm.points.map(function (point) {
              return '<li>' + esc(point) + '</li>';
            }).join('') + '</ul>' : '') +
            (vm.actions.length ? '<div class="project-gate-actions">' + vm.actions.map(function (item) {
              return '<button class="btn ' + (item.primary ? 'btn-primary' : 'btn-ghost') +
                '" type="button" data-gate-action="' + esc(item.action) + '">' + esc(item.label) + '</button>';
            }).join('') + '</div>' : '') +
            '<p class="project-gate-note">' + esc(vm.note) + '</p>' +
          '</div>';
      } else {
        gate.innerHTML = '';
      }
    }
    syncProjectGateControls();
  }

  function markProjectReady() {
    const wasBlocked = isProjectGateBlocked();
    projectCheckSeq += 1;
    projectGate = { state: 'ready', count: Math.max(projectGate.count || 0, 1), error: '' };
    renderProjectGate();
    if (wasBlocked) {
      renderFooter();
      if (currentStep === STEPS.length - 1) renderResult();
    }
  }

  async function checkLocalProjects() {
    const PM = window.ProjectManager;
    const seq = ++projectCheckSeq;
    if (!PM) {
      projectGate = { state: 'offline', count: 0, error: '项目管理模块未加载' };
      renderProjectGate();
      return;
    }
    projectGate = { state: 'checking', count: projectGate.count || 0, error: '' };
    renderProjectGate();
    try {
      const data = await PM.list();
      if (seq !== projectCheckSeq) return;
      const projects = Array.isArray(data && data.projects) ? data.projects : [];
      if (activeProject) {
        const matched = projects.find(function (item) {
          return item.folder === activeProject.folder && item.hasConfig;
        });
        if (!matched) {
          activeProject = null;
          try { window.localStorage.removeItem(PROJECT_KEY); } catch (error) { /* ignore */ }
          clearProjectSession();
          renderActiveProject();
        } else if (matched.configFile && matched.configFile !== activeProject.configFile) {
          activeProject = { folder: matched.folder, configFile: matched.configFile };
          try { window.localStorage.setItem(PROJECT_KEY, JSON.stringify(activeProject)); } catch (error) { /* ignore */ }
          renderActiveProject();
        }
      }
      if (activeProject) {
        projectGate = { state: 'ready', count: projects.length, error: '' };
      } else {
        projectGate = { state: projects.length ? 'no-active' : 'empty', count: projects.length, error: '' };
      }
      renderProjectGate();
    } catch (error) {
      if (seq !== projectCheckSeq) return;
      projectGate = { state: 'offline', count: 0, error: error && error.message ? error.message : String(error) };
      renderProjectGate();
    }
  }

  function nameOf(lookup, id) {
    const item = lookup(id);
    return item && item.name ? item.name : String(id || '');
  }

  function projectSummaryRows(sourceState) {
    const s = ENGINE.normalizeState(sourceState || state);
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
        ' · 环境声 ' + (s.includeAudio ? '开启' : '关闭') + ' · 参考图 ' + ((s.multiRefs || []).length) + ' 张' +
        (s.refMode === 'video_motion' && s.videoMotionRef && s.videoMotionRef.name
          ? ' · 动作参考视频 ' + s.videoMotionRef.name : '') +
        (s.refMode === 'video_motion' && s.videoSubjectRef && s.videoSubjectRef.name
          ? ' · 人物主角参考 ' + s.videoSubjectRef.name : '')],
      ['02 气质', (genre ? genre.name : s.genreId) + ' · ' + (heat ? heat.name : s.heat) +
        ' · ' + (expression ? expression.name : s.expressionId) + ' · ' + s.bpm + ' BPM' +
        ' · 配乐 ' + (function () {
          const ms = DATA.musicStyles.find(function (m) { return m.id === s.musicStyleId; }) || {};
          if (ms.useAudioRef) {
            return (s.audioRef && s.audioRef.source !== 'none')
              ? '完全使用参考音频 1（<Audio 1>）'
              : ms.name + '（未上传，回退跟随舞种） · ' + (s.bgmInstrumental !== false ? '纯音乐' : '可含人声');
          }
          const resolved = ENGINE.resolveMusicStyle(s);
          const name = resolved.custom ? resolved.en : (ms.name || s.musicStyleId);
          return name + ' · ' + (s.bgmInstrumental !== false ? '纯音乐' : '可含人声');
        })() +
        ' · 音频参考 ' + (s.audioRef && s.audioRef.source !== 'none'
          ? (s.audioRef.purpose === 'bridge' ? '段落衔接' : '跟着跳') + '·' +
            (s.audioRef.source === 'video' ? '视频提取' : '音频文件') + '（' + (s.audioRef.name || '未命名') + '）' +
            (s.audioRef.analysis && s.audioRef.analysis.bpm ? ' · 识别 ' + s.audioRef.analysis.bpm + ' BPM' : '')
          : '无')],
      ['03 造型', nameOf(ENGINE.getOutfit, s.outfitId) + ' / ' + nameOf(ENGINE.getHair, s.hairId) +
        ' / ' + nameOf(ENGINE.getMakeup, s.makeupId) + (body.summary ? ' · ' + body.summary : '')],
      ['04 舞台', nameOf(ENGINE.getScene, s.sceneId) + ' / ' + nameOf(ENGINE.getLighting, s.lightingId) +
        ' / ' + nameOf(ENGINE.getColor, s.colorId)],
      ['05 镜头', nameOf(ENGINE.getFraming, ENGINE.getEffectiveFraming(s)) +
        ' · ' + nameOf(ENGINE.getAngle, ENGINE.getEffectiveAngle(s)) +
        ' · ' + nameOf(ENGINE.getCamera, ENGINE.getEffectiveCamera(s)) +
        ' · ' + nameOf(ENGINE.getLens, ENGINE.getEffectiveLens(s))],
      ['06 动作', moves + ' · ' + nameOf(ENGINE.getStartPose, s.startPoseId) +
        ' · 结尾定格 ' + (s.finalHold ? '开' : '关') + (preset ? ' · 模板 ' + preset.name : '')],
      ['07 分镜', s.storyboard.shotCount + ' 镜 · ' + (template ? template.name : '') + (shots ? ' · ' + shots : '')],
      ['08 提示词', '按以上配置重新生成 · ' + s.storyboard.shotCount + ' 段时间线 · ' + (s.aspect)]
    ];
  }

  function projectResultText(sourceState, options) {
    const config = options || {};
    const target = sourceState || state;
    const result = config.fresh
      ? ENGINE.generate(target)
      : (currentStep === STEPS.length - 1 && lastResult ? lastResult : ENGINE.generate(target));
    if (!result) return '';
    let text = 'English · H3\n' + (result.en && result.en.text ? result.en.text : '') +
      '\n\n中文分镜稿\n' + (result.zh && result.zh.text ? result.zh.text : '');
    if (!config.fresh && aiResultText) text += '\n\nAI 优化版\n' + aiResultText;
    return text;
  }

  function buildProjectMarkdown(projectName, options) {
    const PM = window.ProjectManager;
    const config = options || {};
    const sourceState = config.state || state;
    const normalized = ENGINE.normalizeState(sourceState);
    return PM.buildMarkdown(projectName, normalized, {
      summary: projectSummaryRows(normalized),
      customLibrary: window.CustomLibrary && window.CustomLibrary.snapshot ? window.CustomLibrary.snapshot() : null,
      resultText: projectResultText(normalized, config)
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
        sub: '项目会以文件夹形式保存到应用根目录的 Proj 文件夹，并写入一套全新的默认 01–08 步配置。',
        foot: '不会沿用当前页面或其他项目的选择、参考图、AI 识别/优化结果与模型对话记录；创建后请避免手动改名。'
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
        '<p class="field-note">创建时会把全新默认配置写入 <code>项目名-时间戳-config.md</code>；旧项目的任何内容与模型思考过程都不会带入。</p>' +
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
      const freshState = ENGINE.makeDefaultState();
      const markdown = buildProjectMarkdown(name, { state: freshState, fresh: true });
      const response = await PM.create(name, markdown);
      setActiveProject(response.project.name, response.project.configFile);
      closeProjectModal();
      markProjectReady();
      resetWorkspaceState({ scrollBehavior: 'auto' });
      showToast('项目已创建：' + response.project.name + '（全新配置，未沿用旧项目内容）');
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
      clearProjectSession();
      setActiveProject(folder, response.project ? response.project.configFile : '');
      markProjectReady();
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
      const removedActive = Boolean(activeProject && activeProject.folder === folder);
      await window.ProjectManager.remove(folder);
      if (removedActive) {
        setActiveProject(null);
        clearProjectSession();
      }
      renderProjectModal('delete');
      showToast('项目已删除：' + folder);
      if (removedActive) checkLocalProjects();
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

    const gate = $('projectGate');
    if (gate) gate.addEventListener('click', function (event) {
      const button = event.target.closest('[data-gate-action]');
      if (!button) return;
      const action = button.getAttribute('data-gate-action');
      if (action === 'new') openProjectModal('new');
      else if (action === 'open') openProjectModal('open');
      else if (action === 'retry') {
        if (window.ServiceMonitor && typeof window.ServiceMonitor.checkNow === 'function') {
          window.ServiceMonitor.checkNow();
        }
        checkLocalProjects();
      }
    });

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
    if (isProjectGateBlocked()) return;
    const next = Math.max(0, Math.min(STEPS.length - 1, index));
    const changed = next !== currentStep;
    currentStep = next;
    pendingGlobalChoice = '';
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
    const parts = [];
    let lastGroup = null;
    items.forEach(function (item) {
      if (options.groupBy) {
        const group = options.groupBy(item);
        if (group && group !== lastGroup) {
          lastGroup = group;
          const label = (options.groupLabels && options.groupLabels[group]) || group;
          parts.push('<div class="choice-group-title">' + esc(label) + '</div>');
        }
      }
      const id = String(item.id);
      const selected = options.isSelected(item);
      const status = options.getStatus ? options.getStatus(item) : { ok: true, reason: '' };
      const badges = options.getBadges ? options.getBadges(item, selected) : [];
      if (!status.ok && status.reason) badges.push({ text: status.reason, className: 'tag-warn' });
      const subtitle = options.getSub ? options.getSub(item) : (item.nameEn || '');
      const description = options.getDesc ? options.getDesc(item) : (item.desc || '');
      const swatch = options.getSwatch ? options.getSwatch(item) : '';
      parts.push('<button type="button" class="choice-card ' + (selected ? 'is-selected ' : '') +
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
      '</button>');
    });
    el.innerHTML = parts.join('');
    el.querySelectorAll('.choice-card').forEach(function (button) {
      button.addEventListener('click', function () {
        if (!button.disabled) options.onSelect(button.getAttribute('data-id'));
      });
    });
  }

  function renderSimpleOptions(el, dataKey, field, options) {
    if (!el) return;
    const items = DATA[dataKey] || [];
    renderChoiceGrid(el, items, {
      isSelected: function (item) { return item.id === state[field]; },
      onSelect: function (id) { setSimple(field, id); },
      getSub: function (item) { return item.nameEn || ''; },
      getBadges: function (item) {
        return options && options.badges ? options.badges(item) : [];
      }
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
    const lightingGroups = DATA.lightingGroups || [];
    renderChoiceGrid($(field.gridId), items, {
      isSelected: function (item) { return item.id === state[field.idKey]; },
      onSelect: opts.onSelect || function (id) { setSimple(field.idKey, id); },
      getStatus: function (item) {
        if (opts.getStatus) return opts.getStatus(item);
        return { ok: true, reason: '' };
      },
      getSwatch: function (item) { return item.swatch; },
      groupBy: field.name === 'lighting' ? function (item) { return item.group || null; } : null,
      groupLabels: lightingGroups.reduce(function (acc, group) {
        acc[group.id] = group.name + ' · ' + group.nameEn;
        return acc;
      }, {})
    });
    renderCustomEntry(field, false);
  }

  function renderPills(el, items, selectedValue, onSelect) {
    if (!el) return;
    el.innerHTML = items.map(function (item) {
      const selected = String(item.value) === String(selectedValue);
      return '<button type="button" class="pill ' + (selected ? 'is-selected' : '') +
        '" data-value="' + esc(item.value) + '" aria-pressed="' + (selected ? 'true' : 'false') +
        '" title="' + esc(item.title || item.label) + '"' +
        (item.title ? ' aria-label="' + esc(item.title) + '"' : '') + '>' +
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
    if (state.refMode === 'video_motion' && id !== 'video_motion') {
      clearVideoMotionRef();
      clearVideoSubjectRef();
    }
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

  function isCinematicIdeaActive(item) {
    return state.cameraId === item.cameraId &&
      (state.cameraSpeedId || 'auto') === item.speedId &&
      state.lightingId === item.lightingId &&
      state.lightShapeId === item.lightShapeId;
  }

  function applyCinematicIdea(id) {
    const idea = ENGINE.getCinematicIdeas().find(function (item) { return item.id === id; });
    if (!idea) return;
    state = ENGINE.applyCinematicIdea(state, idea);
    sync({ toast: '已套用剧情运镜：' + idea.name + ' · 动作链保持不变' });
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
    if (field === 'expressionId') noteGlobalChange('expression');
    else if (field === 'framing') noteGlobalChange('framing');
    else if (field === 'cameraSpeedId') noteGlobalChange('speed');
    let toast = '';
    if (field === 'duration') {
      const maxMoves = ENGINE.getMaxMoves(state);
      const dropped = state.moves.slice(maxMoves);
      if (dropped.length) {
        toast = '时长缩短后镜头数上限为 ' + Math.floor(maxMoves / 2) + ' 镜：动作上限 ' + maxMoves + ' 个，已移除动作：' +
          droppedMoveNames(dropped) + '；可回 06 动作库重选';
      }
    }
    sync({ toast: toast });
  }

  function updateFirstShotCamera() {
    const first = state.storyboard && state.storyboard.shots && state.storyboard.shots[0];
    if (!first || !ENGINE.shotCameraAllowed(state, state.cameraId, first.framing)) return;
    first.cameraId = state.cameraId;
  }

  function setMainCamera(id, options) {
    const changed = state.cameraId !== id || !state.cameraMainSet;
    state.cameraId = id;
    state.cameraMainSet = true;
    updateFirstShotCamera();
    if (changed) noteGlobalChange('camera');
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

  function droppedMoveNames(ids) {
    return (ids || []).map(function (id) {
      const move = ENGINE.getMove(id);
      return move ? move.name : id;
    }).join('、');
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
    const dropped = state.moves.slice(maxMoves);
    const trimmed = dropped.length > 0;
    ENGINE.syncMovesToStoryboard(state);
    sync({
      toast: '已套用分镜结构：' + template.name +
        (trimmed ? '（' + nextCount + ' 镜上限 ' + maxMoves + ' 个动作，已移除：' + droppedMoveNames(dropped) + '）' : '')
    });
  }

  function setShotCount(value) {
    const template = ENGINE.getStoryboardTemplate(state.storyboard.templateId);
    if (template.single) return;
    const n = Math.max(2, Math.min(ENGINE.maxShots(state.duration), Number(value)));
    const maxMoves = ENGINE.maxMovesForShots(n);
    const dropped = state.moves.slice(maxMoves);
    const trimmed = dropped.length > 0;
    state.storyboard.shotCount = n;
    state.storyboard.shots = ENGINE.buildStoryboardShots(state, template.id, n);
    ENGINE.syncMovesToStoryboard(state);
    sync({
      toast: trimmed
        ? '已改为 ' + n + ' 镜：动作上限 ' + maxMoves + ' 个（每镜 1–2 个），已移除动作：' + droppedMoveNames(dropped) + '；可回 06 动作库重选'
        : ''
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
    } else if (field === 'transition') {
      shot.transition = value;
    } else if (field === 'expressionId') {
      if (!ENGINE.getExpressions().some(function (item) { return item.id === value; })) return;
      shot.expressionId = value;
    } else if (field === 'speedId') {
      if (!ENGINE.getShotSpeeds().some(function (item) { return item.id === value; })) return;
      shot.speedId = value;
    } else if (field === 'position') {
      shot.position = value;
    } else if (field === 'focus' || field === 'handoff') {
      shot[field] = value.slice(0, 160);
    }
    sync();
  }

  // Transient data belongs to the active project session, never to another
  // project. Model traces are cleared through resetAll() so the expanded
  // reasoning text is removed from both memory and localStorage.
  function clearProjectSession() {
    clearAllReferenceImages();
    clearAudioBlobUrl();
    clearVideoMotionRef();
    lastResult = null;
    aiResultText = '';
    aiInlineError = '';
    recognizing = false;
    recognizingMusic = false;
    clearProjectTraces();
  }

  function resetWorkspaceState(options) {
    const config = options || {};
    state = ENGINE.makeDefaultState();
    currentStep = 0;
    clearProjectSession();
    if (config.render !== false) {
      render();
      saveState();
      updateHash();
      centerActiveStep('auto');
      window.scrollTo({ top: 0, behavior: config.scrollBehavior || 'auto' });
    }
  }

  function resetAll() {
    if (isProjectGateBlocked()) { showToast('请先新建或打开项目，再重置当前项目配置'); return; }
    if (!window.confirm('重置当前所有选择？')) return;
    resetWorkspaceState({ scrollBehavior: 'smooth' });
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
    if (state.refMode === 'video_motion') {
      const video = hasVideoMotionRef() ? '已选择动作参考视频：' + state.videoMotionRef.name : '尚未选择动作参考视频';
      const subject = state.videoSubjectRef && state.videoSubjectRef.name
        ? '已选择人物主角参考：' + state.videoSubjectRef.name : '尚未选择人物主角参考';
      return video + '；' + subject + '。';
    }
    const keys = getReferenceKeysForMode();
    if (!keys.length) return '';
    const loaded = keys.filter(function (key) { return Boolean(refImages[key]); }).length;
    return '已选参考图 ' + loaded + ' / ' + keys.length + ' 张。';
  }

  /* ------------------ video motion reference ----------------------- */

  function clearVideoMotionRef() {
    if (videoMotionUrl) {
      try { window.URL.revokeObjectURL(videoMotionUrl); } catch (error) { /* noop */ }
      videoMotionUrl = '';
    }
    state.videoMotionRef = { name: '', duration: 0, size: 0 };
  }

  function formatVideoSize(bytes) {
    const value = Number(bytes) || 0;
    if (value < 1024 * 1024) return Math.max(1, Math.round(value / 1024)) + ' KB';
    return (value / (1024 * 1024)).toFixed(1) + ' MB';
  }

  function applyVideoMotionRef(file, url, duration) {
    videoMotionUrl = url;
    state.videoMotionRef = {
      name: String(file.name || '动作参考视频').slice(0, 120),
      duration: Number.isFinite(Number(duration)) ? Math.max(0, Number(duration)) : 0,
      size: Number(file.size) || 0
    };
    sync({ toast: '动作参考视频已加载（仅本机预览）' });
  }

  function handleVideoMotionFile(event) {
    const input = event.target;
    const file = input.files && input.files[0];
    input.value = '';
    if (!file) return;
    if (!/^video\//.test(file.type) && !/\.(mp4|mov|webm|m4v|mkv)$/i.test(file.name)) {
      showToast('请选择视频文件（mp4 / mov / webm 等）');
      return;
    }
    const url = window.URL.createObjectURL(file);
    const probe = document.createElement('video');
    probe.preload = 'metadata';
    probe.muted = true;
    const done = function (duration) {
      probe.removeAttribute('src');
      applyVideoMotionRef(file, url, duration);
    };
    probe.onloadedmetadata = function () { done(probe.duration); };
    probe.onerror = function () {
      try { window.URL.revokeObjectURL(url); } catch (error) { /* noop */ }
      showToast('无法读取该视频，请更换文件重试');
    };
    probe.src = url;
    probe.load();
  }

  function renderVideoMotionRef() {
    const group = $('videoMotionGroup');
    if (!group) return;
    const active = state.refMode === 'video_motion';
    group.hidden = !active;
    if (!active) return;
    const ref = state.videoMotionRef || {};
    const hint = $('videoMotionHint');
    if (hint) {
      if (!videoMotionUrl && ref.name) {
        hint.textContent = '需重新选择本地视频（配置保留 ' + ref.name + '）';
      } else if (ref.name) {
        hint.textContent = ref.duration ? '已选择 · ' + (Math.round(ref.duration * 10) / 10) + ' 秒' : '已选择 · 时长未知';
      } else {
        hint.textContent = '尚未选择视频';
      }
    }
    const card = $('videoMotionCard');
    if (!card) return;
    if (!videoMotionUrl || !ref.name) {
      card.innerHTML = '<div class="video-motion-empty"><strong>' +
        (ref.name ? '当前会话未加载视频，请重新选择' : '尚未选择动作参考视频') + '</strong>' +
        '<span>' + (ref.name
          ? '配置已保留 ' + esc(ref.name) + '，提示词仍按该参考写入；本地视频文件不会保存。'
          : '选择一段舞蹈视频；提示词会要求复刻其中人物的姿势与动作轨迹。') + '</span>' +
        '<button class="btn btn-small btn-primary" type="button" data-video-motion-action="choose">选择视频</button></div>';
      return;
    }
    card.innerHTML = '<div class="video-motion-preview"><video src="' + esc(videoMotionUrl) +
      '" controls playsinline preload="metadata" aria-label="动作参考视频预览"></video>' +
      '<div class="video-motion-meta"><strong>' + esc(ref.name) + '</strong>' +
      '<span>' + (ref.duration ? (Math.round(ref.duration * 10) / 10) + ' 秒 · ' : '') +
      formatVideoSize(ref.size) + ' · 仅本机预览</span>' +
      '<div class="video-motion-actions">' +
      '<button class="btn btn-small btn-ghost" type="button" data-video-motion-action="choose">更换视频</button>' +
      '<button class="btn btn-small btn-ghost" type="button" data-video-motion-action="remove">移除</button>' +
      '</div></div></div>';
  }

  function openVideoMotionPicker() {
    const input = $('videoMotionInput');
    if (!input) return;
    input.value = '';
    input.click();
  }

  /* ------------------ video motion subject (lead performer) --------- */

  function clearVideoSubjectRef() {
    if (videoSubjectUrl) {
      try { window.URL.revokeObjectURL(videoSubjectUrl); } catch (error) { /* noop */ }
      videoSubjectUrl = '';
    }
    state.videoSubjectRef = { name: '', size: 0 };
  }

  function applyVideoSubjectRef(file, url) {
    videoSubjectUrl = url;
    state.videoSubjectRef = {
      name: String(file.name || '人物主角参考').slice(0, 120),
      size: Number(file.size) || 0
    };
    sync({ toast: '人物主角参考图已加载（仅本机预览）' });
  }

  function handleVideoSubjectFile(event) {
    const input = event.target;
    const file = input.files && input.files[0];
    input.value = '';
    if (!file) return;
    if (!/^image\//.test(file.type) && !/\.(png|jpe?g|webp|gif|bmp|avif)$/i.test(file.name)) {
      showToast('请选择图片文件（png / jpg / webp 等）');
      return;
    }
    const url = window.URL.createObjectURL(file);
    const probe = new Image();
    probe.onload = function () { applyVideoSubjectRef(file, url); };
    probe.onerror = function () {
      try { window.URL.revokeObjectURL(url); } catch (error) { /* noop */ }
      showToast('无法读取该图片，请更换文件重试');
    };
    probe.src = url;
  }

  function renderVideoSubjectRef() {
    const group = $('videoSubjectGroup');
    if (!group) return;
    const active = state.refMode === 'video_motion';
    group.hidden = !active;
    if (!active) return;
    const ref = state.videoSubjectRef || {};
    const hint = $('videoSubjectHint');
    if (hint) {
      if (!videoSubjectUrl && ref.name) hint.textContent = '需重新选择本地图片（配置保留 ' + ref.name + '）';
      else if (ref.name) hint.textContent = '已选择 · <Picture 1>';
      else hint.textContent = '可选 · 指定成片主角形象';
    }
    const card = $('videoSubjectCard');
    if (!card) return;
    if (!videoSubjectUrl || !ref.name) {
      card.innerHTML = '<div class="video-subject-empty"><strong>' +
        (ref.name ? '当前会话未加载图片，请重新选择' : '尚未选择人物主角参考图') + '</strong>' +
        '<span>' + (ref.name
          ? '配置已保留 ' + esc(ref.name) + '，提示词仍按 <Picture 1> 写入；本地图片文件不会保存。'
          : '选择一张人物图片作为成片主角；视频只提供动作参考，人物形象以这里为准。') + '</span>' +
        '<button class="btn btn-small btn-primary" type="button" data-video-subject-action="choose">选择图片</button></div>';
      return;
    }
    card.innerHTML = '<div class="video-subject-preview"><img src="' + esc(videoSubjectUrl) +
      '" alt="人物主角参考图预览" class="video-subject-thumb">' +
      '<div class="video-subject-meta"><strong>' + esc(ref.name) + '</strong>' +
      '<span>' + formatVideoSize(ref.size) + ' · 作为 <Picture 1> 写入提示词 · 仅本机预览</span>' +
      '<div class="video-subject-actions">' +
      '<button class="btn btn-small btn-ghost" type="button" data-video-subject-action="choose">更换图片</button>' +
      '<button class="btn btn-small btn-ghost" type="button" data-video-subject-action="remove">移除</button>' +
      '</div></div></div>';
  }

  function openVideoSubjectPicker() {
    const input = $('videoSubjectInput');
    if (!input) return;
    input.value = '';
    input.click();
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
    $('modelHint').textContent = '5–15 秒 · ' + platform.aspects.join(' / ') + ' · ' + platform.note;

    renderPills($('durationGrid'), platform.durations.map(function (duration) {
      return { value: duration, label: duration + ' 秒' };
    }), state.duration, function (value) { setSimple('duration', Number(value)); });

    renderPills($('aspectGrid'), platform.aspects.map(function (aspect) {
      const name = ASPECT_NAMES[aspect];
      return { value: aspect, label: aspect, title: name ? aspect + ' · ' + name : aspect };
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
    else if (state.refMode === 'video_motion') refNote += ' 提示词会要求复刻视频中人物的姿势、肢体轨迹与动作节奏，尽量相同或高度近似；造型、舞台与镜头仍按后续步骤设置。';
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
    renderVideoMotionRef();
    renderVideoSubjectRef();
    $('audioToggleRow').hidden = false;
    $('includeAudio').checked = Boolean(state.includeAudio);
  }

  function renderMood() {
    renderSimpleOptions($('visualMoodGrid'), 'visualMoods', 'visualMoodId');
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
    renderShotExpressionList();

    const values = BPM_OPTIONS.concat([Number(state.bpm)]).filter(function (value, index, array) {
      return array.indexOf(value) === index;
    }).sort(function (a, b) { return a - b; });
    populateSelect($('bpmSelect'), values.map(function (value) { return { value: value, label: value + ' BPM' }; }), state.bpm);
    renderMusic();
    if (window.StagePreview) {
      window.StagePreview.attachGrid($('visualMoodGrid'));
      window.StagePreview.attachGrid($('expressionGrid'));
    }
  }

  function renderMusic() {
    const ref = state.audioRef || { source: 'none' };
    const hasRef = ref.source !== 'none';
    renderChoiceGrid($('musicStyleGrid'), DATA.musicStyles, {
      isSelected: function (item) { return item.id === state.musicStyleId; },
      onSelect: setMusicStyle,
      getSub: function (item) { return item.nameEn; },
      getSwatch: function (item) { return item.color; },
      getBadges: function (item) {
        if (item.auto) return [{ text: '跟随舞种', className: 'tag-muted' }];
        if (item.useAudioRef) {
          return hasRef
            ? [{ text: '使用 <Audio 1>', className: 'tag-accent' }]
            : [{ text: '需先上传音频参考', className: 'tag-warn' }];
        }
        return [];
      }
    });
    const refHint = $('musicAudioRefHint');
    if (refHint) {
      if (state.musicStyleId === 'use_audio_ref') {
        refHint.hidden = false;
        refHint.textContent = hasRef
          ? '已上传「' + (ref.name || '参考音频 1') + '」：成片音轨将完全使用它（<Audio 1>），不再另外创作配乐，提示词里也不叠加环境声或音效。'
          : '还没有上传音频参考：该选项暂按「跟随舞种」生成，请在下方「音频参考」上传音频后自动生效。';
      } else {
        refHint.hidden = true;
        refHint.textContent = '';
      }
    }
    const vocalRow = $('bgmVocalRow');
    const vocalInput = $('bgmInstrumental');
    if (vocalInput) {
      vocalInput.checked = state.bgmInstrumental !== false;
      const fullRefActive = state.musicStyleId === 'use_audio_ref' && hasRef;
      vocalInput.disabled = fullRefActive;
      if (vocalRow) vocalRow.classList.toggle('is-muted', fullRefActive);
      const vocalNote = $('bgmInstrumentalNote');
      if (vocalNote) {
        vocalNote.textContent = fullRefActive
          ? '当前选择「完全使用参考音频1」，成片音轨原样保留，此选项不生效。'
          : '勾选后配乐为纯音乐伴奏，不出现人声、歌词或念白；取消勾选允许人声演唱。';
      }
    }
    const customGroup = $('musicCustomGroup');
    if (customGroup) customGroup.hidden = state.musicStyleId !== 'custom';
    const customInput = $('musicStyleCustom');
    if (customInput && document.activeElement !== customInput) customInput.value = state.musicStyleCustom || '';

    const empty = $('audioRefEmpty');
    const card = $('audioRefCard');
    const purposeBox = $('audioRefPurpose');
    if (empty) empty.hidden = hasRef;
    if (card) card.hidden = !hasRef;
    if (purposeBox) purposeBox.hidden = !hasRef;
    if (hasRef) {
      const nameEl = $('audioRefName');
      const detailEl = $('audioRefDetail');
      const player = $('audioRefPlayer');
      const analysisEl = $('audioRefAnalysis');
      const sourceLabel = ref.source === 'video' ? '视频提取' : '音频文件';
      const duration = ref.duration ? ' · ' + formatAudioDuration(ref.duration) : '';
      const reloadHint = audioRefBlobUrl ? '' : ' · 需重新选择音频以预览';
      if (nameEl) nameEl.textContent = ref.name || '音频参考';
      if (detailEl) detailEl.textContent = sourceLabel + duration + reloadHint;
      if (analysisEl) {
        const a = ref.analysis;
        if (a && (a.bpm || a.key)) {
          const bits = [];
          if (a.bpm) bits.push('约 ' + a.bpm + ' BPM');
          if (a.key) bits.push('调性 ' + a.key);
          if (typeof a.beatStrength === 'number' && a.beatStrength > 0) {
            bits.push('节拍' + (a.beatStrength >= 0.6 ? '清晰' : '较弱'));
          }
          analysisEl.textContent = '本地分析：' + bits.join(' · ');
          analysisEl.hidden = false;
        } else {
          analysisEl.hidden = true;
        }
      }
      document.querySelectorAll('#audioRefPurpose .purpose-btn').forEach(function (btn) {
        btn.classList.toggle('is-active', btn.getAttribute('data-purpose') === (ref.purpose || 'rhythm'));
      });
      if (player) {
        if (audioRefBlobUrl && player.getAttribute('src') !== audioRefBlobUrl) {
          player.setAttribute('src', audioRefBlobUrl);
        } else if (!audioRefBlobUrl && player.getAttribute('src')) {
          player.removeAttribute('src');
        }
      }
    }

    const musicGroup = $('musicGroup');
    const audioGroup = $('audioRefGroup');
    const muted = !state.includeAudio;
    if (musicGroup) musicGroup.classList.toggle('is-muted', muted);
    if (audioGroup) audioGroup.classList.toggle('is-muted', muted);

    renderMusicRecognition();
  }

  function formatAudioDuration(seconds) {
    const value = Math.max(0, Math.round(Number(seconds) || 0));
    const m = Math.floor(value / 60);
    const s = value % 60;
    return m + ':' + String(s).padStart(2, '0');
  }

  function setMusicStyle(id) {
    const style = ENGINE.getMusicStyle(id);
    if (!style) return;
    state.musicStyleId = id;
    const needsRef = style.useAudioRef && (!state.audioRef || state.audioRef.source === 'none');
    sync({ toast: needsRef ? '已选择「' + style.name + '」：请先在下方上传音频参考' : '背景音乐风格：' + style.name });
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
    renderSimpleOptions($('fabricGrid'), 'fabrics', 'fabricId', {
      badges: function (item) { return [{ text: item.desc, className: 'tag-muted' }]; }
    });
    renderSimpleOptions($('accessoryGrid'), 'accessories', 'accessoryId', {
      badges: function (item) { return item.id === 'none' ? [] : [{ text: '动势', className: 'tag-accent' }]; }
    });
    LOOK_CUSTOM_FIELDS.slice(0, 3).forEach(function (field) {
      renderCustomizableGrid(field, false);
    });
    renderBody();
    if (window.LookPreview) {
      ['outfitGrid', 'fabricGrid', 'hairGrid', 'makeupGrid', 'accessoryGrid'].forEach(function (id) {
        window.LookPreview.attachGrid($(id));
      });
      window.LookPreview.attachPills($('bodyParams'), 'body');
      window.LookPreview.attachPills($('bodyModeRow'), 'bodyMode');
    }
  }

  function renderStage() {
    $('stageLock').hidden = true;
    renderSimpleOptions($('stageDepthGrid'), 'stageDepths', 'stageDepthId');
    renderSimpleOptions($('lightShapeGrid'), 'lightShapes', 'lightShapeId');
    LOOK_CUSTOM_FIELDS.slice(3).forEach(function (field) {
      renderCustomizableGrid(field, false);
    });
    if (window.StagePreview) {
      window.StagePreview.attachGrid($('sceneGrid'));
      window.StagePreview.attachGrid($('lightingGrid'));
      window.StagePreview.attachGrid($('colorGrid'));
      window.StagePreview.attachGrid($('stageDepthGrid'));
      window.StagePreview.attachGrid($('lightShapeGrid'));
    }
  }

  function renderCamera() {
    $('cameraLock').hidden = true;
    renderChoiceGrid($('framingGrid'), DATA.framings, {
      isSelected: function (item) { return item.id === state.framing; },
      onSelect: function (id) { setSimple('framing', id); },
      getSwatch: function (item) { return item.color; }
    });
    $('framingNote').textContent = '主景别作为全局默认；可点上方「套用到全部镜头」，或在 07 分镜逐镜覆盖。';

    const angleField = CUSTOM_FIELD_BY_NAME.angle;
    const cameraField = CUSTOM_FIELD_BY_NAME.camera;
    const lensField = CUSTOM_FIELD_BY_NAME.lens;

    renderCustomizableGrid(angleField, false);

    renderCustomizableGrid(cameraField, false, {
      onSelect: function (id) { setMainCamera(id); }
    });
    if (window.CameraPreview) window.CameraPreview.attachGrid($('cameraGrid'));
    $('cameraNote').textContent = '主运镜作为全局默认并自动应用到第 1 镜；可点「套用到全部镜头」，或在 07 分镜逐镜覆盖。自定义文本会写入使用它的镜头。';
    renderSimpleOptions($('speedGrid'), 'shotSpeeds', 'cameraSpeedId');

    const lensOptions = DATA.lenses.map(function (item) {
      return { value: item.id, label: item.name + (item.nameEn && item.id !== 'auto' ? ' · ' + item.nameEn : '') };
    });
    lensOptions.push({ value: 'custom', label: '自定义焦段…' });
    populateSelect($('lensSelect'), lensOptions, state.lensId);
    $('lensSelect').disabled = false;
    renderCustomEntry(lensField, false);

    const dofOptions = DATA.dofs.map(function (item) {
      return { value: item.id, label: item.name + (item.nameEn && item.id !== 'auto' ? ' · ' + item.nameEn : '') };
    });
    populateSelect($('dofSelect'), dofOptions, state.dofId);
    renderSimpleOptions($('focusGrid'), 'focusModes', 'focusModeId');
    renderSimpleOptions($('stabilizationGrid'), 'stabilizations', 'stabilizationId');
    if (window.StagePreview) {
      window.StagePreview.attachGrid($('angleGrid'));
      window.StagePreview.attachGrid($('focusGrid'));
      window.StagePreview.attachGrid($('stabilizationGrid'));
    }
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
    renderSimpleOptions($('moveQualityGrid'), 'moveQualities', 'moveQualityId');
    renderSimpleOptions($('bodyFocusGrid'), 'bodyFocuses', 'bodyFocusId');
    const framing = ENGINE.getFraming(ENGINE.getEffectiveFraming(state));
    const genre = ENGINE.getGenre(state.genreId);
    const recommended = new Set(ENGINE.getMoveRecommendationIds(state));
    const noStartPose = !ENGINE.usesStartPose(state);
    const shotCount = state.storyboard.shotCount;
    const maxMoves = ENGINE.maxMovesForShots(shotCount);

    renderChoiceGrid($('cinematicIdeaGrid'), ENGINE.getCinematicIdeas(), {
      isSelected: isCinematicIdeaActive,
      onSelect: applyCinematicIdea,
      getSub: function (item) { return item.nameEn; },
      getBadges: function (item) {
        return [
          { text: item.mood, className: 'tag-accent' },
          { text: (ENGINE.getCamera(item.cameraId) || { name: '—' }).name, className: '' },
          { text: (ENGINE.getLighting(item.lightingId) || { name: '—' }).name, className: '' }
        ];
      }
    });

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

    $('moveHint').textContent = '每镜 1–2 个动作 · ' + shotCount + ' 镜最多 ' + maxMoves + ' 个 · 当前景别：' + framing.name + ' · 推荐：' + (genre ? genre.name : '—') +
      (hasVideoMotionRef() ? ' · 已启用视频动作参考，复刻视频动作优先。' : '');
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
    $('moveLimitNote').textContent = '上限 = ' + shotCount + ' 镜 × 每镜最多 2 个 = ' + maxMoves + ' 个；这里是全局动作池，选好后到 07 分镜的镜头卡中逐镜安排。';
    if (window.MotionPreview) {
      ['presetGrid', 'cinematicIdeaGrid', 'moveQualityGrid', 'bodyFocusGrid', 'startPoseGrid', 'moveGrid'].forEach(function (id) {
        window.MotionPreview.attachGrid($(id));
      });
    }
    $('finalHold').checked = Boolean(state.finalHold);
    renderShotMoveAssignments();
  }

  function hasVideoMotionRef() {
    return state.refMode === 'video_motion' && Boolean(state.videoMotionRef && state.videoMotionRef.name);
  }

  // 02 气质页的逐镜表情：与 07 分镜页共用 state.storyboard.shots[].expressionId，
  // 因此两处修改天然同步。'auto' 表示跟随 02 页的全局表情选择。
  function renderShotExpressionList() {
    const list = $('shotExpressionList');
    if (!list) return;
    const shots = Array.isArray(state.storyboard.shots) ? state.storyboard.shots : [];
    const expressions = ENGINE.getExpressions();
    const globalExpr = (DATA.expressions || []).find(function (item) { return item.id === state.expressionId; });
    const globalLabel = globalExpr && globalExpr.id !== 'auto' ? globalExpr.name : '跟随辣度';
    const slice = Number(state.duration) / Math.max(1, shots.length);
    const summary = $('shotExpressionSummary');
    if (summary) {
      const overrides = shots.filter(function (shot) { return shot.expressionId && shot.expressionId !== 'auto'; }).length;
      summary.textContent = overrides
        ? overrides + ' 个镜头单独设置，其余跟随全局表情'
        : '可为每个镜头单独指定，默认跟随上面的全局表情';
    }
    list.innerHTML = shots.map(function (shot, index) {
      const options = expressions.map(function (expression) {
        const label = expression.id === 'auto' ? '跟随全局（' + globalLabel + '）' : expression.name;
        return '<option value="' + esc(expression.id) + '"' + (expression.id === (shot.expressionId || 'auto') ? ' selected' : '') + '>' + esc(label) + '</option>';
      }).join('');
      return '<div class="per-shot-expression-row">' +
        '<span class="per-shot-tag">SHOT ' + String(index + 1).padStart(2, '0') + '</span>' +
        '<span class="per-shot-role">' + esc(shot.role || '镜头 ' + (index + 1)) + '</span>' +
        '<span class="per-shot-range">' + esc(secLabel(index * slice) + '–' + secLabel((index + 1) * slice) + 's') + '</span>' +
        '<label class="per-shot-field"><span>表情 / 眼神</span><select data-shot-expression="' + index + '">' + options + '</select></label>' +
        '</div>';
    }).join('');
  }

  // 07 分镜页的逐镜动作分配只读摘要：动作在 06 动作库勾选，这里便于核对每个镜头
  // 已安排的动作（编辑入口统一在 07 逐镜精修的镜头卡）。
  function renderShotMoveAssignments() {
    const list = $('shotMoveList');
    if (!list) return;
    const shots = Array.isArray(state.storyboard.shots) ? state.storyboard.shots : [];
    const slice = Number(state.duration) / Math.max(1, shots.length);
    list.innerHTML = shots.map(function (shot, index) {
      const names = [shot.moveId].concat(shot.extraMoveIds || []).filter(Boolean).map(function (id) {
        const move = ENGINE.getMove(id);
        return move ? move.name : '';
      }).filter(Boolean);
      return '<div class="shot-move-summary-row">' +
        '<span class="shot-no">SHOT ' + String(index + 1).padStart(2, '0') + '</span>' +
        '<strong>' + esc(shot.role || '镜头 ' + (index + 1)) + '</strong>' +
        '<span class="shot-move-summary-range">' + esc(secLabel(index * slice) + '–' + secLabel((index + 1) * slice) + 's') + '</span>' +
        '<span class="shot-move-summary-moves' + (names.length ? '' : ' is-empty') + '">' +
          (names.length ? esc(names.join(' · ')) : '未安排动作') + '</span>' +
      '</div>';
    }).join('');
    const hint = $('shotMoveHint');
    if (hint) hint.textContent = shots.length + ' 镜 · ' + state.moves.length + ' 个已选动作 · 在 07 镜头卡中逐镜安排';
    const note = $('shotMoveNote');
    if (note) {
      note.textContent = hasVideoMotionRef()
        ? '已启用动作参考视频：提示词会优先要求复刻视频中人物的姿势与动作轨迹；这里的动作分配作为辅助强化，直接改上方镜头卡即可调整每镜动作。'
        : '每一镜已安排的动作；同一动作只安排一次，重复选择会自动互换位置。如需增删全局动作，回 06 动作库调整。';
    }
  }

  function secLabel(value) {
    return (Math.round(Number(value) * 10) / 10).toFixed(1);
  }

  function setShotMove(index, slot, value) {
    const shots = Array.isArray(state.storyboard.shots) ? state.storyboard.shots : [];
    const shot = shots[index];
    if (!shot) return;
    if (value && state.moves.indexOf(value) === -1) return;
    const getSlot = function (i, which) {
      const target = shots[i];
      if (!target) return '';
      return which === 'primary' ? (target.moveId || '') : ((target.extraMoveIds || [])[0] || '');
    };
    const setSlot = function (i, which, next) {
      const target = shots[i];
      if (!target) return;
      if (which === 'primary') target.moveId = next;
      else target.extraMoveIds = next ? [next] : [];
    };
    const current = getSlot(index, slot);
    let source = null;
    if (value) {
      for (let i = 0; i < shots.length && !source; i += 1) {
        ['primary', 'extra'].forEach(function (candidate) {
          if (source) return;
          if (i === index && candidate === slot) return;
          if (getSlot(i, candidate) === value) source = { index: i, slot: candidate };
        });
      }
    }
    setSlot(index, slot, value);
    if (source) setSlot(source.index, source.slot, current);
    ENGINE.syncMovesToStoryboard(state);
    sync();
  }

  function renderStoryboard() {
    renderSimpleOptions($('cutRhythmGrid'), 'cutRhythms', 'cutRhythmId');
    const template = ENGINE.getStoryboardTemplate(state.storyboard.templateId);
    const shotCount = state.storyboard.shotCount;
    const maxMoves = ENGINE.maxMovesForShots(shotCount);
    $('storyboardHint').textContent = template.desc + ' 当前 ' + shotCount + ' 镜 → 06 动作库上限 ' + maxMoves + ' 个（每镜 1–2 个动作）；缩小镜头数会移除超出上限的动作。H3 单段建议 5–15 秒；时间码是切点，不是动作时长。';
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
      const expressionOptions = ENGINE.getExpressions().map(function (expression) {
        const label = expression.id === 'auto' ? '跟随全局' : expression.name;
        return '<option value="' + esc(expression.id) + '"' + (expression.id === shot.expressionId ? ' selected' : '') + '>' + esc(label) + '</option>';
      }).join('');
      const speedOptions = ENGINE.getShotSpeeds().map(function (speed) {
        const label = speed.id === 'auto' ? '跟随步骤 05' : speed.name;
        return '<option value="' + esc(speed.id) + '"' + (speed.id === shot.speedId ? ' selected' : '') + '>' + esc(label) + '</option>';
      }).join('');
      const moveOptions = function (selected) {
        let html = '<option value=""' + (selected ? '' : ' selected') + '>不安排</option>';
        state.moves.forEach(function (id) {
          const move = ENGINE.getMove(id);
          if (!move) return;
          html += '<option value="' + esc(id) + '"' + (id === selected ? ' selected' : '') + '>' + esc(move.name) + '</option>';
        });
        return html;
      };
      const primaryMove = shot.moveId || '';
      const extraMove = (shot.extraMoveIds || [])[0] || '';
      const noMoves = state.moves.length === 0;
      const overrideTags = [];
      if (shot.expressionId && shot.expressionId !== 'auto') overrideTags.push('表情');
      if (shot.speedId && shot.speedId !== 'auto') overrideTags.push('速度');
      const overrideHtml = overrideTags.length
        ? '<span class="shot-override-tag" title="这些字段不跟随全局默认值，仅对该镜头生效">单独设置：' + esc(overrideTags.join(' / ')) + '</span>'
        : '';

      return '<div class="shot-card" data-shot-index="' + item.index + '">' +
        '<div class="shot-card-head"><span class="shot-no">SHOT ' + String(item.number).padStart(2, '0') + '</span>' +
          '<span class="shot-role">' + esc(item.role) + '</span>' +
          overrideHtml +
          '<span class="shot-range">' + esc(item.range) + (item.index === 0 ? ' · 开场' : ' · ' + esc(item.timeCode) + ' 切入') + '</span></div>' +
        '<div class="shot-grid">' +
          '<div class="shot-field shot-auto-field"><span>景别 · AI 识别</span><b class="shot-auto-value">' + esc(item.framing.name) + '</b>' +
            '<details class="manual-detail"><summary>手动调整</summary><select data-shot-field="framing" data-shot-index="' + item.index + '">' + framingOptions + '</select></details></div>' +
          '<label class="shot-field"><span>运镜</span><select data-shot-field="cameraId" data-shot-index="' + item.index + '">' + cameraOptions + '</select></label>' +
          '<label class="shot-field"><span>表情</span><select data-shot-field="expressionId" data-shot-index="' + item.index + '">' + expressionOptions + '</select></label>' +
          '<label class="shot-field"><span>速度</span><select data-shot-field="speedId" data-shot-index="' + item.index + '">' + speedOptions + '</select></label>' +
          '<label class="shot-field"><span>站位</span><select data-shot-field="position" data-shot-index="' + item.index + '">' + positionOptions + '</select></label>' +
          '<label class="shot-field shot-field-wide"><span>转场</span><select data-shot-field="transition" data-shot-index="' + item.index + '"' + (item.index === 0 ? ' disabled' : '') + '>' + transitionOptions + '</select></label>' +
        '</div>' +
        '<div class="shot-text-grid">' +
          '<label class="shot-field"><span>画面重点（可选）</span><input type="text" data-shot-field="focus" data-shot-index="' + item.index + '" value="' + esc(shot.focus) + '" placeholder="例：发丝掠过肩头，眼神落在镜头上"></label>' +
          '<label class="shot-field"><span>交接状态（可选）</span><input type="text" data-shot-field="handoff" data-shot-index="' + item.index + '" value="' + esc(shot.handoff) + '" placeholder="例：她背对镜头，右手仍搭在栏杆上"></label>' +
        '</div>' +
        '<div class="shot-action-grid">' +
          '<label class="shot-field"><span>动作 1' + (noMoves ? ' · 先在 06 动作库选择' : '') + '</span>' +
            '<select data-shot-move="' + item.index + '" data-move-slot="primary"' + (noMoves ? ' disabled' : '') + '>' + moveOptions(primaryMove) + '</select></label>' +
          '<label class="shot-field"><span>动作 2（可选）</span>' +
            '<select data-shot-move="' + item.index + '" data-move-slot="extra"' + (noMoves ? ' disabled' : '') + '>' + moveOptions(extraMove) + '</select></label>' +
        '</div>' +
        (item.warning ? '<p class="shot-warning">⚠ ' + esc(item.warning) + '</p>' : '') +
      '</div>';
    }).join('');

    if (window.StagePreview) {
      window.StagePreview.attachGrid($('storyboardTemplateGrid'));
      window.StagePreview.attachGrid($('cutRhythmGrid'));
      window.StagePreview.attachSelect($('shotList'), 'select[data-shot-field="transition"]', 'transition');
    }

    $('storyboardTimeline').innerHTML = plan.map(function (item) {
      return '<div class="timeline-row"><span class="timeline-code">' + esc(item.timeCode) + '</span>' +
        '<span class="timeline-name">镜头 ' + item.number + ' · ' + esc(item.framing.name) +
        (item.index === 0 ? '' : ' · ' + esc(item.transition.name)) + '</span>' +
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
    const locked = isProjectGateBlocked();
    $('prevBtn').disabled = locked || currentStep === 0;
    const last = currentStep === STEPS.length - 1;
    $('nextBtn').hidden = last;
    $('nextBtn').disabled = locked || last;
    $('nextBtn').textContent = currentStep === STEPS.length - 2 ? '生成提示词 →' : '下一步 →';
    $('footerHint').textContent = STEPS[currentStep].footer;
    $('generateBtn').disabled = locked;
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
    renderGlobalChoices();
    renderSidebar();
    const faceAnchorInput = $('faceAnchorInput');
    if (faceAnchorInput && document.activeElement !== faceAnchorInput) faceAnchorInput.value = state.faceAnchor || '';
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

  /* ------------------ version & about ----------------------------- */

  function parseVersion(value) {
    const match = String(value == null ? '' : value).match(/(\d+)\.(\d+)\.(\d+)/);
    return match ? { major: Number(match[1]), minor: Number(match[2]), patch: Number(match[3]), raw: match[0] } : null;
  }

  function compareVersions(a, b) {
    if (!a || !b) return 0;
    if (a.major !== b.major) return a.major > b.major ? 1 : -1;
    if (a.minor !== b.minor) return a.minor > b.minor ? 1 : -1;
    if (a.patch !== b.patch) return a.patch > b.patch ? 1 : -1;
    return 0;
  }

  function versionLabel(value) {
    const parsed = parseVersion(value);
    return parsed ? 'v' + parsed.raw : (value || '—');
  }

  function formatGithubDate(value) {
    if (!value) return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return String(value);
    return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0');
  }

  function githubFetch(path) {
    const controller = new AbortController();
    const timer = window.setTimeout(function () { controller.abort(); }, 9000);
    return window.fetch(GITHUB_API + path, {
      signal: controller.signal,
      cache: 'no-store',
      headers: { Accept: 'application/vnd.github+json' }
    }).then(function (response) {
      if (!response.ok) {
        if (response.status === 403) throw new Error('GitHub 接口访问频率已达上限，请稍后再试');
        if (response.status === 404) throw new Error('仓库不存在或尚未公开');
        throw new Error('GitHub 接口返回 ' + response.status);
      }
      return response.json();
    }).catch(function (error) {
      if (error && error.name === 'AbortError') throw new Error('连接 GitHub 超时，请检查网络后重试');
      if (error && error.message) throw error;
      throw new Error('无法连接 GitHub，请检查网络后重试');
    }).finally(function () { window.clearTimeout(timer); });
  }

  function renderVersionOverview() {
    const box = $('versionOverview');
    if (!box) return;
    let cached = null;
    try {
      const raw = window.localStorage.getItem(VERSION_CACHE_KEY);
      if (raw) cached = JSON.parse(raw);
    } catch (error) { /* ignore */ }
    const checked = cached && cached.checkedAt ? ' · 上次检查 ' + esc(String(cached.checkedAt)) : '';
    box.innerHTML =
      '<div class="version-overview-item"><span>本机版本</span><strong>' + esc(versionLabel(APP_VERSION)) + '</strong></div>' +
      '<div class="version-overview-item"><span>界面构建</span><code>' + esc(BUILD_STAMP) + '</code></div>' +
      '<div class="version-overview-item"><span>GitHub 仓库</span><code>' + esc(GITHUB_REPO) + '</code></div>' +
      '<div class="version-overview-item"><span>检查状态</span><em>' + (cached && cached.status ? esc(String(cached.status)) : '尚未检查') + esc(checked) + '</em></div>';
  }

  function openVersionModal() {
    renderVersionOverview();
    $('versionModal').hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function closeVersionModal() {
    $('versionModal').hidden = true;
    document.body.style.overflow = '';
  }

  function openAboutModal() {
    const grid = $('aboutGrid');
    if (grid) {
      grid.innerHTML =
        '<div class="about-row"><span>当前版本</span><strong>' + esc(versionLabel(APP_VERSION)) + '</strong></div>' +
        '<div class="about-row"><span>界面构建</span><strong>' + esc(BUILD_STAMP) + '</strong></div>' +
        '<div class="about-row"><span>适用模型</span><strong>MiniMax H3</strong></div>' +
        '<div class="about-row"><span>运行方式</span><strong>本地 Web · 需本地服务与项目</strong></div>' +
        '<div class="about-row"><span>GitHub 仓库</span><a href="https://github.com/' + esc(GITHUB_REPO) + '" target="_blank" rel="noopener noreferrer">' + esc(GITHUB_REPO) + ' ↗</a></div>';
    }
    $('aboutModal').hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function closeAboutModal() {
    $('aboutModal').hidden = true;
    document.body.style.overflow = '';
  }

  function cacheVersionStatus(status, detail) {
    try {
      const date = new Date();
      const stamp = date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0') + ' ' +
        String(date.getHours()).padStart(2, '0') + ':' + String(date.getMinutes()).padStart(2, '0');
      window.localStorage.setItem(VERSION_CACHE_KEY, JSON.stringify({ status: status, detail: detail || '', checkedAt: stamp }));
    } catch (error) { /* ignore */ }
  }

  function setVersionLoading(message, button) {
    const result = $('versionResult');
    if (!result) return;
    result.innerHTML = '<p class="version-loading"><span class="version-spinner" aria-hidden="true"></span>' + esc(message) + '</p>';
    if (button) button.disabled = true;
  }

  function setVersionError(message, button) {
    const result = $('versionResult');
    if (!result) return;
    result.innerHTML = '<div class="version-status is-error"><strong>检查失败</strong><p>' + esc(message) + '</p></div>';
    if (button) button.disabled = false;
  }

  function collectReleases(items) {
    const list = Array.isArray(items) ? items : [];
    return list.filter(function (item) { return item && !item.draft; }).map(function (item) {
      return {
        kind: item.prerelease ? '预发布' : 'Release',
        tag: item.tag_name || '',
        name: item.name || item.tag_name || '',
        date: item.published_at || item.created_at || '',
        url: item.html_url || '',
        notes: item.body || ''
      };
    });
  }

  function collectTags(items) {
    const list = Array.isArray(items) ? items : [];
    return list.map(function (item) {
      return {
        kind: 'Tag',
        tag: item.name || '',
        name: item.name || '',
        date: item.commit && item.commit.author ? item.commit.author.date : '',
        url: item.commit && item.commit.html_url ? item.commit.html_url : ''
      };
    });
  }

  function collectCommits(items) {
    const list = Array.isArray(items) ? items : [];
    return list.map(function (item) {
      const commit = item.commit || {};
      const message = commit.message || '';
      const sha = (item.sha || '').slice(0, 7);
      return {
        kind: '提交',
        tag: sha,
        name: message.split('\n')[0] || sha,
        date: commit.author ? commit.author.date : '',
        url: item.html_url || ''
      };
    });
  }

  function renderVersionRow(entry, isCurrent) {
    const version = parseVersion(entry.tag);
    const label = version ? versionLabel(entry.tag) : (entry.tag || '—');
    const badge = isCurrent ? '<span class="version-badge is-current">本机版本</span>' : '';
    const link = entry.url ? '<a href="' + esc(entry.url) + '" target="_blank" rel="noopener noreferrer">查看 ↗</a>' : '';
    return '<div class="version-row' + (isCurrent ? ' is-current' : '') + '">' +
      '<div class="version-row-main"><strong>' + esc(label) + '</strong><span>' + esc(entry.name) + '</span></div>' +
      '<div class="version-row-meta"><span class="version-kind">' + esc(entry.kind) + '</span><span>' + esc(formatGithubDate(entry.date)) + '</span>' + badge + link + '</div>' +
      (entry.notes ? '<p class="version-notes">' + esc(entry.notes.slice(0, 400)) + '</p>' : '') +
      '</div>';
  }

  async function checkVersion(button) {
    setVersionLoading('正在连接 GitHub 检查版本…', button);
    try {
      const releases = collectReleases(await githubFetch('/releases?per_page=100'));
      const tags = collectTags(await githubFetch('/tags?per_page=100'));
      const local = parseVersion(APP_VERSION);
      const candidates = [];
      releases.concat(tags).forEach(function (entry) {
        const version = parseVersion(entry.tag);
        if (version) candidates.push({ entry: entry, version: version });
      });
      candidates.sort(function (a, b) { return compareVersions(b.version, a.version); });
      const latest = candidates[0] || null;
      const result = $('versionResult');
      if (!latest) {
        const commits = collectCommits(await githubFetch('/commits?per_page=1'));
        cacheVersionStatus('仓库尚无正式版本', '');
        result.innerHTML =
          '<div class="version-status is-info"><strong>仓库尚未发布正式版本</strong>' +
          '<p>GitHub 上目前没有带版本号的 Release 或 Tag，无法比较版本。最近一次提交：</p>' +
          renderVersionRow(commits[0] || { kind: '提交', tag: '—', name: '无提交记录', date: '', url: '' }, false) +
          '<p class="version-note">可点击下方「获取所有版本」查看完整提交历史。</p></div>';
      } else {
        const diff = compareVersions(latest.version, local);
        const status = diff > 0 ? '发现新版本 ' + versionLabel(latest.entry.tag) : (diff === 0 ? '已是最新版本' : '本机版本较新');
        cacheVersionStatus(status, versionLabel(latest.entry.tag));
        result.innerHTML =
          '<div class="version-status ' + (diff > 0 ? 'is-warning' : 'is-ok') + '">' +
          '<strong>' + esc(status) + '</strong>' +
          '<p>本机 <code>' + esc(versionLabel(APP_VERSION)) + '</code> · GitHub 最新 <code>' + esc(versionLabel(latest.entry.tag)) + '</code></p>' +
          renderVersionRow(latest.entry, diff === 0) +
          (diff > 0 ? '<p class="version-note">新版本与本机不一致，建议打开仓库查看更新内容并按说明升级。</p>' : '') +
          '</div>';
      }
      renderVersionOverview();
    } catch (error) {
      cacheVersionStatus('检查失败', error.message || String(error));
      setVersionError(error.message || String(error), button);
      renderVersionOverview();
    } finally {
      if (button) button.disabled = false;
    }
  }

  async function listVersions(button) {
    setVersionLoading('正在读取 GitHub 版本列表…', button);
    try {
      const releases = collectReleases(await githubFetch('/releases?per_page=100'));
      const tags = collectTags(await githubFetch('/tags?per_page=100'));
      const commits = collectCommits(await githubFetch('/commits?per_page=30'));
      const localKey = parseVersion(APP_VERSION) ? parseVersion(APP_VERSION).raw : '';
      const result = $('versionResult');
      let html = '<div class="version-list">';
      html += '<div class="version-list-head"><strong>GitHub 全部版本</strong><span>共 ' + (releases.length + tags.length + commits.length) + ' 条 · Release ' + releases.length + ' · Tag ' + tags.length + ' · 提交 ' + commits.length + '</span></div>';
      if (releases.length) {
        html += '<h4 class="version-group">正式发布 Releases</h4>' + releases.map(function (entry) {
          const version = parseVersion(entry.tag);
          return renderVersionRow(entry, Boolean(version && version.raw === localKey));
        }).join('');
      }
      if (tags.length) {
        html += '<h4 class="version-group">标签 Tags</h4>' + tags.map(function (entry) {
          const version = parseVersion(entry.tag);
          return renderVersionRow(entry, Boolean(version && version.raw === localKey));
        }).join('');
      }
      html += '<h4 class="version-group">提交历史 Commits（最近 30 条）</h4>' +
        (commits.length ? commits.map(function (entry) { return renderVersionRow(entry, false); }).join('') : '<p class="version-hint">暂无提交记录。</p>');
      html += '</div>';
      result.innerHTML = html;
      cacheVersionStatus('已读取全部版本', '');
      renderVersionOverview();
    } catch (error) {
      setVersionError(error.message || String(error), button);
    } finally {
      if (button) button.disabled = false;
    }
  }

  function bindVersionAboutEvents() {
    const versionBtn = $('railVersionBtn');
    if (versionBtn) versionBtn.addEventListener('click', openVersionModal);
    const aboutBtn = $('railAboutBtn');
    if (aboutBtn) aboutBtn.addEventListener('click', openAboutModal);

    [['closeVersionModal', closeVersionModal], ['doneVersionModal', closeVersionModal], ['closeAboutModal', closeAboutModal], ['doneAboutModal', closeAboutModal]].forEach(function (pair) {
      const element = $(pair[0]);
      if (element) element.addEventListener('click', pair[1]);
    });
    ['versionModal', 'aboutModal'].forEach(function (id) {
      const overlay = $(id);
      if (!overlay) return;
      overlay.addEventListener('click', function (event) {
        if (event.target === overlay) {
          if (id === 'versionModal') closeVersionModal();
          else closeAboutModal();
        }
      });
    });

    const checkBtn = $('checkVersionBtn');
    if (checkBtn) checkBtn.addEventListener('click', function () { checkVersion(checkBtn); });
    const listBtn = $('listVersionsBtn');
    if (listBtn) listBtn.addEventListener('click', function () { listVersions(listBtn); });

    document.addEventListener('keydown', function (event) {
      if (event.key !== 'Escape') return;
      if ($('versionModal') && !$('versionModal').hidden) closeVersionModal();
      else if ($('aboutModal') && !$('aboutModal').hidden) closeAboutModal();
    });
  }

  /* ---------------------- background music ------------------------ */

  function setAudioRefProgress(message, isError) {
    const el = $('audioRefProgress');
    if (!el) return;
    if (!message) { el.hidden = true; el.textContent = ''; return; }
    el.hidden = false;
    el.textContent = message;
    el.classList.toggle('is-error', Boolean(isError));
  }

  // Drop only the in-memory blob (e.g. when loading a project). The config's
  // audioRef metadata is kept so the prompt still carries the continuity text.
  function clearAudioBlobUrl() {
    if (audioRefBlobUrl) {
      try { window.URL.revokeObjectURL(audioRefBlobUrl); } catch (error) { /* noop */ }
      audioRefBlobUrl = '';
    }
    const player = $('audioRefPlayer');
    if (player) {
      try { player.pause(); } catch (error) { /* noop */ }
      player.removeAttribute('src');
      try { player.load(); } catch (error) { /* noop */ }
    }
    // Recognition clip is also memory-only; drop it on project load / reset.
    if (musicRecBlobUrl) {
      try { window.URL.revokeObjectURL(musicRecBlobUrl); } catch (error) { /* noop */ }
      musicRecBlobUrl = '';
    }
    musicRecAudioBuffer = null;
    const recPlayer = $('musicRecPlayer');
    if (recPlayer) {
      try { recPlayer.pause(); } catch (error) { /* noop */ }
      recPlayer.removeAttribute('src');
      try { recPlayer.load(); } catch (error) { /* noop */ }
    }
  }

  function clearAudioRef() {
    clearAudioBlobUrl();
    state.audioRef = { source: 'none', name: '', duration: 0, note: '' };
  }

  function applyAudioRef(source, name, duration, blobUrl, options) {
    clearAudioRef();
    const opts = options || {};
    audioRefBlobUrl = blobUrl || '';
    const analysis = opts.analysis || null;
    state.audioRef = {
      source: source,
      name: name,
      duration: Math.max(0, Number(duration) || 0),
      note: '',
      purpose: opts.purpose === 'bridge' ? 'bridge' : 'rhythm',
      analysis: analysis
    };
    // 自动预填 BPM：优先采用本地声学分析得到的节拍，仅写入合理范围。
    let bpmApplied = false;
    if (analysis && analysis.bpm >= 60 && analysis.bpm <= 150) {
      state.bpm = analysis.bpm;
      bpmApplied = true;
    }
    sync({ toast: bpmApplied
      ? '音频参考已加载，节拍约 ' + analysis.bpm + ' BPM 已自动填入'
      : '音频参考已加载（仅本机预览）' });
  }

  function handleAudioFile(file) {
    if (!file) return;
    if (!/^audio\//.test(file.type) && !/\.(mp3|wav|m4a|aac|ogg|flac|webm)$/i.test(file.name)) {
      setAudioRefProgress('请选择音频文件（mp3 / wav / m4a / aac / ogg 等）。', true);
      return;
    }
    setAudioRefProgress('正在解码并分析节拍…');
    const url = window.URL.createObjectURL(file);
    file.arrayBuffer().then(decodeAudioData).then(function (result) {
      // 本地声学分析：BPM / 调性 / 能量 / 节拍强度，用于自动预填与提示词锚点。
      let analysis = null;
      if (window.AudioAnalyzer) {
        try {
          const features = window.AudioAnalyzer.analyzeBuffer(result.buffer);
          if (features && features.ok) {
            analysis = {
              bpm: features.bpm || 0,
              key: features.key || '',
              energy: features.energy || 0,
              beatStrength: features.beatStrength || 0
            };
          }
        } catch (error) { /* 分析失败不影响参考加载 */ }
      }
      applyAudioRef('file', file.name, result.buffer.duration, url, { analysis: analysis });
      setAudioRefProgress(analysis && analysis.bpm
        ? '已分析：约 ' + analysis.bpm + ' BPM · ' + (analysis.key || '调性未知') + '，节拍已自动填入。'
        : '音频已加载；节拍不明显，可在上方手动设置 BPM。');
      try { result.ctx.close(); } catch (error) { /* noop */ }
    }).catch(function () {
      // 解码失败时退回仅预览模式，保证原有上传行为不被破坏。
      const probe = new Audio();
      probe.preload = 'metadata';
      probe.onloadedmetadata = function () {
        applyAudioRef('file', file.name, probe.duration, url);
        setAudioRefProgress('音频已加载，但无法本地分析节拍，可手动设置 BPM。');
      };
      probe.onerror = function () {
        try { window.URL.revokeObjectURL(url); } catch (error) { /* noop */ }
        setAudioRefProgress('无法读取该音频文件，请更换文件重试。', true);
      };
      probe.src = url;
    });
  }

  // Encode an AudioBuffer into a 16-bit PCM WAV blob for local preview.
  function audioBufferToWav(buffer) {
    const channels = Math.min(2, buffer.numberOfChannels);
    const sampleRate = buffer.sampleRate;
    const frames = buffer.length;
    const blockAlign = channels * 2;
    const dataSize = frames * blockAlign;
    const out = new ArrayBuffer(44 + dataSize);
    const view = new DataView(out);
    const writeAscii = function (offset, text) {
      for (let i = 0; i < text.length; i += 1) view.setUint8(offset + i, text.charCodeAt(i));
    };
    writeAscii(0, 'RIFF');
    view.setUint32(4, 36 + dataSize, true);
    writeAscii(8, 'WAVE');
    writeAscii(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, channels, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * blockAlign, true);
    view.setUint16(32, blockAlign, true);
    view.setUint16(34, 16, true);
    writeAscii(36, 'data');
    view.setUint32(40, dataSize, true);
    const channelData = [];
    for (let ch = 0; ch < channels; ch += 1) channelData.push(buffer.getChannelData(ch));
    let offset = 44;
    for (let i = 0; i < frames; i += 1) {
      for (let ch = 0; ch < channels; ch += 1) {
        let sample = Math.max(-1, Math.min(1, channelData[ch][i]));
        sample = sample < 0 ? sample * 0x8000 : sample * 0x7fff;
        view.setInt16(offset, sample, true);
        offset += 2;
      }
    }
    return new Blob([out], { type: 'audio/wav' });
  }

  function decodeAudioData(arrayBuffer) {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return Promise.reject(new Error('当前浏览器不支持音频解码'));
    const ctx = new Ctor();
    return new Promise(function (resolve, reject) {
      const maybe = ctx.decodeAudioData(arrayBuffer, function (buffer) { resolve({ ctx: ctx, buffer: buffer }); },
        function (error) { reject(error || new Error('解码失败')); });
      if (maybe && typeof maybe.then === 'function') {
        maybe.then(function (buffer) { resolve({ ctx: ctx, buffer: buffer }); }).catch(function (error) { reject(error); });
      }
    });
  }

  function handleVideoFile(file) {
    if (!file) return;
    if (!/^video\//.test(file.type) && !/\.(mp4|mov|webm|m4v|mkv)$/i.test(file.name)) {
      setAudioRefProgress('请选择视频文件（mp4 / mov / webm 等）。', true);
      return;
    }
    setAudioRefProgress('正在从视频读取音轨…');
    const url = window.URL.createObjectURL(file);
    const video = document.createElement('video');
    video.preload = 'auto';
    video.muted = true;
    const finishError = function (message) {
      try { window.URL.revokeObjectURL(url); } catch (error) { /* noop */ }
      setAudioRefProgress(message, true);
    };
    video.onerror = function () { finishError('无法读取该视频文件，请更换文件重试。'); };
    video.onloadedmetadata = function () {
      const duration = Number.isFinite(video.duration) ? video.duration : 0;
      setAudioRefProgress('正在解码音轨（约 ' + formatAudioDuration(duration) + '）…');
      file.arrayBuffer().then(decodeAudioData).then(function (result) {
        const wavBlob = audioBufferToWav(result.buffer);
        const blobUrl = window.URL.createObjectURL(wavBlob);
        try { result.ctx.close(); } catch (error) { /* noop */ }
        try { window.URL.revokeObjectURL(url); } catch (error) { /* noop */ }
        const base = file.name.replace(/\.[^.]+$/, '');
        let analysis = null;
        if (window.AudioAnalyzer) {
          try {
            const features = window.AudioAnalyzer.analyzeBuffer(result.buffer);
            if (features && features.ok) {
              analysis = {
                bpm: features.bpm || 0,
                key: features.key || '',
                energy: features.energy || 0,
                beatStrength: features.beatStrength || 0
              };
            }
          } catch (error) { /* 分析失败不影响参考加载 */ }
        }
        applyAudioRef('video', base + '_audio.wav', result.buffer.duration || duration, blobUrl, { analysis: analysis });
        setAudioRefProgress(analysis && analysis.bpm
          ? '音轨已提取：约 ' + analysis.bpm + ' BPM · ' + (analysis.key || '调性未知') + '，节拍已自动填入。'
          : '音轨已提取；节拍不明显，可在上方手动设置 BPM。');
      }).catch(function (error) {
        const message = error && error.message ? error.message : String(error);
        setAudioRefProgress('无法从视频中提取音轨：' + message + '。可先用 ffmpeg 提取音频后，再上传音频文件。', true);
      });
    };
    video.src = url;
    video.load();
  }

  function bindMusicEvents() {
    const customInput = $('musicStyleCustom');
    if (customInput) {
      customInput.addEventListener('input', function () {
        state.musicStyleCustom = customInput.value.slice(0, 120);
        saveState();
      });
      customInput.addEventListener('change', function () {
        state.musicStyleCustom = customInput.value.replace(/\s+/g, ' ').trim().slice(0, 120);
        customInput.value = state.musicStyleCustom;
        sync();
      });
    }
    const addAudio = $('addAudioFileBtn');
    if (addAudio) addAudio.addEventListener('click', function () {
      const input = $('audioFileInput'); if (input) { input.value = ''; input.click(); }
    });
    const addVideo = $('addAudioVideoBtn');
    if (addVideo) addVideo.addEventListener('click', function () {
      const input = $('audioVideoInput'); if (input) { input.value = ''; input.click(); }
    });
    const removeBtn = $('removeAudioRefBtn');
    if (removeBtn) removeBtn.addEventListener('click', function () { clearAudioRef(); sync({ toast: '已移除音频参考' }); });

    const purposeBox = $('audioRefPurpose');
    if (purposeBox) purposeBox.addEventListener('click', function (event) {
      const btn = event.target.closest('.purpose-btn');
      if (!btn || state.audioRef.source === 'none') return;
      const purpose = btn.getAttribute('data-purpose') === 'bridge' ? 'bridge' : 'rhythm';
      state.audioRef.purpose = purpose;
      sync({ toast: purpose === 'rhythm' ? '音频参考用途：跟着这首跳' : '音频参考用途：段落衔接' });
    });

    const audioInput = $('audioFileInput');
    if (audioInput) audioInput.addEventListener('change', function (event) {
      const file = event.target.files && event.target.files[0];
      event.target.value = '';
      if (file) handleAudioFile(file);
    });
    const videoInput = $('audioVideoInput');
    if (videoInput) videoInput.addEventListener('change', function (event) {
      const file = event.target.files && event.target.files[0];
      event.target.value = '';
      if (file) handleVideoFile(file);
    });
  }


  /* ---------------------- music style recognition ------------------ */

  function setMusicRecProgress(message, isError) {
    const el = $('musicRecProgress');
    if (!el) return;
    if (!message) { el.hidden = true; el.textContent = ''; return; }
    el.hidden = false;
    el.textContent = message;
    el.classList.toggle('is-error', Boolean(isError));
  }

  function clearMusicRecClip() {
    if (musicRecBlobUrl) {
      try { window.URL.revokeObjectURL(musicRecBlobUrl); } catch (error) { /* noop */ }
      musicRecBlobUrl = '';
    }
    musicRecAudioBuffer = null;
    const player = $('musicRecPlayer');
    if (player) {
      try { player.pause(); } catch (error) { /* noop */ }
      player.removeAttribute('src');
      try { player.load(); } catch (error) { /* noop */ }
    }
  }

  function loadMusicRecFile(file) {
    if (!file) return;
    if (!/^audio\//.test(file.type) && !/\.(mp3|wav|m4a|aac|ogg|flac|webm)$/i.test(file.name)) {
      setMusicRecProgress('请选择音频文件（mp3 / wav / m4a / aac 等）。', true);
      return;
    }
    setMusicRecProgress('正在解码音频…');
    clearMusicRecClip();
    const blobUrl = window.URL.createObjectURL(file);
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) {
      try { window.URL.revokeObjectURL(blobUrl); } catch (error) { /* noop */ }
      setMusicRecProgress('当前浏览器不支持音频解码，无法本地分析。', true);
      return;
    }
    file.arrayBuffer().then(function (buffer) {
      const ctx = new Ctor();
      return new Promise(function (resolve, reject) {
        const maybe = ctx.decodeAudioData(buffer, function (decoded) { resolve(decoded); },
          function (error) { reject(error || new Error('解码失败')); });
        if (maybe && typeof maybe.then === 'function') maybe.then(resolve).catch(reject);
      }).then(function (decoded) {
        try { ctx.close(); } catch (error) { /* noop */ }
        return decoded;
      });
    }).then(function (decoded) {
      musicRecAudioBuffer = decoded;
      musicRecBlobUrl = blobUrl;
      const rec = state.musicRecognition;
      rec.clipName = file.name.slice(0, 120);
      rec.status = 'none';
      rec.candidates = [];
      rec.features = null;
      rec.description = '';
      rec.adoptedId = '';
      rec.aiStyleId = '';
      rec.aiReason = '';
      rec.error = '';
      setMusicRecProgress('片段已载入（约 ' + formatAudioDuration(decoded.duration) + '），点击「开始识别」分析。');
      sync();
    }).catch(function (error) {
      try { window.URL.revokeObjectURL(blobUrl); } catch (e) { /* noop */ }
      const message = error && error.message ? error.message : String(error);
      setMusicRecProgress('无法解码该音频：' + message + '。请换用 mp3 / wav 文件。', true);
    });
  }

  function styleName(id) {
    const style = ENGINE.getMusicStyle(id);
    return style ? style.name : id;
  }

  function renderMusicRecognition() {
    const rec = state.musicRecognition || {};
    const clip = $('musicRecClip');
    const hasClip = Boolean(musicRecBlobUrl && rec.clipName);
    if (clip) clip.hidden = !hasClip;
    if (hasClip) {
      const nameEl = $('musicRecClipName');
      const player = $('musicRecPlayer');
      if (nameEl) nameEl.textContent = rec.clipName;
      if (player && player.getAttribute('src') !== musicRecBlobUrl) player.setAttribute('src', musicRecBlobUrl);
    }
    const runBtn = $('musicRecRunBtn');
    if (runBtn) {
      runBtn.disabled = !musicRecAudioBuffer || recognizingMusic;
      runBtn.textContent = recognizingMusic ? '识别中…' : (rec.status === 'done' ? '↻ 重新识别' : '✦ 开始识别');
    }

    const result = $('musicRecResult');
    if (!result) return;
    if (!rec.features || !Array.isArray(rec.candidates) || !rec.candidates.length) {
      result.hidden = true;
      result.innerHTML = '';
      return;
    }
    result.hidden = false;
    const f = rec.features;
    const parts = [];
    parts.push('<div class="music-rec-summary"><strong>' + esc(rec.description || window.AudioAnalyzer.describe(f)) + '</strong>' +
      '<span>建议 BPM <b>' + (f.bpm || '—') + '</b></span></div>');
    parts.push('<p class="field-note">候选曲风（点选采用，不会自动改动你的选择）：</p>');
    parts.push('<div class="music-rec-candidates">');
    rec.candidates.forEach(function (c, index) {
      const chosen = rec.adoptedId === c.id || state.musicStyleId === c.id;
      parts.push('<button type="button" class="music-rec-candidate' + (chosen ? ' is-adopted' : '') +
        '" data-music-rec-style="' + esc(c.id) + '">' +
        '<span class="music-rec-rank">' + (index + 1) + '</span>' +
        '<span class="music-rec-cand-name">' + esc(styleName(c.id)) + '</span>' +
        '<span class="music-rec-cand-score">' + esc(String(c.score)) + '</span>' +
        '<span class="music-rec-cand-reason">' + esc(c.reason) + '</span>' +
        '</button>');
    });
    parts.push('</div>');
    if (rec.aiStyleId) {
      parts.push('<div class="music-rec-ai"><b>AI 二次意见：</b>' + esc(styleName(rec.aiStyleId)) +
        '<span>' + esc(rec.aiReason) + '</span>' +
        '<button type="button" class="btn btn-small btn-ghost" data-music-rec-style="' + esc(rec.aiStyleId) + '">采用</button></div>');
    }
    result.innerHTML = parts.join('');
  }

  function adoptRecognizedStyle(id) {
    if (!ENGINE.getMusicStyle(id)) return;
    const rec = state.musicRecognition;
    rec.adoptedId = id;
    state.musicStyleId = id;
    sync({ toast: '已采用识别风格：' + styleName(id) });
  }

  function runMusicRecognition() {
    if (recognizingMusic) return;
    if (!musicRecAudioBuffer || !window.AudioAnalyzer) {
      setMusicRecProgress('请先上传识别片段，并等待解码完成。', true);
      return;
    }
    recognizingMusic = true;
    const rec = state.musicRecognition;
    rec.status = 'running';
    setMusicRecProgress('正在本地分析节拍与音色…');
    renderMusicRecognition();

    let features;
    try {
      features = window.AudioAnalyzer.analyzeBuffer(musicRecAudioBuffer);
      if (!features.ok) throw new Error(features.error || '分析失败');
    } catch (error) {
      const message = error && error.message ? error.message : String(error);
      recognizingMusic = false;
      rec.status = 'failed';
      rec.error = message;
      setMusicRecProgress('本地分析失败：' + message, true);
      sync();
      return;
    }

    const genre = ENGINE.getGenre(state.genreId);
    const hint = genre ? (genre.id + ' ' + (genre.nameEn || '')) : '';
    const candidates = window.AudioAnalyzer.recommend(features, { genreHint: hint, limit: 3 });
    rec.features = features;
    rec.description = window.AudioAnalyzer.describe(features);
    rec.candidates = candidates;
    rec.adoptedId = '';
    rec.source = 'local';
    rec.status = 'done';
    rec.at = Date.now();
    rec.aiStyleId = '';
    rec.aiReason = '';

    // Auto-fill BPM only; style stays a candidate until the user adopts it.
    if (features.bpm >= 60 && features.bpm <= 150) {
      state.bpm = features.bpm;
    }
    setMusicRecProgress('本地分析完成，已自动填入建议 BPM；点选候选曲风即可采用。');
    sync();
    renderMusicRecognition();

    const useAi = $('musicRecUseAi') && $('musicRecUseAi').checked;
    if (!useAi) { recognizingMusic = false; renderMusicRecognition(); return; }
    runMusicRecAI(candidates);
  }

  function runMusicRecAI(candidates) {
    const Trace = window.LLMTrace;
    const rec = state.musicRecognition;
    const settings = window.LLMSettings ? window.LLMSettings.getSettings() : null;
    const provider = window.LLMSettings ? window.LLMSettings.getActiveProvider() : null;
    if (!settings || !provider || !settings.activeModel || !window.LLMClient || !window.LLMClient.chatWithAudio) {
      setMusicRecProgress('本地分析已完成。未配置支持音频的大模型，跳过 AI 二次意见。');
      recognizingMusic = false;
      renderMusicRecognition();
      return;
    }
    if (!musicRecBlobUrl) {
      recognizingMusic = false;
      renderMusicRecognition();
      return;
    }

    if (Trace) Trace.clear('musicRec');
    setMusicRecProgress('本地分析完成，正在请求模型进行 AI 二次意见…');

    const candidateLines = candidates.map(function (c) {
      return '- ' + c.id + '（' + styleName(c.id) + '）：' + c.reason;
    }).join('\n');
    const systemPrompt = '你是一名音乐风格分析助手。用户会给你一段音乐音频，以及本地声学分析得到的候选曲风。' +
      '请从候选 id 中选出最匹配的一个，用中文简要说明理由。只输出一个 JSON 对象，不要输出其它文字，格式：{"styleId":"候选id","reason":"中文理由"}。';
    const userPrompt = '本地分析结果：' + rec.description + '\n建议 BPM：' + (rec.features.bpm || '未知') +
      '\n候选曲风：\n' + candidateLines + '\n请只输出 JSON。';

    // Read the clip as a base64 data URL for the audio-capable model.
    fetch(musicRecBlobUrl).then(function (r) { return r.blob(); }).then(function (blob) {
      return new Promise(function (resolve, reject) {
        const reader = new FileReader();
        reader.onload = function () { resolve(String(reader.result)); };
        reader.onerror = function () { reject(new Error('读取识别片段失败')); };
        reader.readAsDataURL(blob);
      });
    }).then(function (dataUrl) {
      const validIds = candidates.map(function (c) { return c.id; });
      return window.LLMClient.chatWithAudio(provider.id, settings.activeModel, systemPrompt, userPrompt, {
        dataUrl: dataUrl,
        name: rec.clipName || 'clip.wav'
      }, {
        temperature: 0,
        traceChannel: Trace ? 'musicRec' : '',
        traceMode: 'audio',
        traceTitle: '音乐风格识别（AI 二次意见）',
        tracePrepare: '已读取识别片段（' + Math.max(1, Math.round(blobBytes(dataUrl) / 1024)) + ' KB），随消息发送给支持音频的模型',
        validateResult: function (text) {
          const parsed = extractStyleJson(text);
          return Boolean(parsed && validIds.indexOf(parsed.styleId) !== -1);
        },
        validationError: '模型未返回有效的候选曲风 JSON'
      });
    }).then(function (text) {
      const parsed = extractStyleJson(text);
      if (parsed && candidates.some(function (c) { return c.id === parsed.styleId; })) {
        rec.aiStyleId = parsed.styleId;
        rec.aiReason = String(parsed.reason || '').slice(0, 160);
        rec.source = 'local+ai';
        setMusicRecProgress('本地分析与 AI 二次意见均完成。' );
      } else {
        setMusicRecProgress('本地分析完成；AI 意见未能解析为候选曲风，已忽略。');
      }
      if (Trace) {
        const round = Trace.last('musicRec');
        if (round) {
          Trace.addStep(round, {
            key: 'apply',
            label: '展示候选曲风供用户确认',
            status: 'done',
            detail: '候选仅作推荐，BPM 已自动填入；风格需用户点击采用，未自动覆盖原选择'
          });
        }
      }
      recognizingMusic = false;
      sync();
      renderMusicRecognition();
    }).catch(function (error) {
      const message = error && error.message ? error.message : String(error);
      setMusicRecProgress('AI 二次意见失败（不影响本地结果）：' + message.slice(0, 140), true);
      recognizingMusic = false;
      renderMusicRecognition();
    });
  }

  function blobBytes(dataUrl) {
    const comma = String(dataUrl || '').indexOf(',');
    return comma === -1 ? 0 : Math.round((dataUrl.length - comma - 1) * 3 / 4);
  }

  function extractStyleJson(text) {
    const raw = String(text || '');
    const match = raw.match(/\{[\s\S]*?\}/);
    if (!match) return null;
    try {
      const obj = JSON.parse(match[0]);
      if (!obj || typeof obj.styleId !== 'string') return null;
      return { styleId: obj.styleId, reason: obj.reason || '' };
    } catch (error) {
      return null;
    }
  }

  function bindMusicRecEvents() {
    const uploadBtn = $('musicRecUploadBtn');
    if (uploadBtn) uploadBtn.addEventListener('click', function () {
      const input = $('musicRecInput');
      if (input) { input.value = ''; input.click(); }
    });
    const input = $('musicRecInput');
    if (input) input.addEventListener('change', function (event) {
      const file = event.target.files && event.target.files[0];
      event.target.value = '';
      if (file) loadMusicRecFile(file);
    });
    const clearBtn = $('musicRecClearBtn');
    if (clearBtn) clearBtn.addEventListener('click', function () {
      clearMusicRecClip();
      const rec = state.musicRecognition;
      rec.status = 'none';
      rec.clipName = '';
      rec.features = null;
      rec.description = '';
      rec.candidates = [];
      rec.adoptedId = '';
      rec.aiStyleId = '';
      rec.aiReason = '';
      rec.error = '';
      setMusicRecProgress('');
      sync();
    });
    const runBtn = $('musicRecRunBtn');
    if (runBtn) runBtn.addEventListener('click', runMusicRecognition);
    const result = $('musicRecResult');
    if (result) result.addEventListener('click', function (event) {
      const btn = event.target.closest('[data-music-rec-style]');
      if (btn) adoptRecognizedStyle(btn.getAttribute('data-music-rec-style'));
    });
  }



  /* ---------------------- events ---------------------------------- */

  function bindEvents() {
    bindModelSettingsEvents();
    bindProjectEvents();
    bindVersionAboutEvents();
    bindMusicEvents();
    bindMusicRecEvents();
    $('stepper').addEventListener('click', function (event) {
      const tab = event.target.closest('.step-tab');
      if (!tab || isProjectGateBlocked()) return;
      setStep(Number(tab.getAttribute('data-step')), { scroll: false });
    });
    $('prevBtn').addEventListener('click', function () {
      if (isProjectGateBlocked()) return;
      if (currentStep > 0) setStep(currentStep - 1, { scroll: true });
    });
    $('nextBtn').addEventListener('click', function () {
      if (isProjectGateBlocked()) return;
      if (currentStep < STEPS.length - 1) setStep(currentStep + 1, { scroll: true });
    });
    $('generateBtn').addEventListener('click', function () {
      if (isProjectGateBlocked()) return;
      if (currentStep === STEPS.length - 1) downloadResult();
      else setStep(STEPS.length - 1, { scroll: true });
    });
    $('resetBtn').addEventListener('click', resetAll);
    $('recognizeBtn').addEventListener('click', runRecognition);
    $('includeAudio').addEventListener('change', function (event) {
      state.includeAudio = event.target.checked;
      sync();
    });
    const bgmInstrumentalInput = $('bgmInstrumental');
    if (bgmInstrumentalInput) {
      bgmInstrumentalInput.addEventListener('change', function (event) {
        state.bgmInstrumental = event.target.checked;
        sync();
      });
    }
    $('bpmSelect').addEventListener('change', function (event) { setSimple('bpm', Number(event.target.value)); });
    $('lensSelect').addEventListener('change', function (event) { setSimple('lensId', event.target.value); });
    const dofSelect = $('dofSelect');
    if (dofSelect) dofSelect.addEventListener('change', function (event) { setSimple('dofId', event.target.value); });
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

    const faceAnchorInput = $('faceAnchorInput');
    if (faceAnchorInput) {
      faceAnchorInput.value = state.faceAnchor || '';
      faceAnchorInput.addEventListener('input', function () {
        state.faceAnchor = faceAnchorInput.value.slice(0, 200);
        saveState();
        renderSidebar();
      });
      faceAnchorInput.addEventListener('change', function () {
        state.faceAnchor = faceAnchorInput.value.replace(/\s+/g, ' ').trim().slice(0, 200);
        faceAnchorInput.value = state.faceAnchor;
        saveState();
        renderSidebar();
      });
    }
    const exportSheetBtn = $('exportCharacterSheetBtn');
    if (exportSheetBtn) {
      exportSheetBtn.addEventListener('click', async function () {
        const text = ENGINE.buildCharacterSheetPrompt(state);
        const ok = await copyText(text);
        showToast(ok ? '角色设定图板提示词已复制（用于生成参考图）' : '复制失败，请查看控制台输出');
        if (!ok) console.log('[角色设定图板提示词]\n' + text);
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

    if (window.CameraPreview) {
      window.CameraPreview.attachGrid($('cameraGrid'));
      window.CameraPreview.attachSelect($('shotList'));
    }

    $('shotList').addEventListener('change', function (event) {
      const moveSelect = event.target.closest('[data-shot-move]');
      if (moveSelect) {
        setShotMove(Number(moveSelect.getAttribute('data-shot-move')), moveSelect.getAttribute('data-move-slot'), moveSelect.value);
        return;
      }
      const input = event.target.closest('[data-shot-field]');
      if (!input) return;
      updateShotField(Number(input.getAttribute('data-shot-index')), input.getAttribute('data-shot-field'), input.value);
    });

    const shotExpressionList = $('shotExpressionList');
    if (shotExpressionList) {
      shotExpressionList.addEventListener('change', function (event) {
        const select = event.target.closest('[data-shot-expression]');
        if (!select) return;
        updateShotField(Number(select.getAttribute('data-shot-expression')), 'expressionId', select.value);
      });
    }

    const shotMoveList = $('shotMoveList');
    if (shotMoveList) {
      shotMoveList.addEventListener('change', function (event) {
        const select = event.target.closest('[data-shot-move]');
        if (!select) return;
        setShotMove(Number(select.getAttribute('data-shot-move')), select.getAttribute('data-move-slot'), select.value);
      });
    }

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

    const videoMotionCard = $('videoMotionCard');
    if (videoMotionCard) {
      videoMotionCard.addEventListener('click', function (event) {
        const button = event.target.closest('[data-video-motion-action]');
        if (!button) return;
        if (button.getAttribute('data-video-motion-action') === 'choose') openVideoMotionPicker();
        else if (button.getAttribute('data-video-motion-action') === 'remove') {
          clearVideoMotionRef();
          sync({ toast: '已移除动作参考视频' });
        }
      });
    }
    const videoMotionInput = $('videoMotionInput');
    if (videoMotionInput) videoMotionInput.addEventListener('change', handleVideoMotionFile);

    const videoSubjectCard = $('videoSubjectCard');
    if (videoSubjectCard) {
      videoSubjectCard.addEventListener('click', function (event) {
        const button = event.target.closest('[data-video-subject-action]');
        if (!button) return;
        if (button.getAttribute('data-video-subject-action') === 'choose') openVideoSubjectPicker();
        else if (button.getAttribute('data-video-subject-action') === 'remove') {
          clearVideoSubjectRef();
          sync({ toast: '已移除人物主角参考图' });
        }
      });
    }
    const videoSubjectInput = $('videoSubjectInput');
    if (videoSubjectInput) videoSubjectInput.addEventListener('change', handleVideoSubjectFile);

    document.addEventListener('click', function (event) {
      const action = event.target.closest('[data-action]');
      if (action) {
        const act = action.getAttribute('data-action');
        if (act === 'switch-character') switchToCharacter();
        else if (act === 'goto-step') setStep(Number(action.getAttribute('data-step-target')), { scroll: true });
      }
      const syncBtn = event.target.closest('[data-global-sync]');
      if (syncBtn) {
        applyGlobalToAllShots(syncBtn.getAttribute('data-global-sync'));
        return;
      }
      const choiceBtn = event.target.closest('[data-global-choice]');
      if (choiceBtn) {
        const key = choiceBtn.getAttribute('data-global-field');
        if (choiceBtn.getAttribute('data-global-choice') === 'apply') applyGlobalToAllShots(key);
        else { pendingGlobalChoice = ''; render(); }
        return;
      }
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
      if (isProjectGateBlocked()) {
        if (index !== null && index !== currentStep) updateHash();
        return;
      }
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
    renderProjectGate();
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
    checkLocalProjects();
  }

  init();
})();
