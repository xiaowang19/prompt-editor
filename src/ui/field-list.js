/**
 * Prompt Editor - 轻量级模板编辑器
 * @version 1.0.0
 * @license MIT
 * @description 字段列表面板组件
 */
export class FieldList {
    constructor(container, options = {}) {
        this.container = typeof container === 'string' 
            ? document.querySelector(container) 
            : container
        
        this.options = {
            showDescription: true,
            showRequired: true,
            showFullInfo: false,
            clickable: true,
            ...options
        }

        this.fields = []
        this.currentField = null
        this.onFieldClick = null

        this._init()
    }

    _init() {
        if (!this.container) {
            console.error('FieldList: 容器不存在')
            return
        }
        this.container.classList.add('pe-field-list')
    }

    setFields(fields) {
        this.fields = fields || []
        this.render()
    }

    setCurrentField(fieldName) {
        this.currentField = fieldName
        this._updateHighlight()
    }

    setOnFieldClick(callback) {
        this.onFieldClick = callback
    }

    render() {
        if (!this.container) return

        this.container.innerHTML = ''

        if (this.fields.length === 0) {
            this._renderEmpty()
            return
        }

        this.fields.forEach((field, index) => {
            const fieldItem = this._renderField(field, index)
            this.container.appendChild(fieldItem)

            if (index < this.fields.length - 1) {
                const separator = document.createElement('div')
                separator.className = 'pe-field-separator'
                this.container.appendChild(separator)
            }
        })
    }

    _renderEmpty() {
        const emptyDiv = document.createElement('div')
        emptyDiv.className = 'pe-field-empty'
        emptyDiv.textContent = '暂无字段'
        this.container.appendChild(emptyDiv)
    }

    _renderField(field) {
        const item = document.createElement('div')
        item.className = 'pe-field-item'
        item.dataset.fieldName = field.name

        if (field.name === this.currentField) {
            item.classList.add('pe-field-active')
        }

        const row = document.createElement('div')
        row.className = 'pe-field-row'

        const name = document.createElement('span')
        name.className = 'pe-field-name'
        name.textContent = field.name
        row.appendChild(name)

        if (this.options.showRequired && field.options?.required) {
            const required = document.createElement('span')
            required.className = 'pe-field-required'
            required.textContent = '*'
            row.appendChild(required)
        }

        item.appendChild(row)

        if (this.options.showDescription && field.options?.desc) {
            const desc = document.createElement('div')
            desc.className = 'pe-field-desc'
            desc.textContent = field.options.desc
            item.appendChild(desc)
        }

        if (this.options.showFullInfo) {
            const detailEntries = this._getDetailEntries(field)
            if (detailEntries.length > 0) {
                const detail = document.createElement('div')
                detail.className = 'pe-field-detail'

                detailEntries.forEach(entry => {
                    const row = document.createElement('div')
                    row.className = 'pe-field-detail-row'

                    const label = document.createElement('span')
                    label.className = 'pe-field-detail-label'
                    label.textContent = `${entry.label}:`

                    const value = document.createElement('span')
                    value.className = 'pe-field-detail-value'
                    value.textContent = this._formatDetailValue(entry.value)

                    row.appendChild(label)
                    row.appendChild(value)
                    detail.appendChild(row)
                })

                item.appendChild(detail)
            }
        }

        if (this.options.clickable) {
            item.addEventListener('click', () => {
                if (this.onFieldClick) {
                    this.onFieldClick(field)
                }
            })

            item.addEventListener('mouseenter', () => {
                if (field.name !== this.currentField) {
                    item.classList.add('pe-field-hover')
                }
            })

            item.addEventListener('mouseleave', () => {
                item.classList.remove('pe-field-hover')
            })
        }

        return item
    }

    _updateHighlight() {
        const items = this.container.querySelectorAll('.pe-field-item')

        items.forEach(item => {
            const fieldName = item.dataset.fieldName
            if (fieldName === this.currentField) {
                item.classList.add('pe-field-active')
                item.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
            } else {
                item.classList.remove('pe-field-active')
            }
        })
    }

    _getDetailEntries(field) {
        const options = field.options || {}
        const entries = []

        const typeValue = options.type || field.type || 'text'
        entries.push({ label: 'type', value: typeValue })

        Object.keys(options).forEach(key => {
            if (key === 'desc' || key === 'type') return
            entries.push({ label: key, value: options[key] })
        })

        return entries
    }

    _formatDetailValue(value) {
        if (Array.isArray(value)) {
            return value.join(', ')
        }
        if (value === true) return 'true'
        if (value === false) return 'false'
        if (value === undefined || value === null || value === '') return '-'
        return String(value)
    }

    destroy() {
        if (this.container) {
            this.container.innerHTML = ''
        }
    }
}
