/* Mini stage previews for step 04.
 * Hovering a card in 灯光 / 色调 / 空间纵深 / 光形与光质 pops a small looped
 * schematic of that option. Everything is layered divs + CSS keyframes, so
 * there are no images / video to load and it works from file:// as well.
 * Mechanics mirror CameraPreview: 250ms entry delay, popup above the card,
 * re-render resilient, "自定义" / "与参考图一致" cards are skipped.
 */
(function (global) {
  'use strict';

  var SHOW_DELAY = 250;
  var HIDE_DELAY = 120;

  var SVG = '<svg viewBox="0 0 80 150" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
    '<g fill="currentColor"><circle cx="40" cy="17" r="10"/><rect x="30" y="29" width="20" height="38" rx="9"/></g>' +
    '<g fill="none" stroke="currentColor" stroke-width="6.5" stroke-linecap="round">' +
    '<path d="M33 36 L17 21"/><path d="M47 36 L62 47 L66 63"/>' +
    '<path d="M35 65 L28 97 L24 133"/><path d="M45 65 L52 97 L58 131"/>' +
    '</g></svg>';

  /* ---------- tiny markup helpers (kept terse so 56 scenes stay readable) ---------- */

  function I(cls, style) {
    return '<i class="' + cls + '"' + (style ? ' style="' + style + '"' : '') + '></i>';
  }

  function halo(cls, style) {
    return '<span class="sp-halo' + (cls ? ' ' + cls : '') + '"' + (style ? ' style="' + style + '"' : '') + '>' + SVG + '</span>';
  }

  function fig(opt) {
    opt = opt || {};
    var inner = opt.pre || '';
    if (opt.halo) inner += halo(opt.haloCls || '', opt.haloStyle || '');
    inner += '<span class="sp-sil">' + SVG + '</span>';
    if (opt.lit) inner += '<span class="sp-lit ' + opt.lit + '"' + (opt.litStyle ? ' style="' + opt.litStyle + '"' : '') + '>' + SVG + '</span>';
    return '<div class="sp-fig' + (opt.cls ? ' ' + opt.cls : '') + '"' + (opt.style ? ' style="' + opt.style + '"' : '') + '>' + inner + '</div>';
  }

  function lbl(text, style) {
    return '<span class="sp-lbl" style="' + style + '">' + text + '</span>';
  }

  function rays(list) {
    return '<div class="sp-rays">' + list.map(function (r) {
      return I('sp-ray', r);
    }).join('') + '</div>';
  }

  var TRAILS = '<svg class="sp-trails" viewBox="0 0 260 146" preserveAspectRatio="none" aria-hidden="true">' +
    '<defs>' +
      '<linearGradient id="spG1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff4fd8"/><stop offset="1" stop-color="#ffd166"/></linearGradient>' +
      '<linearGradient id="spG2" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#26e6ff"/><stop offset="1" stop-color="#ff4fd8"/></linearGradient>' +
      '<linearGradient id="spG3" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffd166"/><stop offset="1" stop-color="#26e6ff"/></linearGradient>' +
    '</defs>' +
    '<path class="sp-trail sp-tr-1" pathLength="100" d="M30 98 C62 26 132 18 190 56" stroke="url(#spG1)"/>' +
    '<path class="sp-trail sp-tr-2" pathLength="100" d="M46 120 C102 62 172 88 230 40" stroke="url(#spG2)"/>' +
    '<path class="sp-trail sp-tr-3" pathLength="100" d="M40 72 C96 130 164 122 218 94" stroke="url(#spG3)"/>' +
    '</svg>';

  var GROUPS = {
    lighting: { dataKey: 'lightings', tag: '灯光预览' },
    color: { dataKey: 'colors', tag: '色调预览' },
    depth: { dataKey: 'stageDepths', tag: '纵深预览' },
    shape: { dataKey: 'lightShapes', tag: '光形预览' },
    scene: { dataKey: 'scenes', tag: '场景预览' },
    expression: { dataKey: 'expressions', tag: '表情预览', dir: 'style' },
    mood: { dataKey: 'visualMoods', tag: '视觉气质预览', dir: 'style' },
    angle: { dataKey: 'angles', tag: '机位预览', dir: 'camera' },
    focus: { dataKey: 'focusModes', tag: '焦点预览', dir: 'camera' },
    stabilization: { dataKey: 'stabilizations', tag: '稳定预览', dir: 'camera' },
    transition: { dataKey: 'shotTransitions', tag: '转场预览', dir: 'transition' },
    template: { dataKey: 'storyboardTemplates', tag: '分镜模板预览', dir: 'storyboard' },
    rhythm: { dataKey: 'cutRhythms', tag: '剪辑节奏预览', dir: 'rhythm' }
  };

  var GRID_GROUP = {
    lightingGrid: 'lighting',
    colorGrid: 'color',
    stageDepthGrid: 'depth',
    lightShapeGrid: 'shape',
    sceneGrid: 'scene',
    expressionGrid: 'expression',
    visualMoodGrid: 'mood',
    angleGrid: 'angle',
    focusGrid: 'focus',
    stabilizationGrid: 'stabilization',
    storyboardTemplateGrid: 'template',
    cutRhythmGrid: 'rhythm'
  };

  /* ---------- preview scenes ---------- */

  var PREVIEWS = {
    lighting: {
      softbox: {
        hint: '大面积柔光从左上方打来，过渡柔和，阴影很淡。',
        html: '<div class="sp-bg"></div>' +
          I('sp-glow sp-pulse', '--x:20%;--y:6%;--w:122%;--h:130%;--gc:rgba(255,238,218,.9)') +
          '<div class="sp-floor"></div>' +
          I('sp-shadow sp-sh-soft sp-sh-center') +
          fig({ style: '--fig:#f5e8df' })
      },
      hard_side: {
        hint: '右侧硬光直切，亮暗边界锐利、投影硬朗。',
        html: '<div class="sp-bg"></div>' +
          I('sp-wedge sp-lit-right sp-pulse') +
          '<div class="sp-floor"></div>' +
          I('sp-shadow sp-sh-left') +
          fig({ style: '--fig:#4a3a43', lit: 'sp-clip-r', litStyle: '--fig-lit:#ffe9d6' })
      },
      warm_back: {
        hint: '暖色逆光在身后，勾出金色轮廓与地面反光。',
        html: '<div class="sp-bg"></div>' +
          I('sp-glow sp-pulse', '--x:50%;--y:42%;--w:96%;--h:104%;--gc:rgba(255,140,58,.78)') +
          '<div class="sp-floor"></div>' +
          I('sp-refl sp-pulse') +
          I('sp-shadow sp-sh-soft sp-sh-center') +
          fig({ style: '--fig:#1c0e0c', halo: true, haloCls: 'sp-halo-warm sp-pulse' })
      },
      side_light: {
        hint: '光从左侧来，半张脸亮、半张脸暗，立体感强。',
        html: '<div class="sp-bg"></div>' +
          I('sp-glow sp-pulse', '--x:8%;--y:34%;--w:70%;--h:110%;--gc:rgba(255,224,190,.55)') +
          '<div class="sp-floor"></div>' +
          I('sp-shadow sp-sh-right') +
          fig({ style: '--fig:#3a2c37', lit: 'sp-clip-l', litStyle: '--fig-lit:#f6e5d8' })
      },
      front_light: {
        hint: '光从镜头方向正面打来，整体明亮、阴影最少。',
        html: '<div class="sp-bg"></div>' +
          I('sp-glow sp-pulse', '--x:50%;--y:26%;--w:118%;--h:112%;--gc:rgba(255,250,244,.8)') +
          '<div class="sp-floor"></div>' +
          I('sp-shadow sp-sh-soft sp-sh-center') +
          fig({ style: '--fig:#f8f1ea' })
      },
      overhead: {
        hint: '顶光自上而下，头肩被照亮，背景与脸部下方压暗。',
        html: '<div class="sp-bg"></div>' +
          '<div class="sp-floor"></div>' +
          I('sp-spot sp-pulse') +
          I('sp-cone sp-pulse') +
          I('sp-shadow sp-sh-soft sp-sh-center') +
          fig({ style: '--fig:#3d3238', lit: 'sp-clip-t', litStyle: '--fig-lit:#fff1dd' })
      },
      under_light: {
        hint: '光从脚下升上来，阴影方向反常，悬疑科幻感。',
        html: '<div class="sp-bg"></div>' +
          '<div class="sp-floor"></div>' +
          I('sp-glow sp-pulse', '--x:50%;--y:92%;--w:96%;--h:66%;--gc:rgba(132,120,255,.62)') +
          I('sp-cone sp-cone-up sp-pulse') +
          I('sp-shadow sp-sh-soft sp-sh-center') +
          fig({ style: '--fig:#231d33', lit: 'sp-clip-b', litStyle: '--fig-lit:#c9c2ff' })
      },
      three_point: {
        hint: '主光、补光、轮廓光三盏灯依次亮起，层次分明。',
        html: '<div class="sp-bg"></div>' +
          '<div class="sp-floor"></div>' +
          I('sp-glow', '--x:14%;--y:34%;--w:54%;--h:66%;--gc:rgba(255,214,170,.5)') +
          I('sp-glow', '--x:86%;--y:36%;--w:46%;--h:60%;--gc:rgba(170,208,255,.34)') +
          I('sp-glow sp-pulse', '--x:56%;--y:16%;--w:38%;--h:42%;--gc:rgba(255,150,214,.42)') +
          I('sp-lamp', 'left:13%;top:30%;--c:#ffd9b0;--d:-0.05s') +
          I('sp-lamp', 'right:13%;top:33%;--c:#b8d8ff;--d:-0.45s') +
          I('sp-lamp', 'left:64%;top:12%;--c:#ff9fd8;--d:-0.85s') +
          I('sp-shadow sp-sh-soft sp-sh-center') +
          fig({ style: '--fig:#f0e2d9', halo: true, haloCls: 'sp-halo-warm' }) +
          lbl('主光', 'left:4%;top:22%') +
          lbl('补光', 'right:4%;top:25%') +
          lbl('轮廓光', 'right:20%;top:5%')
      },
      window: {
        hint: '窗格状自然光落在左墙与地面，柔和且有生活感。',
        html: '<div class="sp-bg"></div>' +
          '<div class="sp-window"><i class="sp-pane"></i><i class="sp-pane"></i><i class="sp-pane"></i><i class="sp-pane"></i></div>' +
          '<div class="sp-floor"></div>' +
          I('sp-winpool sp-pulse') +
          I('sp-shadow sp-sh-right sp-sh-soft') +
          fig({ style: '--fig:#3c3130', lit: 'sp-clip-l', litStyle: '--fig-lit:#fff0d8' })
      },
      volumetric: {
        hint: '光穿过烟雾形成斜向光束，空气感与纵深都强。',
        html: '<div class="sp-bg"></div>' +
          I('sp-beam', '--x:4%;--rot:16deg;--w:15%;--bc:rgba(186,220,255,.5);--d:-0.1s') +
          I('sp-beam', '--x:32%;--rot:20deg;--w:19%;--bc:rgba(200,228,255,.42);--d:-0.9s') +
          I('sp-fog sp-drift') +
          '<div class="sp-floor"></div>' +
          I('sp-shadow sp-sh-soft sp-sh-center') +
          fig({ style: '--fig:#cfd8e6' }) +
          I('sp-beam', '--x:20%;--rot:15deg;--w:11%;--bc:rgba(214,236,255,.4);--d:-1.6s') +
          I('sp-dust sp-dust-1') + I('sp-dust sp-dust-2')
      },
      god_rays: {
        hint: '顶部缝隙射出放射状光柱，明暗交替像神圣光。',
        html: '<div class="sp-bg"></div>' +
          rays([
            '--rot:-44deg;--d:-0.1s',
            '--rot:-30deg;--d:-0.6s;--w:18px',
            '--rot:-16deg;--d:-1.1s',
            '--rot:-3deg;--d:-1.6s;--w:26px',
            '--rot:10deg;--d:-2.1s;--w:18px',
            '--rot:24deg;--d:-2.6s',
            '--rot:40deg;--d:-3.1s'
          ]) +
          I('sp-glow sp-pulse', '--x:50%;--y:0%;--w:48%;--h:36%;--gc:rgba(255,232,178,.95)') +
          '<div class="sp-floor"></div>' +
          I('sp-shadow sp-sh-soft sp-sh-center') +
          fig({ style: '--fig:#231a14', halo: true, haloCls: 'sp-halo-gold sp-pulse' })
      },
      lens_flare: {
        hint: '强光入镜产生横向光斑与一串鬼影光晕。',
        html: '<div class="sp-bg"></div>' +
          '<div class="sp-floor"></div>' +
          I('sp-glow sp-pulse', '--x:76%;--y:20%;--w:58%;--h:66%;--gc:rgba(255,196,236,.85)') +
          I('sp-flare-streak sp-pulse') +
          I('sp-flare-core sp-pulse') +
          I('sp-ghost sp-ghost-1') + I('sp-ghost sp-ghost-2') + I('sp-ghost sp-ghost-3') +
          I('sp-shadow sp-sh-soft sp-sh-center') +
          fig({ style: '--fig:#e8cfd8', halo: true, haloCls: 'sp-halo-pink' })
      },
      golden: {
        hint: '低角度暖金夕照从左后方来，长影、氛围温暖。',
        html: '<div class="sp-bg"></div>' +
          I('sp-sun sp-pulse') +
          I('sp-glow sp-pulse', '--x:18%;--y:30%;--w:82%;--h:88%;--gc:rgba(255,196,110,.55)') +
          '<div class="sp-floor"></div>' +
          I('sp-refl sp-refl-warm sp-pulse') +
          I('sp-shadow sp-sh-right sp-sh-soft sp-sh-long') +
          fig({ style: '--fig:#4a2a16', halo: true, haloCls: 'sp-halo-gold sp-pulse' })
      },
      blue_hour: {
        hint: '整场浸在冷蓝环境光里，安静、清冷、电影感。',
        html: '<div class="sp-bg"></div>' +
          I('sp-glow sp-pulse', '--x:50%;--y:56%;--w:100%;--h:64%;--gc:rgba(110,160,220,.5)') +
          '<div class="sp-floor"></div>' +
          I('sp-shadow sp-sh-soft sp-sh-center') +
          fig({ style: '--fig:#27354f', halo: true, haloCls: 'sp-halo-cool sp-pulse' })
      },
      chiaroscuro: {
        hint: '一束硬光斜切，亮部很亮、暗部沉入黑，戏剧张力强。',
        html: '<div class="sp-bg"></div>' +
          I('sp-wedge sp-wedge-diag sp-pulse') +
          '<div class="sp-floor"></div>' +
          I('sp-shadow sp-sh-right') +
          fig({ style: '--fig:#0f0c0e', lit: 'sp-clip-diag', litStyle: '--fig-lit:#f7eadf' })
      },
      silhouette: {
        hint: '主体背后强光，人物压成暗色剪影，只留外轮廓。',
        html: '<div class="sp-bg"></div>' +
          I('sp-glow sp-pulse', '--x:50%;--y:46%;--w:88%;--h:96%;--gc:rgba(255,224,170,.8)') +
          '<div class="sp-floor"></div>' +
          I('sp-shadow sp-sh-soft sp-sh-center') +
          fig({ style: '--fig:#140b09' })
      },
      haze: {
        hint: '薄雾把光线揉散，画面朦胧、层次柔化。',
        html: '<div class="sp-bg"></div>' +
          I('sp-fog sp-drift') +
          '<div class="sp-floor"></div>' +
          I('sp-shadow sp-sh-soft sp-sh-center') +
          fig({ style: '--fig:#cbc3ca' }) +
          I('sp-fog sp-drift-rev sp-fog-front') +
          I('sp-glow sp-pulse', '--x:46%;--y:30%;--w:96%;--h:88%;--gc:rgba(224,230,240,.34)')
      },
      neon: {
        hint: '两侧霓虹灯管闪烁，品红与青蓝把人物染成彩光。',
        html: '<div class="sp-bg"></div>' +
          I('sp-neon sp-neon-l') + I('sp-neon sp-neon-r') +
          '<div class="sp-floor"></div>' +
          I('sp-neon-refl sp-neon-refl-l') + I('sp-neon-refl sp-neon-refl-r') +
          I('sp-shadow sp-sh-soft sp-sh-center') +
          fig({ style: '--fig:#2a1b3a' }) +
          I('sp-wash sp-wash-l') + I('sp-wash sp-wash-r')
      },
      dappled: {
        hint: '树叶缝隙的碎光斑落在人物与地面上，轻微晃动。',
        html: '<div class="sp-bg"></div>' +
          '<div class="sp-floor"></div>' +
          I('sp-shadow sp-sh-soft sp-sh-center') +
          fig({ style: '--fig:#f1dfbe' }) +
          I('sp-dapple')
      },
      venetian: {
        hint: '百叶窗投下规则条纹光影，缓慢横移，神秘悬疑。',
        html: '<div class="sp-bg"></div>' +
          '<div class="sp-floor"></div>' +
          I('sp-shadow sp-sh-soft sp-sh-center') +
          fig({ style: '--fig:#ecd9bd' }) +
          I('sp-venetian') +
          I('sp-vig')
      },
      spotlight: {
        hint: '黑暗舞台上一束聚光锁定人物，四周压黑。',
        html: '<div class="sp-bg"></div>' +
          I('sp-cone sp-pulse', '--w:52%;--h:86%;--gc:rgba(255,246,224,.5)') +
          '<div class="sp-floor"></div>' +
          I('sp-spot sp-pulse') +
          I('sp-shadow sp-sh-soft sp-sh-center') +
          fig({ style: '--fig:#f3e6d6' }) +
          I('sp-vig sp-vig-strong')
      },
      rim_light: {
        hint: '后侧来的光在人物边缘勾出一圈亮线，与背景分离。',
        html: '<div class="sp-bg"></div>' +
          '<div class="sp-floor"></div>' +
          I('sp-rimfloor sp-pulse') +
          fig({ style: '--fig:#17101d', pre: halo('sp-halo-rimw sp-pulse') + halo('sp-halo-rimt sp-pulse') })
      },
      gel: {
        hint: '多张彩色色片叠加，光色在人物身上流动变化。',
        html: '<div class="sp-bg"></div>' +
          '<div class="sp-floor"></div>' +
          I('sp-shadow sp-sh-soft sp-sh-center') +
          fig({ style: '--fig:#e9dcd6' }) +
          I('sp-gel sp-gel-1') + I('sp-gel sp-gel-2') + I('sp-gel sp-gel-3')
      },
      light_painting: {
        hint: '暗场里彩色光轨绕人物划出弧线，像光绘长曝光。',
        html: '<div class="sp-bg"></div>' +
          '<div class="sp-floor"></div>' +
          I('sp-glow', '--x:50%;--y:52%;--w:52%;--h:60%;--gc:rgba(255,110,210,.16)') +
          fig({ style: '--fig:#241a2b' }) +
          TRAILS
      },
      caustics: {
        hint: '水面折射的青绿波纹在墙面与人物身上晃动。',
        html: '<div class="sp-bg"></div>' +
          I('sp-caustic sp-caustic-a') + I('sp-caustic sp-caustic-b') +
          '<div class="sp-floor"></div>' +
          I('sp-caustic sp-caustic-floor sp-caustic-a') +
          I('sp-shadow sp-sh-soft sp-sh-center') +
          fig({ style: '--fig:#bfeee8' })
      },
      projection: {
        hint: '投影仪把几何图案打在墙面和人物身上并缓慢平移。',
        html: '<div class="sp-bg"></div>' +
          I('sp-cone', '--x:16%;--w:64%;--h:100%;--rot:24deg;--gc:rgba(150,190,255,.28);--blur:5px') +
          I('sp-proj-src sp-pulse') +
          '<div class="sp-floor"></div>' +
          I('sp-shadow sp-sh-soft sp-sh-center') +
          fig({ style: '--fig:#8f9bb5' }) +
          I('sp-proj')
      },
      moving_beam: {
        hint: '一束强光从画面一侧扫到另一侧，扫过瞬间人物被提亮。',
        html: '<div class="sp-bg"></div>' +
          '<div class="sp-floor"></div>' +
          I('sp-shadow sp-sh-soft sp-sh-center') +
          fig({ style: '--fig:#d8c6dc' }) +
          I('sp-sweep') + I('sp-sweep sp-sweep-2') +
          I('sp-sweep-pool')
      }
    },

    color: {
      commercial: {
        hint: '干净高调，白灰基底加柔和抛光高光。',
        chips: ['#f6f1ec', '#c9b8b1', '#8b7f7a'],
        html: '<div class="sp-bg"></div>' +
          I('sp-glow sp-pulse', '--x:50%;--y:22%;--w:124%;--h:104%;--gc:rgba(255,252,246,.9)') +
          '<div class="sp-floor"></div>' +
          I('sp-shadow sp-sh-soft sp-sh-center') +
          fig({ style: '--fig:#8e7b74', pre: halo('sp-halo-clean') }) +
          I('sp-sheen')
      },
      film: {
        hint: '暖棕复古色调，带颗粒、漏光与柔和高光。',
        chips: ['#e9b877', '#8f6b4a', '#3b2415'],
        html: '<div class="sp-bg"></div>' +
          I('sp-glow sp-pulse', '--x:30%;--y:36%;--w:90%;--h:90%;--gc:rgba(255,170,90,.45)') +
          '<div class="sp-floor"></div>' +
          I('sp-shadow sp-sh-soft sp-sh-center') +
          fig({ style: '--fig:#f0cf9c', pre: halo('sp-halo-gold') }) +
          I('sp-leak sp-flicker') +
          I('sp-grain sp-grain-flick') +
          I('sp-vig')
      },
      neon: {
        hint: '深黑底配品红与青蓝，高反差的夜店霓虹。',
        chips: ['#ff2bd1', '#26e6ff', '#12061c'],
        html: '<div class="sp-bg"></div>' +
          I('sp-glow sp-flicker', '--x:18%;--y:44%;--w:62%;--h:88%;--gc:rgba(255,43,209,.62)') +
          I('sp-glow sp-flicker-2', '--x:82%;--y:40%;--w:62%;--h:84%;--gc:rgba(38,230,255,.56)') +
          '<div class="sp-floor"></div>' +
          I('sp-neon-refl sp-neon-refl-l') + I('sp-neon-refl sp-neon-refl-r') +
          fig({ style: '--fig:#1c0f2a', pre: halo('sp-halo-nm sp-pulse') + halo('sp-halo-nc sp-pulse') }) +
          I('sp-vig')
      },
      airy: {
        hint: '明亮低对比的粉彩日系，肤色清透。',
        chips: ['#fde2e4', '#dcecff', '#fff7e6'],
        html: '<div class="sp-bg"></div>' +
          I('sp-glow sp-pulse', '--x:50%;--y:20%;--w:126%;--h:110%;--gc:rgba(255,255,255,.75)') +
          I('sp-bokeh sp-drift-soft') +
          '<div class="sp-floor"></div>' +
          I('sp-shadow sp-sh-soft sp-sh-center') +
          fig({ style: '--fig:#e7b9c4', pre: halo('sp-halo-clean') })
      },
      dark: {
        hint: '低调青黑环境配暖橙肤色，硬阴影、电影感。',
        chips: ['#123037', '#ff9a56', '#05090b'],
        html: '<div class="sp-bg"></div>' +
          I('sp-wedge sp-wedge-orange sp-pulse') +
          I('sp-glow sp-pulse', '--x:82%;--y:38%;--w:56%;--h:84%;--gc:rgba(255,140,66,.5)') +
          '<div class="sp-floor"></div>' +
          I('sp-shadow sp-sh-left') +
          fig({ style: '--fig:#0c181d', lit: 'sp-clip-r', litStyle: '--fig-lit:#ef9c62' }) +
          I('sp-vig')
      },
      fancam: {
        hint: '紫粉舞台光束、反光地板与高光溢出，像直拍。',
        chips: ['#ff6ad5', '#8a4dff', '#1a0a2a'],
        html: '<div class="sp-bg"></div>' +
          I('sp-beam', '--x:4%;--rot:24deg;--w:14%;--bc:rgba(255,110,220,.55);--d:-0.2s') +
          I('sp-beam', '--x:46%;--rot:-14deg;--w:12%;--bc:rgba(170,120,255,.5);--d:-1.2s') +
          I('sp-beam', '--x:72%;--rot:12deg;--w:16%;--bc:rgba(255,180,240,.45);--d:-2s') +
          '<div class="sp-floor"></div>' +
          I('sp-gloss') +
          I('sp-shadow sp-sh-soft sp-sh-center') +
          fig({ style: '--fig:#f7d9ec', pre: halo('sp-halo-pink sp-pulse') }) +
          I('sp-vig')
      },
      outdoor: {
        hint: '黄金阳光与暖肤色，画面自然通透。',
        chips: ['#ffd89a', '#ffb35c', '#7fb8f5'],
        html: '<div class="sp-bg"></div>' +
          I('sp-sun sp-sun-soft sp-pulse') +
          I('sp-glow sp-pulse', '--x:76%;--y:22%;--w:70%;--h:76%;--gc:rgba(255,226,160,.65)') +
          '<div class="sp-floor"></div>' +
          I('sp-shadow sp-sh-left sp-sh-long sp-sh-soft') +
          fig({ style: '--fig:#e9b489', pre: halo('sp-halo-gold sp-pulse') })
      },
      teal_orange: {
        hint: '青色环境衬橙色人物，互补对比强烈。',
        chips: ['#155a62', '#ff9a56', '#f5d6a0'],
        html: '<div class="sp-bg"></div>' +
          I('sp-wedge sp-wedge-orange sp-pulse') +
          I('sp-glow sp-pulse', '--x:84%;--y:40%;--w:58%;--h:86%;--gc:rgba(255,150,70,.55)') +
          '<div class="sp-floor"></div>' +
          I('sp-shadow sp-sh-left') +
          fig({ style: '--fig:#0c3238', lit: 'sp-clip-r', litStyle: '--fig-lit:#ff9d5c' })
      },
      monochrome: {
        hint: '完全去色，靠强明暗与线条塑造姿态。',
        chips: ['#f4f4f4', '#8a8a8a', '#0b0b0b'],
        html: '<div class="sp-bg"></div>' +
          I('sp-wedge sp-wedge-gray sp-pulse') +
          '<div class="sp-floor"></div>' +
          I('sp-shadow sp-sh-left') +
          fig({ style: '--fig:#0b0b0b', lit: 'sp-clip-r', litStyle: '--fig-lit:#f4f4f4' }) +
          I('sp-grain sp-grain-flick') +
          I('sp-vig sp-vig-strong')
      },
      candy_pop: {
        hint: '高饱和粉紫撞色，甜辣潮流、糖纸感。',
        chips: ['#ff5fa2', '#b44cff', '#ffd166'],
        html: '<div class="sp-bg"></div>' +
          I('sp-bubble sp-bubble-1') + I('sp-bubble sp-bubble-2') + I('sp-bubble sp-bubble-3') +
          '<div class="sp-floor"></div>' +
          I('sp-shadow sp-sh-soft sp-sh-center') +
          fig({ style: '--fig:#fff0f8', pre: halo('sp-halo-pink') }) +
          I('sp-sheen')
      },
      muted_earth: {
        hint: '低饱和暖灰棕大地色，安静高级、不抢人物。',
        chips: ['#8a7969', '#5b4c41', '#c9b39c'],
        html: '<div class="sp-bg"></div>' +
          I('sp-glow sp-pulse', '--x:44%;--y:30%;--w:104%;--h:98%;--gc:rgba(206,176,146,.42)') +
          '<div class="sp-floor"></div>' +
          I('sp-shadow sp-sh-soft sp-sh-center') +
          fig({ style: '--fig:#d7c1aa', pre: halo('sp-halo-warm') })
      }
    },

    depth: {
      flat: {
        hint: '只有一块平背景，没有前中后景，人物最突出。',
        html: '<div class="sp-bg"></div>' +
          '<div class="sp-floor sp-floor-flat"></div>' +
          I('sp-shadow sp-sh-soft sp-sh-center') +
          fig({ style: '--fig:#e6dbe6' })
      },
      layered: {
        hint: '前景模糊、人物清晰、背景退后，视差拉开三层。',
        html: '<div class="sp-bg"></div>' +
          '<div class="sp-lyr sp-lyr-bg"><i></i><i></i></div>' +
          '<div class="sp-floor"></div>' +
          I('sp-shadow sp-sh-soft sp-sh-center') +
          fig({ style: '--fig:#f0e2dc' }) +
          '<div class="sp-lyr sp-lyr-fg"><i></i><i></i><i></i></div>'
      },
      reflective: {
        hint: '镜面地板映出倒影，空间向下延伸一倍。',
        html: '<div class="sp-bg"></div>' +
          I('sp-glow sp-pulse', '--x:50%;--y:54%;--w:76%;--h:74%;--gc:rgba(255,150,120,.35)') +
          '<div class="sp-floor sp-floor-gloss"></div>' +
          I('sp-gloss') +
          fig({ cls: 'sp-fig-ref', style: '--fig:#d7c3d9' }) +
          fig({ style: '--fig:#f3e5df', pre: halo('sp-halo-warm') })
      },
      haze: {
        hint: '烟雾与光束分出远近，前后景都笼在空气感里。',
        html: '<div class="sp-bg"></div>' +
          I('sp-beam', '--x:12%;--rot:22deg;--w:16%;--bc:rgba(190,170,255,.42);--d:-0.3s') +
          I('sp-beam', '--x:64%;--rot:-18deg;--w:14%;--bc:rgba(255,170,220,.34);--d:-1.4s') +
          I('sp-fog sp-drift') +
          '<div class="sp-floor"></div>' +
          I('sp-shadow sp-sh-soft sp-sh-center') +
          fig({ style: '--fig:#c9bed6' }) +
          I('sp-fog sp-drift-rev sp-fog-front')
      },
      mirrors: {
        hint: '两侧镜墙映出重复镜像，空间被向左右扩展。',
        html: '<div class="sp-bg"></div>' +
          I('sp-mirror sp-mirror-l') + I('sp-mirror sp-mirror-r') +
          fig({ cls: 'sp-mirror-fig sp-mirror-fig-l', style: '--fig:#a99dc0' }) +
          fig({ cls: 'sp-mirror-fig sp-mirror-fig-r', style: '--fig:#a99dc0' }) +
          '<div class="sp-floor"></div>' +
          I('sp-shadow sp-sh-soft sp-sh-center') +
          fig({ style: '--fig:#efe2ee', pre: halo('sp-halo-cool') })
      },
      corridor: {
        hint: '一点透视走廊，两侧墙线向中心汇聚，适合推进。',
        html: '<div class="sp-corr">' +
          '<div class="sp-bg sp-corr-back"></div>' +
          I('sp-corr-wall sp-corr-wall-l') + I('sp-corr-wall sp-corr-wall-r') +
          I('sp-corr-ceil') + I('sp-corr-floor') +
          I('sp-corr-glow sp-pulse') +
          I('sp-corr-door sp-corr-door-1') +
          I('sp-corr-door sp-corr-door-2') +
          I('sp-corr-door sp-corr-door-3') +
          fig({ style: '--fig:#e9dbe0', pre: halo('sp-halo-cool') }) +
          '</div>'
      },
      foreground_frame: {
        hint: '前景门框、植物虚化框住画面，主体在框中。',
        html: '<div class="sp-bg"></div>' +
          '<div class="sp-ff-bg"><i></i><i></i><i></i></div>' +
          '<div class="sp-floor"></div>' +
          I('sp-shadow sp-sh-soft sp-sh-center') +
          fig({ style: '--fig:#f0e3da' }) +
          '<div class="sp-ff-fg"><i class="sp-ff-l"></i><i class="sp-ff-r"></i><i class="sp-ff-t"></i></div>'
      },
      crowd_depth: {
        hint: '前景人群虚化遮住下沿，主体站在更远处。',
        html: '<div class="sp-bg"></div>' +
          I('sp-bokeh sp-bokeh-stage sp-drift-soft') +
          I('sp-glow sp-pulse', '--x:50%;--y:48%;--w:74%;--h:76%;--gc:rgba(255,170,210,.32)') +
          '<div class="sp-floor"></div>' +
          I('sp-shadow sp-sh-soft sp-sh-center') +
          fig({ style: '--fig:#f4e3dc' }) +
          '<div class="sp-crowd"><i></i><i></i><i></i><i></i><i></i></div>'
      },
      glass_layers: {
        hint: '多层玻璃错位叠在镜头前，反光与透视制造纵深。',
        html: '<div class="sp-bg"></div>' +
          '<div class="sp-floor"></div>' +
          I('sp-shadow sp-sh-soft sp-sh-center') +
          fig({ style: '--fig:#e3d8e8' }) +
          I('sp-glass sp-glass-a') + I('sp-glass sp-glass-b')
      }
    },

    shape: {
      soft: {
        hint: '大面积柔光包裹人物，阴影边缘化开、几乎看不见。',
        html: '<div class="sp-bg"></div>' +
          I('sp-dome sp-pulse') +
          '<div class="sp-floor"></div>' +
          I('sp-shadow sp-sh-soft sp-sh-center sp-sh-wide') +
          fig({ style: '--fig:#f6ebe2' })
      },
      hard: {
        hint: '硬光边界刀切般清楚，投影轮廓锐利有力。',
        html: '<div class="sp-bg"></div>' +
          I('sp-hardbox sp-pulse') +
          '<div class="sp-floor"></div>' +
          I('sp-spot sp-spot-hard sp-pulse') +
          I('sp-shadow sp-sh-left sp-sh-hard') +
          fig({ style: '--fig:#3c2e33', lit: 'sp-clip-r', litStyle: '--fig-lit:#fff0df' })
      },
      rim: {
        hint: '人物边缘被亮线包住，像从背景上被剥下来。',
        html: '<div class="sp-bg"></div>' +
          '<div class="sp-floor"></div>' +
          I('sp-rimfloor sp-pulse') +
          fig({ style: '--fig:#191320', pre: halo('sp-halo-rimw sp-pulse') + halo('sp-halo-rimt sp-pulse') })
      },
      beam: {
        hint: '烟雾里几道可见光束交错扫动，舞台感十足。',
        html: '<div class="sp-bg"></div>' +
          I('sp-fog sp-drift') +
          I('sp-beam', '--x:-4%;--rot:26deg;--w:15%;--bc:rgba(180,220,255,.55);--d:-0.1s') +
          I('sp-beam', '--x:24%;--rot:18deg;--w:18%;--bc:rgba(255,210,160,.5);--d:-0.8s') +
          I('sp-beam', '--x:60%;--rot:-20deg;--w:14%;--bc:rgba(255,160,220,.48);--d:-1.5s') +
          I('sp-beam', '--x:80%;--rot:-14deg;--w:15%;--bc:rgba(180,240,255,.45);--d:-2.2s') +
          '<div class="sp-floor"></div>' +
          I('sp-shadow sp-sh-soft sp-sh-center') +
          fig({ style: '--fig:#efe2da' })
      },
      practical: {
        hint: '霓虹灯牌、吊灯等光源直接入画，自己发光。',
        html: '<div class="sp-bg"></div>' +
          I('sp-sign sp-flicker') +
          '<div class="sp-pendant sp-sway"><i class="sp-pendant-cord"></i><i class="sp-pendant-shade"></i><i class="sp-pendant-cone"></i></div>' +
          I('sp-sconce sp-flicker-2') +
          '<div class="sp-floor"></div>' +
          I('sp-shadow sp-sh-soft sp-sh-center') +
          fig({ style: '--fig:#f3e2d2', halo: true, haloCls: 'sp-halo-warm sp-pulse' })
      },
      silhouette: {
        hint: '背光把人物压成剪影，只靠轮廓与姿态说话。',
        html: '<div class="sp-bg"></div>' +
          I('sp-lightpanel sp-pulse') +
          '<div class="sp-floor"></div>' +
          I('sp-spill sp-pulse') +
          I('sp-shadow sp-sh-left sp-sh-soft') +
          fig({ style: '--fig:#120a0c' })
      },
      strobe: {
        hint: '硬光按节拍高频闪烁，一亮一灭充满能量。',
        html: '<div class="sp-bg"></div>' +
          '<div class="sp-floor"></div>' +
          I('sp-shadow sp-sh-soft sp-sh-center') +
          fig({ style: '--fig:#e8dde6' }) +
          I('sp-strobe-src sp-pulse') +
          I('sp-flash')
      },
      gobo: {
        hint: '花纹图案投在墙面与人物身上，缓慢转动。',
        html: '<div class="sp-bg"></div>' +
          I('sp-cone', '--x:22%;--w:46%;--h:96%;--rot:26deg;--gc:rgba(214,190,255,.32);--blur:6px') +
          I('sp-gobo-src sp-pulse') +
          '<div class="sp-floor"></div>' +
          I('sp-shadow sp-sh-soft sp-sh-center') +
          fig({ style: '--fig:#cdbfe0' }) +
          I('sp-gobo')
      },
      light_bar: {
        hint: '几根条形灯管依次亮起，光线笔直利落。',
        html: '<div class="sp-bg"></div>' +
          I('sp-bar sp-bar-1') + I('sp-bar sp-bar-2') + I('sp-bar sp-bar-3') +
          '<div class="sp-floor"></div>' +
          I('sp-bar-refl sp-bar-refl-1') + I('sp-bar-refl sp-bar-refl-2') + I('sp-bar-refl sp-bar-refl-3') +
          I('sp-shadow sp-sh-soft sp-sh-center') +
          fig({ style: '--fig:#d7e2ee', pre: halo('sp-halo-cool sp-pulse') })
      }
    }
  };

  /* 04 场景: one shared stage skeleton, 13 scene-specific CSS skins. */
  function sceneHtml(id) {
    return '<div class="sp-sc sp-sc-' + id + '">' +
      '<div class="sp-sc-bg"></div>' +
      '<div class="sp-sc-feat"></div>' +
      '<div class="sp-sc-feat2"></div>' +
      '<div class="sp-sc-floor"></div>' +
      '<div class="sp-sc-air"></div>' +
      fig({ cls: 'sp-sc-fig', style: '--fig:#fff0f6' }) +
      '</div>';
  }

  var SCENE_IDS = [
    'dance_studio', 'bedroom', 'stage', 'nightclub', 'street', 'beach', 'pool',
    'studio', 'vintage', 'rooftop', 'parking_garage', 'neon_alley', 'industrial'
  ];
  PREVIEWS.scene = {};
  SCENE_IDS.forEach(function (id) {
    PREVIEWS.scene[id] = { html: sceneHtml(id) };
  });

  /* 02 表情: one shared face schematic, 22 CSS skins for brows / eyes / lips / cheeks. */
  var FACE_SVG = '<svg viewBox="0 0 120 68" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
    '<ellipse class="sp-f-head" cx="60" cy="36" rx="27" ry="31"/>' +
    '<path class="sp-f-hair" d="M31 34 C30 8 44 2 60 2 C76 2 90 8 89 34 C85 20 76 14 60 14 C44 14 35 20 31 34 Z"/>' +
    '<g class="sp-f-brow-l"><path d="M40 27 Q46 24 52 26"/></g>' +
    '<g class="sp-f-brow-r"><path d="M68 26 Q74 24 80 27"/></g>' +
    '<g class="sp-f-eye-l"><ellipse class="sp-f-white" cx="46" cy="34" rx="6.2" ry="4.2"/><circle class="sp-f-pupil" cx="46" cy="34" r="2.6"/>' +
      '<rect class="sp-f-lid" x="39" y="29" width="14" height="5.5"/></g>' +
    '<g class="sp-f-eye-r"><ellipse class="sp-f-white" cx="74" cy="34" rx="6.2" ry="4.2"/><circle class="sp-f-pupil" cx="74" cy="34" r="2.6"/>' +
      '<rect class="sp-f-lid" x="67" y="29" width="14" height="5.5"/></g>' +
    '<ellipse class="sp-f-blush sp-f-blush-l" cx="39" cy="43" rx="6" ry="3"/>' +
    '<ellipse class="sp-f-blush sp-f-blush-r" cx="81" cy="43" rx="6" ry="3"/>' +
    '<path class="sp-f-mouth" d="M52 50 Q60 54 68 50"/>' +
    '<path class="sp-f-mouth-open" d="M53 49 Q60 59 67 49 Z"/>' +
    '</svg>';

  function faceHtml(id) {
    return '<div class="sp-face sp-ex-' + id + '">' +
      '<div class="sp-face-bg"></div>' +
      '<div class="sp-face-figure">' + FACE_SVG + '</div>' +
      '</div>';
  }

  /* 02 视觉气质: one shared atmosphere canvas, 11 CSS skins. */
  function moodHtml(id) {
    return '<div class="sp-mo sp-mo-' + id + '">' +
      '<i class="sp-mo-bg"></i>' +
      '<i class="sp-mo-fx"></i>' +
      '<i class="sp-mo-fx2"></i>' +
      '<i class="sp-mo-grain"></i>' +
      fig({ cls: 'sp-mo-fig', style: '--fig:#f5e9f2' }) +
      '</div>';
  }

  var EXPRESSION_HINTS = {
    auto: '按当前辣度自动匹配表情与眼神，随段落切换。',
    playful_smile: '嘴角轻扬带一点俏皮，甜而轻快。',
    confident_smirk: '单侧嘴角上提，带一点挑衅的自信。',
    half_lidded: '眼睑半垂、目光松弛，慵懒又有掌控感。',
    wink: '单眼轻轻一闭，明确的俏皮表情点。',
    cool_gaze: '不笑，目光稳定直视镜头，气场清冷。',
    chin_up: '下巴微抬，从下往上看向镜头，气场更强。',
    parted_lips: '双唇轻轻分开，近景更有呼吸感。',
    eyebrow_raise: '单侧眉轻挑，带一点戏剧性的挑衅。',
    eyes_closed: '双眼轻合，沉浸进音乐与身体律动。',
    over_shoulder: '侧身回望镜头，转身前的表情点。',
    lip_bite: '下唇向内轻抿的静态唇形，俏皮有张力。',
    soft_smile_away: '嘴角带笑、视线轻轻移开，含蓄有故事。',
    anger: '眉头锁紧、目光锐利、嘴角下压。',
    confusion: '单侧挑眉、视线偏移，带一点疑惑。',
    happy: '眉眼舒展、嘴角上扬的自然微笑。',
    nervous: '目光游移、嘴唇轻抿、下颌微收。',
    surprise: '双眉抬起、眼睛睁大、嘴巴微张。',
    sadness: '眼神黯淡、嘴角下垂，情绪向内收。',
    hidden_emotion: '表面带笑、眼神失落的内外反差。',
    delight: '双眉抬起、眼里有期待的光。',
    shyness: '脸颊微红、眼神躲闪、嘴角轻抿。'
  };

  var MOOD_HINTS = {
    naturalistic: '像现场偷拍，保留呼吸感与轻微不确定性。',
    editorial: '姿态明确、线条干净，像杂志内页。',
    cinematic: '有前后因果与情绪留白，不只是动作展示。',
    music_video: '造型感强、卡点清楚、灯光风格化。',
    retro_video: '轻微颗粒、柔和溢出，像旧磁带。',
    athletic: '力量、汗水与真实重心，偏向运动摄影。',
    high_key: '通透明亮、几乎没有硬阴影，广告与美妆大片感。',
    noir: '低调光、单侧硬阴影，冷艳神秘。',
    vaporwave: '霓虹、网格与复古未来主义，强风格化。',
    bw_editorial: '去色后靠线条、明暗与姿态塑形。',
    sunset_dream: '暖雾、柔焦与金色余晖，梦幻松弛。'
  };

  PREVIEWS.expression = {};
  Object.keys(EXPRESSION_HINTS).forEach(function (id) {
    PREVIEWS.expression[id] = { hint: EXPRESSION_HINTS[id], html: faceHtml(id) };
  });
  PREVIEWS.mood = {};
  Object.keys(MOOD_HINTS).forEach(function (id) {
    PREVIEWS.mood[id] = { hint: MOOD_HINTS[id], html: moodHtml(id) };
  });

  /* 05 机位角度: side-view camera + frustum + dancer silhouette, 9 CSS skins. */
  var ANGLE_SVG = '<svg viewBox="0 0 120 68" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
    '<g class="sp-ag-world">' +
      '<line class="sp-ag-ground" x1="4" y1="60" x2="116" y2="60"/>' +
      '<g class="sp-ag-subject">' +
        '<circle cx="68" cy="21" r="5"/>' +
        '<path class="sp-ag-body" d="M68 26 L68 43 M68 30 L58 25 M68 30 L78 34 M68 43 L60 60 M68 43 L76 60"/>' +
      '</g>' +
      '<g class="sp-ag-cam">' +
        '<path class="sp-ag-cone" d="M2 0 L48 -17 L48 17 Z"/>' +
        '<rect class="sp-ag-box" x="-11" y="-5" width="13" height="10" rx="2"/>' +
        '<circle class="sp-ag-lens" cx="2" cy="0" r="3"/>' +
        '<path class="sp-ag-stand" d="M-4 5 L-4 16 M-9 16 L1 16"/>' +
      '</g>' +
      '<g class="sp-ag-fg">' +
        '<path class="sp-ag-shoulder" d="M2 68 C4 50 14 44 24 44 C34 44 38 52 40 68 Z"/>' +
      '</g>' +
    '</g>' +
    '</svg>';

  function angleHtml(id) {
    return '<div class="sp-ag sp-ag-' + id + '">' + ANGLE_SVG + '</div>';
  }

  /* 05 焦点策略: depth planes + focus box + dancer, 9 CSS skins. */
  var FOCUS_SVG = '<svg viewBox="0 0 120 68" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
    '<rect class="sp-fc-bg" x="0" y="0" width="120" height="68"/>' +
    '<g class="sp-fc-far"><circle cx="20" cy="16" r="6"/><circle cx="100" cy="22" r="8"/><circle cx="32" cy="54" r="5"/><circle cx="96" cy="52" r="6"/></g>' +
    '<g class="sp-fc-near"><path d="M4 68 L4 48 M14 68 L14 40 M106 68 L106 44 M116 68 L116 52"/></g>' +
    '<g class="sp-fc-subject">' +
      '<circle class="sp-fc-head" cx="60" cy="21" r="6"/>' +
      '<circle class="sp-fc-eye" cx="60" cy="20" r="1.5"/>' +
      '<path class="sp-fc-body" d="M60 27 L60 46 M60 31 L50 27 M60 31 L70 27 M60 46 L53 62 M60 46 L67 62"/>' +
      '<circle class="sp-fc-hand" cx="48" cy="37" r="3.2"/>' +
      '<circle class="sp-fc-hand" cx="72" cy="37" r="3.2"/>' +
    '</g>' +
    '<line class="sp-fc-plane" x1="60" y1="4" x2="60" y2="64"/>' +
    '<g class="sp-fc-focus"><rect class="sp-fc-box" x="51" y="12" width="18" height="18" rx="3"/>' +
      '<path class="sp-fc-corner" d="M51 16 L51 12 L55 12 M65 12 L69 12 L69 16 M51 26 L51 30 L55 30 M65 30 L69 30 L69 26"/></g>' +
    '</svg>';

  function focusHtml(id) {
    return '<div class="sp-fc sp-fc-' + id + '">' + FOCUS_SVG + '</div>';
  }

  var ANGLE_HINTS = {
    eye_level: '镜头与视线齐平，自然稳定，最容易看清动作全貌。',
    low: '机位略低于视线，气场更稳，注意不要过度仰拍。',
    high: '机位略高于视线，更俏皮放松，气势会稍弱。',
    three_quarter: '从侧前方拍摄，兼顾表情与身体线条、动作方向。',
    side: '正侧面拍摄，突出曲线、发丝与轮廓线条。',
    dutch: '画面轻微倾斜，制造不安与动感。',
    top_down: '垂直向下俯拍，强调地面图案与队形。',
    worm_eye: '极低机位贴地仰拍，气场与压迫感强。',
    over_shoulder: '借前景肩背入画，增加层次与窥视感。'
  };

  var FOCUS_HINTS = {
    locked_face: '焦点始终锁定在脸上，不随手部或景深漂移。',
    face_track: '移动中持续跟住脸部，保持面容清晰。',
    hand_transfer: '焦点从脸平滑转移到手部细节。',
    foreground_to_subject: '前景细节先实后虚，焦点落到主体。',
    deep_accept: '人物与环境都清晰，前后景不虚化。',
    soft_separation: '主体清晰，背景柔和分离，突出轮廓。',
    eye_track: '移动中锁定双眼，近景更抓人。',
    hand_detail: '焦点跟随手部与指尖动作，适合手部特写。',
    plane_lock: '焦点固定在某一纵深平面，前后自然虚化。'
  };

  PREVIEWS.angle = {};
  Object.keys(ANGLE_HINTS).forEach(function (id) {
    PREVIEWS.angle[id] = { hint: ANGLE_HINTS[id], html: angleHtml(id) };
  });
  PREVIEWS.focus = {};
  Object.keys(FOCUS_HINTS).forEach(function (id) {
    PREVIEWS.focus[id] = { hint: FOCUS_HINTS[id], html: focusHtml(id) };
  });

  /* 05 稳定方式: rig + viewfinder + motion trace, 8 CSS skins. */
  var STAB_SVG = '<svg viewBox="0 0 120 68" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
    '<g class="sp-st-world">' +
      '<path class="sp-st-trace" d="M6 56 Q28 56 50 56"/>' +
      '<g class="sp-st-cam">' +
        '<path class="sp-st-rig sp-st-rig-tripod" d="M24 34 L15 60 M24 34 L24 60 M24 34 L33 60"/>' +
        '<path class="sp-st-rig sp-st-rig-jib" d="M6 58 L44 20 M14 58 L22 58 M6 58 L6 64"/>' +
        '<path class="sp-st-rig sp-st-rig-rail" d="M6 58 L46 58 M10 54 L10 62 M26 54 L26 62 M42 54 L42 62"/>' +
        '<path class="sp-st-rig sp-st-rig-handle" d="M20 38 L14 52 L20 56"/>' +
        '<path class="sp-st-rig sp-st-rig-gimbal" d="M20 42 L20 52 C20 56 26 56 26 50 L26 40"/>' +
        '<path class="sp-st-rig sp-st-rig-shoulder" d="M18 40 C14 44 14 54 20 58 L32 58"/>' +
        '<g class="sp-st-rig sp-st-rig-drone">' +
          '<path d="M12 24 L36 24"/>' +
          '<circle cx="11" cy="24" r="6"/><circle cx="37" cy="24" r="6"/>' +
          '<circle cx="11" cy="24" r="2"/><circle cx="37" cy="24" r="2"/>' +
        '</g>' +
        '<rect class="sp-st-box" x="17" y="26" width="16" height="11" rx="2"/>' +
        '<path class="sp-st-lens" d="M33 28 L40 25 L40 38 L33 35 Z"/>' +
        '<circle class="sp-st-rec" cx="21" cy="29" r="1.2"/>' +
      '</g>' +
      '<path class="sp-st-ray" d="M42 31 L60 20 M42 31 L60 42"/>' +
      '<g class="sp-st-frame">' +
        '<rect class="sp-st-screen" x="62" y="10" width="50" height="44" rx="3"/>' +
        '<g class="sp-st-figure">' +
          '<circle cx="87" cy="25" r="4"/>' +
          '<path d="M87 29 L87 42 M87 32 L80 28 M87 32 L94 28 M87 42 L82 50 M87 42 L92 50"/>' +
        '</g>' +
        '<path class="sp-st-cross" d="M65 15 L65 13 L68 13 M106 13 L109 13 L109 15 M65 49 L65 51 L68 51 M106 51 L109 51 L109 49"/>' +
      '</g>' +
    '</g>' +
    '</svg>';

  function stabHtml(id) {
    return '<div class="sp-st sp-st-' + id + '">' + STAB_SVG + '</div>';
  }

  var STAB_HINTS = {
    tripod: '三脚架完全稳定，零晃动，适合固定构图与精准动作。',
    gimbal: '稳定器滑顺跟拍，运镜流畅但保留一点人味。',
    handheld: '轻微手持呼吸感，不晃到失焦，更贴近现场。',
    shoulder: '肩扛摄影的纪实重量感，带更明显的身体起伏。',
    crane: '类似升降机的平滑纵向漂移，垂直方向移动。',
    slider: '低矮滑轨的水平匀速移动，贴地平移感。',
    drone: '航拍式的空中悬浮与缓慢推进，视野开阔。',
    locked_off: '机位完全锁定，构图绝对稳定，没有任何晃动。'
  };

  PREVIEWS.stabilization = {};
  Object.keys(STAB_HINTS).forEach(function (id) {
    PREVIEWS.stabilization[id] = { hint: STAB_HINTS[id], html: stabHtml(id) };
  });

  /* 07 逐镜转场: two consecutive frames A/B + 15 bespoke cut mechanics. */
  var TRANS_FIGURE = '<svg viewBox="0 0 120 68" aria-hidden="true">' +
    '<g class="sp-tr-fig">' +
      '<circle class="sp-tr-head" cx="60" cy="20" r="6"/>' +
      '<path class="sp-tr-body" d="M60 26 L60 44 M60 30 L49 25 M60 30 L71 34 M60 44 L52 60 M60 44 L68 60"/>' +
      '<path class="sp-tr-trail" d="M40 40 Q60 20 80 40"/>' +
    '</g></svg>';

  function transitionHtml(id) {
    return '<div class="sp-tr sp-tr-' + id + '">' +
      '<div class="sp-tr-frame sp-tr-a">' + TRANS_FIGURE + '<span class="sp-tr-badge">A</span></div>' +
      '<div class="sp-tr-frame sp-tr-b">' + TRANS_FIGURE + '<span class="sp-tr-badge">B</span></div>' +
      '<div class="sp-tr-fx"></div>' +
      '<div class="sp-tr-line"></div>' +
      '</div>';
  }

  var TRANSITION_HINTS = {
    cut: '不叠加效果，在主体或空间变化时直接切换，最干净利落。',
    match: '用相似姿态或视线对齐前后两帧，弱化跳切感。',
    flow: '不做硬切，一次连续运镜把画面带到下一镜。',
    whip_pan: '快速横甩产生的运动模糊连接两个角度，能量强。',
    occlusion: '前景物体或身体短暂遮满画面，再揭示新镜头。',
    focus_pull: '焦点先离开当前主体，落到下一个画面的主体上。',
    fade: '明暗柔和渐变过渡，适合段落分隔与情绪收束。',
    flash: '短促闪白盖住剪点，卡点冲击力强。',
    split: '左右并置两个视角或时间点，MV 常用。',
    motion_match: '沿用同一运动方向，让动作惯性跨镜头延续。',
    mirror_shatter: '镜面碎裂成片，随碎片散开露出下一画面。',
    fire_to_night: '暖色火光瞬间铺满画面，再切到冷色夜景。',
    footstep_cut: '脚步落地的一刻作为剪点，动作与鼓点同步。',
    pupil_push: '镜头推近眼睛，以瞳孔为入口进入下一画面。',
    lens_wipe: '光斑、水痕或手指掠过镜头，擦出下一镜头。'
  };

  PREVIEWS.transition = {};
  Object.keys(TRANSITION_HINTS).forEach(function (id) {
    PREVIEWS.transition[id] = { hint: TRANSITION_HINTS[id], html: transitionHtml(id) };
  });

  /* 07 分镜模板: shot strip built from the real template shot list (11). */
  var FRAMING_SHORT = { full: '全身', knee: '膝上', waist: '半身', close: '特写' };

  function templateHtml(id) {
    var list = (global.HOT_DANCE_DATA && global.HOT_DANCE_DATA.storyboardTemplates) || [];
    var item = null;
    for (var i = 0; i < list.length; i++) if (list[i].id === id) { item = list[i]; break; }
    var shots = (item && item.shots) || [];
    var cells = shots.map(function (shot, idx) {
      var fr = shot.framing || 'full';
      return '<div class="sp-tp-cell sp-fr-' + esc(fr) + '" style="--i:' + idx + '">' +
        '<span class="sp-tp-fig">' + SVG + '</span>' +
        '<span class="sp-tp-num">' + (idx + 1) + '</span>' +
        '<span class="sp-tp-fr">' + esc(FRAMING_SHORT[fr] || '全身') + '</span>' +
        '<span class="sp-tp-cut"></span>' +
      '</div>';
    }).join('');
    return '<div class="sp-tp sp-tp-' + esc(id) + (item && item.single ? ' sp-tp-one' : '') + '" style="--n:' + shots.length + '">' +
      '<div class="sp-tp-track">' + cells + '</div>' +
      '<span class="sp-tp-head"></span>' +
    '</div>';
  }

  var TEMPLATE_HINTS = {
    establish_action_close: '3 镜经典三段：全身建立 → 膝上推进 → 特写收眼神，切点落在镜头交接处。',
    four_beat: '4 镜逐拍收近：全身 → 膝上 → 半身 → 特写，每拍一个动作重点。',
    detail_reaction: '4 镜先细节后反应：全身 → 特写 → 膝上 → 特写，末镜以姿态连贯收尾。',
    quick_cut: '5 镜快切：大远景、低角度、手部、侧向、面部，每次切镜都换视点。',
    one_take: '不分切：一条环绕运镜贯穿全程，镜头在运动中逐步收近到特写。',
    low_angle_power: '3 镜低角度：仰拍建立 → 膝上环绕 → 眼神特写，适合御姐与舞台气场。',
    mirror_depth: '4 镜镜面纵深：全景 → 半身 → 膝上 → 近景，借反光逐步收近。',
    breathing_hold: '3 镜少切：长停留与机内缓推，靠呼吸感而非频繁切镜推进。',
    drop_build: '4 镜副歌结构：蓄力半身 → 爆发全身 → 高能环绕 → 重拍定格。',
    versace_glam: '3 镜时尚大片：全身姿态 → 妆容细节 → 转身定格，适合 Vogue 与高跟舞。',
    rooftop_breeze: '4 镜天台呼吸：空间建立 → 顺风动作 → 逆光特写 → 远景收尾。'
  };

  PREVIEWS.template = {};
  Object.keys(TEMPLATE_HINTS).forEach(function (id) {
    PREVIEWS.template[id] = { hint: TEMPLATE_HINTS[id], html: templateHtml(id) };
  });

  /* 07 剪辑节奏: cut-point distribution on a beat grid (9). */
  var RHYTHM_SEGS = {
    breath: [38, 34, 28],
    beat: [25, 25, 25, 25],
    escalate: [34, 26, 19, 13, 8],
    staccato: [11.1, 11.1, 11.1, 11.1, 11.2, 11.1, 11.1, 11.1, 11.1],
    on_movement: [30, 22, 20, 16, 12],
    hold: [56, 44],
    drop_beat: [38, 34, 16, 12],
    call_response: [28, 18, 28, 26],
    build_release: [16, 15, 14, 12, 11, 32]
  };

  function rhythmHtml(id) {
    var segs = RHYTHM_SEGS[id] || [50, 50];
    var bars = segs.map(function (w, i) {
      return '<i class="sp-rh-seg" style="--w:' + w + '%;--i:' + i + '"></i>';
    }).join('');
    return '<div class="sp-rh sp-rh-' + esc(id) + '">' +
      '<div class="sp-rh-beats"></div>' +
      '<div class="sp-rh-track">' + bars + '</div>' +
      '<div class="sp-rh-wave"></div>' +
      '<span class="sp-rh-head"></span>' +
    '</div>';
  }

  var RHYTHM_HINTS = {
    breath: '镜头停留更久，只在强拍变化；切点稀疏，留足呼吸空间。',
    beat: '切点均匀落在节拍网格上，每拍一次干净利落的切换。',
    escalate: '镜头间隔逐渐缩短，越接近结尾切得越密，推向高潮。',
    staccato: '短镜头快速更换角度与主体，每段都保持明确的视点变化。',
    on_movement: '在运动幅度最大时下剪，用动作惯性盖住剪点接缝。',
    hold: '少切，靠机内推拉、焦点与走位变化推进，停留时间长。',
    drop_beat: '切点严格压在重拍与鼓点上，在 drop 瞬间完成能量切换。',
    call_response: '动态的快切与静态的长镜交替，形成一动一静的呼应。',
    build_release: '剪辑逐渐加密到高潮，随后突然放成一个长镜留白。'
  };

  PREVIEWS.rhythm = {};
  Object.keys(RHYTHM_HINTS).forEach(function (id) {
    PREVIEWS.rhythm[id] = { hint: RHYTHM_HINTS[id], html: rhythmHtml(id) };
  });

  /* ---------- rendering ---------- */

  function esc(text) {
    return String(text == null ? '' : text).replace(/[&<>"']/g, function (ch) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch];
    });
  }

  function metaItem(group, id) {
    var data = (global.HOT_DANCE_DATA && global.HOT_DANCE_DATA[GROUPS[group].dataKey]) || [];
    for (var i = 0; i < data.length; i++) if (data[i].id === id) return data[i];
    return null;
  }

  function previewable(group, id) {
    return Boolean(group && id && PREVIEWS[group] && PREVIEWS[group][id]);
  }

  function build(group, id) {
    if (!previewable(group, id)) return '';
    var info = PREVIEWS[group][id];
    var item = metaItem(group, id) || { name: id, nameEn: '', desc: '' };
    var chips = '';
    if (info.chips && info.chips.length) {
      chips = '<span class="sp-chips">' + info.chips.map(function (c) {
        return '<i style="background:' + esc(c) + '"></i>';
      }).join('') + '</span>';
    }
    var realSrc = 'assets/previews/' + (GROUPS[group].dir || 'stage') + '/' + group + '-' + id + '.jpg';
    return '<div class="sp-real">' +
        '<img src="' + esc(realSrc) + '" alt="" draggable="false" decoding="async">' +
      '</div>' +
      '<div class="sp-meta">' +
      '<div class="sp-stage sp-' + group + '-' + id + '">' +
        '<div class="sp-scene">' + info.html + '</div>' +
        '<span class="sp-tag">' + esc(GROUPS[group].tag) + '</span>' +
        chips +
      '</div>' +
      '<div class="sp-caption">' +
        '<strong>' + esc(item.name) + '</strong><span class="sp-en">' + esc(item.nameEn || '') + '</span>' +
        '<em>' + esc(info.hint || item.desc || '') + '</em>' +
      '</div>' +
      '</div>';
  }

  /* Missing reference photo → hide the photo block and keep the schematic only. */
  function wireReal(el) {
    var img = el.querySelector('.sp-real img');
    if (!img) return;
    function drop() {
      var real = img.parentNode;
      if (real && real.parentNode) real.parentNode.removeChild(real);
      if (el.classList) el.classList.add('no-real');
    }
    img.addEventListener('error', drop);
    if (img.complete && img.naturalWidth === 0) drop();
  }

  /* ---------- hover card ---------- */

  var pop = null;
  var currentKey = '';
  var lastAnchor = null;
  var anchorMeta = null;
  var showTimer = 0;
  var hideTimer = 0;
  var watchTimer = 0;
  var pointer = { x: -1, y: -1 };

  function ensurePop() {
    if (pop) return pop;
    pop = document.createElement('div');
    pop.id = 'stagePreviewPop';
    pop.className = 'stage-preview-pop';
    pop.setAttribute('role', 'tooltip');
    pop.setAttribute('aria-hidden', 'true');
    document.body.appendChild(pop);
    return pop;
  }

  function place(el, anchor) {
    var r = anchor.getBoundingClientRect();
    var pw = el.offsetWidth;
    var ph = el.offsetHeight;
    var gap = 10;
    var vw = global.innerWidth;
    var vh = global.innerHeight;
    var top = r.top - gap - ph;
    if (top < 8) top = r.bottom + gap;
    if (top + ph > vh - 8) top = Math.max(8, vh - ph - 8);
    var left = r.left + r.width / 2 - pw / 2;
    left = Math.min(Math.max(8, left), Math.max(8, vw - pw - 8));
    el.style.top = Math.round(top) + 'px';
    el.style.left = Math.round(left) + 'px';
  }

  function hide() {
    clearTimeout(showTimer); showTimer = 0;
    clearTimeout(hideTimer); hideTimer = 0;
    if (watchTimer) { clearInterval(watchTimer); watchTimer = 0; }
    currentKey = '';
    lastAnchor = null;
    anchorMeta = null;
    if (pop) {
      pop.classList.remove('is-open');
      pop.setAttribute('aria-hidden', 'true');
    }
  }

  function scheduleHide(delay) {
    clearTimeout(showTimer); showTimer = 0;
    clearTimeout(hideTimer);
    hideTimer = setTimeout(hide, delay == null ? HIDE_DELAY : delay);
  }

  function scheduleShow(grid, anchor, group, id, delay, fallback) {
    if (!previewable(group, id)) { scheduleHide(0); return; }
    clearTimeout(hideTimer);
    clearTimeout(showTimer);
    showTimer = setTimeout(function () {
      showTimer = 0;
      // The grids re-render on sync, which can detach the hovered card before
      // the delay elapses; fall back to the fresh node inside the same grid.
      var fresh = anchor;
      if (!fresh || !fresh.isConnected) {
        fresh = fallback ? fallback() : grid.querySelector('.choice-card[data-id="' + id + '"]');
      }
      if (fresh) open(fresh, group, id);
    }, delay == null ? SHOW_DELAY : delay);
  }

  function open(anchor, group, id) {
    if (!anchor || !anchor.isConnected) return;
    if (!previewable(group, id)) { hide(); return; }
    var key = group + ':' + id;
    if (currentKey === key && lastAnchor === anchor && pop && pop.classList.contains('is-open')) return;
    var el = ensurePop();
    el.classList.remove('no-real');
    el.innerHTML = build(group, id);
    wireReal(el);
    el.setAttribute('data-preview', key);
    el.setAttribute('aria-hidden', 'false');
    el.classList.remove('is-open');
    place(el, anchor);
    el.classList.add('is-open');
    currentKey = key;
    lastAnchor = anchor;
    var grid = anchor.closest ? anchor.closest('.choice-grid') : null;
    var shotIndex = anchor.getAttribute ? anchor.getAttribute('data-shot-index') : null;
    anchorMeta = {
      gridId: grid ? grid.id : '',
      id: id,
      group: group,
      selector: shotIndex != null ? 'select[data-shot-field="transition"][data-shot-index="' + shotIndex + '"]' : ''
    };
    bindGlobal();
    if (watchTimer) clearInterval(watchTimer);
    // The grid re-renders on every sync, which detaches the anchor; follow it
    // onto the fresh card (and close when the pointer has left, or is leaving
    // for another card that already has its own pending show) rather than
    // leaving the popup on stale geometry.
    watchTimer = setInterval(function () {
      if (!lastAnchor || !anchorMeta) return;
      if (!lastAnchor.isConnected) {
        var fresh = null;
        if (anchorMeta.selector) {
          fresh = document.querySelector(anchorMeta.selector);
        } else {
          var root = document.getElementById(anchorMeta.gridId);
          fresh = root ? root.querySelector('.choice-card[data-id="' + anchorMeta.id + '"]') : null;
        }
        if (!fresh) { hide(); return; }
        // A re-rendered <select> may have a new value after the cut changed;
        // refresh the popup instead of keeping stale content on fresh geometry.
        if (anchorMeta.selector && fresh.value && fresh.value !== anchorMeta.id) {
          open(fresh, anchorMeta.group, fresh.value);
          return;
        }
        lastAnchor = fresh;
        if (pop) place(pop, fresh);
        return;
      }
      if (pointer.x >= 0 && !showTimer) {
        var r = lastAnchor.getBoundingClientRect();
        var inside = pointer.x >= r.left && pointer.x <= r.right &&
          pointer.y >= r.top && pointer.y <= r.bottom;
        // When the pointer already moved onto another card, that card's own
        // pending preview (showTimer) must not be cancelled from here.
        if (!inside && currentKey) { hide(); return; }
      }
    }, 300);
  }

  function bindGlobal() {
    if (bindGlobal.done) return;
    bindGlobal.done = true;
    global.addEventListener('scroll', function () { hide(); }, true);
    global.addEventListener('resize', function () { hide(); });
    document.addEventListener('mousemove', function (event) {
      pointer.x = event.clientX;
      pointer.y = event.clientY;
    }, true);
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') hide();
    });
    document.addEventListener('click', function () {
      if (currentKey) scheduleHide(0);
    });
  }

  function hoverCapable() {
    if (!global.matchMedia) return true;
    return global.matchMedia('(hover: hover)').matches || global.matchMedia('(any-pointer: fine)').matches;
  }

  /* Step 04: 灯光 / 色调 / 空间纵深 / 光形与光质 grids. "自定义" and
   * "与参考图一致" cards are not in PREVIEWS, so they are skipped silently. */
  function attachGrid(grid) {
    if (!grid || grid.__spBound || !hoverCapable()) return;
    var group = GRID_GROUP[grid.id];
    if (!group) return;
    grid.__spBound = true;

    function cardOf(target) {
      return target && target.closest ? target.closest('.choice-card') : null;
    }
    function idOf(card) {
      return card ? card.getAttribute('data-id') : '';
    }

    grid.addEventListener('mouseover', function (event) {
      var card = cardOf(event.target);
      if (!card || !grid.contains(card) || card.disabled) return;
      var id = idOf(card);
      if (!previewable(group, id)) return;
      scheduleShow(grid, card, group, id, SHOW_DELAY);
    });

    grid.addEventListener('mouseout', function (event) {
      var card = cardOf(event.target);
      if (!card) return;
      var to = event.relatedTarget;
      if (to && card.contains(to)) return;
      if (previewable(group, idOf(card))) scheduleHide(HIDE_DELAY);
    });

    grid.addEventListener('focusin', function (event) {
      var card = cardOf(event.target);
      if (!card || card.disabled) return;
      var id = idOf(card);
      if (previewable(group, id)) scheduleShow(grid, card, group, id, SHOW_DELAY);
    });

    grid.addEventListener('focusout', function (event) {
      if (cardOf(event.target)) scheduleHide(HIDE_DELAY);
    });

    grid.addEventListener('click', function () { scheduleHide(0); });
  }

  /* 07 逐镜转场: the select list is re-rendered on every sync, so bind once
   * on the stable container and delegate to the current <select>. */
  function attachSelect(root, selector, group) {
    if (!root || root.__spBound || !hoverCapable()) return;
    root.__spBound = true;

    function selectOf(target) {
      if (!target || !target.closest) return null;
      var sel = target.closest(selector);
      return sel && root.contains(sel) && !sel.disabled ? sel : null;
    }
    function fallbackOf(sel) {
      var idx = sel.getAttribute('data-shot-index');
      return root.querySelector(selector + '[data-shot-index="' + idx + '"]');
    }
    function showFor(sel) {
      if (!sel || !previewable(group, sel.value)) return;
      scheduleShow(root, sel, group, sel.value, SHOW_DELAY, function () {
        return fallbackOf(sel);
      });
    }

    root.addEventListener('mouseover', function (event) {
      var sel = selectOf(event.target);
      if (!sel || sel.__spHover) return;
      sel.__spHover = true;
      showFor(sel);
    });
    root.addEventListener('mouseout', function (event) {
      var sel = selectOf(event.target);
      if (!sel) return;
      var to = event.relatedTarget;
      if (to && sel.contains(to)) return;
      sel.__spHover = false;
      if (previewable(group, sel.value)) scheduleHide(HIDE_DELAY);
    });
    root.addEventListener('focusin', function (event) {
      showFor(selectOf(event.target));
    });
    root.addEventListener('focusout', function (event) {
      if (selectOf(event.target)) scheduleHide(HIDE_DELAY);
    });
    root.addEventListener('change', function (event) {
      var sel = selectOf(event.target);
      if (!sel) return;
      var idx = sel.getAttribute('data-shot-index');
      clearTimeout(showTimer); showTimer = 0;
      clearTimeout(hideTimer); hideTimer = 0;
      // The app re-renders #shotList on change, so look the select up again.
      setTimeout(function () {
        var fresh = sel.isConnected ? sel : root.querySelector(selector + '[data-shot-index="' + idx + '"]');
        if (!fresh || !previewable(group, fresh.value)) { hide(); return; }
        open(fresh, group, fresh.value);
        var hovered = false;
        try { hovered = fresh.matches(':hover, :focus'); } catch (e) { hovered = false; }
        if (!hovered) setTimeout(hide, 2000);
      }, 40);
    });
  }

  global.StagePreview = {
    GROUPS: GROUPS,
    GRID_GROUP: GRID_GROUP,
    PREVIEWS: PREVIEWS,
    SHOW_DELAY: SHOW_DELAY,
    HIDE_DELAY: HIDE_DELAY,
    attachGrid: attachGrid,
    attachSelect: attachSelect,
    build: build,
    open: open,
    hide: hide
  };
})(typeof window !== 'undefined' ? window : this);
