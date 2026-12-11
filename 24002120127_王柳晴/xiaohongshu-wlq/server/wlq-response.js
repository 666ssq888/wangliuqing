/**
 * 姓名：wlq | 学号：24002120127
 * 时间：2026-12-11 | 大模型：GLM-5.3-Flash
 * 文件名：wlq-response.js  统一响应辅助（分层架构：公共响应层）
 * 说明：
 *  接口统一响应格式 { code, msg, data }：
 *    code=0 成功；401 未登录；400 参数错误；404 资源不存在；500 服务器错误
 *  wlq_ok(res, data, msg)  成功响应
 *  wlq_fail(res, code, msg) 失败响应（HTTP 状态码与 code 一致）
 */

/* 成功响应 */
const wlq_ok = (res, data, msg = 'ok') => res.json({ code: 0, msg, data });

/* 失败响应 */
const wlq_fail = (res, code, msg) => res.status(code).json({ code, msg, data: null });

module.exports = { wlq_ok, wlq_fail };
