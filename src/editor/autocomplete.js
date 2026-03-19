/**
 * Prompt Editor - 轻量级模板编辑器
 * @version 1.0.0
 * @license MIT
 * @description 自动补全控制器 - 实现模板语法提示功能
 */
import {
    PARAM_DEFINITIONS,
    TYPE_VALUES,
    BOOLEAN_VALUES,
    getParamDefinition,
    getAllParamDefinitions
} from '../core/suggestion.js'

export class Autocomplete {
    /**
     * 构造函数
     * @param {HTMLTextAreaElement} textarea - 文本区域元素
     * @param {Object} options - 配置选项
     */
    constructor(textarea, options = {}) {
        this.textarea = textarea
        this.options = {
            enabled: true,
            triggerChars: ['{', '|', '='],
            keywords: [],  // 关键词列表，用于智能提示
            ...options
        }

        // 关键词数据
        this.keywordsData = this.options.keywords || []

        // 状态
        this.active = false
        this.selectedIndex = 0
        this.suggestions = []
        this.currentContext = null
        this.panel = null
        this.listElement = null
        this.docElement = null

        // 回调
        this.onApplyCallback = null
        this.onHideCallback = null

        this._init()
    }

    /**
     * 初始化
     */
    _init() {
        // 创建提示面板元素
        this._createPanel()

        // 绑定事件
        this._bindEvents()
    }

    /**
     * 创建提示面板
     */
    _createPanel() {
        this.panel = document.createElement('div')
        this.panel.className = 'pe-autocomplete-panel'
        this.panel.style.display = 'none'

        // 列表区域
        this.listElement = document.createElement('div')
        this.listElement.className = 'pe-autocomplete-list'
        this.panel.appendChild(this.listElement)

        // 文档区域
        this.docElement = document.createElement('div')
        this.docElement.className = 'pe-autocomplete-doc'
        this.panel.appendChild(this.docElement)

        // 添加到页面
        document.body.appendChild(this.panel)
    }

    /**
     * 绑定事件
     */
    _bindEvents() {
        // 监听文本区域的键盘事件
        this.textarea.addEventListener('keydown', (e) => {
            if (!this.active) return
            this._handleKeydown(e)
        })

        // 点击其他地方隐藏提示
        document.addEventListener('click', (e) => {
            if (this.active && !this.panel.contains(e.target)) {
                this.hide()
            }
        })
    }

    /**
     * 处理键盘事件
     * @param {KeyboardEvent} e - 键盘事件
     */
    _handleKeydown(e) {
        switch (e.key) {
            case 'ArrowDown':
                e.preventDefault()
                this._selectNext()
                break
            case 'ArrowUp':
                e.preventDefault()
                this._selectPrev()
                break
            case 'Tab':
            case 'Enter':
                e.preventDefault()
                this._applyCurrentSelection()
                break
            case 'Escape':
                e.preventDefault()
                this.hide()
                break
        }
    }

    /**
     * 选择下一项
     */
    _selectNext() {
        if (this.suggestions.length === 0) return
        this.selectedIndex = (this.selectedIndex + 1) % this.suggestions.length
        this._render()
    }

    /**
     * 选择上一项
     */
    _selectPrev() {
        if (this.suggestions.length === 0) return
        this.selectedIndex = (this.selectedIndex - 1 + this.suggestions.length) % this.suggestions.length
        this._render()
    }

    /**
     * 应用当前选中项
     */
    _applyCurrentSelection() {
        if (this.suggestions.length === 0) return
        const suggestion = this.suggestions[this.selectedIndex]
        this._applySuggestion(suggestion)
    }

    /**
     * 替换当前正在输入的变量名
     * @param {string} content - 文本内容
     * @param {number} cursorPos - 光标位置
     * @param {string} newValue - 新变量名
     * @returns {Object} - 新的内容和光标位置
     */
    _replaceCurrentVariableName(content, cursorPos, newValue) {
        const beforeCursor = content.substring(0, cursorPos)

        // 找到 {{ 的位置
        const variableStart = beforeCursor.lastIndexOf('{{')
        if (variableStart === -1) {
            // 没有找到 {{，使用默认追加逻辑
            return {
                content: content.substring(0, cursorPos) + newValue + content.substring(cursorPos),
                cursorPos: cursorPos + newValue.length
            }
        }

        // 变量名从 {{ 后面开始
        const valueStartPos = variableStart + 2

        // 替换变量名
        const beforeValue = content.substring(0, valueStartPos)
        const afterValue = content.substring(cursorPos)

        // 新光标位置：在替换的变量名后面
        const newCursorPos = valueStartPos + newValue.length

        return {
            content: beforeValue + newValue + afterValue,
            cursorPos: newCursorPos
        }
    }

