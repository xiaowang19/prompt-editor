# Prompt Editor 开源实施计划

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**目标:** 将 Prompt Editor 项目开源到 GitHub + Gitee 双平台

**架构:** 纯原生 JavaScript 项目，无需 Node.js 环境，直接浏览器运行

**技术栈:** 原生 JavaScript (ES Modules), HTML, CSS

---

## 实施概览

| 阶段 | 任务数 | 预计时间 |
|------|--------|----------|
| 阶段1: 基础配置 | 4 | 1天 |
| 阶段2: 代码整理 | 1 | 1天 |
| 阶段3: 文档完善 | 3 | 1天 |
| 阶段4: 发布上线 | 3 | 1天 |

---

## 阶段 1: 基础配置

### Task 1: 创建 LICENSE 文件

**文件:**
- 创建: `LICENSE`

**Step 1: 创建 MIT 许可证文件**

创建 `LICENSE` 文件，内容如下:

```
MIT License

Copyright (c) 2026 Prompt Editor

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

**Step 2: 验证文件创建成功**

运行: `ls LICENSE`
预期: 文件存在

---

### Task 2: 创建 .gitignore 文件

**文件:**
- 创建: `.gitignore`

**Step 1: 创建 .gitignore 文件**

创建 `.gitignore` 文件，内容如下:

```
# Editor
.vscode/
.idea/
*.swp
*.swo
*~

# OS
.DS_Store
Thumbs.db

# Logs
*.log
npm-debug.log*

# Temporary files
*.tmp
.cache/
```

**Step 2: 验证文件创建成功**

运行: `ls .gitignore`
预期: 文件存在

---

### Task 3: 初始化 Git 仓库

**文件:**
- 操作: 初始化 git

**Step 1: 初始化 git 仓库**

运行: `git init`
预期: Initialized empty Git repository

**Step 2: 添加所有文件并提交**

运行:
```bash
git add .
git commit -m "chore: initial commit - Prompt Editor v1.0"
```
预期: 提交成功

---

### Task 4: 整理测试文件目录

**文件:**
- 创建: `test/` 目录
- 移动: `test-simple.html`, `test-edit.html`, `test-use.html` 到 `test/` 目录

**Step 1: 创建 test 目录并移动文件**

运行:
```bash
mkdir -p test
mv test-simple.html test-edit.html test-use.html test/
```

**Step 2: 验证文件移动成功**

运行: `ls test/`
预期: 看到三个测试 HTML 文件

**Step 3: 提交更改**

运行:
```bash
git add .
git commit -m "chore: organize test files into test/ directory"
```
预期: 提交成功

---

## 阶段 2: 代码整理

### Task 5: 添加代码头部版权声明

**文件:**
- 修改: `src/index.js`
- 修改: `src/core/tokenizer.js`
- 修改: `src/core/suggestion.js`
- 修改: `src/core/index.js`
- 修改: `src/editor/editor.js`
- 修改: `src/editor/highlight.js`
- 修改: `src/editor/autocomplete.js`
- 修改: `src/editor/navigator.js`
- 修改: `src/editor/index.js`
- 修改: `src/ui/field-list.js`
- 修改: `src/ui/index.js`

**Step 1: 为 src/index.js 添加版权声明**

使用 Edit 工具添加:

```javascript
/**
 * Prompt Editor - 轻量级模板编辑器
 * @version 1.0.0
 * @license MIT
 * @author [Your Name]
 */
```

位置: 文件顶部，在现有注释之后

**Step 2: 为其他核心文件添加版权声明**

重复 Step 1，为以下文件添加版权声明:
- `src/core/tokenizer.js`
- `src/core/suggestion.js`
- `src/core/index.js`
- `src/editor/editor.js`
- `src/editor/highlight.js`
- `src/editor/autocomplete.js`
- `src/editor/navigator.js`
- `src/editor/index.js`
- `src/ui/field-list.js`
- `src/ui/index.js`

**Step 3: 提交代码更改**

运行:
```bash
git add .
git commit -m "chore: add copyright headers to source files"
```
预期: 提交成功

---

## 阶段 3: 文档完善

### Task 6: 完善中文 README

**文件:**
- 修改: `README.md`

**Step 1: 读取现有 README**

运行: `cat README.md`

**Step 2: 根据开源标准完善 README**

确保包含:
- [ ] 项目徽章（License、版本）
- [ ] 简洁的项目描述
- [ ] 特性列表
- [ ] 快速开始
- [ ] API 文档
- [ ] 模板语法说明
- [ ] 浏览器兼容性
- [ ] 贡献指南链接
- [ ] 许可证声明

**Step 3: 提交更改**

运行:
```bash
git add README.md
git commit -m "docs: enhance README with open source standards"
```
预期: 提交成功

---

### Task 7: 创建英文 README

**文件:**
- 创建: `README-en.md`

**Step 1: 创建英文版 README**

创建 `README-en.md`，基于中文版翻译，内容包括:

```markdown
# Prompt Editor

