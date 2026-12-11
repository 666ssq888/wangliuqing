/**
 * 姓名：wlq | 学号：24002120127
 * 时间：2026-11-20 | 大模型：GLM-5.3-Flash
 * 说明：数据库初始化脚本。创建 wlq_db 库、wlq_news 表并插入 8 条科技新闻测试数据。
 *       运行：node scripts/wlq_init_db.js（幂等：已有数据时跳过插入）
 */
require('dotenv').config();
const mysql = require('mysql2/promise');

// 封面图统一使用文生图接口，image_size 为 16:9 横图
function wlq_cover(wlq_prompt) {
  return 'https://trae-api-cn.mchost.guru/api/ide/v1/tool_text_to_image?prompt=' +
    encodeURIComponent(wlq_prompt) + '&image_size=landscape_16_9';
}

const wlq_newsList = [
  {
    title: '我国成功发射通信技术试验卫星十二号',
    summary: '我国在西昌卫星发射中心使用长征三号乙运载火箭，成功将通信技术试验卫星十二号发射升空，卫星顺利进入预定轨道，将用于开展新型卫星通信技术验证。',
    content: '西昌卫星发射中心消息，长征三号乙运载火箭点火升空后飞行约 26 分钟，将通信技术试验卫星十二号精准送入预定转移轨道。该卫星主要用于开展高速星间链路、抗干扰通信等新技术在轨验证，将进一步提升我国卫星通信系统的容量与可靠性。',
    source: '新华社',
    publish_time: '2026-11-19 09:30:00',
    cover_prompt: 'rocket launching satellite into blue sky space technology'
  },
  {
    title: '华为 Mate 80 系列正式发布：搭载新一代麒麟芯片与原生鸿蒙',
    summary: '华为发布 Mate 80 / Mate 80 Pro 等四款机型，全系搭载麒麟 9030 芯片，预装 HarmonyOS 6，首发红枫原色影像系统与卫星通话增强功能。',
    content: '华为在深圳举行全场景新品发布会，Mate 80 系列全系标配麒麟 9030 芯片与 HarmonyOS 6，采用第二代玄武钢化昆仑玻璃，支持北斗卫星消息与天通卫星通话双卫星方案。影像方面首发红枫原色摄像头，暗光色彩还原准确度提升 120%。Pro 版本还带来灵犀通信 3.0 与全新小艺智能体，售价 4699 元起。',
    source: 'IT之家',
    publish_time: '2026-11-18 20:00:00',
    cover_prompt: 'flagship smartphone product launch stage with neon lights'
  },
  {
    title: 'OpenAI 发布新一代推理模型，数学与代码能力大幅提升',
    summary: 'OpenAI 正式推出新一代推理模型，在数学竞赛、代码生成与科学推理基准上全面刷新纪录，API 同步开放并降价 40%。',
    content: 'OpenAI 发布新一代推理模型，采用更大规模的强化学习训练管线，在 AIME 数学竞赛、SWE-bench 代码修复等基准测试中取得领先成绩。新模型支持超长上下文与多模态输入，API 价格下调 40%，开发者可按"思考深度"档位灵活调用。多家云厂商宣布首批接入。',
    source: '新浪科技',
    publish_time: '2026-11-17 15:20:00',
    cover_prompt: 'artificial intelligence neural network abstract glowing blue'
  },
  {
    title: '小米汽车 10 月单月交付突破 6 万台，工厂三期投产',
    summary: '小米公布最新交付数据：10 月单月交付突破 6 万台，北京亦庄工厂三期正式投产，年产能提升至 45 万台。',
    content: '小米集团公布，10 月小米 SU7 与 YU7 合计交付突破 6 万台，连续四个月创历史新高。亦庄工厂三期已通过竣工验收并投产，年总产能提升至 45 万台。官方同时宣布小米端到端辅助驾驶全场景版本开始分批推送，覆盖全国 380 城。',
    source: '澎湃新闻',
    publish_time: '2026-11-16 11:05:00',
    cover_prompt: 'electric car modern factory production line'
  },
  {
    title: '神舟二十号乘组圆满完成第二次出舱活动',
    summary: '神舟二十号航天员乘组圆满完成第二次出舱活动，完成空间站舱外设备安装与巡检任务，全过程顺利。',
    content: '据中国载人航天工程办公室消息，神舟二十号乘组在地面科研人员配合下，历时约 7 小时完成舱外扩展泵组安装、舱外电缆铺设与设备巡检等任务。此次出舱进一步验证了核心舱节点舱出舱通道的常态化使用能力，为后续舱外实验奠定基础。',
    source: '央视新闻',
    publish_time: '2026-11-15 21:40:00',
    cover_prompt: 'spacecraft space station orbiting earth'
  },
  {
    title: '英伟达 Blackwell Ultra 全面量产：算力较上代提升 1.5 倍',
    summary: '英伟达宣布 Blackwell Ultra 架构数据中心 GPU 全面量产，单机柜推理算力提升 1.5 倍，首批客户为各大云服务商。',
    content: '英伟达在财报电话会上宣布 Blackwell Ultra 系列已全面量产，采用 4-bit FP4 精度与第二代 Transformer 引擎，单机柜可提供 1.1 EFLOPS 级推理算力。GB300 NVL72 机柜系统已开始向头部云厂商交付，新一代 Rubin 架构研发按计划推进，预计明年下半年亮相。',
    source: '快科技',
    publish_time: '2026-11-14 17:00:00',
    cover_prompt: 'GPU chip data center server closeup'
  },
  {
    title: '我国超导量子计算原型机"祖冲之三号"问世',
    summary: '中国科学技术大学团队研制出 105 比特超导量子计算原型机"祖冲之三号"，随机线路采样速度较最快超算快千万倍。',
    content: '中国科学技术大学研究团队在国际学术期刊发表成果，宣布构建了 105 比特超导量子计算原型机"祖冲之三号"。在高难度随机线路采样任务中，其速度比目前最快的超级计算机快千万倍以上，多项关键指标达到国际领先水平，为容错量子计算研究打下基础。',
    source: '科技日报',
    publish_time: '2026-11-13 10:15:00',
    cover_prompt: 'quantum computer laboratory golden dilution refrigerator machine'
  },
  {
    title: '侵入式脑机接口临床试验取得进展：受试者实现意念下棋',
    summary: '国内侵入式脑机接口设备 NEO 系统完成多例临床试验，高位截瘫受试者可利用意念完成象棋对弈与光标控制。',
    content: '科研团队公布侵入式脑机接口最新临床进展：NEO 系统已在多例高位截瘫受试者体内稳定运行超过一年，受试者通过意念即可控制光标完成象棋对弈、机械臂抓取等操作，解码准确率持续提升。第二代无线化设备已完成型式检验，预计明年启动更大规模临床试验。',
    source: '中国科学报',
    publish_time: '2026-11-12 14:45:00',
    cover_prompt: 'brain computer interface medical technology futuristic'
  }
];

