# 模板语法提示功能实现方案

## 一、功能概述

为 Prompt Editor 实现智能语法提示功能，提升用户编写模板的效率和准确性。

### 核心能力

1. **变量名补全** - 输入 `{{` 后提示已定义的变量名
2. **参数/选项补全** - 输入 `|` 后提示可用的参数和值
3. **快捷文档提示** - 显示参数说明和示例
4. **上下文感知** - 根据当前输入位置智能提示

---

## 二、功能需求

### 2.1 变量名补全

**触发条件**：用户输入 `{{` 后

**提示内容**：
- 已在模板中定义的变量名（去重）
- 按出现顺序或字母顺序排序
- 显示变量描述（如果有 `desc` 选项）

**交互方式**：
- 使用上下方向键选择
- 使用 Tab 或 Enter 确认
- 使用 ESC 取消

### 2.2 参数补全

**触发条件**：在 `{{` 和 `}}` 之间输入 `|` 后

**提示内容**：

| 参数名 | 类型 | 说明 | 可选值 |
|--------|------|------|--------|
| `desc` | string | 字段描述 | 任意字符串 |
| `type` | enum | 字段类型 | `text`, `email`, `boolean`, `textarea`, `enum`, `number`, `date` |
| `required` | flag | 是否必填 | 无 |
| `default` | mixed | 默认值 | 任意值 |
| `min` | number | 最小值/长度 | 数字 |
| `max` | number | 最大值/长度 | 数字 |
| `enum` | string | 枚举选项 | 逗号分隔的字符串 |
| `group` | string | 分组名称 | 任意字符串 |
| `regex` | string | 正则表达式 | 正则模式 |

**智能提示**：
- 输入 `type=` 后提示所有类型值
- 已输入的参数不再提示

### 2.3 参数值补全

**触发条件**：输入特定参数的 `=` 后

| 参数 | 提示内容 |
|------|----------|
| `type=` | `text`, `email`, `boolean`, `textarea`, `enum`, `number`, `date` |
| `required=` | `true`, `false` |
| `default=` | 当前上下文相关建议 |

### 2.4 UI 交互

- 浮动面板显示提示列表
- 高亮当前选中项
- 显示参数描述和示例
- 自动滚动跟随光标

---

## 三、技术方案

### 3.1 模块结构

```
src/editor/
├── editor.js          # 编辑器主控制器（需扩展）
├── highlight.js       # 语法高亮
├── navigator.js       # 变量导航
└── autocomplete.js    # 自动补全（新增）

src/core/
├── tokenizer.js       # 词法分析
├── parser.js          # AST 解析
└── suggestion.js      # 提示数据定义（新增）
```

### 3.2 核心类设计

#### Autocomplete 类

```javascript
/**
 * 自动补全控制器
 */
class Autocomplete {
    constructor(textarea, options) {
        this.textarea = textarea
        this.options = {
            enabled: true,
            triggerChars: ['{', '|', '='],  // 触发提示的字符
            ...options
        }
        this.suggestionPanel = null
        this.active = false
        this.selectedIndex = 0
        this.suggestions = []
        this.currentContext = null
    }

    /**
     * 分析当前上下文，返回提示类型和数据
     */
    analyzeContext() {
        // 返回 { type: 'variable'|'param'|'value', suggestions: [] }
    }

    /**
     * 显示提示面板
     */
    show(suggestions, position) {
        // 创建/更新提示面板
        // 渲染提示列表
    }

    /**
     * 隐藏提示面板
     */
    hide() {
        // 移除提示面板
    }

    /**
     * 应用选中的提示
     */
    applySuggestion(suggestion) {
        // 将提示内容插入到编辑器
    }
}
```

#### Suggestion 数据定义

