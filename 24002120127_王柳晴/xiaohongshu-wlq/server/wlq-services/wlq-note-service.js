/**
 * 姓名：wlq | 学号：24002120127
 * 时间：2026-12-11 | 大模型：GLM-5.3-Flash
 * 文件名：wlq-note-service.js  笔记业务逻辑层（持有 SQL）
 * 说明：
 *  笔记列表（tab/channel/kw/city 搜索 + 分页）/ 笔记详情 /
 *  市集图标入口 / 消息列表 / 发布笔记 / LLM 生成文案
 *  约定：成功返回数据对象；业务失败抛出 { status, message } 错误对象
 */
const db = require('../wlq-db');
const ai = require('../wlq-ai');

/* 市集图标入口静态数据 */
const wlq_entries = [
  { wlq_name: '直播广场', wlq_icon: '/assets/img/i-live.jpg' },
  { wlq_name: '星光夜市', wlq_icon: '/assets/img/i-night.jpg' },
  { wlq_name: '美妙商店', wlq_icon: '/assets/img/i-shop.jpg' },
  { wlq_name: '好货市场', wlq_icon: '/assets/img/i-market.jpg' },
  { wlq_name: '宠粉清单', wlq_icon: '/assets/img/i-pet.jpg' },
  { wlq_name: '我的订单', wlq_icon: '/assets/img/i-order.jpg' },
  { wlq_name: '购物车', wlq_icon: '/assets/img/i-cart.jpg' },
  { wlq_name: '优惠券', wlq_icon: '/assets/img/i-coupon.jpg' },
  { wlq_name: '客服消息', wlq_icon: '/assets/img/i-service.jpg' },
  { wlq_name: '商品足迹', wlq_icon: '/assets/img/i-foot.jpg' }
];

/* 笔记列表（列表 + 搜索 + 分页） */
function wlq_list_notes(query) {
  const { tab = '发现', channel = '', kw = '', city = '' } = query;
  const page = Math.max(1, parseInt(query.page) || 1);
  const size = Math.min(20, parseInt(query.size) || 8);

  let sql = 'SELECT * FROM wlq_notes WHERE 1=1';
  const args = [];
  if (tab === '关注') { sql += ' AND wlq_author_name=?'; args.push('夏天妹妹'); } // 关注页只展示已关注作者
  if (tab === '同城' || city) { sql += ' AND wlq_city!=?'; args.push(''); }
  if (channel && channel !== '推荐') { sql += ' AND wlq_channel=?'; args.push(channel); }
  if (kw) { sql += ' AND (wlq_title LIKE ? OR wlq_content LIKE ?)'; args.push(`%${kw}%`, `%${kw}%`); }
  if (city) { sql += ' AND wlq_city=?'; args.push(city); }

  const total = db.prepare(sql.replace('SELECT *', 'SELECT COUNT(*) AS n')).get(...args).n;
  sql += ' ORDER BY id DESC LIMIT ? OFFSET ?';
  const rows = db.prepare(sql).all(...args, size, (page - 1) * size);
  return { page, size, total, list: rows };
}

/* 笔记详情 */
function wlq_get_note_detail(id) {
  const row = db.prepare('SELECT * FROM wlq_notes WHERE id=?').get(id);
  if (!row) throw { status: 404, message: '笔记不存在' };
  row.wlq_images = JSON.parse(row.wlq_images || '[]');
  return row;
}

/* 市集图标入口 */
function wlq_list_entries() {
  return wlq_entries;
}

/* 消息列表 */
function wlq_list_messages() {
  return db.prepare('SELECT * FROM wlq_messages ORDER BY id DESC').all();
}

/* 发布笔记（登录态由 controller 校验后传入 user） */
function wlq_create_note(user, body) {
  const { wlq_title, wlq_content, wlq_channel = '推荐', wlq_cover = '/assets/img/n-convenience.jpg' } = body || {};
  if (!wlq_title || wlq_title.length > 30) throw { status: 400, message: '标题不能为空且不超过30字' };
  const info = db.prepare(
    `INSERT INTO wlq_notes (wlq_title, wlq_cover, wlq_images, wlq_content, wlq_channel, wlq_author_name, wlq_author_avatar)
     VALUES (?,?,?,?,?,?,?)`)
    .run(wlq_title, wlq_cover, JSON.stringify([wlq_cover]), wlq_content || '', wlq_channel,
      user.wlq_nickname, user.wlq_avatar);
  return { id: info.lastInsertRowid };
}

/* LLM 生成文案（调用七牛云 OpenAI 兼容接口） */
async function wlq_ai_caption(topic, type) {
  const text = await ai.wlq_ai_generate_caption(topic, type);
  return { text };
}

module.exports = { wlq_list_notes, wlq_get_note_detail, wlq_list_entries, wlq_list_messages, wlq_create_note, wlq_ai_caption };
