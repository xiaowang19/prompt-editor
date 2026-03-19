/**
 * Prompt Editor - 轻量级模板编辑器
 * @version 1.0.0
 * @license MIT
 * @description 模板编辑器主控制器
 */
import { highlightSyntax, syncHighlightScroll, createHighlightContainer } from './highlight.js'
import { Navigator } from './navigator.js'
import { Autocomplete } from './autocomplete.js'
import { parse, extractFields, getVariablePositions } from '../core/tokenizer.js'

export class Editor {
    constructor(textarea, options = {}) {
        this.textarea = textarea
        this.options = {
            highlight: true,
            navigation: true,
            autocomplete: { enabled: true },
            mode: 'edit',  // 'edit' 或 'use'
            syncSameFields: false,  // 是否同步同名字段
            ...options
        }

        // use 模式下默认禁用同步（需要手动开启）
        if (this.options.mode === 'use' && this.options.syncSameFields === false) {
            // 默认不启用，需要显式设置为 true 才启用
        }

        this.currentAST = null
        this.onChangeCallback = null
        this.navigator = null
        this.autocomplete = null
        this.autocompleteTimer = null

        // 用于同步同名字件的上一帧内容
        this._lastContent = ''
        // 初始化时的字段位置信息（用于同步匹配）
        this._initialFieldPositions = []
        // 同步定时器
        this._syncTimer = null
        // IME 输入状态标记（用于区分中文输入法输入和普通输入）
        this._isComposing = false
        // IME 输入开始前的内容（用于 IME 输入完成后进行同步对比）
        this._contentBeforeComposition = ''
        // IME 输入开始时的光标位置（用于 compositionend 后定位编辑的变量）
        this._cursorBeforeComposition = 0
        // 同步操作标志（防止递归调用）
        this._isSyncing = false

        this._init()
    }

    _init() {
        if (this.options.highlight) {
            this._createHighlightContainer()
        }

        if (this.options.navigation) {
            this.navigator = new Navigator(this.textarea)
            this.navigator.onNavigate = (data) => {
                if (this.onNavigateCallback) {
                    this.onNavigateCallback(data)
                }
            }
        }

        if (this.options.autocomplete && this.options.autocomplete.enabled) {
            this.autocomplete = new Autocomplete(this.textarea, this.options.autocomplete)
        }

        this._bindEvents()
    }

    _createHighlightContainer() {
        highlightSyntax(this.textarea)
    }

    _bindEvents() {
        this.textarea.addEventListener('input', () => {
            this._handleInput()
            this._handleAutocompleteTrigger()
        })

        this.textarea.addEventListener('scroll', () => {
            if (this.options.highlight) {
                syncHighlightScroll(this.textarea)
            }
            // 滚动时隐藏提示面板
            if (this.autocomplete && this.autocomplete.active) {
                this.autocomplete.hide()
            }
        })

        this.textarea.addEventListener('keydown', (e) => {
            this._handleKeydown(e)
        })

        // 监听 IME 输入状态
        this.textarea.addEventListener('compositionstart', () => {
            this._isComposing = true
            // 保存 IME 开始前的内容，用于完成后同步对比
            this._contentBeforeComposition = this.textarea.value
            // 保存 IME 开始时的光标位置，用于 compositionend 后定位编辑的变量
            this._cursorBeforeComposition = this.textarea.selectionStart
        })

        this.textarea.addEventListener('compositionend', () => {
            // 延时处理，确保 input 事件完全处理完毕后再同步
            // 中文输入法完成后，需要等待 DOM 更新和 input 事件处理完成
            setTimeout(() => {
                this._isComposing = false
                // IME 输入完成后，使用保存的光标位置进行同步
                if (this.options.syncSameFields && this._contentBeforeComposition) {
                    const newContent = this.textarea.value
                    // 使用当前光标位置（IME 输入完成后光标在新文字后面）
                    const currentCursorPos = this.textarea.selectionStart
                    this._syncSameNameFields(this._contentBeforeComposition, newContent, currentCursorPos)
                    this._contentBeforeComposition = ''
                    this._cursorBeforeComposition = 0
                }
            }, 0)
        })
    }

    _handleInput() {
        // 如果是同步操作触发的 input 事件，跳过处理避免递归
        if (this._isSyncing) {
            return
        }

        if (this.options.highlight) {
            highlightSyntax(this.textarea)
        }

        const content = this.textarea.value
        this.currentAST = parse(content)
        const fields = extractFields(this.currentAST)

        // use 模式下同步同名字段（仅当启用 syncSameFields 时）
        // 实时同步：在回调中同步，不等待
        // 注意：IME（中文输入法）输入期间不进行同步，避免中断输入法
        // IME 输入完成后的同步在 compositionend 事件中延时处理
        if (this.options.syncSameFields && this._lastContent !== undefined && !this._isComposing) {
            // 普通输入，实时同步
            this._syncSameNameFields(this._lastContent, content)
        }

        // 更新上一帧内容（在同步之后）
        this._lastContent = content

        if (this.onChangeCallback) {
            this.onChangeCallback({
                content: content,
                ast: this.currentAST,
                fields: fields
            })
        }
    }

