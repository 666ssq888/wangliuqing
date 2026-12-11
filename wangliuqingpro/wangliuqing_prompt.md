2026-11-20 | 在当前项目根目录创建 AGENTS.md，写入项目规则（前端原生三件套、后端 Node.js + Express 端口 8127、MySQL、wlq_ 命名前缀、文件头注释块、记录文件追加规则、统一 JSON 响应格式、前端控制台输出与 index.html 入口约定） | GLM-5.3-Flash

2026-11-20 | 请初始化本项目：1、git init + .gitignore（排除 node_modules、.env）+ 首次提交；2、按 AGENTS.md 规则创建前后端目录骨架、安装依赖；3、创建前端首页 index.html（姓名wlq、学号24002120127、项目名称、项目类别自选、所有完成页面的超链接、canvas 背景动画、页面美观）；4、创建 readme.md（含学号、姓名） | GLM-5.3-Flash

2026-11-20 | 创建运行后台的 bat 文件放在项目根目录：用 %~dp0 自动切换到 backend 目录（双击不受当前路径影响）、chcp 65001 避免中文日志乱码、启动命令与 package.json 脚本保持一致、结尾加 pause 使出错时窗口不关闭 | GLM-5.3-Flash

2026-11-20 | 反馈：http://localhost:8127 双击启动显示服务不可用。排查：8127 端口无监听、cmd 环境下 node 不在 PATH（实际安装在 %USERPROFILE%\.local\share\nodejs-v22）。修复：bat 改为先 where node 探测，失败则回退到已知安装路径或 Program Files，仍找不到给出明确错误提示 | GLM-5.3-Flash

2026-11-20 | 反馈：bat 还是打不开（窗口一闪而过）。排查：重定向输出发现 UTF-8 中文注释在 chcp 65001 后导致 cmd 解析错位（REM 被当命令执行、换行被吞使 pause 失效）；纯 ASCII 诊断 bat 正常。修复：wlq_start_backend.bat 重写为纯 ASCII（英文注释与提示），chcp 65001 保留用于服务端中文日志。验证：bat 启动后首页返回 200，进程保持运行 | GLM-5.3-Flash

2026-11-20 | 在 frontend/ 下创建 database.html：用户名（默认 root）密码（默认 Root@******）输入框 + 测试连接按钮；点击调用 POST /api/db-test 把用户名密码发给后端；后端用 mysql2 尝试连接 MySQL（主机等其余凭据从 backend/.env 读取，不写死），成功返回 code=0 与数据库版本、失败返回非 0 与错误信息；前端结果显示在页面（成功绿色/失败红色）并输出到控制台；index.html 添加本页超链接入口 | GLM-5.3-Flash

2026-11-20 | 完成科技新闻列表页面：MySQL 建表 wlq_news（id/title/summary/content/source/publish_time/cover_img）并插入 8 条真实科技新闻；后端提供 GET /api/news 按发布时间倒序返回统一 JSON；新建 frontend/news.html 顶部显示接口地址、下方列表展示标题摘要来源时间；fetch 获取并控制台输出；SQL 追加到 backend/wlq_database.md、接口追加到 backend/wlq_interface.md、提示词记录；index.html 添加入口链接 | GLM-5.3-Flash

2026-11-20 | 完成图文列表页面：MySQL 建表 wlq_gallery（id/title/description/img_url/category/create_time）插入 8 条测试数据；后端 GET /api/gallery 返回全部图文；新建 frontend/gallery.html 顶部显示接口地址、网格布局上图下文卡片（图片/标题/描述）、图片加载失败显示占位色块不出现破图、手机端单列适配；记录写入 wlq_database.md / wlq_interface.md / wangliuqing_prompt.md，首页加入口。附：文生图 URL 需鉴权无法直出图片，改用 picsum 固定 seed 真实照片 | GLM-5.3-Flash
2026-11-25 | 使用硅基流动API key创建基本AI应用:AI聊天（Api-key：sk-******，不写入文档）；要求：后端新增 POST /api/chat 代理调用硅基流动 chat/completions，Key 从 backend/.env 读取；前端新建 chat.html 聊天界面（消息气泡、输入框、Enter 发送 / Shift+Enter 换行、清空对话、请求中动画、错误提示、控制台输出），首页添加入口；追加接口记录 | DeepSeek-V4.1-Flash


2026-11-25 | 更新硅基流动配置：正在使用 https://api.siliconflow.cn/v1，模型 deepseek-ai/DeepSeek-V4-Flash，API Key 见 backend/.env | DeepSeek-V4.1-Flash


2026-11-25 | 使用七牛的 api key 完成在线客服页面（Model ID：qiniu/conatus-free，OpenAI BaseURL：https://api.qnaigc.com/v1，Api-key 见 backend/.env 的 QINIU_API_KEY）；实现 POST /api/service 代理调用七牛云 AI，系统提示词限定为校园二手交易平台客服；前端新建 service.html 在线客服窗口（客服头像与在线状态、常见问题快捷提问、带时间气泡、输入中动画、清空会话、控制台输出），首页添加入口 | DeepSeek-V4.1-Flash


2026-11-25 | 把 AI 聊天改造成“中华美食街在线客服”：只回答营业时间、招牌菜、配送范围三类问题，问到其他内容时礼貌引导留言；要求写出 system 提示词、测试 5 个问题（3 个该答、2 个该拒），并说明为什么这样写能“管住”模型 | DeepSeek-V4.1-Flash


2026-11-25 | 让页面支持在“硅基流动 / 七牛”之间切换（后端读取配置即可，前端加一个下拉框），并能够正常演示切换后照常对话 | DeepSeek-V4.1-Flash


2026-11-27 | 用 Supabase 创建模拟小红书数据库（users/notes/comments 三张表，各 8 条中文模拟数据，均开启 RLS 且仅匿名可读、service_role 可写），在 frontend/ 下新建 xiaohongshu.html 模拟小红书首页：原生 HTML/CSS/JS 无任何第三方库和 CDN，瀑布流双列卡片（封面/标题/作者/点赞数），话题标签筛选，点击卡片弹层查看笔记全文与评论列表，数据通过 fetch 调用 Supabase REST API（anon 公开密钥），数据与错误均输出到控制台；首页 index.html 添加入口链接 | GLM-5.3-Flash
