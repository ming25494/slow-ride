# 我的搭子 2.0

主角按用户最新照片绘制：棕色长发、刘海、自然脸部和黑色拉链上衣，头像图标同步更新。

公网：https://ming25494.github.io/slow-ride/buddy/

在项目上层运行 `python3 -m http.server 8934 --bind 127.0.0.1`，打开 http://127.0.0.1:8934/talking-buddy/ 。上层 talking-rider.html 为单文件版本；麦克风优先使用公网 HTTPS 或 localhost。

- 摸头、戳脸、挠肚子、点脚、拨刘海和两侧长发。
- 六种食物，可拖到嘴边，也可选好后点击嘴巴；柠檬、辣椒、汽水有特殊反应。
- 自动听一句、停顿后变声复读，再继续听；手动模式为点击开始和结束。单句最长约 8 秒，无声等待 30 秒退出。
- 接星星、记忆顺序、戳气球、音乐旋律四种小游戏。
- 星币、每日任务、每日礼物，六种衣服颜色、三种配饰及三种房间主题。
- 拍照导出 PNG，音效开关、音量及三档复读声音。
- 可添加到手机主屏幕，首次联网后可离线打开。录音仅保存在当前页面内存。

验证记录：../artifacts/talking-buddy-v2/browser-check.json。已用浏览器验证模拟麦克风两轮自动复读、手动录音、嘴型、喂食、换装持久化、拍照下载、四种游戏界面与气球得分奖励、离线加载，以及 360 / 390 / 430 像素手机和桌面布局。物理麦克风听测和手机系统安装尚未人工验证。

旧版在 ../artifacts/talking-buddy-v2/baseline/，旧单文件在 ../artifacts/talking-buddy-v2/previous-local.html。验证与恢复记录在同一 artifacts/talking-buddy-v2 目录。