    /**
     * 同步同名字段内容
     * 当模板中存在相同名称的字段时，修改其中一个字段会同步修改其他同名字段
     * @param {string} oldContent - 编辑前的文本
     * @param {string} newContent - 编辑后的文本
     * @param {number} savedCursorPos - 可选，保存的光标位置（用于 IME 输入后定位）
     */
    _syncSameNameFields(oldContent, newContent, savedCursorPos) {
        // 获取初始字段位置
        if (this._initialFieldPositions.length === 0) {
            return
        }

        // 获取光标位置（优先使用保存的位置，用于 IME 输入后的同步）
        const cursorPos = savedCursorPos !== undefined ? savedCursorPos : this.textarea.selectionStart

        // 获取当前内容中的所有变量位置
        const newPositions = getVariablePositions(newContent)

        if (newPositions.length === 0) {
            return
        }

        // 找到光标位置的变量
        const editingVar = newPositions.find(v =>
            cursorPos >= v.start && cursorPos <= v.end
        )

        if (!editingVar) {
            return
        }

        // 使用 oldContent 来匹配初始位置
        const oldPositions = getVariablePositions(oldContent)

        // 在旧内容中找到与当前光标位置最接近的变量
        const oldEditingVar = oldPositions.find(old =>
            Math.abs(old.start - cursorPos) <= 15 ||
            (cursorPos >= old.start && cursorPos <= old.end)
        )

        if (!oldEditingVar) {
            return
        }

        // 获取变量名（使用旧内容中的变量名）
        const varName = oldEditingVar.name

        // 如果变量的 raw 没变，说明不是真正的编辑
        if (oldEditingVar.raw === editingVar.raw) {
            return
        }

        // 使用正则表达式直接替换所有同名变量
        // 构建匹配该变量的正则（只匹配变量名部分，不匹配参数）
        const varRegex = new RegExp('\\{\\{\\s*' + this._escapeRegex(varName) + '(\\s*\\|.*?)?\\}\\}', 'g')

        // 替换为编辑后的内容
        const updatedContent = newContent.replace(varRegex, editingVar.raw)

        // 只有当内容确实发生变化时才更新
        if (updatedContent !== newContent) {
            // 设置同步标志，防止递归调用
            this._isSyncing = true

            // 记录光标相对于变量结尾的偏移量
            const cursorOffset = cursorPos - editingVar.end

            this.textarea.value = updatedContent

            // 恢复光标位置
            const newCursorPos = editingVar.end + cursorOffset
            this.textarea.setSelectionRange(newCursorPos, newCursorPos)

            this.textarea.focus()

            // 手动更新高亮和 Navigator 变量位置
            if (this.options.highlight) {
                highlightSyntax(this.textarea)
            }
            if (this.navigator) {
                this.navigator.refreshVariables()
            }

            // 更新 _lastContent
            this._lastContent = updatedContent

            // 重置同步标志
            this._isSyncing = false

            // 触发 onChange 回调
            if (this.onChangeCallback) {
                this.currentAST = parse(updatedContent)
                const fields = extractFields(this.currentAST)
                this.onChangeCallback({
                    content: updatedContent,
                    ast: this.currentAST,
                    fields: fields
                })
            }
        }
    }

    /**
     * 转义正则表达式特殊字符
     */
    _escapeRegex(str) {
        return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    }

    _handleKeydown(e) {
        if (e.key === 'Tab' && this.navigator) {
            // 如果自动补全面板打开，Tab 用于选择提示
            if (this.autocomplete && this.autocomplete.active) {
                return
            }
            e.preventDefault()
            this.navigator.jump(e.shiftKey ? 'prev' : 'next')
        }
    }

