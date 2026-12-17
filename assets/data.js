/* MiniMax H3 Hot Dance Storyboard Studio - option libraries
 * H3 only. Storyboard structure follows public MiniMax H3 prompt guides:
 * shot table first, then H3 fields (timeline / soundscape / music).
 * Dependency-free so the app runs from file:// or a local server.
 */

const HOT_DANCE_DATA = {
  meta: {
    title: 'MiniMax H3 热舞分镜工坊',
    version: '2.0.0',
    model: 'MiniMax H3',
    adultNote: '只生成成年女性的热辣舞蹈画面提示词。',
    sourceNote: '分镜与提示词结构参考公开 MiniMax H3 指南与社区实践。'
  },

  kinds: [
    {
      id: 'video',
      name: '视频',
      en: 'Video',
      desc: 'MiniMax H3 视频生成：多分镜时间线、镜头语言与原生音效。',
      icon: '▶'
    }
  ],

  platforms: [
    {
      id: 'h3',
      name: 'MiniMax H3',
      kind: 'video',
      recommendedLang: 'en',
      durations: [5, 8, 10, 15],
      aspects: ['9:16', '16:9', '1:1'],
      audio: true,
      refModes: ['none', 'first_frame', 'last_frame', 'first_and_last', 'character', 'multi_ref'],
      writer: 'h3',
      desc: '只服务 MiniMax H3：T2VA / I2VA / L2VA / FL2VA / Ref2VA。',
      note: 'H3 没有独立负面提示词字段，一致性约束写成正向句。'
    }
  ],

  /* 分镜模板：每个镜头给景别、机位、站位、运镜与转场默认值。 */
  storyboardTemplates: [
    {
      id: 'establish_action_close',
      name: '建立 → 推进 → 特写',
      nameEn: 'Establish / action / close-up',
      desc: '经典三段式：全景交代环境，中景推进动作，特写收在眼神。',
      badge: '经典三段',
      shots: [
        { role: '建立镜头', framing: 'full', cameraId: 'static', position: 'center', transition: 'cut', focus: '交代环境、人物站位与全身轮廓', handoff: '她站稳在画面中央，面朝斜前方' },
        { role: '动作推进', framing: 'knee', cameraId: 'slow_push', position: 'center', transition: 'cut', focus: '突出腰胯与肩颈的律动', handoff: '动作完成后重心落回双脚' },
        { role: '情绪特写', framing: 'close', cameraId: 'static', position: 'center', transition: 'cut', focus: '眼神直视镜头，发丝掠过肩头', handoff: '表情停在清晰的最终状态' }
      ]
    },
    {
      id: 'four_beat',
      name: '四拍递进',
      nameEn: 'Four-beat progression',
      desc: '全身 → 膝上 → 半身 → 特写，每拍一个动作重点。',
      badge: '四拍',
      shots: [
        { role: '建立镜头', framing: 'full', cameraId: 'static', position: 'enter_left', transition: 'cut', focus: '人物入画并交代空间', handoff: '她已进入画面并站定' },
        { role: '动作推进', framing: 'knee', cameraId: 'slow_truck', position: 'center', transition: 'cut', focus: '腰胯律动与脚步配合', handoff: '重心从右脚移到左脚' },
        { role: '张力升级', framing: 'waist', cameraId: 'arc', position: 'center', transition: 'cut', focus: '肩颈与手臂线条', handoff: '她转向镜头方向' },
        { role: '定格收尾', framing: 'close', cameraId: 'slow_push', position: 'center', transition: 'cut', focus: '眼神与唇角收住最后一拍', handoff: '停在 ending pose' }
      ]
    },
    {
      id: 'detail_reaction',
      name: '细节 → 反应',
      nameEn: 'Detail / reaction',
      desc: '先给服装或发丝特写，再回到中景，最后落在面部反应。',
      badge: '细节优先',
      shots: [
        { role: '建立镜头', framing: 'full', cameraId: 'static', position: 'center', transition: 'cut', focus: '交代完整造型与场景', handoff: '她站在原地，面向镜头' },
        { role: '细节特写', framing: 'close', cameraId: 'slow_push', position: 'center', transition: 'cut', focus: '服装细节、手指与发丝', handoff: '手指停在服装边缘' },
        { role: '动作展开', framing: 'knee', cameraId: 'arc', position: 'center', transition: 'cut', focus: '从细节回到完整身体律动', handoff: '她完成半圈转身' },
        { role: '反应收尾', framing: 'close', cameraId: 'static', position: 'center', transition: 'match', focus: '眼神与嘴角的变化', handoff: '眼神保持到镜头结束' }
      ]
    },
    {
      id: 'quick_cut',
      name: '卡点快切',
      nameEn: 'Beat-synced cuts',
      desc: '五个角度快速切换；每次切镜都换主体、空间或视点。',
      badge: '快切',
      shots: [
        { role: '大远景建立', framing: 'full', cameraId: 'static', position: 'center', transition: 'cut', focus: '环境全貌与人物位置', handoff: '她在场景中的位置已明确' },
        { role: '低角度', framing: 'full', cameraId: 'tilt_up', position: 'center', transition: 'cut', focus: '低机位强调气场', handoff: '她向上抬臂' },
        { role: '手部细节', framing: 'close', cameraId: 'slow_push', position: 'center', transition: 'cut', focus: '手指与服装材质', handoff: '手部动作收住' },
        { role: '侧向跟拍', framing: 'knee', cameraId: 'slow_truck', position: 'right', transition: 'cut', focus: '横向移动的节奏感', handoff: '她回到画面右侧' },
        { role: '面部定格', framing: 'close', cameraId: 'static', position: 'center', transition: 'match', focus: '眼神落在镜头上', handoff: '停在最终表情' }
      ]
    },
    {
      id: 'one_take',
      name: '一镜到底',
      nameEn: 'One continuous take',
      desc: '不分切：用一条运镜路径贯穿全程，揭示空间与情绪。',
      badge: '长镜头',
      single: true,
      shots: [
        { role: '连续长镜头', framing: 'full', cameraId: 'arc', position: 'center', transition: 'flow', focus: '镜头绕行中逐步收近，环境随路径揭示', handoff: '镜头停在清晰的人物特写构图' }
      ]
    }
  ],

  shotTransitions: [
    { id: 'cut', name: '硬切', nameEn: 'Cut', phraseZh: '切到', phraseEn: 'the camera cuts to', desc: '只在主体、空间或状态变化时切。' },
    { id: 'match', name: '姿态连贯', nameEn: 'Match cut', phraseZh: '以相同姿态自然接到', phraseEn: 'the shot flows into', desc: '用相似姿态或视线衔接，减少跳切感。' },
    { id: 'flow', name: '连续运镜', nameEn: 'Continuous move', phraseZh: '镜头连续运动接到', phraseEn: 'the camera continues moving into', desc: '不硬切，用一次运镜带到下一画面。' }
  ],

  screenPositions: [
    { id: 'center', name: '画面中央', nameEn: 'Center frame', phraseZh: '人物位于画面中央', phraseEn: 'the woman is centered in frame' },
    { id: 'left', name: '画面左侧', nameEn: 'Frame left', phraseZh: '人物位于画面左侧', phraseEn: 'the woman is at frame left' },
    { id: 'right', name: '画面右侧', nameEn: 'Frame right', phraseZh: '人物位于画面右侧', phraseEn: 'the woman is at frame right' },
    { id: 'enter_left', name: '左侧入画', nameEn: 'Enters frame left', phraseZh: '她从画面左侧入画', phraseEn: 'she enters from frame left' },
    { id: 'enter_right', name: '右侧入画', nameEn: 'Enters frame right', phraseZh: '她从画面右侧入画', phraseEn: 'she enters from frame right' }
  ],

  framings: [
    {
      id: 'full',
      rank: 4,
      name: '全身',
      nameEn: 'full-body',
      desc: '脚和地面都入镜，适合步法、转身和高抬腿。',
      phraseZh: '全身构图，双脚和地面都入镜',
      phraseEn: 'full-body framing with both feet and the floor visible',
      color: '#46324e'
    },
    {
      id: 'knee',
      rank: 3,
      name: '膝上',
      nameEn: 'medium-full',
      desc: '膝盖以上入镜，适合律动、腰胯和手臂。',
      phraseZh: '膝上中全景，膝盖以上入镜',
      phraseEn: 'medium-full shot, knees up',
      color: '#3c2c51'
    },
    {
      id: 'waist',
      rank: 2,
      name: '半身',
      nameEn: 'waist-up',
      desc: '腰部以上入镜；不要写脚步。',
      phraseZh: '半身构图，腰部以上入镜',
      phraseEn: 'medium shot, from the waist up',
      color: '#54304f'
    },
    {
      id: 'close',
      rank: 1,
      name: '特写',
      nameEn: 'close-up',
      desc: '脸与肩入镜；只写眼神、发丝与肩颈。',
      phraseZh: '特写，面部和肩部入镜',
      phraseEn: 'close-up, face and shoulders',
      color: '#61334c'
    }
  ],

  refModes: [
    {
      id: 'none',
      name: '无参考图',
      nameEn: 'No reference',
      desc: '纯文字生成。',
      forKinds: ['video', 'image']
    },
    {
      id: 'first_frame',
      name: '参考图作首帧',
      nameEn: 'First frame',
      desc: '作为视频开头（I2VA）；人物、造型、场景与构图从参考图继承。',
      forKinds: ['video']
    },
    {
      id: 'last_frame',
      name: '参考图作尾帧',
      nameEn: 'Last frame',
      desc: '单张图固定在结尾（L2VA）；视频从合理的前序状态向它收敛。',
      forKinds: ['video']
    },
    {
      id: 'first_and_last',
      name: '参考图作首尾帧',
      nameEn: 'First and last frame',
      desc: '两张图分别固定开头和结尾（FL2VA）；中间动作由动作链补全。',
      forKinds: ['video']
    },
    {
      id: 'character',
      name: '参考图作角色参考',
      nameEn: 'Character reference',
      desc: '保留五官与身材比例；服装、场景、姿势可重新设计。',
      forKinds: ['video']
    },
    {
      id: 'multi_ref',
      name: '多参考图',
      nameEn: 'Multiple references',
      desc: '多张图分别提供人物、服装、场景或风格参考（H3 Ref2VA）。',
      forKinds: ['video']
    }
  ],

  multiRefRoles: [
    {
      id: 'person',
      name: '人物',
      nameEn: 'Person',
      desc: '脸与身材比例参考；发型和妆容仍按造型选择。'
    },
    {
      id: 'outfit',
      name: '服装',
      nameEn: 'Outfit',
      desc: '服装剪裁、颜色、材质与细节参考。'
    },
    {
      id: 'scene',
      name: '场景',
      nameEn: 'Scene',
      desc: '环境、陈设与氛围参考；灯光和色调仍按舞台选择。'
    },
    {
      id: 'style',
      name: '风格 / 光影',
      nameEn: 'Style / lighting',
      desc: '整体视觉风格弱参考，不强制复刻。'
    }
  ],

  refPostures: [
    {
      id: 'standing',
      name: '站姿',
      nameEn: 'Standing',
      desc: '参考图中的人物站着。'
    },
    {
      id: 'seated',
      name: '坐姿',
      nameEn: 'Seated',
      desc: '参考图中的人物坐着；只安排坐姿可做的动作。'
    },
    {
      id: 'unknown',
      name: '看不清 / 不确定',
      nameEn: 'Unknown',
      desc: '保守处理：禁用必须坐在椅子上的动作。'
    }
  ],

  genres: [
    {
      id: 'douyin',
      name: '抖音卡点',
      nameEn: 'Douyin beat dance',
      desc: '短促、重拍清楚、点步和顶胯。',
      bpm: 120,
      musicZh: 'Future House 鼓点',
      musicEn: 'Future House beat',
      heatHint: 1,
      moves: ['step_touch', 'hip_pop', 'arm_wave', 'hair_flip', 'point_camera'],
      color: '#ff5b7f'
    },
    {
      id: 'kpop',
      name: 'K-pop 女团',
      nameEn: 'K-pop group choreography',
      desc: '侧步、肩部 pop、指镜头和干净收势。',
      bpm: 120,
      musicZh: 'K-pop 电子舞曲',
      musicEn: 'K-pop electronic dance track',
      heatHint: 2,
      moves: ['side_step', 'shoulder_pop', 'hip_pop', 'point_camera', 'quarter_turn'],
      color: '#c06bff'
    },
    {
      id: 'jazz',
      name: '爵士',
      nameEn: 'Jazz dance',
      desc: '长线条、胯部画圈、身体波浪和停顿。',
      bpm: 100,
      musicZh: '慵懒爵士律动',
      musicEn: 'sultry jazz groove',
      heatHint: 2,
      moves: ['hip_circle', 'body_wave', 'hand_hair', 'cross_step', 'quarter_turn'],
      color: '#d8a64a'
    },
    {
      id: 'girlgroup_stage',
      name: '女团舞台',
      nameEn: 'K-pop stage performance',
      desc: '舞台感、对称动作、回眸和 ending pose。',
      bpm: 125,
      musicZh: '舞台电子舞曲',
      musicEn: 'stage dance-pop track',
      heatHint: 2,
      moves: ['side_step', 'shoulder_pop', 'arm_wave', 'hip_pop', 'quarter_turn'],
      color: '#ff3d81'
    },
    {
      id: 'slow_cool',
      name: '御姐慢舞',
      nameEn: 'Slow, cool dance',
      desc: '慢、稳、少动作，靠重心和眼神压场。',
      bpm: 85,
      musicZh: '慢速电子律动',
      musicEn: 'slow-burn electronic groove',
      heatHint: 3,
      moves: ['hip_shift', 'hand_hair', 'body_wave', 'step_forward', 'chin_lift'],
      color: '#9a4d5e'
    },
    {
      id: 'chair',
      name: '椅子舞',
      nameEn: 'Chair dance',
      desc: '坐姿、交叠双腿、肩部律动和椅背互动。',
      bpm: 90,
      musicZh: '慢速 R&B',
      musicEn: 'slow R&B groove',
      heatHint: 3,
      moves: ['leg_cross', 'shoulder_roll', 'hand_chair', 'lean_back', 'change_legs'],
      color: '#7f3652'
    },
    {
      id: 'street',
      name: '街头 hip-hop',
      nameEn: 'Street hip-hop',
      desc: '屈膝律动、肩部 pop、低重心和滑步。',
      bpm: 110,
      musicZh: '嘻哈鼓点',
      musicEn: 'hip-hop beat',
      heatHint: 1,
      moves: ['bounce', 'shoulder_pop', 'side_step', 'chest_pop', 'quarter_turn'],
      color: '#6d8a72'
    },
    {
      id: 'fitness',
      name: '健身律动',
      nameEn: 'Fitness groove',
      desc: '有力、干净，适合运动套装和镜前。',
      bpm: 115,
      musicZh: '上扬舞曲',
      musicEn: 'upbeat dance-pop track',
      heatHint: 1,
      moves: ['bounce', 'hip_pop', 'arm_wave', 'step_touch', 'low_squat'],
      color: '#4f8e9f'
    }
  ],

  heatLevels: [
    {
      id: 1,
      name: '甜辣',
      nameEn: 'Playful',
      desc: '俏皮、有活力。轻跳、点步、眨眼和甜笑。',
      toneZh: '甜辣俏皮',
      toneEn: 'playful and sweet',
      expression: 'playful_smile',
      color: '#ff7a9c'
    },
    {
      id: 2,
      name: '撩人',
      nameEn: 'Alluring',
      desc: '自信、有掌控感。慢顶胯、身体波浪、半垂眼。',
      toneZh: '自信撩人',
      toneEn: 'confident and alluring',
      expression: 'half_lidded',
      color: '#ff3d81'
    },
    {
      id: 3,
      name: '冷艳御姐',
      nameEn: 'Cool and commanding',
      desc: '慢、稳、压迫感。低角度、侧光、一步一停。',
      toneZh: '冷艳御姐',
      toneEn: 'cool, poised and commanding',
      expression: 'cool_gaze',
      color: '#b14cff'
    }
  ],

  expressions: [
    {
      id: 'auto',
      name: '自动',
      nameEn: 'Auto',
      desc: '根据辣度自动选择。',
      zh: '',
      en: ''
    },
    {
      id: 'playful_smile',
      name: '俏皮甜笑',
      nameEn: 'Playful smile',
      desc: '甜、轻快，适合抖音卡点和卧室。',
      zh: '俏皮地笑，眼神看向镜头',
      en: 'a playful smile, eyes on the camera'
    },
    {
      id: 'confident_smirk',
      name: '自信坏笑',
      nameEn: 'Confident smirk',
      desc: '带一点挑衅的自信。',
      zh: '自信地扬唇，直视镜头',
      en: 'a confident smirk, looking at the camera'
    },
    {
      id: 'half_lidded',
      name: '半垂眼',
      nameEn: 'Half-lidded gaze',
      desc: '慢、慵懒、带掌控感。',
      zh: '半垂着眼，直视镜头',
      en: 'half-lidded eyes, looking at the camera'
    },
    {
      id: 'wink',
      name: '俏皮眨眼',
      nameEn: 'Playful wink',
      desc: '一个明确的俏皮表情点。',
      zh: '俏皮地眨一下眼',
      en: 'a playful wink'
    },
    {
      id: 'cool_gaze',
      name: '冷艳直视',
      nameEn: 'Cool direct gaze',
      desc: '不笑，眼神稳定。',
      zh: '冷艳地直视镜头，不笑',
      en: 'a cool, direct gaze, unsmiling'
    },
    {
      id: 'chin_up',
      name: '抬下巴',
      nameEn: 'Chin lifted',
      desc: '从下往上看向镜头，气场更强。',
      zh: '抬起下巴，从下往上看向镜头',
      en: 'chin lifted, looking up at the camera'
    },
    {
      id: 'parted_lips',
      name: '嘴唇微张',
      nameEn: 'Lips slightly parted',
      desc: '近景有效，不要写得过火。',
      zh: '嘴唇轻轻张开，眼神锁定镜头',
      en: 'lips slightly parted, eyes locked on the camera'
    }
  ],

  /* 身材参数：身型、手臂、胸部、腰部、胯部、臀部、腿长；用于造型步骤。 */
  bodyParams: [
    {
      id: 'build',
      name: '身型',
      nameEn: 'Figure',
      options: [
        { id: 'slim', name: '纤细', nameEn: 'Slender', zh: '身型纤细苗条', en: 'a slender, delicate frame' },
        { id: 'balanced', name: '匀称', nameEn: 'Balanced', zh: '身型匀称协调', en: 'a balanced, well-proportioned figure' },
        { id: 'toned', name: '紧致健美', nameEn: 'Toned', zh: '身型紧致健美', en: 'a toned, athletic dancer\'s figure' },
        { id: 'curvy', name: '丰满曲线', nameEn: 'Curvy', zh: '身型丰满有曲线', en: 'a curvy, hourglass figure' }
      ]
    },
    {
      id: 'arms',
      name: '手臂',
      nameEn: 'Arms',
      options: [
        { id: 'slender', name: '纤细修长', nameEn: 'Slender', zh: '手臂纤细修长', en: 'slender, long arms' },
        { id: 'toned', name: '匀称紧致', nameEn: 'Toned', zh: '手臂匀称紧致', en: 'toned, shapely arms' },
        { id: 'full', name: '丰润柔软', nameEn: 'Soft', zh: '手臂丰润柔软', en: 'soft, fuller arms' },
        { id: 'defined', name: '线条分明', nameEn: 'Defined', zh: '手臂线条分明', en: 'defined, muscular arms' }
      ]
    },
    {
      id: 'bust',
      name: '胸部',
      nameEn: 'Bust',
      options: [
        { id: 'petite', name: '小巧', nameEn: 'Petite', zh: '胸部小巧', en: 'a small bust' },
        { id: 'medium', name: '适中', nameEn: 'Medium', zh: '胸部适中', en: 'a medium bust' },
        { id: 'full', name: '丰满', nameEn: 'Full', zh: '胸部丰满', en: 'a full bust' },
        { id: 'voluptuous', name: '傲人', nameEn: 'Voluptuous', zh: '胸部傲人', en: 'a voluptuous bust' }
      ]
    },
    {
      id: 'waist',
      name: '腰部',
      nameEn: 'Waist',
      options: [
        { id: 'slim', name: '纤细', nameEn: 'Slim', zh: '腰部纤细', en: 'a slim waist' },
        { id: 'toned', name: '紧实有线条', nameEn: 'Toned', zh: '腰腹紧实有线条', en: 'a toned midriff with a defined waist' },
        { id: 'narrow', name: '极细', nameEn: 'Narrow', zh: '腰部纤细明显', en: 'a very narrow waist' },
        { id: 'soft', name: '圆润', nameEn: 'Soft', zh: '腰部圆润', en: 'a soft, fuller waist' }
      ]
    },
    {
      id: 'hips',
      name: '胯部',
      nameEn: 'Hips',
      options: [
        { id: 'narrow', name: '偏窄', nameEn: 'Narrow', zh: '胯部偏窄', en: 'narrow hips' },
        { id: 'balanced', name: '匀称', nameEn: 'Balanced', zh: '胯部匀称', en: 'balanced hips' },
        { id: 'wide', name: '宽阔圆润', nameEn: 'Wide', zh: '胯部宽阔圆润', en: 'wide, rounded hips' },
        { id: 'curvy', name: '曲线明显', nameEn: 'Curvy', zh: '胯部曲线明显', en: 'curvy, defined hips' }
      ]
    },
    {
      id: 'buttocks',
      name: '臀部',
      nameEn: 'Buttocks',
      options: [
        { id: 'petite', name: '小巧紧实', nameEn: 'Petite', zh: '臀部小巧紧实', en: 'petite, firm buttocks' },
        { id: 'toned', name: '紧致上翘', nameEn: 'Toned', zh: '臀部紧致上翘', en: 'toned, lifted buttocks' },
        { id: 'round', name: '饱满圆润', nameEn: 'Round', zh: '臀部饱满圆润', en: 'round, full buttocks' }
      ]
    },
    {
      id: 'legs',
      name: '腿长',
      nameEn: 'Legs',
      options: [
        { id: 'petite', name: '娇小', nameEn: 'Petite', zh: '腿长娇小匀称', en: 'petite, shorter leg proportions' },
        { id: 'balanced', name: '匀称', nameEn: 'Balanced', zh: '腿长比例匀称', en: 'balanced leg proportions' },
        { id: 'long', name: '修长', nameEn: 'Long', zh: '双腿修长', en: 'long, shapely legs' },
        { id: 'very_long', name: '超长', nameEn: 'Very long', zh: '双腿超长', en: 'very long legs' }
      ]
    }
  ],

  outfits: [
    {
      id: 'black_dress',
      name: '黑色修身短裙',
      nameEn: 'Fitted black mini dress',
      desc: '细肩带、哑光面料、高跟鞋；夜店/舞台。',
      zh: '黑色修身短裙，细肩带，哑光面料，配高跟鞋',
      en: 'a fitted black mini dress with thin straps, matte fabric, and high heels',
      color: '#24121d',
      swatch: 'linear-gradient(135deg,#1a1117,#5c1634)'
    },
    {
      id: 'halter_trousers',
      name: '挂脖短上衣 + 高腰裤',
      nameEn: 'Halter crop top + trousers',
      desc: '利落、拉长线条，适合舞台和棚拍。',
      zh: '挂脖短上衣，高腰剪裁长裤，配高跟鞋',
      en: 'a halter-neck crop top, high-waisted tailored trousers, and heels',
      color: '#c08c8c',
      swatch: 'linear-gradient(135deg,#e7b8ad,#7d3b56)'
    },
    {
      id: 'bomber_cargo',
      name: '短款外套 + 工装裤',
      nameEn: 'Cropped bomber + cargo pants',
      desc: '街头、抖音卡点，运动鞋更稳。',
      zh: '短款飞行员外套，修身运动上衣，高腰工装裤，白色运动鞋',
      en: 'a cropped bomber jacket, fitted sports top, high-waisted cargo pants, and white sneakers',
      color: '#6b6458',
      swatch: 'linear-gradient(135deg,#9a8872,#2d2b2a)'
    },
    {
      id: 'satin_slip',
      name: '丝缎吊带裙',
      nameEn: 'Satin slip dress',
      desc: '垂坠、反光，适合卧室慢舞和日落。',
      zh: '黑色丝缎吊带长裙，细肩带，配高跟鞋',
      en: 'a black satin slip dress with thin straps, ankle-length, and high heels',
      color: '#34232e',
      swatch: 'linear-gradient(135deg,#c6a4b3,#2b1825)'
    },
    {
      id: 'yoga_set',
      name: '瑜伽套装',
      nameEn: 'Matching athletic set',
      desc: '舞蹈室、健身律动、居家。',
      zh: '同色运动上衣和高腰瑜伽裤，配运动鞋',
      en: 'a matching athletic set with a sports top, high-waisted leggings, and sneakers',
      color: '#d5a4ac',
      swatch: 'linear-gradient(135deg,#f4b6c4,#6b3f4b)'
    },
    {
      id: 'stage_bodysuit',
      name: '舞台连体衣',
      nameEn: 'Stage bodysuit',
      desc: '女团舞台、fancam，结构感强。',
      zh: '黑色舞台连体衣，结构感缝线，及膝长靴',
      en: 'a black stage bodysuit with structured seams and knee-high boots',
      color: '#1d1724',
      swatch: 'linear-gradient(135deg,#2a1a3a,#a12357)'
    },
    {
      id: 'denim_leather',
      name: '牛仔短上衣 + 皮裤',
      nameEn: 'Denim crop top + leather pants',
      desc: '街头、夜店，带一点叛逆感。',
      zh: '牛仔短上衣，皮裤，腰带，短靴',
      en: 'a denim crop top, leather pants, a belt, and ankle boots',
      color: '#4b6280',
      swatch: 'linear-gradient(135deg,#5b7aa0,#1d1d22)'
    },
    {
      id: 'knit_dress',
      name: '针织紧身裙',
      nameEn: 'Knit bodycon dress',
      desc: '居家、约会感、慢舞。',
      zh: '露肩针织紧身裙，配踝靴',
      en: 'an off-shoulder ribbed knit bodycon dress and ankle boots',
      color: '#c59a86',
      swatch: 'linear-gradient(135deg,#e1b39c,#6b3e38)'
    },
    {
      id: 'shirt_shorts',
      name: '宽松衬衫 + 短裤',
      nameEn: 'Oversized shirt + shorts',
      desc: '镜前、卧室、俏皮。',
      zh: '宽松衬衫，局部解开，修身短裤，光腿',
      en: 'an oversized shirt, partly unbuttoned, with fitted shorts and bare legs',
      color: '#e6e0d5',
      swatch: 'linear-gradient(135deg,#f2e8da,#9a7b6e)'
    },
    {
      id: 'blazer',
      name: '西装外套 + 高腰裤',
      nameEn: 'Oversized blazer + trousers',
      desc: '冷艳、办公室反差感。',
      zh: '宽松西装外套，紧身内搭，高腰长裤，高跟鞋',
      en: 'an oversized blazer, fitted top, high-waisted trousers, and heels',
      color: '#232326',
      swatch: 'linear-gradient(135deg,#4a4a50,#111114)'
    }
  ],

  hairstyles: [
    {
      id: 'long_straight',
      name: '长直黑发',
      nameEn: 'Long straight black hair',
      desc: '中分、整片甩动，转身时最明显。',
      zh: '黑色长直发，中分',
      en: 'long straight black hair, middle-parted'
    },
    {
      id: 'long_wavy',
      name: '黑色长卷发',
      nameEn: 'Long wavy black hair',
      desc: '波浪随身体起伏，舞台和卧室都适合。',
      zh: '黑色长卷发',
      en: 'long wavy black hair'
    },
    {
      id: 'ponytail',
      name: '高马尾',
      nameEn: 'High ponytail',
      desc: '卡点弹跳明显，适合抖音/街舞。',
      zh: '高马尾',
      en: 'a high ponytail'
    },
    {
      id: 'half_up',
      name: '半扎发',
      nameEn: 'Half-up hair',
      desc: '脸颊两侧留碎发，近景好看。',
      zh: '半扎发，脸颊两侧留两缕碎发',
      en: 'half-up hair with two loose strands framing her cheeks'
    },
    {
      id: 'bob',
      name: '齐肩短发',
      nameEn: 'Shoulder-length bob',
      desc: '干净利落，适合镜前和慢舞。',
      zh: '齐肩短发',
      en: 'a shoulder-length bob'
    },
    {
      id: 'wet_back',
      name: '湿发背头',
      nameEn: 'Sleek wet-look hair',
      desc: '冷艳、夜店，反光明显。',
      zh: '湿发背头，向后梳',
      en: 'sleek, wet-look hair pushed back'
    },
    {
      id: 'big_waves',
      name: '大波浪',
      nameEn: 'Voluminous waves',
      desc: '复古、慢舞，侧分。',
      zh: '侧分大波浪',
      en: 'voluminous waved hair, side-parted'
    }
  ],

  makeups: [
    {
      id: 'red_lip',
      name: '红唇水光肌',
      nameEn: 'Red lip + dewy skin',
      desc: '经典红唇、水光皮肤，舞台和夜店。',
      zh: '水光肌、经典红唇',
      en: 'dewy skin, classic red lips'
    },
    {
      id: 'nude_lip',
      name: '哑光裸唇',
      nameEn: 'Matte skin + nude lip',
      desc: '低饱和、干净。',
      zh: '哑光底妆、裸色唇',
      en: 'matte skin, soft nude lips'
    },
    {
      id: 'smoky',
      name: '烟熏眼妆',
      nameEn: 'Smoky eye',
      desc: '夜店、暗黑御姐。',
      zh: '烟熏眼妆、玫瑰色唇',
      en: 'a smoky eye, rose lips'
    },
    {
      id: 'glitter',
      name: '亮片眼影',
      nameEn: 'Glitter eyeshadow',
      desc: '舞台、女团、灯光反射。',
      zh: '亮片眼影、水光蜜桃唇',
      en: 'glitter eyeshadow, glossy peach lips'
    },
    {
      id: 'cat_eye',
      name: '猫眼眼线',
      nameEn: 'Winged eyeliner',
      desc: '利落、冷艳。',
      zh: '上扬猫眼线、红唇',
      en: 'sharp winged eyeliner, red lips'
    },
    {
      id: 'dewy_blush',
      name: '水光腮红',
      nameEn: 'Dewy blush',
      desc: '甜辣、卧室、日落。',
      zh: '水光肌、玫瑰腮红、裸色唇',
      en: 'dewy skin, rosy blush, nude lips'
    }
  ],

  scenes: [
    {
      id: 'dance_studio',
      name: '舞蹈室',
      nameEn: 'Dance studio',
      desc: '木地板、整面墙镜子、把杆；全身和转身最稳。',
      zh: '灯光通明的舞蹈室，木地板，整面墙的镜子，把杆',
      en: 'a bright dance studio with a wooden floor, wall-length mirrors, and a ballet barre',
      color: '#7b6a55',
      swatch: 'linear-gradient(135deg,#c8a77d,#3c332b)'
    },
    {
      id: 'bedroom',
      name: '卧室',
      nameEn: 'Bedroom',
      desc: '床头暖灯、地毯、中性墙面；适合近景。',
      zh: '温暖卧室，床头灯，柔软地毯，中性色墙面',
      en: 'a cozy bedroom with a warm bedside lamp, a soft rug, and neutral walls',
      color: '#6a4539',
      swatch: 'linear-gradient(135deg,#c48562,#2c1e1b)'
    },
    {
      id: 'stage',
      name: '舞台',
      nameEn: 'Stage',
      desc: '深色舞台、反光地板、轻烟雾；适合女团/舞台。',
      zh: '深色舞台，反光地板，轻微的烟雾',
      en: 'a dark stage with a glossy floor and soft haze',
      color: '#3d1e46',
      swatch: 'linear-gradient(135deg,#6f2a7c,#0c0a11)'
    },
    {
      id: 'nightclub',
      name: '夜店',
      nameEn: 'Nightclub',
      desc: '霓虹、反光地面、深阴影；适合冷艳。',
      zh: '霓虹夜店，空旷的舞池，反光地面，深阴影',
      en: 'a neon-lit club with an empty dance floor, a reflective surface, and deep shadows',
      color: '#291354',
      swatch: 'linear-gradient(135deg,#ff2d8a,#1a0b33)'
    },
    {
      id: 'street',
      name: '街头',
      nameEn: 'Street',
      desc: '空旷混凝土巷子、日落逆光；适合 hip-hop。',
      zh: '空旷的混凝土巷子，日落逆光',
      en: 'an empty concrete alley with sunset backlight',
      color: '#8a5c45',
      swatch: 'linear-gradient(135deg,#cc7a4e,#3f3430)'
    },
    {
      id: 'beach',
      name: '海边',
      nameEn: 'Beach',
      desc: '日落、湿沙、海平线；慢舞和飘逸布料。',
      zh: '日落时的海边，湿沙，海平线',
      en: 'a beach at sunset with wet sand and the ocean horizon',
      color: '#b5674a',
      swatch: 'linear-gradient(135deg,#ff9a62,#314e63)'
    },
    {
      id: 'pool',
      name: '泳池',
      nameEn: 'Poolside',
      desc: '黄昏、青蓝水面反光、暖串灯。',
      zh: '黄昏的泳池边，青蓝色水面反光，暖色串灯',
      en: 'a poolside at dusk with turquoise reflections and warm string lights',
      color: '#3f8a99',
      swatch: 'linear-gradient(135deg,#55c3d7,#2b1f35)'
    },
    {
      id: 'studio',
      name: '极简棚拍',
      nameEn: 'Minimal studio',
      desc: '无缝背景、干净地面、无道具；最稳定。',
      zh: '极简无缝影棚，干净地面，没有道具',
      en: 'a minimal seamless studio with a clean floor and no props',
      color: '#40404a',
      swatch: 'linear-gradient(135deg,#8a8a96,#24232c)'
    },
    {
      id: 'vintage',
      name: '复古客厅',
      nameEn: 'Vintage living room',
      desc: '暖灯、花纹墙纸、黄铜细节；适合爵士和慢舞。',
      zh: '复古客厅，暖灯，花纹墙纸，黄铜细节',
      en: 'a vintage living room with a warm lamp, patterned wallpaper, and brass details',
      color: '#7c5b3d',
      swatch: 'linear-gradient(135deg,#b4854f,#2d251f)'
    }
  ],

  lightings: [
    {
      id: 'softbox',
      name: '柔光箱',
      nameEn: 'Softbox',
      desc: '商业、干净、低对比。',
      zh: '柔光箱主光，加一点轮廓光，肤色干净，没有硬阴影',
      en: 'softbox key light with a subtle rim light, even skin, no harsh shadows',
      color: '#d9c7c4',
      swatch: 'linear-gradient(135deg,#f1dddd,#a7878e)'
    },
    {
      id: 'hard_side',
      name: '硬侧光',
      nameEn: 'Hard side light',
      desc: '立体、冷艳、夜店。',
      zh: '硬侧光，一侧有强烈阴影，对比度高',
      en: 'hard side light with a strong shadow on one side, high contrast',
      color: '#a57a64',
      swatch: 'linear-gradient(135deg,#d79a78,#241411)'
    },
    {
      id: 'overhead',
      name: '顶光舞台',
      nameEn: 'Overhead spotlight',
      desc: '舞台、女团；背景压暗。',
      zh: '顶部聚光，背景压暗，地板反光',
      en: 'overhead spotlight, dark background, glossy floor',
      color: '#6f2a7c',
      swatch: 'linear-gradient(135deg,#b54ed1,#150b1b)'
    },
    {
      id: 'warm_back',
      name: '暖色逆光',
      nameEn: 'Warm backlight',
      desc: '发丝发光，黄昏/慢舞。',
      zh: '暖色逆光，发丝和肩膀有金色边缘光',
      en: 'warm backlight, golden rim light on her hair and shoulders',
      color: '#d78052',
      swatch: 'linear-gradient(135deg,#ffb36b,#40251a)'
    },
    {
      id: 'neon',
      name: '霓虹',
      nameEn: 'Neon',
      desc: '品红/青蓝溢光，高对比。',
      zh: '品红和青蓝霓虹溢光，深阴影',
      en: 'magenta and cyan neon spill, deep shadows',
      color: '#e32e9a',
      swatch: 'linear-gradient(135deg,#ff2d8a,#2a6dff)'
    },
    {
      id: 'window',
      name: '窗光',
      nameEn: 'Window light',
      desc: '柔和、自然、卧室。',
      zh: '侧面柔和窗光，纱帘',
      en: 'soft window light from the side, sheer curtains',
      color: '#cfc5b4',
      swatch: 'linear-gradient(135deg,#fff0d8,#8f8378)'
    },
    {
      id: 'candle',
      name: '烛光',
      nameEn: 'Candlelight',
      desc: '暖、私密、复古。',
      zh: '暖色烛光，轻微闪烁',
      en: 'warm candlelight, low flicker',
      color: '#c58b3f',
      swatch: 'linear-gradient(135deg,#ffb14a,#3c2416)'
    },
    {
      id: 'golden',
      name: '黄金时刻',
      nameEn: 'Golden hour',
      desc: '自然、暖肤色，户外。',
      zh: '黄金时刻的阳光，暖肤色，柔雾',
      en: 'golden hour sunlight, warm skin, soft haze',
      color: '#d9904e',
      swatch: 'linear-gradient(135deg,#ffc16e,#6b4b38)'
    },
    {
      id: 'cool_studio',
      name: '冷白棚光',
      nameEn: 'Cool studio light',
      desc: '高级时装、极简、偏冷。',
      zh: '冷白棚光，干净但偏冷',
      en: 'cool white studio light, clean but clinical',
      color: '#aeb7c6',
      swatch: 'linear-gradient(135deg,#e8edf7,#5f6878)'
    }
  ],

  colors: [
    {
      id: 'commercial',
      name: '商业写真',
      nameEn: 'Clean commercial',
      desc: '干净、抛光、高调光。',
      zh: '干净、精致、商业写真质感',
      en: 'clean, polished, high-key commercial photography look',
      color: '#c9b8b1',
      swatch: 'linear-gradient(135deg,#f5e9e3,#b0938c)'
    },
    {
      id: 'film',
      name: '复古胶片',
      nameEn: 'Vintage film',
      desc: '暖色调、轻颗粒、柔和高光。',
      zh: '暖色胶片色调，轻微颗粒，高光柔和',
      en: 'warm film tones, soft grain, faded highlights',
      color: '#8f6b4a',
      swatch: 'linear-gradient(135deg,#c58f5e,#3d2b20)'
    },
    {
      id: 'neon',
      name: '夜店霓虹',
      nameEn: 'Neon club',
      desc: '深黑、品红/青蓝、高对比。',
      zh: '深黑底色，品红和青蓝霓虹，高对比',
      en: 'deep blacks, magenta and cyan neon, high contrast',
      color: '#d3268f',
      swatch: 'linear-gradient(135deg,#ff2d8a,#243bff)'
    },
    {
      id: 'airy',
      name: '日系清透',
      nameEn: 'Airy pastel',
      desc: '明亮、低对比、粉彩。',
      zh: '明亮、低对比、粉彩色调、柔和肤色',
      en: 'bright, low contrast, pastel colors, soft skin',
      color: '#e5c6cf',
      swatch: 'linear-gradient(135deg,#f7d8e1,#b7c8d8)'
    },
    {
      id: 'dark',
      name: '暗黑电影',
      nameEn: 'Dark cinematic',
      desc: '低调、低饱和、硬阴影、青橙对比。',
      zh: '低调光，低饱和色，硬阴影，青橙对比',
      en: 'low-key lighting, muted colors, hard shadows, teal and amber contrast',
      color: '#3e5860',
      swatch: 'linear-gradient(135deg,#3e7b82,#6b3d2e)'
    },
    {
      id: 'fancam',
      name: '舞台 fancam',
      nameEn: 'Stage fancam',
      desc: '高光、紫粉光束、反光地板。',
      zh: '舞台高光，紫色和粉色光束，反光地板',
      en: 'punchy stage highlights, purple and pink beams, glossy floor',
      color: '#9e2f8e',
      swatch: 'linear-gradient(135deg,#ff4f9f,#5a2bd1)'
    },
    {
      id: 'outdoor',
      name: '阳光户外',
      nameEn: 'Sunlit outdoors',
      desc: '黄金时刻、暖肤色、自然饱和。',
      zh: '黄金时刻，暖肤色，自然饱和度，轻微光晕',
      en: 'golden hour, warm skin, natural saturation, soft lens flare',
      color: '#d18a4d',
      swatch: 'linear-gradient(135deg,#ffb65f,#4c6f70)'
    }
  ],

  angles: [
    {
      id: 'eye_level',
      name: '平视',
      nameEn: 'Eye-level',
      desc: '自然、稳定。',
      zh: '平视机位',
      en: 'shot at eye level'
    },
    {
      id: 'low',
      name: '轻微仰拍',
      nameEn: 'Slightly low angle',
      desc: '气场更强，注意不要过度仰拍。',
      zh: '轻微仰拍',
      en: 'slightly low angle'
    },
    {
      id: 'high',
      name: '轻微俯拍',
      nameEn: 'Slightly high angle',
      desc: '俏皮、放松，气势会弱一点。',
      zh: '轻微俯拍',
      en: 'slightly high angle'
    },
    {
      id: 'three_quarter',
      name: '侧前方',
      nameEn: 'Three-quarter view',
      desc: '强调身体线条和动作方向。',
      zh: '从侧前方拍摄',
      en: 'shot from a three-quarter view'
    },
    {
      id: 'side',
      name: '侧面',
      nameEn: 'Side profile',
      desc: '强调曲线、发丝和轮廓。',
      zh: '从侧面拍摄',
      en: 'shot from the side'
    }
  ],

  cameras: [
    {
      id: 'static',
      name: '固定机位',
      nameEn: 'Static shot',
      desc: '最稳定，适合复杂动作和全身。',
      zh: '固定机位',
      en: 'static shot',
      allowed: ['full', 'knee', 'waist', 'close']
    },
    {
      id: 'slow_push',
      name: '缓慢推近',
      nameEn: 'Slow push-in',
      desc: '结尾更靠近人物，增加亲密感。',
      zh: '缓慢推近',
      en: 'slow push-in',
      allowed: ['full', 'knee', 'waist', 'close']
    },
    {
      id: 'slow_truck',
      name: '缓慢横移',
      nameEn: 'Slow truck',
      desc: '保留全身，增加空间流动。',
      zh: '缓慢向侧面横移',
      en: 'slow truck to the side',
      allowed: ['full', 'knee', 'waist']
    },
    {
      id: 'arc',
      name: '轻微环绕',
      nameEn: 'Subtle arc',
      desc: '展示身体和服装，但需要全身或膝上。',
      zh: '轻微绕着她移动',
      en: 'subtle arc around her',
      allowed: ['full', 'knee']
    },
    {
      id: 'tilt_up',
      name: '慢速上摇',
      nameEn: 'Slow tilt up',
      desc: '从低处上摇揭示；不要长时间停留在腿部。',
      zh: '从低处缓慢上摇',
      en: 'slow tilt up from a low position',
      allowed: ['full', 'knee']
    },
    {
      id: 'pull_back',
      name: '缓慢拉远',
      nameEn: 'Slow pull-back',
      desc: '从近景揭示全身和舞台。',
      zh: '缓慢拉远',
      en: 'slow pull-back',
      allowed: ['full', 'knee', 'waist', 'close']
    },
    {
      id: 'handheld',
      name: '轻微手持',
      nameEn: 'Subtle handheld',
      desc: '能量感，但不要和复杂动作连用。',
      zh: '带一点轻微的手持晃动',
      en: 'with a subtle handheld energy',
      allowed: ['full', 'knee', 'waist', 'close']
    }
  ],

  lenses: [
    {
      id: 'auto',
      name: '自动',
      nameEn: 'Auto',
      desc: '不写焦段。',
      zh: '',
      en: ''
    },
    {
      id: '24mm',
      name: '24mm 广角',
      nameEn: '24mm wide',
      desc: '环境、舞台、全身。',
      zh: '24mm 广角镜头',
      en: 'a 24mm wide lens'
    },
    {
      id: '35mm',
      name: '35mm',
      nameEn: '35mm',
      desc: '环境人像、舞台。',
      zh: '35mm 镜头',
      en: 'a 35mm lens'
    },
    {
      id: '50mm',
      name: '50mm',
      nameEn: '50mm',
      desc: '自然视角、半身。',
      zh: '50mm 镜头',
      en: 'a 50mm lens'
    },
    {
      id: '85mm',
      name: '85mm 人像',
      nameEn: '85mm portrait',
      desc: '面部和上半身，背景压缩。',
      zh: '85mm 人像镜头',
      en: 'an 85mm portrait lens'
    }
  ],

  dofs: [
    {
      id: 'auto',
      name: '自动',
      nameEn: 'Auto',
      desc: '不写景深。',
      zh: '',
      en: ''
    },
    {
      id: 'shallow',
      name: '浅景深',
      nameEn: 'Shallow depth of field',
      desc: '背景虚化，适合近景/半身。',
      zh: '浅景深，背景柔和虚化',
      en: 'shallow depth of field with a soft background'
    },
    {
      id: 'deep',
      name: '深景深',
      nameEn: 'Deep focus',
      desc: '全身清晰，适合步法和舞台。',
      zh: '深景深，人物和地面都清晰',
      en: 'deep focus with everything crisp'
    }
  ],

  poses: [
    {
      id: 's_curve',
      name: 'S 曲线站姿',
      nameEn: 'S-curve stance',
      desc: '重心压在一侧胯，单手叉腰，另一只手撩发。',
      need: 'knee',
      phraseZh: '她重心压在一侧胯，一只手叉腰，另一只手撩起头发，下巴微抬',
      phraseEn: 'She stands with her weight on one hip, one hand on her waist, the other lifting her hair, chin lifted',
      tagsEn: 'S-curve posture, weight on one hip, one hand on waist, other hand in hair, chin lifted',
      props: []
    },
    {
      id: 'side_step',
      name: '侧步顶胯',
      nameEn: 'Side-step hip pop',
      desc: '一脚点地，胯向反方向顶出，手臂自然打开。',
      need: 'full',
      phraseZh: '她一脚向侧前方点地，膝盖微屈，胯向反方向顶出，手臂自然打开',
      phraseEn: 'She is mid-step, knee bent, hip popped to one side, one arm extended, weight on the back leg',
      tagsEn: 'mid-step, knee bent, hip popped to one side, one arm extended, weight on back leg',
      props: []
    },
    {
      id: 'look_back',
      name: '回眸',
      nameEn: 'Over-the-shoulder look',
      desc: '背对镜头，腰背微弓，回头看镜头。',
      need: 'knee',
      phraseZh: '她背对镜头，腰背微弓，回头看向镜头，一只手放在腰后',
      phraseEn: 'She has her back to the camera, torso twisted, looking over her shoulder, one hand on her lower back',
      tagsEn: 'back to camera, torso twisted, looking over shoulder, one hand on lower back',
      props: []
    },
    {
      id: 'quarter_turn',
      name: '转身中',
      nameEn: 'Mid-turn',
      desc: '肩线和胯线错开，发丝还在甩动。',
      need: 'knee',
      phraseZh: '她正转到一半，肩线和胯线错开，发丝还在甩动',
      phraseEn: 'She is caught mid-turn, shoulders and hips counter-rotated, hair swinging with the turn',
      tagsEn: 'mid-turn, shoulders and hips counter-rotated, hair swinging',
      props: []
    },
    {
      id: 'chair',
      name: '椅子坐姿',
      nameEn: 'Seated on a chair',
      desc: '侧坐椅子、双腿交叠、手搭椅背。',
      need: 'full',
      phraseZh: '她侧坐在椅子上，双腿交叠，一只手搭着椅背，身体后仰',
      phraseEn: 'She is seated on a chair, legs crossed, leaning back, one hand on the chair back, head tilted',
      tagsEn: 'seated on a chair, legs crossed, leaning back, hand on chair back',
      props: ['chair']
    },
    {
      id: 'sofa',
      name: '沙发仰靠',
      nameEn: 'Reclining on a sofa',
      desc: '半躺在沙发上，一手撑头。',
      need: 'full',
      phraseZh: '她半躺在沙发上，一只手撑着头，膝盖弯曲，眼神看向镜头',
      phraseEn: 'She reclines on a sofa, propped on one elbow, knees bent, direct gaze',
      tagsEn: 'reclining on a sofa, propped on one elbow, knees bent, direct gaze',
      props: ['sofa']
    },
    {
      id: 'low_squat',
      name: '低位深蹲',
      nameEn: 'Low squat',
      desc: '双膝弯曲，一手轻触地面。',
      need: 'full',
      phraseZh: '她屈膝降到低位深蹲，一只手轻触地面，另一只手搭在膝上，抬眼看镜头',
      phraseEn: 'She is in a low squat, knees bent, one hand on the floor, the other on her knee, looking up at the camera',
      tagsEn: 'low squat, knees bent, one hand on floor, looking up',
      props: []
    },
    {
      id: 'kneeling',
      name: '单膝跪地',
      nameEn: 'Kneeling on one knee',
      desc: '躯干扭转，一只手臂举过头顶。',
      need: 'full',
      phraseZh: '她单膝跪地，躯干扭转，一只手臂举过头顶',
      phraseEn: 'She kneels on one knee, torso twisted, one arm raised overhead',
      tagsEn: 'kneeling on one knee, torso twisted, one arm raised overhead',
      props: []
    },
    {
      id: 'lean_forward',
      name: '前倾撑腿',
      nameEn: 'Forward lean',
      desc: '双脚分开，上身前倾，双手撑在大腿。',
      need: 'knee',
      phraseZh: '她双脚分开站立，上身前倾，双手撑在大腿上，抬眼看镜头',
      phraseEn: 'She stands with her feet apart, leaning forward, hands on her thighs, looking up at the camera',
      tagsEn: 'standing with feet apart, leaning forward, hands on thighs, looking up',
      props: []
    },
    {
      id: 'mirror',
      name: '镜前站姿',
      nameEn: 'In front of a mirror',
      desc: '侧身对镜，一手举手机，一手叉腰。',
      need: 'full',
      phraseZh: '她站在镜子前，侧身，一手举着手机，一手叉腰',
      phraseEn: 'She stands in front of a mirror, body angled, phone held at chest height, one hand on her waist',
      tagsEn: 'standing in front of a mirror, body angled, phone at chest height, one hand on waist',
      props: ['mirror']
    },
    {
      id: 'stage_pose',
      name: '舞台定点',
      nameEn: 'Stage final pose',
      desc: '双脚分开，一手抬到发侧，一手叉腰。',
      need: 'full',
      phraseZh: '她站在舞台定点，双脚分开，一只手抬到发侧，一只手叉腰，下巴微抬',
      phraseEn: 'She stands in a confident stage final pose, feet apart, one hand near her hair, one hand on her hip, chin lifted',
      tagsEn: 'confident final pose, feet apart, one hand near hair, one hand on hip, chin lifted',
      props: []
    },
    {
      id: 'close_gaze',
      name: '近景凝视',
      nameEn: 'Close-up gaze',
      desc: '头部微侧，眼神锁定镜头，嘴唇微张。',
      need: 'close',
      phraseZh: '她头部微侧，眼神锁定镜头，嘴唇微张，一缕发丝落在脸侧',
      phraseEn: 'She is framed in a close-up, head tilted, eyes locked on the camera, lips slightly parted, a strand of hair across her cheek',
      tagsEn: 'close-up, head tilted, eyes locked on camera, lips slightly parted',
      props: []
    }
  ],

  startPoses: [
    {
      id: 'front',
      name: '正面站定',
      nameEn: 'Front stance',
      desc: '双脚微开，正对镜头。',
      need: 'knee',
      phraseZh: '她正面站定，双脚微开',
      phraseEn: 'She stands front-facing, feet slightly apart',
      chair: false
    },
    {
      id: 's_curve',
      name: 'S 曲线站姿',
      nameEn: 'S-curve stance',
      desc: '重心在一侧胯，单手叉腰。',
      need: 'knee',
      phraseZh: '她重心压在一侧胯，一只手叉腰，下巴微抬',
      phraseEn: 'She stands with her weight on one hip, one hand on her waist, chin lifted',
      chair: false
    },
    {
      id: 'hand_hair',
      name: '手穿发站姿',
      nameEn: 'Hand in hair',
      desc: '一侧手抬进头发，身体微侧。',
      need: 'close',
      phraseZh: '她一只手抬到头发里，身体微微侧向镜头',
      phraseEn: 'She stands with one hand in her hair, body angled toward the camera',
      chair: false
    },
    {
      id: 'side_step',
      name: '侧步顶胯',
      nameEn: 'Side-step hip pop',
      desc: '一脚向侧前方点地。',
      need: 'full',
      phraseZh: '她一脚向侧前方点地，胯顶出，手臂自然打开',
      phraseEn: 'She is mid-step, knee bent, hip popped to one side, one arm extended',
      chair: false
    },
    {
      id: 'quarter_turn',
      name: '转身中',
      nameEn: 'Mid-turn',
      desc: '肩和胯错开，发丝还在摆动。',
      need: 'knee',
      phraseZh: '她转到一半，肩和胯错开，发丝还在摆动',
      phraseEn: 'She is caught mid-turn, shoulders and hips counter-rotated, hair still swinging',
      chair: false
    },
    {
      id: 'look_back',
      name: '背对回眸',
      nameEn: 'Back to camera',
      desc: '背对镜头，回头看过来。',
      need: 'knee',
      phraseZh: '她背对镜头，回头看过来',
      phraseEn: 'She stands with her back to the camera, looking over her shoulder',
      chair: false
    },
    {
      id: 'chair',
      name: '椅子坐姿',
      nameEn: 'Seated on a chair',
      desc: '侧坐椅子，一手搭椅背。仅椅子舞可用。',
      need: 'waist',
      phraseZh: '她侧坐在椅子上，一手搭着椅背，双腿自然放松',
      phraseEn: 'She is seated on a chair, one hand on the chair back, legs relaxed',
      chair: true
    }
  ],

  moves: [
    /* head and gaze */
    {
      id: 'head_tilt',
      name: '侧头',
      nameEn: 'Head tilt',
      desc: '头部缓慢侧倾。',
      region: 'head',
      need: 'close',
      posture: 'any',
      chair: false,
      diff: 1,
      phraseZh: '她头部缓慢侧倾',
      phraseEn: 'she tilts her head slowly to one side'
    },
    {
      id: 'chin_lift',
      name: '抬下巴',
      nameEn: 'Chin lift',
      desc: '抬起下巴，气场更强。',
      region: 'head',
      need: 'close',
      posture: 'any',
      chair: false,
      diff: 1,
      phraseZh: '她抬起下巴',
      phraseEn: 'she lifts her chin'
    },
    {
      id: 'gaze_lift',
      name: '眼神上抬',
      nameEn: 'Gaze lifts',
      desc: '眼神从下往上抬到镜头。',
      region: 'head',
      need: 'close',
      posture: 'any',
      chair: false,
      diff: 2,
      phraseZh: '她把眼神从下往上抬到镜头',
      phraseEn: 'she raises her gaze to the camera'
    },
    {
      id: 'hair_flip',
      name: '甩发',
      nameEn: 'Hair flip',
      desc: '甩一下头发。',
      region: 'head',
      need: 'close',
      posture: 'any',
      chair: false,
      diff: 2,
      phraseZh: '她甩了一下头发',
      phraseEn: 'she flips her hair'
    },

    /* shoulders and torso */
    {
      id: 'shoulder_roll',
      name: '肩部滚动',
      nameEn: 'Shoulder roll',
      desc: '肩部缓慢滚动一次。',
      region: 'shoulder',
      need: 'close',
      posture: 'any',
      chair: false,
      diff: 1,
      phraseZh: '她缓慢滚动一侧肩膀',
      phraseEn: 'she rolls one shoulder slowly'
    },
    {
      id: 'shoulder_pop',
      name: '肩部 pop',
      nameEn: 'Shoulder pop',
      desc: '双肩在重拍上 pop 一次。',
      region: 'shoulder',
      need: 'close',
      posture: 'any',
      chair: false,
      diff: 1,
      phraseZh: '她在重拍上 pop 一下双肩',
      phraseEn: 'she pops her shoulders on the beat'
    },
    {
      id: 'body_wave',
      name: '身体波浪',
      nameEn: 'Body wave',
      desc: '从肩到胯的连续波浪。',
      region: 'torso',
      need: 'waist',
      posture: 'any',
      chair: false,
      diff: 2,
      phraseZh: '她做一个从肩到胯的身体波浪',
      phraseEn: 'she rolls a body wave from her shoulders down to her hips'
    },
    {
      id: 'chest_pop',
      name: '胸腔 pop',
      nameEn: 'Chest pop',
      desc: '胸腔在重拍上向前顶一下。',
      region: 'torso',
      need: 'waist',
      posture: 'any',
      chair: false,
      diff: 2,
      phraseZh: '她在重拍上向前顶一下胸腔',
      phraseEn: 'she hits a chest pop on the accent'
    },
    {
      id: 'torso_twist',
      name: '躯干扭转',
      nameEn: 'Torso twist',
      desc: '胸腔和胯反向扭转。',
      region: 'torso',
      need: 'waist',
      posture: 'any',
      chair: false,
      diff: 2,
      phraseZh: '她让胸腔和胯反向扭转',
      phraseEn: 'she twists her torso against her hips'
    },
    {
      id: 'lean_back',
      name: '后仰',
      nameEn: 'Lean back',
      desc: '身体向后靠。',
      region: 'torso',
      need: 'waist',
      posture: 'any',
      chair: false,
      diff: 1,
      phraseZh: '她身体向后靠',
      phraseEn: 'she leans back'
    },
    {
      id: 'lean_forward',
      name: '前倾',
      nameEn: 'Lean forward',
      desc: '身体前倾，靠近镜头。',
      region: 'torso',
      need: 'waist',
      posture: 'any',
      chair: false,
      diff: 1,
      phraseZh: '她身体前倾',
      phraseEn: 'she leans forward'
    },

    /* hips */
    {
      id: 'hip_shift',
      name: '重心换胯',
      nameEn: 'Weight shift',
      desc: '重心慢慢换到一侧胯。',
      region: 'hip',
      need: 'waist',
      posture: 'any',
      chair: false,
      diff: 1,
      phraseZh: '她把重心慢慢换到一侧胯',
      phraseEn: 'she shifts her weight onto one hip'
    },
    {
      id: 'hip_sway',
      name: '左右摆胯',
      nameEn: 'Hip sway',
      desc: '左右摆胯，重心在双脚之间。',
      region: 'hip',
      need: 'waist',
      posture: 'any',
      chair: false,
      diff: 1,
      phraseZh: '她左右摆胯，重心保持在双脚之间',
      phraseEn: 'she sways her hips from side to side'
    },
    {
      id: 'hip_pop',
      name: '卡拍顶胯',
      nameEn: 'Hip pop',
      desc: '在重拍上顶胯一次。',
      region: 'hip',
      need: 'waist',
      posture: 'any',
      chair: false,
      diff: 1,
      phraseZh: '她在重拍上顶胯一次',
      phraseEn: 'she pops her hip on the beat'
    },
    {
      id: 'hip_circle',
      name: '胯部画圈',
      nameEn: 'Hip circle',
      desc: '腰胯缓慢画一圈。',
      region: 'hip',
      need: 'waist',
      posture: 'any',
      chair: false,
      diff: 2,
      phraseZh: '她让腰胯缓慢画一圈',
      phraseEn: 'she circles her hips slowly'
    },

    /* arms and hands */
    {
      id: 'arm_wave',
      name: '手臂 wave',
      nameEn: 'Arm wave',
      desc: '手臂从体侧扫过头顶。',
      region: 'arm',
      need: 'waist',
      posture: 'any',
      chair: false,
      diff: 2,
      phraseZh: '她让一只手臂从体侧扫过头顶',
      phraseEn: 'she sweeps one arm overhead in a wave'
    },
    {
      id: 'hand_hair',
      name: '手穿发',
      nameEn: 'Hand through hair',
      desc: '一只手穿过头发。',
      region: 'arm',
      need: 'close',
      posture: 'any',
      chair: false,
      diff: 1,
      phraseZh: '她一只手穿过头发',
      phraseEn: 'she runs one hand through her hair'
    },
    {
      id: 'hand_neck',
      name: '手到颈后',
      nameEn: 'Hand behind neck',
      desc: '手放到颈后，肘部抬起。',
      region: 'arm',
      need: 'close',
      posture: 'any',
      chair: false,
      diff: 2,
      phraseZh: '她把手放到颈后，肘部抬起',
      phraseEn: 'she slides one hand behind her neck, elbow lifted'
    },
    {
      id: 'hand_hip',
      name: '手叉腰',
      nameEn: 'Hand on hip',
      desc: '一只手自然叉腰。',
      region: 'arm',
      need: 'waist',
      posture: 'any',
      chair: false,
      diff: 1,
      phraseZh: '她一只手自然叉腰',
      phraseEn: 'she rests one hand on her hip'
    },
    {
      id: 'finger_jaw',
      name: '指尖沿下颌',
      nameEn: 'Fingertips along jaw',
      desc: '指尖沿下颌线滑过。',
      region: 'arm',
      need: 'close',
      posture: 'any',
      chair: false,
      diff: 2,
      phraseZh: '她的指尖沿下颌线滑过',
      phraseEn: 'she traces her jawline with her fingertips'
    },
    {
      id: 'point_camera',
      name: '指镜头',
      nameEn: 'Point at camera',
      desc: '手指向镜头点一下。',
      region: 'arm',
      need: 'waist',
      posture: 'any',
      chair: false,
      diff: 1,
      phraseZh: '她抬手指向镜头点一下',
      phraseEn: 'she points toward the camera'
    },

    /* feet and legs */
    {
      id: 'step_touch',
      name: '侧步点',
      nameEn: 'Step-touch',
      desc: '向侧方点一步，重心落下。',
      region: 'leg',
      need: 'full',
      posture: 'standing',
      chair: false,
      diff: 1,
      phraseZh: '她向右侧点一步，重心落在右脚',
      phraseEn: 'she takes a step-touch to the right'
    },
    {
      id: 'side_step',
      name: '侧步',
      nameEn: 'Side steps',
      desc: '向左右各侧步一次。',
      region: 'leg',
      need: 'full',
      posture: 'standing',
      chair: false,
      diff: 2,
      phraseZh: '她向左、右各侧步一次',
      phraseEn: 'she takes two sharp side steps'
    },
    {
      id: 'step_forward',
      name: '向前一步',
      nameEn: 'Step forward',
      desc: '向前慢走一步。',
      region: 'leg',
      need: 'full',
      posture: 'standing',
      chair: false,
      diff: 1,
      phraseZh: '她向前慢走一步',
      phraseEn: 'she takes one slow step forward'
    },
    {
      id: 'cross_step',
      name: '交叉步',
      nameEn: 'Cross-step',
      desc: '交叉步向侧面移动。',
      region: 'leg',
      need: 'full',
      posture: 'standing',
      chair: false,
      diff: 2,
      phraseZh: '她交叉步向侧面移动',
      phraseEn: 'she crosses one foot over the other'
    },
    {
      id: 'knee_lift',
      name: '抬膝',
      nameEn: 'Knee lift',
      desc: '抬起右膝。',
      region: 'leg',
      need: 'knee',
      posture: 'standing',
      chair: false,
      diff: 2,
      phraseZh: '她抬起右膝',
      phraseEn: 'she lifts her right knee'
    },
    {
      id: 'low_squat',
      name: '低位深蹲',
      nameEn: 'Low squat',
      desc: '屈膝降到深蹲。',
      region: 'leg',
      need: 'full',
      posture: 'standing',
      chair: false,
      diff: 3,
      phraseZh: '她屈膝降到低位深蹲',
      phraseEn: 'she drops into a low squat'
    },
    {
      id: 'high_kick',
      name: '受控高抬腿',
      nameEn: 'Controlled high kick',
      desc: '做一次受控的高抬腿。',
      region: 'leg',
      need: 'full',
      posture: 'standing',
      chair: false,
      diff: 3,
      phraseZh: '她做一次受控的高抬腿',
      phraseEn: 'she delivers one controlled high kick'
    },

    /* whole body and turns */
    {
      id: 'bounce',
      name: '原地轻跳',
      nameEn: 'Light bounce',
      desc: '原地轻跳一次，落地屈膝。',
      region: 'full',
      need: 'full',
      posture: 'standing',
      chair: false,
      diff: 2,
      phraseZh: '她在原地轻跳一次，落地时屈膝',
      phraseEn: 'she bounces lightly in place and lands with soft knees'
    },
    {
      id: 'quarter_turn',
      name: '四分之一转',
      nameEn: 'Quarter turn',
      desc: '向左转四分之一圈。',
      region: 'full',
      need: 'full',
      posture: 'standing',
      chair: false,
      diff: 2,
      phraseZh: '她向左转四分之一圈',
      phraseEn: 'she turns a quarter to the left'
    },
    {
      id: 'slow_turn',
      name: '慢转身',
      nameEn: 'Slow turn',
      desc: '缓慢转身并重新面对镜头。',
      region: 'full',
      need: 'full',
      posture: 'standing',
      chair: false,
      diff: 2,
      phraseZh: '她缓慢转身并重新面对镜头',
      phraseEn: 'she turns slowly and faces the camera again'
    },
    {
      id: 'controlled_spin',
      name: '受控整圈旋转',
      nameEn: 'Controlled spin',
      desc: '完成一次受控的整圈旋转。',
      region: 'full',
      need: 'full',
      posture: 'standing',
      chair: false,
      diff: 3,
      phraseZh: '她完成一次受控的整圈旋转',
      phraseEn: 'she completes one controlled full spin'
    },

    /* chair / seated */
    {
      id: 'leg_cross',
      name: '交叠双腿',
      nameEn: 'Cross legs',
      desc: '坐在椅子上交叠双腿。',
      region: 'seated',
      need: 'full',
      posture: 'seated',
      chair: true,
      diff: 1,
      phraseZh: '她交叠双腿',
      phraseEn: 'she crosses her legs'
    },
    {
      id: 'change_legs',
      name: '换腿上叠',
      nameEn: 'Switch legs',
      desc: '换另一条腿在上。',
      region: 'seated',
      need: 'full',
      posture: 'seated',
      chair: true,
      diff: 2,
      phraseZh: '她换另一条腿在上',
      phraseEn: 'she switches which leg is on top'
    },
    {
      id: 'hand_chair',
      name: '手沿椅背',
      nameEn: 'Hand along chair back',
      desc: '一只手沿椅背缓慢滑动。',
      region: 'seated',
      need: 'waist',
      posture: 'seated',
      chair: true,
      diff: 2,
      phraseZh: '她一只手沿椅背缓慢滑动',
      phraseEn: 'she slides one hand along the chair back'
    }
  ],

  presets: [
    {
      id: 'sweet_beat',
      name: '甜辣卡点',
      nameEn: 'Sweet beat',
      desc: '点步、顶胯、手臂 wave，甜辣卡点动作风格。',
      genreId: 'douyin',
      bpm: 120,
      moves: ['step_touch', 'hip_pop', 'arm_wave']
    },
    {
      id: 'girlgroup_fancam',
      name: '女团 fancam',
      nameEn: 'Girl group fancam',
      desc: '侧步、肩部 pop、指镜头、四分之一转。',
      genreId: 'girlgroup_stage',
      bpm: 120,
      moves: ['side_step', 'shoulder_pop', 'point_camera', 'quarter_turn']
    },
    {
      id: 'jazz_groove',
      name: '爵士律动',
      nameEn: 'Jazz groove',
      desc: '胯部画圈、身体波浪、手穿发、交叉步。',
      genreId: 'jazz',
      bpm: 100,
      moves: ['hip_circle', 'body_wave', 'hand_hair', 'cross_step']
    },
    {
      id: 'slow_cool',
      name: '御姐慢舞',
      nameEn: 'Cool slow groove',
      desc: '重心换胯、手穿发、身体波浪、向前一步。',
      genreId: 'slow_cool',
      bpm: 85,
      moves: ['hip_shift', 'hand_hair', 'body_wave', 'step_forward']
    },
    {
      id: 'chair_dance',
      name: '椅子舞',
      nameEn: 'Chair dance',
      desc: '交叠腿、肩部滚动、手沿椅背、后仰。',
      genreId: 'chair',
      bpm: 90,
      moves: ['leg_cross', 'shoulder_roll', 'hand_chair', 'lean_back']
    },
    {
      id: 'bedroom_playful',
      name: '卧室俏皮',
      nameEn: 'Bedroom playful',
      desc: '轻跳、摆胯、指镜头，俏皮慢拍的卧室感动作。',
      genreId: 'douyin',
      bpm: 105,
      moves: ['bounce', 'hip_sway', 'point_camera']
    },
    {
      id: 'street_groove',
      name: '街头 groove',
      nameEn: 'Street groove',
      desc: '肩部 pop、侧步、胸腔 pop，街头松弛律动。',
      genreId: 'street',
      bpm: 110,
      moves: ['shoulder_pop', 'side_step', 'chest_pop']
    },
    {
      id: 'stage_set',
      name: '舞台完整段',
      nameEn: 'Stage set',
      desc: '侧步、肩部 pop、身体波浪、手穿发、四分之一转。',
      genreId: 'girlgroup_stage',
      bpm: 125,
      moves: ['side_step', 'shoulder_pop', 'body_wave', 'hand_hair', 'quarter_turn']
    },
    {
      id: 'close_tease',
      name: '近景撩人',
      nameEn: 'Close-up tease',
      desc: '肩部滚动、手穿发、侧头，适合半身 / 特写。',
      genreId: 'slow_cool',
      bpm: 90,
      moves: ['shoulder_roll', 'hand_hair', 'head_tilt']
    },
    {
      id: 'fitness_groove',
      name: '健身律动',
      nameEn: 'Fitness groove',
      desc: '轻跳、顶胯、手臂 wave，健身节拍律动。',
      genreId: 'fitness',
      bpm: 115,
      moves: ['bounce', 'hip_pop', 'arm_wave']
    }
  ],

  regions: {
    head: '头 / 眼神',
    shoulder: '肩',
    torso: '胸 / 躯干',
    hip: '腰 / 胯',
    arm: '手臂',
    leg: '腿 / 脚',
    full: '全身',
    seated: '坐姿'
  }
};

if (typeof module !== 'undefined' && module.exports) {
  module.exports = HOT_DANCE_DATA;
}
if (typeof window !== 'undefined') {
  window.HOT_DANCE_DATA = HOT_DANCE_DATA;
}
