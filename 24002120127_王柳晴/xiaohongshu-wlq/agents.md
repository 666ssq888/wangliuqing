# 仿小红书完整网站 · 项目说明（agents.md）

> 时间：2026-12-11 | 大模型：GLM-5.3-Flash
> 作者：王柳晴(wlq)　学号：24002120127　时间：2026-12-06
> 课程：高级网页设计　选题：模仿小红书APP

## 一、运行方式

```bash
npm install      # 首次安装 express
npm start        # 启动 Node 服务器（真实后端 + 真实数据库）
# 浏览器打开 http://localhost:8127/index.html
```

- 后端：**路径A** —— Node.js + Express + **SQLite**（Node 24 内置 `node:sqlite`，真实数据库文件 `data/wlq.db`，首次启动自动建表并写入种子数据）
- 移动端页面固定宽度 480px，不要求响应式；`viewport` 均已正确设置

## 二、页面清单（前台 12 页，均含页头/主体/页脚）

| 页面 | 文件 | 说明 |
|------|------|------|
| 首页 | public/index.html | 关注/发现/同城三入口，默认发现 |
| 关注 | public/follow.html | 已关注作者笔记流 |
| 发现 | public/discover.html | 频道瀑布流 |
| 同城 | public/local.html | 定位提示 + 同城内容 |
| 市集 | public/market.html | 搜索栏 + 10个图标入口 + 商品流 |
| 消息 | public/message.html | 三个快捷入口 + 会话列表 |
| 我 | public/profile.html | 详细资料页（数据/橱窗卡片/里程碑弹窗） |
| 创作者中心 | public/creator.html | 数据总览 + canvas 趋势图 |
| 笔记详情 | public/detail.html | 轮播图 + 点赞收藏 + 评论 |
| 发布笔记 | public/publish.html | 表单校验 + **LLM AI 生成文案** |
| 登录 | public/login.html | 表单校验 + 登录态保持 |
| 注册 | public/register.html | 表单校验 + 图形验证码 |

后台管理（单独计算）：`public/admin/wlq-admin.html`
管理员账号 `wlq` / 密码 `24002120127`（见 server/wlq-config.js）

## 三、数据与接口（15 个，RESTful，统一响应 `{code, msg, data}`）

1. `GET /api/wlq/notes` 笔记列表（tab/channel/搜索kw/分页）
2. `GET /api/wlq/notes/:id` 笔记详情
3. `GET /api/wlq/goods` 商品列表（channel/搜索kw/分页）
4. `GET /api/wlq/goods/:id` 商品详情
5. `GET /api/wlq/entries` 市集图标入口
6. `GET /api/wlq/messages` 消息列表
7. `GET /api/wlq/auth/captcha` 图形验证码（SVG）
8. `POST /api/wlq/auth/register` 注册（scrypt 加密 + 验证码校验）
9. `POST /api/wlq/auth/login` 登录（7天会话）
10. `GET /api/wlq/auth/me` 当前登录用户
11. `POST /api/wlq/auth/logout` 退出登录
12. `POST /api/wlq/notes` 发布笔记（需登录）
13. `POST /api/wlq/ai/caption` LLM 生成文案（需登录）
14. `/api/wlq/admin/{notes|goods|users}` 后台 CRUD（GET列表/GET详情/POST新增/PUT修改/DELETE删除，**未登录401拦截**）
15. `GET /api/wlq/admin/stats` 仪表盘统计（图表真实数据驱动）

## 四、JS 效果（6 种）与动画（canvas/transition/animation 全覆盖）

**JS 交互（6种全覆盖）**
1. 轮播图：详情页自动播放 + 手势滑动切换（wlq-detail.js）
2. tab 选项卡：首页频道行 / 我的页签 / 后台实体切换
3. 滚动监听：瀑布流触底无限加载 + 返回顶部按钮显隐
4. 本地存储：点赞/收藏状态、搜索历史、定位选择、登录态（localStorage）
5. 表单校验：登录/注册/发布逐项正则校验 + 行内错误提示
6. 搜索过滤：首页/发现/同城/市集关键词搜索（接口层过滤）

**动画（3 类全用）**
- canvas：创作者中心折线图、后台仪表盘折线图/渐变柱状图（逐帧 requestAnimationFrame 绘制动画）
- transition：卡片按压缩放、按钮反馈、抽屉滑入滑出、轮播 transform
- @keyframes animation：消息红点闪烁、卡片入场、骨架屏微光、弹窗弹入、通知条滑入

## 五、登录与注册（高阶功能 2 项均实现）

1. **密码加密存储**：Node 内置 `crypto.scrypt` + 16字节随机盐（`salt:hash` 格式入库）
2. **图形验证码**：服务端随机生成 4 位字符并绘制 SVG（干扰线/随机旋转配色），5 分钟有效期
3. 登录态保持：HttpOnly Cookie token + 服务端 wlq_sessions 表，7 天有效；未登录访问后台接口统一 401 拦截

## 六、LLM 调用说明（七牛云）

- **调用目的**：发布页「AI 生成文案」——输入主题自动生成小红书风格标题+正文
- **实现方式**：前端 `POST /api/wlq/ai/caption` → 服务端 `server/wlq-ai.js` 调用七牛云 OpenAI 兼容接口 `chat/completions`（Key 配置于 `server/wlq-config.js`，不暴露给前端）
- **使用效果**：登录后在发布页输入主题（如"冬日穿搭"），点击按钮约 2~5 秒返回标题与正文并自动填入表单；未配置 Key 时给出明确错误提示
- 模型与域名可在 `wlq-config.js` 按七牛云文档调整

## 七、规范与资源

- 命名规范：CSS 类名、JS 变量/函数名、数据库表名及字段名一律 `wlq_` 前缀（如 `wlq_notes` 表、`wlq_title` 字段、`wlq_api()`、`.wlq_tabbar`）
- 所有文件头注释含 姓名 wlq、学号 24002120127、时间
- 图片全部为本地文件（`public/assets/img/`，生成式原创图片），图标为本地内联 SVG，字体使用系统字体栈；**无 CDN、无外链图片、无文字截图充当页面图**
- 统一响应格式、统一请求封装（public/js/wlq-api.js）

## 八、目录结构

```
小红书/
├── agents.md               本文档
├── package.json
├── server/                 真实后端（路径A）
│   ├── wlq-config.js       端口/Key/管理员配置
│   ├── wlq-db.js           SQLite 建表+种子数据
│   ├── wlq-auth.js         scrypt加密/验证码/会话/拦截
│   ├── wlq-ai.js           LLM 调用（七牛云）
│   └── wlq-server.js       Express 入口 + 15个接口
├── data/wlq.db             真实数据库文件（运行时生成）
└── public/
    ├── index/follow/discover/local/market/message/profile/
    │   creator/detail/publish/login/register .html   （12个前台页面）
    ├── admin/wlq-admin.html + wlq-admin.js            （后台管理）
    ├── css/*.css  js/*.js
    └── assets/img/*.jpg   本地图片资源（约45张）
```
