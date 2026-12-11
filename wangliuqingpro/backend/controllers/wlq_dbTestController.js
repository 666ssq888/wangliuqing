/**
 * 姓名：wlq | 学号：24002120127
 * 时间：2026-11-20 | 大模型：GLM-5.3-Flash
 * 说明：数据库连接测试控制器。
 *       用户名/密码由前端表单提交，主机/端口等其余配置从 backend/.env 读取，
 *       凭据不写死在代码里。
 */
const mysql = require('mysql2');

/**
 * POST /api/db-test
 * 请求体（JSON）：{ "wlq_user": "root", "wlq_password": "******" }
 * 成功响应：{ code: 0, msg: "数据库连接成功", data: { wlq_version: "8.0.x" } }
 * 失败响应：{ code: 1, msg: "数据库连接失败：xxx", data: {} }
 */
function wlq_dbTest(wlq_req, wlq_res) {
  const wlq_body = wlq_req.body || {};
  const wlq_user = wlq_body.wlq_user;
  const wlq_password = wlq_body.wlq_password;

  // 参数校验（系统边界：来自用户输入）
  if (!wlq_user || typeof wlq_password !== 'string') {
    return wlq_res.json({ code: 1, msg: '缺少用户名或密码', data: {} });
  }

  // 主机/端口从 .env 读取，账号密码来自前端表单
  const wlq_conn = mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: wlq_user,
    password: wlq_password,
    connectTimeout: 5000
  });

  wlq_conn.connect(function (wlq_err) {
    if (wlq_err) {
      console.error('[wlq] 数据库连接失败：', wlq_err.message);
      wlq_conn.end();
      return wlq_res.json({
        code: 1,
        msg: '数据库连接失败：' + wlq_err.message,
        data: {}
      });
    }

    // 查询数据库版本
    wlq_conn.query('SELECT VERSION() AS wlq_version', function (wlq_err2, wlq_rows) {
      wlq_conn.end();
      if (wlq_err2) {
        console.error('[wlq] 版本查询失败：', wlq_err2.message);
        return wlq_res.json({
          code: 1,
          msg: '数据库连接失败：' + wlq_err2.message,
          data: {}
        });
      }
      console.log('[wlq] 数据库连接成功，版本：', wlq_rows[0].wlq_version);
      return wlq_res.json({
        code: 0,
        msg: '数据库连接成功',
        data: { wlq_version: wlq_rows[0].wlq_version }
      });
    });
  });
}

module.exports = { wlq_dbTest };
