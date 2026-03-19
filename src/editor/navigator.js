/**
 * Prompt Editor - 轻量级模板编辑器
 * @version 1.0.0
 * @license MIT
 * @description 变量导航模块 - 支持Tab/Shift+Tab跳转变量
 */
import { getVariablePositions } from './highlight.js'

export class Navigator {
    constructor(textarea) {
        this.textarea = textarea
        this.currentVariables = []
        this.currentIndex = -1
        this.initialVariables = []
        this.initialContent = ''
        this.onNavigate = null

        this._bindEvents()
    }

    _bindEvents() {
        this.textarea.addEventListener('input', () => {
            this._updateVariables()
        })
        this._updateVariables()
    }

    _updateVariables() {
        this.currentVariables = getVariablePositions(this.textarea.value)
    }

    initializeInitialVariables(initialContent) {
        this.initialContent = initialContent
        this.initialVariables = getVariablePositions(initialContent)
    }

    refreshVariables() {
        this._updateVariables()
    }

    next() {
        return this.jump('next')
    }

    prev() {
        return this.jump('prev')
    }

    jump(direction) {
        if (this.currentVariables.length === 0) {
            this._flashCursor()
            return false
        }

        const currentPos = this.textarea.selectionStart
        let currentIndex = -1

        for (let i = 0; i < this.currentVariables.length; i++) {
            const variable = this.currentVariables[i]
            if (currentPos >= variable.start && currentPos <= variable.end) {
                currentIndex = i
                break
            }
        }

        let newIndex
        if (direction === 'next') {
            newIndex = currentIndex === -1 ? 0 : (currentIndex + 1) % this.currentVariables.length
        } else {
            if (currentIndex === -1) {
                newIndex = this.currentVariables.length - 1
            } else {
                newIndex = (currentIndex - 1 + this.currentVariables.length) % this.currentVariables.length
            }
        }

        const success = this._jumpToIndex(newIndex)

        if (success && this.onNavigate && this.currentVariables[newIndex]) {
            this.onNavigate({
                fieldName: this.currentVariables[newIndex].name,
                index: newIndex,
                direction: direction
            })
        }

        return success
    }

    jumpTo(variableName) {
        const index = this.currentVariables.findIndex(v => v.name === variableName)
        if (index === -1) return false
        return this._jumpToIndex(index)
    }

    jumpToFromInitial(variableName) {
        const initialIndex = this.initialVariables.findIndex(v => v.name === variableName)

        if (initialIndex === -1) {
            return false
        }

        const initialVariable = this.initialVariables[initialIndex]
        let currentVariable = this.currentVariables.find(v => v.name === variableName)

        if (!currentVariable && this.currentVariables[initialIndex]) {
            currentVariable = this.currentVariables[initialIndex]
        }

        if (!currentVariable) {
            currentVariable = this._findVariableNearestToPosition(initialVariable)
        }

        if (!currentVariable) {
            return false
        }

        return this._jumpToPosition(currentVariable)
    }

    _jumpToIndex(index) {
        if (index < 0 || index >= this.currentVariables.length) {
            return false
        }

        const variable = this.currentVariables[index]
        this.currentIndex = index
        return this._jumpToPosition(variable)
    }

    _jumpToPosition(variable) {
        const content = this.textarea.value

        if (variable.start > content.length || variable.end > content.length) {
            return false
        }

        const selectStart = variable.start + 2
        const selectEnd = variable.end - 2

        this.textarea.focus()
        this.textarea.setSelectionRange(selectStart, selectEnd)
        this._scrollToPosition(selectStart)
        this._flashCursor()

        return true
    }

    _findVariableNearestToPosition(targetVariable) {
        const targetMid = (targetVariable.start + targetVariable.end) / 2
        let nearest = null
        let minDistance = Infinity

        for (const variable of this.currentVariables) {
            const mid = (variable.start + variable.end) / 2
            const distance = Math.abs(mid - targetMid)
            if (distance < minDistance) {
                minDistance = distance
                nearest = variable
            }
        }

        const POSITION_THRESHOLD = 100
        if (minDistance > POSITION_THRESHOLD) {
            return null
        }

        return nearest
    }

    _flashCursor() {
        const originalBorderColor = this.textarea.style.borderColor
        const originalBoxShadow = this.textarea.style.boxShadow

        this.textarea.style.transition = 'all 0.15s ease'
        this.textarea.style.borderColor = 'var(--pe-primary-color, #1890ff)'
        this.textarea.style.boxShadow = '0 0 0 3px rgba(24, 144, 255, 0.3)'

        setTimeout(() => {
            this.textarea.style.borderColor = originalBorderColor || ''
            this.textarea.style.boxShadow = originalBoxShadow || ''
        }, 300)
    }

    _scrollToPosition(position) {
        const textBefore = this.textarea.value.substring(0, position)
        const lineCount = textBefore.split('\n').length
        const lineHeight = parseInt(window.getComputedStyle(this.textarea).lineHeight) || 20
        this.textarea.scrollTop = (lineCount - 1) * lineHeight
    }

    getCurrent() {
        if (this.currentIndex >= 0 && this.currentIndex < this.currentVariables.length) {
            return this.currentVariables[this.currentIndex]
        }
        return null
    }

    getAll() {
        return [...this.currentVariables]
    }

    count() {
        return this.currentVariables.length
    }

    destroy() {}
}
