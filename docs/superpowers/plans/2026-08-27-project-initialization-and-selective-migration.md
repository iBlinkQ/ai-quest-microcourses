# AI Quest 微课初始化与选择性迁移 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 建立具有全新 Git 历史和 Project Cairn 的 AI Quest 微课仓库，并从固定词典提交迁移经过筛选的公开语料与产品经验。

**Architecture:** 新仓库以 Project Cairn 保存本地项目知识，以 `content/*.json` 保存与旧前端解耦的公开语料，以 `curriculum/` 和 `docs/product/` 保存可提交的课程及产品决策。一次性迁移脚本只通过 `git show <ref>:<path>` 读取旧仓库固定提交，不读取其工作树。

**Tech Stack:** Git、Project Cairn Markdown/YAML、Node.js 标准库、JSON。

**Spec:** `docs/superpowers/specs/2026-08-27-project-initialization-and-selective-migration-design.md`

## Global Constraints

- 旧仓库 `/Users/blinkq/ai-quest-dictionary` 全程只读。
- 迁移源固定为 `7e4a18a781ca9194339540bb25a1b743f72a9694`。
- 不迁移旧 Cairn、星图代码、图片或 Git 历史。
- `cairn/` 必须被 Git 忽略；`.cairn/config.yaml` 必须被跟踪。
- 不安装运行时依赖；迁移结果和验证只使用 Node.js 标准库与 JSON。

---

### Task 1: 初始化 Git 与 Project Cairn

**Files:**
- Create: `.gitignore`
- Create: `AGENTS.md`
- Create: `CLAUDE.md`
- Create: `.cairn/config.yaml`
- Create: `cairn/LOG.md`
- Create: `cairn/ROADMAP.md`
- Create: `cairn/migration-decisions.md`

**Interfaces:**
- Consumes: 已确认的 Cairn 配置和空 GitHub 远端。
- Produces: 独立 `main` 仓库、`origin` 远端、可供后续任务读取的项目规则与路线图。

- [x] **Step 1: 初始化独立 Git 仓库**

Run: `git init -b main && git remote add origin https://github.com/iBlinkQ/ai-quest-microcourses.git`

Expected: `git rev-parse --show-toplevel` 返回当前目录，`git remote get-url origin` 返回指定地址。

- [x] **Step 2: 渲染 Project Cairn 文件**

使用中文模板生成文件，冻结 `git_policy: ignore`、`migration_mode: start_fresh`、Obsidian provider 和 `skill_spec_date: 2026-08-07`；`.gitignore` 写入由 `cairn init` 管理的 `cairn/` 规则。

- [x] **Step 3: 验证初始化边界**

Run: `git check-ignore -v cairn/LOG.md && test -f .cairn/config.yaml && ! git check-ignore .cairn/config.yaml`

Expected: `cairn/LOG.md` 被忽略，`.cairn/config.yaml` 存在且不被忽略。

### Task 2: 生成选择性迁移语料

**Files:**
- Create: `scripts/migrate-public-corpus.mjs`
- Create: `content/public-terms.json`
- Create: `content/public-relations.json`
- Create: `content/migration-manifest.json`
- Create: `content/source-index.md`

**Interfaces:**
- Consumes: `--source-repo`、`--source-ref`；旧提交中的启用清单、词条 Markdown、关系 YAML。
- Produces: `public-terms.json` 数组、`public-relations.json` 数组和带计数/来源的 manifest。

- [x] **Step 1: 编写只读迁移脚本**

脚本使用 `child_process.execFileSync('git', ['-C', sourceRepo, 'show', sourceRef + ':' + file])` 读取固定提交；从启用清单取得 ID，解析词条 frontmatter 与三个正文区块，过滤关系，输出 JSON。输出词条不得包含 `image` 或 `imageFocus`。

- [x] **Step 2: 运行迁移**

Run: `node scripts/migrate-public-corpus.mjs --source-repo /Users/blinkq/ai-quest-dictionary --source-ref 7e4a18a781ca9194339540bb25a1b743f72a9694`

Expected: 输出报告 `212 terms, 172 relations`。

- [x] **Step 3: 写入精简来源索引**

`content/source-index.md` 记录实际引用的 8 个内容来源，以及北美英语发音口径来源；注明游戏证据、真实项目背景和教学例句的边界。

### Task 3: 落地微课决策、课程规划与单词抽屉经验

**Files:**
- Create: `README.md`
- Create: `docs/product/microcourse-decisions.md`
- Create: `docs/product/word-drawer-experience.md`
- Create: `curriculum/course-plan.md`
- Create: `cairn/course-planning.md`
- Create: `cairn/word-drawer-experience.md`
- Modify: `cairn/LOG.md`
- Modify: `cairn/ROADMAP.md`

**Interfaces:**
- Consumes: Task 2 的语料计数、两个 Quest 的实际流程和旧侧栏已验证经验。
- Produces: 可提交的产品/课程文档与被忽略的 Cairn 当前真相记录。

- [x] **Step 1: 写入产品边界与 README**

明确目标人群、两个 Quest、212 词基线、来源边界、图片暂缓和旧项目排除项。

- [x] **Step 2: 写入八单元课程骨架**

Market Marshes 四单元覆盖数据选择、清洗与训练、测试与评估、预测后的行动；Dusky Dunes 四单元覆盖隐私、图像与标签、真实世界测试、公平与人工监督。每单元写明学习成果、核心词和验收练习。

- [x] **Step 3: 写入单词抽屉经验**

保留头部/正文顺序、`en-US` 朗读、历史导航、桌面/手机布局和可访问性；把星图、旧 React 组件和精确前端实现列为非迁移项。

- [x] **Step 4: 更新 Cairn 当前状态**

LOG 按最新记录在前的顺序记录初始化与选择性迁移；ROADMAP 勾选已完成里程碑并保留课程时长、交互形式、首个 MVP 单元等开放问题。

### Task 4: 验证、提交与远端交付

**Files:**
- Create: `scripts/validate-migration.mjs`

**Interfaces:**
- Consumes: `content/*.json`、Git 忽略规则和文档边界。
- Produces: 可重复运行的迁移验收结果与远端 `main`。

- [x] **Step 1: 编写迁移验证脚本**

验证恰有 212 个唯一词条、172 条关系，关系端点存在，Quest/优先级/等级集合合法，词条无图片字段，manifest SHA/计数一致。

- [x] **Step 2: 运行验收**

Run: `node scripts/validate-migration.mjs`

Expected: `MIGRATION_VALIDATION_OK terms=212 relations=172`。

Run: `git status --short --ignored && git diff --check`

Expected: `cairn/` 显示为 ignored；没有空白错误；旧仓库状态未变化。

- [ ] **Step 3: 提交并推送全新历史**

Run: `git add . && git commit -m "Initialize AI Quest microcourses" && git push -u origin main`

Expected: 远端 `main` 指向本地唯一初始提交，提交内容不含 `cairn/`、旧 Git 历史、星图代码或图片。
