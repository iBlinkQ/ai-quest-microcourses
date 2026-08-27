# AI Quest 微课初始化与选择性迁移设计

**状态**：已确认

**日期**：2026-08-27

## 目标

在空目录 `/Users/blinkq/ai-quest-microcourses` 建立独立的 AI Quest 微课项目，使用全新的 Git 历史和 Project Cairn。旧仓库 `/Users/blinkq/ai-quest-dictionary` 全程只读，只从固定提交选择性迁移微课决策依据、课程规划依据、前端公开启用词条数据和单词抽屉经验。

## 已确认配置

- GitHub：`https://github.com/iBlinkQ/ai-quest-microcourses.git`，远端为空。
- Project Cairn：`migration_mode: start_fresh`。
- `cairn/`：`git_policy: ignore`。
- 文档语言：中文。
- Obsidian：vault `BlinkObsidianVault`，目标 `30_工程知识库`，INDEX `30_工程知识库/INDEX.md`。
- 旧仓库基线：`7e4a18a781ca9194339540bb25a1b743f72a9694`。

## 迁移范围

1. 读取旧仓库提交中的 `data/active-terms.yaml`，迁移 212 个前端公开启用词条。
2. 从 `data/relations.yaml` 只保留两端都在启用清单中的 172 条关系。
3. 词条保留文字、双语解释、例句、音标、难度、Quest、优先级、别名和来源编号；移除图片与图片焦点字段。
4. 生成 JSON 语料与迁移清单，避免沿用旧网站的 Markdown/YAML 目录结构作为新项目 schema。
5. 将两个 Quest 的已验证流程整理为八个微课规划单元，但不把规划骨架写成已完成课程。
6. 将词条侧栏的布局、朗读、历史和无障碍经验整理为新项目的单词抽屉设计输入，不迁移实现代码。

## 明确排除

- 旧 `.git/`、分支、worktree、提交历史和远端配置。
- 旧 `AGENTS.md`、`CLAUDE.md`、`.cairn/` 和整个 `cairn/`。
- 星图、Three.js、Next.js、React 组件、测试、构建配置和依赖。
- 完整 303 词量产库、未公开关系、图片、SVG、审图工具和当前未提交修改。
- 未经再次确认，不向 Obsidian 执行知识毕业写入。

## 验收标准

- 新仓库拥有独立 `main` 历史，并连接指定空远端。
- `.cairn/config.yaml` 冻结已确认配置；`.gitignore` 忽略 `cairn/`，但不忽略 `.cairn/`。
- 迁移结果为 212 个词条、172 条关系；所有关系端点真实存在；迁移数据中没有图片字段。
- 来源提交、源路径、计数和排除项记录在迁移清单中。
- 课程规划和单词抽屉文档清楚标注“迁移依据”与“新项目决定”的边界。
- 验证脚本通过，Git 仅包含新项目文件，推送后远端 `main` 与本地一致。
