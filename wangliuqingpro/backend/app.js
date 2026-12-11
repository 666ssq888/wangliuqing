/**
 * 姓名：wlq | 学号：24002120127
 * 时间：2026-11-20 | 大模型：GLM-5.3-Flash
 * 说明：后端入口。Express + cors + express.static 托管 frontend/，端口 8127。
 */
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const path = require('path');

const wlq_app = express();

// 开放全部跨域（仅课程作业使用）
wlq_app.use(cors());

// 解析 JSON 与表单请求体
wlq_app.use(express.json());
wlq_app.use(express.urlencoded({ extended: true }));

// 托管前端静态资源目录
wlq_app.use(express.static(path.join(__dirname, '..', 'frontend')));

// 挂载 API 路由（全部以 /api/ 为前缀）
const wlq_indexRouter = require('./routes/wlq_index');
wlq_app.use('/api', wlq_indexRouter);

// 启动服务，端口固定 8127
const wlq_PORT = 8127;
wlq_app.listen(wlq_PORT, () => {
  console.log(`wlq 后端已启动：http://localhost:${wlq_PORT}`);
});
