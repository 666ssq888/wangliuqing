/**
 * 姓名：wlq | 学号：24002120127
 * 时间：2026-12-11 | 大模型：GLM-5.3-Flash
 * 文件名：wlq-server.js  Express 服务器薄入口（分层架构说明）
 * 说明：
 *  启动：npm start  →  http://localhost:8127/index.html
 *  分层结构：
 *    wlq-routes/       路由层：URL→控制器映射（挂在 /api/wlq 前缀下）
 *    wlq-controllers/  控制器层：解析 req、调 service、统一响应
 *    wlq-services/     业务逻辑层：持有全部 SQL 与业务判断
 *    wlq-response.js   统一响应 { code, msg, data }（code=0 成功；401/400/404/500）
 *    wlq-auth.js       认证中间件（会话/验证码/拦截）；wlq-ai.js LLM 调用
 *  接口清单（共 15 个，URL 与行为不变）：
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
 */
const express = require('express');
const path = require('path');
const config = require('./wlq-config');

const app = express();
app.use(express.json());

// 静态资源（前台页面、本地图片、图标）
const pubDir = path.join(__dirname, '..', 'public');
app.use(express.static(pubDir));

// 挂载路由层（URL→控制器映射）
app.use('/api/wlq', require('./wlq-routes/wlq-note-routes'));
app.use('/api/wlq', require('./wlq-routes/wlq-goods-routes'));
app.use('/api/wlq', require('./wlq-routes/wlq-auth-routes'));
app.use('/api/wlq', require('./wlq-routes/wlq-admin-routes'));

/* ---------- 页面路由（.html 直接访问） ---------- */
app.get('/', (req, res) => res.sendFile(path.join(pubDir, 'index.html')));

/* ---------- 启动 ---------- */
app.listen(config.port, () => {
  console.log(`仿小红书项目已启动(作者 wlq 王柳晴 24002120127): http://localhost:${config.port}/index.html`);
});