    /**
     * 处理自动补全触发（带防抖）
     */
    _handleAutocompleteTrigger() {
        if (!this.autocomplete) return

        const cursorPos = this.textarea.selectionStart
        const text = this.textarea.value

        // 记录光标前的字符
        const charBeforeCursor = cursorPos > 0 ? text.charAt(cursorPos - 1) : ''

        // 清除所有防抖定时器
        this._clearAutocompleteTimers()

        // 特殊处理：当输入逗号时，自动添加空格
        if (charBeforeCursor === ',') {
            const textAfterCursor = text.substring(cursorPos)
            // 只有当后面不是空格时才添加
            if (!textAfterCursor.startsWith(' ')) {
                this.textarea.value = text.substring(0, cursorPos) + ' ' + textAfterCursor
                this.textarea.setSelectionRange(cursorPos + 1, cursorPos + 1)
                this.textarea.focus()
                // 更新文本和光标位置
                return this._handleAutocompleteTrigger()
            }
        }

        // 特殊处理：当输入 {{ 时自动添加 }}
        if (charBeforeCursor === '{' && cursorPos >= 2 && text.substring(cursorPos - 2, cursorPos) === '{{') {
            const textAfterCursor = text.substring(cursorPos)
            if (!textAfterCursor.startsWith('}}')) {
                this.textarea.value = text.substring(0, cursorPos) + '}}' + textAfterCursor
                const newCursorPos = cursorPos
                this.textarea.setSelectionRange(newCursorPos, newCursorPos)
                this.textarea.focus()
                this.textarea.dispatchEvent(new Event('input', { bubbles: true }))
            }
        }

        // 分析当前上下文
        const context = this.autocomplete.analyzeContext()

        // 如果不在有效上下文中，检查面板是否已打开
        // 如果面板已打开，保持显示并重新分析（可能是上下文解析问题）
        if (context.type === 'none') {
            // 如果面板已经打开，尝试继续显示（可能有未处理的输入）
            if (this.autocomplete.active) {
                // 延迟一下再检查，可能只是输入还没完成
                this.autocompleteFilterTimer = setTimeout(() => {
                    const newContext = this.autocomplete.analyzeContext()
                    if (newContext.type !== 'none') {
                        const fields = this.getFields()
                        const suggestions = this.autocomplete.generateSuggestions(fields)
                        if (suggestions.length > 0) {
                            this.autocomplete.show()
                        } else {
                            this.autocomplete.hide()
                        }
                    } else {
                        // 确实没有有效上下文，但面板已打开，给一点时间看是否后续会触发
                        setTimeout(() => {
                            const laterContext = this.autocomplete.analyzeContext()
                            if (laterContext.type === 'none') {
                                this.autocomplete.hide()
                            }
                        }, 200)
                    }
                }, 50)
            } else {
                this.autocomplete.hide()
            }
            return
        }

        // 检查是否需要显示/更新面板
        const needShow = context.type === 'param-value' ||
                        context.type === 'variable' ||
                        context.type === 'param'

        if (!needShow) {
            this.autocomplete.hide()
            return
        }

        // 延迟触发，等待输入完成（防抖）
        const timer = () => {
            const fields = this.getFields()
            const suggestions = this.autocomplete.generateSuggestions(fields)

            if (suggestions.length > 0) {
                this.autocomplete.show()
            } else {
                this.autocomplete.hide()
            }
        }

        // 根据当前状态选择不同的延迟时间
        if (this.autocomplete.active) {
            // 面板已打开，使用较短延迟进行实时过滤
            this.autocompleteFilterTimer = setTimeout(timer, 50)
        } else {
            // 面板未打开，使用较长延迟等待用户停止输入
            this.autocompleteTimer = setTimeout(timer, 100)
        }
    }

    /**
     * 清除自动补全相关的所有定时器
     */
    _clearAutocompleteTimers() {
        if (this.autocompleteTimer) {
            clearTimeout(this.autocompleteTimer)
            this.autocompleteTimer = null
        }
        if (this.autocompleteFilterTimer) {
            clearTimeout(this.autocompleteFilterTimer)
            this.autocompleteFilterTimer = null
        }
    }

    setContent(content) {
        this.textarea.value = content

        // 初始化 _lastContent，用于同步同名字段
        this._lastContent = content

        // 保存初始字段位置信息，用于同步匹配
        this._initialFieldPositions = getVariablePositions(content)

        if (this.navigator) {
            this.navigator.initializeInitialVariables(content)
            this.navigator.refreshVariables()
        }

        this._handleInput()
    }

    getContent() {
        return this.textarea.value
    }

    get current() {
        return this.currentAST
    }

    onChange(callback) {
        this.onChangeCallback = callback
    }

    onNavigate(callback) {
        this.onNavigateCallback = callback
    }

    jumpToVariable(variableName) {
        if (!this.navigator) return false
        return this.navigator.jumpToFromInitial(variableName)
    }

    getFields() {
        if (!this.currentAST) return []
        return extractFields(this.currentAST)
    }

    destroy() {
        // 清除所有定时器
        this._clearAutocompleteTimers()
        if (this.autocompleteTimer) {
            clearTimeout(this.autocompleteTimer)
            this.autocompleteTimer = null
        }

        if (this.navigator) {
            this.navigator.destroy()
        }
        if (this.autocomplete) {
            this.autocomplete.destroy()
        }
    }
}