```javascript
/**
 * 参数定义数据
 */
export const PARAM_DEFINITIONS = {
    desc: {
        name: 'desc',
        type: 'string',
        description: '字段描述，用于显示在表单中',
        example: 'desc="文章标题"'
    },
    type: {
        name: 'type',
        type: 'enum',
        description: '字段类型',
        values: ['text', 'email', 'boolean', 'textarea', 'enum', 'number', 'date'],
        example: 'type=email'
    },
    required: {
        name: 'required',
        type: 'flag',
        description: '是否为必填字段',
        example: 'required'
    },
    // ... 其他参数
}

/**
 * 类型值定义
 */
export const TYPE_VALUES = [
    { value: 'text', description: '普通文本输入' },
    { value: 'email', description: '邮箱地址' },
    { value: 'boolean', description: '布尔值（是/否）' },
    { value: 'textarea', description: '多行文本域' },
    { value: 'enum', description: '枚举选择' },
    { value: 'number', description: '数字输入' },
    { value: 'date', description: '日期选择' }
]
```

### 3.3 上下文分析逻辑

```javascript
/**
 * 分析光标位置的上下文
 * @param {string} text - 编辑器内容
 * @param {number} cursorPos - 光标位置
 * @returns {Object} - 上下文信息
 */
function analyzeContext(text, cursorPos) {
    const beforeCursor = text.substring(0, cursorPos)

    // 1. 检查是否在变量定义内 {{ ... }}
    const variableStart = beforeCursor.lastIndexOf('{{')
    const variableEnd = beforeCursor.indexOf('}}', variableStart)

    if (variableStart === -1 || (variableEnd !== -1 && variableEnd < cursorPos)) {
        return { type: 'none' }
    }

    const variableContent = beforeCursor.substring(variableStart + 2, cursorPos)

    // 2. 检查当前输入状态
    if (variableContent.trim() === '') {
        return { type: 'variable' }  // 刚输入 {{，提示变量名
    }

    const lastPipe = variableContent.lastIndexOf('|')
    const lastEqual = variableContent.lastIndexOf('=')

    if (lastPipe !== -1) {
        if (lastEqual > lastPipe) {
            // 在参数值中，例如 {{ title | desc=... }}
            const paramPart = variableContent.substring(lastPipe + 1, lastEqual)
            const paramName = paramPart.trim()
            return { type: 'param-value', paramName }
        } else {
            // 在参数名中，例如 {{ title | ... }}
            return { type: 'param' }
        }
    }

    return { type: 'variable' }
}
```

### 3.4 提示数据生成

```javascript
/**
 * 根据上下文生成提示数据
 */
function generateSuggestions(context, existingFields, text, cursorPos) {
    switch (context.type) {
        case 'variable':
            // 提示已定义的变量名
            return getVariableSuggestions(existingFields)

        case 'param':
            // 提示可用参数（排除已使用的）
            return getParamSuggestions(text, cursorPos)

        case 'param-value':
            // 提示参数值
            return getParamValueSuggestions(context.paramName)

        default:
            return []
    }
}

/**
 * 获取变量名提示
 */
function getVariableSuggestions(existingFields) {
    // 从现有字段中提取变量名
    const usedNames = new Set()
    existingFields.forEach(field => usedNames.add(field.name))

    return Array.from(usedNames).map(name => ({
        label: name,
        value: name,
        description: findFieldDescription(name, existingFields)
    }))
}

/**
 * 获取参数提示
 */
function getParamSuggestions(text, cursorPos) {
    // 提取当前变量中已使用的参数
    const usedParams = extractUsedParams(text, cursorPos)

    return Object.values(PARAM_DEFINITIONS)
        .filter(param => !usedParams.includes(param.name))
        .map(param => ({
            label: param.name,
            value: param.name,
            description: param.description,
            example: param.example
        }))
}

/**
 * 获取参数值提示
 */
function getParamValueSuggestions(paramName) {
    if (paramName === 'type') {
        return TYPE_VALUES.map(item => ({
            label: item.value,
            value: item.value,
            description: item.description
        }))
    }

    if (paramName === 'required') {
        return [
            { label: 'true', value: 'true' },
            { label: 'false', value: 'false' }
        ]
    }

    return []
}
```

### 3.5 UI 组件设计

