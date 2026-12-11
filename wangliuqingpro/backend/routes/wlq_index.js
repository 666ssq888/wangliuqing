/**
 * 姓名：wlq | 学号：24002120127
 * 时间：2026-11-20 | 大模型：GLM-5.3-Flash
 * 说明：API 总路由，统一挂载各业务子路由。
 */
const express = require('express');
const wlq_router = express.Router();

// 健康检查：验证后端可用
const wlq_healthController = require('../controllers/wlq_healthController');
wlq_router.get('/wlq_health', wlq_healthController.wlq_health);

// 数据库连接测试
const wlq_dbTestController = require('../controllers/wlq_dbTestController');
wlq_router.post('/db-test', wlq_dbTestController.wlq_dbTest);

// 科技新闻列表
const wlq_newsController = require('../controllers/wlq_newsController');
wlq_router.get('/news', wlq_newsController.wlq_newsList);

// 图文列表
const wlq_galleryController = require('../controllers/wlq_galleryController');
wlq_router.get('/gallery', wlq_galleryController.wlq_galleryList);

// AI 聊天（中华美食街客服，支持硅基流动 / 七牛切换）
const wlq_chatController = require('../controllers/wlq_chatController');
wlq_router.post('/chat', wlq_chatController.wlq_chat);

// 在线客服（七牛云 AI）
const wlq_serviceController = require('../controllers/wlq_serviceController');
wlq_router.post('/service', wlq_serviceController.wlq_service);

// AI 服务商清单（前端下拉框数据源）
const wlq_aiProvidersController = require('../controllers/wlq_aiProvidersController');
wlq_router.get('/ai-providers', wlq_aiProvidersController.wlq_aiProviders);

module.exports = wlq_router;
