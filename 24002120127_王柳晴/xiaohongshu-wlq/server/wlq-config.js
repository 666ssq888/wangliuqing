/**
 * ============================================================
 * 文件名：wlq-config.js  全局配置
 * 作者：王柳晴(wlq)  学号：24002120127  时间：2026-12-06
 * 说明：项目全局配置（端口 / 数据库路径 / LLM 密钥 / 管理员账号）
 *       七牛云 LLM 使用 OpenAI 兼容接口，Key 在此处填入即可真实调用
 * ============================================================
 */

module.exports = {
  // 服务端口
  port: 3000,

  // SQLite 数据库文件路径（相对项目根）
  dbFile: 'data/wlq.db',

  // ---- LLM 配置（七牛云，OpenAI 兼容接口）----
  llm: {
    // 七牛云 AI 大模型推理 OpenAI 兼容地址
    baseUrl: 'https://api.qnaigc.com/v1',
    model: 'deepseek/deepseek-v4-flash',   // 七牛云可用模型（原 deepseek-v3 已下线）
    apiKey: '在此填入你的七牛云APIKey（真实密钥不入库）', // 王柳晴的七牛云 Key
    timeoutMs: 20000
  },

  // ---- 后台管理员（登录后台管理页使用）----
  admin: {
    username: 'wlq',
    password: '24002120127'
  },

  // 会话有效期（毫秒）：7 天
  sessionTtl: 7 * 24 * 3600 * 1000
};