    /**
     * 应用提示
     * @param {Object} suggestion - 提示项
     */
    _applySuggestion(suggestion) {
        const { value, insertType = 'append' } = suggestion
        const content = this.textarea.value
        const cursorPos = this.textarea.selectionStart

        let newContent = ''
        let newCursorPos = cursorPos

        // 根据上下文类型应用不同的插入逻辑
        switch (this.currentContext.type) {
            case 'variable':
                // 变量名：替换当前正在输入的变量名
                const variableResult = this._replaceCurrentVariableName(content, cursorPos, value)
                newContent = variableResult.content
                newCursorPos = variableResult.cursorPos
                break

            case 'param':
                // 参数名：替换正在输入的参数名
                const paramResult = this._replaceCurrentParamName(content, cursorPos, value)
                newContent = paramResult.content
                newCursorPos = paramResult.cursorPos
                break

            case 'param-value':
                // 参数值：替换当前正在输入的值
                const valueResult = this._replaceCurrentParamValue(content, cursorPos, value)
                newContent = valueResult.content
                newCursorPos = valueResult.cursorPos
                break

            default:
                newContent = content.substring(0, cursorPos) + value + content.substring(cursorPos)
                newCursorPos = cursorPos + value.length
        }

        // 更新编辑器内容
        this.textarea.value = newContent
        this.textarea.setSelectionRange(newCursorPos, newCursorPos)
        this.textarea.focus()

        // 隐藏提示
        this.hide()

        // 触发回调
        if (this.onApplyCallback) {
            this.onApplyCallback(suggestion)
        }

        // 触发 input 事件以更新高亮
        this.textarea.dispatchEvent(new Event('input', { bubbles: true }))
    }

    /**
     * 替换当前正在输入的参数名
     * 简化版：找到光标前的最后一个 | 或空格，替换到光标位置的内容
     */
    _replaceCurrentParamName(content, cursorPos, newValue) {
        const beforeCursor = content.substring(0, cursorPos)

        // 找到 {{ 的位置
        const variableStart = beforeCursor.lastIndexOf('{{')
        if (variableStart === -1) {
            return { content: content.substring(0, cursorPos) + newValue + '=' + content.substring(cursorPos), cursorPos: cursorPos + newValue.length + 1 }
        }

        // 找到 | 或空格的位置来确定参数名结束
        const lastPipe = beforeCursor.lastIndexOf('|')
        const lastSpace = beforeCursor.lastIndexOf(' ')

        // 取最大的位置
        let startPos = Math.max(lastPipe, lastSpace, variableStart + 1)

        // 跳过分隔符本身
        if (content[startPos] === '|' || content[startPos] === ' ') {
            startPos++
        }

        // 替换参数名，并添加 =
        const beforeValue = content.substring(0, startPos)
        const afterValue = content.substring(cursorPos)

        return {
            content: beforeValue + newValue + '=' + afterValue,
            cursorPos: startPos + newValue.length + 1
        }
    }

