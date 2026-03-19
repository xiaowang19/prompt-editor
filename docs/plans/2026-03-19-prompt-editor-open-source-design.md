# Prompt Editor 开源设计方案

**日期**: 2026-03-19
**项目**: Prompt Editor（轻量级模板编辑器）
**目标**: 开源作为个人作品展示

---

## 1. 项目概述

### 1.1 项目简介

Prompt Editor 是一个轻量级、无框架依赖的原生 JavaScript 模板编辑器组件，支持变量语法高亮、字段导航、自动补全等功能。

### 1.2 技术栈

- **语言**: 原生 JavaScript (ES Modules)
- **无依赖**: 不需要 Node.js 环境，浏览器直接运行
- **兼容**: Chrome/Edge 90+, Firefox 88+, Safari 14+

### 1.3 现有资源

- 已有中文 README.md（较为完善）
- 代码已有基础 JSDoc 注释
- 已有测试 HTML 页面

---

## 2. 开源目标

| 目标 | 描述 |
|------|------|
| 平台 | GitHub + Gitee 双平台发布 |
| 目的 | 个人作品展示，提升技术影响力 |
| 文档 | 中英文双语 |

---

## 3. 开源许可证

**选择**: MIT License

**原因**:
- 限制最少，使用门槛低
- 被广泛理解和接受
- 适合个人作品展示

---

## 4. 项目结构（开源版）

```
prompt-editor/
├── src/
│   ├── core/              # 核心引擎
│   │   ├── tokenizer.js   # 词法分析
│   │   ├── suggestion.js # 建议/自动补全
│   │   └── index.js
│   ├── editor/            # 编辑器能力
│   │   ├── editor.js     # 主编辑器
│   │   ├── highlight.js  # 语法高亮
│   │   ├── autocomplete.js # 自动补全
│   │   ├── navigator.js  # 导航
│   │   └── index.js
│   ├── ui/               # UI 组件
│   │   ├── field-list.js # 字段列表
│   │   └── index.js
│   └── index.js          # 主入口
├── styles/
│   └── editor.css        # 样式
├── test/                 # 测试页面
│   ├── test-edit.html
│   ├── test-use.html
│   └── test-simple.html
├── docs/
│   └── en/               # 英文文档（待创建）
│       └── README.md
├── README.md             # 中文 README
├── README-en.md          # 英文 README（待创建）
├── LICENSE               # MIT 许可证（待创建）
├── CONTRIBUTING.md       # 贡献指南（待创建）
├── CHANGELOG.md          # 更新日志（待创建）
└── .gitignore            # Git 配置（待创建）
```

---

## 5. 待完成工作

### 5.1 许可证

创建 `LICENSE` 文件，使用 MIT 许可证，包含版权声明。

### 5.2 文档

| 文档 | 说明 |
|------|------|
| README.md | 完善现有中文文档 |
| README-en.md | 英文版本（新建） |
| CONTRIBUTING.md | 贡献指南（新建） |
| CHANGELOG.md | 更新日志（新建） |

### 5.3 代码

- 添加代码头部版权声明
- 补充 JSDoc 注释（如有遗漏）

### 5.4 配置

| 文件 | 说明 |
|------|------|
| .gitignore | Git 忽略配置 |
| package.json | 可选，用于 CDN 发布 |

### 5.5 发布

1. 创建 GitHub 仓库，推送代码
2. 创建 Gitee 仓库，导入 GitHub 仓库

---

## 6. 实施计划

### 阶段 1: 基础配置（1天）

- [ ] 创建 LICENSE 文件
- [ ] 创建 .gitignore
- [ ] 完善中文 README
- [ ] 创建英文 README-en.md

### 阶段 2: 代码整理（1天）

- [ ] 添加代码头部版权声明
- [ ] 补充必要注释

### 阶段 3: 贡献指南（1天）

- [ ] 创建 CONTRIBUTING.md
- [ ] 创建 CHANGELOG.md

### 阶段 4: 发布上线（1-2天）

- [ ] 初始化 git
- [ ] 推送到 GitHub
- [ ] 推送到 Gitee
- [ ] 验证双平台可访问

---

## 7. 风险与注意事项

1. **代码归属**: 确保代码无第三方依赖版权问题
2. **敏感信息**: 检查是否有硬编码的敏感信息需要移除
3. **文档准确性**: 英文文档需确保翻译准确
4. **持续维护**: 考虑是否计划持续维护，或作为静态项目

---

## 8. 验收标准

- [ ] GitHub 和 Gitee 仓库均可访问
- [ ] README 中英文版本完整
- [ ] LICENSE 文件正确
- [ ] 代码包含版权声明
- [ ] 项目可直接在浏览器中运行
