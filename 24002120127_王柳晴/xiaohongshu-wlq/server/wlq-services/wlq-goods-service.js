/**
 * 姓名：wlq | 学号：24002120127
 * 时间：2026-12-11 | 大模型：GLM-5.3-Flash
 * 文件名：wlq-goods-service.js  商品业务逻辑层（持有 SQL）
 * 说明：
 *  商品列表（channel/kw 搜索 + 分页）/ 商品详情
 *  约定：成功返回数据对象；业务失败抛出 { status, message } 错误对象
 */
const db = require('../wlq-db');

/* 商品列表（列表 + 搜索 + 分页） */
function wlq_list_goods(query) {
  const { channel = '', kw = '' } = query;
  const page = Math.max(1, parseInt(query.page) || 1);
  const size = Math.min(20, parseInt(query.size) || 6);

  let sql = 'SELECT * FROM wlq_goods WHERE 1=1';
  const args = [];
  if (channel && channel !== '推荐') { sql += ' AND wlq_channel=?'; args.push(channel); }
  if (kw) { sql += ' AND wlq_title LIKE ?'; args.push(`%${kw}%`); }
  const total = db.prepare(sql.replace('SELECT *', 'SELECT COUNT(*) AS n')).get(...args).n;
  sql += ' ORDER BY id DESC LIMIT ? OFFSET ?';
  const rows = db.prepare(sql).all(...args, size, (page - 1) * size);
  return { page, size, total, list: rows };
}

/* 商品详情 */
function wlq_get_goods_detail(id) {
  const row = db.prepare('SELECT * FROM wlq_goods WHERE id=?').get(id);
  if (!row) throw { status: 404, message: '商品不存在' };
  return row;
}

module.exports = { wlq_list_goods, wlq_get_goods_detail };
