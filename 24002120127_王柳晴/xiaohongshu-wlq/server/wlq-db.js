/**
 * 姓名：wlq | 学号：24002120127
 * 时间：2026-12-11 | 大模型：GLM-5.3-Flash
 * 文件名：wlq-db.js  数据库层（SQLite，Node 24 内置 node:sqlite）
 * 说明：真实数据库建表 + 种子数据；三张业务表 notes/goods/users
 *       外加 sessions(登录会话) 与 messages(消息)
 */
const { DatabaseSync } = require('node:sqlite');
const path = require('path');
const fs = require('fs');
const config = require('./wlq-config');

// 确保数据目录存在
const dbDir = path.join(__dirname, '..', path.dirname(config.dbFile));
fs.mkdirSync(dbDir, { recursive: true });

const db = new DatabaseSync(path.join(__dirname, '..', config.dbFile));

/* ---------------- 建表 ---------------- */
db.exec(`
CREATE TABLE IF NOT EXISTS wlq_users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  wlq_username TEXT UNIQUE NOT NULL,      -- 用户名（登录用）
  wlq_nickname TEXT NOT NULL,             -- 昵称（展示用）
  wlq_password TEXT NOT NULL,             -- scrypt 加密后的密文 salt:hash
  wlq_red_id TEXT NOT NULL,               -- 小红书号
  wlq_bio TEXT DEFAULT '',                -- 简介
  wlq_avatar TEXT DEFAULT '/assets/img/a1.jpg',
  wlq_follows INTEGER DEFAULT 0,
  wlq_fans INTEGER DEFAULT 0,
  wlq_likes INTEGER DEFAULT 0,
  wlq_created_at TEXT DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS wlq_notes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  wlq_title TEXT NOT NULL,                -- 笔记标题
  wlq_cover TEXT NOT NULL,                -- 封面图（本地路径）
  wlq_images TEXT DEFAULT '[]',           -- 详情轮播图 JSON 数组
  wlq_content TEXT DEFAULT '',            -- 正文
  wlq_channel TEXT DEFAULT '推荐',         -- 频道：推荐/穿搭/美食/旅游/家居/美妆
  wlq_city TEXT DEFAULT '',               -- 同城（城市名，空则不属于同城）
  wlq_author_name TEXT NOT NULL,          -- 作者昵称
  wlq_author_avatar TEXT NOT NULL,        -- 作者头像
  wlq_likes INTEGER DEFAULT 0,            -- 点赞数
  wlq_collects INTEGER DEFAULT 0,         -- 收藏数
  wlq_comments INTEGER DEFAULT 0,         -- 评论数
  wlq_video INTEGER DEFAULT 0,            -- 1=视频笔记（播放角标）
  wlq_created_at TEXT DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS wlq_goods (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  wlq_title TEXT NOT NULL,                -- 商品标题
  wlq_cover TEXT NOT NULL,                -- 商品图
  wlq_price REAL NOT NULL,                -- 现价
  wlq_coupon TEXT DEFAULT '',             -- 券信息（如 满15减10）
  wlq_final_price REAL NOT NULL,          -- 券后价
  wlq_sold INTEGER DEFAULT 0,             -- 已售数量
  wlq_channel TEXT DEFAULT '推荐',         -- 频道：推荐/穿搭/运动/食饮/生鲜/潮玩/家居
  wlq_comment TEXT DEFAULT '',            -- 买家评论
  wlq_created_at TEXT DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS wlq_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  wlq_name TEXT NOT NULL,                 -- 消息来源名
  wlq_avatar TEXT NOT NULL,
  wlq_preview TEXT NOT NULL,              -- 最后一条消息摘要
  wlq_time_text TEXT NOT NULL,            -- 展示时间（昨天/10-09）
  wlq_unread INTEGER DEFAULT 0            -- 未读红点 1/0
);

CREATE TABLE IF NOT EXISTS wlq_sessions (
  wlq_token TEXT PRIMARY KEY,             -- 会话令牌
  wlq_user_id INTEGER NOT NULL,
  wlq_role TEXT DEFAULT 'user',           -- user / admin
  wlq_created_at TEXT DEFAULT (datetime('now','localtime')),
  wlq_expire_at INTEGER NOT NULL          -- 过期时间戳
);
`);

