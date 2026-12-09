/**
 * ============================================================
 * 文件名：wlq-server.js  Express 服务器入口（路径A：真实后端+真实数据库）
 * 作者：王柳晴(wlq)  学号：24002120127  时间：2026-12-06
 * 说明：
 *  启动：npm start  →  http://localhost:3000/index.html
 *  接口风格：RESTful；统一响应格式 { code, msg, data }
 *    code=0 成功；401 未登录；400 参数错误；404 资源不存在
 *  接口清单（共 14 个）：
 *   [1] GET  /api/wlq/notes?tab=发现&channel=推荐&kw=关键词&page=1   笔记列表（含搜索）
 *   [2] GET  /api/wlq/notes/:id                                     笔记详情
 *   [3] GET  /api/wlq/goods?channel=推荐&kw=关键词&page=1           商品列表（含搜索）
 *   [4] GET  /api/wlq/goods/:id                                     商品详情
 *   [5] GET  /api/wlq/entries                                       市集图标入口
 *   [6] GET  /api/wlq/messages                                      消息列表
 *   [7] GET  /api/wlq/auth/captcha                                  图形验证码
 *   [8] POST /api/wlq/auth/register                                 注册（scrypt加密+验证码校验）
 *   [9] POST /api/wlq/auth/login                                    登录（保持登录状态）
 *   [10] GET  /api/wlq/auth/me                                      当前登录用户
 *   [11] POST /api/wlq/auth/logout                                  退出登录
 *   [12] POST /api/wlq/notes                                        发布笔记（需登录）
 *   [13] POST /api/wlq/ai/caption                                   LLM生成文案（需登录）
 *   [14] GET/POST/PUT/DELETE /api/wlq/admin/:entity(...)            后台管理（拦截未登录）
 *   [15] GET  /api/wlq/admin/stats                                  仪表盘统计数据
 * ============================================================
 */
const express = require('express');
const path = require('path');
const db = require('./wlq-db');
const config = require('./wlq-config');
const auth = require('./wlq-auth');
const ai = require('./wlq-ai');

const app = express();
app.use(express.json());

// 静态资源（前台页面、本地图片、图标）
const pubDir = path.join(__dirname, '..', 'public');
app.use(express.static(pubDir));

/* ---------------- 统一响应辅助 ---------------- */
const ok = (res, data, msg = 'ok') => res.json({ code: 0, msg, data });
const fail = (res, code, msg) => res.status(code).json({ code, msg, data: null });

/* ==================== [1] 笔记列表（列表+搜索+分页） ==================== */
app.get('/api/wlq/notes', auth.wlqUserGuard, (req, res) => {
  const { tab = '发现', channel = '', kw = '', city = '' } = req.query;
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const size = Math.min(20, parseInt(req.query.size) || 8);

  let sql = 'SELECT * FROM wlq_notes WHERE 1=1';
  const args = [];
  if (tab === '关注') sql += ' AND author_name=?', args.push('夏天妹妹'); // 关注页只展示已关注作者
  if (tab === '同城' || city) sql += ' AND city!=?', args.push('');
  if (channel && channel !== '推荐') sql += ' AND channel=?', args.push(channel);
  if (kw) sql += ' AND (title LIKE ? OR content LIKE ?)', args.push(`%${kw}%`, `%${kw}%`);
  if (city) sql += ' AND city=?', args.push(city);

  const total = db.prepare(sql.replace('SELECT *', 'SELECT COUNT(*) AS n')).get(...args).n;
  sql += ' ORDER BY id DESC LIMIT ? OFFSET ?';
  const rows = db.prepare(sql).all(...args, size, (page - 1) * size);
  ok(res, { page, size, total, list: rows });
});

/* ==================== [2] 笔记详情 ==================== */
app.get('/api/wlq/notes/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM wlq_notes WHERE id=?').get(req.params.id);
  if (!row) return fail(res, 404, '笔记不存在');
  row.images = JSON.parse(row.images || '[]');
  ok(res, row);
});

