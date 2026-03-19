/**
 * Prompt Editor - 轻量级模板编辑器
 * @version 1.0.0
 * @license MIT
 * @description 语法高亮模块
 */

const VARIABLE_REGEX = /\{\{(.*?)\}\}/g

/**
 * 创建高亮层元素
 * @param {HTMLTextAreaElement} textarea - 文本输入元素
 * @returns {HTMLElement} - 高亮层元素
 */
function createHighlightLayer(textarea) {
    const layer = document.createElement('div')
    layer.className = 'pe-highlight-layer'

    const styles = window.getComputedStyle(textarea)
    const copyStyles = [
        'fontFamily', 'fontSize', 'lineHeight', 'letterSpacing',
        'padding', 'border', 'boxSizing', 'width', 'height',
        'fontStyle', 'fontVariant', 'fontWeight', 'fontStretch'
    ]

    copyStyles.forEach(prop => {
        layer.style[prop] = styles[prop]
    })

    layer.style.position = 'absolute'
    layer.style.top = '0'
    layer.style.left = '0'
    layer.style.pointerEvents = 'none'
    layer.style.whiteSpace = 'pre'
    layer.style.wordWrap = 'break-word'
    layer.style.overflow = 'hidden'
    layer.style.backgroundColor = 'transparent'
    layer.style.color = 'transparent'

    return layer
}

/**
 * 创建高亮容器
 * @param {HTMLTextAreaElement} textarea - 文本输入元素
 * @returns {HTMLElement} - 容器元素
 */
export function createHighlightContainer(textarea) {
    const container = document.createElement('div')
    container.className = 'pe-editor-container'
    container.style.position = 'relative'

    const parent = textarea.parentNode
    parent.insertBefore(container, textarea)

    container.appendChild(textarea)

    const highlightLayer = createHighlightLayer(textarea)
    container.appendChild(highlightLayer)

    return container
}

/**
 * 同步高亮层滚动
 * @param {HTMLTextAreaElement} textarea - 文本输入元素
 */
export function syncHighlightScroll(textarea) {
    const container = textarea.parentNode
    const highlightLayer = container?.querySelector('.pe-highlight-layer')

    if (!highlightLayer) return

    highlightLayer.scrollTop = textarea.scrollTop
    highlightLayer.scrollLeft = textarea.scrollLeft
}

/**
 * HTML转义
 * @param {string} text - 原始文本
 * @returns {string} - 转义后的文本
 */
function escapeHtml(text) {
    const div = document.createElement('div')
    div.textContent = text
    return div.innerHTML
}

/**
 * 高亮语法
 * @param {HTMLTextAreaElement} textarea - 文本输入元素
 */
export function highlightSyntax(textarea) {
    let container = textarea.parentNode

    if (!container.classList.contains('pe-editor-container')) {
        container = createHighlightContainer(textarea)
    }

    const highlightLayer = container.querySelector('.pe-highlight-layer')
    if (!highlightLayer) return

    const text = textarea.value
    let highlightedHTML = escapeHtml(text)

    highlightedHTML = highlightedHTML.replace(VARIABLE_REGEX, (match, content) => {
        const escapedContent = escapeHtml(content.trim())
        return `<span class="pe-variable">{{ ${escapedContent} }}</span>`
    })

    VARIABLE_REGEX.lastIndex = 0

    const lines = highlightedHTML.split('\n')
    highlightLayer.textContent = lines.join('\u200B')
}

/**
 * 获取所有变量位置
 * @param {string} text - 模板文本
 * @returns {Array} - 变量位置数组
 */
export function getVariablePositions(text) {
    const positions = []
    let match

    while ((match = VARIABLE_REGEX.exec(text)) !== null) {
        let variableContent = match[1].trim()
        
        const pipeIndex = variableContent.indexOf('|')
        if (pipeIndex !== -1) {
            variableContent = variableContent.substring(0, pipeIndex).trim()
        }

        positions.push({
            start: match.index,
            end: match.index + match[0].length,
            name: variableContent
        })
    }

    VARIABLE_REGEX.lastIndex = 0
    return positions
}

/**
 * 查找光标位置的变量
 * @param {string} text - 模板文本
 * @param {number} cursorPos - 光标位置
 * @returns {Object|null} - 变量信息或null
 */
export function findVariableAtCursor(text, cursorPos) {
    const positions = getVariablePositions(text)

    for (const pos of positions) {
        if (cursorPos >= pos.start && cursorPos <= pos.end) {
            return pos
        }
    }

    return null
}
