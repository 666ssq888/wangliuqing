@echo off
chcp 65001 >nul
title 仿小红书服务器 wlq 24002120127
cd /d %~dp0

if not exist node_modules echo 首次运行，安装依赖中... && call npm install

rem 2秒后自动打开浏览器访问首页
start "" cmd /c "timeout /t 2 /nobreak >nul & start http://localhost:8127/index.html"

echo ============================================
echo   仿小红书项目服务器启动中...
echo   浏览器访问: http://localhost:8127/index.html
echo   后台管理:   http://localhost:8127/admin/wlq-admin.html
echo   关闭本窗口即停止服务器
echo ============================================
node server/wlq-server.js

echo.
echo [提示] 服务器已退出。若提示端口被占用，说明服务器已在运行，
echo        直接用浏览器打开 http://localhost:8127/index.html 即可。
pause