// 图文列表测试数据
const wlq_galleryList = [
  { title: '海边的日落延时', description: '摄影师在海边使用无人机航拍记录日落全过程，金色余晖铺满海面，层次分明的云彩随时间缓缓流动。', category: '摄影', create_time: '2026-11-19 18:30:00', prompt: 'drone aerial view of sea sunset golden light' },
  { title: '智能手表新品体验', description: '新一代智能手表采用全面屏设计，表盘边框进一步收窄，续航提升至 14 天，健康监测新增血压趋势功能。', category: '数码', create_time: '2026-11-18 10:00:00', prompt: 'smartwatch product closeup on desk with soft light' },
  { title: '城市夜景车流延时', description: '城市 CBD 十字路口的夜景延时摄影，车流灯光汇成光带，玻璃幕墙倒映着霓虹，展现都市夜晚的活力。', category: '摄影', create_time: '2026-11-17 21:15:00', prompt: 'city night traffic light trails long exposure' },
  { title: '高速公路超充站投运', description: '新建高速服务区超充站正式投运，单枪最大输出功率 600kW，充电 10 分钟可补充续航 400 公里。', category: '出行', create_time: '2026-11-16 14:20:00', prompt: 'electric vehicle charging station highway service area' },
  { title: '秋日山间栈道徒步', description: '秋色浸染的山间木栈道成为徒步热门路线，层林尽染，云海在山谷间翻涌，吸引大批户外爱好者打卡。', category: '户外', create_time: '2026-11-15 09:40:00', prompt: 'autumn mountain wooden trail hiking colorful forest' },
  { title: '智慧工厂机械臂产线', description: '智慧工厂装配车间内，六轴机械臂与视觉检测系统协同作业，产线自动化率达到 92%，良品率显著提升。', category: '工业', create_time: '2026-11-14 16:50:00', prompt: 'robotic arms assembly line smart factory industrial' },
  { title: '春日樱花盛开', description: '城市公园内数千株樱花进入盛花期，粉色花海吸引市民驻足拍照，园方增设夜间灯光赏樱专场。', category: '自然', create_time: '2026-11-13 12:25:00', prompt: 'cherry blossom park in full bloom pink flowers spring' },
  { title: '绿色数据中心探访', description: '采用液冷技术的新一代数据中心 PUE 降至 1.1 以下，服务器机柜整齐排布，算力集群昼夜运转。', category: '科技', create_time: '2026-11-12 11:05:00', prompt: 'green data center server racks rows glowing lights' }
];