A lightweight, framework-free template editor component built with vanilla JavaScript.

## Features

- **Lightweight**: Pure vanilla JavaScript, no framework dependencies
- **Two Modes**: Edit mode (real-time field list updates) and Use mode (static field list)
- **Syntax Highlighting**: Variable syntax highlighting
- **Variable Navigation**: Tab/Shift+Tab for quick navigation
- **Field List**: Visual field navigation panel

## Quick Start

[翻译内容...]

## API

[翻译内容...]

## License

MIT License - see LICENSE file for details.
```

**Step 2: 提交更改**

运行:
```bash
git add README-en.md
git commit -m "docs: add English README"
```
预期: 提交成功

---

### Task 8: 创建贡献指南和更新日志

**文件:**
- 创建: `CONTRIBUTING.md`
- 创建: `CHANGELOG.md`

**Step 1: 创建 CONTRIBUTING.md**

```markdown
# Contributing to Prompt Editor

感谢你对 Prompt Editor 的兴趣！

## 如何贡献

1. Fork 本仓库
2. 创建功能分支 (`git checkout -b feature/amazing-feature`)
3. 提交更改 (`git commit -m 'Add amazing feature'`)
4. 推送分支 (`git push origin feature/amazing-feature`)
5. 创建 Pull Request

## 开发环境

只需在浏览器中打开 `test/test-edit.html` 即可进行开发测试。

## 代码规范

- 使用 ES Modules
- 遵循现有代码风格
- 添加必要的 JSDoc 注释

## 问题反馈

如有 Bug 或功能请求，请创建 GitHub Issue。
```

**Step 2: 创建 CHANGELOG.md**

```markdown
# Changelog

All notable changes to this project will be documented in this file.

## [1.0.0] - 2026-03-19

### Added
- Initial release
- Template variable parsing
- Syntax highlighting
- Variable navigation (Tab/Shift+Tab)
- Field list panel
- Autocomplete support
- Two working modes (edit/use)
```

**Step 3: 提交更改**

运行:
```bash
git add CONTRIBUTING.md CHANGELOG.md
git commit -m "docs: add CONTRIBUTING and CHANGELOG"
```
预期: 提交成功

---

## 阶段 4: 发布上线

### Task 9: 创建 GitHub 仓库并推送

**文件:**
- 操作: GitHub 仓库

**Step 1: 创建 GitHub 仓库**

在 GitHub 网站上创建新仓库 `prompt-editor`

**Step 2: 添加远程仓库**

运行:
```bash
git remote add origin https://github.com/[your-username]/prompt-editor.git
```

**Step 3: 推送到 GitHub**

运行:
```bash
git push -u origin master
```
预期: 推送成功

---

### Task 10: 创建 Gitee 仓库并同步

**文件:**
- 操作: Gitee 仓库

**Step 1: 创建 Gitee 仓库**

在 Gitee 网站上创建新仓库 `prompt-editor`

**Step 2: 添加 Gitee 远程仓库**

运行:
```bash
git remote add gitee https://gitee.com/[your-username]/prompt-editor.git
```

**Step 3: 推送到 Gitee**

运行:
```bash
git push -u gitee master
```
预期: 推送成功

---

### Task 11: 验证和最终整理

**文件:**
- 操作: 验证发布

**Step 1: 验证 GitHub 仓库**

访问: `https://github.com/[your-username]/prompt-editor`
确认:
- [ ] README.md 显示正常
- [ ] LICENSE 文件存在
- [ ] 代码文件完整

**Step 2: 验证 Gitee 仓库**

访问: `https://gitee.com/[your-username]/prompt-editor`
确认:
- [ ] README.md 显示正常
- [ ] LICENSE 文件存在
- [ ] 代码文件完整

**Step 3: 最终提交**

运行:
```bash
git tag v1.0.0
git push origin v1.0.0
git push gitee v1.0.0
```
预期: 标签推送成功

---

## 实施完成

所有任务完成后，项目将成功开源到 GitHub 和 Gitee 双平台。

**验收清单:**
- [ ] LICENSE 文件存在
- [ ] .gitignore 配置正确
- [ ] 所有源代码包含版权声明
- [ ] README.md 完善
- [ ] README-en.md 英文版完成
- [ ] CONTRIBUTING.md 贡献指南完成
- [ ] CHANGELOG.md 更新日志完成
- [ ] GitHub 仓库可访问
- [ ] Gitee 仓库可访问
