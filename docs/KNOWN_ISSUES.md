# 已知问题

| 问题 | 原因与证据 | 恢复方式 | 状态 |
| --- | --- | --- | --- |
| 依赖、开发服务器及构建不可用 | npm 对默认 registry 和独立镜像的查询均返回 `ENOTFOUND`，离线安装返回 `ENOTCACHED` | 在可访问 npm registry 的环境中运行 `npm install` 生成锁文件，再验证开发服务器、浏览器和生产构建 | 依赖与锁文件已恢复，生产构建通过 |
| Git 无法初始化 | `git init` 创建项目的 `.git` 时返回 `Operation not permitted` | 在允许写入项目 `.git` 的环境中初始化仓库，完整验收后再提交 | 待恢复写权限 |
| 开发服务器和浏览器验收受阻 | `npm run dev` 返回 `listen EPERM`，浏览器访问时连接被拒绝 | 在允许监听本地端口的终端运行 `npm run dev`，分别进行所需版本的浏览器验收。走完 Phase 06 从封面到 B03 战后，包括同伴互动、重试和返回森林 | Phase 06 复现。实际操作、对白显示和浏览器音频待现场验证 |
| 四张示意图无法读取 | 下载返回 DNS 错误 | 读取原图后核对构图 | 本轮按文字规格绘制 |
| GitHub Pages 等待首次发布 | 项目无本地 Git 仓库或 remote，当前会话无法创建 `.git` | 在 Mac 终端初始化仓库，关联 GitHub，启用 Pages 的 GitHub Actions 来源后跑工作流 | 暂无线上地址 |
