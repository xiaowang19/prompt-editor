/**
 * Prompt Editor - 轻量级模板编辑器
 * @version 1.0.0
 * @license MIT
 * @description 提示数据定义 - 定义所有可用的参数和选项
 */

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
    default: {
        name: 'default',
        type: 'mixed',
        description: '默认值',
        example: 'default="匿名"'
    },
    min: {
        name: 'min',
        type: 'number',
        description: '最小值或最小长度',
        example: 'min=5'
    },
    max: {
        name: 'max',
        type: 'number',
        description: '最大值或最大长度',
        example: 'max=100'
    },
    enum: {
        name: 'enum',
        type: 'enum',
        description: '枚举选项（可选择关键词）',
        example: 'enum'
    },
    
    group: {
        name: 'group',
        type: 'string',
        description: '分组名称',
        example: 'group="basic"'
    },
    regex: {
        name: 'regex',
        type: 'string',
        description: '正则表达式验证',
        example: 'regex="^[a-z]+$"'
    }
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

/**
 * 布尔值定义
 */
export const BOOLEAN_VALUES = [
    { value: 'true', description: '是' },
    { value: 'false', description: '否' }
]

/**
 * 获取参数定义
 * @param {string} paramName - 参数名
 * @returns {Object|null} - 参数定义
 */
export function getParamDefinition(paramName) {
    return PARAM_DEFINITIONS[paramName] || null
}

/**
 * 获取所有参数定义
 * @returns {Array} - 参数定义数组
 */
export function getAllParamDefinitions() {
    return Object.values(PARAM_DEFINITIONS)
}

/**
 * 获取类型值定义
 * @returns {Array} - 类型值数组
 */
export function getTypeValues() {
    return TYPE_VALUES
}

/**
 * 获取布尔值定义
 * @returns {Array} - 布尔值数组
 */
export function getBooleanValues() {
    return BOOLEAN_VALUES
}