/* ==================== [3] 商品列表 ==================== */
app.get('/api/wlq/goods', (req, res) => {
  const { channel = '', kw = '' } = req.query;
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const size = Math.min(20, parseInt(req.query.size) || 6);

  let sql = 'SELECT * FROM wlq_goods WHERE 1=1';
  const args = [];
  if (channel && channel !== '推荐') sql += ' AND channel=?', args.push(channel);
  if (kw) sql += ' AND title LIKE ?', args.push(`%${kw}%`);
  const total = db.prepare(sql.replace('SELECT *', 'SELECT COUNT(*) AS n')).get(...args).n;
  sql += ' ORDER BY id DESC LIMIT ? OFFSET ?';
  const rows = db.prepare(sql).all(...args, size, (page - 1) * size);
  ok(res, { page, size, total, list: rows });
});

/* ==================== [4] 商品详情 ==================== */
app.get('/api/wlq/goods/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM wlq_goods WHERE id=?').get(req.params.id);
  if (!row) return fail(res, 404, '商品不存在');
  ok(res, row);
});

/* ==================== [5] 市集图标入口 ==================== */
const ENTRIES = [
  { name: '直播广场', icon: '/assets/img/i-live.jpg' },
  { name: '星光夜市', icon: '/assets/img/i-night.jpg' },
  { name: '美妙商店', icon: '/assets/img/i-shop.jpg' },
  { name: '好货市场', icon: '/assets/img/i-market.jpg' },
  { name: '宠粉清单', icon: '/assets/img/i-pet.jpg' },
  { name: '我的订单', icon: '/assets/img/i-order.jpg' },
  { name: '购物车', icon: '/assets/img/i-cart.jpg' },
  { name: '优惠券', icon: '/assets/img/i-coupon.jpg' },
  { name: '客服消息', icon: '/assets/img/i-service.jpg' },
  { name: '商品足迹', icon: '/assets/img/i-foot.jpg' }
];
app.get('/api/wlq/entries', (req, res) => ok(res, ENTRIES));

/* ==================== [6] 消息列表 ==================== */
app.get('/api/wlq/messages', (req, res) => {
  const rows = db.prepare('SELECT * FROM wlq_messages ORDER BY id DESC').all();
  ok(res, rows);
});

/* ==================== [7] 图形验证码 ==================== */
app.get('/api/wlq/auth/captcha', (req, res) => {
  const { id, svg, text } = auth.wlqMakeCaptcha();
  res.json({ code: 0, msg: 'ok', data: { id, svg, key: Buffer.from(text).toString('base64') } });
});

/* ==================== [8] 注册 ==================== */
app.post('/api/wlq/auth/register', async (req, res) => {
  const { username, nickname, password, captchaId, captchaText } = req.body || {};
  if (!/^[a-zA-Z0-9_]{3,20}$/.test(username || '')) return fail(res, 400, '用户名须为3-20位字母数字下划线');
  if (!nickname || nickname.length > 12) return fail(res, 400, '昵称不能为空且不超过12字');
  if (!password || password.length < 6) return fail(res, 400, '密码至少6位');
  if (!auth.wlqCheckCaptcha(captchaId, captchaText)) return fail(res, 400, '图形验证码错误');

  const exists = db.prepare('SELECT id FROM wlq_users WHERE username=?').get(username);
  if (exists) return fail(res, 400, '用户名已被注册');

  const info = db.prepare(
    `INSERT INTO wlq_users (username, nickname, password, red_id, bio, avatar)
     VALUES (?,?,?,?,?,?)`)
    .run(username, nickname, auth.wlqHashPassword(password),
      String(24002120127 + Math.floor(Math.random() * 10000)),
      '这个人很懒，什么都没有留下～', '/assets/img/a1.jpg');
  ok(res, { id: info.lastInsertRowid, username }, '注册成功');
});