/* ---------------- 种子数据（仅首次为空时写入） ---------------- */
function wlq_seed() {
  const c1 = db.prepare('SELECT COUNT(*) AS n FROM wlq_notes').get().n;
  if (c1 > 0) return;

  const insNote = db.prepare(
    `INSERT INTO wlq_notes (wlq_title, wlq_cover, wlq_images, wlq_content, wlq_channel, wlq_city, wlq_author_name, wlq_author_avatar, wlq_likes, wlq_collects, wlq_comments, wlq_video, wlq_created_at)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`);

  const N = [
    ['去饭店超爱吃的小炒腊牛肉！自己炒一大盘','/assets/img/n-food-beef.jpg','["/assets/img/n-food-beef.jpg","/assets/img/n-bbq.jpg"]','腊牛肉提前泡软，大火爆炒，加干辣椒和蒜苗，比饭店还香！配料表在图3','美食','', '夏妈厨房','/assets/img/a3.jpg',685,321,58,0,'2026-11-28 12:00'],
    ['冷空气中总是夹杂着幸福感（•‿•）','/assets/img/n-skincare.jpg','["/assets/img/n-skincare.jpg","/assets/img/n-car-couple.jpg"]','秋冬日报：一杯热美式 + 新买的面霜，冬天的幸福就是这么简单','穿搭','', 'sssslin','/assets/img/a2.jpg',296,108,23,0,'2026-11-30 09:20'],
    ['无广！国产双色眼影盘测评✏️到底怎么选','/assets/img/n-eyeshadow.jpg','["/assets/img/n-eyeshadow.jpg","/assets/img/n-white-girl.jpg"]','两盘国货双色眼影上脸对比，附手法教程，新手照抄就行～','美妆','', '喵哒_miaoda','/assets/img/a8.jpg',3726,1204,215,0,'2026-11-25 20:10'],
    ['无法拒绝欧洲的圣诞之夜🌲🌲🌲','/assets/img/n-christmas.jpg','["/assets/img/n-christmas.jpg","/assets/img/n-village.jpg"]','维也纳圣诞集市打卡，热红酒配教堂夜景，氛围感拉满','旅游','', 'Doubleliker','/assets/img/a5.jpg',2446,890,132,0,'2026-12-01 18:30'],
    ['别怕 我在 #夏天妹妹','/assets/img/n-white-girl.jpg','["/assets/img/n-white-girl.jpg","/assets/img/n-village.jpg"]','短剧《夏天妹妹》第7集更新，白衬衫红丝带造型花絮','推荐','', '夏天妹妹','/assets/img/a3.jpg',56000,12000,3000,1,'2026-11-29 19:00'],
    ['《山鸟》','/assets/img/n-village.jpg','["/assets/img/n-village.jpg","/assets/img/n-sunset.jpg"]','独立短片《山鸟》乡村取景花絮，院子里的晾衣绳和柴火','推荐','', '夏天妹妹','/assets/img/a3.jpg',100000,30000,5200,1,'2026-10-04 15:00'],
    ['自驾游我在车里拍了100张','/assets/img/n-car-couple.jpg','["/assets/img/n-car-couple.jpg","/assets/img/n-lake-hike.jpg"]','和男朋友的自驾vlog，车内自拍技巧：抓住自然光','推荐','', '小鹿茸','/assets/img/a6.jpg',1520,400,66,0,'2026-12-02 11:00'],
    ['一小时600米极限爬升','/assets/img/n-lake-hike.jpg','["/assets/img/n-lake-hike.jpg","/assets/img/n-sunset.jpg"]','徒步日记：高山湖泊线，累到失联但值了！装备清单见评论区','旅游','', '杨采钰ORA','/assets/img/a4.jpg',2572,980,120,0,'2026-11-20 08:00'],
    ['cosplay 正片首曝！红色系','/assets/img/n-cosplay.jpg','["/assets/img/n-cosplay.jpg","/assets/img/n-white-girl.jpg"]','游戏角色cos返图，绿发造型做了6个小时','推荐','', '雾枝','/assets/img/a7.jpg',986,452,77,0,'2026-12-03 21:00'],
    ['自己改造的出租屋卧室 谁懂啊','/assets/img/n-bedroom.jpg','["/assets/img/n-bedroom.jpg","/assets/img/n-rent-room.jpg"]','出租屋改造清单：床品/落地灯/挂画，全部链接在图9','家居','', '家居小队长','/assets/img/a2.jpg',3210,1500,201,0,'2026-12-04 10:30'],
    ['深夜便利店 randomly 拍的','/assets/img/n-convenience.jpg','["/assets/img/n-convenience.jpg","/assets/img/n-bbq.jpg"]','城市夜拍教程：便利店灯光下的人像参数','推荐','', '三口在拍','/assets/img/a1.jpg',555,210,33,0,'2026-12-01 23:00'],
    ['我们在辽宁字节节招人啦！','/assets/img/n-poster.jpg','["/assets/img/n-poster.jpg"]','社团纳新，时间安排和岗位要求如图，欢迎报名～','同城','大连','每日分享','/assets/img/a6.jpg',14,5,2,0,'2026-12-05 09:00'],
    ['东北顶配100元烤串拌饭 肉里找饭','/assets/img/n-bbq.jpg','["/assets/img/n-bbq.jpg","/assets/img/n-food-beef.jpg"]','5毛猪肉串加了100串，肉里找饭，疯狂加饭！','同城','大连','小肉龙龙龙','/assets/img/a7.jpg',2470,830,150,0,'2026-12-04 19:00'],
    ['雲上！！真不考虑宣传一下吗','/assets/img/n-wardrobe.jpg','["/assets/img/n-wardrobe.jpg"]','本地服装店探店，针织开衫和帆布包绝配','同城','大连','穿大衣的猫','/assets/img/a8.jpg',98,30,6,0,'2026-12-03 14:00'],
    ['本人诚心出售 三室两厅','/assets/img/n-rent-room.jpg','["/assets/img/n-rent-room.jpg","/assets/img/n-bedroom.jpg"]','采光好，拎包入住，随时看房','同城','大连','大连好房','/assets/img/a1.jpg',312,120,45,0,'2026-12-02 16:00'],
    ['日落雾景 随手拍都是大片','/assets/img/n-sunset.jpg','["/assets/img/n-sunset.jpg"]','雾天日落调色教程，参数在最后一张图','推荐','', '雾里看花','/assets/img/a5.jpg',1320,560,80,0,'2026-12-05 17:30']
  ];
  N.forEach(r => insNote.run(...r));

  const insGoods = db.prepare(
    `INSERT INTO wlq_goods (wlq_title, wlq_cover, wlq_price, wlq_coupon, wlq_final_price, wlq_sold, wlq_channel, wlq_comment, wlq_created_at)
     VALUES (?,?,?,?,?,?,?,?,?)`);
  const G = [
    ['FANCI范琦 · 紫藤花925银手链 送礼有面','/assets/img/g-bracelet.jpg',59,'立减50元',27.9,646,'推荐','“送人很有面，不错不…”'],
    ['维达 · 抽纸24包家用实惠装','/assets/img/g-tissue.jpg',15.9,'满15减10',5.1,13000,'家居','“质量很好，维达的，…”'],
    ['MINISO名创优品 · 气垫按摩梳 不扯头发','/assets/img/g-comb.jpg',19.9,'满30减6',15.9,890,'推荐','“梳起来真的不扯头发”'],
    ['针织开衫毛衣围巾套装 复古百搭','/assets/img/g-fabric.jpg',128,'跨店满减',109,340,'穿搭','“颜色和图片一致”'],
    ['大牌平替口红 #05 枫叶红 保湿不拔干','/assets/img/g-lipstick.jpg',35,'满99减20',35,2100,'美护','“显白！很润”'],
    ['可爱熊熊浮雕陶瓷果盘 沙拉碗','/assets/img/g-plate.jpg',12.9,'限时直降',7.9,61000,'家居','“很可爱，釉面光滑”'],
    ['卡通手机壳 硅胶软壳 全包防摔','/assets/img/g-phonecase.jpg',9.9,'拍三件免单',6.9,7200,'潮玩','“手感很好不黄”'],
    ['双11必入 智能家居黑科技套装','/assets/img/g-smarthome.jpg',299,'补贴110',189,555,'推荐','“联动很流畅”']
  ];
  G.forEach(r => insGoods.run(...r));

  const insMsg = db.prepare(
    `INSERT INTO wlq_messages (wlq_name, wlq_avatar, wlq_preview, wlq_time_text, wlq_unread) VALUES (?,?,?,?,?)`);
  [
    ['活动消息','/assets/img/a10.jpg','学分们集合！看看院人们最近在玩啥？','10-26',1],
    ['账号小秘薯','/assets/img/a9.jpg','【规则小课堂】导流避坑指南请查收嘿…','10-09',0]
  ].forEach(r => insMsg.run(...r));

  // 内置演示账号（密码 123456，scrypt 加盐加密存储）
  const demoSalt = require('crypto').randomBytes(16).toString('hex');
  const demoHash = `${demoSalt}:${require('crypto').scryptSync('123456', demoSalt, 32).toString('hex')}`;
  db.prepare(`INSERT INTO wlq_users (wlq_username, wlq_nickname, wlq_password, wlq_red_id, wlq_bio, wlq_avatar, wlq_follows, wlq_fans, wlq_likes)
              VALUES (?,?,?,?,?,?,?,?,?)`)
    .run('wlq01', 'wlq王柳晴', demoHash, '24002120127', '高级网页设计课程作业 · 仿小红书练习 ✨', '/assets/img/a11.jpg', 128, 356, 12000);
}
wlq_seed();

module.exports = db;
