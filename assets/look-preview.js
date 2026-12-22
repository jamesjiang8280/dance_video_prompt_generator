/* Mini look previews for step 03 (造型).
 * Hovering a card (服装 / 面料 / 发型 / 妆容 / 配饰) or a body pill (身材参数 /
 * 身材模式) pops a small looped schematic of that option. Everything is SVG +
 * CSS keyframes, no images / video to load, so it works from file:// too.
 * Mechanics mirror StagePreview: 250ms entry delay, popup above the anchor,
 * re-render resilient, "自定义" / "与参考图一致" are skipped silently.
 */
(function (global) {
  'use strict';

  var SHOW_DELAY = 250;
  var HIDE_DELAY = 120;

  var SKIN = '#edc8b8';
  var HAIR = '#1b1320';

  /* ---------- tiny markup helpers ---------- */

  function esc(text) {
    return String(text == null ? '' : text).replace(/[&<>"']/g, function (ch) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch];
    });
  }

  function p(d, fill, extra) {
    return '<path d="' + d + '" fill="' + fill + '"' + (extra ? ' ' + extra : '') + '/>';
  }

  function ps(d, stroke, w, extra) {
    return '<path d="' + d + '" fill="none" stroke="' + stroke + '" stroke-width="' + w +
      '" stroke-linecap="round" stroke-linejoin="round"' + (extra ? ' ' + extra : '') + '/>';
  }

  function grad(id, stops, dir) {
    var parts = (dir || '0,0,0,1').split(',');
    return '<linearGradient id="' + id + '" x1="' + parts[0] + '" y1="' + parts[1] + '" x2="' + parts[2] + '" y2="' + parts[3] + '">' +
      stops.map(function (s) {
        return '<stop offset="' + s[0] + '" stop-color="' + s[1] + '"' +
          (s[2] != null ? ' stop-opacity="' + s[2] + '"' : '') + '/>';
      }).join('') + '</linearGradient>';
  }

  function sheen(id, op) {
    return '<linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="0">' +
      '<stop offset="0" stop-color="#fff" stop-opacity="0"/>' +
      '<stop offset="0.5" stop-color="#fff" stop-opacity="' + (op || 0.55) + '"/>' +
      '<stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>';
  }

  function hardSheen(id, op) {
    op = op == null ? 0.8 : op;
    return '<linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="0">' +
      '<stop offset="0" stop-color="#fff" stop-opacity="0"/>' +
      '<stop offset="0.44" stop-color="#fff" stop-opacity="0"/>' +
      '<stop offset="0.48" stop-color="#fff" stop-opacity="' + op + '"/>' +
      '<stop offset="0.52" stop-color="#fff" stop-opacity="' + op + '"/>' +
      '<stop offset="0.56" stop-color="#fff" stop-opacity="0"/>' +
      '<stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>';
  }

  function wrap(defs, body) {
    return '<defs>' + defs + '</defs>' + body;
  }

  /* ---------- full-body mannequin (outfit / accessory scenes) ---------- */

  function figureBase() {
    return [
      ps('M124 74 L122 102 L121 130', SKIN, 8.6),
      ps('M136 74 L138 102 L139 130', SKIN, 8.6),
      '<ellipse cx="120" cy="134" rx="5.2" ry="2.6" fill="' + SKIN + '"/>',
      '<ellipse cx="140" cy="134" rx="5.2" ry="2.6" fill="' + SKIN + '"/>',
      ps('M115 36 C109 44 106 56 108 68 C108.5 72 110 76 111 79', SKIN, 5.6),
      ps('M145 36 C151 44 154 56 152 68 C151.5 72 150 76 149 79', SKIN, 5.6),
      '<circle cx="111" cy="81" r="2.7" fill="' + SKIN + '"/>',
      '<circle cx="149" cy="81" r="2.7" fill="' + SKIN + '"/>',
      p('M114 34 C120 31 140 31 146 34 C147 42 144 50 143 58 C142 64 145 70 146 74 L142 80 L118 80 L114 74 C115 70 118 64 117 58 C116 50 113 42 114 34 Z', SKIN),
      '<rect x="127" y="24" width="6" height="8" rx="2" fill="' + SKIN + '"/>',
      '<ellipse cx="130" cy="17" rx="8.5" ry="9.5" fill="' + SKIN + '"/>',
      p('M121.5 18 C121 7 139 7 138.5 18 C136 11.5 124 11.5 121.5 18 Z', HAIR),
      '<circle cx="130" cy="7" r="3.4" fill="' + HAIR + '"/>',
      '<circle cx="126.6" cy="17.5" r="0.8" fill="#5a3c3a"/><circle cx="133.4" cy="17.5" r="0.8" fill="#5a3c3a"/>',
      p('M127.6 21.4 Q130 22.8 132.4 21.4 Q130 23.8 127.6 21.4 Z', '#c2707a')
    ].join('');
  }

  function activeBase() {
    return figureBase() +
      p('M116 43 Q130 48 144 43 L145 53 Q130 57 115 53 Z', '#191420') +
      p('M116 71 Q130 75 144 71 L146 78 Q138 86 130 86 Q122 86 114 78 Z', '#191420');
  }

  /* ---------- 服装 (14 outfits) ---------- */

  var OUTFITS = {};

  OUTFITS.black_dress = {
    hint: '细肩带修身短裙贴合腰胯，哑光黑面料配一缕冷色轮廓光。',
    art: function () {
      var d = 'M117 36 L143 36 L146 46 C144 52 142 55 142 59 C142 65 144 68 146 72 L145 92 Q130 97 115 92 L114 72 C116 68 118 65 118 59 C118 55 116 52 114 46 Z';
      return wrap(
        grad('od-black-g', [[0, '#2a1624'], [0.55, '#170f18'], [1, '#090609']]) +
        sheen('od-black-s', 0.42) +
        '<clipPath id="od-black-c"><path d="' + d + '"/></clipPath>',
        p('M116 131 L114 138 L122 138 L122 131 Z', '#120c11') +
        p('M144 131 L146 138 L138 138 L138 131 Z', '#120c11') +
        ps('M116 138 L116 140.5 M144 138 L144 140.5', '#120c11', 1.4) +
        ps('M121 35 L127 26 M139 35 L133 26', '#1a1117', 2.2) +
        p(d, 'url(#od-black-g)') +
        ps('M130 39 L129 90', 'rgba(255,255,255,.09)', 1) +
        ps('M118 57 L142 57', 'rgba(255,255,255,.07)', 1) +
        '<g clip-path="url(#od-black-c)"><rect class="lp-sheen" x="-74" y="-16" width="42" height="180" fill="url(#od-black-s)"/></g>' +
        ps('M144 46 C145 56 143 62 145 72 L144 90', '#ff5c86', 1.3, 'class="lp-rim" opacity=".55"')
      );
    }
  };

  OUTFITS.halter_trousers = {
    hint: '挂脖短上衣露出肩线，高腰阔腿裤把腿部线条一路拉长。',
    art: function () {
      var top = 'M124 28 L130 31 L136 28 C141 34 144 42 145 48 L142 58 Q130 62 118 58 L115 48 C116 42 119 34 124 28 Z';
      return wrap(
        grad('od-halter-t', [[0, '#f3c9bd'], [1, '#c08c8c']], '0,0,0,1') +
        grad('od-halter-p', [[0, '#8a4563'], [1, '#4b2036']], '0,0,0,1') +
        sheen('od-halter-s', 0.4) +
        '<clipPath id="od-halter-tc"><path d="' + top + '"/></clipPath>' +
        '<clipPath id="od-halter-pc"><path d="M117 63 Q130 66 143 63 L150 88 L149 129 L134 129 L131 90 L129 90 L126 129 L111 129 L110 88 Z"/></clipPath>',
        p('M116 131 L114 138 L122 138 L122 131 Z', '#2a1a24') +
        p('M144 131 L146 138 L138 138 L138 131 Z', '#2a1a24') +
        '<g class="lp-sway-sm">' +
          p('M117 63 Q130 66 143 63 L150 88 L149 129 L134 129 L131 90 L129 90 L126 129 L111 129 L110 88 Z', 'url(#od-halter-p)') +
          p('M116 61 Q130 64 144 61 L144 67 Q130 70 116 67 Z', '#5e2a41') +
          ps('M129 68 L131 128 M120 68 L116 128', 'rgba(255,255,255,.09)', 1) +
          '<g clip-path="url(#od-halter-pc)"><rect class="lp-sheen lp-sheen-slow" x="-74" y="-16" width="40" height="180" fill="url(#od-halter-s)"/></g>' +
        '</g>' +
        p(top, 'url(#od-halter-t)') +
        ps('M121 50 Q130 54 139 50', 'rgba(255,255,255,.28)', 1.4) +
        '<g clip-path="url(#od-halter-tc)"><rect class="lp-sheen" x="-74" y="-16" width="38" height="180" fill="url(#od-halter-s)"/></g>'
      );
    }
  };

  OUTFITS.bomber_cargo = {
    hint: '短款飞行员夹克配工装裤，口袋与罗纹收口带出街头卡点感。',
    art: function () {
      return wrap(
        grad('od-bomber-g', [[0, '#a3927a'], [1, '#5c5142']]) +
        grad('od-cargo-g', [[0, '#4a4842'], [1, '#26251f']]) +
        sheen('od-bomber-s', 0.35),
        // sneakers
        p('M112 130 h11 a3 3 0 0 1 3 3 v3 h-16 v-4 a2 2 0 0 1 2 -2 Z', '#efe9e2') +
        p('M137 130 h11 a2 2 0 0 1 2 2 v4 h-16 v-3 a3 3 0 0 1 3 -3 Z', '#efe9e2') +
        ps('M112 136 h14 M134 136 h14', '#d16a8c', 1.4) +
        // cargo pants
        '<g class="lp-sway-sm">' +
          p('M116 59 L130 62 L128 97 L126 130 L111 130 L109 92 Z', 'url(#od-cargo-g)') +
          p('M144 59 L130 62 L132 97 L134 130 L149 130 L151 92 Z', 'url(#od-cargo-g)') +
          '<rect x="110" y="82" width="9" height="12" rx="1.6" fill="#57534a"/>' +
          '<rect x="141" y="82" width="9" height="12" rx="1.6" fill="#57534a"/>' +
          ps('M111 127 L126 127 M134 127 L149 127', '#1b1a17', 3.4) +
          ps('M112 84 L119 84 M141 84 L148 84', 'rgba(255,255,255,.18)', 1) +
        '</g>' +
        // bomber sleeves + torso
        ps('M115 38 C107 42 103 53 105 64', '#8a7a64', 9) +
        ps('M145 38 C153 42 157 53 155 64', '#8a7a64', 9) +
        ps('M104.4 62 L106 66 M155.6 62 L154 66', '#4f4638', 4.4) +
        p('M113 35 Q130 31 147 35 L151 56 Q130 62 109 56 Z', 'url(#od-bomber-g)') +
        ps('M122 33 Q130 37 138 33', '#4f4638', 4.2) +
        ps('M130 35 L130 59', '#3d3529', 1.6) +
        ps('M117 44 L121 57 M143 44 L139 57', 'rgba(255,255,255,.14)', 1) +
        '<rect class="lp-sheen" x="-74" y="-16" width="34" height="180" fill="url(#od-bomber-s)"/>'
      );
    }
  };

  OUTFITS.satin_slip = {
    hint: '丝缎吊带裙顺着身体垂下，行走时裙面像水一样反光。',
    art: function () {
      var d = 'M116 44 C122 51 138 51 144 44 C145 50 144 56 142 60 C138 63 134 65 132 69 C136 78 144 92 149 112 Q130 118 111 112 C116 92 124 78 128 69 C126 65 122 63 118 60 C116 56 115 50 116 44 Z';
      return wrap(
        grad('od-slip-g', [[0, '#f0b7d0'], [0.45, '#c47a9c'], [1, '#7a3d5f']]) +
        sheen('od-slip-s', 0.65) +
        '<clipPath id="od-slip-c"><path d="' + d + '"/></clipPath>',
        p('M117 132 L115 138 L123 138 L123 132 Z', '#e9c7d4') +
        p('M143 132 L145 138 L137 138 L137 132 Z', '#e9c7d4') +
        ps('M120 34 L126 45 M140 34 L134 45', '#d9b1bf', 1.6) +
        '<g class="lp-sway-sm">' +
          p(d, 'url(#od-slip-g)') +
          ps('M119 62 Q130 67 141 62', 'rgba(255,255,255,.32)', 1.6) +
          ps('M129 70 C125 82 118 96 115 110', 'rgba(255,255,255,.16)', 1.6) +
          '<g clip-path="url(#od-slip-c)"><rect class="lp-sheen lp-sheen-slow" x="-74" y="-16" width="46" height="180" fill="url(#od-slip-s)"/></g>' +
        '</g>'
      );
    }
  };

  OUTFITS.yoga_set = {
    hint: '运动内衣配高腰瑜伽裤，贴身剪裁显得清爽又有活力。',
    art: function () {
      return wrap(
        grad('od-yoga-b', [[0, '#ffd9e1'], [1, '#d98fa4']]) +
        grad('od-yoga-l', [[0, '#8a5562'], [1, '#4b2a35']]) +
        sheen('od-yoga-s', 0.4) +
        '<clipPath id="od-yoga-lc"><path d="M116 62 Q130 65 144 62 L147 74 L145 104 L140 128 L127 128 L129 102 L130 80 L131 102 L133 128 L120 128 L115 104 L113 74 Z"/></clipPath>',
        p('M113 131 h12 a2 2 0 0 1 2 2 v3 h-16 v-3 a2 2 0 0 1 2 -2 Z', '#f5efe9') +
        p('M135 131 h12 a2 2 0 0 1 2 2 v3 h-16 v-3 a2 2 0 0 1 2 -2 Z', '#f5efe9') +
        ps('M113 135 h14 M133 135 h14', '#ff8fa8', 1.4) +
        '<g class="lp-sway-sm">' +
          p('M116 62 Q130 65 144 62 L147 74 L145 104 L140 128 L127 128 L129 102 L130 80 L131 102 L133 128 L120 128 L115 104 L113 74 Z', 'url(#od-yoga-l)') +
          ps('M114 74 L117 103 L121 126 M146 74 L143 103 L139 126', 'rgba(255,255,255,.2)', 1.4) +
          ps('M130 66 L130 80', 'rgba(0,0,0,.25)', 1.2) +
          '<g clip-path="url(#od-yoga-lc)"><rect class="lp-sheen" x="-74" y="-16" width="42" height="180" fill="url(#od-yoga-s)"/></g>' +
        '</g>' +
        ps('M121 35 L124 42 M139 35 L136 42', '#f4b6c4', 2.4) +
        p('M117 41 Q130 48 143 41 L146 52 Q130 56 114 52 Z', 'url(#od-yoga-b)') +
        ps('M115 52 Q130 56 145 52', '#c47a8f', 1.6) +
        ps('M122 44 Q130 47 138 44', 'rgba(255,255,255,.4)', 1.2)
      );
    }
  };

  OUTFITS.stage_bodysuit = {
    hint: '结构感垫肩连体衣，高开衩剪裁配舞台反光，女团气场拉满。',
    art: function () {
      var d = 'M113 35 L147 35 L150 44 L144 48 L143 58 L146 68 Q141 78 130 82 Q119 78 114 68 L117 58 L116 48 L110 44 Z';
      return wrap(
        grad('od-stage-g', [[0, '#4a2c70'], [0.5, '#291a3f'], [1, '#120c1d']]) +
        sheen('od-stage-s', 0.55) +
        '<clipPath id="od-stage-c"><path d="' + d + '"/></clipPath>',
        p('M117 132 L115 140 L123 140 L123 132 Z', '#d9d4e6') +
        p('M143 132 L145 140 L137 140 L137 132 Z', '#d9d4e6') +
        ps('M117 140 L117 142.5 M143 140 L143 142.5', '#d9d4e6', 1.4) +
        p(d, 'url(#od-stage-g)') +
        '<ellipse cx="110.5" cy="41" rx="5.4" ry="3.6" fill="#3c2460" transform="rotate(-24 110.5 41)"/>' +
        '<ellipse cx="149.5" cy="41" rx="5.4" ry="3.6" fill="#3c2460" transform="rotate(24 149.5 41)"/>' +
        ps('M120 37 L125 58 L130 77 M140 37 L135 58 L130 77', 'rgba(255,110,190,.45)', 1.3) +
        ps('M130 36 L130 54', 'rgba(255,255,255,.18)', 1.2) +
        '<g clip-path="url(#od-stage-c)"><rect class="lp-sheen" x="-74" y="-16" width="42" height="180" fill="url(#od-stage-s)"/></g>' +
        ps('M146 44 L143 58 L146 68 Q141 78 130 81', '#ff4fb2', 1.4, 'class="lp-rim" opacity=".6"')
      );
    }
  };

  OUTFITS.denim_leather = {
    hint: '短款牛仔上衣配亮面皮裤，硬朗材质碰撞出街头叛逆感。',
    art: function () {
      return wrap(
        grad('od-denim-g', [[0, '#6d8fb8'], [1, '#33495f']]) +
        grad('od-lea-g', [[0, '#2a2832'], [1, '#111016']]) +
        sheen('od-lea-s', 0.5) +
        '<clipPath id="od-lea-c"><path d="M116 61 Q130 64 144 61 L148 74 L146 100 L145 129 L131 129 L129 88 L127 88 L125 129 L115 129 L112 100 Z"/></clipPath>',
        p('M116 131 L114 139 L122 139 L122 131 Z', '#15131a') +
        p('M144 131 L146 139 L138 139 L138 131 Z', '#15131a') +
        '<g class="lp-sway-sm">' +
          p('M116 61 Q130 64 144 61 L148 74 L146 100 L145 129 L131 129 L129 88 L127 88 L125 129 L115 129 L112 100 Z', 'url(#od-lea-g)') +
          ps('M114 76 L117 100 L118 126 M146 76 L143 100 L142 126', 'rgba(255,255,255,.22)', 1.6) +
          ps('M115 102 Q119 105 123 103 M135 103 Q139 105 143 102', 'rgba(0,0,0,.5)', 1.4) +
          '<g clip-path="url(#od-lea-c)"><rect class="lp-sheen" x="-74" y="-16" width="36" height="180" fill="url(#od-lea-s)"/></g>' +
        '</g>' +
        p('M115 37 Q130 34 145 37 L147 56 Q130 61 113 56 Z', 'url(#od-denim-g)') +
        p('M116 38 L108 47 L113 52 L118 45 Z', '#4a688a') +
        p('M144 38 L152 47 L147 52 L142 45 Z', '#4a688a') +
        ps('M113 56 Q130 61 147 56', '#a9c1d8', 1.1, 'stroke-dasharray="3 2"') +
        ps('M130 38 L130 59', '#a9c1d8', 1, 'stroke-dasharray="2.4 2"') +
        '<circle cx="130" cy="43" r="1.4" fill="#e8f0f8"/><circle cx="130" cy="51" r="1.4" fill="#e8f0f8"/>'
      );
    }
  };

  OUTFITS.knit_dress = {
    hint: '长袖针织紧身裙贴合曲线，竖向罗纹让轮廓更显修长。',
    art: function () {
      var d = 'M114 35 Q130 41 146 35 L149 55 L145 67 L151 84 L147 118 Q130 122 113 118 L109 84 L115 67 L111 55 Z';
      return wrap(
        grad('od-knit-g', [[0, '#f0c6b0'], [0.5, '#d3a28a'], [1, '#98705c']]) +
        sheen('od-knit-s', 0.3) +
        '<clipPath id="od-knit-c"><path d="' + d + '"/></clipPath>',
        p('M117 131 L115 137 L123 137 L123 131 Z', '#3a2a25') +
        p('M143 131 L145 137 L137 137 L137 131 Z', '#3a2a25') +
        ps('M115 37 C108 46 105 58 107 70', '#c99a83', 6.6) +
        ps('M145 37 C152 46 155 58 153 70', '#c99a83', 6.6) +
        ps('M106.4 66 L109 72 M153.6 66 L151 72', '#a87d68', 4) +
        '<g class="lp-sway-sm">' +
          p(d, 'url(#od-knit-g)') +
          '<g clip-path="url(#od-knit-c)">' +
            ps('M120 38 L117 116 M125 38 L123 119 M130 39 L130 120 M135 38 L137 119 M140 38 L143 116', 'rgba(80,50,40,.24)', 1.2) +
            ps('M116 50 Q130 54 144 50 M114 62 Q130 66 146 62 M111 78 Q130 84 149 78 M110 96 Q130 102 150 96', 'rgba(255,255,255,.16)', 1.4) +
            '<rect class="lp-sheen lp-sheen-slow" x="-74" y="-16" width="44" height="180" fill="url(#od-knit-s)"/>' +
          '</g>' +
        '</g>'
      );
    }
  };

  OUTFITS.shirt_shorts = {
    hint: '宽松白衬衫盖住短裤上沿，随性又俏皮，适合镜前居家感。',
    art: function () {
      return wrap(
        grad('od-shirt-g', [[0, '#fbf5ec'], [1, '#dccdb9']]) +
        sheen('od-shirt-s', 0.3),
        p('M116 131 L114 137 L124 137 L123 131 Z', '#d9b7a8') +
        p('M144 131 L146 137 L136 137 L137 131 Z', '#d9b7a8') +
        p('M116 86 L144 86 L144 102 L132 102 L130 92 L128 102 L116 102 Z', '#7f655b') +
        '<g class="lp-sway-sm">' +
          p('M113 39 C106 45 103 55 103 63 L113 67 C113 57 116 47 119 41 Z', '#eee2d2') +
          p('M147 39 C154 45 157 55 157 63 L147 67 C147 57 144 47 141 41 Z', '#eee2d2') +
          p('M111 36 Q130 32 149 36 L154 60 L151 90 Q130 94 109 90 L106 60 Z', 'url(#od-shirt-g)') +
          ps('M130 42 L130 91', '#b8a894', 1.2) +
          '<circle cx="130" cy="52" r="1.5" fill="#9a8875"/><circle cx="130" cy="64" r="1.5" fill="#9a8875"/><circle cx="130" cy="76" r="1.5" fill="#9a8875"/><circle cx="130" cy="87" r="1.5" fill="#9a8875"/>' +
          p('M125 34 L130 42 L135 34 L140 36 L130 47 L120 36 Z', '#fdf9f2') +
          '<rect x="140" y="62" width="9" height="10" rx="1.4" fill="none" stroke="#c3b3a0" stroke-width="1.2"/>' +
          ps('M110 90 Q130 94 150 90', 'rgba(150,125,100,.35)', 1.2) +
          '<rect class="lp-sheen lp-sheen-slow" x="-74" y="-16" width="42" height="180" fill="url(#od-shirt-s)"/>' +
        '</g>'
      );
    }
  };

  OUTFITS.blazer = {
    hint: '廓形西装外套配高腰窄裤，利落肩线带来冷艳的反差感。',
    art: function () {
      return wrap(
        grad('od-blazer-g', [[0, '#5c5c68'], [1, '#2b2b33']]) +
        grad('od-blazer-p', [[0, '#22222a'], [1, '#0e0e13']]) +
        sheen('od-blazer-s', 0.35),
        p('M117 132 L115 139 L124 139 L124 132 Z', '#101014') +
        p('M143 132 L145 139 L136 139 L136 132 Z', '#101014') +
        ps('M117 139 L117 141.5 M143 139 L143 141.5', '#101014', 1.4) +
        '<g class="lp-sway-sm">' +
          p('M118 86 L142 86 L146 106 L144 130 L132 130 L130 92 L128 130 L116 130 L114 106 Z', 'url(#od-blazer-p)') +
          ps('M123 98 L126 128 M137 98 L134 128', 'rgba(255,255,255,.12)', 1.2) +
        '</g>' +
        p('M124 38 L136 38 L134 74 L126 74 Z', '#0d0d11') +
        ps('M112 37 C104 46 101 60 104 74', '#3c3c45', 8.5) +
        ps('M148 37 C156 46 159 60 156 74', '#3c3c45', 8.5) +
        p('M111 34 L130 38 L130 92 L112 90 L105 58 Z', 'url(#od-blazer-g)') +
        p('M149 34 L130 38 L130 92 L148 90 L155 58 Z', 'url(#od-blazer-g)') +
        p('M125 38 L116 54 L127 58 Z', '#6c6c79') +
        p('M135 38 L144 54 L133 58 Z', '#6c6c79') +
        ps('M118 80 L128 82 M142 80 L132 82', 'rgba(0,0,0,.4)', 1.4) +
        '<circle cx="129" cy="66" r="1.4" fill="#8d8d9a"/>' +
        '<rect class="lp-sheen" x="-74" y="-16" width="36" height="180" fill="url(#od-blazer-s)"/>'
      );
    }
  };

  OUTFITS.rhinestone_bodysuit = {
    hint: '密镶水钻的舞台连体衣，灯光扫过时整片细碎闪点依次亮起。',
    art: function () {
      var d = 'M113 35 L147 35 L150 44 L144 48 L143 58 L146 68 Q141 78 130 82 Q119 78 114 68 L117 58 L116 48 L110 44 Z';
      var spots = [[119, 40], [125, 38], [136, 38], [142, 41], [121, 46], [130, 45], [138, 47], [118, 52], [125, 53], [134, 52], [141, 53], [120, 59], [128, 60], [137, 59], [142, 62], [121, 66], [130, 67], [139, 67], [124, 72], [134, 72], [129, 76], [131, 79]];
      var stars = spots.map(function (s, i) {
        var cols = ['#ffffff', '#ffe9ff', '#e3d1ff', '#fff3c9'];
        return '<circle class="lp-twinkle" cx="' + s[0] + '" cy="' + s[1] + '" r="' + (i % 4 === 0 ? 1.7 : 1.15) + '" fill="' + cols[i % 4] + '" style="--d:-' + ((i * 7) % 32) / 10 + 's"/>';
      }).join('');
      return wrap(
        grad('od-rhine-g', [[0, '#e6d9fb'], [0.4, '#b9a7d6'], [1, '#584380']]) +
        sheen('od-rhine-s', 0.55) +
        '<clipPath id="od-rhine-c"><path d="' + d + '"/></clipPath>',
        p('M117 132 L115 140 L123 140 L123 132 Z', '#e8e4f4') +
        p('M143 132 L145 140 L137 140 L137 132 Z', '#e8e4f4') +
        ps('M117 140 L117 142.5 M143 140 L143 142.5', '#e8e4f4', 1.4) +
        p(d, 'url(#od-rhine-g)') +
        '<g clip-path="url(#od-rhine-c)">' +
          '<rect class="lp-sheen" x="-74" y="-16" width="42" height="180" fill="url(#od-rhine-s)"/>' +
          stars +
        '</g>' +
        '<g class="lp-twinkle" style="--d:-.8s"><path d="M148 44 l1.5 3.4 3.4 1.5 -3.4 1.5 -1.5 3.4 -1.5 -3.4 -3.4 -1.5 3.4 -1.5 Z" fill="#fff"/></g>'
      );
    }
  };

  OUTFITS.neon_track = {
    hint: '荧光色运动套装自带发光感，深色条纹勾勒出利落轮廓。',
    art: function () {
      return wrap(
        grad('od-neon-g', [[0, '#ecff96'], [0.5, '#d9f24a'], [1, '#9bbf2e']]) +
        grad('od-neon-p', [[0, '#34343d'], [1, '#1c1c22']]),
        p('M113 131 h13 a2 2 0 0 1 2 2 v3 h-17 v-3 a2 2 0 0 1 2 -2 Z', '#24242b') +
        p('M135 131 h12 a2 2 0 0 1 2 2 v3 h-16 v-3 a2 2 0 0 1 2 -2 Z', '#24242b') +
        ps('M112 136 h15 M134 136 h15', '#d9f24a', 1.3, 'class="lp-neon-glow"') +
        '<g class="lp-sway-sm">' +
          p('M116 61 L130 63 L128 129 L112 129 L109 92 Z', 'url(#od-neon-p)') +
          p('M144 61 L130 63 L132 129 L148 129 L151 92 Z', 'url(#od-neon-p)') +
          ps('M111 72 L113 127 M149 72 L147 127', '#d9f24a', 1.8, 'class="lp-neon-glow"') +
          ps('M116 61 Q130 64 144 61', '#3c3c45', 2.4) +
        '</g>' +
        ps('M114 38 C106 44 102 56 104 66', '#c8e85a', 8.5) +
        ps('M146 38 C154 44 158 56 156 66', '#c8e85a', 8.5) +
        ps('M105.6 44 C109 52 110 60 108.6 68 M154.4 44 C151 52 150 60 151.4 68', '#24242b', 1.6) +
        p('M112 35 Q130 31 148 35 L153 58 Q130 64 107 58 Z', 'url(#od-neon-g)') +
        ps('M123 33 Q130 37 137 33', '#24242b', 3.6) +
        ps('M130 35 L130 61', '#24242b', 1.8) +
        ps('M112 48 L148 48', 'rgba(255,255,255,.4)', 1.4) +
        '<rect x="115" y="52" width="30" height="2" rx="1" fill="#24242b" opacity=".7"/>' +
        '<g class="lp-neon-glow">' +
          '<rect class="lp-sheen" x="-74" y="-16" width="30" height="180" fill="url(#od-neon-s)" opacity=".5"/>' +
        '</g>'
      );
    }
  };

  OUTFITS.corset_skirt = {
    hint: '束身胸衣勒出细腰，蓬松短裙摆开两圈褶边，戏剧感十足。',
    art: function () {
      return wrap(
        grad('od-corset-g', [[0, '#e084a6'], [0.5, '#b4577a'], [1, '#6d2643']]) +
        grad('od-skirt-g', [[0, '#b95c81'], [1, '#5f1f3a']]) +
        sheen('od-corset-s', 0.45),
        p('M117 131 L115 139 L123 139 L123 131 Z', '#2a1420') +
        p('M143 131 L145 139 L137 139 L137 131 Z', '#2a1420') +
        ps('M121 35 L126 43 M139 35 L134 43', '#8f3350', 1.5) +
        '<g class="lp-sway">' +
          p('M116 62 Q130 66 144 62 C156 72 158 84 152 90 Q130 98 108 90 C102 84 104 72 116 62 Z', 'url(#od-skirt-g)') +
          ps('M108 89 Q130 97 152 89', 'rgba(255,200,220,.5)', 1.8) +
          ps('M112 76 Q130 84 148 76', 'rgba(0,0,0,.28)', 1.4) +
          ps('M118 66 Q114 76 112 84 M130 67 L130 92 M142 66 Q146 76 148 84', 'rgba(0,0,0,.22)', 1.3) +
        '</g>' +
        p('M116 38 Q123 33 130 38 Q137 33 144 38 L146 54 L143 64 Q130 68 117 64 L114 54 Z', 'url(#od-corset-g)') +
        ps('M121 39 L119 64 M125.5 38 L124 65 M134.5 38 L136 65 M139 39 L141 64', 'rgba(40,10,25,.4)', 1.2) +
        ps('M127 44 L133 48 M133 44 L127 48 M127 52 L133 56 M133 52 L127 56 M127 60 L133 62 M133 60 L127 62', 'rgba(255,220,235,.55)', 1.1) +
        '<rect class="lp-sheen" x="-74" y="-16" width="38" height="180" fill="url(#od-corset-s)"/>'
      );
    }
  };

  OUTFITS.metro_utilitarian = {
    hint: '机能工装套装叠满口袋、绑带与高领，冷硬的都市未来感。',
    art: function () {
      return wrap(
        grad('od-mtr-g', [[0, '#6b7b72'], [1, '#333d38']]) +
        grad('od-mtr-p', [[0, '#333b37'], [1, '#181d1b']]),
        p('M113 130 h13 a3 3 0 0 1 3 3 v4 h-18 v-4 a3 3 0 0 1 2 -3 Z', '#121614') +
        p('M135 130 h12 a3 3 0 0 1 2 3 v4 h-17 v-4 a3 3 0 0 1 3 -3 Z', '#121614') +
        ps('M112 137 h16 M134 137 h16', '#4a5450', 1.4) +
        '<g class="lp-sway-sm">' +
          p('M115 60 L130 63 L128 98 L126 130 L110 130 L108 92 Z', 'url(#od-mtr-p)') +
          p('M145 60 L130 63 L132 98 L134 130 L150 130 L152 92 Z', 'url(#od-mtr-p)') +
          '<rect x="110" y="80" width="10" height="12" rx="1.6" fill="#46524c"/>' +
          '<rect x="140" y="80" width="10" height="12" rx="1.6" fill="#46524c"/>' +
          '<rect x="112" y="108" width="9" height="10" rx="1.6" fill="#3a443f"/>' +
          '<rect x="139" y="108" width="9" height="10" rx="1.6" fill="#3a443f"/>' +
          ps('M115 98 L126 98 M134 98 L145 98', '#5d6b64', 1.6) +
          ps('M111 128 L127 128 M133 128 L149 128', '#111513', 3.2) +
        '</g>' +
        ps('M114 38 C106 44 102 56 104 68', '#414d47', 9) +
        ps('M146 38 C154 44 158 56 156 68', '#414d47', 9) +
        ps('M114 50 L118 50 M142 50 L146 50', '#7d8a82', 2.4) +
        p('M111 34 L149 34 L154 58 L150 64 L110 64 L106 58 Z', 'url(#od-mtr-g)') +
        p('M120 34 L130 26 L140 34 L136 38 L130 33 L124 38 Z', '#59665f') +
        ps('M112 47 L148 47', '#2a332f', 2.6) +
        '<rect x="126" y="44" width="8" height="6" rx="1.2" fill="none" stroke="#a9b6ae" stroke-width="1.2"/>' +
        ps('M113 58 L147 58', 'rgba(0,0,0,.3)', 1.4) +
        '<rect x="115" y="52" width="11" height="9" rx="1.4" fill="#4b5952"/>' +
        '<rect x="134" y="52" width="11" height="9" rx="1.4" fill="#4b5952"/>' +
        ps('M150 62 C156 74 152 86 155 96', '#8d9a92', 2, 'class="lp-sway"') +
        ps('M114 56 L118 60', '#4fb6ff', 1.2, 'class="lp-rim" opacity=".9"')
      );
    }
  };

  /* ---------- 面料与反光 (10 fabrics) ---------- */

  var CLOTH = 'M74 22 C88 10 100 24 114 16 C128 8 142 22 156 16 C168 11 182 16 188 28 C180 44 194 58 183 74 C174 88 189 104 176 120 C162 134 146 124 132 132 C118 140 104 126 92 131 C76 135 66 119 74 103 C82 89 66 73 75 59 C83 47 66 36 74 22 Z';

  function folds(stroke, width, op) {
    return '<g fill="none" stroke="' + stroke + '" stroke-width="' + width + '" stroke-linecap="round" opacity="' + op + '">' +
      '<path d="M104 21 C100 52 112 82 102 124"/>' +
      '<path d="M132 18 C128 54 140 88 130 130"/>' +
      '<path d="M160 19 C156 50 168 86 158 122"/>' +
      '</g>';
  }

  var FABRICS = {};

  FABRICS.matte = {
    hint: '几乎不反光，光线被打散成柔和均匀的哑光表面。',
    art: function () {
      return wrap(
        grad('fb-matte-b', [[0, '#b0a2b4'], [0.55, '#867790'], [1, '#584a61']]) +
        '<radialGradient id="fb-matte-l" cx="0.5" cy="0.4" r="0.6"><stop offset="0" stop-color="#fff" stop-opacity=".26"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>' +
        '<clipPath id="fb-matte-c"><path d="' + CLOTH + '"/></clipPath>',
        '<g class="lp-cloth-sway-sm"><path d="' + CLOTH + '" fill="url(#fb-matte-b)"/>' +
        '<g clip-path="url(#fb-matte-c)">' + folds('#3f3346', 2.4, 0.32) +
        '<rect class="lp-matte-light" x="60" y="10" width="150" height="126" fill="url(#fb-matte-l)"/>' +
        '</g></g>'
      );
    }
  };

  FABRICS.satin = {
    hint: '光线沿弧面流动，形成柔滑连续的缎面高光。',
    art: function () {
      return wrap(
        grad('fb-satin-b', [[0, '#f6d0e0'], [0.45, '#c98da9'], [1, '#7c4864']], '0,0,1,1') +
        sheen('fb-satin-s', 0.75) +
        '<clipPath id="fb-satin-c"><path d="' + CLOTH + '"/></clipPath>',
        '<g class="lp-cloth-sway-sm"><path d="' + CLOTH + '" fill="url(#fb-satin-b)"/>' +
        '<g clip-path="url(#fb-satin-c)">' +
        folds('#6f3f59', 2.6, 0.35) +
        ps('M100 22 C94 56 106 88 98 124', 'rgba(255,255,255,.35)', 4) +
        ps('M144 20 C140 56 152 90 142 128', 'rgba(255,255,255,.22)', 5) +
        '<g transform="rotate(16 130 73)"><rect class="lp-sheen lp-sheen-soft" x="-86" y="-90" width="52" height="330" fill="url(#fb-satin-s)"/></g>' +
        '</g></g>'
      );
    }
  };

  FABRICS.sequin = {
    hint: '一颗颗亮片随角度依次闪烁，舞台灯下颗粒感极强。',
    art: function () {
      var dots = '';
      var cols = ['#ffe6a8', '#ffc7ea', '#d8c4ff', '#ffffff', '#ffb0d0'];
      for (var r = 0; r < 12; r++) {
        for (var c = 0; c < 17; c++) {
          var x = 70 + c * 11.4 + (r % 2 ? 5.7 : 0);
          var y = 16 + r * 10.8;
          dots += '<circle class="lp-twinkle" cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + (1.4 + ((r + c) % 3) * 0.4) + '" fill="' + cols[(r * 3 + c) % cols.length] + '" style="--d:-' + ((r * 7 + c * 3) % 35) / 10 + 's"/>';
        }
      }
      return wrap(
        grad('fb-seq-b', [[0, '#613a78'], [0.5, '#3c2352'], [1, '#1d102c']], '0,0,1,1') +
        sheen('fb-seq-s', 0.3) +
        '<clipPath id="fb-seq-c"><path d="' + CLOTH + '"/></clipPath>',
        '<g class="lp-cloth-sway-sm"><path d="' + CLOTH + '" fill="url(#fb-seq-b)"/>' +
        '<g clip-path="url(#fb-seq-c)">' +
        dots +
        '<g transform="rotate(18 130 73)"><rect class="lp-sheen lp-sheen-slow" x="-92" y="-90" width="40" height="330" fill="url(#fb-seq-s)"/></g>' +
        '</g></g>'
      );
    }
  };

  FABRICS.leather = {
    hint: '高光边界干净锐利，像硬质皮革一样有张力。',
    art: function () {
      return wrap(
        grad('fb-lea-b', [[0, '#5c3a32'], [0.5, '#3a241f'], [1, '#190e0d']], '0,0,1,1') +
        hardSheen('fb-lea-s', 0.85) +
        '<clipPath id="fb-lea-c"><path d="' + CLOTH + '"/></clipPath>',
        '<g class="lp-cloth-sway-sm"><path d="' + CLOTH + '" fill="url(#fb-lea-b)"/>' +
        '<g clip-path="url(#fb-lea-c)">' +
        folds('#150b0a', 3, 0.5) +
        ps('M100 22 C94 56 106 88 98 124 M150 20 C146 56 158 90 148 128', 'rgba(255,196,170,.3)', 1.6) +
        '<g transform="rotate(14 130 73)"><rect class="lp-sheen-sharp" x="-110" y="-90" width="60" height="330" fill="url(#fb-lea-s)"/></g>' +
        '<g transform="rotate(14 130 73)"><rect class="lp-sheen-sharp lp-sh-2" x="-180" y="-90" width="26" height="330" fill="url(#fb-lea-s)"/></g>' +
        '</g></g>'
      );
    }
  };

  FABRICS.mesh = {
    hint: '半透明网纱叠出层次，透光又有轻盈的网格纹理。',
    art: function () {
      return wrap(
        grad('fb-mesh-b', [[0, '#d6e4fb'], [1, '#7f97c2']]) +
        '<pattern id="fb-mesh-p" width="6.4" height="6.4" patternUnits="userSpaceOnUse"><circle cx="3.2" cy="3.2" r="1.55" fill="rgba(10,14,28,.62)"/></pattern>' +
        '<clipPath id="fb-mesh-c"><path d="' + CLOTH + '"/></clipPath>' +
        '<clipPath id="fb-mesh-cb"><path d="' + CLOTH + '"/></clipPath>',
        '<g class="lp-flutter-soft" transform="translate(9 -3)"><path d="' + CLOTH + '" fill="url(#fb-mesh-b)" opacity=".28"/></g>' +
        '<g class="lp-cloth-sway-sm">' +
        '<path d="' + CLOTH + '" fill="url(#fb-mesh-b)" opacity=".42"/>' +
        '<g clip-path="url(#fb-mesh-c)">' +
        '<rect x="60" y="8" width="140" height="132" fill="url(#fb-mesh-p)"/>' +
        folds('#dbe7fb', 1.6, 0.35) +
        '<path d="' + CLOTH + '" fill="none" stroke="rgba(220,234,255,.5)" stroke-width="1.4"/>' +
        '</g></g>'
      );
    }
  };

  FABRICS.metallic = {
    hint: '镜面金属反射环境光，亮暗色带随角度流动切换。',
    art: function () {
      return wrap(
        grad('fb-metal-b', [[0, '#f2f6fc'], [0.2, '#9ba7bb'], [0.4, '#f8fbff'], [0.62, '#6e7a90'], [0.82, '#dde5f0'], [1, '#8a95a9']], '0,0,1,0.4') +
        sheen('fb-metal-s', 0.9) +
        '<clipPath id="fb-metal-c"><path d="' + CLOTH + '"/></clipPath>',
        '<g class="lp-cloth-sway-sm"><path d="' + CLOTH + '" fill="url(#fb-metal-b)"/>' +
        '<g clip-path="url(#fb-metal-c)">' +
        folds('#2e3646', 2.2, 0.35) +
        ps('M100 22 C94 56 106 88 98 124 M150 20 C146 56 158 90 148 128', 'rgba(255,255,255,.5)', 1.8) +
        '<g transform="rotate(22 130 73)"><rect class="lp-sheen" x="-110" y="-90" width="34" height="330" fill="url(#fb-metal-s)"/></g>' +
        '<g transform="rotate(22 130 73)"><rect class="lp-sheen lp-sh-2" x="-170" y="-90" width="18" height="330" fill="#fff" opacity=".65"/></g>' +
        '<g transform="rotate(22 130 73)"><rect class="lp-sheen lp-sheen-slow" x="-40" y="-90" width="70" height="330" fill="rgba(18,24,38,.28)"/></g>' +
        '</g></g>'
      );
    }
  };

  FABRICS.chiffon = {
    hint: '薄纱层随风轻飘，边缘半透明、飘逸柔和。',
    art: function () {
      return wrap(
        grad('fb-chif-b', [[0, '#f3e9ff'], [0.5, '#d8c2f2'], [1, '#a98bd8']], '0,0,0,1') +
        '<clipPath id="fb-chif-c"><path d="' + CLOTH + '"/></clipPath>',
        '<g class="lp-flutter"><path d="' + CLOTH + '" fill="url(#fb-chif-b)" opacity=".34" transform="translate(7 2)"/></g>' +
        '<g class="lp-flutter lp-fl-2"><path d="' + CLOTH + '" fill="url(#fb-chif-b)" opacity=".28" transform="translate(-8 4)"/></g>' +
        '<g class="lp-cloth-sway">' +
        '<path d="' + CLOTH + '" fill="url(#fb-chif-b)" opacity=".56"/>' +
        '<g clip-path="url(#fb-chif-c)">' +
        folds('#f7f0ff', 2, 0.45) +
        ps('M96 24 C88 58 102 90 92 126 M146 18 C140 56 154 92 144 128', 'rgba(255,255,255,.35)', 2) +
        '</g>' +
        '<path d="' + CLOTH + '" fill="none" stroke="rgba(250,244,255,.55)" stroke-width="1.2"/>' +
        '</g>'
      );
    }
  };

  FABRICS.velvet = {
    hint: '丝绒吸光，只有转向光线时才泛起一层柔亮。',
    art: function () {
      return wrap(
        grad('fb-vel-b', [[0, '#6a1e46'], [0.5, '#42122c'], [1, '#1e0814']], '0,0,1,1') +
        '<radialGradient id="fb-vel-g" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#ff9ac6" stop-opacity=".55"/><stop offset="0.55" stop-color="#ff6fae" stop-opacity=".18"/><stop offset="1" stop-color="#ff6fae" stop-opacity="0"/></radialGradient>' +
        '<clipPath id="fb-vel-c"><path d="' + CLOTH + '"/></clipPath>',
        '<g class="lp-cloth-sway-sm"><path d="' + CLOTH + '" fill="url(#fb-vel-b)"/>' +
        '<g clip-path="url(#fb-vel-c)">' +
        folds('#12040c', 3, 0.55) +
        '<ellipse class="lp-velvet-glow" cx="150" cy="60" rx="72" ry="52" fill="url(#fb-vel-g)"/>' +
        ps('M98 24 C92 58 104 90 96 124', 'rgba(255,150,200,.16)', 3) +
        '</g>' +
        '<path d="' + CLOTH + '" fill="none" stroke="rgba(255,150,200,.28)" stroke-width="1.3"/>' +
        '</g>'
      );
    }
  };

  FABRICS.patent = {
    hint: '漆皮镜面反射，白亮高光边界利落，像抛光过的镜面。',
    art: function () {
      return wrap(
        grad('fb-pat-b', [[0, '#2c2a36'], [0.5, '#15141b'], [1, '#07070b']], '0,0,1,1') +
        hardSheen('fb-pat-s', 0.9) +
        '<clipPath id="fb-pat-c"><path d="' + CLOTH + '"/></clipPath>',
        '<g class="lp-cloth-sway-sm"><path d="' + CLOTH + '" fill="url(#fb-pat-b)"/>' +
        '<g clip-path="url(#fb-pat-c)">' +
        folds('#000', 2.8, 0.5) +
        ps('M100 22 C94 56 106 88 98 124 M150 20 C146 56 158 90 148 128', 'rgba(255,255,255,.55)', 1.6) +
        '<g transform="rotate(18 130 73)"><rect class="lp-sheen-sharp" x="-120" y="-90" width="54" height="330" fill="url(#fb-pat-s)"/></g>' +
        '<g transform="rotate(18 130 73)"><rect class="lp-sheen-sharp lp-sh-2" x="-200" y="-90" width="16" height="330" fill="url(#fb-pat-s)"/></g>' +
        '<g transform="rotate(18 130 73)"><rect class="lp-sheen lp-sheen-slow" x="-30" y="-90" width="30" height="330" fill="rgba(150,170,220,.25)"/></g>' +
        '</g></g>'
      );
    }
  };

  FABRICS.lace = {
    hint: '镂空花纹透出背景，近景细节丰富而精致。',
    art: function () {
      return wrap(
        grad('fb-lace-b', [[0, '#fbf2e4'], [0.55, '#e6d5bd'], [1, '#b59e82']], '0,0,1,1') +
        '<pattern id="fb-lace-p" width="20" height="20" patternUnits="userSpaceOnUse">' +
          '<g fill="#000">' +
            '<circle cx="10" cy="10" r="4.8"/>' +
            '<circle cx="10" cy="2" r="2.3"/><circle cx="10" cy="18" r="2.3"/>' +
            '<circle cx="2" cy="10" r="2.3"/><circle cx="18" cy="10" r="2.3"/>' +
            '<circle cx="0" cy="0" r="2.5"/><circle cx="20" cy="0" r="2.5"/>' +
            '<circle cx="0" cy="20" r="2.5"/><circle cx="20" cy="20" r="2.5"/>' +
          '</g>' +
        '</pattern>' +
        '<mask id="fb-lace-m" maskUnits="userSpaceOnUse" x="0" y="0" width="260" height="146">' +
          '<rect x="0" y="0" width="260" height="146" fill="#fff"/>' +
          '<rect x="0" y="0" width="260" height="146" fill="url(#fb-lace-p)"/>' +
        '</mask>' +
        '<clipPath id="fb-lace-c"><path d="' + CLOTH + '"/></clipPath>',
        '<g class="lp-cloth-sway-sm" mask="url(#fb-lace-m)">' +
        '<path d="' + CLOTH + '" fill="url(#fb-lace-b)"/>' +
        '<g clip-path="url(#fb-lace-c)">' +
        folds('#8c7358', 2, 0.4) +
        ps('M100 22 C94 56 106 88 98 124 M150 20 C146 56 158 90 148 128', 'rgba(255,255,255,.4)', 1.8) +
        '</g></g>'
      );
    }
  };

  /* ---------- 发型 (11 hairstyles) ---------- */

  function hairBust(opt) {
    opt = opt || {};
    var defs = grad('hr-face-g', [[0, '#fbe2d6'], [0.65, '#f3cfc0'], [1, '#e3b4a2']]) +
      grad('hr-hair-g', [[0, '#48334c'], [0.45, '#2a1c2e'], [1, '#130d17']]) +
      '<radialGradient id="hr-halo" cx="0.5" cy="0.42" r="0.5"><stop offset="0" stop-color="#ffe0ec" stop-opacity=".32"/><stop offset="1" stop-color="#ffe0ec" stop-opacity="0"/></radialGradient>';
    var base = '<rect x="0" y="0" width="260" height="146" fill="url(#hr-halo)"/>' +
      (opt.back || '') +
      p('M74 146 C80 130 100 121 118 120 L142 120 C160 121 180 130 186 146 Z', '#211726') +
      ps('M118 120 C124 128 136 128 142 120', '#3a2a42', 1.5) +
      p('M119 88 L119 122 C110 124 100 128 94 136 L166 136 C160 128 150 124 141 122 L141 88 Z', '#e8bcaa') +
      '<ellipse cx="104" cy="64" rx="4.2" ry="6.4" fill="#e6b8a6"/><ellipse cx="156" cy="64" rx="4.2" ry="6.4" fill="#e6b8a6"/>' +
      '<ellipse cx="130" cy="61" rx="25" ry="31" fill="url(#hr-face-g)"/>' +
      ps('M113 52 Q120 48.5 127 51.5 M133 51.5 Q140 48.5 147 52', '#4a3236', 1.9) +
      ps('M113 62 Q119.5 65 126 62 M134 62 Q140.5 65 147 62', '#2a1c22', 2.2) +
      ps('M111.5 62 L109 60 M148.5 62 L151 60', '#2a1c22', 1.4) +
      ps('M130 64 L128.6 72.5 Q130 74.6 132 73', 'rgba(150,92,82,.5)', 1.4) +
      p('M123 81 Q127 78.2 130 80 Q133 78.2 137 81 Q133 85.6 130 85.6 Q127 85.6 123 81 Z', '#bd6372') +
      '<ellipse cx="106" cy="74" rx="5.5" ry="3.4" fill="#f09aa6" opacity=".2"/><ellipse cx="154" cy="74" rx="5.5" ry="3.4" fill="#f09aa6" opacity=".2"/>';
    return wrap(defs, base + (opt.front || '') + (opt.extra || ''));
  }

  var HAIRS = {};

  HAIRS.long_straight = {
    hint: '中分长直发整片垂落，甩头时发尾划出利落的直线弧线。',
    art: function () {
      return hairBust({
        back: p('M99 48 C99 18 161 18 161 48 L165 139 L95 139 Z', 'url(#hr-hair-g)'),
        front: '<g class="lp-hair-sway-sm">' +
          p('M130 28 C111 28 102 41 103 57 C103 70 107 80 104 94 C102 110 104 126 102 139 L116 139 C118 120 112 100 116 82 C119 66 115 54 120 44 C124 37 128 34 130 32 C132 34 136 37 140 44 C145 54 141 66 144 82 C148 100 142 120 144 139 L158 139 C156 126 158 110 156 94 C153 80 157 70 157 57 C158 41 149 28 130 28 Z', 'url(#hr-hair-g)') +
          ps('M113 54 C110 78 111 108 109 134 M147 54 C150 78 149 108 151 134', '#6a4e66', 1.5, 'opacity=".65"') +
          ps('M108 60 C105 86 106 112 104 132 M152 60 C155 86 154 112 156 132', '#0d080f', 1.4, 'opacity=".5"') +
          '</g>'
      });
    }
  };

  HAIRS.long_wavy = {
    hint: '松散长波浪随身体起伏，摆动时层层弹跳、弧度明显。',
    art: function () {
      return hairBust({
        back: p('M97 46 C93 16 167 16 163 46 C174 64 156 76 169 94 C181 110 160 122 167 140 L91 140 C98 122 79 110 91 94 C104 76 86 64 97 46 Z', 'url(#hr-hair-g)'),
        front: '<g class="lp-hair-sway">' +
          p('M130 28 C111 28 102 41 103 56 C104 68 111 74 105 88 C98 102 112 112 105 126 C103 131 101 136 100 140 L116 140 C120 122 112 108 119 94 C125 80 114 72 117 60 C119 46 125 38 130 34 C135 38 141 46 143 60 C146 72 135 80 141 94 C148 108 140 122 144 140 L160 140 C159 136 157 131 155 126 C148 112 162 102 155 88 C149 74 156 68 157 56 C158 41 149 28 130 28 Z', 'url(#hr-hair-g)') +
          ps('M112 50 C106 72 118 84 108 108 C104 118 108 128 106 136 M148 50 C154 72 142 84 152 108 C156 118 152 128 154 136', '#6a4e66', 1.6, 'opacity=".7"') +
          ps('M107 60 C102 80 112 92 104 112 M153 60 C158 80 148 92 156 112', '#0d080f', 1.4, 'opacity=".5"') +
          '</g>'
      });
    }
  };

  HAIRS.ponytail = {
    hint: '高马尾扎起，卡点时发束高高摆起再回落，弹跳最明显。',
    art: function () {
      return hairBust({
        back: p('M103 58 C103 30 157 30 157 58 C157 48 150 38 140 35 C134 33 126 33 120 35 C110 38 103 48 103 58 Z', 'url(#hr-hair-g)') +
          '<g class="lp-hair-swing" style="transform-origin:148px 31px">' +
          p('M145 28 C166 18 186 38 181 64 C177 88 168 112 152 126 C160 104 164 82 161 62 C158 46 153 37 146 34 Z', 'url(#hr-hair-g)') +
          ps('M152 36 C166 42 174 58 170 80 C168 94 162 108 154 120', '#7a5a76', 1.8, 'opacity=".7"') +
          '</g>' +
          '<ellipse cx="148" cy="31" rx="4.4" ry="3.2" fill="#ff5d8f" transform="rotate(-24 148 31)"/>',
        front: '<g class="lp-hair-sway-sm">' +
          ps('M105 58 C103 66 103 72 106 78 M155 58 C157 66 157 72 154 78', '#1b1320', 2, 'opacity=".7"') +
          ps('M118 38 C112 44 108 52 108 62 M142 38 C148 44 152 52 152 62', '#6a4e66', 1.4, 'opacity=".65"') +
          '<ellipse cx="130" cy="29" rx="15" ry="3.4" fill="#ff5d8f" opacity=".2"/>' +
          '</g>'
      });
    }
  };

  HAIRS.half_up = {
    hint: '上半扎起、下半披肩，脸颊两侧留碎发修饰脸型。',
    art: function () {
      return hairBust({
        back: p('M101 48 C101 18 159 18 159 48 L163 138 L97 138 Z', 'url(#hr-hair-g)') +
          '<g class="lp-hair-bob" style="transform-origin:130px 23px">' +
          '<ellipse cx="130" cy="22" rx="10.6" ry="7.6" fill="url(#hr-hair-g)"/>' +
          ps('M121 25 Q130 18 139 25', '#7a5a76', 1.6, 'opacity=".75"') +
          '</g>' +
          ps('M120 28 Q130 32 140 28', '#ff5d8f', 2.2),
        front: '<g class="lp-hair-sway-sm">' +
          p('M130 28 C111 28 102 41 103 57 C104 70 108 80 105 94 L99 138 L114 138 C117 118 111 98 116 80 C119 64 115 52 121 43 C125 37 128 34 130 32 C132 34 135 37 139 43 C145 52 141 64 144 80 C149 98 143 118 146 138 L161 138 L155 94 C152 80 156 70 157 57 C158 41 149 28 130 28 Z', 'url(#hr-hair-g)') +
          ps('M110 66 C106 84 110 102 106 122 M150 66 C154 84 150 102 154 122', '#6a4e66', 1.6, 'opacity=".65"') +
          '</g>'
      });
    }
  };

  HAIRS.bob = {
    hint: '齐肩内扣短发干净利落，甩头幅度小，适合近景与慢舞。',
    art: function () {
      return hairBust({
        back: p('M100 46 C100 17 160 17 160 46 C164 66 162 84 150 99 L110 99 C98 84 96 66 100 46 Z', 'url(#hr-hair-g)'),
        front: '<g class="lp-hair-sway-sm">' +
          p('M130 28 C110 28 102 42 103 58 C104 68 102 80 103 92 C105 101 116 103 123 97 C117 90 116 80 114 68 C112 54 120 42 130 35 C140 42 148 54 146 68 C144 80 143 90 137 97 C144 103 155 101 157 92 C158 80 156 68 157 58 C158 42 150 28 130 28 Z', 'url(#hr-hair-g)') +
          ps('M110 70 C110 82 113 90 119 94 M150 70 C150 82 147 90 141 94', '#6a4e66', 1.5, 'opacity=".65"') +
          ps('M130 28 C128 40 124 46 120 50 M130 28 C131 38 134 44 137 48', '#0d080f', 1.4, 'opacity=".45"') +
          '</g>'
      });
    }
  };

  HAIRS.wet_back = {
    hint: '湿发全部向后梳、贴住头皮，反光带随转头流动，冷艳高级。',
    art: function () {
      return hairBust({
        back: p('M104 50 C104 26 156 26 156 50 C156 68 152 82 148 92 L112 92 C108 82 104 68 104 50 Z', 'url(#hr-hair-g)'),
        front: '<g class="lp-hair-sway-sm">' +
          p('M130 28 C112 28 103 41 104 57 C104 67 109 75 113 84 C111 74 113 62 119 53 C125 45 135 43 143 47 C149 50 153 57 155 64 C158 53 156 41 150 35 C144 29 137 28 130 28 Z', 'url(#hr-hair-g)') +
          '<path class="lp-hair-shine" d="M111 44 C120 34 141 31 151 40" fill="none" stroke="#d9b5d2" stroke-width="4.6" stroke-linecap="round" opacity=".45"/>' +
          ps('M119 44 C128 38 140 38 148 45', '#f5e0f0', 1.6, 'opacity=".55"') +
          '</g>'
      });
    }
  };

  HAIRS.big_waves = {
    hint: '夸张大波浪侧分，发量蓬松、摆动幅度最大，复古慢舞感。',
    art: function () {
      return hairBust({
        back: p('M99 44 C91 14 169 14 161 44 C180 62 157 78 179 94 C191 108 170 123 178 140 L82 140 C90 123 69 108 81 94 C103 78 80 62 99 44 Z', 'url(#hr-hair-g)'),
        front: '<g class="lp-hair-sway-lg">' +
          p('M144 30 C120 24 100 38 98 62 C97 76 105 84 98 98 C91 114 103 128 97 142 L114 142 C119 123 106 110 112 96 C118 82 112 70 119 57 C125 45 136 39 146 39 Z', 'url(#hr-hair-g)') +
          p('M144 30 C158 34 165 48 160 63 C155 77 166 89 158 103 C151 116 160 130 156 142 L143 142 C147 128 139 114 145 100 C151 86 141 76 147 63 C151 51 143 41 137 36 Z', 'url(#hr-hair-g)') +
          ps('M102 40 C112 32 128 30 144 32', '#ff8fbf', 1.6, 'opacity=".4"') +
          ps('M105 54 C98 76 110 90 100 112 C96 122 101 132 99 140 M153 50 C160 72 148 86 157 108 C161 120 156 132 158 140', '#6a4e66', 1.8, 'opacity=".65"') +
          '</g>'
      });
    }
  };

  HAIRS.braids = {
    hint: '双拳击辫贴着头皮编下，运动与街舞感强，大幅动作也不乱发。',
    art: function () {
      function braid(ys, xs) {
        var out = '<g class="lp-hair-bob" style="transform-origin:130px 82px">';
        for (var i = 0; i < ys.length; i++) {
          var rx = (5.2 - i * 0.22).toFixed(1);
          var ry = (6.4 - i * 0.25).toFixed(1);
          out += '<ellipse cx="' + xs[i] + '" cy="' + ys[i] + '" rx="' + rx + '" ry="' + ry + '" fill="url(#hr-hair-g)" stroke="#3d2b42" stroke-width="1"/>';
        }
        out += '<ellipse cx="' + xs[xs.length - 1] + '" cy="132" rx="2.6" ry="5" fill="url(#hr-hair-g)"/>';
        out += '</g>';
        return out;
      }
      var ys = [44, 55, 66, 77, 88, 99, 110, 120];
      return hairBust({
        back: p('M103 56 C103 28 157 28 157 56 C157 46 150 37 140 34 C134 32 126 32 120 34 C110 37 103 46 103 56 Z', 'url(#hr-hair-g)'),
        front: ps('M130 27 L130 34', '#0d080f', 1.4, 'opacity=".5"') +
          braid(ys, [111, 108, 106, 105, 104, 105, 106, 106]) +
          braid(ys, [149, 152, 154, 155, 156, 155, 154, 154]) +
          ps('M119 34 Q130 31 141 34', '#ff5d8f', 2.2) +
          ps('M105 121 L108 121 M152 121 L155 121', '#ff5d8f', 2.4) +
          '<g class="lp-hair-sway-sm">' +
          p('M130 29 C112 29 103 41 104 58 C106 48 114 40 126 38 C130 38 136 40 142 44 C150 50 154 56 156 58 C157 41 148 29 130 29 Z', 'url(#hr-hair-g)') +
          ps('M118 38 C112 44 109 50 108 58 M142 38 C148 44 151 50 152 58', '#6a4e66', 1.4, 'opacity=".6"') +
          '</g>'
      });
    }
  };

  HAIRS.space_buns = {
    hint: '头顶双丸子俏皮弹跳，转头时丸子跟着晃，卡点感强。',
    art: function () {
      function bun(cx, cy, delay) {
        return '<g class="lp-hair-bob" style="transform-origin:' + cx + 'px ' + cy + 'px;' + (delay ? 'animation-delay:' + delay + 's;' : '') + '">' +
          '<circle cx="' + cx + '" cy="' + cy + '" r="12" fill="url(#hr-hair-g)"/>' +
          '<path d="M' + (cx - 7) + ' ' + cy + ' C' + (cx - 4) + ' ' + (cy - 7) + ' ' + (cx + 6) + ' ' + (cy - 7) + ' ' + (cx + 8) + ' ' + cy + '" fill="none" stroke="#7a5a76" stroke-width="1.6" opacity=".75"/>' +
          '<path d="M' + (cx - 5) + ' ' + (cy + 5) + ' C' + (cx - 2) + ' ' + (cy + 2) + ' ' + (cx + 4) + ' ' + (cy + 2) + ' ' + (cx + 6) + ' ' + (cy + 5) + '" fill="none" stroke="#0d080f" stroke-width="1.4" opacity=".6"/>' +
          '</g>';
      }
      return hairBust({
        back: p('M104 58 C104 30 156 30 156 58 C156 48 150 38 140 35 C134 33 126 33 120 35 C110 38 104 48 104 58 Z', 'url(#hr-hair-g)') +
          bun(104, 22, 0) + bun(156, 22, -0.35),
        front: '<g class="lp-hair-sway-sm">' +
          p('M130 29 C112 29 102 42 104 58 C108 46 118 38 130 37 C141 38 150 45 156 56 C157 40 148 29 130 29 Z', 'url(#hr-hair-g)') +
          ps('M109 56 C106 66 108 74 103 82 M151 56 C154 66 152 74 157 82', '#1b1320', 2.4) +
          '</g>'
      });
    }
  };

  HAIRS.slick_bun = {
    hint: '低发髻贴服收紧，表面光亮整洁，转身时也不散，冷艳高级。',
    art: function () {
      return hairBust({
        back: '<g class="lp-hair-bob" style="transform-origin:149px 96px">' +
          '<ellipse cx="149" cy="96" rx="10.8" ry="9.6" fill="url(#hr-hair-g)" stroke="#3d2b42" stroke-width="1"/>' +
          '<path d="M143 97 C147 91 154 91 157 97" fill="none" stroke="#7a5a76" stroke-width="1.8" opacity=".75"/>' +
          '<path d="M146 101 C149 98.6 152.6 98.6 155 101" fill="none" stroke="#0d080f" stroke-width="1.4" opacity=".55"/>' +
          '</g>' +
          p('M104 56 C104 27 156 27 156 56 L154 78 L106 78 Z', 'url(#hr-hair-g)'),
        front: '<g class="lp-hair-sway-sm">' +
          p('M130 29 C112 29 103 41 104 57 C104 67 108 77 113 86 C110 74 114 61 120 52 C126 45 136 43 144 48 C150 52 153 58 154 65 C158 53 156 40 150 34 C144 30 137 29 130 29 Z', 'url(#hr-hair-g)') +
          '<path class="lp-hair-shine" d="M112 45 C121 35 142 32 151 41" fill="none" stroke="#d9b5d2" stroke-width="4.2" stroke-linecap="round" opacity=".4"/>' +
          ps('M107 70 C109 78 113 84 118 88', '#6a4e66', 1.4, 'opacity=".55"') +
          '</g>'
      });
    }
  };

  HAIRS.color_streaks = {
    hint: '深色长发里挑染亮粉、青蓝光带，甩发时像彩色光在流。',
    art: function () {
      return hairBust({
        back: p('M97 46 C93 16 167 16 163 46 C174 64 156 76 169 94 C181 110 160 122 167 140 L91 140 C98 122 79 110 91 94 C104 76 86 64 97 46 Z', 'url(#hr-hair-g)'),
        front: '<g class="lp-hair-sway">' +
          p('M130 28 C111 28 102 41 103 56 C104 68 111 74 105 88 C98 102 112 112 105 126 C103 131 101 136 100 140 L116 140 C120 122 112 108 119 94 C125 80 114 72 117 60 C119 46 125 38 130 34 C135 38 141 46 143 60 C146 72 135 80 141 94 C148 108 140 122 144 140 L160 140 C159 136 157 131 155 126 C148 112 162 102 155 88 C149 74 156 68 157 56 C158 41 149 28 130 28 Z', 'url(#hr-hair-g)') +
          '<path class="lp-streak" d="M111 52 C103 76 116 96 107 122 C105 130 109 136 107 140" fill="none" stroke="#ff5fa8" stroke-width="3.2" stroke-linecap="round"/>' +
          '<path class="lp-streak lp-st-2" d="M149 52 C157 76 144 96 153 122 C155 130 151 136 153 140" fill="none" stroke="#55e6ff" stroke-width="3.2" stroke-linecap="round"/>' +
          '<path class="lp-streak lp-st-3" d="M118 68 C112 88 120 106 114 130" fill="none" stroke="#c48bff" stroke-width="2.2" stroke-linecap="round"/>' +
          '<path class="lp-streak lp-st-4" d="M142 68 C148 88 140 106 146 130" fill="none" stroke="#ffd166" stroke-width="2.2" stroke-linecap="round"/>' +
          '</g>'
      });
    }
  };

  /* ---------- 妆容 (10 makeups) ---------- */

  function makeupFace(extraDefs, extra) {
    var defs = grad('mk-face-g', [[0, '#fbe5da'], [0.6, '#f5cfc0'], [1, '#e7b5a3']], '0,0.1,1,1') +
      grad('mk-hair-g', [[0, '#33212f'], [1, '#120c16']], '0,0,0,1') +
      '<radialGradient id="mk-bg" cx="0.5" cy="0.4" r="0.65"><stop offset="0" stop-color="#ff9eb8" stop-opacity=".22"/><stop offset="1" stop-color="#ff9eb8" stop-opacity="0"/></radialGradient>' +
      (extraDefs || '');
    var base = '<rect x="0" y="0" width="260" height="146" fill="url(#mk-bg)"/>' +
      p('M62 0 C54 44 62 98 52 146 L208 146 C198 98 206 44 198 0 Z', 'url(#mk-hair-g)') +
      p('M112 114 L112 128 C94 131 78 138 72 146 L188 146 C182 138 166 131 148 128 L148 114 Z', '#e9bba9') +
      '<ellipse cx="130" cy="74" rx="38" ry="47" fill="url(#mk-face-g)"/>' +
      '<ellipse cx="92" cy="78" rx="5" ry="8" fill="#ecbcaa"/><ellipse cx="168" cy="78" rx="5" ry="8" fill="#ecbcaa"/>' +
      p('M90 58 C91 30 106 14 130 14 C154 14 169 30 170 58 C163 37 149 27 130 27 C111 27 97 37 90 58 Z', 'url(#mk-hair-g)') +
      ps('M99 38 C108 24 122 19 136 21', '#7a566f', 1.6, 'opacity=".6"') +
      ps('M100 60 Q108.5 54.5 119 58.5 M141 58.5 Q151.5 54.5 160 60', '#4a3130', 2.4) +
      p('M101 72 Q110 66 119 72 Q110 78.4 101 72 Z', '#fbf3ef') +
      p('M141 72 Q150 66 159 72 Q150 78.4 141 72 Z', '#fbf3ef') +
      '<circle cx="109.6" cy="72" r="3.7" fill="#4a2c28"/><circle cx="150.4" cy="72" r="3.7" fill="#4a2c28"/>' +
      '<circle cx="109.6" cy="72" r="1.7" fill="#130b0b"/><circle cx="150.4" cy="72" r="1.7" fill="#130b0b"/>' +
      '<circle cx="108.6" cy="70.8" r="1.05" fill="#fff"/><circle cx="149.4" cy="70.8" r="1.05" fill="#fff"/>' +
      ps('M100 72 Q110 65.2 120 72 M140 72 Q150 65.2 160 72', '#1c1114', 2.5) +
      ps('M103 75.4 Q110 78 117 75.4 M143 75.4 Q150 78 157 75.4', 'rgba(40,24,26,.4)', 1.1) +
      ps('M130 78 C128 84 127.4 88 129 90.2 Q130.4 91.6 132.2 90', 'rgba(150,92,80,.42)', 1.7) +
      '<g class="lp-lips">' +
        p('M116 102 C121 96 126.4 97.2 130 100 C133.6 97.2 139 96 144 102 C139 101 134.6 101 130 102 C125.4 101 121 101 116 102 Z', 'currentColor') +
        p('M116 102 C121 112 139 112 144 102 C139 106.2 121 106.2 116 102 Z', 'currentColor') +
      '</g>';
    return wrap(defs, base + (extra || ''));
  }

  var MAKEUPS = {};

  MAKEUPS.red_lip = {
    hint: '经典大红唇配水光肌，颧骨与唇峰高光提气色，舞台夜店都稳。',
    art: function () {
      return makeupFace('', '<g class="lp-dewy">' +
        '<ellipse cx="130" cy="43" rx="15" ry="4.4" fill="#fff" opacity=".3"/>' +
        '<ellipse cx="105" cy="88" rx="9" ry="3.6" fill="#fff" opacity=".34"/>' +
        '<ellipse cx="155" cy="88" rx="9" ry="3.6" fill="#fff" opacity=".34"/>' +
        '<ellipse cx="130" cy="86" rx="2.2" ry="5" fill="#fff" opacity=".28"/>' +
        '</g><ellipse class="lp-lip-gloss" cx="127" cy="105.6" rx="8" ry="1.6" fill="#fff" opacity=".6"/>');
    }
  };

  MAKEUPS.nude_lip = {
    hint: '低饱和裸色哑光唇配柔雾底妆，干净克制、不抢造型。',
    art: function () {
      return makeupFace('', '<ellipse cx="130" cy="75" rx="36" ry="44" fill="#b79284" opacity=".14"/>' +
        '<g fill="#fff" opacity=".24"><circle cx="112" cy="84" r=".9"/><circle cx="119" cy="90" r=".8"/><circle cx="140" cy="87" r=".8"/><circle cx="149" cy="82" r=".9"/><circle cx="128" cy="46" r=".8"/><circle cx="136" cy="52" r=".7"/></g>');
    }
  };

  MAKEUPS.smoky = {
    hint: '眼周烟熏晕染压深轮廓，眼神迷离有压迫感，暗黑夜店风。',
    art: function () {
      return makeupFace(
        '<radialGradient id="mk-smoke" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#2b1824" stop-opacity=".68"/><stop offset="0.55" stop-color="#4a2a3c" stop-opacity=".4"/><stop offset="1" stop-color="#4a2a3c" stop-opacity="0"/></radialGradient>' +
        '<radialGradient id="mk-smoke2" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#22141c" stop-opacity=".5"/><stop offset="1" stop-color="#22141c" stop-opacity="0"/></radialGradient>',
        '<g class="lp-smolder">' +
        '<ellipse cx="110" cy="68" rx="16" ry="8.6" fill="url(#mk-smoke)"/>' +
        '<ellipse cx="150" cy="68" rx="16" ry="8.6" fill="url(#mk-smoke)"/>' +
        '<ellipse cx="102" cy="64.5" rx="8" ry="4.4" fill="url(#mk-smoke2)"/>' +
        '<ellipse cx="158" cy="64.5" rx="8" ry="4.4" fill="url(#mk-smoke2)"/>' +
        '</g>' +
        '<g class="lp-smolder lp-sm-2" opacity=".38"><ellipse cx="110" cy="74" rx="14" ry="2.6" fill="#22141c"/><ellipse cx="150" cy="74" rx="14" ry="2.6" fill="#22141c"/></g>');
    }
  };

  MAKEUPS.glitter = {
    hint: '眼睑铺满亮片眼影，灯光扫过时细碎闪点此起彼伏。',
    art: function () {
      var pts = [[100, 66], [106, 63], [113, 64], [118, 67], [103, 70], [110, 68], [116, 71], [99, 71], [143, 66], [150, 63], [157, 64], [161, 68], [146, 70], [153, 69], [158, 72], [144, 72], [130, 60], [122, 58], [138, 58], [130, 52], [108, 60], [152, 60], [111, 74], [149, 74]];
      var cols = ['#ffffff', '#ffe3f3', '#ffe9a8', '#e4d0ff', '#ffc2e6'];
      var spark = pts.map(function (s, i) {
        return '<circle class="lp-twinkle" cx="' + s[0] + '" cy="' + s[1] + '" r="' + (i % 3 === 0 ? 2.2 : 1.5) + '" fill="' + cols[i % cols.length] + '" style="--d:-' + ((i * 7) % 30) / 10 + 's"/>';
      }).join('');
      return makeupFace(
        '<linearGradient id="mk-glit" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffc4e8"/><stop offset="0.5" stop-color="#dcb8ff"/><stop offset="1" stop-color="#ffe9a8"/></linearGradient>',
        '<ellipse cx="110" cy="68" rx="14" ry="6.5" fill="url(#mk-glit)" opacity=".42"/>' +
        '<ellipse cx="150" cy="68" rx="14" ry="6.5" fill="url(#mk-glit)" opacity=".42"/>' +
        spark +
        '<path class="lp-twinkle" style="--d:-.6s" d="M108 62 l1.2 2.6 2.6 1.2 -2.6 1.2 -1.2 2.6 -1.2 -2.6 -2.6 -1.2 2.6 -1.2 Z" fill="#fff"/>' +
        '<path class="lp-twinkle" style="--d:-1.9s" d="M150 62 l1.2 2.6 2.6 1.2 -2.6 1.2 -1.2 2.6 -1.2 -2.6 -2.6 -1.2 2.6 -1.2 Z" fill="#fff"/>');
    }
  };

  MAKEUPS.cat_eye = {
    hint: '上挑猫眼眼线拉长眼尾，线条利落，冷艳锐气立刻出来。',
    art: function () {
      return makeupFace('', '<g class="lp-wing">' +
        '<path d="M100 72 Q92.5 70.5 85.5 63" fill="none" stroke="#140d10" stroke-width="3" stroke-linecap="round"/>' +
        '<path d="M160 72 Q167.5 70.5 174.5 63" fill="none" stroke="#140d10" stroke-width="3" stroke-linecap="round"/>' +
        '<path d="M101 70 Q108 65.5 119 71" fill="none" stroke="#140d10" stroke-width="2.2" stroke-linecap="round"/>' +
        '<path d="M141 71 Q152 65.5 159 70" fill="none" stroke="#140d10" stroke-width="2.2" stroke-linecap="round"/>' +
        '</g>');
    }
  };

  MAKEUPS.dewy_blush = {
    hint: '水光腮红晕在苹果肌，配合高光透出好气色，甜辣又自然。',
    art: function () {
      return makeupFace(
        '<radialGradient id="mk-blush" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#ff7f9c" stop-opacity=".62"/><stop offset="0.6" stop-color="#ff9cb2" stop-opacity=".32"/><stop offset="1" stop-color="#ff9cb2" stop-opacity="0"/></radialGradient>',
        '<g class="lp-blush">' +
        '<ellipse cx="105" cy="90" rx="15" ry="9" fill="url(#mk-blush)"/>' +
        '<ellipse cx="155" cy="90" rx="15" ry="9" fill="url(#mk-blush)"/>' +
        '</g>' +
        '<g class="lp-dewy"><ellipse cx="101" cy="84" rx="8" ry="3" fill="#fff" opacity=".38"/><ellipse cx="159" cy="84" rx="8" ry="3" fill="#fff" opacity=".38"/><ellipse cx="130" cy="44" rx="13" ry="4" fill="#fff" opacity=".26"/></g>');
    }
  };

  MAKEUPS.graphic_liner = {
    hint: '几何粗线条眼线配点状装饰，时尚大片式的实验妆感。',
    art: function () {
      return makeupFace('', '<g class="lp-graphic">' +
        '<path d="M98 65 Q109 55.5 121 63.5" fill="none" stroke="#f4e7ff" stroke-width="2.8" stroke-linecap="round"/>' +
        '<path d="M139 63.5 Q151 55.5 162 65" fill="none" stroke="#f4e7ff" stroke-width="2.8" stroke-linecap="round"/>' +
        '<path d="M101 79.5 Q110 82 119 79.5 M141 79.5 Q150 82 159 79.5" fill="none" stroke="#c9a8ff" stroke-width="2" stroke-linecap="round"/>' +
        '<circle cx="91" cy="67" r="2.2" fill="#f4e7ff"/><circle cx="169" cy="67" r="2.4" fill="#f4e7ff"/>' +
        '<path d="M101 72 L96.6 72 M159 72 L163.4 72" stroke="#f4e7ff" stroke-width="2" stroke-linecap="round"/>' +
        '</g>');
    }
  };

  MAKEUPS.glossier = {
    hint: '镜面水光底妆与玻璃唇，高光成片反光，舞台灯下极抓眼。',
    art: function () {
      return makeupFace(
        '<clipPath id="mk-face-clip"><ellipse cx="130" cy="74" rx="38" ry="47"/></clipPath>',
        '<g clip-path="url(#mk-face-clip)"><path class="lp-gloss-band" d="M104 26 L120 26 L104 124 L88 124 Z" fill="#fff" opacity=".18"/></g>' +
        '<g class="lp-glossy-1">' +
        '<ellipse cx="130" cy="43" rx="15" ry="3.8" fill="#fff" opacity=".34"/>' +
        '<ellipse cx="104" cy="87" rx="10" ry="3.8" fill="#fff" opacity=".48"/>' +
        '<ellipse cx="156" cy="87" rx="10" ry="3.8" fill="#fff" opacity=".48"/>' +
        '<ellipse cx="130" cy="86" rx="2.4" ry="5.4" fill="#fff" opacity=".4"/>' +
        '</g>' +
        '<g class="lp-glossy-2"><ellipse cx="127" cy="105.6" rx="9" ry="2" fill="#fff" opacity=".72"/><ellipse cx="130" cy="116" rx="5" ry="1.6" fill="#fff" opacity=".32"/></g>');
    }
  };

  MAKEUPS.mono_chrome = {
    hint: '眼、颊、唇统一在同一玫瑰色系，色调干净统一、高级不杂乱。',
    art: function () {
      return makeupFace(
        '<linearGradient id="mk-mono" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d598ad"/><stop offset="1" stop-color="#a8607c"/></linearGradient>',
        '<ellipse cx="110" cy="67.5" rx="12" ry="5" fill="url(#mk-mono)" opacity=".62"/>' +
        '<ellipse cx="150" cy="67.5" rx="12" ry="5" fill="url(#mk-mono)" opacity=".62"/>' +
        '<ellipse cx="105" cy="90" rx="12" ry="7" fill="#c07d92" opacity=".32"/>' +
        '<ellipse cx="155" cy="90" rx="12" ry="7" fill="#c07d92" opacity=".32"/>' +
        ps('M99 59 Q108 54.5 119 58 M141 58 Q152 54.5 161 59', '#7a3e55', 2.4));
    }
  };

  MAKEUPS.fresh_bare = {
    hint: '近乎素颜的清透裸妆，保留真实肤质与淡淡雀斑，自然耐看。',
    art: function () {
      return makeupFace('', '<g fill="#b98270" opacity=".5"><circle cx="116" cy="87" r=".9"/><circle cx="121" cy="90" r=".8"/><circle cx="126" cy="86" r=".8"/><circle cx="134" cy="87" r=".9"/><circle cx="139" cy="90" r=".8"/><circle cx="144" cy="86" r=".8"/><circle cx="111" cy="84" r=".7"/><circle cx="149" cy="84" r=".7"/></g>' +
        '<ellipse class="lp-dewy-soft" cx="130" cy="44" rx="12" ry="3.6" fill="#fff" opacity=".2"/>');
    }
  };

  /* ---------- 配饰 (10 accessories) ---------- */

  function bustBase(defsExtra, extra) {
    var defs = grad('ac-face', [[0, '#fbe2d6'], [1, '#e6b8a6']]) +
      grad('ac-hair', [[0, '#4a3550'], [0.5, '#2a1c2d'], [1, '#130d17']]) +
      '<radialGradient id="ac-halo" cx="0.5" cy="0.42" r="0.5"><stop offset="0" stop-color="#ffe0ec" stop-opacity=".3"/><stop offset="1" stop-color="#ffe0ec" stop-opacity="0"/></radialGradient>' +
      (defsExtra || '');
    var base = '<rect x="0" y="0" width="260" height="146" fill="url(#ac-halo)"/>' +
      p('M103 58 C103 28 157 28 157 58 C158 74 154 86 148 96 L112 96 C106 86 102 74 103 58 Z', 'url(#ac-hair)') +
      p('M74 146 C80 130 100 121 118 120 L142 120 C160 121 180 130 186 146 Z', '#1d1626') +
      ps('M118 120 C124 128 136 128 142 120', '#3a2a42', 1.5) +
      p('M119 88 L119 122 C110 124 100 128 94 136 L166 136 C160 128 150 124 141 122 L141 88 Z', '#e8bcaa') +
      '<ellipse cx="104" cy="64" rx="4.4" ry="6.6" fill="#e6b8a6"/><ellipse cx="156" cy="64" rx="4.4" ry="6.6" fill="#e6b8a6"/>' +
      '<ellipse cx="130" cy="61" rx="25" ry="31" fill="url(#ac-face)"/>' +
      p('M130 29 C112 29 103 42 104 58 C104 68 108 78 113 86 C110 74 114 61 120 52 C126 45 136 43 144 48 C150 52 153 58 154 65 C158 53 156 40 150 34 C144 30 137 29 130 29 Z', 'url(#ac-hair)') +
      ps('M113 52 Q120 48.5 127 51.5 M133 51.5 Q140 48.5 147 52', '#4a3236', 1.9) +
      ps('M113 62 Q119.5 65 126 62 M134 62 Q140.5 65 147 62', '#2a1c22', 2.2) +
      ps('M130 64 L128.6 72.5 Q130 74.6 132 73', 'rgba(150,92,82,.5)', 1.4) +
      p('M123 81 Q127 78.2 130 80 Q133 78.2 137 81 Q133 85.6 130 85.6 Q127 85.6 123 81 Z', '#bd6372');
    return wrap(defs, base + (extra || ''));
  }

  var ACCESSORIES = {};

  ACCESSORIES.none = {
    hint: '保持造型干净，让视觉焦点落在服装、表情与动作本身。',
    art: function () {
      return wrap('', activeBase() +
        '<ellipse class="lp-rim" cx="130" cy="80" rx="48" ry="58" fill="none" stroke="rgba(255,255,255,.16)" stroke-width="1.4" stroke-dasharray="4 7"/>' +
        '<g class="lp-twinkle" style="--d:-.4s"><path d="M196 42 l1.4 3.2 3.2 1.4 -3.2 1.4 -1.4 3.2 -1.4 -3.2 -3.2 -1.4 3.2 -1.4 Z" fill="#fff" opacity=".7"/></g>' +
        '<g class="lp-twinkle" style="--d:-1.6s"><path d="M62 74 l1.1 2.5 2.5 1.1 -2.5 1.1 -1.1 2.5 -1.1 -2.5 -2.5 -1.1 2.5 -1.1 Z" fill="#fff" opacity=".6"/></g>');
    }
  };

  ACCESSORIES.waist_chain = {
    hint: '细腰链挂在胯上，随胯部律动轻摆，金属链节一闪一闪。',
    art: function () {
      return wrap('', activeBase() +
        '<g class="lp-swing-waist" style="transform-origin:130px 76px" filter="drop-shadow(0 0 3px rgba(255,209,122,.55))">' +
        '<path d="M114 72 Q130 83 146 72" fill="none" stroke="#ffd27a" stroke-width="4.4" opacity=".3"/>' +
        '<path d="M114 72 Q130 83 146 72" fill="none" stroke="#ffd98a" stroke-width="2.2" stroke-dasharray="3.4 2.2"/>' +
        '<path d="M120 78 L119 90 M130 81.5 L130 96 M140 78 L141 89" fill="none" stroke="#ffd98a" stroke-width="1.6"/>' +
        '<circle cx="119" cy="92" r="2.2" fill="#ffe9ae"/><circle cx="141" cy="90.6" r="1.8" fill="#ffe9ae"/>' +
        '<path d="M130 96 L126.5 101 L130 104 L133.5 101 Z" fill="#ffd98a"/>' +
        '</g>');
    }
  };

  ACCESSORIES.gloves = {
    hint: '及肘长手套包住手臂，拉长手臂线条，增加舞台精致感。',
    art: function () {
      return wrap('', activeBase() +
        '<g class="lp-glove">' +
        ps('M116 39.6 C109 47 106 58 108 70 C108.5 74 110 78 111 81', '#261c2f', 5.7) +
        ps('M144 39.6 C151 47 154 58 152 70 C151.5 74 150 78 149 81', '#261c2f', 5.7) +
        ps('M115.4 42 C109 50 107.2 60 109.2 70', '#a98bb8', 1.3, 'opacity=".7"') +
        ps('M144.6 42 C151 50 152.8 60 150.8 70', '#a98bb8', 1.3, 'opacity=".7"') +
        ps('M113.6 41.2 Q116.2 38.4 118.8 41.6 M146.4 41.2 Q143.8 38.4 141.2 41.6', '#ffd27a', 1.7) +
        '<circle cx="111" cy="81" r="2.9" fill="#261c2f"/><circle cx="149" cy="81" r="2.9" fill="#261c2f"/>' +
        '</g>');
    }
  };

  ACCESSORIES.boots = {
    hint: '高筒靴强调小腿与步法，落脚线条利落有力，气场变强。',
    art: function () {
      return wrap('', activeBase() +
        '<g class="lp-boots">' +
        ps('M123.5 86 L122.5 102 L121.5 132', '#221a2b', 10) +
        ps('M136.5 86 L137.5 102 L138.5 132', '#221a2b', 10) +
        p('M112 131 L110 139 L121 139 L122 131 Z', '#221a2b') +
        p('M148 131 L150 139 L139 139 L138 131 Z', '#221a2b') +
        ps('M119.6 90 L121.2 102 L121.8 128 M140.4 90 L138.8 102 L138.2 128', '#a389b2', 1.5, 'opacity=".8"') +
        ps('M118.4 86 Q123.5 83.6 128.6 86 M131.4 86 Q136.5 83.6 141.6 86', '#ffd27a', 2) +
        '<rect x="118.6" y="86.4" width="4.4" height="3.4" rx="1.1" fill="#ffd98a"/>' +
        '<rect x="137" y="86.4" width="4.4" height="3.4" rx="1.1" fill="#ffd98a"/>' +
        '</g>');
    }
  };

  ACCESSORIES.earrings = {
    hint: '长耳饰垂在颈侧，转头时随脸颊轻摆，转身瞬间闪出亮点。',
    art: function () {
      return bustBase('',
        '<g class="lp-swing-ear" style="transform-origin:104px 68px" filter="drop-shadow(0 0 2px rgba(255,209,122,.6))">' +
        '<path d="M104 68 L102 84" fill="none" stroke="#ffd98a" stroke-width="1.7"/>' +
        '<circle cx="102" cy="87" r="3" fill="#ffe9ae"/>' +
        '<path d="M102 90 L102 99" fill="none" stroke="#ffd98a" stroke-width="1.4"/>' +
        '<path d="M102 99 L98.6 106 L102 109.5 L105.4 106 Z" fill="#ff9fc4"/>' +
        '</g>' +
        '<g class="lp-swing-ear lp-se-2" style="transform-origin:156px 68px" filter="drop-shadow(0 0 2px rgba(255,209,122,.6))">' +
        '<path d="M156 68 L158 84" fill="none" stroke="#ffd98a" stroke-width="1.7"/>' +
        '<circle cx="158" cy="87" r="3" fill="#ffe9ae"/>' +
        '<path d="M158 90 L158 99" fill="none" stroke="#ffd98a" stroke-width="1.4"/>' +
        '<path d="M158 99 L154.6 106 L158 109.5 L161.4 106 Z" fill="#ff9fc4"/>' +
        '</g>');
    }
  };

  ACCESSORIES.hair_ribbon = {
    hint: '发带丝带系在发间，两条长飘带随甩发一起飘动，甜美灵动。',
    art: function () {
      return bustBase('',
        '<g class="lp-ribbon">' +
        '<path class="lp-flutter" d="M148 42 C140 62 150 82 134 104 C128 112 132 122 124 134" fill="none" stroke="#ff5d8f" stroke-width="5" stroke-linecap="round"/>' +
        '<path class="lp-flutter lp-fl-2" d="M151 43 C156 64 142 84 152 108 C156 118 148 128 152 140" fill="none" stroke="#ff7ba5" stroke-width="4.4" stroke-linecap="round"/>' +
        '<path d="M150 32 C160 18 178 20 174 34 C171 46 156 44 150 38 Z" fill="#ff5d8f"/>' +
        '<path d="M150 36 C162 40 178 48 172 60 C166 70 152 58 148 46 Z" fill="#ff7ba5"/>' +
        '<circle cx="150" cy="38" r="4.4" fill="#ffd0e0"/>' +
        '</g>');
    }
  };

  ACCESSORIES.body_chain = {
    hint: '身体链沿肩颈与躯干垂落，动作中顺着身体线条来回闪烁。',
    art: function () {
      return wrap('', activeBase() +
        '<g class="lp-swing-waist" style="transform-origin:130px 42px" filter="drop-shadow(0 0 3px rgba(255,209,122,.5))">' +
        '<path d="M116 38 C122 50 132 58 142 64 C145 66 146 70 144 73" fill="none" stroke="#ffd98a" stroke-width="2.1" stroke-dasharray="3.4 2.2"/>' +
        '<path d="M144 38 C138 52 130 62 126 74" fill="none" stroke="#ffd98a" stroke-width="1.7" stroke-dasharray="3 2.2" opacity=".8"/>' +
        '<path d="M124 68 C126 76 134 76 136 68" fill="none" stroke="#ffd98a" stroke-width="1.4" opacity=".85"/>' +
        '<circle cx="131" cy="76" r="3.2" fill="#ffe9ae"/>' +
        '<path d="M131 79 L128 84 L131 87 L134 84 Z" fill="#ff9fc4"/>' +
        '</g>');
    }
  };

  ACCESSORIES.oversized_shades = {
    hint: '夸张大框墨镜遮住半张脸，镜片反光扫过，气场瞬间拉满。',
    art: function () {
      return bustBase(
        '<clipPath id="lp-lens-l"><rect x="96" y="62" width="30" height="20" rx="8"/></clipPath>' +
        '<clipPath id="lp-lens-r"><rect x="134" y="62" width="30" height="20" rx="8"/></clipPath>' +
        '<linearGradient id="lp-lens-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2b2540"/><stop offset="1" stop-color="#0a0812"/></linearGradient>',
        '<g class="lp-shades">' +
        '<rect x="96" y="62" width="30" height="20" rx="8" fill="url(#lp-lens-g)" stroke="#ffd27a" stroke-width="2.2"/>' +
        '<rect x="134" y="62" width="30" height="20" rx="8" fill="url(#lp-lens-g)" stroke="#ffd27a" stroke-width="2.2"/>' +
        ps('M126 68 Q130 65 134 68', '#ffd27a', 2.2) +
        ps('M96 68 L105 66 M164 68 L155 66', '#ffd27a', 1.8) +
        '<g clip-path="url(#lp-lens-l)"><path class="lp-glint-line" d="M102 62 L112 62 L105 82 L95 82 Z" fill="#fff" opacity=".5"/></g>' +
        '<g clip-path="url(#lp-lens-r)"><path class="lp-glint-line lp-g2" d="M140 62 L150 62 L143 82 L133 82 Z" fill="#fff" opacity=".5"/></g>' +
        '</g>');
    }
  };

  ACCESSORIES.arm_cuffs = {
    hint: '手臂叠戴多圈臂环，抬臂时层叠反光，节奏感与造型感都强。',
    art: function () {
      function ring(cx, cy, rot, op) {
        return '<ellipse cx="' + cx + '" cy="' + cy + '" rx="5.2" ry="2.1" fill="none" stroke="#ffd98a" stroke-width="2.4" opacity="' + op + '" transform="rotate(' + rot + ' ' + cx + ' ' + cy + ')"/>';
      }
      return wrap('', activeBase() +
        '<g class="lp-cuffs" filter="drop-shadow(0 0 2px rgba(255,209,122,.55))">' +
        ring(109.6, 46, -22, 1) + ring(108.6, 50, -22, .85) + ring(107.8, 54, -22, 1) +
        ring(108.5, 70, 12, 1) + ring(109.4, 73.4, 12, .85) + ring(110.4, 76.8, 12, 1) +
        ring(150.4, 46, 22, 1) + ring(151.4, 50, 22, .85) + ring(152.2, 54, 22, 1) +
        ring(151.5, 70, -12, 1) + ring(150.6, 73.4, -12, .85) + ring(149.6, 76.8, -12, 1) +
        '</g>');
    }
  };

  ACCESSORIES.waist_sash = {
    hint: '腰封勒出腰线，长飘带随胯部律动甩出弧线，走路都带风。',
    art: function () {
      return wrap('', activeBase() +
        '<g class="lp-sash">' +
        '<path class="lp-flutter lp-fl-2" d="M140 66 C150 70 159 79 155 92 C152 102 158 110 154 121 C152 128 155 133 153 137 L145 137 C148 126 143 116 146 105 C150 92 143 82 133 74 Z" fill="#c23a63"/>' +
        '<path class="lp-flutter" d="M142 67 C158 66 170 74 166 88 C163 99 169 108 165 118 C162 124 166 131 163 137 L152 137 C156 126 153 116 156 104 C159 91 150 82 138 76 Z" fill="#a3264f"/>' +
        p('M116 58 Q130 62 144 58 L147 68 Q130 72 113 68 Z', '#a3264f') +
        ps('M116 58 Q130 62 144 58', '#ffd27a', 1.4) +
        ps('M113 68 Q130 72 147 68', '#ffd27a', 1.4) +
        '<path d="M131 67 C135 62 141 64 141 69 C141 74 135 76 131 73 Z" fill="#ffd27a"/>' +
        '</g>');
    }
  };

  /* ---------- 身材 (7 params x options) ---------- */

  var BODY_DEFAULTS = { build: 'balanced', arms: 'toned', bust: 'medium', waist: 'toned', hips: 'balanced', buttocks: 'toned', legs: 'balanced' };
  var BODY_BUILDS = {
    slim: { sh: 13.4, ws: 8.8, hp: 13.4, arm: 3.3, bustAdd: -1.0 },
    balanced: { sh: 15.6, ws: 10.4, hp: 15.4, arm: 3.8, bustAdd: 0 },
    toned: { sh: 17.2, ws: 9.8, hp: 15.2, arm: 4.2, bustAdd: 0.6 },
    curvy: { sh: 15.8, ws: 9.0, hp: 17.8, arm: 3.9, bustAdd: 2.0 }
  };
  var BODY_ARM_MUL = { slender: 0.78, toned: 1.0, full: 1.3, defined: 1.12 };
  var BODY_BUST = { petite: -2.4, medium: 0, full: 3.2, voluptuous: 5.8 };
  var BODY_WAIST = { slim: 0, toned: -0.4, narrow: -2.6, soft: 2.4 };
  var BODY_HIPS = { narrow: -3.2, balanced: 0, wide: 3.8, curvy: 6.2 };
  var BODY_LEGS = { petite: 0.88, balanced: 1.0, long: 1.12, very_long: 1.23 };

  var BODY_HINTS = {
    build: {
      slim: '整体骨架窄、四肢更细，身形轻盈纤细。',
      balanced: '肩、腰、胯比例均衡，自然协调的匀称身材。',
      toned: '肩背更宽、核心收紧，有力量感的紧致健美线条。',
      curvy: '胸胯更饱满、腰更细，S 曲线反差明显。'
    },
    arms: {
      slender: '手臂纤细修长，线条柔和。',
      toned: '手臂匀称紧致，不显粗也不单薄。',
      full: '手臂更圆润饱满，质感柔软。',
      defined: '上臂与肩部线条分明，有清晰的肌肉轮廓。'
    },
    bust: {
      petite: '胸部起伏小巧，上半身线条克制。',
      medium: '胸部比例自然适中，整体协调。',
      full: '胸部曲线明显更饱满，侧面起伏更强。',
      voluptuous: '胸部曲线非常突出，视觉重心明显上移。'
    },
    waist: {
      slim: '腰线收窄，腰身轮廓利落纤细。',
      toned: '腰部紧实，隐约可见腹线。',
      narrow: '腰围极细，与胯部形成强烈反差。',
      soft: '腰部线条柔和圆润，过渡更平缓。'
    },
    hips: {
      narrow: '胯部偏窄，下半身线条利落。',
      balanced: '胯部与肩宽比例协调自然。',
      wide: '胯部更宽，下盘更稳、曲线更明显。',
      curvy: '胯部曲线格外突出，腰臀比更强。'
    },
    buttocks: {
      petite: '臀部小巧紧实，背面线条干净。',
      toned: '臀部紧致上翘，侧面弧度轻微上扬。',
      round: '臀部饱满圆润，立体弧度更明显。'
    },
    legs: {
      petite: '腿部比例偏短，整体身形显得娇小。',
      balanced: '腿部长度与上半身匀称协调。',
      long: '腿部比例拉长，视觉重心上移。',
      very_long: '腿部占比非常高，接近九头身的超长比例。'
    }
  };

  var BODY_MODE_HINTS = {
    params: '7 项身材参数逐条写入提示词，可精细控制每个部位的比例。',
    match_ref: '提示词声明身材与参考图保持一致，下方参数不生效。'
  };

  function fp(n) {
    return Math.round(n * 10) / 10;
  }

  function hMeasure(y, half, color) {
    color = color || '#ffd166';
    return '<g class="lp-measure" stroke="' + color + '" fill="none" stroke-width="1.8" stroke-linecap="round">' +
      '<path d="M' + fp(130 - half) + ' ' + fp(y) + ' L' + fp(130 + half) + ' ' + fp(y) + '" stroke-dasharray="4 3"/>' +
      '<path d="M' + fp(130 - half) + ' ' + fp(y - 3.6) + ' L' + fp(130 - half) + ' ' + fp(y + 3.6) + ' M' + fp(130 + half) + ' ' + fp(y - 3.6) + ' L' + fp(130 + half) + ' ' + fp(y + 3.6) + '"/>' +
      '</g>';
  }

  function vMeasure(x, y1, y2, color) {
    color = color || '#ffd166';
    return '<g class="lp-measure" stroke="' + color + '" fill="none" stroke-width="1.8" stroke-linecap="round">' +
      '<path d="M' + fp(x) + ' ' + fp(y1) + ' L' + fp(x) + ' ' + fp(y2) + '" stroke-dasharray="4 3"/>' +
      '<path d="M' + fp(x - 3.6) + ' ' + fp(y1) + ' L' + fp(x + 3.6) + ' ' + fp(y1) + ' M' + fp(x - 3.6) + ' ' + fp(y2) + ' L' + fp(x + 3.6) + ' ' + fp(y2) + '"/>' +
      '</g>';
  }

  function bodyArt(param, option) {
    var pick = {};
    Object.keys(BODY_DEFAULTS).forEach(function (k) { pick[k] = BODY_DEFAULTS[k]; });
    pick[param] = option;

    var b = BODY_BUILDS[pick.build];
    var legLen = 56 * BODY_LEGS[pick.legs];
    var hipsY = 138 - legLen;
    var shoulderY = hipsY - 34;
    var bustY = hipsY - 24;
    var waistY = hipsY - 13;
    var crotchY = hipsY + 6;
    var cx = 130;
    var sh = b.sh;
    var ws = Math.max(6.8, b.ws + BODY_WAIST[pick.waist]);
    var hp = Math.max(9.5, b.hp + BODY_HIPS[pick.hips]);
    var bustHalf = Math.max(6, sh * 0.9 + b.bustAdd + BODY_BUST[pick.bust]);
    var armW = 6.6 * BODY_ARM_MUL[pick.arms] * (b.arm / 3.8);
    var armOuter = Math.max(sh, hp);
    var armL = 'M' + fp(cx - sh + 1.5) + ' ' + fp(shoulderY + 4) + ' Q' + fp(cx - armOuter - 6.5) + ' ' + fp(waistY - 1) + ' ' + fp(cx - armOuter - 3.5) + ' ' + fp(hipsY + 2);
    var armR = 'M' + fp(cx + sh - 1.5) + ' ' + fp(shoulderY + 4) + ' Q' + fp(cx + armOuter + 6.5) + ' ' + fp(waistY - 1) + ' ' + fp(cx + armOuter + 3.5) + ' ' + fp(hipsY + 2);

    var torso = 'M' + fp(cx - sh) + ' ' + fp(shoulderY + 1) +
      ' C' + fp(cx - sh - 1) + ' ' + fp(bustY - 6) + ' ' + fp(cx - bustHalf - 2) + ' ' + fp(bustY - 2) + ' ' + fp(cx - bustHalf) + ' ' + fp(bustY + 1) +
      ' C' + fp(cx - bustHalf + 1) + ' ' + fp(bustY + 6) + ' ' + fp(cx - ws - 1.5) + ' ' + fp(waistY - 4) + ' ' + fp(cx - ws) + ' ' + fp(waistY) +
      ' C' + fp(cx - ws - 0.5) + ' ' + fp(waistY + 3) + ' ' + fp(cx - hp + 0.5) + ' ' + fp(hipsY - 5) + ' ' + fp(cx - hp) + ' ' + fp(hipsY + 1) +
      ' C' + fp(cx - hp) + ' ' + fp(hipsY + 3.4) + ' ' + fp(cx - hp + 2) + ' ' + fp(crotchY - 0.6) + ' ' + fp(cx - hp * 0.55) + ' ' + fp(crotchY + 2) +
      ' L' + fp(cx - 1.5) + ' ' + fp(crotchY + 3) + ' L' + fp(cx) + ' ' + fp(crotchY + 2.4) +
      ' L' + fp(cx + 1.5) + ' ' + fp(crotchY + 3) + ' L' + fp(cx + hp * 0.55) + ' ' + fp(crotchY + 2) +
      ' C' + fp(cx + hp - 2) + ' ' + fp(crotchY - 0.6) + ' ' + fp(cx + hp) + ' ' + fp(hipsY + 3.4) + ' ' + fp(cx + hp) + ' ' + fp(hipsY + 1) +
      ' C' + fp(cx + hp - 0.5) + ' ' + fp(hipsY - 5) + ' ' + fp(cx + ws + 0.5) + ' ' + fp(waistY + 3) + ' ' + fp(cx + ws) + ' ' + fp(waistY) +
      ' C' + fp(cx + ws + 1.5) + ' ' + fp(waistY - 4) + ' ' + fp(cx + bustHalf - 1) + ' ' + fp(bustY + 6) + ' ' + fp(cx + bustHalf) + ' ' + fp(bustY + 1) +
      ' C' + fp(cx + bustHalf + 2) + ' ' + fp(bustY - 2) + ' ' + fp(cx + sh + 1) + ' ' + fp(bustY - 6) + ' ' + fp(cx + sh) + ' ' + fp(shoulderY + 1) +
      ' C' + fp(cx + sh - 1) + ' ' + fp(shoulderY - 2) + ' ' + fp(cx + 4) + ' ' + fp(shoulderY - 3) + ' ' + fp(cx) + ' ' + fp(shoulderY - 2) +
      ' C' + fp(cx - 4) + ' ' + fp(shoulderY - 3) + ' ' + fp(cx - sh + 1) + ' ' + fp(shoulderY - 2) + ' ' + fp(cx - sh) + ' ' + fp(shoulderY + 1) + ' Z';

    var kneeY = hipsY + legLen * 0.5;
    var ankleY = 137;
    var thighW = Math.max(7.4, hp * 0.7);
    var thighXL = cx - hp * 0.48;
    var kneeXL = cx - hp * 0.44;
    var ankleXL = cx - hp * 0.36;
    var headCy = shoulderY - 17;

    var skin = 'url(#lpBodyG)';
    var art = '<ellipse cx="130" cy="139.4" rx="36" ry="3.4" fill="rgba(0,0,0,.45)"/>';

    // arms behind torso
    art += ps(armL, skin, armW) + ps(armR, skin, armW);
    art += '<circle cx="' + fp(cx - armOuter - 3.5) + '" cy="' + fp(hipsY + 2) + '" r="' + fp(armW * 0.38) + '" fill="' + skin + '"/>';
    art += '<circle cx="' + fp(cx + armOuter + 3.5) + '" cy="' + fp(hipsY + 2) + '" r="' + fp(armW * 0.38) + '" fill="' + skin + '"/>';

    // legs
    art += ps('M' + fp(thighXL) + ' ' + fp(hipsY + 3) + ' L' + fp(kneeXL) + ' ' + fp(kneeY), skin, thighW);
    art += ps('M' + fp(cx * 2 - thighXL) + ' ' + fp(hipsY + 3) + ' L' + fp(cx * 2 - kneeXL) + ' ' + fp(kneeY), skin, thighW);
    art += ps('M' + fp(kneeXL) + ' ' + fp(kneeY) + ' L' + fp(ankleXL) + ' ' + fp(ankleY), skin, 5.6);
    art += ps('M' + fp(cx * 2 - kneeXL) + ' ' + fp(kneeY) + ' L' + fp(cx * 2 - ankleXL) + ' ' + fp(ankleY), skin, 5.6);
    art += '<ellipse cx="' + fp(ankleXL - 2.4) + '" cy="137.4" rx="5.2" ry="2.3" fill="' + skin + '"/>';
    art += '<ellipse cx="' + fp(cx * 2 - ankleXL + 2.4) + '" cy="137.4" rx="5.2" ry="2.3" fill="' + skin + '"/>';

    // neck, torso, head, hair
    art += '<rect x="125.5" y="' + fp(headCy + 7) + '" width="9" height="12" rx="3" fill="' + skin + '"/>';
    art += p(torso, skin);
    art += ps(torso, 'rgba(255,255,255,.22)', 0.9);
    art += '<ellipse cx="130" cy="' + fp(headCy) + '" rx="8.6" ry="9.8" fill="' + skin + '"/>';
    art += p('M' + fp(cx - 8.5) + ' ' + fp(headCy + 1) + ' C' + fp(cx - 9.4) + ' ' + fp(headCy - 10.6) + ' ' + fp(cx + 9.4) + ' ' + fp(headCy - 10.6) + ' ' + fp(cx + 8.5) + ' ' + fp(headCy + 1) + ' C' + fp(cx + 6) + ' ' + fp(headCy - 5.4) + ' ' + fp(cx - 6) + ' ' + fp(headCy - 5.4) + ' ' + fp(cx - 8.5) + ' ' + fp(headCy + 1) + ' Z', '#241a2b');
    art += '<circle cx="130" cy="' + fp(headCy - 10.4) + '" r="3.7" fill="#241a2b"/>';
    art += '<circle cx="' + fp(cx - 3.2) + '" cy="' + fp(headCy + 0.6) + '" r="0.8" fill="#5a3c3a"/><circle cx="' + fp(cx + 3.2) + '" cy="' + fp(headCy + 0.6) + '" r="0.8" fill="#5a3c3a"/>';
    art += p('M' + fp(cx - 2.4) + ' ' + fp(headCy + 4.6) + ' Q' + fp(cx) + ' ' + fp(headCy + 6) + ' ' + fp(cx + 2.4) + ' ' + fp(headCy + 4.6) + ' Q' + fp(cx) + ' ' + fp(headCy + 7) + ' ' + fp(cx - 2.4) + ' ' + fp(headCy + 4.6) + ' Z', '#c2707a');

    // param highlight
    if (param === 'build') {
      art += '<path class="lp-measure" d="' + torso + '" fill="none" stroke="#ffd166" stroke-width="1.6" stroke-dasharray="4 3"/>';
    } else if (param === 'arms') {
      art += ps(armL, '#ffd166', Math.max(1.6, armW * 0.26), 'class="lp-measure" stroke-dasharray="3.4 3" opacity=".95"') +
        ps(armR, '#ffd166', Math.max(1.6, armW * 0.26), 'class="lp-measure" stroke-dasharray="3.4 3" opacity=".95"');
    } else if (param === 'bust') {
      var bx = cx - bustHalf - 4;
      art += '<g class="lp-measure" fill="none" stroke="#ffd166" stroke-width="2" stroke-linecap="round">' +
        '<path d="M' + fp(bx) + ' ' + fp(bustY - 4) + ' Q' + fp(bx - 5.5) + ' ' + fp(bustY + 2.4) + ' ' + fp(bx) + ' ' + fp(bustY + 8.8) + '"/>' +
        '<path d="M' + fp(cx * 2 - bx) + ' ' + fp(bustY - 4) + ' Q' + fp(cx * 2 - bx + 5.5) + ' ' + fp(bustY + 2.4) + ' ' + fp(cx * 2 - bx) + ' ' + fp(bustY + 8.8) + '"/>' +
        '</g>';
    } else if (param === 'waist') {
      art += hMeasure(waistY, ws + 12);
    } else if (param === 'hips') {
      art += hMeasure(hipsY + 2, hp + 12);
    } else if (param === 'buttocks') {
      art += '<ellipse class="lp-measure-glow" cx="130" cy="' + fp(hipsY + 2) + '" rx="' + fp(hp * 0.74) + '" ry="10" fill="rgba(255,209,102,.2)"/>' +
        '<g class="lp-measure" fill="none" stroke="#ffd166" stroke-width="2" stroke-linecap="round">' +
        '<path d="M' + fp(cx - hp - 4) + ' ' + fp(hipsY - 3) + ' Q' + fp(cx - hp - 9) + ' ' + fp(hipsY + 3) + ' ' + fp(cx - hp - 4) + ' ' + fp(hipsY + 9) + '"/>' +
        '<path d="M' + fp(cx + hp + 4) + ' ' + fp(hipsY - 3) + ' Q' + fp(cx + hp + 9) + ' ' + fp(hipsY + 3) + ' ' + fp(cx + hp + 4) + ' ' + fp(hipsY + 9) + '"/>' +
        '</g>';
    } else if (param === 'legs') {
      art += vMeasure(cx - hp - 8, hipsY + 4, ankleY) +
        ps('M' + fp(kneeXL) + ' ' + fp(hipsY + 4) + ' L' + fp(kneeXL) + ' ' + fp(kneeY), '#ffd166', 1.4, 'class="lp-measure" stroke-dasharray="3 3" opacity=".85"');
    }

    var defs = '<linearGradient id="lpBodyG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f8dccf"/><stop offset="1" stop-color="#dca898"/></linearGradient>';
    return wrap(defs, art);
  }

  function bodyModeArt(mode) {
    if (mode === 'params') {
      var rows = '';
      for (var i = 0; i < 7; i++) {
        var y = 24 + i * 14.6;
        var a = 80 + ((i * 37) % 54);
        var dx = 8 + ((i * 7) % 20);
        rows += '<g>' +
          '<line x1="26" y1="' + fp(y) + '" x2="48" y2="' + fp(y) + '" stroke="rgba(255,255,255,.34)" stroke-width="3" stroke-linecap="round"/>' +
          '<line x1="62" y1="' + fp(y) + '" x2="234" y2="' + fp(y) + '" stroke="rgba(255,255,255,.14)" stroke-width="4" stroke-linecap="round"/>' +
          '<line x1="62" y1="' + fp(y) + '" x2="' + a + '" y2="' + fp(y) + '" stroke="url(#lpAccentG)" stroke-width="4" stroke-linecap="round"/>' +
          '<circle class="lp-knob" cx="' + a + '" cy="' + fp(y) + '" r="5.4" fill="#fff" stroke="#ff7aa8" stroke-width="1.6" style="--dx:' + dx + 'px;animation-delay:-' + (i * 0.42).toFixed(2) + 's"/>' +
          '</g>';
      }
      return wrap(
        '<linearGradient id="lpAccentG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ff5d8f"/><stop offset="1" stop-color="#ffb35c"/></linearGradient>',
        rows + '<text x="26" y="132" font-size="9" fill="rgba(255,255,255,.5)" font-family="Arial,sans-serif">7 PARAMS</text>'
      );
    }
    // match_ref
    function frame(x, stroke, sil) {
      return '<rect x="' + x + '" y="22" width="82" height="100" rx="12" fill="rgba(18,36,52,.62)" stroke="' + stroke + '" stroke-width="1.6"/>' +
        '<circle cx="' + (x + 41) + '" cy="52" r="10" fill="' + sil + '" opacity=".9"/>' +
        '<path d="M' + (x + 25) + ' 110 C' + (x + 27) + ' 90 ' + (x + 32) + ' 76 ' + (x + 41) + ' 74 C' + (x + 50) + ' 76 ' + (x + 55) + ' 90 ' + (x + 57) + ' 110 Z" fill="' + sil + '" opacity=".78"/>' +
        '<path d="M' + (x + 10) + ' 32 L' + (x + 10) + ' 26 L' + (x + 16) + ' 26 M' + (x + 66) + ' 26 L' + (x + 72) + ' 26 L' + (x + 72) + ' 32 M' + (x + 10) + ' 112 L' + (x + 10) + ' 118 L' + (x + 16) + ' 118 M' + (x + 66) + ' 118 L' + (x + 72) + ' 118 L' + (x + 72) + ' 112" fill="none" stroke="' + stroke + '" stroke-width="1.4" opacity=".7"/>';
    }
    return wrap(
      '<linearGradient id="lpRefG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8fbff"/><stop offset="1" stop-color="#7fb9d4"/></linearGradient>',
      '<g class="lp-ref-l">' + frame(30, '#8fd6ff', 'url(#lpRefG)') + '</g>' +
      '<g class="lp-ref-r">' + frame(148, '#6fe0a4', 'url(#lpRefG)') + '</g>' +
      '<path class="lp-link" d="M116 72 L144 72" fill="none" stroke="#8fd6ff" stroke-width="2" stroke-dasharray="4 4" stroke-linecap="round"/>' +
      '<path d="M139 67 L145 72 L139 77" fill="none" stroke="#8fd6ff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<clipPath id="lpScanClip"><rect x="148" y="22" width="82" height="100" rx="12"/></clipPath>' +
      '<g clip-path="url(#lpScanClip)"><rect class="lp-scan" x="148" y="24" width="82" height="3" fill="#6fe0a4" opacity=".85"/></g>' +
      '<g class="lp-check"><circle cx="220" cy="30" r="10" fill="#6fe0a4"/><path d="M215.4 30 L218.6 33.4 L224.8 26.6" fill="none" stroke="#0e2a1e" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></g>'
    );
  }

  /* ---------- assembly ---------- */

  var CARD_GROUPS = {
    outfit: { dataKey: 'outfits', tag: '服装预览', table: OUTFITS },
    fabric: { dataKey: 'fabrics', tag: '面料预览', table: FABRICS },
    hair: { dataKey: 'hairstyles', tag: '发型预览', table: HAIRS },
    makeup: { dataKey: 'makeups', tag: '妆容预览', table: MAKEUPS },
    accessory: { dataKey: 'accessories', tag: '配饰预览', table: ACCESSORIES }
  };

  var GRID_GROUP = {
    outfitGrid: 'outfit',
    fabricGrid: 'fabric',
    hairGrid: 'hair',
    makeupGrid: 'makeup',
    accessoryGrid: 'accessory'
  };

  function cardList(group) {
    return (global.HOT_DANCE_DATA && global.HOT_DANCE_DATA[CARD_GROUPS[group].dataKey]) || [];
  }

  function dataItem(group, id) {
    var list = cardList(group);
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  function bodyParam(paramId) {
    var list = (global.HOT_DANCE_DATA && global.HOT_DANCE_DATA.bodyParams) || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === paramId) return list[i];
    return null;
  }

  function resolve(key) {
    var parts = String(key || '').split(':');
    if (parts[0] === 'body' && parts.length === 3) {
      var param = bodyParam(parts[1]);
      if (!param) return null;
      var option = null;
      (param.options || []).forEach(function (o) { if (o.id === parts[2]) option = o; });
      if (!option) return null;
      var hints = BODY_HINTS[param.id];
      if (!hints || !hints[option.id]) return null;
      return {
        group: 'body',
        scene: 'body-' + param.id + '-' + option.id,
        tag: '身材预览',
        name: param.name + ' · ' + option.name,
        nameEn: param.nameEn || '',
        hint: hints[option.id],
        art: bodyArt(param.id, option.id),
        chips: null
      };
    }
    if (parts[0] === 'bodyMode' && parts.length === 2) {
      if (!BODY_MODE_HINTS[parts[1]]) return null;
      return {
        group: 'bodyMode',
        scene: 'bodyMode-' + parts[1],
        tag: '身材模式',
        name: parts[1] === 'params' ? '参数配置' : '与参考图一致',
        nameEn: parts[1] === 'params' ? 'Body parameters' : 'Match reference body',
        hint: BODY_MODE_HINTS[parts[1]],
        art: bodyModeArt(parts[1]),
        chips: null
      };
    }
    var group = parts[0];
    var id = parts.slice(1).join(':');
    var g = CARD_GROUPS[group];
    if (!g || !g.table[id]) return null;
    var item = dataItem(group, id);
    if (!item) return null;
    var cardArt = g.table[id].art();
    if (group === 'outfit') cardArt = figureBase() + cardArt;
    return {
      group: group,
      scene: group + '-' + id.replace(/[^a-z0-9_]+/gi, '-'),
      tag: g.tag,
      name: item.name,
      nameEn: item.nameEn || '',
      hint: g.table[id].hint,
      art: cardArt,
      chips: g.table[id].chips || null
    };
  }

  function build(key) {
    var info = resolve(key);
    if (!info) return '';
    var chips = info.chips && info.chips.length
      ? '<span class="lp-chips">' + info.chips.map(function (c) {
        return '<i style="background:' + esc(c) + '"></i>';
      }).join('') + '</span>'
      : '';
    var realSrc = 'assets/previews/look/' + info.scene + '.jpg';
    return '<div class="lp-real">' +
        '<img src="' + esc(realSrc) + '" alt="" draggable="false" decoding="async">' +
      '</div>' +
      '<div class="lp-meta">' +
      '<div class="lp-stage lp-' + info.group + '" data-scene="' + esc(info.scene) + '">' +
        '<div class="lp-scene">' +
          '<div class="lp-bg lp-bg-' + info.group + '"></div>' +
          '<div class="lp-floor"></div>' +
          '<svg class="lp-art" viewBox="0 0 260 146" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' + info.art + '</svg>' +
        '</div>' +
        '<span class="lp-tag">' + esc(info.tag) + '</span>' +
        chips +
      '</div>' +
      '<div class="lp-caption">' +
        '<strong>' + esc(info.name) + '</strong><span class="lp-en">' + esc(info.nameEn) + '</span>' +
        '<em>' + esc(info.hint) + '</em>' +
      '</div>' +
      '</div>';
  }

  /* A missing reference photo (404 / file://) falls the popover back to the
   * schematic-only layout instead of showing a broken image box. */
  function wireReal(el) {
    var img = el.querySelector('.lp-real img');
    if (!img) return;
    function drop() {
      var real = img.parentNode;
      if (real && real.parentNode) real.parentNode.removeChild(real);
      if (el.classList) el.classList.add('no-real');
    }
    img.addEventListener('error', drop);
    if (img.complete && img.naturalWidth === 0) drop();
  }

  function allKeys() {
    var out = [];
    Object.keys(CARD_GROUPS).forEach(function (group) {
      Object.keys(CARD_GROUPS[group].table).forEach(function (id) { out.push(group + ':' + id); });
    });
    var body = (global.HOT_DANCE_DATA && global.HOT_DANCE_DATA.bodyParams) || [];
    body.forEach(function (param) {
      (param.options || []).forEach(function (option) { out.push('body:' + param.id + ':' + option.id); });
    });
    Object.keys(BODY_MODE_HINTS).forEach(function (mode) { out.push('bodyMode:' + mode); });
    return out;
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
  var pointerMoved = 0;

  function ensurePop() {
    if (pop) return pop;
    pop = document.createElement('div');
    pop.id = 'lookPreviewPop';
    pop.className = 'look-preview-pop';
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

  function scheduleShow(anchor, key, root, finder, delay) {
    if (!resolve(key)) { scheduleHide(0); return; }
    clearTimeout(hideTimer);
    clearTimeout(showTimer);
    showTimer = setTimeout(function () {
      showTimer = 0;
      // The grids / pill rows re-render on sync, which can detach the hovered
      // node before the delay elapses; fall back to the fresh node.
      var fresh = anchor;
      if (!fresh || !fresh.isConnected) fresh = root && finder ? finder(root) : null;
      if (fresh) open(fresh, key, root, finder);
    }, delay == null ? SHOW_DELAY : delay);
  }

  function open(anchor, key, root, finder) {
    if (!anchor || !anchor.isConnected) return;
    if (!resolve(key)) { hide(); return; }
    if (currentKey === key && lastAnchor === anchor && pop && pop.classList.contains('is-open')) return;
    var el = ensurePop();
    el.classList.remove('no-real');
    el.innerHTML = build(key);
    wireReal(el);
    el.setAttribute('data-preview', key);
    el.setAttribute('aria-hidden', 'false');
    el.classList.remove('is-open');
    place(el, anchor);
    el.classList.add('is-open');
    currentKey = key;
    lastAnchor = anchor;
    anchorMeta = { root: root || null, finder: finder || null, pv: pointerMoved };
    bindGlobal();
    if (watchTimer) clearInterval(watchTimer);
    // Follow a re-rendered anchor, and close when the pointer has left (unless
    // another card already has its own pending show timer).
    watchTimer = setInterval(function () {
      if (!lastAnchor || !anchorMeta) return;
      if (!lastAnchor.isConnected) {
        var fresh = anchorMeta.root && anchorMeta.finder ? anchorMeta.finder(anchorMeta.root) : null;
        if (!fresh) { hide(); return; }
        lastAnchor = fresh;
        if (pop) place(pop, fresh);
        return;
      }
      if (pointer.x >= 0 && !showTimer && pointerMoved !== anchorMeta.pv) {
        var r = lastAnchor.getBoundingClientRect();
        var inside = pointer.x >= r.left && pointer.x <= r.right &&
          pointer.y >= r.top && pointer.y <= r.bottom;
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
      pointerMoved++;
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

  function cardFinder(group, id) {
    return function (grid) {
      return grid.querySelector('.choice-card[data-id="' + id + '"]');
    };
  }

  /* Step 03 cards: 服装 / 面料 / 发型 / 妆容 / 配饰 grids. "自定义" and
   * "与参考图一致" are not in the preview tables so they are skipped. */
  function attachGrid(grid) {
    if (!grid || grid.__lpBound || !hoverCapable()) return;
    var group = GRID_GROUP[grid.id];
    if (!group) return;
    grid.__lpBound = true;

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
      var key = group + ':' + id;
      if (!resolve(key)) return;
      scheduleShow(card, key, grid, cardFinder(group, id), SHOW_DELAY);
    });

    grid.addEventListener('mouseout', function (event) {
      var card = cardOf(event.target);
      if (!card) return;
      var to = event.relatedTarget;
      if (to && card.contains(to)) return;
      if (resolve(group + ':' + idOf(card))) scheduleHide(HIDE_DELAY);
    });

    grid.addEventListener('focusin', function (event) {
      var card = cardOf(event.target);
      if (!card || card.disabled) return;
      var id = idOf(card);
      var key = group + ':' + id;
      if (resolve(key)) scheduleShow(card, key, grid, cardFinder(group, id), SHOW_DELAY);
    });

    grid.addEventListener('focusout', function (event) {
      if (cardOf(event.target)) scheduleHide(HIDE_DELAY);
    });

    grid.addEventListener('click', function () { scheduleHide(0); });
  }

  /* 身材: pill rows inside #bodyParams ("body") and #bodyModeRow ("bodyMode"). */
  function attachPills(root, kind) {
    if (!root || root.__lpBound || !hoverCapable()) return;
    root.__lpBound = true;

    function pillOf(target) {
      if (!target || !target.closest) return null;
      return kind === 'body' ? target.closest('[data-body-param]') : target.closest('[data-body-mode]');
    }
    function keyOf(pill) {
      if (kind === 'body') {
        return 'body:' + pill.getAttribute('data-body-param') + ':' + pill.getAttribute('data-body-option');
      }
      return 'bodyMode:' + pill.getAttribute('data-body-mode');
    }
    function finder(key) {
      var parts = key.split(':');
      return function (host) {
        if (kind === 'body') {
          return host.querySelector('[data-body-param="' + parts[1] + '"][data-body-option="' + parts[2] + '"]');
        }
        return host.querySelector('[data-body-mode="' + parts[1] + '"]');
      };
    }

    root.addEventListener('mouseover', function (event) {
      var pill = pillOf(event.target);
      if (!pill || !root.contains(pill)) return;
      var key = keyOf(pill);
      if (!resolve(key)) return;
      scheduleShow(pill, key, root, finder(key), SHOW_DELAY);
    });

    root.addEventListener('mouseout', function (event) {
      var pill = pillOf(event.target);
      if (!pill) return;
      var to = event.relatedTarget;
      if (to && pill.contains(to)) return;
      if (resolve(keyOf(pill))) scheduleHide(HIDE_DELAY);
    });

    root.addEventListener('focusin', function (event) {
      var pill = pillOf(event.target);
      if (!pill) return;
      var key = keyOf(pill);
      if (resolve(key)) scheduleShow(pill, key, root, finder(key), SHOW_DELAY);
    });

    root.addEventListener('focusout', function (event) {
      if (pillOf(event.target)) scheduleHide(HIDE_DELAY);
    });

    root.addEventListener('click', function () { scheduleHide(0); });
  }

  global.LookPreview = {
    GROUPS: CARD_GROUPS,
    GRID_GROUP: GRID_GROUP,
    TABLES: { outfit: OUTFITS, fabric: FABRICS, hair: HAIRS, makeup: MAKEUPS, accessory: ACCESSORIES },
    BODY_HINTS: BODY_HINTS,
    BODY_MODE_HINTS: BODY_MODE_HINTS,
    SHOW_DELAY: SHOW_DELAY,
    HIDE_DELAY: HIDE_DELAY,
    attachGrid: attachGrid,
    attachPills: attachPills,
    resolve: resolve,
    build: build,
    keys: allKeys,
    open: open,
    hide: hide
  };
})(typeof window !== 'undefined' ? window : this);