/* ==================== [9] 登录 ==================== */
app.post('/api/wlq/auth/login', (req, res) => {
  const { username, password, role } = req.body || {};

  // 后台管理员登录
  if (role === 'admin') {
    if (username === config.admin.username && password === config.admin.password) {
      const token = auth.wlqCreateSession(0, 'admin');
      res.setHeader('Set-Cookie', `wlq_token=${token}; HttpOnly; Path=/; Max-Age=${7 * 24 * 3600}`);
      return ok(res, { username, role: 'admin' }, '后台登录成功');
    }
    return fail(res, 401, '管理员账号或密码错误');
  }

  const user = db.prepare('SELECT * FROM wlq_users WHERE username=?').get(username || '');
  if (!user || user.password === 'PENDING' || !auth.wlqVerifyPassword(password || '', user.password)) {
    return fail(res, 401, '用户名或密码错误');
  }
  const token = auth.wlqCreateSession(user.id, 'user');
  res.setHeader('Set-Cookie', `wlq_token=${token}; HttpOnly; Path=/; Max-Age=${7 * 24 * 3600}`);
  ok(res, { id: user.id, username: user.username, nickname: user.nickname, avatar: user.avatar }, '登录成功');
});

/* ==================== [10] 当前登录用户 ==================== */
app.get('/api/wlq/auth/me', auth.wlqUserGuard, (req, res) => {
  if (!req.wlqUser) return fail(res, 401, '未登录');
  ok(res, req.wlqUser);
});

/* ==================== [11] 退出登录 ==================== */
app.post('/api/wlq/auth/logout', (req, res) => {
  const s = auth.wlqGetSession(req);
  if (s) db.prepare('DELETE FROM wlq_sessions WHERE token=?').run(s.token);
  res.setHeader('Set-Cookie', 'wlq_token=; HttpOnly; Path=/; Max-Age=0');
  ok(res, null, '已退出');
});

/* ==================== [12] 发布笔记（需登录） ==================== */
app.post('/api/wlq/notes', auth.wlqUserGuard, (req, res) => {
  if (!req.wlqUser) return fail(res, 401, '请先登录后再发布');
  const { title, content, channel = '推荐', cover = '/assets/img/n-convenience.jpg' } = req.body || {};
  if (!title || title.length > 30) return fail(res, 400, '标题不能为空且不超过30字');
  const info = db.prepare(
    `INSERT INTO wlq_notes (title, cover, images, content, channel, author_name, author_avatar)
     VALUES (?,?,?,?,?,?,?)`)
    .run(title, cover, JSON.stringify([cover]), content || '', channel,
      req.wlqUser.nickname, req.wlqUser.avatar);
  ok(res, { id: info.lastInsertRowid }, '发布成功');
});

/* ==================== [13] LLM 生成文案（需登录） ==================== */
app.post('/api/wlq/ai/caption', auth.wlqUserGuard, async (req, res) => {
  if (!req.wlqUser) return fail(res, 401, '请先登录');
  try {
    const text = await ai.wlqAIGenerateCaption(req.body?.topic, req.body?.type);
    ok(res, { text }, 'AI 生成成功');
  } catch (e) {
    fail(res, 500, e.message);
  }
});

/* ==================== [15] 仪表盘统计（真实数据驱动图表，须在 :entity 路由之前注册） ==================== */
app.get('/api/wlq/admin/stats', auth.wlqAdminGuard, (req, res) => {
  const users = db.prepare('SELECT COUNT(*) AS n FROM wlq_users').get().n;
  const notes = db.prepare('SELECT COUNT(*) AS n FROM wlq_notes').get().n;
  const goods = db.prepare('SELECT COUNT(*) AS n FROM wlq_goods').get().n;
  const totalLikes = db.prepare('SELECT SUM(likes) AS n FROM wlq_notes').get().n || 0;

  // 近7天每日新增笔记（按 created_at 日期）
  const trend = db.prepare(
    `SELECT date(created_at) AS d, COUNT(*) AS n FROM wlq_notes
     WHERE created_at >= date('now','localtime','-6 days') GROUP BY d`).all();

  // 各频道笔记分布
  const channels = db.prepare(
    'SELECT channel, COUNT(*) AS n FROM wlq_notes GROUP BY channel ORDER BY n DESC').all();

  ok(res, { users, notes, goods, totalLikes, trend, channels });
});

