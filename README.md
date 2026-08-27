# AI Quest 微课

面向 10 岁以上中文母语学习者，把 Google AI Quest 的 Market Marshes 与 Dusky Dunes 拆成短小、可练习、可验收的中文微课。

## 当前状态

项目已完成独立仓库、Project Cairn 和首批内容底座初始化，但还没有把课程规划实现成可运行网页或视频课程。

- 语料基线：212 个公开启用词条、172 条双语关系。
- 课程规划：两个 Quest、八个学习单元的骨架。
- 产品经验：已提炼单词抽屉的内容顺序、朗读、历史和无障碍要求。
- 图片、旧星图、旧前端代码和 Git 历史均未迁移。

## 目录

- `content/`：从固定提交选择性迁移的公开词条、关系、来源与迁移清单。
- `curriculum/`：课程规划，不把规划写成已完成课程。
- `docs/product/`：新项目的正式产品决定和体验输入。
- `scripts/`：只读迁移与本地验证脚本。
- `.cairn/`：Project Cairn 配置；本地 `cairn/` 知识层按项目决定不进入 Git。

## 来源与边界

迁移来源固定为本地旧仓库 `/Users/blinkq/ai-quest-dictionary` 的提交 `7e4a18a781ca9194339540bb25a1b743f72a9694`。迁移脚本只使用 `git show` 读取该提交，不读取旧仓库工作树。

本项目不包含旧 Cairn、星图代码、Next.js/Three.js 实现、图片资产、依赖、构建配置、分支或提交历史。详细记录见 `content/migration-manifest.json`。

## 验证

```bash
node --test scripts/migrate-public-corpus.test.mjs
node scripts/validate-migration.mjs
```

## 许可状态

代码、原创课程文字和未来素材的许可方式尚未确定。来源链接不等于内容授权；对外发布前应补充清楚的许可与第三方声明。
