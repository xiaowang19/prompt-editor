/**
 * Prompt Editor - 轻量级模板编辑器
 * @version 1.0.0
 * @license MIT
 * @description 主入口文件
 */
import { Editor } from './editor/editor.js'
import { FieldList } from './ui/field-list.js'

const DEFAULT_OPTIONS = {
    mode: 'edit',
    placeholder: '请输入模板内容，使用 {{variable}} 语法表示变量',
    initialValue: '',
    highlight: true,
    navigation: true,
    autocomplete: { enabled: true, keywords: [] }, // 自动补全配置，支持关键词列表
    syncSameFields: false, // 是否同步同名字段（use 模式下可用）
    fieldList: {},
    showFieldList: true,
    fieldListPosition: 'right', // 'left' | 'right' | 'top' | 'bottom'
    showFieldListToggle: true, // 是否显示字段列表切换按钮
    fieldListTogglePosition: { top: 8, right: 20 }, // 切换按钮位置（像素）
    fieldListAnimationDuration: 300, // 切换动画时长（毫秒）
    onChange: null,
    onFieldClick: null
}

export function createEditor(container, options = {}) {
    const config = { ...DEFAULT_OPTIONS, ...options }
    
    const containerEl = typeof container === 'string' 
        ? document.querySelector(container) 
        : container

    if (!containerEl) {
        throw new Error('PromptEditor: 容器元素不存在')
    }

    containerEl.classList.add('pe-container')
    containerEl.innerHTML = ''

    let editorSection, fieldListSection, textarea, fieldListContainer

    if (config.showFieldList && config.fieldListPosition !== 'none') {
        const isVertical = config.fieldListPosition === 'bottom'
        
        if (isVertical) {
            containerEl.classList.add('pe-layout-vertical')
        } else {
            containerEl.classList.add('pe-layout-horizontal')
        }

        if (config.fieldListPosition === 'left' || config.fieldListPosition === 'top') {
            fieldListSection = document.createElement('div')
            fieldListSection.className = 'pe-field-list-section'
            fieldListContainer = document.createElement('div')
            fieldListContainer.className = 'pe-field-list-container'
            fieldListSection.appendChild(fieldListContainer)
            containerEl.appendChild(fieldListSection)
        }

        editorSection = document.createElement('div')
        editorSection.className = 'pe-editor-section'
        
        if (config.fieldListPosition === 'bottom') {
            const editorWrapper = document.createElement('div')
            editorWrapper.className = 'pe-editor-wrapper'
            textarea = document.createElement('textarea')
            textarea.className = 'pe-textarea'
            textarea.placeholder = config.placeholder
            editorWrapper.appendChild(textarea)
            editorSection.appendChild(editorWrapper)
        }

        if (!isVertical) {
            editorSection.className += ' pe-editor-section-main'
        }
        
        containerEl.appendChild(editorSection)

        if (config.fieldListPosition === 'right' || config.fieldListPosition === 'bottom') {
            fieldListSection = document.createElement('div')
            fieldListSection.className = 'pe-field-list-section'
            
            if (config.fieldListPosition === 'right') {
                fieldListSection.classList.add('pe-field-list-section-side')
            } else {
                fieldListSection.classList.add('pe-field-list-section-bottom')
            }
            
            fieldListContainer = document.createElement('div')
            fieldListContainer.className = 'pe-field-list-container'
            fieldListSection.appendChild(fieldListContainer)
            containerEl.appendChild(fieldListSection)
        }
    } else {
        editorSection = document.createElement('div')
        editorSection.className = 'pe-editor-section pe-editor-section-full'
        containerEl.appendChild(editorSection)
    }

    if (!textarea) {
        textarea = document.createElement('textarea')
        textarea.className = 'pe-textarea'
        textarea.placeholder = config.placeholder
        
        if (!editorSection.querySelector('.pe-editor-wrapper')) {
            const wrapper = document.createElement('div')
            wrapper.className = 'pe-editor-wrapper'
            wrapper.appendChild(textarea)
            editorSection.appendChild(wrapper)
        } else {
            editorSection.querySelector('.pe-editor-wrapper').appendChild(textarea)
        }
    }

    // use 模式下默认禁用自动补全
    const autocompleteConfig = config.mode === 'use'
        ? { enabled: false }
        : config.autocomplete

    const editor = new Editor(textarea, {
        highlight: config.highlight,
        navigation: config.navigation,
        autocomplete: autocompleteConfig,
        mode: config.mode,
        syncSameFields: config.syncSameFields
    })

    let fieldList = null
    let fieldListInitialized = false

    // 重置字段列表状态，用于外部调用（如加载新内容后重新解析变量）
    // 会重置初始化标志并重新解析当前编辑器内容中的变量
    const resetFieldList = () => {
        // 重新触发字段解析
        const content = editor.getContent()
        const fields = editor.getFields()

        // 无论是否有字段，都重置字段列表
        fieldListInitialized = false
        if (fieldList) {
            fieldList.setFields(fields || [])
            // 只有有字段时才标记为已初始化
            if (fields && fields.length > 0) {
                fieldListInitialized = true
            }
        }
    }

    if (config.showFieldList && fieldListContainer) {
        fieldList = new FieldList(fieldListContainer, config.fieldList || {})

        fieldList.setOnFieldClick((field) => {
            editor.jumpToVariable(field.name)
            fieldList.setCurrentField(field.name)
            
            if (config.onFieldClick) {
                config.onFieldClick(field)
            }
        })

        editor.onNavigate((data) => {
            if (fieldList) {
                if (data.index !== undefined && data.index >= 0) {
                    const fields = fieldList.fields
                    if (fields[data.index]) {
                        fieldList.setCurrentField(fields[data.index].name)
                    }
                } else if (data.fieldName) {
                    fieldList.setCurrentField(data.fieldName)
                }
            }
        })
    }

    const handleEditorChange = (data) => {
        if (config.mode === 'edit') {
            if (fieldList) {
                fieldList.setFields(data.fields)
            }
        } else if (config.mode === 'use') {
            if (!fieldListInitialized && fieldList) {
                fieldList.setFields(data.fields)
                fieldListInitialized = true
            }
        }

        if (config.onChange) {
            config.onChange(data)
        }
    }

    editor.onChange(handleEditorChange)

    if (config.initialValue) {
        editor.setContent(config.initialValue)
    } else if (config.mode === 'use') {
        const content = editor.getContent()
        if (content) {
            editor.setContent(content)
        }
        const fields = editor.getFields()
        if (fieldList && fields.length > 0) {
            fieldList.setFields(fields)
            fieldListInitialized = true
        }
    }

    // 创建切换按钮（如果需要）
    let toggleButton = null
    let toggleContainer = null

    // 创建最大化/还原按钮（如果需要）
    let maximizeButton = null
    let maximizeContainer = null
    let isMaximized = false

    // 更新按钮位置的函数
    const updateToggleButtonPosition = () => {
        if (!toggleContainer || !fieldListSection) {
            return
        }

        const isHidden = fieldListSection.classList.contains('pe-field-list-hidden')
        const fieldListPosition = config.fieldListPosition || 'right'
        const togglePos = config.fieldListTogglePosition || { top: 8, right: 20 }

        toggleContainer.style.top = `${togglePos.top}px`

        // 计算容器右侧偏移量
        const containerRect = containerEl.getBoundingClientRect()
        const fieldListRect = fieldListSection.getBoundingClientRect()

        if (!isHidden) {
            // 字段列表显示时，按钮在字段列表右上角
            if (fieldListPosition === 'right') {
                // 右侧布局：按钮在字段列表的右侧边缘
                // 计算字段列表右侧到容器右侧的距离
                const distanceToRight = containerRect.right - fieldListRect.right
                toggleContainer.style.right = `${Math.max(togglePos.right, distanceToRight)}px`
            } else if (fieldListPosition === 'left') {
                // 左侧布局：按钮在字段列表的右侧边缘
                const distanceToRight = containerRect.right - fieldListRect.right
                toggleContainer.style.right = `${distanceToRight}px`
            } else if (fieldListPosition === 'bottom') {
                // 底部布局：按钮在右上角（容器右侧）
                toggleContainer.style.right = `${togglePos.right}px`
            }
        } else {
            // 字段列表隐藏时，按钮在编辑器右上角（容器右侧）
            toggleContainer.style.right = `${togglePos.right}px`
        }
    }

    if (config.showFieldListToggle && config.showFieldList && fieldListSection) {
        toggleContainer = document.createElement('div')
        toggleContainer.className = 'pe-field-list-toggle-container'

        toggleButton = document.createElement('button')
        toggleButton.type = 'button'
        toggleButton.className = 'pe-field-list-toggle'
        toggleButton.innerHTML = '📋'
        toggleButton.title = '隐藏字段面板'
        toggleButton.setAttribute('aria-label', '切换字段列表显示')

        // 绑定点击事件 - 切换字段列表显示/隐藏
        toggleButton.addEventListener('click', (e) => {
            e.stopPropagation()
            e.preventDefault()

            if (fieldListSection) {
                const isHiding = !fieldListSection.classList.contains('pe-field-list-hidden')
                const isVerticalLayout = config.fieldListPosition === 'bottom'

                if (isHiding) {
                    if (isVerticalLayout) {
                        const currentHeight = fieldListSection.offsetHeight
                        fieldListSection.style.height = currentHeight + 'px'
                    } else {
                        const currentWidth = fieldListSection.offsetWidth
                        fieldListSection.style.width = currentWidth + 'px'
                    }
                    requestAnimationFrame(() => {
                        fieldListSection.classList.add('pe-field-list-hidden')
                        if (updateToggleButtonPosition) updateToggleButtonPosition()
                    })
                    setTimeout(() => {
                        if (isVerticalLayout) {
                            fieldListSection.style.height = '0'
                        } else {
                            fieldListSection.style.width = '0'
                        }
                        // 确保内联 min-width 和 max-width 也能被覆盖
                        fieldListSection.style.minWidth = '0'
                        fieldListSection.style.maxWidth = '0'
                        fieldListSection.style.flex = '0 0 0'
                        if (updateToggleButtonPosition) updateToggleButtonPosition()
                    }, config.fieldListAnimationDuration || 300)
                } else {
                    fieldListSection.classList.remove('pe-field-list-hidden')
                    // 清除隐藏时设置的 flex 属性，恢复 Flex 布局
                    // 检查当前内联宽度
                    const inlineWidth = fieldListSection.style.width

                    // 如果内联宽度是 240px 或空字符串（之前被最大化设置过），则设置为 240px
                    if (inlineWidth === '' || inlineWidth === '240px') {
                        fieldListSection.style.width = '240px'
                        fieldListSection.style.minWidth = '240px'
                        fieldListSection.style.maxWidth = '240px'
                    } else {
                        // 否则清除内联样式，使用 CSS 默认值
                        fieldListSection.style.width = ''
                        fieldListSection.style.minWidth = ''
                        fieldListSection.style.maxWidth = ''
                    }
                    fieldListSection.style.flex = ''

                    if (updateToggleButtonPosition) updateToggleButtonPosition()
                }

                setTimeout(() => {
                    const isHidden = fieldListSection.classList.contains('pe-field-list-hidden')
                    toggleButton.classList.toggle('pe-field-list-toggle-hidden', isHidden)
                    toggleButton.title = isHidden ? '显示字段面板' : '隐藏字段面板'
                }, 50)
            }
        })

        toggleContainer.appendChild(toggleButton)

        // 将按钮容器添加到主容器，作为定位参考
        containerEl.appendChild(toggleContainer)

        // 初始位置
        updateToggleButtonPosition()

        // 监听窗口大小变化
        window.addEventListener('resize', updateToggleButtonPosition)

        // 监听过渡动画结束事件来更新位置
        fieldListSection.addEventListener('transitionend', (e) => {
            if (e.propertyName === 'width' || e.propertyName === 'opacity') {
                updateToggleButtonPosition()
            }
        })
    }

    // 查找编辑器容器是否在弹窗内，返回弹窗内容区域元素和弹窗是否最大化
    const findParentLayer = () => {
        let parent = containerEl.parentElement
        while (parent) {
            // 检查是否在 layui layer 弹窗内
            if (parent.classList && (
                parent.classList.contains('layui-layer-content') ||
                parent.classList.contains('layui-layer-page') ||
                parent.classList.contains('layui-layer-dialog')
            )) {
                // 找到弹窗内容区域
                let layerWrap = parent.closest('.layui-layer')
                if (layerWrap) {
                    // 检查弹窗是否已最大化
                    const isLayerMaximized = layerWrap.classList.contains('layui-layer-maximized')
                    // 获取弹窗内容区域的实际可用高度
                    const layerContent = layerWrap.querySelector('.layui-layer-content')
                    return {
                        element: layerContent || parent,
                        isMaximized: isLayerMaximized,
                        layerWrap: layerWrap
                    }
                }
                return { element: parent, isMaximized: false, layerWrap: null }
            }
            parent = parent.parentElement
        }
        return null
    }

    // 隐藏/显示弹窗中的其他表单项（除了编辑器所在的那一项）
    const toggleOtherFormItems = (hide, layerContent, editorFormItem) => {
        if (!layerContent) return
        
        // 找到 layui-form
        const layuiForm = layerContent.querySelector('.layui-form')
        
        // 找到编辑器容器
        const editorContainer = containerEl
        
        const allFormItems = layerContent.querySelectorAll('.layui-form-item')
        
        // 处理 layui-form 的 padding
        if (layuiForm) {
            if (hide) {
                if (!layuiForm.dataset.originalPadding) {
                    layuiForm.dataset.originalPadding = layuiForm.style.padding || ''
                }
                layuiForm.style.padding = '0'
            } else {
                layuiForm.style.padding = layuiForm.dataset.originalPadding || ''
            }
        }
        
        allFormItems.forEach(item => {
            // 检查这个 form-item 是否包含编辑器容器
            const containsEditor = item.contains(editorContainer)
            
            if (!containsEditor) {
                // 隐藏时：直接隐藏整个 form-item
                if (hide) {
                    if (!item.dataset.originalDisplay) {
                        item.dataset.originalDisplay = item.style.display || ''
                    }
                    item.style.display = 'none'
                } else {
                    item.style.display = item.dataset.originalDisplay || ''
                }
            } else {
                // 这是编辑器所在的 form-item，需要隐藏标签并调整布局
                const label = item.querySelector('.layui-form-label')
                const inputBlock = item.querySelector('.layui-input-block')
                
                if (label) {
                    if (hide) {
                        if (!label.dataset.originalDisplay) {
                            label.dataset.originalDisplay = label.style.display || ''
                        }
                        label.style.display = 'none'
                    } else {
                        label.style.display = label.dataset.originalDisplay || ''
                    }
                }
                
                if (inputBlock) {
                    if (hide) {
                        if (!inputBlock.dataset.originalMarginLeft) {
                            inputBlock.dataset.originalMarginLeft = inputBlock.style.marginLeft || ''
                        }
                        inputBlock.style.marginLeft = '0'
                    } else {
                        inputBlock.style.marginLeft = inputBlock.dataset.originalMarginLeft || ''
                    }
                }
            }
        })
    }

    // 创建最大化/还原按钮
    if (config.showFieldList && fieldListSection) {
        maximizeContainer = document.createElement('div')
        maximizeContainer.className = 'pe-maximize-toggle-container'

        maximizeButton = document.createElement('button')
        maximizeButton.type = 'button'
        maximizeButton.className = 'pe-maximize-toggle'
        maximizeButton.innerHTML = '⛶'
        maximizeButton.title = '最大化'
        maximizeButton.setAttribute('aria-label', '最大化编辑器')

        maximizeContainer.appendChild(maximizeButton)

        // 将按钮容器添加到主容器
        containerEl.appendChild(maximizeContainer)

        // 更新最大化按钮位置的函数
        const updateMaximizeButtonPosition = () => {
            if (!maximizeContainer || !fieldListSection) {
                return
            }

            const isFieldListVisible = !fieldListSection.classList.contains('pe-field-list-hidden')
            const fieldListPosition = config.fieldListPosition || 'right'
            const togglePos = config.fieldListTogglePosition || { top: 8, right: 20 }

            // 默认底部偏移量
            maximizeContainer.style.bottom = '12px'

            if (isFieldListVisible) {
                // 字段列表显示时，按钮在字段列表右下角
                if (fieldListPosition === 'right') {
                    // 右侧布局：计算字段列表右侧到容器右侧的距离
                    const containerRect = containerEl.getBoundingClientRect()
                    const fieldListRect = fieldListSection.getBoundingClientRect()
                    const distanceToRight = containerRect.right - fieldListRect.right
                    maximizeContainer.style.right = `${Math.max(togglePos.right, distanceToRight)}px`
                } else {
                    // 左侧或底部布局：按钮在编辑器右下角
                    maximizeContainer.style.right = `${togglePos.right}px`
                }
            } else {
                // 字段列表隐藏时，按钮在编辑器右下角
                maximizeContainer.style.right = `${togglePos.right}px`
            }
        }

        // 初始位置
        updateMaximizeButtonPosition()

        // 监听窗口大小变化
        window.addEventListener('resize', updateMaximizeButtonPosition)

        // 监听过渡动画结束事件来更新位置
        fieldListSection.addEventListener('transitionend', (e) => {
            if (e.propertyName === 'width' || e.propertyName === 'opacity') {
                updateMaximizeButtonPosition()
            }
        })

        // 记录最大化前的样式
        const originalStyles = {
            containerWidth: '',
            containerHeight: '',
            containerPosition: '',
            containerTop: '',
            containerLeft: '',
            containerRight: '',
            containerBottom: '',
            containerZIndex: '',
            containerBorder: '',
            containerBorderRadius: '',
            fieldListSectionWidth: '',
            fieldListSectionMinWidth: '',
            fieldListSectionMaxWidth: '',
            fieldListWasHidden: false  // 记录字段列表在最大化前的隐藏状态
        }

        maximizeButton.addEventListener('click', (e) => {
            // 阻止事件冒泡和默认行为，避免触发父容器的事件
            e.stopPropagation()
            e.preventDefault()
            isMaximized = !isMaximized

            if (isMaximized) {
                // 最大化
                originalStyles.containerWidth = containerEl.style.width
                originalStyles.containerHeight = containerEl.style.height
                originalStyles.containerPosition = containerEl.style.position
                originalStyles.containerTop = containerEl.style.top
                originalStyles.containerLeft = containerEl.style.left
                originalStyles.containerRight = containerEl.style.right
                originalStyles.containerBottom = containerEl.style.bottom
                originalStyles.containerZIndex = containerEl.style.zIndex
                originalStyles.containerBorder = containerEl.style.border
                originalStyles.containerBorderRadius = containerEl.style.borderRadius

                // 检测是否在弹窗内
                const layerInfo = findParentLayer()
                
                if (layerInfo && layerInfo.layerWrap) {
                    // 在弹窗内，最大化到弹窗内容区域
                    const layerContent = layerInfo.element
                    const layerRect = layerContent.getBoundingClientRect()
                    
                    // 如果弹窗已经最大化，则编辑器也全屏
                    if (layerInfo.isMaximized) {
                        containerEl.style.width = '100vw'
                        containerEl.style.height = '100vh'
                        containerEl.style.position = 'fixed'
                        containerEl.style.top = '0'
                        containerEl.style.left = '0'
                        containerEl.style.zIndex = '9999'
                    } else {
                        // 弹窗未最大化，编辑器最大化到弹窗内容区
                        containerEl.style.width = layerRect.width + 'px'
                        containerEl.style.height = layerRect.height + 'px'
                        containerEl.style.position = 'absolute'
                        containerEl.style.top = '0'
                        containerEl.style.left = '0'
                        containerEl.style.right = 'auto'
                        containerEl.style.bottom = 'auto'
                        containerEl.style.zIndex = '9999'
                    }
                    containerEl.style.border = 'none'
                    containerEl.style.borderRadius = '0'
                    
                    // 隐藏弹窗中的其他表单项
                    const editorFormItem = containerEl.closest('.layui-form-item')
                    toggleOtherFormItems(true, layerInfo.element, editorFormItem)
                    
                    // 保存 layerContent 和 editorFormItem 用于还原
                    originalStyles.layerContent = layerInfo.element
                    originalStyles.editorFormItem = editorFormItem
                    
                    // 记录在弹窗内以及弹窗信息，用于还原
                    originalStyles.inLayer = true
                    originalStyles.layerWrap = layerInfo.layerWrap
                    originalStyles.isLayerMaximized = layerInfo.isMaximized
                } else {
                    // 不在弹窗内，全屏
                    containerEl.style.width = '100vw'
                    containerEl.style.height = '100vh'
                    containerEl.style.position = 'fixed'
                    containerEl.style.top = '0'
                    containerEl.style.left = '0'
                    containerEl.style.zIndex = '9999'
                    containerEl.style.border = 'none'
                    containerEl.style.borderRadius = '0'
                    
                    originalStyles.inLayer = false
                }

                // 如果字段列表是侧边栏，扩大其宽度（仅当字段列表未被隐藏时）
                if (config.fieldListPosition === 'right' || config.fieldListPosition === 'left') {
                    // 记录字段列表在最大化前的隐藏状态
                    originalStyles.fieldListWasHidden = fieldListSection.classList.contains('pe-field-list-hidden')

                    if (!originalStyles.fieldListWasHidden) {
                        const currentWidth = fieldListSection.offsetWidth
                        const computedWidth = window.getComputedStyle(fieldListSection).width
                        originalStyles.fieldListSectionWidth = fieldListSection.style.width
                        originalStyles.fieldListSectionMinWidth = fieldListSection.style.minWidth
                        originalStyles.fieldListSectionMaxWidth = fieldListSection.style.maxWidth

                        fieldListSection.style.width = '240px'
                        fieldListSection.style.minWidth = '240px'
                        fieldListSection.style.maxWidth = '240px'
                    } else {
                        // 字段列表已隐藏，记录默认宽度以便还原
                        originalStyles.fieldListSectionWidth = ''
                        originalStyles.fieldListSectionMinWidth = ''
                        originalStyles.fieldListSectionMaxWidth = ''
                    }
                }

                // 更新按钮状态
                maximizeButton.classList.add('pe-maximize-toggle-maximized')
                maximizeButton.title = '还原'
                
                // 如果在弹窗内，监听弹窗的最大化/还原事件
                if (layerInfo && layerInfo.layerWrap && !layerInfo.isMaximized) {
                    const layerWrap = layerInfo.layerWrap
                    const layerContent = layerInfo.element
                    
                    const layerMaximizeHandler = () => {
                        // 弹窗最大化状态变化，同步编辑器
                        const isNowMaximized = layerWrap.classList.contains('layui-layer-maximized')
                        const layerRect = layerContent.getBoundingClientRect()
                        
                        if (isNowMaximized) {
                            // 弹窗被最大化，编辑器也全屏
                            containerEl.style.width = '100vw'
                            containerEl.style.height = '100vh'
                            containerEl.style.position = 'fixed'
                            containerEl.style.top = '0'
                            containerEl.style.left = '0'
                            containerEl.style.right = 'auto'
                            containerEl.style.bottom = 'auto'
                        } else {
                            // 弹窗被还原，编辑器回到弹窗内容区大小
                            containerEl.style.width = layerRect.width + 'px'
                            containerEl.style.height = layerRect.height + 'px'
                            containerEl.style.position = 'absolute'
                            containerEl.style.top = '0'
                            containerEl.style.left = '0'
                            containerEl.style.right = 'auto'
                            containerEl.style.bottom = 'auto'
                        }
                        setTimeout(updateMaximizeButtonPosition, 100)
                    }
                    
                    // 使用 MutationObserver 监听弹窗最大化状态变化
                    const observer = new MutationObserver((mutations) => {
                        mutations.forEach((mutation) => {
                            if (mutation.type === 'attributes' && mutation.attributeName === 'class') {
                                layerMaximizeHandler()
                            }
                        })
                    })
                    
                    observer.observe(layerWrap, { attributes: true, attributeFilter: ['class'] })
                    
                    // 监听弹窗内容区域大小变化
                    const resizeObserver = new ResizeObserver((entries) => {
                        if (!isMaximized) return
                        const isNowMaximized = layerWrap.classList.contains('layui-layer-maximized')
                        if (!isNowMaximized && isMaximized) {
                            // 弹窗未最大化，编辑器保持最大化到弹窗内容区
                            const layerRect = layerContent.getBoundingClientRect()
                            containerEl.style.width = layerRect.width + 'px'
                            containerEl.style.height = layerRect.height + 'px'
                        }
                    })
                    resizeObserver.observe(layerContent)
                    originalStyles.layerResizeObserver = resizeObserver
                    
                    // 保存 observer 以便在还原时移除
                    originalStyles.layerObserver = observer
                }
            } else {
                // 还原
                // 如果在弹窗内，先恢复其他表单项
                if (originalStyles.inLayer && originalStyles.layerContent) {
                    toggleOtherFormItems(false, originalStyles.layerContent, originalStyles.editorFormItem)
                }
                
                // 如果有监听弹窗变化的 observer，先移除
                if (originalStyles.layerObserver) {
                    originalStyles.layerObserver.disconnect()
                    originalStyles.layerObserver = null
                }
                if (originalStyles.layerResizeObserver) {
                    originalStyles.layerResizeObserver.disconnect()
                    originalStyles.layerResizeObserver = null
                }
                
                containerEl.style.width = originalStyles.containerWidth
                containerEl.style.height = originalStyles.containerHeight
                containerEl.style.position = originalStyles.containerPosition
                containerEl.style.top = originalStyles.containerTop
                containerEl.style.left = originalStyles.containerLeft
                containerEl.style.right = originalStyles.containerRight
                containerEl.style.bottom = originalStyles.containerBottom
                containerEl.style.zIndex = originalStyles.containerZIndex
                containerEl.style.border = originalStyles.containerBorder
                containerEl.style.borderRadius = originalStyles.containerBorderRadius

                // 还原字段列表宽度
                if (config.fieldListPosition === 'right' || config.fieldListPosition === 'left') {
                    // 如果最大化前字段列表是隐藏的，则保持隐藏状态
                    if (originalStyles.fieldListWasHidden) {
                        fieldListSection.style.width = '0'
                        fieldListSection.style.minWidth = '0'
                        fieldListSection.style.maxWidth = '0'
                        fieldListSection.style.flex = '0 0 0'
                        if (!fieldListSection.classList.contains('pe-field-list-hidden')) {
                            fieldListSection.classList.add('pe-field-list-hidden')
                        }
                    } else {
                        // 恢复原始宽度
                        fieldListSection.style.width = originalStyles.fieldListSectionWidth
                        fieldListSection.style.minWidth = originalStyles.fieldListSectionMinWidth
                        fieldListSection.style.maxWidth = originalStyles.fieldListSectionMaxWidth
                        // 清除在隐藏时设置的内联样式
                        if (!fieldListSection.classList.contains('pe-field-list-hidden')) {
                            fieldListSection.style.flex = ''
                        }
                    }
                }

                // 更新按钮状态
                maximizeButton.classList.remove('pe-maximize-toggle-maximized')
                maximizeButton.title = '最大化'
            }

            // 更新按钮位置
            setTimeout(updateMaximizeButtonPosition, 50)
        })
    }

    const instance = {
        editor: {
            getContent: () => editor.getContent(),
            setContent: (content) => editor.setContent(content),
            jumpToVariable: (name) => editor.jumpToVariable(name),
            getFields: () => editor.getFields(),
            destroy: () => editor.destroy(),
            autocomplete: editor.autocomplete  // 暴露 autocomplete 实例，用于更新关键词数据
        },
        // 重置字段列表，用于加载新内容后重新解析变量
        resetFieldList: () => resetFieldList(),
        fieldList: fieldList ? {
            setFields: (fields) => fieldList.setFields(fields),
            setCurrentField: (name) => fieldList.setCurrentField(name),
            destroy: () => fieldList.destroy(),
            // 切换显示/隐藏
            toggle: () => {
                if (fieldListSection) {
                    const isHiding = !fieldListSection.classList.contains('pe-field-list-hidden')
                    const isVerticalLayout = config.fieldListPosition === 'bottom'

                    if (isHiding) {
                        if (isVerticalLayout) {
                            const currentHeight = fieldListSection.offsetHeight
                            fieldListSection.style.height = currentHeight + 'px'
                        } else {
                            const currentWidth = fieldListSection.offsetWidth
                            fieldListSection.style.width = currentWidth + 'px'
                        }
                        requestAnimationFrame(() => {
                            fieldListSection.classList.add('pe-field-list-hidden')
                            if (updateToggleButtonPosition) updateToggleButtonPosition()
                        })
                        setTimeout(() => {
                            if (isVerticalLayout) {
                                fieldListSection.style.height = '0'
                            } else {
                                fieldListSection.style.width = '0'
                            }
                            // 确保内联 min-width 和 max-width 也能被覆盖
                            fieldListSection.style.minWidth = '0'
                            fieldListSection.style.maxWidth = '0'
                            fieldListSection.style.flex = '0 0 0'
                            if (updateToggleButtonPosition) updateToggleButtonPosition()
                        }, config.fieldListAnimationDuration || 300)
                    } else {
                        fieldListSection.classList.remove('pe-field-list-hidden')
                        if (updateToggleButtonPosition) updateToggleButtonPosition()
                    }

                    setTimeout(() => {
                        if (toggleButton) {
                            const isHidden = fieldListSection.classList.contains('pe-field-list-hidden')
                            toggleButton.classList.toggle('pe-field-list-toggle-hidden', isHidden)
                            toggleButton.title = isHidden ? '显示字段面板' : '隐藏字段面板'
                        }
                    }, 50)

                    return !isHiding
                }
                return false
            },
            // 显示
            show: () => {
                if (fieldListSection) {
                    fieldListSection.classList.remove('pe-field-list-hidden')
                    // 清除隐藏时设置的 flex 属性，恢复 Flex 布局
                    // 检查当前内联宽度
                    const inlineWidth = fieldListSection.style.width

                    if (!inlineWidth || inlineWidth === '240px') {
                        // 如果没有内联宽度或是 240px，保持 240px 设置
                        fieldListSection.style.width = '240px'
                        fieldListSection.style.minWidth = '240px'
                        fieldListSection.style.maxWidth = '240px'
                    } else {
                        // 否则清除内联样式，使用 CSS 默认值
                        fieldListSection.style.minWidth = ''
                        fieldListSection.style.maxWidth = ''
                    }
                    fieldListSection.style.flex = ''
                    if (toggleButton) {
                        toggleButton.classList.remove('pe-field-list-toggle-hidden')
                        toggleButton.title = '隐藏字段面板'
                    }
                    if (updateToggleButtonPosition) updateToggleButtonPosition()
                }
            },
            // 隐藏
            hide: () => {
                if (fieldListSection) {
                    const isVerticalLayout = config.fieldListPosition === 'bottom'

                    if (isVerticalLayout) {
                        const currentHeight = fieldListSection.offsetHeight
                        fieldListSection.style.height = currentHeight + 'px'
                    } else {
                        const currentWidth = fieldListSection.offsetWidth
                        fieldListSection.style.width = currentWidth + 'px'
                    }

                    requestAnimationFrame(() => {
                        fieldListSection.classList.add('pe-field-list-hidden')
                    })

                    setTimeout(() => {
                        if (isVerticalLayout) {
                            fieldListSection.style.height = '0'
                        } else {
                            fieldListSection.style.width = '0'
                        }
                        // 确保内联 min-width 和 max-width 也能被覆盖
                        fieldListSection.style.minWidth = '0'
                        fieldListSection.style.maxWidth = '0'
                        fieldListSection.style.flex = '0 0 0'
                        if (updateToggleButtonPosition) updateToggleButtonPosition()
                    }, config.fieldListAnimationDuration || 300)

                    if (toggleButton) {
                        toggleButton.classList.add('pe-field-list-toggle-hidden')
                        toggleButton.title = '显示字段面板'
                    }
                }
            },
            // 获取显示状态
            isVisible: () => {
                return fieldListSection ? !fieldListSection.classList.contains('pe-field-list-hidden') : false
            }
        } : null,
        maximize: {
            // 最大化
            maximize: () => {
                if (maximizeButton) {
                    if (!isMaximized) {
                        maximizeButton.click()
                    }
                }
            },
            // 还原
            restore: () => {
                if (maximizeButton) {
                    if (isMaximized) {
                        maximizeButton.click()
                    }
                }
            },
            // 切换
            toggle: () => {
                if (maximizeButton) {
                    maximizeButton.click()
                }
            },
            // 获取状态
            isMaximized: () => {
                return isMaximized
            }
        },
        destroy: () => {
            editor.destroy()
            if (fieldList) {
                fieldList.destroy()
            }
            containerEl.innerHTML = ''
            containerEl.classList.remove('pe-container', 'pe-layout-horizontal', 'pe-layout-vertical')
        }
    }

    return instance
}

export { Editor } from './editor/editor.js'
export { FieldList } from './ui/field-list.js'
export { parse, extractFields, getVariablePositions } from './core/tokenizer.js'