async function wlq_main() {
  // 1. 连接时先不指定库，创建数据库
  const wlq_conn = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || ''
  });

  const wlq_dbName = process.env.DB_NAME || 'wlq_db';
  await wlq_conn.query(
    'CREATE DATABASE IF NOT EXISTS `' + wlq_dbName + '` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci'
  );
  await wlq_conn.query('USE `' + wlq_dbName + '`');

  // 2. 建表
  await wlq_conn.query(`
    CREATE TABLE IF NOT EXISTS wlq_news (
      id INT AUTO_INCREMENT PRIMARY KEY,
      title VARCHAR(200) NOT NULL COMMENT '新闻标题',
      summary VARCHAR(500) NOT NULL COMMENT '新闻摘要',
      content TEXT NOT NULL COMMENT '新闻正文',
      source VARCHAR(100) NOT NULL COMMENT '新闻来源',
      publish_time DATETIME NOT NULL COMMENT '发布时间',
      cover_img VARCHAR(500) DEFAULT NULL COMMENT '封面图URL'
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci
  `);

  // 3. 幂等插入：表中无数据时才插入
  const [wlq_rows] = await wlq_conn.query('SELECT COUNT(*) AS wlq_count FROM wlq_news');
  if (wlq_rows[0].wlq_count > 0) {
    console.log('wlq_news 已有 ' + wlq_rows[0].wlq_count + ' 条数据，跳过插入');
  } else {
    for (const wlq_n of wlq_newsList) {
      await wlq_conn.query(
        'INSERT INTO wlq_news (title, summary, content, source, publish_time, cover_img) VALUES (?, ?, ?, ?, ?, ?)',
        [wlq_n.title, wlq_n.summary, wlq_n.content, wlq_n.source, wlq_n.publish_time, wlq_cover(wlq_n.cover_prompt)]
      );
    }
    console.log('已插入 ' + wlq_newsList.length + ' 条科技新闻测试数据');
  }

  // 4. 建图文表 wlq_gallery（幂等）
  await wlq_conn.query(`
    CREATE TABLE IF NOT EXISTS wlq_gallery (
      id INT AUTO_INCREMENT PRIMARY KEY,
      title VARCHAR(200) NOT NULL COMMENT '标题',
      description VARCHAR(500) NOT NULL COMMENT '描述',
      img_url VARCHAR(500) DEFAULT NULL COMMENT '图片URL',
      category VARCHAR(100) DEFAULT NULL COMMENT '分类',
      create_time DATETIME NOT NULL COMMENT '创建时间'
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci
  `);

  const [wlq_gRows] = await wlq_conn.query('SELECT COUNT(*) AS wlq_count FROM wlq_gallery');
  if (wlq_gRows[0].wlq_count > 0) {
    console.log('wlq_gallery 已有 ' + wlq_gRows[0].wlq_count + ' 条数据，跳过插入');
  } else {
    for (let i = 0; i < wlq_galleryList.length; i++) {
      const wlq_g = wlq_galleryList[i];
      // 封面图使用 picsum 固定 seed 真实照片（文生图接口需鉴权不可用）
      const wlq_img = 'https://picsum.photos/seed/wlqg' + (i + 1) + '/640/480';
      await wlq_conn.query(
        'INSERT INTO wlq_gallery (title, description, img_url, category, create_time) VALUES (?, ?, ?, ?, ?)',
        [wlq_g.title, wlq_g.description, wlq_img, wlq_g.category, wlq_g.create_time]
      );
    }
    console.log('wlq_gallery 建表完成，已插入 ' + wlq_galleryList.length + ' 条图文测试数据');
  }

  await wlq_conn.end();
}

wlq_main().catch(function (wlq_err) {
  console.error('初始化失败：', wlq_err.message);
  process.exit(1);
});
