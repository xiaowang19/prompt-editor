/**
 * Prompt Editor - 轻量级模板编辑器
 * @version 1.0.0
 * @license MIT
 * @description 词法分析器 - 将模板字符串拆分为Token序列
 */
const VARIABLE_REGEX = /\{\{(.*?)\}\}/g

/**
 * 将模板字符串拆分为Token数组
 * @param {string} template - 模板字符串
 * @returns {Array} - Token数组
 */
export function tokenize(template) {
    const tokens = []
    let lastIndex = 0
    let match

    while ((match = VARIABLE_REGEX.exec(template)) !== null) {
        if (match.index > lastIndex) {
            const text = template.slice(lastIndex, match.index)
            if (text) {
                tokens.push({ type: 'text', value: text })
            }
        }

        tokens.push({
            type: 'variable',
            value: match[1].trim(),
            start: match.index,
            end: match.index + match[0].length
        })

        lastIndex = VARIABLE_REGEX.lastIndex
    }

    if (lastIndex < template.length) {
        const text = template.slice(lastIndex)
        if (text) {
            tokens.push({ type: 'text', value: text })
        }
    }

    return tokens
}

/**
 * 获取所有变量位置信息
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
            name: variableContent,
            raw: match[0]
        })
    }

    VARIABLE_REGEX.lastIndex = 0
    return positions
}

/**
 * 解析变量定义
 * @param {string} raw - 变量原始字符串
 * @returns {Object} - 变量节点
 */
export function parseVariable(raw) {
    const parts = raw.split('|').map(v => v.trim())
    const name = parts.shift()

    const options = {}

    parts.forEach(part => {
        if (part.includes('=')) {
            const [key, ...valueParts] = part.split('=')
            let value = valueParts.join('=').trim()

            if ((value.startsWith('"') && value.endsWith('"')) ||
                (value.startsWith("'") && value.endsWith("'"))) {
                value = value.slice(1, -1)
            }

            if (value === 'true') {
                value = true
            } else if (value === 'false') {
                value = false
            } else if (!isNaN(value)) {
                value = Number(value)
            }

            options[key.trim()] = value
        } else {
            options[part] = true
        }
    })

    if (options.enum && typeof options.enum === 'string') {
        options.enum = options.enum.split(',').map(v => v.trim())
    }

    return { type: 'variable', name, options }
}

/**
 * 解析模板字符串为AST
 * @param {string} template - 模板字符串
 * @returns {Object} - AST对象
 */
export function parse(template) {
    const tokens = tokenize(template)
    const nodes = []

    tokens.forEach(token => {
        if (token.type === 'text') {
            nodes.push({ type: 'text', value: token.value })
        } else if (token.type === 'variable') {
            nodes.push(parseVariable(token.value))
        }
    })

    return { type: 'template', nodes }
}

/**
 * 从AST中提取所有字段定义
 * @param {Object} ast - AST对象
 * @returns {Array} - 字段定义数组
 */
export function extractFields(ast) {
    const fields = []

    function traverse(node) {
        if (node.type === 'template' && node.nodes) {
            node.nodes.forEach(traverse)
        } else if (node.type === 'variable') {
            fields.push({
                name: node.name,
                options: node.options || {},
                type: node.options?.type || 'text'
            })
        }
    }

    traverse(ast)
    return fields
}
