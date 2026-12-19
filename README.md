# 查无此帖

「长夜三部曲」第一部。一款原创中文网页解谜游戏，带恐怖和讽刺意味，剧情、代码和画面全部由 AI 编写。纯静态页面，打开浏览器就能玩。

**在线试玩：<https://goodbyefox.github.io/PostNotFound/>**

> 2009 年 6 月 12 日，晚上十点。
> 你在澜州一家“网络信息服务公司”上夜班，今晚办公室只有你一个人。
> 桌上是一台旧电脑，主管留了一份交接须知，工单系统里的单子会一张一张派下来。
> 每张单子，你都可以照做，也可以不做。

## 玩法

- 整个游戏就是一台仿 Windows XP 的旧电脑：桌面、文件夹、浏览器、邮箱、聊天软件都能点开翻。
- 主管会通过工单系统派活。每张工单怎么处理由你决定，后果会一直跟到结局。
- 线索散在文件、网页、邮件和聊天记录里，需要自己对照、推理。不需要专业知识。
- 多选择、多结局，共六个结局。一局大约两到三小时。
- 进度自动保存在浏览器本地（localStorage），刷新或关掉再开都能接着玩。换浏览器或清除网站数据会丢档。
- 卡住的时候，可以看看右下角托盘，也可以在开始菜单里找找有没有能帮上忙的程序。

建议用电脑上的 Chrome 或 Edge 玩，窗口尽量开大，打开声音。

## 长夜三部曲

三个晚上，三台电脑，每次都只有你一个人。

三款游戏是同一种玩法：一张仿 Windows 的桌面，文件、网页、邮件、聊天记录随便翻，没有人告诉你该怎么做，你做的每个决定都会跟到结局。讲的都是屏幕另一头，那些把人当生意做的行当。

| | 游戏 | 那个晚上 | 桌面 | 结局 | 一局 | 链接 |
|---|---|---|---|---|---|---|
| 一 | **《查无此帖》**（本作） | 2009 年 6 月 12 日，一家“网络信息服务公司”的夜班 | Windows XP | 6 个 | 2–3 小时 | [在线试玩](https://goodbyefox.github.io/PostNotFound/) · [仓库](https://github.com/GoodbyeFox/PostNotFound) |
| 二 | [《对方正在输入…》](https://github.com/GoodbyeFox/GameTyping) | 2026 年 12 月 21 日冬至前夜，一家“数字亲人”公司的夜班 | Windows 11 | 8 个 | 2–3 小时 | [在线试玩](https://goodbyefox.github.io/GameTyping/) · [仓库](https://github.com/GoodbyeFox/GameTyping) |
| 三 | [《家人们》](https://github.com/GoodbyeFox/DearFamily) | 2026 年 2 月 10 日小年夜，家里那台共用的电脑 | Windows 11 | 8 个 | 1–2 小时 | [在线试玩](https://goodbyefox.github.io/DearFamily/) · [仓库](https://github.com/GoodbyeFox/DearFamily) |

三款都能单独玩，顺序随意。前两款发生在同一座城市，相隔十七年，玩过第一款的话，会在第二款里认出一些名字；第三款是一个独立的故事。

## 在线部署（GitHub Pages）

1. 把本目录的全部文件放到仓库根目录并推送。
2. 仓库 Settings → Pages → Source 选 `Deploy from a branch`，分支选 `main`，目录选 `/ (root)`。
3. 等一两分钟，访问 `https://<用户名>.github.io/<仓库名>/`。

## 本地运行

在本目录下起一个静态服务器即可，例如：

```
python3 -m http.server 8000
```

然后打开 http://localhost:8000/ 。直接双击 `index.html` 一般也能玩。

## 目录

```
index.html        入口
winkit.js / .css  仿 XP 桌面框架（WinKit）
core.js           游戏主逻辑
art.js photos.js  画面
game.css          游戏样式
data/             文件系统、网站、邮件、聊天等内容（含剧透，想玩的话先别翻）
img/              图片
```

## 说明

- 本作纯属虚构。故事里的人物、公司、学校、网站、地名均为杜撰，如有雷同纯属巧合。
- 游戏涉及未成年人被伤害、网络暴力等沉重话题，没有血腥画面，但部分文字和氛围可能让人不适。
- 游戏内图片为 AI 生成。
- 页面会从 Google Fonts 加载字体，加载不到时自动使用系统字体，不影响游玩。
- 许可证：署名即可。代码采用 MIT，剧情文本和图片等内容采用 CC BY 4.0，详见 [LICENSE](LICENSE)。