    /**
     * 替换当前正在输入的参数值
     * 找到当前正在输入的值范围，替换整个值而非追加
     * 多值模式下只替换当前正在输入的部分（从最后一个逗号后）
     */
    _replaceCurrentParamValue(content, cursorPos, newValue) {
        const beforeCursor = content.substring(0, cursorPos)

        // 找到当前变量块的起始位置 {{ 的位置
        const variableStart = beforeCursor.lastIndexOf('{{')
        if (variableStart === -1) {
            // 没有找到 {{，使用默认追加逻辑
            return {
                content: content.substring(0, cursorPos) + newValue + content.substring(cursorPos),
                cursorPos: cursorPos + newValue.length
            }
        }

        // 获取变量块内容（从 {{ 之后到光标前）
        const variableContent = beforeCursor.substring(variableStart + 2)

        // 找到当前参数区域的起始位置（最后一个 | 之后）
        const lastPipe = variableContent.lastIndexOf('|')
        const paramStart = lastPipe !== -1 ? lastPipe + 1 : 0

        // 找到当前参数值区域的起始位置（最后一个 = 之后）
        const paramValuePart = variableContent.substring(paramStart)
        const lastEqual = paramValuePart.lastIndexOf('=')

        if (lastEqual === -1) {
            // 没有 =，这应该是在参数名位置，不应该走到这里
            return {
                content: content.substring(0, cursorPos) + newValue + content.substring(cursorPos),
                cursorPos: cursorPos + newValue.length
            }
        }

        // 找到 = 的绝对位置（相对于整个内容）
        const equalAbsPos = variableStart + 2 + paramStart + lastEqual

        // 获取 = 后面的值内容
        const valueAfterEqual = paramValuePart.substring(lastEqual + 1)

        // 检测是否是多值模式（有逗号）
        const lastCommaInValue = valueAfterEqual.lastIndexOf(',')

        let valueStartPos // 在原始 content 中的位置
        let valueEndPos = cursorPos // 值的结束位置就是当前光标位置

        if (lastCommaInValue !== -1) {
            // 多值模式：从最后一个逗号后开始替换
            valueStartPos = equalAbsPos + 1 + lastCommaInValue + 1

            // 跳过逗号后的空格
            while (valueStartPos < cursorPos && (content[valueStartPos] === ' ' || content[valueStartPos] === '|')) {
                valueStartPos++
            }
        } else {
            // 单值模式：从 = 后面开始替换
            valueStartPos = equalAbsPos + 1

            // 跳过 = 后的空格
            while (valueStartPos < cursorPos && (content[valueStartPos] === ' ' || content[valueStartPos] === '|')) {
                valueStartPos++
            }
        }

        // 替换值
        const beforeValue = content.substring(0, valueStartPos)
        const afterValue = content.substring(valueEndPos)

        // 新光标位置：在替换的值后面
        const newCursorPos = valueStartPos + newValue.length

        return {
            content: beforeValue + newValue + afterValue,
            cursorPos: newCursorPos
        }
    }

    /**
     * 判断值是否需要引号
     * @param {Object} suggestion - 提示项
     * @returns {boolean}
     */
    _needQuotesForValue(suggestion) {
        const { paramName } = this.currentContext
        const paramDef = getParamDefinition(paramName)

        if (!paramDef) return false

        // 字符串类型和枚举类型需要引号
        return paramDef.type === 'string' || paramDef.type === 'mixed'
    }

    /**
     * 分析上下文
     * @returns {Object} - 上下文信息
     */
    analyzeContext() {
        const text = this.textarea.value
        const cursorPos = this.textarea.selectionStart
        const beforeCursor = text.substring(0, cursorPos)

        // 1. 检查是否在变量定义内 {{ ... }}
        const variableStart = beforeCursor.lastIndexOf('{{')
        const variableEnd = beforeCursor.indexOf('}}', variableStart)

        if (variableStart === -1 || (variableEnd !== -1 && variableEnd < cursorPos)) {
            return { type: 'none' }
        }

        const variableContent = beforeCursor.substring(variableStart + 2, cursorPos).trim()

        // 2. 检查当前输入状态
        if (variableContent === '') {
            // 刚输入 {{，提示变量名
            return {
                type: 'variable',
                variableStart: variableStart
            }
        }

        // 检查是否正在输入参数
        const lastPipe = variableContent.lastIndexOf('|')

        if (lastPipe !== -1) {
            const afterPipe = variableContent.substring(lastPipe + 1).trim()
            const lastEqual = afterPipe.lastIndexOf('=')

            if (lastEqual !== -1) {
                // 在参数值中
                const paramPart = afterPipe.substring(0, lastEqual)
                const paramName = paramPart.trim()
                // 获取当前正在输入的值
                let paramValue = afterPipe.substring(lastEqual + 1).trim()

                // 检测是否在 enum= 后面输入了逗号，准备输入下一个选项
                const isAfterComma = paramValue.endsWith(',')

                // 如果以逗号结尾，提取当前值（不含逗号）和标记需要新提示
                if (isAfterComma) {
                    paramValue = paramValue.slice(0, -1).trim()
                    return {
                        type: 'param-value',
                        paramName,
                        paramValue,  // 当前选项的值（不含逗号）
                        isMultiValue: true,  // 标记多值模式
                        variableStart: variableStart
                    }
                }

                return {
                    type: 'param-value',
                    paramName,
                    paramValue,  // 当前输入的参数值，用于过滤
                    isMultiValue: false,
                    variableStart: variableStart
                }
            } else {
                // 在参数名中，提取当前正在输入的参数名
                const currentParamInput = afterPipe
                return {
                    type: 'param',
                    paramValue: currentParamInput,  // 当前输入的参数名，用于过滤
                    variableStart: variableStart,
                    usedParams: this._extractUsedParams(variableContent)
                }
            }
        }

        // 检查是否正在输入变量名
        const hasSpace = variableContent.includes(' ')
        if (!hasSpace) {
            return {
                type: 'variable',
                variableStart: variableStart
            }
        }

        return { type: 'none' }
    }

