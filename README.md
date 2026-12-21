# THE GOLDEN RULE

PSY4150 课程展示用道德角色扮演网页游戏。

## 本地启动

在项目根目录使用 Node.js LTS 和 npm。当前环境检测到 Node.js v24.18.0 和 npm 11.16.0。

```sh
npm install
npm run dev
```

开发服务器配置地址为 http://127.0.0.1:5173/。端口被占用时，Vite 会退出并提示。

点击 **NEW GAME**，选择第一句台词。WASD 或方向键移动，Z 或 Enter 调查、快显当前台词和推进对白。与庭院三名 NPC 交谈并结束集结对白后，从右侧出口进入营地。沿营地小径向右进入 Bramblewood，从 Bramblewood 左侧回营地。

探索时点击 **HINT [H]** 或按 H 查看当前提示。碰到空地的小怪后进入 B01 **FIRST FIGHT**，可不限时练习四心移动，按 Enter 开始 15 秒战斗。战后使用 Continue，失败可用 Retry。B02 胜利后先与 WHITE 互动，小队分工后可在森林采集。营地对白中的关怀回应可为 PINK 提升最大 HP。B03 可提前挑战，失败可以重试或回营地。B03 战后可再次进入 Bramblewood 挑战 B04，B04 获救后先回营地与同伴交流。再次进入遭遇区，在出战前选择控制方式。B05 和解后，从 Bramblewood 北侧进入章末。画布为 480 × 270，按整数倍显示。

## Phase 04B 开发者入口

开发服务器启动后打开 [Developer Portal](http://127.0.0.1:5173/?dev=1)。五场试炼、Free Sandbox 和 Main Menu 都可直接进入。战斗站位从右往左为 PINK（方向键）、WHITE（IJKL）、GREEN（TFGH）、VIOLET（WASD）。默认从右侧来弹，下拉菜单可选相邻两侧组合。

侧栏显示状态、时长、已用时间、在场与已发射子弹数、命中数。可暂停、重试、返回 Portal，或调整单心 HP、速度、方向和波次。各心默认 3 HP，开场满条。数字栏可输入 0–100 HP，设置同时作用于当前和重试。B03 使用与 B02 一致的多高度波次，仍可调整波数及偏移。B04 的 A / C 使用同一套攻击参数，B 可直接测试一次 WHITE 的自动拦截。B05 可切换 Hostile / Friendly。

保存配置后，下次进入同一关自动恢复 HP、时长、弹幕及控制设置。B05 敌对状态的四个出生点处于弹道之外，可先观察再行动。Free Sandbox 可独立保存配置。Developer Portal 与调参面板只在开发环境可用，正式流程可直接进入 B01。

## 正式剧情检查点

启动本地开发服务器后，从 [Developer Portal](http://127.0.0.1:5173/?dev=1) 的 **Story checkpoints** 选择入口，或直接打开以下链接。

- [Story · After B02 victory](http://127.0.0.1:5173/?dev=1&checkpoint=after-b02)
- [Story · B03 — The Shield](http://127.0.0.1:5173/?dev=1&checkpoint=b03)（10 Max HP，开始时有 5 秒摆阵）
- [Story · Before B04](http://127.0.0.1:5173/?dev=1&checkpoint=b04)
- [Story · Before WHITE interception](http://127.0.0.1:5173/?dev=1&checkpoint=white-rescue)（PINK 和 WHITE 各剩 1 HP）
- [Story · Camp recovery and conversations](http://127.0.0.1:5173/?dev=1&checkpoint=recovery)
- [Story · B04 second-half preparation](http://127.0.0.1:5173/?dev=1&checkpoint=released)
- [Story · B05 hostile encounter](http://127.0.0.1:5173/?dev=1&checkpoint=monster-hostile)
- [Story · B05 hostile short trial](http://127.0.0.1:5173/?dev=1&checkpoint=monster-short)
- [Story · B05 choice after three encounters](http://127.0.0.1:5173/?dev=1&checkpoint=monster-choice)
- [Story · B05 fourth talk](http://127.0.0.1:5173/?dev=1&checkpoint=monster-talk-four)
- [Story · Friendly barrage](http://127.0.0.1:5173/?dev=1&checkpoint=friendly-barrage)
- [Story · North exit after reconciliation](http://127.0.0.1:5173/?dev=1&checkpoint=north-exit)
- [Story · PINK chapter ending](http://127.0.0.1:5173/?dev=1&checkpoint=chapter-ending)

正式战斗侧栏提供 **Skip Fight / 跳过战斗**。B01–B03 走正常胜利分支。B04 前半段跳到挡弹，后半段可跳至战后剧情。开发版检查点使用本轮会话状态，试玩章末不会写入正式通关记录。

## 配乐试听

运行 `npm run dev`，打开 [Developer Mode](http://127.0.0.1:5173/?dev=1)，展开侧栏顶部的 **Music Preview**。可从下拉菜单选择 The Golden Tree 的 V1、V2A、V2B、V3C 或 V3D，再按 **Play**。播放时可切换循环、调整总音量和独奏或静音各声部。

标题页、金苹果和序章使用 The Golden Tree (Prophecy)，庭院和森林使用 Self，战斗使用 Four Hearts，章末淡入 The Golden Tree (Prophecy)。播放器在首次交互后启动。左下角可静音或恢复场景音乐。打开 Music Preview 会暂时暂停场景音乐，关闭面板后继续。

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

Phase 07 的 Pages 工作流已运行。已发布版本的实际站点地址以 GitHub **Settings → Pages** 或 **Actions → Deploy game to GitHub Pages** 的部署记录为准。Phase 08 在本地验收。

## 项目文档

- [游戏设计](docs/GAME_DESIGN.md)
- [美术规范](docs/ART_DIRECTION.md)
- [开发路线图](docs/ROADMAP.md)
- [开发日志](docs/DEV_LOG.md)
- [已知问题](docs/KNOWN_ISSUES.md)
