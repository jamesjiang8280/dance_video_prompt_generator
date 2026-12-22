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
      aspects: ['9:16', '3:4', '2:3', '1:1', '16:9', '4:3', '3:2', '21:9'],
      audio: true,
      refModes: ['none', 'first_frame', 'last_frame', 'first_and_last', 'character', 'multi_ref', 'video_motion'],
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
    },
    {
      id: 'low_angle_power',
      name: '低角度力量三段',
      nameEn: 'Low-angle power / three beats',
      desc: '仰拍建立气场，膝上推进，特写收眼神；适合御姐与舞台。',
      badge: '低角度',
      shots: [
        { role: '低机位建立', framing: 'full', cameraId: 'tilt_up', position: 'center', transition: 'cut', focus: '从低处揭示全身与气场', handoff: '她站定在画面中央，视线压向镜头' },
        { role: '动作推进', framing: 'knee', cameraId: 'arc', position: 'center', transition: 'whip_pan', focus: '腰胯与肩线的错开', handoff: '她转到面向镜头' },
        { role: '眼神定格', framing: 'close', cameraId: 'slow_push', position: 'center', transition: 'focus_pull', focus: '眼神与嘴角最后收住', handoff: '表情停在清晰的 ending pose' }
      ]
    },
    {
      id: 'mirror_depth',
      name: '镜面纵深四拍',
      nameEn: 'Mirror depth / four beats',
      desc: '用镜面或反光地面扩展空间，四拍逐步收近。',
      badge: '纵深',
      shots: [
        { role: '纵深建立', framing: 'full', cameraId: 'static', position: 'center', transition: 'cut', focus: '人物与镜面/反光的关系', handoff: '她在空间中的位置明确' },
        { role: '半身推进', framing: 'waist', cameraId: 'slow_push', position: 'center', transition: 'match', focus: '肩颈与服装反光', handoff: '她转向镜头方向' },
        { role: '动作展开', framing: 'knee', cameraId: 'slow_truck', position: 'right', transition: 'occlusion', focus: '横向律动与镜像同步', handoff: '她回到画面右侧' },
        { role: '近景收尾', framing: 'close', cameraId: 'pull_back', position: 'center', transition: 'cut', focus: '眼神与镜中倒影', handoff: '停在最终表情' }
      ]
    },
    {
      id: 'breathing_hold',
      name: '呼吸留白三段',
      nameEn: 'Breathing hold / three beats',
      desc: '少切镜头，靠机内变化与呼吸感推进。',
      badge: '留白',
      shots: [
        { role: '建立并停留', framing: 'full', cameraId: 'static', position: 'center', transition: 'cut', focus: '空间、光线与站姿一次交代', handoff: '她从静态进入律动' },
        { role: '机内推进', framing: 'waist', cameraId: 'slow_push', position: 'center', transition: 'flow', focus: '焦点从身体转到手部', handoff: '动作收在半身构图' },
        { role: '收束特写', framing: 'close', cameraId: 'static', position: 'center', transition: 'match', focus: '眼神与呼吸的最后一拍', handoff: '停在清晰的 ending pose' }
      ]
    },
    {
      id: 'drop_build',
      name: '蓄力 → 爆发 → 定格',
      nameEn: 'Build / drop / freeze',
      desc: '副歌前蓄力、drop 爆发、结尾定格；适合卡点舞曲。',
      badge: '副歌爆发',
      shots: [
        { role: '蓄力近景', framing: 'waist', cameraId: 'slow_push', position: 'center', transition: 'cut', focus: '蓄力阶段的克制律动与眼神', handoff: '她压低重心准备爆发' },
        { role: '爆发全身', framing: 'full', cameraId: 'whip_pan', position: 'center', transition: 'flash', focus: 'drop 上的全身爆发动作', handoff: '动作在重拍上完全展开' },
        { role: '高能环绕', framing: 'knee', cameraId: 'orbit', position: 'center', transition: 'cut', focus: '环绕中的腰胯与手臂线条', handoff: '她转回面向镜头' },
        { role: '定格收尾', framing: 'close', cameraId: 'static', position: 'center', transition: 'focus_pull', focus: '最后重拍的定格与眼神', handoff: '停在清晰的 ending pose' }
      ]
    },
    {
      id: 'versace_glam',
      name: '时尚大片三段',
      nameEn: 'Fashion glamour / three beats',
      desc: '高定姿态、细节特写与转身定格；适合 Vogue 与高跟舞。',
      badge: '时尚大片',
      shots: [
        { role: '姿态建立', framing: 'full', cameraId: 'dolly_zoom', position: 'thirds_left', transition: 'cut', focus: '全身造型与几何手臂线条', handoff: '她站定在三分点' },
        { role: '细节特写', framing: 'close', cameraId: 'slow_push', position: 'center', transition: 'match', focus: '妆容、配饰与手部细节', handoff: '手部动作收在清晰姿势' },
        { role: '转身定格', framing: 'knee', cameraId: 'arc', position: 'center', transition: 'fade', focus: '转身中的轮廓与ending pose', handoff: '停在最终表情' }
      ]
    },
    {
      id: 'rooftop_breeze',
      name: '天台呼吸四拍',
      nameEn: 'Rooftop breathing / four beats',
      desc: '开阔空间里的大动作与留白，适合天台与户外。',
      badge: '天台留白',
      shots: [
        { role: '空间建立', framing: 'full', cameraId: 'crane', position: 'depth_center', transition: 'cut', focus: '天际线与人物在天台的位置', handoff: '她在空间中的位置明确' },
        { role: '顺风动作', framing: 'knee', cameraId: 'steadicam', position: 'center', transition: 'flow', focus: '随风的长线条与发丝', handoff: '她转向镜头方向' },
        { role: '逆光特写', framing: 'waist', cameraId: 'slow_push', position: 'thirds_right', transition: 'cut', focus: '逆光下的轮廓与表情', handoff: '表情保持到下一镜' },
        { role: '远景收尾', framing: 'full', cameraId: 'pull_back', position: 'center', transition: 'fade', focus: '拉远中人物融入城市夜景', handoff: '停在清晰的最终构图' }
      ]
    }
  ],
  shotTransitions: [
    { id: 'cut', name: '硬切', nameEn: 'Cut', phraseZh: '切到', phraseEn: 'the camera cuts to', desc: '只在主体、空间或状态变化时切。' },
    { id: 'match', name: '姿态连贯', nameEn: 'Match cut', phraseZh: '以相同姿态自然接到', phraseEn: 'the shot flows into', desc: '用相似姿态或视线衔接，减少跳切感。' },
    { id: 'flow', name: '连续运镜', nameEn: 'Continuous move', phraseZh: '镜头连续运动接到', phraseEn: 'the camera continues moving into', desc: '不硬切，用一次运镜带到下一画面。' },
    { id: 'whip_pan', name: '甩镜转场', nameEn: 'Whip pan', phraseZh: '镜头快速甩到', phraseEn: 'whips across to', desc: '用快速横甩连接两个角度，能量感强。' },
    { id: 'occlusion', name: '遮挡转场', nameEn: 'Occlusion wipe', phraseZh: '人物掠过前景后接到', phraseEn: 'passes behind a foreground element and reveals', desc: '前景物体或身体短暂遮挡画面后揭示新镜头。' },
    { id: 'focus_pull', name: '焦点转场', nameEn: 'Rack focus transition', phraseZh: '焦点转到', phraseEn: 'rack-focuses onto', desc: '焦点离开当前主体，落到下一镜头主体。' },
    { id: 'fade', name: '淡入淡出', nameEn: 'Fade', phraseZh: '画面渐隐后接到', phraseEn: 'the image fades into', desc: '柔和过渡，适合段落分隔或情绪收束。' },
    { id: 'flash', name: '闪白转场', nameEn: 'Flash cut', phraseZh: '一记闪光后接到', phraseEn: 'flashes bright and cuts to', desc: '短促闪白遮住剪点，卡点能量强。' },
    { id: 'split', name: '分屏转场', nameEn: 'Split screen', phraseZh: '画面分成两半后接到', phraseEn: 'splits into two frames and reveals', desc: '并置两个视角或时间点，MV 常用。' },
    { id: 'motion_match', name: '动作匹配', nameEn: 'Motion match cut', phraseZh: '沿同一个动作自然接到', phraseEn: 'matches the motion and continues into', desc: '用相同的运动方向连接两个镜头。' },
    { id: 'mirror_shatter', name: '镜面碎裂', nameEn: 'Mirror shatter wipe', phraseZh: '镜面映出的画面碎裂后接到', phraseEn: 'shatters the mirrored reflection and reveals', desc: '镜面反射碎裂成碎片，随碎片散开揭示新镜头。' },
    { id: 'fire_to_night', name: '火光切夜', nameEn: 'Firelight-to-night cut', phraseZh: '火光铺满画面后切到夜景', phraseEn: 'fills the frame with firelight and cuts to', desc: '火光或暖光瞬间占满画面，再切到冷色夜景。' },
    { id: 'footstep_cut', name: '脚步对剪', nameEn: 'Footstep cut', phraseZh: '脚步落地的瞬间接到', phraseEn: 'cuts on the footfall into', desc: '脚步落在地面的一刻作为剪点，动作与节奏同步。' },
    { id: 'pupil_push', name: '瞳孔推入', nameEn: 'Pupil push-in', phraseZh: '推入瞳孔后接到', phraseEn: 'pushes into her pupil and transitions into', desc: '镜头推近眼睛，以瞳孔为入口进入下一画面。' },
    { id: 'lens_wipe', name: '镜头擦拭', nameEn: 'Lens wipe', phraseZh: '一道光掠过镜头后接到', phraseEn: 'is wiped clean by a passing light and reveals', desc: '光斑、水痕或手指掠过镜头，擦出下一镜头。' }
  ],

  cutRhythms: [
    { id: 'breath', name: '呼吸感长切', nameEn: 'Long breathing cuts', desc: '镜头停留久，只在强拍变化。', zh: '呼吸感剪辑：镜头停留更久，只在强拍切换', en: 'long, breathing cuts with changes only on strong accents' },
    { id: 'beat', name: '节拍卡点', nameEn: 'Beat-synced cuts', desc: '切点落在节拍网格上。', zh: '卡点剪辑：每次切换都落在节拍上', en: 'cuts land cleanly on the beat grid' },
    { id: 'escalate', name: '递进加速', nameEn: 'Accelerating cuts', desc: '越到结尾切得越密。', zh: '递进加速：镜头间隔逐渐缩短', en: 'cut intervals shorten progressively toward the final pose' },
    { id: 'staccato', name: '短促碎切', nameEn: 'Staccato cuts', desc: '短镜头快速更换视角。', zh: '短促碎切：快速更换角度与主体', en: 'short, staccato cuts with a clear change each time' },
    { id: 'on_movement', name: '动作中切', nameEn: 'Cut on movement', desc: '用运动掩盖剪点。', zh: '动作中切：用运动本身掩盖剪点', en: 'cut on motion so the movement hides the seam' },
    { id: 'hold', name: '留白慢切', nameEn: 'Held shots', desc: '少切，靠镜头内部变化推进。', zh: '留白慢切：靠镜头内部变化推进', en: 'few cuts, with variation inside each held shot' },
    { id: 'drop_beat', name: '重拍落点', nameEn: 'Drop-beat cuts', desc: '切点严格压在重拍与鼓点上。', zh: '重拍落点剪辑：每次切换都压在鼓点上', en: 'cuts landing exactly on the drop and downbeats' },
    { id: 'call_response', name: '动静呼应', nameEn: 'Call and response', desc: '动与静的镜头交替出现。', zh: '动静呼应：动态的快切与静态的长镜交替', en: 'alternating dynamic cuts and static held shots in call and response' },
    { id: 'build_release', name: '蓄力释放', nameEn: 'Build and release', desc: '逐渐加密到高潮后突然留白。', zh: '蓄力再释放：剪辑逐渐加密到高潮后突然留白', en: 'builds to a dense climax then releases into a held shot' }
  ],

  screenPositions: [
    { id: 'center', name: '画面中央', nameEn: 'Center frame', phraseZh: '人物位于画面中央', phraseEn: 'the woman is centered in frame' },
    { id: 'left', name: '画面左侧', nameEn: 'Frame left', phraseZh: '人物位于画面左侧', phraseEn: 'the woman is at frame left' },
    { id: 'right', name: '画面右侧', nameEn: 'Frame right', phraseZh: '人物位于画面右侧', phraseEn: 'the woman is at frame right' },
    { id: 'enter_left', name: '左侧入画', nameEn: 'Enters frame left', phraseZh: '她从画面左侧入画', phraseEn: 'she enters from frame left' },
    { id: 'enter_right', name: '右侧入画', nameEn: 'Enters frame right', phraseZh: '她从画面右侧入画', phraseEn: 'she enters from frame right' },
    { id: 'thirds_left', name: '左三分点', nameEn: 'Left third', phraseZh: '人物位于画面左三分线', phraseEn: 'the woman is positioned on the left third of the frame' },
    { id: 'thirds_right', name: '右三分点', nameEn: 'Right third', phraseZh: '人物位于画面右三分线', phraseEn: 'the woman is positioned on the right third of the frame' },
    { id: 'depth_center', name: '纵深中央', nameEn: 'Center of depth', phraseZh: '人物位于画面纵深的中央', phraseEn: 'the woman stands at the center of the frame\'s depth' },
    { id: 'foreground_pass', name: '前景掠过', nameEn: 'Passing foreground', phraseZh: '她从前景掠过后进入画面中央', phraseEn: 'she passes the foreground before settling at center frame' }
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
    },
    {
      id: 'video_motion',
      name: '参考视频动作',
      nameEn: 'Video motion reference',
      desc: '上传舞蹈视频与人物主角参考图；姿势与动作轨迹复刻视频，人物形象以主角参考图为准。',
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
    },
    {
      id: 'vogue',
      name: 'Vogue 姿态',
      nameEn: 'Vogue',
      desc: '手臂几何线条、定格与造型感，强调姿态。',
      bpm: 120,
      musicZh: 'Vogue house 节拍',
      musicEn: 'vogue house beat',
      heatHint: 3,
      moves: ['arm_wave', 'finger_jaw', 'hand_neck', 'torso_twist', 'freeze_pose'],
      color: '#b06ad0'
    },
    {
      id: 'heels',
      name: '高跟舞',
      nameEn: 'Heels dance',
      desc: '高跟鞋步伐、长线条与强势姿态。',
      bpm: 90,
      musicZh: '慢速 R&B 律动',
      musicEn: 'slow R&B groove',
      heatHint: 3,
      moves: ['step_forward', 'hip_shift', 'body_wave', 'quarter_turn', 'hair_flip'],
      color: '#a13b6e'
    },
    {
      id: 'afro',
      name: 'Afro 律动',
      nameEn: 'Afro dance',
      desc: '骨盆律动、弹跳与欢快的全身摆动。',
      bpm: 108,
      musicZh: 'Afrobeats 节奏',
      musicEn: 'Afrobeats rhythm',
      heatHint: 1,
      moves: ['hip_sway', 'hip_circle', 'bounce', 'shoulder_roll', 'step_touch'],
      color: '#d09a3f'
    },
    {
      id: 'commercial',
      name: '商业编舞',
      nameEn: 'Commercial dance',
      desc: 'MV 常见的干净大动作、队形感与强记忆点。',
      bpm: 118,
      musicZh: '流行舞曲',
      musicEn: 'commercial dance-pop track',
      heatHint: 2,
      moves: ['side_step', 'arm_wave', 'hip_pop', 'point_camera', 'quarter_turn'],
      color: '#4f9ec4'
    }
  ],

  /* 背景音乐风格库。follow_genre 跟随舞种的默认配乐；custom 由用户自填。 */
  musicStyles: [
    { id: 'follow_genre', name: '跟随舞种', nameEn: 'Follow dance genre', desc: '配乐风格跟随步骤 02 选择的舞种自动确定', color: '#8a8f98', auto: true },
    { id: 'use_audio_ref', name: '完全使用参考音频1', nameEn: 'Use reference audio 1 in full', desc: '成片音轨直接使用上传的参考音频 1（<Audio 1>），不另创作配乐', color: '#ff6b5a', useAudioRef: true },
    { id: 'slow_burn', name: '慢燃电子', nameEn: 'Slow-burn electronic', desc: '低频铺底、缓慢推进的现代电子律动', color: '#9a4d5e', musicZh: '慢速电子律动', musicEn: 'slow-burn electronic groove' },
    { id: 'dark_rnb', name: '暗调 R&B', nameEn: 'Dark R&B', desc: '慵懒、低沉、带颗粒感的中速 R&B', color: '#6d4b7a', musicZh: '暗调 R&B 律动', musicEn: 'dark, moody R&B groove' },
    { id: 'future_house', name: 'Future House', nameEn: 'Future House', desc: '干净的鼓点与现代电子音色，能量稳定', color: '#4f8e9f', musicZh: 'Future House 鼓点', musicEn: 'Future House beat' },
    { id: 'kpop_edm', name: 'K-pop 舞曲', nameEn: 'K-pop dance', desc: '明亮上扬、编曲饱满的女团舞曲', color: '#c06bff', musicZh: 'K-pop 电子舞曲', musicEn: 'K-pop electronic dance track' },
    { id: 'hiphop', name: '嘻哈鼓点', nameEn: 'Hip-hop beat', desc: '重鼓点与厚低频，节奏清晰', color: '#6d8a72', musicZh: '嘻哈鼓点', musicEn: 'hip-hop beat' },
    { id: 'cinematic', name: '电影氛围', nameEn: 'Cinematic', desc: '弦乐与合成器铺陈，情绪张力强', color: '#d8a64a', musicZh: '电影感氛围配乐', musicEn: 'cinematic ambient score' },
    { id: 'lofi', name: 'Lo-fi 慵懒', nameEn: 'Lo-fi chill', desc: '带底噪的松弛节拍，复古温暖', color: '#b07a52', musicZh: 'Lo-fi 慵懒节拍', musicEn: 'lo-fi chill beat' },
    { id: 'trap', name: 'Trap', nameEn: 'Trap', desc: '重 808 低频与密集 hi-hat，暗黑律动', color: '#7d4a9e', musicZh: 'Trap 808 律动', musicEn: 'trap beat with heavy 808s and rapid hi-hats' },
    { id: 'phonk', name: 'Phonk', nameEn: 'Phonk', desc: '粗粝 cowbell 与漂移低音，强记忆点', color: '#a04040', musicZh: 'Phonk 漂移节拍', musicEn: 'phonk beat with gritty cowbell and drifting bass' },
    { id: 'synthwave', name: '合成器浪潮', nameEn: 'Synthwave', desc: '复古合成器琶音与宽混响，80 年代未来感', color: '#5a5ad0', musicZh: 'Synthwave 合成器浪潮', musicEn: 'synthwave arpeggios with wide reverb' },
    { id: 'dnb', name: '鼓打贝斯', nameEn: 'Drum and bass', desc: '高速碎拍与厚低频，能量强', color: '#3f8f8f', musicZh: 'Drum and bass 高速碎拍', musicEn: 'fast drum-and-bass breaks' },
    { id: 'orchestral_epic', name: '史诗管弦', nameEn: 'Epic orchestral', desc: '弦乐与打击推向高潮，大气磅礴', color: '#c2a24a', musicZh: '史诗管弦配乐', musicEn: 'epic orchestral score with rising strings' },
    { id: 'custom', name: '自定义', nameEn: 'Custom', desc: '自己填写配乐风格描述', color: '#ff3d81', custom: true }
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

  visualMoods: [
    { id: 'naturalistic', name: '纪实现场', nameEn: 'Documentary / fancam', desc: '像现场偷拍，保留呼吸感与轻微不确定性。', zh: '纪实现场感，自然、不刻意', en: 'a naturalistic documentary or fancam mood', color: '#8a8f98' },
    { id: 'editorial', name: '时尚大片', nameEn: 'Fashion editorial', desc: '姿态明确、线条干净，像杂志内页。', zh: '时尚大片气质，线条干净', en: 'a polished fashion-editorial mood', color: '#c9b8b1' },
    { id: 'cinematic', name: '电影叙事', nameEn: 'Cinematic narrative', desc: '有前后因果与情绪留白，不只是动作展示。', zh: '电影叙事气质，有情绪留白', en: 'a cinematic, narrative mood', color: '#3e5860' },
    { id: 'music_video', name: 'MV 舞台', nameEn: 'Music video', desc: '造型感强、卡点清楚、灯光风格化。', zh: 'MV 舞台气质，风格化灯光与卡点', en: 'a stylized music-video performance mood', color: '#ff3d81' },
    { id: 'retro_video', name: '复古录像', nameEn: 'Retro analog video', desc: '轻微颗粒、柔和溢出，像旧磁带。', zh: '复古录像带气质，轻微颗粒', en: 'a retro analog-video mood with soft grain', color: '#8f6b4a' },
    { id: 'athletic', name: '运动纪实', nameEn: 'Athletic / sports', desc: '力量、汗水与真实重心，偏向运动摄影。', zh: '运动纪实质感，真实发力', en: 'an energetic athletic-sports mood', color: '#4f8e9f' },
    { id: 'high_key', name: '高调明亮', nameEn: 'High-key glamour', desc: '通透明亮、几乎没有硬阴影，广告与美妆大片感。', zh: '高调明亮的商业广告气质，肤色通透', en: 'a bright high-key commercial glamour mood with clean, luminous skin', color: '#d9c6bf' },
    { id: 'noir', name: '黑色电影', nameEn: 'Film noir', desc: '低调光、单侧硬阴影，冷艳神秘。', zh: '黑色电影般的低调光影与冷艳神秘气质', en: 'a film-noir low-key mood with hard single-side shadows', color: '#3f424a' },
    { id: 'vaporwave', name: '蒸汽波未来', nameEn: 'Vaporwave retro-future', desc: '霓虹、网格与复古未来主义，强风格化。', zh: '蒸汽波式的复古未来与霓虹气质', en: 'a vaporwave retro-futuristic mood with neon grids', color: '#9a5ad0' },
    { id: 'bw_editorial', name: '黑白时尚', nameEn: 'Monochrome editorial', desc: '去色后靠线条、明暗与姿态塑形。', zh: '黑白时尚大片气质，靠线条与明暗塑形', en: 'a monochrome fashion-editorial mood shaped by line and tonal contrast', color: '#5a5a5e' },
    { id: 'sunset_dream', name: '落日幻梦', nameEn: 'Sunset dream', desc: '暖雾、柔焦与金色余晖，梦幻松弛。', zh: '落日余晖下的梦幻柔和气质', en: 'a dreamy sunset mood with warm haze and soft focus', color: '#d98a62' }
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
    },
    {
      id: 'eyebrow_raise',
      name: '挑眉一瞥',
      nameEn: 'Raised-brow glance',
      desc: '一眉轻挑，带一点挑衅的戏剧感。',
      zh: '轻挑一边眉毛，眼神带一点挑衅',
      en: 'one eyebrow raised, a teasing, defiant look'
    },
    {
      id: 'eyes_closed',
      name: '闭眼沉浸',
      nameEn: 'Eyes closed, immersed',
      desc: '闭眼感受音乐，适合慢舞与副歌。',
      zh: '轻轻闭上眼睛，沉浸在音乐里',
      en: 'her eyes closed, lost in the music'
    },
    {
      id: 'over_shoulder',
      name: '回眸一瞥',
      nameEn: 'Looking over the shoulder',
      desc: '侧身回望镜头，转身动作前的表情点。',
      zh: '侧过身，眼神从肩头回望镜头',
      en: 'looking back over her shoulder at the camera'
    },
    {
      id: 'lip_bite',
      name: '轻咬下唇',
      nameEn: 'Lip bite',
      desc: '下唇向内轻抿的静态唇形，俏皮张力，近景有效；提示词不写咬唇 / 齿间动作，避免模型生成叼物。',
      zh: '双唇轻轻闭合，下唇向内微抿，嘴角带一点俏皮的张力，嘴里空无一物，眼神看向镜头',
      en: 'her lips gently closed with the lower lip drawn slightly inward in a playful, sultry pout, mouth empty and relaxed, eyes on the camera'
    },
    {
      id: 'soft_smile_away',
      name: '含笑移开',
      nameEn: 'Smile, gaze away',
      desc: '嘴角带笑、视线移开，含蓄有故事。',
      zh: '唇角含一丝笑意，视线轻轻移开',
      en: 'a faint smile with her gaze drifting away'
    },
    {
      id: 'anger',
      name: '愤怒',
      nameEn: 'Anger',
      desc: '眉头锁紧、目光锐利、嘴角下压。',
      zh: '眉头锁紧，眉峰下压，眼神锐利直视前方，嘴唇紧抿，嘴角微向下',
      en: 'brows drawn tightly together with lowered brow peaks, a sharp direct gaze, lips pressed together with corners slightly down'
    },
    {
      id: 'confusion',
      name: '疑惑',
      nameEn: 'Confusion',
      desc: '单侧挑眉、视线偏移、嘴唇微张。',
      zh: '单侧眉峰轻抬，眼神微向旁侧，眼睑微开，嘴唇微张，下颌放松',
      en: 'one brow slightly raised, gaze drifting sideways, eyelids slightly open, lips parted, jaw relaxed'
    },
    {
      id: 'happy',
      name: '开心',
      nameEn: 'Happy',
      desc: '眉眼舒展、嘴角上扬的自然微笑。',
      zh: '眉眼舒展，眼神温柔，嘴角上扬，嘴唇微翘，呈自然微笑',
      en: 'relaxed brows and eyes, a gentle gaze, mouth corners lifted in a natural smile'
    },
    {
      id: 'nervous',
      name: '紧张',
      nameEn: 'Nervous',
      desc: '目光游移、嘴唇轻抿、下颌微收。',
      zh: '眉头轻皱，目光游移，嘴唇轻抿，下颌微收，显得紧张不安',
      en: 'brows lightly knit, a restless wandering gaze, lips lightly pressed together, mouth closed and empty, visibly anxious'
    },
    {
      id: 'surprise',
      name: '惊讶',
      nameEn: 'Surprise',
      desc: '双眉抬起、眼睛睁大、嘴巴微张。',
      zh: '双眉抬起，眼睛睁大，嘴巴微张，表情惊讶，充满震惊感',
      en: 'both brows raised, eyes widened, mouth slightly open, a startled and shocked expression'
    },
    {
      id: 'sadness',
      name: '难过',
      nameEn: 'Sadness',
      desc: '眼神黯淡、嘴角下垂、眼眶微红。',
      zh: '眉头上扬，眼神黯淡，嘴唇下垂，眼眶微红，流露难过与委屈',
      en: 'inner brows lifted, dimmed eyes, lips turned down, slightly reddened eye contours, a sorrowful look'
    },
    {
      id: 'hidden_emotion',
      name: '隐藏情绪',
      nameEn: 'Hidden emotion',
      desc: '表面微笑、眼神失落的内外反差。',
      zh: '表面带着微笑，眼神失落，嘴角勉强上扬，掩饰内心的难过与疲惫',
      en: 'a surface smile with lost eyes and forced mouth corners, concealing inner sadness and fatigue'
    },
    {
      id: 'delight',
      name: '惊喜',
      nameEn: 'Delight',
      desc: '双眉抬起、眼中有期待的光。',
      zh: '双眉抬起，眼睛睁大，嘴巴微张，流露出惊喜与期待',
      en: 'both brows lifted, eyes widened, mouth parted, showing delighted anticipation'
    },
    {
      id: 'shyness',
      name: '害羞',
      nameEn: 'Shyness',
      desc: '脸颊微红、眼神躲闪、嘴角轻抿。',
      zh: '脸颊微红，眼神躲闪，嘴角轻抿，表现出害羞与柔情',
      en: 'slightly flushed cheeks, darting eyes, lightly pressed lips, a shy and tender expression'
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
    },
    {
      id: 'rhinestone_bodysuit',
      name: '水钻舞台连体衣',
      nameEn: 'Rhinestone stage bodysuit',
      desc: '密镶水钻、贴身剪裁；舞台灯下闪耀。',
      zh: '密镶水钻的贴身舞台连体衣，配高跟鞋',
      en: 'a form-fitting rhinestone-encrusted stage bodysuit with heels',
      color: '#b9a7d6',
      swatch: 'linear-gradient(135deg,#e4d8f5,#5a4680)'
    },
    {
      id: 'neon_track',
      name: '荧光运动套装',
      nameEn: 'Neon track set',
      desc: '荧光色运动套装，夜店与街拍能量感。',
      zh: '荧光色运动夹克与紧身裤，配运动鞋',
      en: 'a neon track jacket and matching leggings with sneakers',
      color: '#c6e04a',
      swatch: 'linear-gradient(135deg,#e6ff7a,#4a6b1f)'
    },
    {
      id: 'corset_skirt',
      name: '束身胸衣 + 短裙',
      nameEn: 'Corset and mini skirt',
      desc: '结构束身、蓬松短裙，戏剧化轮廓。',
      zh: '结构感束身胸衣，蓬松短裙，配及膝长靴',
      en: 'a structured corset, a voluminous mini skirt, and knee-high boots',
      color: '#8f3350',
      swatch: 'linear-gradient(135deg,#d16a8c,#3a1424)'
    },
    {
      id: 'metro_utilitarian',
      name: '机能工装套装',
      nameEn: 'Techwear utility set',
      desc: '多口袋、绑带与防水面料，都市机能感。',
      zh: '深色机能风多口袋外套、束脚裤与战术靴',
      en: 'a dark techwear utility jacket, cargo trousers, and tactical boots',
      color: '#4a5450',
      swatch: 'linear-gradient(135deg,#7d8a82,#1c211f)'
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
    },
    {
      id: 'braids',
      name: '拳击辫',
      nameEn: 'Boxer braids',
      desc: '双编发贴头皮，街舞与运动感强。',
      zh: '贴头皮的拳击辫，利落有力量感',
      en: 'tight boxer braids, sharp and athletic'
    },
    {
      id: 'space_buns',
      name: '双丸子头',
      nameEn: 'Space buns',
      desc: '俏皮双丸子，卡点弹跳明显。',
      zh: '俏皮的双丸子头，随动作弹跳',
      en: 'playful space buns that bounce with the beat'
    },
    {
      id: 'slick_bun',
      name: '油头低髻',
      nameEn: 'Sleek low bun',
      desc: '贴服光亮、低发髻，冷艳高级。',
      zh: '服帖光亮的低发髻，冷艳高级',
      en: 'a sleek, glossy low bun, cool and refined'
    },
    {
      id: 'color_streaks',
      name: '挑染长发',
      nameEn: 'Highlighted long hair',
      desc: '亮色挑染随甩发产生色彩流动。',
      zh: '带亮色挑染的长发，甩动时色彩流动',
      en: 'long hair with bright streaks that flash as it swings'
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
    },
    {
      id: 'graphic_liner',
      name: '几何眼线',
      nameEn: 'Graphic eyeliner',
      desc: '粗描与上挑眼线，时尚大片感。',
      zh: '利落的几何眼线，时尚大片感',
      en: 'bold graphic eyeliner with a sharp editorial finish'
    },
    {
      id: 'glossier',
      name: '镜面水光',
      nameEn: 'Glazed skin and lips',
      desc: '高光泽底妆与镜面唇，舞台反光强。',
      zh: '高度水光的底妆与镜面唇，灯光下反光明显',
      en: 'glazed, dewy skin with a high-shine lip that catches the light'
    },
    {
      id: 'mono_chrome',
      name: '单色系妆',
      nameEn: 'Monochrome makeup',
      desc: '眼唇同色系，干净统一的高级妆。',
      zh: '眼妆与唇妆统一色系，干净高级',
      en: 'monochrome makeup with eyes and lips in one tonal family'
    },
    {
      id: 'fresh_bare',
      name: '裸感清透',
      nameEn: 'Fresh bare skin',
      desc: '近乎素颜的干净妆，突出真实肤质。',
      zh: '近乎素颜的清透妆，突出真实肤质',
      en: 'a fresh, barely-there look with natural skin texture'
    }
  ],

  fabrics: [
    { id: 'matte', name: '哑光面料', nameEn: 'Matte fabric', desc: '不抢光，轮廓稳定。', zh: '哑光面料，不反光', en: 'matte, non-reflective fabric' },
    { id: 'satin', name: '丝缎微光', nameEn: 'Satin sheen', desc: '随动作产生柔和高光。', zh: '丝缎面料，带柔和反光', en: 'satin fabric with soft specular highlights' },
    { id: 'sequin', name: '亮片反光', nameEn: 'Sequined', desc: '舞台灯下颗粒闪烁。', zh: '亮片面料，随灯光闪烁', en: 'sequined surfaces that catch stage light' },
    { id: 'leather', name: '皮革硬光', nameEn: 'Sleek leather', desc: '高光边界清晰，线条利落。', zh: '皮革面料，高光边界清晰', en: 'sleek leather with sharp, defined highlights' },
    { id: 'mesh', name: '网纱层叠', nameEn: 'Sheer mesh layers', desc: '轻、透、随身体起伏。', zh: '网纱层叠，轻盈通透', en: 'sheer mesh layers with soft transparency' },
    { id: 'metallic', name: '金属涂层', nameEn: 'Metallic coating', desc: '强反光，未来感。', zh: '金属涂层面料，强烈反光', en: 'metallic coated fabric with hard specular highlights' },
    { id: 'chiffon', name: '雪纺飘逸', nameEn: 'Flowing chiffon', desc: '轻盈透明，随动作飘动。', zh: '轻盈的雪纺面料，随动作飘动', en: 'light, sheer chiffon that flows with movement' },
    { id: 'velvet', name: '丝绒吸光', nameEn: 'Rich velvet', desc: '吸光厚重，随角度变明暗。', zh: '厚重丝绒，随角度呈现明暗变化', en: 'rich velvet that shifts between light and dark with the angle' },
    { id: 'patent', name: '漆皮高光', nameEn: 'Patent gloss', desc: '镜面高光，边界锐利。', zh: '漆皮面料，镜面般锐利高光', en: 'patent material with mirror-sharp highlights' },
    { id: 'lace', name: '镂空蕾丝', nameEn: 'Openwork lace', desc: '纹理丰富，近景有细节。', zh: '镂空蕾丝面料，纹理丰富', en: 'openwork lace with intricate texture' }
  ],

  accessories: [
    { id: 'none', name: '不加配饰', nameEn: 'No accessory', desc: '保持造型干净。', zh: '', en: '' },
    { id: 'waist_chain', name: '腰链', nameEn: 'Waist chain', desc: '随胯部律动摆动。', zh: '一条细腰链随胯部摆动', en: 'a delicate waist chain that swings with her hips' },
    { id: 'gloves', name: '长手套', nameEn: 'Long gloves', desc: '拉长手臂线条。', zh: '长手套拉长手臂线条', en: 'long gloves that extend her arm lines' },
    { id: 'boots', name: '高筒靴', nameEn: 'Tall boots', desc: '强调步法与站姿。', zh: '高筒靴强调腿部线条与步法', en: 'tall boots that emphasize her stance and footwork' },
    { id: 'earrings', name: '长耳饰', nameEn: 'Long earrings', desc: '转身与甩发时有亮点。', zh: '长耳饰随头部动作轻摆', en: 'long earrings that swing with her head' },
    { id: 'hair_ribbon', name: '发带 / 丝带', nameEn: 'Hair ribbon', desc: '增加发丝动势。', zh: '发间丝带随动作飘动', en: 'a ribbon in her hair that trails with movement' },
    { id: 'body_chain', name: '身体链', nameEn: 'Body chain', desc: '沿躯干线条闪烁。', zh: '一条细身体链沿躯干线条闪烁', en: 'a delicate body chain glinting along her torso' },
    { id: 'oversized_shades', name: '夸张墨镜', nameEn: 'Oversized shades', desc: '近景与转身时的造型亮点。', zh: '一副夸张墨镜，转身时成为造型亮点', en: 'oversized sunglasses as a bold style accent' },
    { id: 'arm_cuffs', name: '叠戴臂环', nameEn: 'Stacked arm cuffs', desc: '强调手臂线条与节奏。', zh: '叠戴的金属臂环强调手臂线条', en: 'stacked metal arm cuffs accentuating her arms' },
    { id: 'waist_sash', name: '飘带腰封', nameEn: 'Flowing waist sash', desc: '长飘带随胯部律动甩动。', zh: '一条长飘带系在腰间，随胯部律动甩动', en: 'a long waist sash that trails with her hip movement' }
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
    },
    {
      id: 'rooftop',
      name: '城市天台',
      nameEn: 'Rooftop',
      desc: '夜色天际线、城市灯光与开阔风。',
      zh: '夜晚的城市天台，远处天际线与霓虹灯光',
      en: 'a city rooftop at night with a skyline and neon lights',
      color: '#3a3f5c',
      swatch: 'linear-gradient(135deg,#5a6a9c,#181a2b)'
    },
    {
      id: 'parking_garage',
      name: '地下车库',
      nameEn: 'Parking garage',
      desc: '混凝土立柱、荧光灯管与冷反射。',
      zh: '空旷地下车库，混凝土立柱与冷色荧光灯',
      en: 'an empty parking garage with concrete pillars and cold fluorescent tubes',
      color: '#4a4a52',
      swatch: 'linear-gradient(135deg,#8a8a96,#1e1e24)'
    },
    {
      id: 'neon_alley',
      name: '霓虹小巷',
      nameEn: 'Neon alley',
      desc: '窄巷、招牌霓虹与雨后反光地面。',
      zh: '雨后的霓虹小巷，招牌灯光映在潮湿地面',
      en: 'a narrow neon alley with wet pavement reflecting the signs',
      color: '#7a2f6e',
      swatch: 'linear-gradient(135deg,#ff3d9a,#1c2a4a)'
    },
    {
      id: 'industrial',
      name: '工业厂房',
      nameEn: 'Industrial warehouse',
      desc: '高挑空间、钢架与硬朗逆光。',
      zh: '高挑的工业厂房，钢架结构与硬朗逆光',
      en: 'a lofty industrial warehouse with steel frames and hard backlight',
      color: '#5c564d',
      swatch: 'linear-gradient(135deg,#9c9384,#24221f)'
    }
  ],

  lightingGroups: [
    { id: 'basic', name: '基础光照', nameEn: 'Basic' },
    { id: 'cinematic', name: '电影氛围', nameEn: 'Cinematic' },
    { id: 'creative', name: '特殊创意', nameEn: 'Creative' }
  ],

  lightingAliases: {
    candle: 'window',
    cool_studio: 'front_light',
    butterfly: 'overhead',
    ring_light: 'front_light'
  },

  lightings: [
    {
      id: 'softbox',
      name: '柔光',
      nameEn: 'Soft light',
      group: 'basic',
      desc: '柔和均匀，阴影过渡自然，适合特写与美妆。',
      zh: '柔光箱主光，光线柔和均匀，阴影过渡自然，肤色干净',
      en: 'soft, even light with gentle shadow transitions and clean skin',
      color: '#d9c7c4',
      swatch: 'linear-gradient(135deg,#f1dddd,#a7878e)'
    },
    {
      id: 'hard_side',
      name: '硬光',
      nameEn: 'Hard light',
      group: 'basic',
      desc: '光线集中、边缘锐利，突出轮廓与质感。',
      zh: '硬光，光线集中、边缘锐利，明暗反差强烈，突出五官轮廓',
      en: 'hard, focused light with sharp edges and strong contrast that defines the facial structure',
      color: '#a57a64',
      swatch: 'linear-gradient(135deg,#d79a78,#241411)'
    },
    {
      id: 'warm_back',
      name: '逆光',
      nameEn: 'Backlight',
      group: 'basic',
      desc: '光源在主体后方，形成发光轮廓与通透感。',
      zh: '逆光，光源位于主体后方，形成金色发光轮廓与通透感',
      en: 'backlight from behind the subject, creating a glowing rim and a sense of translucency',
      color: '#d78052',
      swatch: 'linear-gradient(135deg,#ffb36b,#40251a)'
    },
    {
      id: 'side_light',
      name: '侧光',
      nameEn: 'Side light',
      group: 'basic',
      desc: '从侧面照射，强化五官立体感与戏剧性明暗。',
      zh: '侧光，光线从主体侧面照射，强化面部立体感与戏剧性明暗',
      en: 'side light from one side, sculpting facial depth with dramatic light and shadow',
      color: '#b98a6b',
      swatch: 'linear-gradient(135deg,#e2a97a,#2b1a14)'
    },
    {
      id: 'front_light',
      name: '顺光',
      nameEn: 'Front light',
      group: 'basic',
      desc: '从镜头方向照射，画面明亮清晰、阴影少。',
      zh: '顺光，光线从镜头方向照射主体，画面明亮清晰，阴影很少',
      en: 'frontal light from the camera direction, bright and clear with minimal shadows',
      color: '#c2c6cb',
      swatch: 'linear-gradient(135deg,#eef1f5,#6b7280)'
    },
    {
      id: 'overhead',
      name: '顶光',
      nameEn: 'Top light',
      group: 'basic',
      desc: '从上方照射，突出头肩轮廓，背景压暗。',
      zh: '顶光，光线从主体上方照射，突出头部和肩部轮廓，背景压暗',
      en: 'top light from above, emphasizing the head and shoulder line against a darkened background',
      color: '#6f2a7c',
      swatch: 'linear-gradient(135deg,#b54ed1,#150b1b)'
    },
    {
      id: 'under_light',
      name: '底光',
      nameEn: 'Under light',
      group: 'basic',
      desc: '从下方照射，反常阴影，悬疑科幻感。',
      zh: '底光，光线从主体下方照射，产生自下而上的反常阴影，悬疑科幻感',
      en: 'underlighting from below, casting upward shadows for an eerie, sci-fi mood',
      color: '#6b6ba8',
      swatch: 'linear-gradient(135deg,#9a9ad6,#1a1a2e)'
    },
    {
      id: 'three_point',
      name: '三点布光',
      nameEn: 'Three-point lighting',
      group: 'basic',
      desc: '主光、补光、轮廓光组合，立体有层次。',
      zh: '主光、补光和轮廓光组合，塑造立体、自然且富有层次的主体',
      en: 'three-point lighting with key, fill and rim lights, shaping a dimensional and layered subject',
      color: '#9b8fb5',
      swatch: 'linear-gradient(135deg,#d8cbe8,#3a2f4a)'
    },
    {
      id: 'window',
      name: '环境光',
      nameEn: 'Ambient light',
      group: 'basic',
      desc: '利用场景自然光或窗光，增强真实感与空间氛围。',
      zh: '环境光，利用场景自然光或窗光，增强画面真实感与空间氛围',
      en: 'ambient light from the scene such as window light, adding realism and spatial atmosphere',
      color: '#cfc5b4',
      swatch: 'linear-gradient(135deg,#fff0d8,#8f8378)'
    },
    {
      id: 'volumetric',
      name: '体积光',
      nameEn: 'Volumetric light',
      group: 'cinematic',
      desc: '光穿过烟雾尘埃形成可见光束，空间纵深强。',
      zh: '体积光穿过空气中的烟雾或尘埃，形成可见光束，增强空间纵深感',
      en: 'volumetric light through smoke or dust in the air, forming visible beams with deep spatial layers',
      color: '#7fa6b8',
      swatch: 'linear-gradient(135deg,#cfe8f5,#2b4655)'
    },
    {
      id: 'god_rays',
      name: '耶稣光',
      nameEn: 'God rays',
      group: 'cinematic',
      desc: '光穿过云层或缝隙形成放射状光束，神圣梦幻。',
      zh: '耶稣光穿过云层、树叶或建筑缝隙，形成放射状光束，神圣梦幻',
      en: 'god rays streaming through clouds, leaves or architectural gaps, radiant and dreamlike',
      color: '#e0b46a',
      swatch: 'linear-gradient(135deg,#ffe3a3,#6b4a1e)'
    },
    {
      id: 'lens_flare',
      name: '镜头光晕',
      nameEn: 'Lens flare',
      group: 'cinematic',
      desc: '强光入镜产生光斑光环，电影镜头质感。',
      zh: '强光进入镜头产生光斑、光环或横向炫光，增强电影镜头质感',
      en: 'lens flare with bright spots, halos and horizontal streaks, a cinematic lens feel',
      color: '#b48fd8',
      swatch: 'linear-gradient(135deg,#ffd6f5,#5a3a8c)'
    },
    {
      id: 'golden',
      name: '黄金时刻',
      nameEn: 'Golden hour',
      group: 'cinematic',
      desc: '暖金色阳光，温暖浪漫、治愈氛围。',
      zh: '黄金时刻的暖金色阳光，营造温暖、浪漫、治愈的氛围',
      en: 'golden hour sunlight, warm and romantic with a healing atmosphere',
      color: '#d9904e',
      swatch: 'linear-gradient(135deg,#ffc16e,#6b4b38)'
    },
    {
      id: 'blue_hour',
      name: '蓝调光',
      nameEn: 'Blue hour',
      group: 'cinematic',
      desc: '冷蓝色环境光，冷静忧郁、静谧电影感。',
      zh: '蓝调时刻的冷蓝色环境光，塑造冷静、忧郁、静谧的电影氛围',
      en: 'blue hour ambient light, cool and melancholic with a quiet cinematic mood',
      color: '#4a6fa5',
      swatch: 'linear-gradient(135deg,#8fb8e8,#1a2a4a)'
    },
    {
      id: 'chiaroscuro',
      name: '明暗对比',
      nameEn: 'Chiaroscuro',
      group: 'cinematic',
      desc: '强明暗对比、暗部层次深，突出情绪与戏剧张力。',
      zh: '强烈的亮部与暗部对比，暗部层次深，突出人物情绪与戏剧张力',
      en: 'strong contrast between light and shadow with rich shadow detail, heightening emotion and dramatic tension',
      color: '#8a7a72',
      swatch: 'linear-gradient(135deg,#c9b5a5,#181210)'
    },
    {
      id: 'silhouette',
      name: '剪影光',
      nameEn: 'Silhouette',
      group: 'cinematic',
      desc: '主体背后强光形成暗色轮廓，突出动作与形体。',
      zh: '利用主体背后的强光，使人物呈现暗色轮廓，突出动作和形体美感',
      en: 'strong backlight turning the subject into a dark silhouette, emphasizing movement and form',
      color: '#c07a4a',
      swatch: 'linear-gradient(135deg,#ffb56b,#1a1008)'
    },
    {
      id: 'haze',
      name: '雾化光',
      nameEn: 'Haze lighting',
      group: 'cinematic',
      desc: '薄雾扩散光线，光影柔和朦胧，层次增强。',
      zh: '薄雾扩散光线，使光影更加柔和，增强空间层次和朦胧感',
      en: 'haze diffusing the light into a soft glow, adding layers and a dreamy mistiness',
      color: '#b0b8c2',
      swatch: 'linear-gradient(135deg,#e8eef5,#5a6472)'
    },
    {
      id: 'neon',
      name: '霓虹光',
      nameEn: 'Neon lighting',
      group: 'cinematic',
      desc: '高饱和彩色霓虹，科技感与赛博朋克风格。',
      zh: '高饱和度的彩色霓虹光源，打造科技感、未来感和赛博朋克视觉风格',
      en: 'highly saturated neon lighting, futuristic and cyberpunk in feel',
      color: '#e32e9a',
      swatch: 'linear-gradient(135deg,#ff2d8a,#2a6dff)'
    },
    {
      id: 'dappled',
      name: '斑驳光',
      nameEn: 'Dappled light',
      group: 'creative',
      desc: '树叶窗格遮挡形成不规则明暗光斑。',
      zh: '光线经过树叶、窗格等遮挡物，在主体表面形成不规则的明暗光斑',
      en: 'dappled light through leaves or lattices, casting irregular patterns of light across the subject',
      color: '#a8b57a',
      swatch: 'linear-gradient(135deg,#dbe6a8,#3f4a24)'
    },
    {
      id: 'venetian',
      name: '百叶窗光',
      nameEn: 'Venetian blind light',
      group: 'creative',
      desc: '百叶窗形成规律条纹阴影，神秘压抑悬疑。',
      zh: '光线穿过百叶窗形成规律的条纹阴影，营造神秘、压抑或悬疑氛围',
      en: 'venetian blind light casting regular striped shadows, mysterious and suspenseful',
      color: '#9a9a9a',
      swatch: 'linear-gradient(135deg,#e6e6e6,#2a2a2a)'
    },
    {
      id: 'spotlight',
      name: '聚光灯',
      nameEn: 'Spotlight',
      group: 'creative',
      desc: '集中光束照亮主体，突出视觉中心。',
      zh: '集中光束照亮特定主体，突出视觉中心，弱化周围环境',
      en: 'a focused spotlight on the subject, drawing the eye while softening the surroundings',
      color: '#d8c8a8',
      swatch: 'linear-gradient(135deg,#fff2cc,#4a3f28)'
    },
    {
      id: 'rim_light',
      name: '轮廓光',
      nameEn: 'Rim light',
      group: 'creative',
      desc: '后侧照射在边缘形成亮线，使主体与背景分离。',
      zh: '从主体后侧照射，在人物边缘形成明亮光线，使主体与背景分离',
      en: 'rim light from behind the subject, outlining the edges and separating her from the background',
      color: '#c9a0c0',
      swatch: 'linear-gradient(135deg,#ffd9f0,#4a2a55)'
    },
    {
      id: 'gel',
      name: '色片光',
      nameEn: 'Gel lighting',
      group: 'creative',
      desc: '彩色灯光或色片改变色调，用颜色塑造情绪。',
      zh: '通过彩色灯光或色片改变画面色调，利用红、蓝、紫等颜色塑造情绪',
      en: 'colored gel lighting in red, blue and violet, shifting the palette to shape the mood',
      color: '#b44fc0',
      swatch: 'linear-gradient(135deg,#ff6bd6,#3a1a8c)'
    },
    {
      id: 'light_painting',
      name: '光绘',
      nameEn: 'Light painting',
      group: 'creative',
      desc: '移动光源形成动态光轨，创意广告与科幻视觉。',
      zh: '通过移动光源形成动态光轨，在画面中留下流动的光迹，适合创意广告与科幻视觉',
      en: 'light painting trails from a moving source, leaving flowing streaks of light for a creative, sci-fi look',
      color: '#d08a5a',
      swatch: 'linear-gradient(135deg,#ffd0a0,#4a2a18)'
    },
    {
      id: 'caustics',
      name: '焦散光',
      nameEn: 'Caustics',
      group: 'creative',
      desc: '水面玻璃折射形成流动波纹状光影。',
      zh: '利用水面、玻璃等介质折射或反射光线，形成流动、波纹状的光影效果',
      en: 'caustic patterns from light refracted through water or glass, flowing and rippling across the skin',
      color: '#7fc4c4',
      swatch: 'linear-gradient(135deg,#c8f5f5,#2a5a5a)'
    },
    {
      id: 'projection',
      name: '投影光',
      nameEn: 'Projection light',
      group: 'creative',
      desc: '图案文字或动态纹理投射到人物与场景表面。',
      zh: '将图案、文字或动态纹理投射到人物及场景表面，创造独特视觉效果',
      en: 'patterns, text or moving textures projected onto the subject and the scene',
      color: '#8898c0',
      swatch: 'linear-gradient(135deg,#c8d8ff,#2a3a5a)'
    },
    {
      id: 'moving_beam',
      name: '扫光',
      nameEn: 'Light sweep',
      group: 'creative',
      desc: '光束从画面一侧扫向另一侧，形成明暗变化与高光。',
      zh: '一道光束从画面一侧快速扫向另一侧，经过人物时形成明暗变化与高光反射',
      en: 'a beam sweeping across the frame, creating shifting highlights and shadows as it passes the subject',
      color: '#a8c8e0',
      swatch: 'linear-gradient(135deg,#dff0ff,#2a4a6a)'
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
    },
    {
      id: 'teal_orange',
      name: '青橙大片',
      nameEn: 'Teal and orange',
      desc: '青色环境、橙色肤色，电影级对比。',
      zh: '青橙对比色调，环境偏青、肤色偏橙',
      en: 'a teal-and-orange blockbuster grade with cool surroundings and warm skin',
      color: '#2e6b73',
      swatch: 'linear-gradient(135deg,#2fa0a8,#e08a3c)'
    },
    {
      id: 'monochrome',
      name: '黑白高对比',
      nameEn: 'High-contrast monochrome',
      desc: '去色、强明暗，线条与姿态为主。',
      zh: '高对比黑白，以线条与姿态塑形',
      en: 'high-contrast black and white shaped by line and posture',
      color: '#4a4a4a',
      swatch: 'linear-gradient(135deg,#e6e6e6,#141414)'
    },
    {
      id: 'candy_pop',
      name: '糖果撞色',
      nameEn: 'Candy pop',
      desc: '高饱和粉紫撞色，甜辣潮流感。',
      zh: '高饱和的粉紫撞色，甜辣潮流',
      en: 'a high-saturation candy-colored palette with bold pinks and purples',
      color: '#d656a0',
      swatch: 'linear-gradient(135deg,#ff7ac4,#7a3fd0)'
    },
    {
      id: 'muted_earth',
      name: '低饱和大地色',
      nameEn: 'Muted earth tones',
      desc: '低饱和暖灰棕，安静高级。',
      zh: '低饱和的暖灰棕色，安静高级',
      en: 'muted earth tones in warm greys and browns, quiet and refined',
      color: '#8a7969',
      swatch: 'linear-gradient(135deg,#c3b09a,#4a3f36)'
    }
  ],

  stageDepths: [
    { id: 'flat', name: '平面背景', nameEn: 'Flat backdrop', desc: '主体最清楚，适合动作教学。', zh: '干净平面背景，纵深很浅', en: 'a clean flat backdrop with minimal depth' },
    { id: 'layered', name: '三层纵深', nameEn: 'Layered depth', desc: '前景、人物、背景分开。', zh: '前景、主体与背景三层分明', en: 'layered foreground, subject and background planes' },
    { id: 'reflective', name: '镜面反射', nameEn: 'Reflective floor', desc: '地面复制光与轮廓。', zh: '镜面地面反射出人物与灯光', en: 'a reflective floor doubling her silhouette and the lights' },
    { id: 'haze', name: '烟雾纵深', nameEn: 'Hazy depth', desc: '空气感强，光束可见。', zh: '轻烟雾拉开空间纵深', en: 'atmospheric haze separating the depth planes' },
    { id: 'mirrors', name: '镜面墙', nameEn: 'Mirror walls', desc: '空间被镜像扩展。', zh: '镜面墙扩展空间', en: 'mirror walls expanding the perceived space' },
    { id: 'corridor', name: '走廊透视', nameEn: 'Corridor perspective', desc: '强一点透视，适合推进。', zh: '走廊的一点透视强化纵深', en: 'strong one-point perspective down a corridor' },
    { id: 'foreground_frame', name: '前景框景', nameEn: 'Foreground framing', desc: '用前景物体框住主体。', zh: '用门框或枝叶等前景框住主体', en: 'the subject framed by a foreground element' },
    { id: 'crowd_depth', name: '人群纵深', nameEn: 'Crowd depth', desc: '前景人群虚化、主体在深处。', zh: '前景虚化的人群，主体位于画面深处', en: 'a blurred foreground crowd with the subject deeper in frame' },
    { id: 'glass_layers', name: '玻璃层叠', nameEn: 'Layered glass', desc: '玻璃反射制造多重空间。', zh: '玻璃反射制造出重叠的空间层次', en: 'layered glass reflections creating overlapping planes' }
  ],

  lightShapes: [
    { id: 'soft', name: '柔光漫射', nameEn: 'Soft diffused light', desc: '肤色干净、阴影柔和。', zh: '柔光漫射，阴影过渡自然', en: 'soft, diffused light with gentle shadow transitions' },
    { id: 'hard', name: '硬光轮廓', nameEn: 'Hard defined light', desc: '阴影边界清楚，力量感。', zh: '硬光，阴影边界清晰', en: 'hard, defined light with crisp shadow edges' },
    { id: 'rim', name: '轮廓分离光', nameEn: 'Rim separation', desc: '人物从背景中剥离开。', zh: '轮廓光把人物从背景中分离', en: 'a strong rim light separating her from the background' },
    { id: 'beam', name: '可见光束', nameEn: 'Visible beams', desc: '舞台光束穿过烟雾。', zh: '可见舞台光束穿过烟雾', en: 'visible stage beams cutting through haze' },
    { id: 'practical', name: '画内光源', nameEn: 'Practical lights', desc: '霓虹、灯管、台灯入画。', zh: '画内实用光源参与造型', en: 'practical lamps and neon tubes visible in frame' },
    { id: 'silhouette', name: '逆光剪影', nameEn: 'Backlit silhouette', desc: '轮廓优先，面部补光克制。', zh: '逆光剪影，面部保留少量补光', en: 'a backlit silhouette with controlled facial fill' },
    { id: 'strobe', name: '频闪硬光', nameEn: 'Strobe flashes', desc: '随拍点闪烁的硬光，能量强。', zh: '随节拍闪烁的频闪硬光', en: 'hard strobe flashes hitting on the beat' },
    { id: 'gobo', name: '图案投影光', nameEn: 'Gobo patterns', desc: '图案或文字投在人物与地面。', zh: '图案光斑投在人物和地面上', en: 'gobo light patterns cast across her and the floor' },
    { id: 'light_bar', name: '条形灯管', nameEn: 'Linear light bars', desc: '线条状光源，科技感强。', zh: '条形灯管构成线条光，科技感强', en: 'linear light bars forming graphic lines of light' }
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
    },
    {
      id: 'dutch',
      name: '倾斜机位',
      nameEn: 'Dutch angle',
      desc: '画面轻微倾斜，制造不安与动感。',
      zh: '倾斜机位，画面轻微歪斜制造动感',
      en: 'a dutch angle with a slight tilt to the frame'
    },
    {
      id: 'top_down',
      name: '正俯拍',
      nameEn: 'Top-down / bird\'s eye',
      desc: '垂直向下，强调图案与地面动作。',
      zh: '正上方俯拍，强调地面图案与动作',
      en: 'a top-down bird\'s-eye view emphasizing floor patterns'
    },
    {
      id: 'worm_eye',
      name: '贴地仰拍',
      nameEn: 'Worm\'s-eye view',
      desc: '极低机位仰拍，气场与压迫感强。',
      zh: '极低机位贴地仰拍，气场强',
      en: 'an extreme low worm\'s-eye view looking up at her'
    },
    {
      id: 'over_shoulder',
      name: '过肩机位',
      nameEn: 'Over-the-shoulder',
      desc: '借前景肩背入画，增加层次与窥视感。',
      zh: '过肩机位，前景肩背入画增加层次',
      en: 'an over-the-shoulder angle with a foreground silhouette'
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
    },
    {
      id: 'dolly_zoom',
      name: '希区柯克变焦',
      nameEn: 'Dolly zoom',
      desc: '推进同时拉远焦段，背景缩放而人物不变；强烈视觉冲击。',
      zh: '希区柯克变焦，镜头推进的同时焦段拉远',
      en: 'a dolly zoom, pushing in while zooming out',
      allowed: ['full', 'knee', 'waist', 'close']
    },
    {
      id: 'crane',
      name: '升降运镜',
      nameEn: 'Crane up / down',
      desc: '镜头垂直升降，揭示空间或收束情绪。',
      zh: '升降机般的垂直运镜',
      en: 'a smooth crane move rising or falling',
      allowed: ['full', 'knee']
    },
    {
      id: 'whip_pan',
      name: '甩镜',
      nameEn: 'Whip pan',
      desc: '快速横甩，制造速度感与转场能量。',
      zh: '镜头快速横甩',
      en: 'a fast whip pan across the scene',
      allowed: ['full', 'knee', 'waist', 'close']
    },
    {
      id: 'orbit',
      name: '整圈环绕',
      nameEn: 'Full orbit',
      desc: '围绕人物完成一圈，展示全身与空间。',
      zh: '围绕人物完成一整圈环绕',
      en: 'a full orbit around her',
      allowed: ['full', 'knee']
    },
    {
      id: 'steadicam',
      name: '斯坦尼康跟拍',
      nameEn: 'Steadicam follow',
      desc: '稳定器贴身跟随，脚步流动顺滑。',
      zh: '斯坦尼康稳定器贴身跟拍',
      en: 'a smooth steadicam follow alongside her',
      allowed: ['full', 'knee', 'waist']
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
    },
    {
      id: '135mm',
      name: '135mm 长焦',
      nameEn: '135mm telephoto',
      desc: '强背景压缩，突出主体，舞台与远景。',
      zh: '135mm 长焦镜头，背景压缩明显',
      en: 'a 135mm telephoto lens with strong background compression'
    },
    {
      id: 'anamorphic',
      name: '变形宽银幕',
      nameEn: 'Anamorphic',
      desc: '椭圆光斑与横向拉丝，电影宽银幕质感。',
      zh: '变形宽银幕镜头，椭圆焦外光斑',
      en: 'an anamorphic lens with oval bokeh and horizontal flares'
    },
    {
      id: 'fisheye',
      name: '鱼眼广角',
      nameEn: 'Fisheye',
      desc: '夸张边缘畸变，街拍与能量感。',
      zh: '鱼眼镜头，边缘畸变夸张',
      en: 'a fisheye lens with pronounced edge distortion'
    },
    {
      id: 'macro',
      name: '微距',
      nameEn: 'Macro',
      desc: '极近对焦，服装与手部细节。',
      zh: '微距镜头，捕捉服装与手部细节',
      en: 'a macro lens capturing fine detail on fabric and hands'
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
    },
    {
      id: 'medium',
      name: '中景深',
      nameEn: 'Medium depth of field',
      desc: '主体清晰、背景轻微柔化，平衡感。',
      zh: '中等景深，主体清晰背景轻微虚化',
      en: 'medium depth of field with a gently softened background'
    },
    {
      id: 'rack_focus',
      name: '变焦转移',
      nameEn: 'Focus pull',
      desc: '焦点在前后景之间转移，引导视线。',
      zh: '焦点在前后景之间转移',
      en: 'a focus pull shifting between foreground and subject'
    }
  ],

  focusModes: [
    { id: 'locked_face', name: '面部锁定', nameEn: 'Face locked', desc: '焦点始终在脸上。', zh: '焦点锁定在面部', en: 'focus locked on her face' },
    { id: 'face_track', name: '面部跟随', nameEn: 'Face tracking', desc: '移动中保持脸部清晰。', zh: '焦点跟随她的面部移动', en: 'focus tracks her face as she moves' },
    { id: 'hand_transfer', name: '手部转移', nameEn: 'Focus to hands', desc: '从脸转到手部细节。', zh: '焦点从面部转到手部细节', en: 'focus shifts from her face to her hands' },
    { id: 'foreground_to_subject', name: '前景到主体', nameEn: 'Foreground rack focus', desc: '前景细节先实后虚。', zh: '焦点从前景细节转移到主体', en: 'a rack focus from a foreground detail to the subject' },
    { id: 'deep_accept', name: '全景深', nameEn: 'Deep focus', desc: '人物与环境都清晰。', zh: '全景深，人物与环境都清晰', en: 'deep focus keeping both subject and environment sharp' },
    { id: 'soft_separation', name: '背景柔化', nameEn: 'Soft separation', desc: '主体清晰，背景分离。', zh: '主体清晰，背景柔和分离', en: 'shallow focus with a soft, separated background' },
    { id: 'eye_track', name: '眼部追焦', nameEn: 'Eye-tracking focus', desc: '移动中锁定双眼，近景更抓人。', zh: '移动中焦点锁定她的双眼', en: 'focus tracking her eyes as she moves' },
    { id: 'hand_detail', name: '手部细节焦', nameEn: 'Focus on hands', desc: '焦点跟随手部与指尖动作。', zh: '焦点跟随手部与指尖动作', en: 'focus following her hands and fingertips' },
    { id: 'plane_lock', name: '平面锁定', nameEn: 'Plane-locked focus', desc: '焦点固定在某一纵深平面。', zh: '焦点固定在某个纵深平面', en: 'focus locked on a single depth plane' }
  ],

  stabilizations: [
    { id: 'tripod', name: '三脚架稳定', nameEn: 'Locked tripod', desc: '零晃动，最稳。', zh: '三脚架完全稳定', en: 'locked-off tripod stability' },
    { id: 'gimbal', name: '稳定器滑顺', nameEn: 'Smooth gimbal', desc: '运镜顺滑但保留人味。', zh: '稳定器带来的顺滑运动', en: 'smooth gimbal-stabilized motion' },
    { id: 'handheld', name: '手持呼吸感', nameEn: 'Handheld breathing', desc: '轻微呼吸感，不晃到失焦。', zh: '轻微手持呼吸感', en: 'subtle handheld breathing, never shaky' },
    { id: 'shoulder', name: '肩扛纪实', nameEn: 'Shoulder-mounted', desc: '更接近纪录片的重量感。', zh: '肩扛摄影的纪实重量感', en: 'a shoulder-mounted documentary feel' },
    { id: 'crane', name: '升降漂移', nameEn: 'Crane-like drift', desc: '垂直方向的平滑漂移。', zh: '类似升降机的平滑纵向漂移', en: 'smooth crane-like vertical drift' },
    { id: 'slider', name: '滑轨平滑', nameEn: 'Slider glide', desc: '低矮滑轨的水平匀速移动。', zh: '滑轨带来的低角度水平匀速移动', en: 'a smooth low slider glide' },
    { id: 'drone', name: '航拍浮动', nameEn: 'Drone float', desc: '空中悬浮与缓慢推进。', zh: '航拍式的空中悬浮与缓慢推进', en: 'a floating drone-like movement' },
    { id: 'locked_off', name: '完全锁定', nameEn: 'Fully locked-off', desc: '无晃动，构图绝对稳定。', zh: '机位完全锁定，构图绝对稳定', en: 'a fully locked-off, perfectly stable frame' }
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
    },
    {
      id: 'side_lunge_pose',
      name: '侧弓步造型',
      nameEn: 'Side lunge pose',
      desc: '向侧面下沉，一手撑膝，抬眼看镜头。',
      need: 'full',
      phraseZh: '她向侧面下沉成弓步，一手撑在膝上，抬眼看镜头',
      phraseEn: 'She sinks into a side lunge, one hand on her knee, looking up at the camera',
      tagsEn: 'side lunge, low weight, hand on knee, looking up',
      props: []
    },
    {
      id: 'vogue_frame',
      name: '手臂框景造型',
      nameEn: 'Arm-framing pose',
      desc: '双手在脸周围出几何框，眼神锁定镜头。',
      need: 'waist',
      phraseZh: '她用双手在脸周围出一个几何画框，眼神锁定镜头',
      phraseEn: 'She frames her face with both arms in a geometric shape, eyes locked on the camera',
      tagsEn: 'arm frame around face, geometric arms, direct gaze',
      props: []
    },
    {
      id: 'power_stand',
      name: '强势站姿',
      nameEn: 'Power stance',
      desc: '双脚分开、双手叉腰、下巴微抬。',
      need: 'full',
      phraseZh: '她双脚分开站定，双手叉腰，下巴微抬',
      phraseEn: 'She stands with feet apart, hands on her hips, chin lifted',
      tagsEn: 'power stance, feet apart, hands on hips, chin lifted',
      props: []
    },
    {
      id: 'lean_wall',
      name: '倚墙姿态',
      nameEn: 'Leaning on a wall',
      desc: '单肩倚墙、一腿伸展、一手撩发。',
      need: 'full',
      phraseZh: '她单肩倚着墙，一条腿向前伸展，一只手撩起头发',
      phraseEn: 'She leans one shoulder against a wall, one leg extended, lifting her hair',
      tagsEn: 'leaning on wall, one leg extended, hand in hair',
      props: ['wall']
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
    },
    {
      id: 'side_lunge',
      name: '侧弓步起势',
      nameEn: 'Side lunge start',
      desc: '从低位侧弓步开始。',
      need: 'full',
      phraseZh: '她从低位的侧弓步开始，一手撑在膝上',
      phraseEn: 'She starts in a low side lunge, one hand on her knee',
      chair: false
    },
    {
      id: 'arms_ready',
      name: '抬臂预备',
      nameEn: 'Arms raised, ready',
      desc: '双臂抬起在脸侧，准备进入动作。',
      need: 'waist',
      phraseZh: '她双臂抬起在脸侧，准备进入动作',
      phraseEn: 'She starts with both arms raised near her face, ready to move',
      chair: false
    },
    {
      id: 'profile',
      name: '侧身站定',
      nameEn: 'Side profile stance',
      desc: '侧对镜头，身高线条拉长。',
      need: 'knee',
      phraseZh: '她侧身站定，面向画面一侧',
      phraseEn: 'She stands in side profile, facing one side of frame',
      chair: false
    }
  ],

  moveQualities: [
    { id: 'sharp', name: '卡点爆发', nameEn: 'Sharp accented hits', desc: '重拍清楚，动作短促有力。', zh: '每个重拍都有清晰发力', en: 'sharp, accented hits with clean stops on the beat' },
    { id: 'smooth', name: '丝滑连贯', nameEn: 'Smooth continuous flow', desc: '动作之间不留断点。', zh: '动作之间没有可见停顿', en: 'smooth, continuous flow with no visible pauses' },
    { id: 'controlled', name: '慢速控制', nameEn: 'Slow controlled tension', desc: '慢、稳、持续张力。', zh: '动作缓慢且保持张力', en: 'slow, controlled movement with sustained tension' },
    { id: 'loose', name: '松弛律动', nameEn: 'Loose relaxed groove', desc: '不刻意发力，自然摆动。', zh: '自然摆动，不过度用力', en: 'a loose, relaxed groove with natural swing' },
    { id: 'weighted', name: '重心驱动', nameEn: 'Weight-driven', desc: '力量从脚和胯发出。', zh: '力量从脚步与胯部发出', en: 'weight-driven movement with grounded, weighted steps' },
    { id: 'freeze', name: '定格强调', nameEn: 'Crisp freezes', desc: '每个动作停在明确姿势。', zh: '每个动作收在清晰姿势', en: 'each accent ends in a crisp, readable freeze' },
    { id: 'isolation', name: '身体分离', nameEn: 'Body isolations', desc: '肩、胸、胯独立控制，Vogue 常用。', zh: '肩胸胯各部位独立控制', en: 'precise isolations of shoulders, chest and hips' },
    { id: 'elastic', name: '弹性回弹', nameEn: 'Elastic recoil', desc: '发力后带弹性的回弹，律动更活。', zh: '动作带弹性回弹，律动鲜活', en: 'elastic recoil after each accent for a lively groove' },
    { id: 'sustained', name: '持续张力', nameEn: 'Sustained tension', desc: '动作缓慢延伸，保持肌肉张力。', zh: '动作缓慢延伸，持续保持张力', en: 'slowly sustained movement with continuous muscle tension' },
    { id: 'percussive', name: '打击感', nameEn: 'Percussive hits', desc: '像打击乐一样干净短促的发力。', zh: '像打击乐般干净短促的发力', en: 'short, percussive hits with clean articulation' }
  ],

  bodyFocuses: [
    { id: 'full_body', name: '全身线条', nameEn: 'Full-body line', desc: '从脚到手的整体轮廓。', zh: '全身线条', en: 'the full body line from feet to fingertips' },
    { id: 'hips', name: '腰胯律动', nameEn: 'Hip and waist groove', desc: '重心与胯部轨迹。', zh: '腰胯律动与重心', en: 'hip and waist isolations with clear weight shifts' },
    { id: 'shoulders', name: '肩颈线条', nameEn: 'Shoulder and neckline', desc: '肩膀、锁骨与颈部。', zh: '肩颈与锁骨线条', en: 'shoulder, collarbone and neckline detail' },
    { id: 'hands', name: '手部与指尖', nameEn: 'Hands and fingertips', desc: '手指路径与镜头互动。', zh: '手部与指尖路径', en: 'hand paths and fingertip detail' },
    { id: 'legs', name: '脚步与重心', nameEn: 'Footwork and weight', desc: '步法、膝盖与落地。', zh: '脚步、膝盖与重心', en: 'footwork, knees and grounded weight changes' },
    { id: 'gaze', name: '眼神方向', nameEn: 'Gaze direction', desc: '视线与头部配合。', zh: '眼神方向与头部配合', en: 'gaze direction coordinated with the head' },
    { id: 'silhouette', name: '整体剪影', nameEn: 'Silhouette shape', desc: '强调身体外轮廓与造型。', zh: '整体剪影与外轮廓造型', en: 'the overall silhouette and outline of the body' },
    { id: 'core', name: '核心中轴', nameEn: 'Core axis', desc: '脊柱与身体中轴的稳定。', zh: '脊柱与身体中轴的稳定控制', en: 'a stable spinal and core axis' },
    { id: 'weight_transfer', name: '重心转换', nameEn: 'Weight transfer', desc: '双脚之间的重心流动。', zh: '双脚之间的重心流动与转换', en: 'the flow of weight between both feet' }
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
      phraseZh: '她甩了一下头发，发丝不遮脸、不贴到嘴边',
      phraseEn: 'she flips her hair, keeping it clear of her face and lips'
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
      phraseZh: '她一只手穿过头发，发丝不贴到嘴边',
      phraseEn: 'she runs one hand through her hair, hair staying clear of her lips'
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
    },
    {
      id: 'arm_trace',
      name: '指尖划过镜头',
      nameEn: 'Finger-trace toward lens',
      desc: '指尖沿近景画一条线，伸向镜头。',
      region: 'arm',
      need: 'close',
      posture: 'any',
      chair: false,
      diff: 2,
      phraseZh: '她用指尖在镜头前划过一条缓慢的线',
      phraseEn: 'she traces a slow line with her fingertip toward the lens'
    },
    {
      id: 'hair_whip_freeze',
      name: '甩发定格',
      nameEn: 'Hair whip freeze',
      desc: '快速甩发后立刻停住。',
      region: 'head',
      need: 'close',
      posture: 'any',
      chair: false,
      diff: 2,
      phraseZh: '她快速甩动头发，随后立刻定格',
      phraseEn: 'she whips her hair and freezes on the accent'
    },
    {
      id: 'low_glide',
      name: '低重心滑步',
      nameEn: 'Low weighted glide',
      desc: '屈膝下沉后横向滑出。',
      region: 'leg',
      need: 'full',
      posture: 'standing',
      chair: false,
      diff: 3,
      phraseZh: '她压低重心，屈膝向侧面滑出一步',
      phraseEn: 'she drops her weight into a low glide to the side'
    },
    {
      id: 'mirror_turn',
      name: '镜面转身',
      nameEn: 'Mirror turn',
      desc: '以肩胯错位完成的干净转身。',
      region: 'full',
      need: 'knee',
      posture: 'standing',
      chair: false,
      diff: 2,
      phraseZh: '她以肩胯错位完成一次干净的转身',
      phraseEn: 'she completes a clean turn with offset shoulder and hip lines'
    },
    {
      id: 'freeze_pose',
      name: '造型定格',
      nameEn: 'Freeze pose',
      desc: '发力后停在清晰的造型姿态。',
      region: 'full',
      need: 'knee',
      posture: 'any',
      chair: false,
      diff: 1,
      phraseZh: '她发力后停在一个清晰的造型姿态',
      phraseEn: 'she hits a pose and freezes in a clean, readable shape'
    },
    {
      id: 'side_lunge',
      name: '侧弓步',
      nameEn: 'Side lunge',
      desc: '向侧面下沉成弓步，重心压低。',
      region: 'leg',
      need: 'full',
      posture: 'standing',
      chair: false,
      diff: 3,
      phraseZh: '她向侧面下沉成一个弓步，重心压低',
      phraseEn: 'she sinks into a low side lunge'
    },
    {
      id: 'rib_isolation',
      name: '胸腔分离',
      nameEn: 'Rib isolation',
      desc: '胸腔左右独立平移，肩胯保持稳定。',
      region: 'torso',
      need: 'waist',
      posture: 'any',
      chair: false,
      diff: 2,
      phraseZh: '她让胸腔左右独立平移，肩和胯保持稳定',
      phraseEn: 'she isolates her rib cage side to side while keeping shoulders and hips still'
    },
    {
      id: 'hip_dip',
      name: '沉胯',
      nameEn: 'Hip dip',
      desc: '单侧胯下沉再顶起，重心清晰。',
      region: 'hip',
      need: 'waist',
      posture: 'any',
      chair: false,
      diff: 2,
      phraseZh: '她让一侧胯下沉，随后干净地顶起',
      phraseEn: 'she dips one hip and lifts it back up cleanly'
    },
    {
      id: 'arm_frame',
      name: '手臂框景',
      nameEn: 'Arm framing',
      desc: '双手在脸周围出几何画框，Vogue 感。',
      region: 'arm',
      need: 'close',
      posture: 'any',
      chair: false,
      diff: 2,
      phraseZh: '她用双手在脸周围出一个几何画框',
      phraseEn: 'she frames her face with both arms in a geometric shape'
    },
    {
      id: 'shoulder_shrug',
      name: '双肩耸动',
      nameEn: 'Shoulder shrug',
      desc: '双肩上提再落下，卡点清楚。',
      region: 'shoulder',
      need: 'waist',
      posture: 'any',
      chair: false,
      diff: 1,
      phraseZh: '她把双肩上提，再在拍点上落下',
      phraseEn: 'she shrugs both shoulders up and drops them on the beat'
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
    },
    {
      id: 'vogue_pose',
      name: 'Vogue 姿态段',
      nameEn: 'Vogue pose set',
      desc: '手臂几何、胸腔分离、造型定格。',
      genreId: 'vogue',
      bpm: 120,
      moves: ['arm_frame', 'rib_isolation', 'finger_jaw', 'freeze_pose']
    },
    {
      id: 'heels_slow',
      name: '高跟慢舞段',
      nameEn: 'Heels slow set',
      desc: '向前一步、重心换胯、身体波浪、回眸。',
      genreId: 'heels',
      bpm: 90,
      moves: ['step_forward', 'hip_shift', 'body_wave', 'slow_turn']
    },
    {
      id: 'afro_groove',
      name: 'Afro 律动段',
      nameEn: 'Afro groove set',
      desc: '摆胯、画圈、弹跳与肩部滚动。',
      genreId: 'afro',
      bpm: 108,
      moves: ['hip_sway', 'hip_circle', 'bounce', 'shoulder_roll']
    },
    {
      id: 'drop_explosive',
      name: '副歌爆发段',
      nameEn: 'Drop explosive set',
      desc: '蓄力、爆发、甩发定格与整圈旋转。',
      genreId: 'commercial',
      bpm: 118,
      moves: ['hip_dip', 'hip_pop', 'hair_whip_freeze', 'controlled_spin']
    }
  ],

  shotSpeeds: [
    { id: 'auto', name: '不额外指定', nameEn: 'Not specified', desc: '只写运镜本身，不加速度修饰。', zh: '', en: '' },
    { id: 'steady', name: '平稳', nameEn: 'Steady', desc: '匀速稳定，适合复杂动作。', zh: '运镜速度：平稳匀速', en: 'The camera movement stays steady and even.' },
    { id: 'slow', name: '缓慢', nameEn: 'Slow', desc: '慢而克制，适合情绪与特写。', zh: '运镜速度：缓慢而克制', en: 'The camera movement is slow and deliberate.' },
    { id: 'fast', name: '快速', nameEn: 'Fast', desc: '明快有能量，适合卡点。', zh: '运镜速度：明快有力', en: 'The camera movement is fast and energetic.' },
    { id: 'sprint', name: '冲刺', nameEn: 'Sprint', desc: '贴身冲刺跟拍，速度感强。', zh: '运镜速度：冲刺般快速', en: 'The camera movement is a fast, sprinting track.' },
    { id: 'slow_motion', name: '慢动作', nameEn: 'Slow motion', desc: '放慢动作，突出微表情与发丝。', zh: '运镜速度：慢动作', en: 'The camera movement is captured in slow motion.' }
  ],

  cinematicIdeas: [
    { id: 'rain_glance', name: '雨中回眸', nameEn: 'Rainy look-back', desc: '雨夜街道，背面缓跟后回眸，镜头推进到面部特写。', cameraId: 'slow_push', speedId: 'slow', lightingId: 'neon', lightShapeId: 'practical', transition: 'focus_pull', mood: '情绪张力' },
    { id: 'turn_outfit', name: '转身变装', nameEn: 'Turn reveal', desc: '绕轴一圈转身，借衣摆遮挡完成造型揭示。', cameraId: 'arc', speedId: 'steady', lightingId: 'spotlight', lightShapeId: 'beam', transition: 'occlusion', mood: '造型揭示' },
    { id: 'into_light', name: '走进光影', nameEn: 'Into the light', desc: '从幽暗走廊走向明亮区域，光线渐亮带出情绪转折。', cameraId: 'slow_truck', speedId: 'slow', lightingId: 'volumetric', lightShapeId: 'beam', transition: 'fire_to_night', mood: '情绪转折' },
    { id: 'look_back', name: '回头遇见', nameEn: 'Look back', desc: '背对镜头后回头，从侧后方缓推制造故事悬念。', cameraId: 'tilt_up', speedId: 'slow', lightingId: 'warm_back', lightShapeId: 'rim', transition: 'pupil_push', mood: '故事悬念' },
    { id: 'chase_run', name: '奔跑追逐', nameEn: 'Chase run', desc: '狭窄街道快速跟拍，人物奔跑后停步回望。', cameraId: 'steadicam', speedId: 'sprint', lightingId: 'moving_beam', lightShapeId: 'hard', transition: 'footstep_cut', mood: '紧张刺激' },
    { id: 'snow_meet', name: '雪中相遇', nameEn: 'Snow encounter', desc: '远景缓推两人靠近，视线交汇后轻绕圈。', cameraId: 'slow_push', speedId: 'slow', lightingId: 'window', lightShapeId: 'soft', transition: 'match', mood: '温柔浪漫' },
    { id: 'wind_turn', name: '迎风转身', nameEn: 'Wind turn', desc: '高处迎风，发丝与衣摆被吹动，背向缓推后停在侧面。', cameraId: 'arc', speedId: 'steady', lightingId: 'golden', lightShapeId: 'rim', transition: 'whip_pan', mood: '气势出场' },
    { id: 'memory_photo', name: '走进回忆', nameEn: 'Into memory', desc: '拿起旧照片，镜头推近后借色调过渡进回忆。', cameraId: 'slow_push', speedId: 'slow', lightingId: 'haze', lightShapeId: 'soft', transition: 'lens_wipe', mood: '怀旧叙事' },
    { id: 'spin_dance', name: '旋转舞蹈', nameEn: 'Spinning dance', desc: '连续旋转，镜头环绕并随裙摆展开。', cameraId: 'orbit', speedId: 'fast', lightingId: 'spotlight', lightShapeId: 'beam', transition: 'mirror_shatter', mood: '优雅流畅' },
    { id: 'walk_away', name: '走向远方', nameEn: 'Walk into distance', desc: '夕阳下背身远去，镜头缓拉让人物渐小、画面留白。', cameraId: 'pull_back', speedId: 'slow', lightingId: 'golden', lightShapeId: 'silhouette', transition: 'fade', mood: '结束留白' }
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