    /**
     * 提取已使用的参数
     * @param {string} variableContent - 变量内容
     * @returns {Array} - 已使用的参数名数组
     */
    _extractUsedParams(variableContent) {
        const usedParams = []
        const parts = variableContent.split('|')

        // 跳过第一部分（变量名）
        for (let i = 1; i < parts.length; i++) {
            const part = parts[i].trim()
            if (part && !part.includes('=')) {
                // 这是一个 flag 类型参数
                usedParams.push(part)
            } else if (part.includes('=')) {
                // 这是一个带值的参数
                const paramName = part.split('=')[0].trim()
                usedParams.push(paramName)
            }
        }

        return usedParams
    }

    /**
     * 生成提示
     * @param {Array} existingFields - 已存在的字段
     */
    generateSuggestions(existingFields = []) {
        this.currentContext = this.analyzeContext()

        switch (this.currentContext.type) {
            case 'variable':
                this.suggestions = this._getVariableSuggestions(existingFields)
                break
            case 'param':
                this.suggestions = this._getParamSuggestions(this.currentContext.usedParams || [])
                break
            case 'param-value':
                this.suggestions = this._getParamValueSuggestions(this.currentContext.paramName)
                break
            default:
                this.suggestions = []
        }

        return this.suggestions
    }

    /**
     * 获取变量名提示
     * @param {Array} existingFields - 已存在的字段
     * @returns {Array}
     */
    _getVariableSuggestions(existingFields) {
        // 从现有字段中提取变量名
        const usedNames = new Set()
        existingFields.forEach(field => usedNames.add(field.name))

        return Array.from(usedNames).map(name => {
            const field = existingFields.find(f => f.name === name)
            return {
                label: name,
                value: name,
                description: field?.options?.desc || '已定义的变量',
                insertType: 'variable'
            }
        }).sort((a, b) => a.label.localeCompare(b.label))
    }

    /**
     * 获取参数提示
     * @param {Array} usedParams - 已使用的参数
     * @returns {Array}
     */
    _getParamSuggestions(usedParams = []) {
        // 获取当前正在输入的值
        let currentInput = this.currentContext?.paramValue || ''
        currentInput = currentInput.toLowerCase().trim()

        // 获取参数定义并过滤
        const suggestions = getAllParamDefinitions()
            .filter(param => !usedParams.includes(param.name))
            .filter(param => {
                if (!currentInput) return true
                return param.name.toLowerCase().includes(currentInput) ||
                       (param.description && param.description.toLowerCase().includes(currentInput))
            })
            .map(param => ({
                label: param.name,
                value: param.name,
                description: param.description,
                example: param.example,
                insertType: 'param'
            }))

        // 如果输入的值包含 "enum" 或 "keywords"，也添加为选项
        if (currentInput && (currentInput.includes('enum') || currentInput.includes('keyword'))) {
            if (!suggestions.find(s => s.value === 'enum')) {
                suggestions.push({
                    label: 'enum',
                    value: 'enum',
                    description: '枚举选项（可选择关键词）',
                    insertType: 'param'
                })
            }
            if (!suggestions.find(s => s.value === 'keywords')) {
                suggestions.push({
                    label: 'keywords',
                    value: 'keywords',
                    description: '关键词（可选择关键词）',
                    insertType: 'param'
                })
            }
        }

        return suggestions
    }