```html
<!-- 提示面板 DOM 结构 -->
<div class="pe-autocomplete-panel">
    <div class="pe-autocomplete-list">
        <div class="pe-autocomplete-item pe-autocomplete-item-selected">
            <span class="pe-autocomplete-label">desc</span>
            <span class="pe-autocomplete-desc">字段描述</span>
        </div>
        <div class="pe-autocomplete-item">
            <span class="pe-autocomplete-label">type</span>
            <span class="pe-autocomplete-desc">字段类型</span>
        </div>
    </div>
    <div class="pe-autocomplete-doc">
        <div class="pe-autocomplete-doc-title">desc</div>
        <div class="pe-autocomplete-doc-desc">字段描述，用于显示在表单中</div>
        <div class="pe-autocomplete-doc-example">
            <span class="pe-autocomplete-doc-example-label">示例：</span>
            <code>desc="文章标题"</code>
        </div>
    </div>
</div>
```

### 3.6 样式设计

```css
/* 提示面板容器 */
.pe-autocomplete-panel {
    position: absolute;
    display: flex;
    min-width: 300px;
    max-width: 500px;
    max-height: 300px;
    background: white;
    border: 1px solid var(--pe-border-color);
    border-radius: var(--pe-radius);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
    z-index: 1000;
    overflow: hidden;
}

/* 提示列表 */
.pe-autocomplete-list {
    flex: 1;
    overflow-y: auto;
    padding: 4px 0;
}

/* 提示项 */
.pe-autocomplete-item {
    padding: 8px 12px;
    cursor: pointer;
    display: flex;
    align-items: center;
    gap: 8px;
}

.pe-autocomplete-item:hover,
.pe-autocomplete-item.pe-autocomplete-item-selected {
    background: var(--pe-bg-secondary);
}

/* 标签 */
.pe-autocomplete-label {
    font-weight: 500;
    color: var(--pe-primary-color);
    font-family: 'Courier New', monospace;
}

/* 描述 */
.pe-autocomplete-desc {
    font-size: 12px;
    color: var(--pe-text-secondary);
}

/* 文档区域 */
.pe-autocomplete-doc {
    width: 200px;
    padding: 12px;
    border-left: 1px solid var(--pe-border-color);
    background: var(--pe-bg-secondary);
}

/* 文档标题 */
.pe-autocomplete-doc-title {
    font-weight: 600;
    color: var(--pe-text-color);
    margin-bottom: 8px;
    font-family: 'Courier New', monospace;
}

/* 文档描述 */
.pe-autocomplete-doc-desc {
    font-size: 13px;
    color: var(--pe-text-secondary);
    margin-bottom: 12px;
    line-height: 1.5;
}

/* 示例代码 */
.pe-autocomplete-doc-example {
    font-size: 12px;
}

.pe-autocomplete-doc-example-label {
    color: var(--text-muted);
}

.pe-autocomplete-doc-example code {
    display: block;
    padding: 8px;
    background: var(--pe-variable-bg);
    border: 1px solid var(--pe-variable-border);
    border-radius: 2px;
    font-family: 'Courier New', monospace;
    color: var(--pe-primary-color);
    margin-top: 4px;
}
```

---

## 四、集成方案

### 4.1 Editor 类扩展

```javascript
// editor.js
import { Autocomplete } from './autocomplete.js'

export class Editor {
    constructor(textarea, options = {}) {
        this.textarea = textarea
        this.options = {
            highlight: true,
            navigation: true,
            autocomplete: true,  // 新增
            ...options
        }

        // ... 现有代码

        this.autocomplete = null  // 新增

        this._init()
    }

    _init() {
        // ... 现有代码

        // 初始化自动补全
        if (this.options.autocomplete) {
            this.autocomplete = new Autocomplete(this.textarea, {
                existingFields: () => this.getFields(),
                onApply: (suggestion) => {
                    // 处理提示应用
                }
            })
        }
    }

    getFields() {
        // ... 现有代码
    }
}
```

### 4.2 配置项扩展

