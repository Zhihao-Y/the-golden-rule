# THE GOLDEN RULE

PSY4150 课程展示用道德角色扮演网页游戏。

## 本地启动

在项目根目录使用 Node.js LTS 和 npm。当前环境检测到 Node.js v24.18.0 和 npm 11.16.0。

```sh
npm install
npm run dev
```

开发服务器配置地址为 http://127.0.0.1:5173/。端口被占用时，Vite 会退出并提示。

点击 **NEW GAME**，选择第一句台词。用 Z 或 Enter 推进序章和对话，WASD 或方向键移动。与庭院三名 NPC 完整交谈，结束集结对话后从右侧出口进入森林。走近森林道路上的怪物会直接进入 B01。先看键位提示并练习 6 秒，之后开始 15 秒战斗。胜利后点 Continue 返回森林，失败后点 Retry 立刻重试。两项操作也支持 Z 或 Enter。文字逐字显示时，按一次 Z 或 Enter 显示本页全文，再按一次继续。画布为 480 × 270，按整数倍显示。

B01 后跟随森林前方的小怪进入 B02。B02 后可在森林接触三位同伴交谈，首次完成每段互动时提升 PINK 的最大 HP。B03 可以直接挑战，失败可重试或回森林补完互动。

## Phase 04B 开发者入口

开发服务器启动后打开 [Developer Portal](http://127.0.0.1:5173/?dev=1)。五场试炼、Free Sandbox 和 Main Menu 都可直接进入。战斗站位从右往左为 PINK（方向键）、WHITE（IJKL）、GREEN（TFGH）、VIOLET（WASD）。默认从右侧来弹，下拉菜单可选相邻两侧组合。

侧栏显示状态、时长、已用时间、在场与已发射子弹数、命中数。可暂停、重试、返回 Portal，或调整单心 HP、速度、方向和波次。各心默认 3 HP，开场满条。数字栏可输入 0–100 HP，设置同时作用于当前和重试。B03 使用与 B02 一致的多高度波次，仍可调整波数及偏移。B04 的 A / C 使用同一套攻击参数，B 可直接测试一次 WHITE 的自动拦截。B05 可切换 Hostile / Friendly。

保存配置后，下次进入同一关自动恢复 HP、时长、弹幕及控制设置。B05 敌对状态的四个出生点处于弹道之外，可先观察再行动。Free Sandbox 可独立保存配置。Developer Portal 与调参面板只在开发环境可用，正式流程可直接进入 B01。

## 配乐试听

运行 `npm run dev`，打开 [Developer Mode](http://127.0.0.1:5173/?dev=1)，展开侧栏顶部的 **Music Preview**。可从下拉菜单选择 The Golden Tree 的 V1、V2A、V2B、V3C 或 V3D，再按 **Play**。播放时可切换循环、调整总音量和独奏或静音各声部。

标题页、金苹果和序章使用 The Golden Tree (Prophecy)，庭院和森林使用 Self，战斗使用 Four Hearts。播放器在首次交互后启动。左下角可静音或恢复场景音乐。打开 Music Preview 会暂时暂停场景音乐，关闭面板后继续。

各版本的完整 WAV、分轨和 MIDI 在 `music/exports/<版本 ID>/`，可编辑乐谱在 `music/score/`。用已安装 NumPy 的 Python 运行 `python3 music/revise_tree.py` 重建并渲染两个新版。手动改过 V2 乐谱后，用 `--render-only` 渲染，保留手动编辑。用 `--variant golden-tree-processional` 或 `--variant golden-tree-prophecy` 可指定单一版本。

V3C 可用 `python3 music/compose_mystery.py` 单独重建，使用 `--render-only` 可保留对 V3C 乐谱的手动编辑。

V3D 可用 `python3 music/compose_mystery_flow.py` 单独重建，使用 `--render-only` 可保留对 V3D 乐谱的手动编辑。

## 生产构建

```sh
npm run build
```

该命令先执行 TypeScript 类型检查，再构建静态文件到 `dist/`。

## GitHub Pages

`.github/workflows/pages.yml` 在默认分支推送时自动运行，也可在 Actions 中手动运行。工作流用 Node.js 24 和锁文件构建，只发布 `dist/`。Vite 使用相对资源路径，可部署到仓库子路径或网站根目录。线上版本只开放正式游戏。

当前项目尚未连接 GitHub 仓库。先在 GitHub 选择已有仓库或创建一个空仓库，并自行选择可见性。在项目目录的 Mac 终端运行以下命令，将远程地址换成实际仓库 URL。

```sh
git init -b main
git remote add origin <实际仓库URL>
git add -- .github .gitignore AGENTS.md README.md content docs index.html music package.json package-lock.json public src tsconfig.json vite.config.ts
git diff --cached --name-only
git commit -m "Configure The Golden Rule for GitHub Pages"
git push -u origin main
```

若已有本地版本历史，请沿用其默认分支和已有 remote。第一次推送后，在仓库 **Settings → Pages → Build and deployment → Source** 选择 **GitHub Actions**。在 **Actions → Deploy game to GitHub Pages** 手动运行一次。成功后的 `github-pages` 部署记录会给出实际游戏网址。

## 项目文档

- [游戏设计](docs/GAME_DESIGN.md)
- [美术规范](docs/ART_DIRECTION.md)
- [开发路线图](docs/ROADMAP.md)
- [开发日志](docs/DEV_LOG.md)
- [已知问题](docs/KNOWN_ISSUES.md)