/* ==================== [14] 后台管理 CRUD（拦截未登录） ==================== */
// 支持的实体表
const ADMIN_ENTITIES = { notes: 'wlq_notes', goods: 'wlq_goods', users: 'wlq_users' };
const ADMIN_FIELDS = {
  notes: ['title', 'cover', 'content', 'channel', 'city', 'author_name', 'author_avatar', 'likes', 'video'],
  goods: ['title', 'cover', 'price', 'coupon', 'final_price', 'sold', 'channel', 'comment'],
  users: ['username', 'nickname', 'red_id', 'bio', 'avatar', 'follows', 'fans', 'likes']
};

// 列表（含搜索 + 分页）
app.get('/api/wlq/admin/:entity', auth.wlqAdminGuard, (req, res) => {
  const table = ADMIN_ENTITIES[req.params.entity];
  if (!table) return fail(res, 404, '实体不存在');
  const { kw = '', page = 1, size = 10 } = req.query;
  const fields = ADMIN_FIELDS[req.params.entity].filter(f => isNaN(Number(f)) === false || true);
  const searchable = ADMIN_FIELDS[req.params.entity].filter(f => ['title', 'content', 'username', 'nickname', 'comment', 'channel', 'city'].includes(f));

  let sql = `SELECT * FROM ${table} WHERE 1=1`;
  const args = [];
  if (kw) {
    sql += ' AND (' + searchable.map(f => `${f} LIKE ?`).join(' OR ') + ')';
    searchable.forEach(f => args.push(`%${kw}%`));
  }
  const total = db.prepare(sql.replace('SELECT *', 'SELECT COUNT(*) AS n')).get(...args).n;
  sql += ' ORDER BY id DESC LIMIT ? OFFSET ?';
  const rows = db.prepare(sql).all(...args, Number(size), (Number(page) - 1) * Number(size));
  ok(res, { page: Number(page), size: Number(size), total, list: rows });
});

// 详情
app.get('/api/wlq/admin/:entity/:id', auth.wlqAdminGuard, (req, res) => {
  const table = ADMIN_ENTITIES[req.params.entity];
  if (!table) return fail(res, 404, '实体不存在');
  const row = db.prepare(`SELECT * FROM ${table} WHERE id=?`).get(req.params.id);
  if (!row) return fail(res, 404, '记录不存在');
  ok(res, row);
});

// 新增
app.post('/api/wlq/admin/:entity', auth.wlqAdminGuard, (req, res) => {
  const table = ADMIN_ENTITIES[req.params.entity];
  if (!table) return fail(res, 404, '实体不存在');
  const fields = ADMIN_FIELDS[req.params.entity];
  const vals = fields.map(f => req.body[f] ?? (f === 'likes' || f === 'sold' ? 0 : ''));
  const info = db.prepare(
    `INSERT INTO ${table} (${fields.join(',')}) VALUES (${fields.map(() => '?').join(',')})`
  ).run(...vals);
  ok(res, { id: info.lastInsertRowid }, '新增成功');
});

// 修改
app.put('/api/wlq/admin/:entity/:id', auth.wlqAdminGuard, (req, res) => {
  const table = ADMIN_ENTITIES[req.params.entity];
  if (!table) return fail(res, 404, '实体不存在');
  const fields = ADMIN_FIELDS[req.params.entity].filter(f => req.body[f] !== undefined);
  if (!fields.length) return fail(res, 400, '没有可更新字段');
  db.prepare(`UPDATE ${table} SET ${fields.map(f => `${f}=?`).join(',')} WHERE id=?`)
    .run(...fields.map(f => req.body[f]), req.params.id);
  ok(res, { id: Number(req.params.id) }, '修改成功');
});

// 删除
app.delete('/api/wlq/admin/:entity/:id', auth.wlqAdminGuard, (req, res) => {
  const table = ADMIN_ENTITIES[req.params.entity];
  if (!table) return fail(res, 404, '实体不存在');
  db.prepare(`DELETE FROM ${table} WHERE id=?`).run(req.params.id);
  ok(res, null, '删除成功');
});

/* ---------- 页面路由（.html 直接访问） ---------- */
app.get('/', (req, res) => res.sendFile(path.join(pubDir, 'index.html')));

/* ---------- 启动 ---------- */
app.listen(config.port, () => {
  console.log(`仿小红书项目已启动(作者 wlq 王柳晴 24002120127): http://localhost:${config.port}/index.html`);
});