    /**
     * 获取参数值提示
     * @param {string} paramName - 参数名
     * @returns {Array}
     */
    _getParamValueSuggestions(paramName) {
        const paramDef = getParamDefinition(paramName)
        if (!paramDef) return []

        switch (paramName) {
            case 'type':
                return TYPE_VALUES.map(item => ({
                    label: item.value,
                    value: item.value,
                    description: item.description,
                    insertType: 'value'
                }))
            case 'required':
                return BOOLEAN_VALUES.map(item => ({
                    label: item.value,
                    value: item.value,
                    description: item.description,
                    insertType: 'value'
                }))
            case 'enum':
                // enum 类型使用关键词数据
                return this._getKeywordSuggestions()
            case 'keywords':
                // keywords 参数也使用关键词数据
                return this._getKeywordSuggestions()
            default:
                // 其他类型不提供预设值
                return []
        }
    }

    /**
     * 获取关键词提示
     * @returns {Array} - 关键词提示列表
     */
    _getKeywordSuggestions() {
        if (!this.keywordsData || this.keywordsData.length === 0) {
            return []
        }

        // 获取当前上下文信息
        const context = this.currentContext || {}
        let currentValue = context.paramValue || ''

        // 去除首尾引号（处理用户输入 enum="xxx 或 enum='xxx 的情况）
        currentValue = currentValue.replace(/^["']|["']$/g, '')

        // 多值模式下，只取最后一个逗号后面的部分作为当前输入值
        const lastComma = currentValue.lastIndexOf(',')
        if (lastComma !== -1) {
            currentValue = currentValue.substring(lastComma + 1).trim()
        }

        // 转换小写用于不区分大小写匹配
        const lowerCurrentValue = currentValue.toLowerCase()

        // 获取已选择的关键词（用于排除）
        const selectedKeywords = this._getSelectedKeywords()

        // 判断是否是刚输入逗号后的多值模式
        const isMultiValueMode = context.isMultiValue === true

        // 过滤关键词
        const filteredKeywords = this.keywordsData.filter(item => {
            // 支持两种数据格式：对象或字符串
            const value = typeof item === 'string' ? item : (item.keyword_value || item.value || '')
            const label = typeof item === 'string' ? item : (item.keyword_value || item.label || value)

            // 排除已选择的关键词
            if (selectedKeywords.has(value.toLowerCase())) {
                return false
            }

            // 如果是刚输入逗号后的多值模式，不进行输入过滤，只显示未选择的关键词
            if (isMultiValueMode) {
                return true
            }

            // 如果没有输入值，返回所有未选择的关键词
            if (!currentValue) {
                return true
            }

            // 检查值或标签是否包含输入的字符串
            return value.toLowerCase().includes(lowerCurrentValue) ||
                   label.toLowerCase().includes(lowerCurrentValue)
        })

        // 按匹配位置排序，匹配靠前的排在前面（只在有输入值时排序）
        if (currentValue && !isMultiValueMode) {
            filteredKeywords.sort((a, b) => {
                const aValue = typeof a === 'string' ? a : (a.keyword_value || a.value || '')
                const bValue = typeof b === 'string' ? b : (b.keyword_value || b.value || '')
                const aIndex = aValue.toLowerCase().indexOf(lowerCurrentValue)
                const bIndex = bValue.toLowerCase().indexOf(lowerCurrentValue)
                return aIndex - bIndex
            })
        }

        return filteredKeywords.map(item => {
            // 支持两种数据格式：对象或字符串
            const value = typeof item === 'string' ? item : (item.keyword_value || item.value || '')
            const label = typeof item === 'string' ? item : (item.keyword_value || item.label || value)
            const description = typeof item === 'object' ? (item.keyword_type || '') : ''

            return {
                label: label,
                value: value,
                description: description,
                insertType: 'value'
            }
        })
    }

    /**
     * 从上下文中获取已选择的关键词
     * @returns {Set} - 已选择关键词的 Set
     */
    _getSelectedKeywords() {
        const selected = new Set()

        if (!this.currentContext) {
            return selected
        }

        const text = this.textarea.value
        const cursorPos = this.textarea.selectionStart
        const beforeCursor = text.substring(0, cursorPos)

        // 查找当前参数区域
        const variableStart = beforeCursor.lastIndexOf('{{')
        if (variableStart === -1) {
            return selected
        }

        const variableContent = beforeCursor.substring(variableStart + 2)
        const lastPipe = variableContent.lastIndexOf('|')

        if (lastPipe !== -1) {
            const afterPipe = variableContent.substring(lastPipe + 1)
            const lastEqual = afterPipe.lastIndexOf('=')

            if (lastEqual !== -1) {
                const paramPart = afterPipe.substring(0, lastEqual).trim()
                const paramName = paramPart

                // 只处理 enum 或 keywords 参数
                if (paramName !== 'enum' && paramName !== 'keywords') {
                    return selected
                }

                // 获取参数值部分
                let paramValue = afterPipe.substring(lastEqual + 1).trim()

                // 提取所有逗号分隔的值
                const parts = paramValue.split(',')
                for (let i = 0; i < parts.length - 1; i++) {
                    // 除了最后一个部分，其他都是已选择的
                    let value = parts[i].trim().replace(/^["']|["']$/g, '')
                    if (value) {
                        selected.add(value.toLowerCase())
                    }
                }

                return selected
            }
        }

        return selected
    }

    /**
     * 更新关键词数据
     * @param {Array} keywords - 新的关键词列表
     */
    setKeywords(keywords) {
        this.keywordsData = keywords || []
    }

    /**
     * 显示提示面板
     * @param {number} offsetX - X 偏移量
     * @param {number} offsetY - Y 偏移量
     */
    show(offsetX = 0, offsetY = 0) {
        if (this.suggestions.length === 0) {
            this.hide()
            return
        }

        // 先显示面板以获取尺寸
        this.panel.style.display = 'flex'
        this.panel.style.visibility = 'hidden'

        // 获取光标位置
        const { top, left, lineHeight } = this._getCursorCoordinates()

        // 默认显示在光标下方，横向右移，避免遮挡输入点
        const gap = 10
        const edgePadding = 10
        const cursorOffsetX = 12
        const cursorBottom = top + lineHeight
        let panelTop = cursorBottom + gap + offsetY
        let panelLeft = left + cursorOffsetX + offsetX

        // 获取面板尺寸
        const panelRect = this.panel.getBoundingClientRect()
        const viewportHeight = window.innerHeight
        const viewportWidth = window.innerWidth

        // 优先下方，不够则放上方
        const canShowBelow = panelTop + panelRect.height <= viewportHeight - edgePadding
        const panelTopAbove = top - panelRect.height - gap + offsetY
        const canShowAbove = panelTopAbove >= edgePadding
        if (!canShowBelow && canShowAbove) {
            panelTop = panelTopAbove
        }

        // 检查是否超出视口右侧
        if (panelLeft + panelRect.width > viewportWidth - edgePadding) {
            panelLeft = viewportWidth - panelRect.width - edgePadding
        }

        // 确保不超出左侧
        if (panelLeft < edgePadding) {
            panelLeft = edgePadding
        }

        // 垂直方向兜底，确保不出视口
        if (panelTop + panelRect.height > viewportHeight - edgePadding) {
            panelTop = viewportHeight - panelRect.height - edgePadding
        }
        if (panelTop < edgePadding) {
            panelTop = edgePadding
        }

        this.panel.style.top = `${panelTop}px`
        this.panel.style.left = `${panelLeft}px`
        this.panel.style.visibility = 'visible'

        this.active = true
        this.selectedIndex = 0

        this._render()
    }

    /**
     * 获取光标坐标
     * @returns {Object}
     */
    _getCursorCoordinates() {
        const textarea = this.textarea
        const cursorPosition = textarea.selectionStart
        const text = textarea.value

        // 创建镜像 div
        const mirror = document.createElement('div')
        const style = window.getComputedStyle(textarea)

        // 设置镜像样式，与 textarea 完全一致
        const properties = [
            'direction', 'boxSizing', 'width', 'height', 'overflowX', 'overflowY',
            'borderTopWidth', 'borderRightWidth', 'borderBottomWidth', 'borderLeftWidth',
            'borderStyle', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft',
            'fontStyle', 'fontVariant', 'fontWeight', 'fontStretch', 'fontSize',
            'lineHeight', 'fontFamily', 'textAlign', 'textTransform', 'textIndent',
            'textDecoration', 'letterSpacing', 'wordSpacing', 'tabSize',
            'mozTabSize'
        ]

        properties.forEach(prop => {
            mirror.style[prop] = style[prop]
        })

        mirror.style.position = 'fixed'
        mirror.style.visibility = 'hidden'
        mirror.style.whiteSpace = 'pre-wrap'
        mirror.style.wordWrap = 'break-word'
        mirror.style.overflow = 'hidden'
        mirror.style.top = '0'
        mirror.style.left = '0'

        // 获取光标前的文本
        const textBeforeCursor = text.substring(0, cursorPosition)

        // 处理换行和空格
        const processedText = textBeforeCursor
            .replace(/\r\n/g, '\n')  // 统一换行符
            .replace(/\t/g, '    ')    // tab 转为 4 个空格

        // 直接使用 textContent，避免 HTML 转义问题
        mirror.textContent = processedText

        // 添加一个 span 标记光标位置
        const cursorSpan = document.createElement('span')
        cursorSpan.textContent = '\u200b'
        mirror.appendChild(cursorSpan)

        // 添加到文档
        document.body.appendChild(mirror)

        // 获取光标位置
        const rect = textarea.getBoundingClientRect()

        // 获取行高
        const lineHeight = parseFloat(style.lineHeight) || parseFloat(style.fontSize) * 1.6

        // 转换为视口坐标，考虑 textarea 滚动
        const top = rect.top + cursorSpan.offsetTop - textarea.scrollTop
        const left = rect.left + cursorSpan.offsetLeft - textarea.scrollLeft

        // 计算实际光标位置
        const result = {
            top,
            left,
            lineHeight: lineHeight
        }

        // 清理
        document.body.removeChild(mirror)

        return result
    }

    /**
     * 隐藏提示面板
     */
    hide() {
        this.panel.style.display = 'none'
        this.active = false
        this.suggestions = []
        this.currentContext = null

        if (this.onHideCallback) {
            this.onHideCallback()
        }
    }

    /**
     * 渲染提示面板
     */
    _render() {
        if (!this.active) return

        // 渲染列表
        this.listElement.innerHTML = ''
        this.suggestions.forEach((suggestion, index) => {
            const item = document.createElement('div')
            item.className = 'pe-autocomplete-item'
            if (index === this.selectedIndex) {
                item.classList.add('pe-autocomplete-item-selected')
            }

            const label = document.createElement('span')
            label.className = 'pe-autocomplete-label'
            label.textContent = suggestion.label
            item.appendChild(label)

            if (suggestion.description) {
                const desc = document.createElement('span')
                desc.className = 'pe-autocomplete-desc'
                desc.textContent = suggestion.description
                item.appendChild(desc)
            }

            item.addEventListener('click', () => {
                this.selectedIndex = index
                this._applySuggestion(suggestion)
            })

            item.addEventListener('mouseenter', () => {
                this.selectedIndex = index
                this._renderDoc()
            })

            this.listElement.appendChild(item)
        })

        // 渲染文档
        this._renderDoc()

        // 滚动到选中项
        const selectedItem = this.listElement.querySelector('.pe-autocomplete-item-selected')
        if (selectedItem) {
            selectedItem.scrollIntoView({ block: 'nearest' })
        }
    }

    /**
     * 渲染文档区域
     */
    _renderDoc() {
        const suggestion = this.suggestions[this.selectedIndex]
        if (!suggestion) {
            this.docElement.innerHTML = ''
            return
        }

        let html = ''

        if (suggestion.example) {
            html += `
                <div class="pe-autocomplete-doc-title">${this._escapeHtml(suggestion.label)}</div>
                <div class="pe-autocomplete-doc-desc">${this._escapeHtml(suggestion.description)}</div>
                <div class="pe-autocomplete-doc-example">
                    <span class="pe-autocomplete-doc-example-label">示例：</span>
                    <code>{{${this._escapeHtml(suggestion.example)} }}</code>
                </div>
            `
        } else {
            html += `
                <div class="pe-autocomplete-doc-title">${this._escapeHtml(suggestion.label)}</div>
                <div class="pe-autocomplete-doc-desc">${this._escapeHtml(suggestion.description)}</div>
            `
        }

        this.docElement.innerHTML = html
    }

    /**
     * HTML 转义
     * @param {string} text - 文本
     * @returns {string}
     */
    _escapeHtml(text) {
        const div = document.createElement('div')
        div.textContent = text
        return div.innerHTML
    }

    /**
     * 设置应用回调
     * @param {Function} callback - 回调函数
     */
    onApply(callback) {
        this.onApplyCallback = callback
    }

    /**
     * 设置隐藏回调
     * @param {Function} callback - 回调函数
     */
    onHide(callback) {
        this.onHideCallback = callback
    }

    /**
     * 销毁
     */
    destroy() {
        if (this.panel) {
            document.body.removeChild(this.panel)
        }
        this.panel = null
        this.listElement = null
        this.docElement = null
    }
}
