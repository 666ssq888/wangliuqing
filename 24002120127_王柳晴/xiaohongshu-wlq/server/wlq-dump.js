/**
 * ============================================================
 * 文件名：wlq-dump.js  数据库数据打印工具
 * 作者：王柳晴(wlq)  学号：24002120127  时间：2026-12-09
 * 说明：打印 SQLite 数据库的表结构与测试数据（用于报告截图 2.2.3）
 * 运行：在项目根目录执行  node server/wlq-dump.js
 * ============================================================
 */
const { DatabaseSync } = require('node:sqlite');
const db = new DatabaseSync('data/wlq.db');

const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(r => r.name);
console.log('数据库文件: data/wlq.db');
console.log('数据表:', tables.join(', '));

for (const t of tables) {
  console.log('\n===== ' + t + ' =====');
  console.table(db.prepare('SELECT * FROM ' + t + ' LIMIT 5').all());
}