```javascript
// index.js DEFAULT_OPTIONS
const DEFAULT_OPTIONS = {
    // ... 现有配置
    autocomplete: true,  // 是否启用自动补全
    autocompleteTriggerChars: ['{', '|', '='],  // 触发字符
    autocompleteOnTab: true,  // Tab 键确认提示
    // ...
}
```

### 4.3 事件流

```
用户输入触发字符（{、|、=）
    ↓
Autocomplete.analyzeContext() 分析上下文
    ↓
根据上下文类型调用对应的生成函数
    ↓
生成提示数据数组
    ↓
Autocomplete.show() 显示提示面板
    ↓
用户选择提示
    ↓
Autocomplete.applySuggestion() 应用到编辑器
```

---

## 五、实现步骤

### Phase 1: 基础框架
1. 创建 `src/core/suggestion.js` - 定义提示数据
2. 创建 `src/editor/autocomplete.js` - 创建 Autocomplete 类框架
3. 实现基础的上下文分析逻辑

### Phase 2: 提示数据生成
1. 实现变量名提示生成
2. 实现参数提示生成
3. 实现参数值提示生成
4. 实现有参数过滤逻辑

### Phase 3: UI 实现
1. 实现提示面板的创建和渲染
2. 实现选中状态管理
3. 实现文档区域显示
4. 添加 CSS 样式

### Phase 4: 交互逻辑
1. 实现键盘导航（上下箭头、Tab、Enter、ESC）
2. 实现鼠标选择
3. 实现提示内容插入编辑器
4. 实现光标位置计算

### Phase 5: 集成
1. 在 Editor 类中集成 Autocomplete
2. 添加配置项支持
3. 更新 index.js 入口
4. 更新测试页面

### Phase 6: 优化
1. 添加防抖减少重复触发
2. 优化面板位置计算（避免超出视口）
3. 添加动画效果
4. 测试边界情况

---

## 六、边界情况处理

### 6.1 输入边界

- 在变量定义外不触发提示
- 在字符串引号内不触发参数提示
- 已闭合的变量 `{{ ... }}` 内不触发

### 6.2 面板位置

- 避免超出视口边界
- 根据光标位置智能调整（上方/下方）
- 考虑滚动偏移

### 6.3 性能优化

- 提示数据缓存
- 防抖减少频繁渲染
- 虚拟滚动（当提示项很多时）

---

## 七、测试用例

### 7.1 变量名补全

```javascript
// 场景：输入 {{ 后提示已定义变量
输入: "{{"
提示: ["title", "author", "category", "summary", "content", "published", "publish_date"]
```

### 7.2 参数补全

```javascript
// 场景：输入 | 后提示参数
输入: "{{ title |"
提示: ["desc", "type", "required", "default", "min", "max", "enum", "group", "regex"]
```

### 7.3 参数值补全

```javascript
// 场景：输入 type= 后提示类型值
输入: "{{ title | type="
提示: ["text", "email", "boolean", "textarea", "enum", "number", "date"]
```

### 7.4 已使用参数过滤

```javascript
// 场景：已使用 desc 参数，不再提示
输入: "{{ title | desc |"
提示: ["type", "required", "default", "min", "max", "enum", "group", "regex"]  // 排除 desc
```

---

## 八、未来扩展

### 8.1 高级特性

- **自定义提示数据** - 允许用户扩展提示内容
- **快捷键配置** - 允许自定义触发快捷键
- **模板片段** - 支持插入常用模板片段
- **智能推荐** - 根据历史输入推荐变量名

### 8.2 主题定制

- 支持自定义提示面板样式
- 支持暗色模式
- 支持颜色主题配置

---

## 九、总结

本方案提供了完整的语法提示功能设计，核心特点：

1. **上下文感知** - 根据输入位置智能提示变量名、参数或参数值
2. **渐进增强** - 支持从简单到复杂的提示层级
3. **用户友好** - 清晰的 UI 和文档说明
4. **易于扩展** - 模块化设计，便于添加新提示类型
5. **性能优化** - 防抖、缓存等机制保证流畅体验

预计开发工作量：**2-3 天**
