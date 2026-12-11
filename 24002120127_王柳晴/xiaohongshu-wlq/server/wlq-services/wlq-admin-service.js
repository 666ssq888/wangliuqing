/**
 * 姓名：wlq | 学号：24002120127
 * 时间：2026-12-11 | 大模型：GLM-5.3-Flash
 * 文件名：wlq-admin-service.js  后台管理业务逻辑层（持有 SQL）
 * 说明：
 *  仪表盘统计（真实数据驱动图表）/
 *  notes|goods|users 三实体通用 CRUD（列表含搜索分页 / 详情 / 新增 / 修改 / 删除）
 *  约定：成功返回数据对象；业务失败抛出 { status, message } 错误对象
 */
const db = require('../wlq-db');

/* 支持的实体表 */
const wlq_admin_entities = { notes: 'wlq_notes', goods: 'wlq_goods', users: 'wlq_users' };

/* 各实体可写/可搜字段 */
const wlq_admin_fields = {
  notes: ['wlq_title', 'wlq_cover', 'wlq_content', 'wlq_channel', 'wlq_city', 'wlq_author_name', 'wlq_author_avatar', 'wlq_likes', 'wlq_video'],
  goods: ['wlq_title', 'wlq_cover', 'wlq_price', 'wlq_coupon', 'wlq_final_price', 'wlq_sold', 'wlq_channel', 'wlq_comment'],
  users: ['wlq_username', 'wlq_nickname', 'wlq_red_id', 'wlq_bio', 'wlq_avatar', 'wlq_follows', 'wlq_fans', 'wlq_likes']
};

/* 仪表盘统计 */
function wlq_admin_stats() {
  const users = db.prepare('SELECT COUNT(*) AS n FROM wlq_users').get().n;
  const notes = db.prepare('SELECT COUNT(*) AS n FROM wlq_notes').get().n;
  const goods = db.prepare('SELECT COUNT(*) AS n FROM wlq_goods').get().n;
  const totalLikes = db.prepare('SELECT SUM(wlq_likes) AS n FROM wlq_notes').get().n || 0;

  // 近7天每日新增笔记（按 wlq_created_at 日期）
  const trend = db.prepare(
    `SELECT date(wlq_created_at) AS d, COUNT(*) AS n FROM wlq_notes
     WHERE wlq_created_at >= date('now','localtime','-6 days') GROUP BY d`).all();

  // 各频道笔记分布
  const channels = db.prepare(
    'SELECT wlq_channel, COUNT(*) AS n FROM wlq_notes GROUP BY wlq_channel ORDER BY n DESC').all();

  return { users, notes, goods, totalLikes, trend, channels };
}

/* 实体列表（含搜索 + 分页） */
function wlq_admin_list(entity, query) {
  const table = wlq_admin_entities[entity];
  if (!table) throw { status: 404, message: '实体不存在' };
  const { kw = '', page = 1, size = 10 } = query;
  const searchable = wlq_admin_fields[entity].filter(f => ['wlq_title', 'wlq_content', 'wlq_username', 'wlq_nickname', 'wlq_comment', 'wlq_channel', 'wlq_city'].includes(f));

  let sql = `SELECT * FROM ${table} WHERE 1=1`;
  const args = [];
  if (kw) {
    sql += ' AND (' + searchable.map(f => `${f} LIKE ?`).join(' OR ') + ')';
    searchable.forEach(f => args.push(`%${kw}%`));
  }
  const total = db.prepare(sql.replace('SELECT *', 'SELECT COUNT(*) AS n')).get(...args).n;
  sql += ' ORDER BY id DESC LIMIT ? OFFSET ?';
  const rows = db.prepare(sql).all(...args, Number(size), (Number(page) - 1) * Number(size));
  return { page: Number(page), size: Number(size), total, list: rows };
}

/* 实体详情 */
function wlq_admin_detail(entity, id) {
  const table = wlq_admin_entities[entity];
  if (!table) throw { status: 404, message: '实体不存在' };
  const row = db.prepare(`SELECT * FROM ${table} WHERE id=?`).get(id);
  if (!row) throw { status: 404, message: '记录不存在' };
  return row;
}

/* 实体新增 */
function wlq_admin_create(entity, body) {
  const table = wlq_admin_entities[entity];
  if (!table) throw { status: 404, message: '实体不存在' };
  const fields = wlq_admin_fields[entity];
  const vals = fields.map(f => body[f] ?? (f === 'wlq_likes' || f === 'wlq_sold' ? 0 : ''));
  const info = db.prepare(
    `INSERT INTO ${table} (${fields.join(',')}) VALUES (${fields.map(() => '?').join(',')})`
  ).run(...vals);
  return { id: info.lastInsertRowid };
}

/* 实体修改（只更新请求体中出现的字段） */
function wlq_admin_update(entity, id, body) {
  const table = wlq_admin_entities[entity];
  if (!table) throw { status: 404, message: '实体不存在' };
  const fields = wlq_admin_fields[entity].filter(f => body[f] !== undefined);
  if (!fields.length) throw { status: 400, message: '没有可更新字段' };
  db.prepare(`UPDATE ${table} SET ${fields.map(f => `${f}=?`).join(',')} WHERE id=?`)
    .run(...fields.map(f => body[f]), id);
  return { id: Number(id) };
}

/* 实体删除 */
function wlq_admin_delete(entity, id) {
  const table = wlq_admin_entities[entity];
  if (!table) throw { status: 404, message: '实体不存在' };
  db.prepare(`DELETE FROM ${table} WHERE id=?`).run(id);
  return null;
}

module.exports = { wlq_admin_stats, wlq_admin_list, wlq_admin_detail, wlq_admin_create, wlq_admin_update, wlq_admin_delete };
