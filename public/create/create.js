document.addEventListener('DOMContentLoaded', async () => {
  const params = new URLSearchParams(window.location.search)
  const novelId = params.get('id')

  const treeSearchInput = document.getElementById('tree-search-input')
  const dataContent = document.getElementById('data-content')
  const addChapterBtn = document.getElementById('add-chapter-btn')

  const previewChapterName = document.getElementById('preview-chapter-name')
  const pvBgLayer = document.getElementById('pv-bg-layer')
  const titlePagePreview = document.getElementById('preview-title-page')
  const tpGenre = document.getElementById('tp-genre')
  const tpTitle = document.getElementById('tp-title')
  const tpSubtitle = document.getElementById('tp-subtitle')
  const tpAuthor = document.getElementById('tp-author')
  const tpStartBtn = document.getElementById('tp-start-btn')

  const previewFixedHeader = document.getElementById('preview-fixed-header')
  const pvChapterTrigger = document.getElementById('pv-chapter-trigger')
  const pvNovelTitle = document.getElementById('pv-novel-title')
  const pvEpTitle = document.getElementById('pv-ep-title')
  const pvChapterDropdown = document.getElementById('pv-chapter-dropdown')
  const pvMenuBtn = document.getElementById('pv-menu-btn')
  const pvSidebarMenu = document.getElementById('pv-sidebar-menu')
  const pvProfilesToggle = document.getElementById('pv-profiles-toggle')
  const pvProfileList = document.getElementById('pv-profile-list')
  const chatStream = document.getElementById('chat-preview-stream')

  const pvCutinOverlay = document.getElementById('preview-cutin-overlay')
  const pvCutinBgMark = document.getElementById('cutin-bg-mark')
  const pvCutinAvatar = document.getElementById('cutin-avatar-slot')
  const pvCutinTitleTag = document.getElementById('cutin-title-tag')
  const pvCutinName = document.getElementById('cutin-name')
  const pvCutinAlias = document.getElementById('cutin-alias')
  const pvCutinProfile = document.getElementById('cutin-profile-grid')
  const pvCutinSections = document.getElementById('cutin-custom-sections')

  const pvIllustOverlay = document.getElementById('preview-illust-overlay')
  const pvIllustImg = document.getElementById('preview-illust-img')
  const pvIllustCaption = document.getElementById('preview-illust-caption')

  const pvAvatarZoomModal = document.getElementById('pv-avatar-zoom-modal')
  const pvAvatarZoomCircle = document.getElementById('pv-avatar-zoom-circle')

  const chapterEditHeader = document.getElementById('chapter-edit-header')
  const chapterNumberBadge = document.getElementById('chapter-number-badge')
  const inputChapterTitle = document.getElementById('input-chapter-title')
  const undoBtn = document.getElementById('undo-btn')
  const redoBtn = document.getElementById('redo-btn')
  const moveChapterBtn = document.getElementById('move-chapter-btn')
  const moveChapterPopover = document.getElementById('move-chapter-popover')
  const selectMoveTarget = document.getElementById('select-move-target')
  const cancelMoveChapterBtn = document.getElementById('cancel-move-chapter-btn')
  const confirmMoveChapterBtn = document.getElementById('confirm-move-chapter-btn')
  const selectMoveNovel = document.getElementById('select-move-novel')
  const moveChapterToNovelBtn = document.getElementById('move-chapter-to-novel-btn')
  const deleteChapterBtn = document.getElementById('delete-chapter-btn')

  const titleScreenEditor = document.getElementById('title-screen-editor')
  const titleMetaSummary = document.getElementById('title-meta-summary')
  const editTitleHomeBtn = document.getElementById('edit-title-home-btn')
  const goFirstChapterBtn = document.getElementById('go-first-chapter-btn')

  const chapterEditorBody = document.getElementById('chapter-editor-body')
  const branchBreadcrumbBar = document.getElementById('branch-breadcrumb-bar')
  const branchBackBtn = document.getElementById('branch-back-btn')
  const branchBreadcrumbTrail = document.getElementById('branch-breadcrumb-trail')
  const branchMergeFlagSelect = document.getElementById('branch-merge-flag-select')

  const modeToggleRow = document.querySelector('.mode-toggle-row')
  const cutinCharSelect = document.getElementById('select-cutin-char')
  const insertCutinBtn = document.getElementById('insert-cutin-btn')
  const insertDividerBtn = document.getElementById('insert-divider-btn')
  const insertBranchBtn = document.getElementById('insert-branch-btn')

  const openFlagPopoverBtn = document.getElementById('open-flag-popover-btn')
  const flagPopover = document.getElementById('flag-popover')
  const flagChoiceList = document.getElementById('flag-choice-list')
  const inputNewFlagName = document.getElementById('input-new-flag-name')
  const insertNewFlagBtn = document.getElementById('insert-new-flag-btn')
  const cancelFlagBtn = document.getElementById('cancel-flag-btn')

  const openBgPopoverBtn = document.getElementById('open-bg-popover-btn')
  const bgPopover = document.getElementById('bg-popover')
  const bgPreviewBox = document.getElementById('bg-preview-box')
  const bgFileInput = document.getElementById('bg-file-input')
  const selectBgFileBtn = document.getElementById('select-bg-file-btn')
  const selectBgScope = document.getElementById('select-bg-scope')
  const inputBgOpacity = document.getElementById('input-bg-opacity')
  const bgOpacityVal = document.getElementById('bg-opacity-val')
  const cancelBgBtn = document.getElementById('cancel-bg-btn')
  const insertBgClearBtn = document.getElementById('insert-bg-clear-btn')
  const insertBgBtn = document.getElementById('insert-bg-btn')

  const openIllustPopoverBtn = document.getElementById('open-illust-popover-btn')
  const illustPopover = document.getElementById('illust-popover')
  const illustPreviewBox = document.getElementById('illust-preview-box')
  const illustFileInput = document.getElementById('illust-file-input')
  const selectIllustFileBtn = document.getElementById('select-illust-file-btn')
  const inputIllustTitle = document.getElementById('input-illust-title')
  const selectIllustTrigger = document.getElementById('select-illust-trigger')
  const cancelIllustBtn = document.getElementById('cancel-illust-btn')
  const insertIllustBtn = document.getElementById('insert-illust-btn')

  const speakerSelectBlock = document.getElementById('speaker-select-block')
  const prefabNumberBox = document.getElementById('prefab-number-box')
  const prefabNumMinus = document.getElementById('prefab-num-minus')
  const inputPrefabNum = document.getElementById('input-prefab-num')
  const prefabNumPlus = document.getElementById('prefab-num-plus')
  const toggleAllCharsBtn = document.getElementById('toggle-all-chars-btn')
  const speakerList = document.getElementById('speaker-list')
  const allCharsDrawer = document.getElementById('all-chars-drawer')
  const charDrawerSearch = document.getElementById('char-drawer-search')
  const allCharsGrid = document.getElementById('all-chars-grid')

  const novelContent = document.getElementById('novel-content')
  const composerDot = document.getElementById('composer-dot')
  const composerSpeakerLabel = document.getElementById('composer-speaker-label')
  const composerModeLabel = document.getElementById('composer-mode-label')
  const helperBtns = document.querySelectorAll('.helper-btn[data-insert]')
  const insertRubyBtn = document.getElementById('insert-ruby-btn')
  const rubyPopover = document.getElementById('ruby-popover')
  const rubyBaseInput = document.getElementById('ruby-base-input')
  const rubyReadingInput = document.getElementById('ruby-reading-input')
  const rubyColorSlider = document.getElementById('ruby-color-slider')
  const rubyColorPreview = document.getElementById('ruby-color-preview')
  const rubyNormalColorBtn = document.getElementById('ruby-normal-color-btn')
  const rubyCharColorOptions = document.getElementById('ruby-char-color-options')
  const cancelRubyBtn = document.getElementById('cancel-ruby-btn')
  const applyRubyBtn = document.getElementById('apply-ruby-btn')
  const rubyHelperWrap = document.getElementById('ruby-helper-wrap')

  const openColorPopoverBtn = document.getElementById('open-color-popover-btn')
  const colorPopover = document.getElementById('color-popover')
  const charColorChips = document.getElementById('char-color-chips')
  const customTextColorInput = document.getElementById('custom-text-color-input')
  const customTextColorPreview = document.getElementById('custom-text-color-preview')
  const applyCustomColorBtn = document.getElementById('apply-custom-color-btn')
  const applyNormalTextColorBtn = document.getElementById(
    'apply-normal-text-color-btn'
  )
  const closeColorPopoverBtn = document.getElementById('close-color-popover-btn')

  const openChangePopoverBtn = document.getElementById('open-change-popover-btn')
  const changePopover = document.getElementById('change-popover')
  const changeBeforeInput = document.getElementById('change-before-input')
  const changeAfterInput = document.getElementById('change-after-input')
  const changeColorInput = document.getElementById('change-color-input')
  const changeColorResetBtn = document.getElementById('change-color-reset-btn')
  const changeTimingOptions = document.querySelectorAll(
    'input[name="change-timing"]'
  )
  const changeFlagFields = document.getElementById('change-flag-fields')
  const changeFlagNameInput = document.getElementById('change-flag-name-input')
  const existingFlagNamesList = document.getElementById('existing-flag-names')
  const changeCutinFields = document.getElementById('change-cutin-fields')
  const changeCutinCharSelect = document.getElementById('change-cutin-char-select')
  const cancelChangeBtn = document.getElementById('cancel-change-btn')
  const applyChangeBtn = document.getElementById('apply-change-btn')

  const composerLivePreview = document.getElementById('composer-live-preview')
  const scriptInput = document.getElementById('script-input')
  const sendScriptBtn = document.getElementById('send-script-btn')

  const DEFAULT_TEXT_COLOR = '#f1f5f9'

  let changeSelectionStart = 0
  let changeSelectionEnd = 0
  let rubySelectionStart = 0
  let rubySelectionEnd = 0
  let rubySelectedColor = null

  function ensurePreviewViewerFeatures () {
    let homeBtn = document.getElementById('pv-back-title-btn')
    if (!homeBtn && previewFixedHeader) {
      homeBtn = document.createElement('button')
      homeBtn.type = 'button'
      homeBtn.id = 'pv-back-title-btn'
      homeBtn.className = 'viewer-home-link'
      homeBtn.textContent = 'タイトルへ'
      previewFixedHeader.insertBefore(homeBtn, previewFixedHeader.firstChild)
    }

    let autoBtn = document.getElementById('pv-auto-btn')
    if (!autoBtn && previewFixedHeader) {
      autoBtn = document.createElement('button')
      autoBtn.type = 'button'
      autoBtn.id = 'pv-auto-btn'
      autoBtn.className = 'pv-auto-btn'
      autoBtn.title = 'オート再生'
      autoBtn.textContent = '▶ オート'
      previewFixedHeader.insertBefore(autoBtn, pvMenuBtn || null)
    }

    if (pvSidebarMenu && !document.getElementById('pv-autoplay-toggle')) {
      const autoToggle = document.createElement('div')
      autoToggle.id = 'pv-autoplay-toggle'
      autoToggle.className = 'pv-menu-toggle expanded'
      autoToggle.innerHTML =
        '<span>オート再生設定</span><span class="ui-arrow">▶</span>'

      const autoBody = document.createElement('div')
      autoBody.className = 'pv-menu-list pv-menu-section-body'
      autoBody.innerHTML = `
                <div class="pv-setting-item">
                    <span class="pv-setting-label">表示モード</span>
                    <div class="pv-setting-mode-row">
                        <button type="button" class="pv-mode-chip is-active" data-pv-display-mode="typing">1文字ずつ</button>
                        <button type="button" class="pv-mode-chip" data-pv-display-mode="instant">一気に出す</button>
                    </div>
                </div>
                <div class="pv-setting-item" id="pv-char-speed-group">
                    <span class="pv-setting-label">文字送り速度</span>
                    <div class="pv-setting-row">
                        <input type="range" id="pv-char-speed-range" min="10" max="100" step="5" value="35">
                        <span class="pv-setting-val" id="pv-char-speed-val">35ms</span>
                    </div>
                </div>
                <div class="pv-setting-item">
                    <span class="pv-setting-label">行間の待ち時間</span>
                    <div class="pv-setting-row">
                        <input type="range" id="pv-line-delay-range" min="200" max="4000" step="100" value="1200">
                        <span class="pv-setting-val" id="pv-line-delay-val">1.2秒</span>
                    </div>
                </div>
                <button type="button" id="pv-restart-auto-btn" class="pv-menu-action-btn">最初からオート再生</button>
                <button type="button" id="pv-reset-unlock-btn" class="pv-menu-action-btn subtle">ロック状態をリセット</button>
            `

      const cpToggle = document.createElement('div')
      cpToggle.id = 'pv-checkpoint-toggle'
      cpToggle.className = 'pv-menu-toggle expanded'
      cpToggle.innerHTML =
        '<span>チェックポイント</span><span class="ui-arrow">▶</span>'

      const cpBody = document.createElement('div')
      cpBody.className = 'pv-menu-list pv-menu-section-body'
      cpBody.innerHTML = `
                <button type="button" id="pv-save-checkpoint-btn" class="pv-menu-action-btn">＋ 現在位置を保存</button>
                <div id="pv-checkpoint-list" class="pv-checkpoint-list custom-scroll"></div>
            `

      pvSidebarMenu.append(autoToggle, autoBody, cpToggle, cpBody)
    }

    return {
      pvBackTitleBtn: document.getElementById('pv-back-title-btn'),
      pvAutoBtn: document.getElementById('pv-auto-btn'),
      pvAutoplayToggle: document.getElementById('pv-autoplay-toggle'),
      pvDisplayModeBtns: document.querySelectorAll('[data-pv-display-mode]'),
      pvCharSpeedGroup: document.getElementById('pv-char-speed-group'),
      pvCharSpeedRange: document.getElementById('pv-char-speed-range'),
      pvCharSpeedVal: document.getElementById('pv-char-speed-val'),
      pvLineDelayRange: document.getElementById('pv-line-delay-range'),
      pvLineDelayVal: document.getElementById('pv-line-delay-val'),
      pvRestartAutoBtn: document.getElementById('pv-restart-auto-btn'),
      pvResetUnlockBtn: document.getElementById('pv-reset-unlock-btn'),
      pvCheckpointToggle: document.getElementById('pv-checkpoint-toggle'),
      pvSaveCheckpointBtn: document.getElementById('pv-save-checkpoint-btn'),
      pvCheckpointList: document.getElementById('pv-checkpoint-list')
    }
  }

  const pvExt = ensurePreviewViewerFeatures()

  let novel = { title: '無題の作品', subtitle: '', author: '', genre: 'NOVEL' }
  let characters = []
  let chapters = []
  let activeView = 'chapter'
  let activeChapterId = null
  let selectedItemId = null
  let currentMode = 'speech'
  let selectedCharId = null
  let pinnedCharIds = new Set()
  let collapsedChapterIds = new Set()
  let branchStack = []
  let previewBranchSelections = {}
  let draftBgImage = ''
  let draftIllustImage = ''
  let saveTimer = null
  let saveInFlight = Promise.resolve(true)
  let draggedItemId = null
  let draggedChapterId = null
  let draggedRouteInfo = null
  let copiedItemData = null
  let selectedItemIds = new Set()
  let lastClickedItemId = null
  let autoShownIllustIds = new Set()

  let unlockedCharIds = new Set()
  let triggeredFlagIds = new Set()
  let checkpoints = []

  const PV_SETTINGS_KEY = 'novel_pv_autoplay_settings'
  let pvSettings = {
    displayMode: 'typing',
    charSpeed: 35,
    lineDelay: 1200
  }

  let autoState = {
    isPlaying: false,
    pausedByOverlay: false,
    stepIndex: 0,
    steps: [],
    timerId: null
  }

  let undoStack = []
  let redoStack = []

  function notifyToast (text) {
    if (
      window.AppShortcuts &&
      typeof window.AppShortcuts.toast === 'function'
    ) {
      window.AppShortcuts.toast(text)
    }
  }

  function isGlobalModalOpen () {
    const helpModal = document.getElementById('app-shortcut-help-modal')
    if (helpModal && helpModal.style.display !== 'none') return true
    const qsModal = document.getElementById('app-quick-switch-modal')
    if (qsModal && qsModal.style.display !== 'none') return true
    const frModal = document.getElementById('create-find-replace-modal')
    if (frModal && frModal.style.display !== 'none') return true
    return false
  }

  function getDigitFromEvent (e) {
    if (/^[0-9]$/.test(e.key)) return e.key
    if (e.code && e.code.startsWith('Digit') && e.code.length === 6) {
      return e.code.slice(5)
    }
    if (
      e.code &&
      e.code.startsWith('Numpad') &&
      e.code.length === 7 &&
      /^[0-9]$/.test(e.code.slice(6))
    ) {
      return e.code.slice(6)
    }
    return null
  }

  function pushHistory () {
    undoStack.push(JSON.stringify(chapters))
    if (undoStack.length > 40) undoStack.shift()
    redoStack = []
    updateHistoryButtons()
  }

  function updateHistoryButtons () {
    if (undoBtn) undoBtn.disabled = undoStack.length === 0
    if (redoBtn) redoBtn.disabled = redoStack.length === 0
  }

  function getPinnedStorageKey () {
    return `novel_pinned_chars_${novelId || 'default'}`
  }

  function loadPinnedChars () {
    try {
      const raw = localStorage.getItem(getPinnedStorageKey())
      if (raw) {
        const arr = JSON.parse(raw)
        if (Array.isArray(arr)) {
          pinnedCharIds = new Set(arr.map(String))
          return
        }
      }
    } catch (e) {}
    pinnedCharIds = new Set(characters.slice(0, 5).map(c => String(c.id)))
  }

  function savePinnedChars () {
    try {
      localStorage.setItem(
        getPinnedStorageKey(),
        JSON.stringify([...pinnedCharIds])
      )
    } catch (e) {}
  }

  function getOrderStorageKey () {
    return `novel_char_order_${novelId || 'default'}`
  }

  function applySavedCharacterOrder (list) {
    try {
      const raw = localStorage.getItem(getOrderStorageKey())
      if (!raw) return list
      const orderIds = JSON.parse(raw)
      if (!Array.isArray(orderIds) || orderIds.length === 0) return list
      const orderMap = new Map(orderIds.map((id, idx) => [String(id), idx]))
      return [...list].sort((a, b) => {
        const ia = orderMap.has(String(a.id))
          ? orderMap.get(String(a.id))
          : Number.MAX_SAFE_INTEGER
        const ib = orderMap.has(String(b.id))
          ? orderMap.get(String(b.id))
          : Number.MAX_SAFE_INTEGER
        return ia - ib
      })
    } catch (e) {
      return list
    }
  }

  function loadPvSettings () {
    try {
      const raw = localStorage.getItem(PV_SETTINGS_KEY)
      if (raw) {
        const parsed = JSON.parse(raw)
        if (
          parsed.displayMode === 'typing' ||
          parsed.displayMode === 'instant'
        ) {
          pvSettings.displayMode = parsed.displayMode
        }
        if (typeof parsed.charSpeed === 'number') {
          pvSettings.charSpeed = Math.min(100, Math.max(10, parsed.charSpeed))
        }
        if (typeof parsed.lineDelay === 'number') {
          pvSettings.lineDelay = Math.min(4000, Math.max(200, parsed.lineDelay))
        }
      }
    } catch (e) {}
    syncPvSettingsUI()
  }

  function savePvSettings () {
    try {
      localStorage.setItem(PV_SETTINGS_KEY, JSON.stringify(pvSettings))
    } catch (e) {}
  }

  function syncPvSettingsUI () {
    pvExt.pvDisplayModeBtns.forEach(btn => {
      btn.classList.toggle(
        'is-active',
        btn.dataset.pvDisplayMode === pvSettings.displayMode
      )
    })
    if (pvExt.pvCharSpeedRange)
      pvExt.pvCharSpeedRange.value = String(pvSettings.charSpeed)
    if (pvExt.pvCharSpeedVal)
      pvExt.pvCharSpeedVal.textContent = `${pvSettings.charSpeed}ms`
    if (pvExt.pvLineDelayRange)
      pvExt.pvLineDelayRange.value = String(pvSettings.lineDelay)
    if (pvExt.pvLineDelayVal)
      pvExt.pvLineDelayVal.textContent = `${(
        pvSettings.lineDelay / 1000
      ).toFixed(1)}秒`
    if (pvExt.pvCharSpeedGroup) {
      pvExt.pvCharSpeedGroup.style.opacity =
        pvSettings.displayMode === 'typing' ? '1' : '0.45'
      pvExt.pvCharSpeedGroup.style.pointerEvents =
        pvSettings.displayMode === 'typing' ? 'auto' : 'none'
    }
  }

  function getCheckpointStorageKey () {
    return `novel_pv_checkpoints_${novelId || 'default'}`
  }

  function loadCheckpoints () {
    try {
      const raw = localStorage.getItem(getCheckpointStorageKey())
      checkpoints = raw ? JSON.parse(raw) : []
      if (!Array.isArray(checkpoints)) checkpoints = []
    } catch (e) {
      checkpoints = []
    }
    renderCheckpoints()
  }

  function saveCheckpoints () {
    try {
      localStorage.setItem(
        getCheckpointStorageKey(),
        JSON.stringify(checkpoints)
      )
    } catch (e) {}
  }

  function findItemRecursive (items, itemId) {
    if (!Array.isArray(items)) return null
    for (const it of items) {
      if (String(it.id) === String(itemId)) return it
      if (it.type === 'branch' && Array.isArray(it.routes)) {
        for (const r of it.routes) {
          const hit = findItemRecursive(r.items, itemId)
          if (hit) return hit
        }
      }
    }
    return null
  }

  function getVisibleAnchorInPreview () {
    const ch = getActiveChapter()
    if (!ch || !chatStream) return { itemId: null, snippet: '' }
    const streamRect = chatStream.getBoundingClientRect()
    const itemEls = chatStream.querySelectorAll('[data-pv-item-id]')
    for (const el of itemEls) {
      const rect = el.getBoundingClientRect()
      if (rect.bottom >= streamRect.top + 8) {
        const itemId = el.dataset.pvItemId
        const found = findItemRecursive(ch.items, itemId)
        const rawText = found
          ? found.text ||
            found.illust_title ||
            found.flag_name ||
            found.title ||
            ''
          : ''
        return {
          itemId,
          snippet: rawText.replace(/\n/g, ' ').slice(0, 18)
        }
      }
    }
    return { itemId: null, snippet: '' }
  }

  function renderCheckpoints () {
    const listEl = pvExt.pvCheckpointList
    if (!listEl) return
    listEl.innerHTML = ''

    if (checkpoints.length === 0) {
      const empty = document.createElement('div')
      empty.className = 'pv-checkpoint-empty'
      empty.textContent = '保存されたチェックポイントはありません'
      listEl.appendChild(empty)
      return
    }

    checkpoints.forEach((cp, idx) => {
      const card = document.createElement('div')
      card.className = 'pv-checkpoint-card'

      const info = document.createElement('div')
      info.className = 'pv-cp-info'

      const nameEl = document.createElement('div')
      nameEl.className = 'pv-cp-name'
      nameEl.textContent = cp.name || `しおり ${idx + 1}`

      const metaEl = document.createElement('div')
      metaEl.className = 'pv-cp-meta'
      metaEl.textContent = `${cp.chapterTitle || ''} ${
        cp.snippet ? `・${cp.snippet}` : ''
      }`

      info.append(nameEl, metaEl)

      const actions = document.createElement('div')
      actions.className = 'pv-cp-actions'

      const editBtn = document.createElement('button')
      editBtn.type = 'button'
      editBtn.className = 'pv-cp-icon-btn'
      editBtn.title = '名前変更'
      editBtn.textContent = '✎'
      editBtn.addEventListener('click', e => {
        e.stopPropagation()
        const nextName = prompt(
          'チェックポイント名',
          cp.name || `しおり ${idx + 1}`
        )
        if (nextName !== null && nextName.trim()) {
          cp.name = nextName.trim()
          saveCheckpoints()
          renderCheckpoints()
        }
      })

      const delBtn = document.createElement('button')
      delBtn.type = 'button'
      delBtn.className = 'pv-cp-icon-btn del'
      delBtn.title = '削除'
      delBtn.textContent = '✕'
      delBtn.addEventListener('click', e => {
        e.stopPropagation()
        checkpoints.splice(idx, 1)
        saveCheckpoints()
        renderCheckpoints()
      })

      actions.append(editBtn, delBtn)
      card.append(info, actions)

      card.addEventListener('click', () => {
        stopAutoplay(true)
        const targetCh = chapters.find(
          c => String(c.id) === String(cp.chapterId)
        )
        if (targetCh) {
          activeView = 'chapter'
          activeChapterId = targetCh.id
          branchStack = []
          renderAll()
        }
        requestAnimationFrame(() => {
          if (cp.itemId && chatStream) {
            const targetEl = chatStream.querySelector(
              `[data-pv-item-id="${cp.itemId}"]`
            )
            if (targetEl) {
              targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' })
              return
            }
          }
          if (chatStream) chatStream.scrollTop = cp.scrollTop || 0
        })
        if (pvMenuBtn) pvMenuBtn.classList.remove('open')
        if (pvSidebarMenu) pvSidebarMenu.classList.remove('open')
        notifyToast(`移動：${cp.name || 'チェックポイント'}`)
      })

      listEl.appendChild(card)
    })
  }

  function normalizeItems (rawItems, idxPrefix) {
    if (!Array.isArray(rawItems)) return []
    return rawItems.map((it, bIdx) => {
      const normalized = {
        id: it.id || `item_${Date.now()}_${idxPrefix}_${bIdx}`,
        ...it
      }
      if (normalized.type === 'branch') {
        normalized.title = normalized.title || 'どうする？'
        normalized.routes = Array.isArray(normalized.routes)
          ? normalized.routes.map((rt, rIdx) => ({
              id: rt.id || `rt_${Date.now()}_${idxPrefix}_${bIdx}_${rIdx}`,
              label: rt.label || `選択肢${rIdx + 1}`,
              merge_flag: rt.merge_flag || '',
              items: normalizeItems(rt.items, `${idxPrefix}_${bIdx}_${rIdx}`)
            }))
          : []
      }
      return normalized
    })
  }

  function normalizeChapters (rawChapters) {
    if (!Array.isArray(rawChapters)) return []
    return rawChapters.map((ch, idx) => {
      const items = Array.isArray(ch.items)
        ? ch.items
        : Array.isArray(ch.blocks)
        ? ch.blocks
        : []
      return {
        id: ch.id || `ch_${Date.now()}_${idx}`,
        title: ch.title || `第${idx + 1}章`,
        items: normalizeItems(items, `${idx}`)
      }
    })
  }

  function findRouteByPath (rootItems, stack) {
    let list = rootItems
    let currentRoute = null
    for (const frame of stack) {
      const branch = (list || []).find(
        s => String(s.id) === String(frame.branchId) && s.type === 'branch'
      )
      if (!branch || !Array.isArray(branch.routes)) return null
      const route = branch.routes.find(
        r => String(r.id) === String(frame.routeId)
      )
      if (!route) return null
      if (!Array.isArray(route.items)) route.items = []
      currentRoute = { branch, route }
      list = route.items
    }
    return { items: list, currentRoute }
  }

  function getActiveItems () {
    const ch = getActiveChapter()
    if (!ch) return []
    if (!Array.isArray(ch.items)) ch.items = []
    if (branchStack.length === 0) return ch.items
    const found = findRouteByPath(ch.items, branchStack)
    if (!found) {
      branchStack = []
      return ch.items
    }
    return found.items
  }

  function getCurrentBranchContext () {
    const ch = getActiveChapter()
    if (!ch || branchStack.length === 0) return null
    const found = findRouteByPath(ch.items, branchStack)
    return found ? found.currentRoute : null
  }

  async function saveScriptNow () {
    if (!novelId) return false
    clearTimeout(saveTimer)
    let body
    try {
      body = JSON.stringify({ chapters })
    } catch (e) {
      console.error('保存データの作成に失敗しました:', e)
      return false
    }

    saveInFlight = saveInFlight.then(async () => {
      try {
        const response = await fetch(`/api/novels/${encodeURIComponent(novelId)}/script`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body
        })
        if (!response.ok) throw new Error(`HTTP ${response.status}`)
        return true
      } catch (e) {
        console.error('保存エラー:', e)
        return false
      }
    })
    return saveInFlight
  }

  function scheduleScriptSave () {
    if (!novelId) return
    clearTimeout(saveTimer)
    saveTimer = setTimeout(saveScriptNow, 450)
  }

  function hexToRgba (hex, alpha) {
    const clean = (hex || '#818CF8').replace('#', '')
    const r = parseInt(clean.substring(0, 2), 16) || 129
    const g = parseInt(clean.substring(2, 4), 16) || 140
    const b = parseInt(clean.substring(4, 6), 16) || 248
    return `rgba(${r}, ${g}, ${b}, ${alpha})`
  }

  function getPrefabColor (charId, num = 1, baseHex = null) {
    let hex = baseHex
    if (
      !hex &&
      typeof characters !== 'undefined' &&
      Array.isArray(characters)
    ) {
      const target = characters.find(c => String(c.id) === String(charId))
      hex = target?.theme_color
    }
    if (
      window.AppUtils &&
      typeof window.AppUtils.getPrefabColor === 'function'
    ) {
      return window.AppUtils.getPrefabColor(charId, num, hex || '#64748B')
    }
    return hex || '#64748B'
  }

  function getShortLabel (name, fallback = '？') {
    const t = (name || '').trim()
    return t ? t.slice(0, 2) : fallback
  }

  function escapeHtml (str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
  }

  function collectKnownFlagNames () {
    const names = new Set()
    const regex =
      /[｛{]#[0-9a-fA-F]{3,6}[｜|][^→｝}\n]+→[^｜|｝}\n]+[｜|]([^｝}\n]+)[｝}]/g

    const scanText = text => {
      if (!text) return
      let m
      while ((m = regex.exec(text)) !== null) {
        const n = m[1].trim()
        if (n) names.add(n)
      }
    }

    const scanItems = list => {
      if (!Array.isArray(list)) return
      list.forEach(it => {
        if (it.type === 'flag' && it.flag_name && it.flag_name.trim()) {
          names.add(it.flag_name.trim())
        }
        if (typeof it.text === 'string') {
          scanText(it.text)
        }
        if (it.type === 'branch' && Array.isArray(it.routes)) {
          it.routes.forEach(rt => scanItems(rt.items))
        }
      })
    }

    chapters.forEach(ch => scanItems(ch.items))
    if (scriptInput) scanText(scriptInput.value)
    return [...names]
  }

  function formatRubyText (str) {
    const escaped = String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
    const withRuby = escaped.replace(
      /[｜|]([^｜|《》\n]+)《([^《》｜|]+)(?:[｜|](#[0-9a-fA-F]{6}))?》/g,
      (_, base, reading, color) =>
        `<ruby>${base}<rt${color ? ` style="color:${color};"` : ''}>${reading}</rt></ruby>`
    )

    const withFlag = withRuby.replace(
      /[｛{](#[0-9a-fA-F]{3,6})[｜|]([^→｝}\n]+)→([^｜|｝}\n]+)[｜|]([^｝}\n]+)[｝}]/g,
      (match, color, beforeText, afterText, flagName) => {
        const key = flagName.trim()
        const isTriggered = triggeredFlagIds.has(key)
        const display = isTriggered ? afterText : beforeText
        return `<span class="pv-dynamic-flag-text" data-flag-id="${escapeHtml(
          key
        )}" data-after-text="${escapeHtml(
          afterText
        )}" style="color:${color};font-weight:bold;">${display}</span>`
      }
    )

    const withColor = withFlag.replace(
      /[｛{](#[0-9a-fA-F]{3,6})[｜|]([^｝}\n]+)[｝}]/g,
      '<span style="color:$1;">$2</span>'
    )

    return withColor.replace(
      /[｛{]([^#｜|｝}\n]+)[｜|]([^｝}\n]+)[｝}]/g,
      (match, charId, rawContent) => {
        const c = getCharacterById(charId.trim())
        if (!c) return rawContent
        const color = c.theme_color || '#818cf8'
        const locked = isCharacterLocked(c)

        let beforeName = rawContent
        let afterName = c.chat_name || c.name || rawContent
        if (rawContent.includes('→')) {
          const parts = rawContent.split('→')
          beforeName = parts[0]
          afterName = parts.slice(1).join('→')
        }

        const displayName = locked ? beforeName : afterName
        const safeCharId = escapeHtml(String(c.id))
        const safeBefore = escapeHtml(beforeName)
        const safeAfter = escapeHtml(afterName)
        return `<span class="pv-dynamic-char-name" data-pv-dynamic-char="${safeCharId}" data-before-name="${safeBefore}" data-after-name="${safeAfter}" style="color:${color};font-weight:bold;">${displayName}</span>`
      }
    )
  }

  function updateComposerLivePreview () {
    if (!composerLivePreview || !scriptInput) return
    const val = scriptInput.value
    const hasMarkup = /[｜|]/.test(val) || /[｛{]/.test(val)
    if (!hasMarkup || !val.trim()) {
      composerLivePreview.hidden = true
      composerLivePreview.innerHTML = ''
      return
    }
    composerLivePreview.innerHTML = formatRubyText(val)
    composerLivePreview.hidden = false
  }

  function getActiveChapter () {
    return (
      chapters.find(ch => String(ch.id) === String(activeChapterId)) || null
    )
  }

  function getCharacterById (id) {
    return characters.find(c => String(c.id) === String(id)) || null
  }

  function getIllustTriggerLabel (trigger) {
    if (trigger === 'button') return 'ボタン'
    if (trigger === 'both') return '自動＋ボタン'
    return '自動'
  }

  function getCutinRequiredCharIds () {
    const set = new Set()
    const walk = list => {
      if (!Array.isArray(list)) return
      list.forEach(it => {
        if (
          it.type === 'cutin' &&
          it.character_id !== undefined &&
          it.character_id !== null
        ) {
          set.add(String(it.character_id))
        }
        if (it.type === 'branch' && Array.isArray(it.routes)) {
          it.routes.forEach(rt => walk(rt.items))
        }
      })
    }
    chapters.forEach(ch => walk(ch.items))
    return set
  }

  function syncUnlockedChars () {
    const required = getCutinRequiredCharIds()
    for (const id of unlockedCharIds) {
      if (!required.has(id)) {
        unlockedCharIds.delete(id)
      }
    }
  }

  function isCharacterLocked (char) {
    if (!char || char.type === 'prefab') return false
    const cid = String(char.id)
    const requiredSet = getCutinRequiredCharIds()
    if (!requiredSet.has(cid)) return false
    return !unlockedCharIds.has(cid)
  }

  function unlockCharacterByCutin (charId) {
    if (charId === undefined || charId === null) return
    const key = String(charId)
    if (!unlockedCharIds.has(key)) {
      unlockedCharIds.add(key)
      renderPreviewSidebarChars()
      refreshMaskedChatRows(key)
    }
  }

  function triggerFlag (flagId) {
    const key = String(flagId || '').trim()
    if (!key || triggeredFlagIds.has(key)) return
    triggeredFlagIds.add(key)
    refreshDynamicFlags(key)
  }

  function refreshDynamicFlags (flagId) {
    if (!chatStream) return
    const target = String(flagId || '')
    chatStream.querySelectorAll('.pv-dynamic-flag-text').forEach(span => {
      if (span.dataset.flagId === target) {
        span.textContent = span.dataset.afterText || span.textContent
      }
    })
  }

  function refreshMaskedChatRows (charId) {
    const c = getCharacterById(charId)
    if (!c || isCharacterLocked(c) || !chatStream) return
    const targetId = String(charId)
    const baseName = (c.chat_name || c.name || 'キャラクター').trim()
    const short = getShortLabel(baseName, '人')

    chatStream.querySelectorAll('[data-pv-char-id]').forEach(row => {
      if (row.dataset.pvCharId !== targetId) return
      const nameEl = row.querySelector('.pv-name')
      if (nameEl) nameEl.textContent = baseName
      const avEl = row.querySelector('.pv-avatar')
      if (avEl) {
        if (c.avatar_image) {
          avEl.style.backgroundImage = `url("${c.avatar_image}")`
          avEl.textContent = ''
        } else {
          avEl.style.backgroundImage = 'none'
          avEl.textContent = short
        }
      }
    })

    chatStream.querySelectorAll('.pv-dynamic-char-name').forEach(span => {
      if (span.dataset.pvDynamicChar === targetId) {
        span.textContent = span.dataset.afterName || baseName
      }
    })
  }

  function getItemDisplayMeta (item, applyMask = false) {
    if (item.type === 'narration') {
      return {
        speaker: 'ナレーション',
        color: '#475569',
        side: 'center',
        avatar: '',
        short: '地',
        locked: false
      }
    }
    if (item.type === 'system') {
      return {
        speaker: 'SYSTEM',
        color: '#6366f1',
        side: 'center',
        avatar: '',
        short: 'SYS',
        locked: false
      }
    }
    if (item.type === 'cutin') {
      const c = getCharacterById(item.character_id)
      return {
        speaker: `カットイン：${c ? c.name : '不明'}`,
        color: c ? c.theme_color || '#818cf8' : '#818cf8',
        side: 'center',
        avatar: c ? c.avatar_image : '',
        short: '演',
        locked: false
      }
    }
    if (item.type === 'background') {
      const bgImg = item.bg_image || item.image || ''
      return {
        speaker: bgImg ? '背景変更' : '背景解除',
        color: '#38bdf8',
        side: 'center',
        avatar: '',
        short: '背',
        locked: false
      }
    }
    if (item.type === 'illustration') {
      return {
        speaker: `挿絵 ${getIllustTriggerLabel(item.illust_trigger)}`,
        color: '#f472b6',
        side: 'center',
        avatar: '',
        short: '絵',
        locked: false
      }
    }
    if (item.type === 'flag') {
      return {
        speaker: `ポイント：${item.flag_name || ''}`,
        color: '#facc15',
        side: 'center',
        avatar: '',
        short: '🚩',
        locked: false
      }
    }
    if (item.type === 'branch') {
      return {
        speaker: `分岐：${item.title || '選択'}`,
        color: '#34d399',
        side: 'center',
        avatar: '',
        short: '🌿',
        locked: false
      }
    }
    if (item.type === 'divider') {
      return {
        speaker: '区切り',
        color: '#6366f1',
        side: 'center',
        avatar: '',
        short: '―',
        locked: false
      }
    }

    const c = getCharacterById(item.character_id)
    if (!c) {
      return {
        speaker: '不明',
        color: '#64748b',
        side: 'left',
        avatar: '',
        short: '？',
        locked: false
      }
    }
    const isPrefab = c.type === 'prefab'
    const locked = applyMask && isCharacterLocked(c)
    const num = Number(item.prefab_num) || 1
    const baseName = (c.chat_name || c.name || 'モブ').trim()
    const speaker = locked
      ? '？？？'
      : isPrefab
      ? `${baseName}${num}`
      : baseName
    const color = isPrefab
      ? getPrefabColor(c.id, num)
      : c.theme_color || '#818cf8'
    const short = locked
      ? '？'
      : isPrefab
      ? `${getShortLabel(baseName, 'モ')}${num}`
      : getShortLabel(baseName, '人')

    return {
      speaker,
      color,
      side: c.chat_side || 'left',
      avatar: locked ? '' : c.avatar_image || '',
      short,
      locked
    }
  }

  function openIllustOverlay (item) {
    const imgSrc = item ? item.illust_image || item.image || '' : ''
    if (!imgSrc || !pvIllustOverlay || !pvIllustImg || !pvIllustCaption) return
    pauseAutoplayForOverlay()
    pvIllustImg.src = imgSrc
    pvIllustCaption.textContent = (item.illust_title || '').trim()
    pvIllustCaption.hidden = !pvIllustCaption.textContent
    pvIllustOverlay.hidden = false
  }

  function openCutinOverlay (char) {
    if (!char || !pvCutinOverlay) return
    pauseAutoplayForOverlay()
    unlockCharacterByCutin(char.id)

    const color = char.theme_color || '#818cf8'
    if (pvCutinBgMark) pvCutinBgMark.style.borderColor = hexToRgba(color, 0.22)

    if (pvCutinAvatar) {
      if (char.avatar_image) {
        pvCutinAvatar.style.backgroundImage = `url("${char.avatar_image}")`
        pvCutinAvatar.textContent = ''
        pvCutinAvatar.classList.add('has-img')
        pvCutinAvatar.onclick = e => {
          e.stopPropagation()
          if (pvAvatarZoomCircle && pvAvatarZoomModal) {
            pvAvatarZoomCircle.style.backgroundImage = `url("${char.avatar_image}")`
            pvAvatarZoomModal.hidden = false
          }
        }
      } else {
        pvCutinAvatar.style.backgroundImage = 'none'
        if (window.TextFormatting) {
          window.TextFormatting.fitLabel(pvCutinAvatar, char.chat_name || char.name || '人')
        } else {
          pvCutinAvatar.textContent = char.chat_name || char.name || '人'
        }
        pvCutinAvatar.classList.remove('has-img')
        pvCutinAvatar.onclick = null
      }
      pvCutinAvatar.style.borderColor = color
    }

    if (pvCutinTitleTag) {
      pvCutinTitleTag.innerHTML = formatRubyText(char.title_tag || '肩書き')
      pvCutinTitleTag.style.borderLeftColor = color
    }
    if (pvCutinName) pvCutinName.textContent = char.name || '名前未定'
    if (pvCutinAlias) {
      pvCutinAlias.innerHTML = formatRubyText(char.alias || '役割')
      pvCutinAlias.style.color = color
    }

    if (pvCutinProfile) {
      const profileItems = [
        ['年齢', char.age],
        ['性別', char.gender],
        ['誕生日', char.birthday],
        ['血液型', char.blood],
        ['身長', char.height],
        ['体重', char.weight]
      ]
      pvCutinProfile.innerHTML = profileItems
        .map(
          ([k, v]) => `<div>${k}: <span>${(v || '').trim() || '-'}</span></div>`
        )
        .join('')
    }

    if (pvCutinSections) {
      pvCutinSections.innerHTML = ''
      ;(char.custom_sections || []).forEach(sec => {
        const titleEl = document.createElement('div')
        titleEl.className = 'skills-section-title'
        titleEl.innerHTML = `<span style="color:${color};">✦</span> ${formatRubyText(
          sec.title || '項目'
        )}`
        pvCutinSections.appendChild(titleEl)
        ;(sec.items || []).forEach(it => {
          const box = document.createElement('div')
          box.className = 'skill-item'
          box.style.borderLeftColor = hexToRgba(color, 0.6)
          const n = document.createElement('div')
          n.className = 'skill-name'
          n.innerHTML = `・${formatRubyText(it.name || '')}`
          const d = document.createElement('div')
          d.innerHTML = formatRubyText(it.desc || '')
          box.append(n, d)
          pvCutinSections.appendChild(box)
        })
      })
    }

    pvCutinOverlay.hidden = false
  }

  function clearAutoTimer () {
    if (autoState.timerId !== null) {
      clearTimeout(autoState.timerId)
      autoState.timerId = null
    }
  }

  function updateAutoPlayButtonUI () {
    if (!pvExt.pvAutoBtn) return
    pvExt.pvAutoBtn.classList.toggle('is-playing', autoState.isPlaying)
    pvExt.pvAutoBtn.textContent = autoState.isPlaying ? '⏸ 停止' : '▶ オート'
  }

  function restoreAllAutoHiddenItems () {
    if (!chatStream) return
    chatStream.classList.remove('is-autoplay-running')
    chatStream.querySelectorAll('.pv-auto-hidden').forEach(el => {
      el.classList.remove('pv-auto-hidden')
    })
    chatStream.querySelectorAll('[data-full-html]').forEach(target => {
      target.innerHTML = target.dataset.fullHtml
      delete target.dataset.fullHtml
    })
  }

  function stopAutoplay (showRemaining = true) {
    clearAutoTimer()
    autoState.isPlaying = false
    autoState.pausedByOverlay = false
    updateAutoPlayButtonUI()
    if (showRemaining) {
      restoreAllAutoHiddenItems()
    }
  }

  function pauseAutoplayForOverlay () {
    if (autoState.isPlaying) {
      clearAutoTimer()
      autoState.isPlaying = false
      autoState.pausedByOverlay = true
      updateAutoPlayButtonUI()
    }
  }

  function resumeAutoplayAfterOverlay () {
    if (autoState.pausedByOverlay) {
      autoState.pausedByOverlay = false
      autoState.isPlaying = true
      updateAutoPlayButtonUI()
      autoState.timerId = setTimeout(
        runNextAutoplayStep,
        Math.min(500, pvSettings.lineDelay)
      )
    }
  }

  function buildAutoplaySteps () {
    const ch = getActiveChapter()
    if (!ch || !chatStream) return []
    const steps = []
    const walk = list => {
      if (!Array.isArray(list)) return
      list.forEach(it => {
        const el = chatStream.querySelector(`[data-pv-item-id="${it.id}"]`)
        if (el) steps.push({ item: it, el })
        if (it.type === 'branch' && Array.isArray(it.routes)) {
          const selectedRouteId =
            previewBranchSelections[it.id] || it.routes[0]?.id
          const chosen = it.routes.find(
            r => String(r.id) === String(selectedRouteId)
          )
          if (chosen) walk(chosen.items)
        }
      })
    }
    walk(ch.items)
    return steps
  }

  function typewriteElementText (targetEl, fullHtml, rawText, onComplete) {
    targetEl.dataset.fullHtml = fullHtml
    if (
      pvSettings.displayMode !== 'typing' ||
      !rawText ||
      rawText.includes('｜') ||
      rawText.includes('|') ||
      rawText.includes('｛') ||
      rawText.includes('{')
    ) {
      targetEl.innerHTML = fullHtml
      delete targetEl.dataset.fullHtml
      onComplete()
      return
    }

    const chars = Array.from(rawText)
    let idx = 0
    targetEl.textContent = ''

    function tick () {
      if (!autoState.isPlaying) return
      idx += 1
      targetEl.textContent = chars.slice(0, idx).join('')
      if (chatStream) chatStream.scrollTop = chatStream.scrollHeight
      if (idx < chars.length) {
        autoState.timerId = setTimeout(tick, pvSettings.charSpeed)
      } else {
        targetEl.innerHTML = fullHtml
        delete targetEl.dataset.fullHtml
        onComplete()
      }
    }

    autoState.timerId = setTimeout(tick, pvSettings.charSpeed)
  }

  function runNextAutoplayStep () {
    if (!autoState.isPlaying) return

    if (autoState.stepIndex >= autoState.steps.length) {
      stopAutoplay(true)
      notifyToast('章の最後まで再生しました')
      return
    }

    const step = autoState.steps[autoState.stepIndex]
    autoState.stepIndex += 1
    const { item, el } = step

    el.classList.remove('pv-auto-hidden')
    el.scrollIntoView({ behavior: 'smooth', block: 'end' })
    updatePreviewBackgroundByScroll()

    if (item.type === 'flag' && item.flag_name) {
      triggerFlag(item.flag_name)
    }

    if (item.type === 'cutin') {
      const c = getCharacterById(item.character_id)
      if (c) {
        openCutinOverlay(c)
        return
      }
    }

    if (item.type === 'illustration' && item.illust_trigger !== 'button') {
      autoShownIllustIds.add(String(item.id))
      openIllustOverlay(item)
      return
    }

    const textTarget =
      el.querySelector('.pv-bubble') ||
      (el.classList.contains('pv-narration') ? el : null) ||
      (el.classList.contains('pv-system-msg') ? el : null)

    if (textTarget && item.text) {
      const fullHtml = formatRubyText(item.text)
      typewriteElementText(textTarget, fullHtml, item.text, () => {
        if (!autoState.isPlaying) return
        autoState.timerId = setTimeout(
          runNextAutoplayStep,
          pvSettings.lineDelay
        )
      })
    } else {
      autoState.timerId = setTimeout(
        runNextAutoplayStep,
        Math.min(700, pvSettings.lineDelay)
      )
    }
  }

  function startAutoplay (fromBeginning = false) {
    if (activeView === 'title') {
      activeView = 'chapter'
      if (!activeChapterId && chapters[0]) activeChapterId = chapters[0].id
      renderAll()
    }
    const ch = getActiveChapter()
    if (!ch || !Array.isArray(ch.items) || ch.items.length === 0) {
      notifyToast('再生する本文がありません')
      return
    }

    clearAutoTimer()
    autoState.pausedByOverlay = false

    if (
      fromBeginning ||
      autoState.steps.length === 0 ||
      autoState.stepIndex >= autoState.steps.length
    ) {
      restoreAllAutoHiddenItems()
      autoState.steps = buildAutoplaySteps()
      autoState.stepIndex = 0

      if (!fromBeginning && chatStream && chatStream.scrollTop > 20) {
        const streamRect = chatStream.getBoundingClientRect()
        const firstVisibleIdx = autoState.steps.findIndex(
          s => s.el.getBoundingClientRect().bottom >= streamRect.top + 10
        )
        if (firstVisibleIdx > 0) {
          autoState.stepIndex = firstVisibleIdx
        }
      }

      if (chatStream) chatStream.classList.add('is-autoplay-running')
      for (let i = autoState.stepIndex; i < autoState.steps.length; i++) {
        autoState.steps[i].el.classList.add('pv-auto-hidden')
      }
    }

    autoState.isPlaying = true
    updateAutoPlayButtonUI()
    runNextAutoplayStep()
  }

  function toggleAutoplay () {
    if (autoState.isPlaying) {
      stopAutoplay(false)
    } else {
      startAutoplay(false)
    }
  }

  function renderTreeItems (container, chapter, items, pathSoFar, query) {
    if (!Array.isArray(items)) return

    items.forEach(it => {
      if (it.type === 'branch') {
        const group = document.createElement('div')
        group.className = 'tree-branch-group'

        const row = document.createElement('div')
        row.className =
          'tree-item' +
          (String(it.id) === String(selectedItemId) ? ' is-selected' : '')

        const arrow = document.createElement('span')
        arrow.className = 'tree-arrow'
        arrow.textContent = '🌿'

        const sp = document.createElement('span')
        sp.className = 'tree-speaker'
        sp.style.color = '#34d399'
        sp.textContent = it.title || '分岐'

        row.append(arrow, sp)
        row.addEventListener('click', () => {
          stopAutoplay(true)
          activeView = 'chapter'
          activeChapterId = chapter.id
          branchStack = JSON.parse(JSON.stringify(pathSoFar))
          selectedItemId = it.id
          clearMultiSelection()
          renderAll()
          scrollPreviewToItem(it.id)
          scrollCardToItem(it.id)
        })
        group.appendChild(row)

        const routesWrap = document.createElement('div')
        routesWrap.className = 'tree-branch-routes'
        ;(it.routes || []).forEach((rt, rIdx) => {
          const nextPath = [...pathSoFar, { branchId: it.id, routeId: rt.id }]
          const isActiveRoute =
            activeView === 'chapter' &&
            String(chapter.id) === String(activeChapterId) &&
            JSON.stringify(branchStack) === JSON.stringify(nextPath)

          const rNode = document.createElement('div')
          rNode.className =
            'tree-route-node' + (isActiveRoute ? ' is-active' : '')

          const rArrow = document.createElement('span')
          rArrow.textContent = '↳'
          const rLabel = document.createElement('span')
          rLabel.textContent = rt.label || `選択肢${rIdx + 1}`
          rNode.append(rArrow, rLabel)

          if (rt.merge_flag) {
            const mTag = document.createElement('span')
            mTag.className = 'tree-route-merge'
            mTag.textContent = `→${rt.merge_flag}`
            rNode.appendChild(mTag)
          }

          rNode.addEventListener('click', () => {
            stopAutoplay(true)
            activeView = 'chapter'
            activeChapterId = chapter.id
            branchStack = nextPath
            selectedItemId = null
            clearMultiSelection()
            renderAll()
          })
          routesWrap.appendChild(rNode)

          if (Array.isArray(rt.items) && rt.items.length > 0) {
            const sub = document.createElement('div')
            sub.className = 'tree-route-children'
            renderTreeItems(sub, chapter, rt.items, nextPath, query)
            routesWrap.appendChild(sub)
          }
        })

        group.appendChild(routesWrap)
        container.appendChild(group)
        return
      }

      const meta = getItemDisplayMeta(it, false)
      const rawText = `${meta.speaker} ${it.text || ''} ${
        it.illust_title || ''
      } ${it.flag_name || ''}`.toLowerCase()
      if (query && !rawText.includes(query)) return

      const row = document.createElement('div')
      row.className =
        'tree-item' +
        (String(it.id) === String(selectedItemId) ? ' is-selected' : '')

      const arrow = document.createElement('span')
      arrow.className = 'tree-arrow'
      arrow.textContent = '└'

      const sp = document.createElement('span')
      sp.className = 'tree-speaker'
      sp.style.color = meta.color
      sp.textContent = meta.speaker

      const tx = document.createElement('span')
      tx.className = 'tree-text'
      if (it.type === 'illustration') {
        tx.textContent = it.illust_title || ''
      } else if (it.type === 'flag') {
        tx.textContent = ''
      } else {
        tx.textContent = (it.text || '').replace(/\n/g, ' ')
      }

      row.append(arrow, sp, tx)
      row.addEventListener('click', () => {
        stopAutoplay(true)
        activeView = 'chapter'
        activeChapterId = chapter.id
        branchStack = JSON.parse(JSON.stringify(pathSoFar))
        autoShownIllustIds.clear()
        selectedItemId = it.id
        clearMultiSelection()
        renderAll()
        scrollPreviewToItem(it.id)
        scrollCardToItem(it.id)
      })
      container.appendChild(row)
    })
  }

  function renderTree () {
    if (!dataContent) return
    const query = (treeSearchInput ? treeSearchInput.value : '')
      .trim()
      .toLowerCase()
    dataContent.innerHTML = ''

    const titleNode = document.createElement('div')
    titleNode.className =
      'tree-title-node' + (activeView === 'title' ? ' is-active' : '')
    titleNode.innerHTML = `<span>📘</span><span>タイトル画面</span>`
    titleNode.addEventListener('click', () => {
      stopAutoplay(true)
      activeView = 'title'
      branchStack = []
      clearMultiSelection()
      selectedItemId = null
      renderAll()
    })
    dataContent.appendChild(titleNode)

    const clearChapterDropIndicators = () => {
      dataContent.querySelectorAll('.tree-chapter').forEach(el => {
        el.classList.remove('drop-before', 'drop-after', 'is-dragging')
      })
    }

    chapters.forEach((ch, idx) => {
      const items = Array.isArray(ch.items) ? ch.items : []
      const isCollapsed = !query && collapsedChapterIds.has(String(ch.id))
      const wrap = document.createElement('div')
      wrap.className =
        'tree-chapter' +
        (activeView === 'chapter' &&
        String(ch.id) === String(activeChapterId) &&
        branchStack.length === 0
          ? ' is-active'
          : '') +
        (isCollapsed ? ' is-collapsed' : '')

      const header = document.createElement('div')
      header.className = 'tree-chapter-header'
      header.draggable = true

      header.addEventListener('dragstart', e => {
        draggedChapterId = ch.id
        wrap.classList.add('is-dragging')
        e.dataTransfer.effectAllowed = 'move'
      })

      header.addEventListener('dragover', e => {
        if (!draggedChapterId || String(draggedChapterId) === String(ch.id))
          return
        e.preventDefault()
        const rect = header.getBoundingClientRect()
        const isAfter = e.clientY > rect.top + rect.height / 2
        wrap.classList.toggle('drop-after', isAfter)
        wrap.classList.toggle('drop-before', !isAfter)
      })

      header.addEventListener('dragleave', () => {
        wrap.classList.remove('drop-before', 'drop-after')
      })

      header.addEventListener('drop', e => {
        if (!draggedChapterId || String(draggedChapterId) === String(ch.id)) {
          clearChapterDropIndicators()
          return
        }
        e.preventDefault()
        const fromIdx = chapters.findIndex(
          c => String(c.id) === String(draggedChapterId)
        )
        let toIdx = chapters.findIndex(c => String(c.id) === String(ch.id))
        if (fromIdx === -1 || toIdx === -1) return

        const rect = header.getBoundingClientRect()
        const isAfter = e.clientY > rect.top + rect.height / 2
        if (isAfter) toIdx += 1
        if (fromIdx < toIdx) toIdx -= 1

        if (fromIdx !== toIdx) {
          pushHistory()
          const [moved] = chapters.splice(fromIdx, 1)
          chapters.splice(toIdx, 0, moved)
          scheduleScriptSave()
          renderAll()
        } else {
          clearChapterDropIndicators()
        }
        draggedChapterId = null
      })

      header.addEventListener('dragend', () => {
        draggedChapterId = null
        clearChapterDropIndicators()
      })

      const left = document.createElement('div')
      left.className = 'tree-chapter-left'

      const dragHandle = document.createElement('span')
      dragHandle.className = 'tree-drag-handle'
      dragHandle.textContent = '⋮⋮'
      dragHandle.title = 'ドラッグで章を移動'

      const foldBtn = document.createElement('button')
      foldBtn.type = 'button'
      foldBtn.className = 'tree-fold-btn'
      foldBtn.innerHTML = `<span class="ui-arrow">▶</span>`
      foldBtn.addEventListener('click', e => {
        e.stopPropagation()
        const key = String(ch.id)
        if (collapsedChapterIds.has(key)) collapsedChapterIds.delete(key)
        else collapsedChapterIds.add(key)
        renderTree()
      })

      const nameSpan = document.createElement('span')
      nameSpan.className = 'tree-chapter-name'
      nameSpan.textContent = ch.title || `第${idx + 1}章`

      left.append(dragHandle, foldBtn, nameSpan)

      const right = document.createElement('div')
      right.className = 'tree-chapter-right'

      const countSpan = document.createElement('span')
      countSpan.className = 'tree-chapter-count'
      countSpan.textContent = `${items.length}`

      right.append(countSpan)
      header.append(left, right)

      header.addEventListener('click', () => {
        stopAutoplay(true)
        activeView = 'chapter'
        activeChapterId = ch.id
        branchStack = []
        clearMultiSelection()
        selectedItemId = null
        renderAll()
      })

      const children = document.createElement('div')
      children.className = 'tree-children'
      renderTreeItems(children, ch, items, [], query)

      if (
        query &&
        children.children.length === 0 &&
        !(ch.title || '').toLowerCase().includes(query)
      ) {
        return
      }

      wrap.append(header, children)
      dataContent.appendChild(wrap)
    })
  }

  function scrollPreviewToItem (itemId) {
    if (!chatStream) return
    const target = chatStream.querySelector(`[data-pv-item-id="${itemId}"]`)
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
  }

  function scrollCardToItem (itemId) {
    if (!novelContent) return
    const target = novelContent.querySelector(`[data-item-id="${itemId}"]`)
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    }
  }

  function getInheritedGlobalBgBeforeChapter (currentChapterIdx) {
    let carried = null
    for (let i = 0; i < currentChapterIdx; i++) {
      const list = Array.isArray(chapters[i].items) ? chapters[i].items : []
      for (const it of list) {
        if (it.type === 'background') {
          const img = it.bg_image || it.image || ''
          if (!img) {
            carried = null
          } else if (it.bg_scope === 'all') {
            carried = it
          } else {
            carried = null
          }
        }
      }
    }
    return carried
  }

  function updatePreviewBackgroundByScroll () {
    if (!pvBgLayer || !chatStream) return
    const ch = getActiveChapter()
    if (!ch || activeView !== 'chapter') {
      pvBgLayer.style.opacity = '0'
      return
    }
    const chIdx = chapters.findIndex(
      c => String(c.id) === String(activeChapterId)
    )
    let activeBg = getInheritedGlobalBgBeforeChapter(chIdx)

    const streamRect = chatStream.getBoundingClientRect()
    const triggerY = streamRect.top + streamRect.height * 0.45

    const walk = list => {
      if (!Array.isArray(list)) return
      for (const it of list) {
        if (it.type === 'background') {
          const el = chatStream.querySelector(`[data-pv-item-id="${it.id}"]`)
          if (
            el &&
            !el.classList.contains('pv-auto-hidden') &&
            el.getBoundingClientRect().top <= triggerY
          ) {
            activeBg = it
          }
        } else if (it.type === 'branch' && Array.isArray(it.routes)) {
          const selectedRouteId =
            previewBranchSelections[it.id] || it.routes[0]?.id
          const chosen = it.routes.find(
            r => String(r.id) === String(selectedRouteId)
          )
          if (chosen) walk(chosen.items)
        }
      }
    }
    walk(ch.items)

    const bgImg = activeBg ? activeBg.bg_image || activeBg.image || '' : ''
    if (bgImg) {
      pvBgLayer.style.backgroundImage = `url("${bgImg}")`
      pvBgLayer.style.opacity = String(activeBg.bg_opacity ?? 0.2)
    } else {
      pvBgLayer.style.opacity = '0'
    }
  }

  function checkAutoIllustrationByScroll () {
    if (autoState.isPlaying || !chatStream) return
    const ch = getActiveChapter()
    if (!ch || activeView !== 'chapter') return
    const streamRect = chatStream.getBoundingClientRect()
    const triggerY = streamRect.top + streamRect.height * 0.55

    let opened = false
    const walk = list => {
      if (!Array.isArray(list) || opened) return
      for (const it of list) {
        if (it.type === 'flag' && it.flag_name) {
          const el = chatStream.querySelector(`[data-pv-item-id="${it.id}"]`)
          if (
            el &&
            !el.classList.contains('pv-auto-hidden') &&
            el.getBoundingClientRect().top <= triggerY
          ) {
            triggerFlag(it.flag_name)
          }
          continue
        }
        if (it.type === 'illustration' && it.illust_trigger !== 'button') {
          const el = chatStream.querySelector(`[data-pv-item-id="${it.id}"]`)
          if (!el || el.classList.contains('pv-auto-hidden')) continue
          const rect = el.getBoundingClientRect()
          const isPassed =
            rect.top <= triggerY && rect.bottom >= streamRect.top - 40
          if (isPassed && !autoShownIllustIds.has(String(it.id))) {
            autoShownIllustIds.add(String(it.id))
            openIllustOverlay(it)
            opened = true
            break
          }
        }
        if (it.type === 'branch' && Array.isArray(it.routes)) {
          const selectedRouteId =
            previewBranchSelections[it.id] || it.routes[0]?.id
          const chosen = it.routes.find(
            r => String(r.id) === String(selectedRouteId)
          )
          if (chosen) walk(chosen.items)
        }
      }
    }
    walk(ch.items)
  }

  function renderPreviewSidebarChars () {
    if (!pvProfileList) return
    pvProfileList.innerHTML = ''
    characters
      .filter(c => c.type !== 'prefab')
      .forEach(c => {
        const locked = isCharacterLocked(c)
        const card = document.createElement('div')
        card.className = 'pv-profile-card' + (locked ? ' locked' : '')

        const av = document.createElement('div')
        av.className =
          'pv-prof-avatar' + (!locked && c.avatar_image ? ' has-img' : '')
        if (!locked && c.avatar_image) {
          av.style.backgroundImage = `url("${c.avatar_image}")`
          av.addEventListener('click', e => {
            e.stopPropagation()
            pauseAutoplayForOverlay()
            if (pvAvatarZoomCircle && pvAvatarZoomModal) {
              pvAvatarZoomCircle.style.backgroundImage = `url("${c.avatar_image}")`
              pvAvatarZoomModal.hidden = false
            }
          })
        } else {
          av.textContent = locked ? '？' : getShortLabel(c.name, '人')
        }

        const info = document.createElement('div')
        info.className = 'pv-prof-info'
        const nm = document.createElement('div')
        nm.className = 'pv-prof-name'
        nm.textContent = locked ? '？？？' : c.name || '名称未設定'
        const tg = document.createElement('div')
        tg.className = 'pv-prof-tag'
        tg.textContent = locked
          ? '未登場のキャラクター'
          : c.title_tag || c.alias || ''
        info.append(nm, tg)

        card.append(av, info)
        card.addEventListener('click', () => {
          if (locked) return
          if (c.has_cutin) openCutinOverlay(c)
        })
        pvProfileList.appendChild(card)
      })
  }

  function applyTitleScreenVisuals () {
    const firstChar = characters.find(c => c.type !== 'prefab')
    const fallbackHex =
      novel.theme_color || (firstChar && firstChar.theme_color) || '#6366f1'

    if (window.AppTheme && typeof window.AppTheme.applyTo === 'function') {
      window.AppTheme.applyTo(novel, {
        genreEl: tpGenre,
        titleEl: tpTitle,
        btnEl: tpStartBtn,
        fallbackHex
      })
    } else {
      if (tpGenre) tpGenre.style.color = fallbackHex
      if (tpTitle)
        tpTitle.style.textShadow = `0 0 24px ${hexToRgba(fallbackHex, 0.35)}`
      if (tpStartBtn) {
        tpStartBtn.style.backgroundColor = fallbackHex
        tpStartBtn.style.boxShadow = `0 8px 24px ${hexToRgba(
          fallbackHex,
          0.35
        )}`
      }
    }

    if (titlePagePreview) {
      if (novel.cover_image) {
        titlePagePreview.style.backgroundImage = `linear-gradient(180deg, rgba(15, 17, 26, 0.72) 0%, rgba(22, 25, 37, 0.92) 100%), url("${novel.cover_image}")`
        titlePagePreview.style.backgroundSize = 'cover'
        titlePagePreview.style.backgroundPosition = 'center'
      } else {
        titlePagePreview.style.backgroundImage =
          'linear-gradient(180deg, #0f111a 0%, #161925 100%)'
      }
    }
  }

  function appendPreviewItems (sec, items) {
    ;(items || []).forEach(it => {
      const meta = getItemDisplayMeta(it, true)

      if (it.type === 'branch') {
        const box = document.createElement('div')
        box.className = 'pv-branch-box'
        box.dataset.pvItemId = it.id

        const titleEl = document.createElement('div')
        titleEl.className = 'pv-branch-title'
        titleEl.textContent = it.title || '選択してください'
        box.appendChild(titleEl)

        const routes = Array.isArray(it.routes) ? it.routes : []
        const selectedRouteId = previewBranchSelections[it.id] || routes[0]?.id
        const btnList = document.createElement('div')
        btnList.className = 'pv-branch-btn-list'

        routes.forEach((rt, rIdx) => {
          const btn = document.createElement('button')
          btn.type = 'button'
          btn.className =
            'pv-branch-choice-btn' +
            (String(rt.id) === String(selectedRouteId) ? ' is-selected' : '')

          const labelSpan = document.createElement('span')
          labelSpan.textContent = rt.label || `選択肢${rIdx + 1}`
          btn.appendChild(labelSpan)

          if (rt.merge_flag) {
            const mTag = document.createElement('span')
            mTag.className = 'pv-branch-merge-tag'
            mTag.textContent = `→ ${rt.merge_flag}`
            btn.appendChild(mTag)
          }

          btn.addEventListener('click', () => {
            stopAutoplay(true)
            previewBranchSelections[it.id] = rt.id
            renderPreview()
          })

          btnList.appendChild(btn)
        })

        box.appendChild(btnList)
        sec.appendChild(box)

        const chosen = routes.find(
          rt => String(rt.id) === String(selectedRouteId)
        )
        if (chosen) {
          appendPreviewItems(sec, chosen.items || [])
          if (chosen.merge_flag) {
            triggerFlag(chosen.merge_flag)
          }
        }
        return
      }

      if (it.type === 'narration') {
        const div = document.createElement('div')
        div.className = 'pv-narration'
        div.dataset.pvItemId = it.id
        div.innerHTML = formatRubyText(it.text)
        sec.appendChild(div)
        return
      }

      if (it.type === 'system') {
        const div = document.createElement('div')
        div.className = 'pv-system-msg'
        div.dataset.pvItemId = it.id
        div.innerHTML = formatRubyText(it.text)
        sec.appendChild(div)
        return
      }

      if (it.type === 'flag') {
        const div = document.createElement('div')
        div.className = 'pv-flag-marker'
        div.dataset.pvItemId = it.id
        div.textContent = `🚩 ポイント：${it.flag_name || ''}`
        sec.appendChild(div)
        return
      }

      if (it.type === 'divider') {
        const div = document.createElement('div')
        div.className = 'pv-divider'
        div.dataset.pvItemId = it.id
        div.textContent = '✦ ✦ ✦'
        sec.appendChild(div)
        return
      }

      if (it.type === 'cutin') {
        const c = getCharacterById(it.character_id)
        const div = document.createElement('div')
        div.className = 'pv-cutin-banner'
        div.dataset.pvItemId = it.id
        div.innerHTML = `<span>✦ 登場カットイン：${
          c ? c.name : '不明'
        }</span><span>再生 ▶</span>`
        div.addEventListener('click', () => {
          if (c) openCutinOverlay(c)
        })
        sec.appendChild(div)
        return
      }

      if (it.type === 'background') {
        const bgImg = it.bg_image || it.image || ''
        const div = document.createElement('div')
        div.className = 'pv-bg-marker'
        div.dataset.pvItemId = it.id
        div.textContent = bgImg
          ? `背景切替 ${Math.round((it.bg_opacity ?? 0.2) * 100)}%`
          : '背景解除'
        sec.appendChild(div)
        return
      }

      if (it.type === 'illustration') {
        const illustImg = it.illust_image || it.image || ''
        const div = document.createElement('div')
        div.className = 'pv-illust-banner'
        div.dataset.pvItemId = it.id

        const left = document.createElement('div')
        left.className = 'pv-illust-banner-left'

        if (illustImg) {
          const thumb = document.createElement('div')
          thumb.className = 'pv-illust-banner-thumb'
          thumb.style.backgroundImage = `url("${illustImg}")`
          left.appendChild(thumb)
        }

        const titleEl = document.createElement('span')
        titleEl.className = 'pv-illust-banner-title'
        titleEl.textContent = (it.illust_title || '').trim() || '挿絵'
        left.appendChild(titleEl)

        const actionEl = document.createElement('span')
        actionEl.className = 'pv-illust-banner-action'
        actionEl.textContent = `${getIllustTriggerLabel(it.illust_trigger)} ▶`

        div.append(left, actionEl)
        div.addEventListener('click', () => openIllustOverlay(it))
        sec.appendChild(div)
        return
      }

      const row = document.createElement('div')
      row.className = `pv-msg-row ${meta.side}`
      row.dataset.pvItemId = it.id
      if (it.character_id !== undefined && it.character_id !== null) {
        row.dataset.pvCharId = String(it.character_id)
      }

      const av = document.createElement('div')
      av.className = 'pv-avatar'
      av.style.border = `1.5px solid ${meta.color}`
      if (meta.avatar) {
        av.style.backgroundImage = `url("${meta.avatar}")`
      } else {
        av.textContent = meta.short
      }

      const content = document.createElement('div')
      content.className = 'pv-msg-content'

      const nameEl = document.createElement('div')
      nameEl.className = 'pv-name'
      nameEl.textContent = meta.speaker

      const bubble = document.createElement('div')
      bubble.className =
        'pv-bubble' + (it.type === 'thought' ? ' is-thought' : '')
      if (it.type === 'thought') {
        bubble.style.backgroundColor = hexToRgba(meta.color, 0.08)
        bubble.style.border = `1px dashed ${hexToRgba(meta.color, 0.45)}`
        bubble.style.color = '#cbd5e1'
        bubble.style.fontStyle = 'italic'
      } else {
        bubble.style.backgroundColor = hexToRgba(meta.color, 0.25)
        bubble.style.border = `1px solid ${hexToRgba(meta.color, 0.55)}`
        bubble.style.color = DEFAULT_TEXT_COLOR
        bubble.style.fontStyle = 'normal'
      }
      bubble.innerHTML = formatRubyText(it.text)

      content.append(nameEl, bubble)
      row.append(av, content)
      sec.appendChild(row)
    })
  }

  function renderPreview () {
    syncUnlockedChars()
    if (pvNovelTitle) pvNovelTitle.textContent = novel.title || '無題の作品'
    if (tpGenre) tpGenre.textContent = novel.genre || 'NOVEL'
    if (tpTitle) tpTitle.textContent = novel.title || '無題の作品'
    if (tpSubtitle) {
      tpSubtitle.textContent = novel.subtitle || ''
      tpSubtitle.hidden = !novel.subtitle
    }
    if (tpAuthor)
      tpAuthor.textContent = novel.author ? `著：${novel.author}` : ''
    applyTitleScreenVisuals()

    if (activeView === 'title') {
      if (titlePagePreview) titlePagePreview.hidden = false
      if (previewFixedHeader) previewFixedHeader.hidden = true
      if (chatStream) chatStream.hidden = true
      if (pvBgLayer) pvBgLayer.style.opacity = '0'
      if (previewChapterName) previewChapterName.textContent = 'タイトル画面'
      return
    }

    if (titlePagePreview) titlePagePreview.hidden = true
    if (previewFixedHeader) previewFixedHeader.hidden = false
    if (chatStream) chatStream.hidden = false

    const ch = getActiveChapter()
    const chIdx = chapters.findIndex(
      c => String(c.id) === String(activeChapterId)
    )
    const chName = ch ? ch.title || `第${chIdx + 1}章` : '章未選択'
    if (pvEpTitle) pvEpTitle.textContent = chName
    if (previewChapterName) previewChapterName.textContent = chName

    if (pvChapterDropdown) {
      pvChapterDropdown.innerHTML = ''
      chapters.forEach((c, idx) => {
        const item = document.createElement('div')
        item.className =
          'pv-chapter-jump-item' +
          (String(c.id) === String(activeChapterId) ? ' is-current' : '')
        item.innerHTML = `
                    <div class="pv-jump-badge">${idx + 1}</div>
                    <div class="pv-jump-info">
                        <div class="pv-jump-title">${escapeHtml(
                          c.title || `第${idx + 1}章`
                        )}</div>
                        <div class="pv-jump-sub">${
                          (c.items || []).length
                        }件</div>
                    </div>
                `
        item.addEventListener('click', () => {
          stopAutoplay(true)
          activeChapterId = c.id
          branchStack = []
          clearMultiSelection()
          autoShownIllustIds.clear()
          pvChapterDropdown.hidden = true
          if (pvChapterTrigger) pvChapterTrigger.classList.remove('is-open')
          renderAll()
        })
        pvChapterDropdown.appendChild(item)
      })
    }

    renderPreviewSidebarChars()

    if (!chatStream) return
    chatStream.innerHTML = ''
    if (!ch) return

    const sec = document.createElement('div')
    sec.className = 'pv-episode-section'

    const banner = document.createElement('div')
    banner.className = 'pv-episode-banner'
    banner.textContent = chName
    sec.appendChild(banner)

    appendPreviewItems(sec, ch.items || [])

    chatStream.appendChild(sec)
    updatePreviewBackgroundByScroll()
  }

  function getVisibleSpeakerChars () {
    const list = []
    const activeChar = getCharacterById(selectedCharId) || characters[0] || null
    characters.forEach(c => {
      const isPinned = pinnedCharIds.has(String(c.id))
      const isSelected = activeChar && String(c.id) === String(activeChar.id)
      if (isPinned || isSelected) {
        list.push(c)
      }
    })
    return list
  }

  function renderSpeakerChips () {
    if (!speakerList || !allCharsGrid || !speakerSelectBlock) return
    speakerList.innerHTML = ''
    allCharsGrid.innerHTML = ''

    const isCharMode = currentMode === 'speech' || currentMode === 'thought'
    speakerSelectBlock.hidden = !isCharMode
    if (!isCharMode) return

    const activeChar = getCharacterById(selectedCharId) || characters[0] || null
    if (activeChar && String(selectedCharId) !== String(activeChar.id)) {
      selectedCharId = activeChar.id
    }
    if (prefabNumberBox)
      prefabNumberBox.hidden = !(activeChar && activeChar.type === 'prefab')

    const query = (charDrawerSearch ? charDrawerSearch.value : '')
      .trim()
      .toLowerCase()

    characters.forEach(c => {
      const isPinned = pinnedCharIds.has(String(c.id))
      const isSelected = String(c.id) === String(selectedCharId)

      const makeChip = showPinBtn => {
        const chip = document.createElement('div')
        chip.className = 'speaker-chip' + (isSelected ? ' is-active' : '')

        const av = document.createElement('div')
        av.className = 'speaker-chip-avatar'
        av.style.border = `1.5px solid ${
          c.type === 'prefab'
            ? getPrefabColor(c.id, 1)
            : c.theme_color || '#818cf8'
        }`
        if (c.avatar_image) {
          av.style.backgroundImage = `url("${c.avatar_image}")`
        } else {
          av.textContent = getShortLabel(c.chat_name || c.name, '人')
        }

        const label = document.createElement('span')
        label.textContent = c.chat_name || c.name || '名称未設定'

        chip.append(av, label)

        if (showPinBtn) {
          const pinBtn = document.createElement('button')
          pinBtn.type = 'button'
          pinBtn.className = 'pin-toggle-btn' + (isPinned ? ' is-pinned' : '')
          pinBtn.textContent = '📌'
          pinBtn.addEventListener('click', e => {
            e.stopPropagation()
            const key = String(c.id)
            if (pinnedCharIds.has(key)) pinnedCharIds.delete(key)
            else pinnedCharIds.add(key)
            savePinnedChars()
            renderSpeakerChips()
          })
          chip.appendChild(pinBtn)
        }

        chip.addEventListener('click', () => {
          selectedCharId = c.id
          renderSpeakerChips()
          updateComposerStatus()
          if (scriptInput) scriptInput.focus()
        })

        return chip
      }

      if (isPinned || isSelected) {
        speakerList.appendChild(makeChip(true))
      }

      if (
        !query ||
        (c.name || '').toLowerCase().includes(query) ||
        (c.chat_name || '').toLowerCase().includes(query)
      ) {
        allCharsGrid.appendChild(makeChip(true))
      }
    })

    const addNewChip = document.createElement('button')
    addNewChip.type = 'button'
    addNewChip.className = 'speaker-chip add-new-chip'
    addNewChip.textContent = '＋ 人物管理'
    addNewChip.addEventListener('click', () => {
      window.location.href = `/character/character.html?id=${encodeURIComponent(
        novelId || ''
      )}`
    })
    speakerList.appendChild(addNewChip)
  }

  function updateComposerStatus () {
    const modeMap = {
      speech: 'セリフ',
      thought: '心の声',
      narration: 'ナレーション',
      system: 'システム'
    }
    if (composerModeLabel)
      composerModeLabel.textContent = modeMap[currentMode] || 'セリフ'

    if (currentMode === 'narration') {
      if (composerDot) composerDot.style.backgroundColor = '#64748b'
      if (composerSpeakerLabel)
        composerSpeakerLabel.textContent = 'ナレーション'
      return
    }
    if (currentMode === 'system') {
      if (composerDot) composerDot.style.backgroundColor = '#6366f1'
      if (composerSpeakerLabel) composerSpeakerLabel.textContent = 'SYSTEM'
      return
    }

    const c = getCharacterById(selectedCharId) || characters[0]
    if (!c) {
      if (composerDot) composerDot.style.backgroundColor = '#818cf8'
      if (composerSpeakerLabel) composerSpeakerLabel.textContent = '話者未設定'
      return
    }
    if (c.type === 'prefab') {
      const num = inputPrefabNum ? Number(inputPrefabNum.value) || 1 : 1
      if (composerDot)
        composerDot.style.backgroundColor = getPrefabColor(c.id, num)
      if (composerSpeakerLabel)
        composerSpeakerLabel.textContent = `${
          c.chat_name || c.name || 'モブ'
        }${num}`
    } else {
      if (composerDot)
        composerDot.style.backgroundColor = c.theme_color || '#818cf8'
      if (composerSpeakerLabel)
        composerSpeakerLabel.textContent = c.chat_name || c.name || '主人公'
    }
  }

  function autoResizeTextarea (el) {
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }

  function clearCardDropIndicators () {
    if (!novelContent) return
    novelContent.querySelectorAll('.script-card').forEach(el => {
      el.classList.remove('drop-before', 'drop-after', 'is-dragging')
    })
  }

  function closeAllCardMenus () {
    if (!novelContent) return
    novelContent.querySelectorAll('.card-menu-popover').forEach(el => {
      el.hidden = true
    })
  }

  function createBlankItemFromComposer () {
    const id = `item_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`
    if (currentMode === 'narration' || currentMode === 'system') {
      return { id, type: currentMode, text: '' }
    }
    const c = getCharacterById(selectedCharId) || characters[0]
    return {
      id,
      type: currentMode,
      character_id: c ? c.id : null,
      prefab_num:
        c && c.type === 'prefab'
          ? inputPrefabNum
            ? Number(inputPrefabNum.value) || 1
            : 1
          : 1,
      text: ''
    }
  }

  function clearMultiSelection () {
    selectedItemIds.clear()
    lastClickedItemId = null
  }

  function clearItemSelection () {
    if (selectedItemId == null && selectedItemIds.size === 0) return
    selectedItemId = null
    clearMultiSelection()
    renderTree()
    renderScriptCards()
  }

  function getSelectedItemsInOrder (items) {
    if (!Array.isArray(items)) return []
    const targetSet =
      selectedItemIds.size > 0
        ? selectedItemIds
        : selectedItemId
        ? new Set([String(selectedItemId)])
        : new Set()
    return items.filter(it => targetSet.has(String(it.id)))
  }

  function regenerateIdsDeep (item) {
    const clone = JSON.parse(JSON.stringify(item))
    const assign = node => {
      node.id = `item_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
      if (node.type === 'branch' && Array.isArray(node.routes)) {
        node.routes.forEach(rt => {
          rt.id = `rt_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
          if (Array.isArray(rt.items)) rt.items.forEach(assign)
        })
      }
    }
    assign(clone)
    return clone
  }

  function copySelectedCells () {
    const items = getActiveItems()
    const chosen = getSelectedItemsInOrder(items)
    if (chosen.length === 0) return false
    copiedItemData = chosen.map(x => JSON.parse(JSON.stringify(x)))
    notifyToast(`${chosen.length}件のセルをコピーしました`)
    return true
  }

  function cutSelectedCells () {
    const items = getActiveItems()
    const chosen = getSelectedItemsInOrder(items)
    if (chosen.length === 0) return false
    const cutIds = new Set(chosen.map(x => String(x.id)))
    copiedItemData = chosen.map(x => JSON.parse(JSON.stringify(x)))
    pushHistory()
    for (let i = items.length - 1; i >= 0; i--) {
      if (cutIds.has(String(items[i].id))) {
        items.splice(i, 1)
      }
    }
    clearMultiSelection()
    selectedItemId = null
    scheduleScriptSave()
    renderAll()
    notifyToast(`${chosen.length}件のセルを切り取りました`)
    return true
  }

  function pasteCellsAt (insertIndex) {
    if (!copiedItemData) return false
    const items = getActiveItems()
    const list = Array.isArray(copiedItemData)
      ? copiedItemData
      : [copiedItemData]
    pushHistory()
    const pastedList = list.map(regenerateIdsDeep)
    const safeIndex = Math.max(0, Math.min(items.length, insertIndex))
    items.splice(safeIndex, 0, ...pastedList)
    selectedItemIds =
      pastedList.length > 1
        ? new Set(pastedList.map(x => String(x.id)))
        : new Set()
    selectedItemId = pastedList[pastedList.length - 1]?.id || null
    scheduleScriptSave()
    renderAll()
    if (selectedItemId) scrollCardToItem(selectedItemId)
    notifyToast(`${pastedList.length}件のセルを貼り付けました`)
    return true
  }

  function deleteSelectedCells () {
    const items = getActiveItems()
    if (!Array.isArray(items) || items.length === 0) return false

    if (selectedItemIds.size > 0) {
      const count = selectedItemIds.size
      pushHistory()
      for (let i = items.length - 1; i >= 0; i--) {
        if (selectedItemIds.has(String(items[i].id))) {
          items.splice(i, 1)
        }
      }
      clearMultiSelection()
      selectedItemId = null
      scheduleScriptSave()
      renderAll()
      notifyToast(`${count}件のセリフを削除しました。Ctrl+Zで戻せます`)
      return true
    }

    if (selectedItemId) {
      const idx = items.findIndex(x => String(x.id) === String(selectedItemId))
      if (idx < 0) return false
      pushHistory()
      items.splice(idx, 1)
      const nextItem = items[idx] || items[idx - 1] || null
      selectedItemId = nextItem ? nextItem.id : null
      scheduleScriptSave()
      renderAll()
      notifyToast('セリフを削除しました。Ctrl+Zで戻せます')
      return true
    }

    return false
  }

  function renderScriptCards () {
    if (!novelContent) return
    novelContent.innerHTML = ''
    const ch = getActiveChapter()
    if (!ch) return

    const items = getActiveItems()
    if (items.length === 0) {
      const hint = document.createElement('div')
      hint.className = 'empty-script-hint'
      hint.textContent =
        branchStack.length > 0
          ? 'このルートのセリフやイベントを下から追加できます'
          : '下の入力欄からセリフやナレーションを追加できます'
      novelContent.appendChild(hint)
      return
    }

    const knownFlags = collectKnownFlagNames()

    items.forEach((it, idx) => {
      const meta = getItemDisplayMeta(it, false)
      const cardTypeClass = it.type === 'illustration' ? 'illust' : it.type
      const isSingleSelected = String(it.id) === String(selectedItemId)
      const isMultiSelected = selectedItemIds.has(String(it.id))
      const card = document.createElement('div')
      card.className =
        `script-card is-${cardTypeClass}` +
        (isSingleSelected ? ' is-selected' : '') +
        (isMultiSelected ? ' is-multi-selected' : '')
      card.dataset.itemId = it.id
      card.draggable = true

      card.addEventListener('click', e => {
        if (e.shiftKey && lastClickedItemId) {
          const startIdx = items.findIndex(
            x => String(x.id) === String(lastClickedItemId)
          )
          const endIdx = items.findIndex(x => String(x.id) === String(it.id))
          if (startIdx !== -1 && endIdx !== -1) {
            const [from, to] =
              startIdx < endIdx ? [startIdx, endIdx] : [endIdx, startIdx]
            selectedItemIds.clear()
            for (let i = from; i <= to; i++) {
              selectedItemIds.add(String(items[i].id))
            }
            selectedItemId = it.id
            renderScriptCards()
            return
          }
        }
        if (e.ctrlKey || e.metaKey) {
          const key = String(it.id)
          if (selectedItemIds.has(key)) selectedItemIds.delete(key)
          else selectedItemIds.add(key)
          lastClickedItemId = it.id
          selectedItemId = it.id
          renderScriptCards()
          return
        }
        selectedItemIds.clear()
        lastClickedItemId = it.id
        selectedItemId = it.id
        novelContent.querySelectorAll('.script-card').forEach(el => {
          el.classList.remove('is-selected', 'is-multi-selected')
        })
        card.classList.add('is-selected')
        const oldBar = novelContent.querySelector('.multi-select-bar')
        if (oldBar) oldBar.remove()
        scrollPreviewToItem(it.id)
      })

      card.addEventListener('dragstart', e => {
        draggedItemId = it.id
        card.classList.add('is-dragging')
        e.dataTransfer.effectAllowed = 'move'
      })

      card.addEventListener('dragover', e => {
        e.preventDefault()
        if (!draggedItemId || String(draggedItemId) === String(it.id)) return
        const rect = card.getBoundingClientRect()
        const isAfter = e.clientY > rect.top + rect.height / 2
        card.classList.toggle('drop-after', isAfter)
        card.classList.toggle('drop-before', !isAfter)
      })

      card.addEventListener('dragleave', () => {
        card.classList.remove('drop-before', 'drop-after')
      })

      card.addEventListener('drop', e => {
        e.preventDefault()
        if (!draggedItemId || String(draggedItemId) === String(it.id)) {
          clearCardDropIndicators()
          return
        }
        const fromIdx = items.findIndex(
          x => String(x.id) === String(draggedItemId)
        )
        let toIdx = items.findIndex(x => String(x.id) === String(it.id))
        if (fromIdx === -1 || toIdx === -1) return

        const rect = card.getBoundingClientRect()
        const isAfter = e.clientY > rect.top + rect.height / 2
        if (isAfter) toIdx += 1
        if (fromIdx < toIdx) toIdx -= 1

        if (fromIdx !== toIdx) {
          pushHistory()
          const [moved] = items.splice(fromIdx, 1)
          items.splice(toIdx, 0, moved)
          scheduleScriptSave()
          renderTree()
          renderScriptCards()
          renderPreview()
        } else {
          clearCardDropIndicators()
        }
        draggedItemId = null
      })

      card.addEventListener('dragend', () => {
        draggedItemId = null
        clearCardDropIndicators()
      })

      const handle = document.createElement('span')
      handle.className = 'drag-handle'
      handle.textContent = '⋮⋮'
      card.appendChild(handle)

      if (it.type === 'branch') {
        const badge = document.createElement('span')
        badge.className = 'script-badge branch'
        badge.textContent = '🌿 分岐'
        card.appendChild(badge)

        const body = document.createElement('div')
        body.className = 'branch-card-body'

        const top = document.createElement('div')
        top.className = 'branch-card-top'

        const titleInput = document.createElement('input')
        titleInput.type = 'text'
        titleInput.className = 'branch-title-input'
        titleInput.value = it.title || ''
        titleInput.placeholder = '質問・分岐タイトル'
        titleInput.addEventListener('input', () => {
          it.title = titleInput.value
          renderTree()
          renderPreview()
          scheduleScriptSave()
        })

        const addRouteBtn = document.createElement('button')
        addRouteBtn.type = 'button'
        addRouteBtn.className = 'mini-btn'
        addRouteBtn.textContent = '＋ 選択肢'
        addRouteBtn.addEventListener('click', e => {
          e.stopPropagation()
          pushHistory()
          if (!Array.isArray(it.routes)) it.routes = []
          it.routes.push({
            id: `rt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            label: `選択肢${it.routes.length + 1}`,
            merge_flag: '',
            items: []
          })
          scheduleScriptSave()
          renderAll()
        })

        top.append(titleInput, addRouteBtn)
        body.appendChild(top)

        const routesList = document.createElement('div')
        routesList.className = 'branch-routes-list'

        const clearRouteDropIndicators = () => {
          routesList.querySelectorAll('.branch-route-row').forEach(el => {
            el.classList.remove('drop-before', 'drop-after', 'is-dragging')
          })
        }

        ;(it.routes || []).forEach((rt, rIdx) => {
          const row = document.createElement('div')
          row.className = 'branch-route-row'
          row.draggable = true

          row.addEventListener('dragstart', e => {
            e.stopPropagation()
            draggedRouteInfo = { branchId: it.id, routeId: rt.id }
            row.classList.add('is-dragging')
            e.dataTransfer.effectAllowed = 'move'
          })

          row.addEventListener('dragover', e => {
            if (
              !draggedRouteInfo ||
              String(draggedRouteInfo.branchId) !== String(it.id)
            )
              return
            if (String(draggedRouteInfo.routeId) === String(rt.id)) return
            e.preventDefault()
            e.stopPropagation()
            const rect = row.getBoundingClientRect()
            const isAfter = e.clientY > rect.top + rect.height / 2
            row.classList.toggle('drop-after', isAfter)
            row.classList.toggle('drop-before', !isAfter)
          })

          row.addEventListener('dragleave', e => {
            e.stopPropagation()
            row.classList.remove('drop-before', 'drop-after')
          })

          row.addEventListener('drop', e => {
            if (
              !draggedRouteInfo ||
              String(draggedRouteInfo.branchId) !== String(it.id)
            )
              return
            e.preventDefault()
            e.stopPropagation()
            const fromIdx = it.routes.findIndex(
              r => String(r.id) === String(draggedRouteInfo.routeId)
            )
            let toIdx = it.routes.findIndex(r => String(r.id) === String(rt.id))
            if (fromIdx === -1 || toIdx === -1) {
              clearRouteDropIndicators()
              return
            }

            const rect = row.getBoundingClientRect()
            const isAfter = e.clientY > rect.top + rect.height / 2
            if (isAfter) toIdx += 1
            if (fromIdx < toIdx) toIdx -= 1

            if (fromIdx !== toIdx) {
              pushHistory()
              const [moved] = it.routes.splice(fromIdx, 1)
              it.routes.splice(toIdx, 0, moved)
              scheduleScriptSave()
              renderAll()
            } else {
              clearRouteDropIndicators()
            }
            draggedRouteInfo = null
          })

          row.addEventListener('dragend', e => {
            e.stopPropagation()
            draggedRouteInfo = null
            clearRouteDropIndicators()
          })

          const rHandle = document.createElement('span')
          rHandle.className = 'route-drag-handle'
          rHandle.textContent = '⋮⋮'
          rHandle.title = 'ドラッグで選択肢を移動'

          const rBadge = document.createElement('span')
          rBadge.className = 'branch-route-badge'
          rBadge.textContent = `${rIdx + 1}.`

          const labelInput = document.createElement('input')
          labelInput.type = 'text'
          labelInput.className = 'branch-route-label-input'
          labelInput.value = rt.label || ''
          labelInput.placeholder = `選択肢${rIdx + 1}`
          labelInput.addEventListener('input', () => {
            rt.label = labelInput.value
            renderTree()
            renderPreview()
            scheduleScriptSave()
          })

          const mergeSelect = document.createElement('select')
          mergeSelect.className = 'branch-route-merge-select'
          const emptyOpt = document.createElement('option')
          emptyOpt.value = ''
          emptyOpt.textContent = '合流なし'
          mergeSelect.appendChild(emptyOpt)
          knownFlags.forEach(fn => {
            const opt = document.createElement('option')
            opt.value = fn
            opt.textContent = `→ ${fn}`
            if (rt.merge_flag === fn) opt.selected = true
            mergeSelect.appendChild(opt)
          })
          mergeSelect.addEventListener('change', () => {
            pushHistory()
            rt.merge_flag = mergeSelect.value
            scheduleScriptSave()
            renderTree()
            renderPreview()
          })

          const countSpan = document.createElement('span')
          countSpan.className = 'branch-route-count'
          countSpan.textContent = `${(rt.items || []).length}件`

          const editBtn = document.createElement('button')
          editBtn.type = 'button'
          editBtn.className = 'mini-btn accent'
          editBtn.textContent = '編集 →'
          editBtn.addEventListener('click', e => {
            e.stopPropagation()
            branchStack.push({ branchId: it.id, routeId: rt.id })
            selectedItemId = null
            clearMultiSelection()
            renderAll()
          })

          const delRouteBtn = document.createElement('button')
          delRouteBtn.type = 'button'
          delRouteBtn.className = 'card-icon-btn del'
          delRouteBtn.textContent = '✕'
          delRouteBtn.disabled = (it.routes || []).length <= 1
          delRouteBtn.addEventListener('click', e => {
            e.stopPropagation()
            if ((it.routes || []).length <= 1) return
            pushHistory()
            it.routes.splice(rIdx, 1)
            scheduleScriptSave()
            renderAll()
          })

          row.append(
            rHandle,
            rBadge,
            labelInput,
            mergeSelect,
            countSpan,
            editBtn,
            delRouteBtn
          )
          routesList.appendChild(row)
        })

        body.appendChild(routesList)
        card.appendChild(body)
      } else if (it.type === 'flag') {
        const badge = document.createElement('span')
        badge.className = 'script-badge flag'
        badge.textContent = '🚩 ポイント'

        const evText = document.createElement('div')
        evText.className = 'script-event-text'
        evText.style.color = '#fef08a'
        evText.textContent = it.flag_name || '名称未設定'

        card.append(badge, evText)
      } else if (it.type === 'divider') {
        const divText = document.createElement('div')
        divText.className = 'script-divider-text'
        divText.textContent = '✦ ✦ ✦'
        card.appendChild(divText)
      } else if (it.type === 'cutin') {
        const badge = document.createElement('span')
        badge.className = 'script-badge cutin'
        badge.textContent = 'カットイン'

        const evText = document.createElement('div')
        evText.className = 'script-event-text'
        const c = getCharacterById(it.character_id)
        evText.textContent = c ? c.name : '不明なキャラクター'

        card.append(badge, evText)
      } else if (it.type === 'background') {
        const bgImg = it.bg_image || it.image || ''
        const badge = document.createElement('span')
        badge.className = 'script-badge background'
        badge.textContent = '背景'

        if (bgImg) {
          const thumb = document.createElement('div')
          thumb.className = 'script-bg-thumb'
          thumb.style.backgroundImage = `url("${bgImg}")`
          card.append(badge, thumb)
        } else {
          card.appendChild(badge)
        }

        const evText = document.createElement('div')
        evText.className = 'script-event-text'
        evText.style.color = '#bae6fd'
        evText.textContent = bgImg
          ? `濃さ ${Math.round((it.bg_opacity ?? 0.2) * 100)}%`
          : '背景解除'
        card.appendChild(evText)
      } else if (it.type === 'illustration') {
        const illustImg = it.illust_image || it.image || ''
        const badge = document.createElement('span')
        badge.className = 'script-badge illust'
        badge.textContent = '挿絵'

        if (illustImg) {
          const thumb = document.createElement('div')
          thumb.className = 'script-bg-thumb'
          thumb.style.backgroundImage = `url("${illustImg}")`
          card.append(badge, thumb)
        } else {
          card.appendChild(badge)
        }

        const evText = document.createElement('div')
        evText.className = 'script-event-text'
        evText.style.color = '#fbcfe8'
        const triggerLabel = getIllustTriggerLabel(it.illust_trigger)
        const titlePart = (it.illust_title || '').trim()
        evText.textContent = titlePart
          ? `${titlePart} / ${triggerLabel}`
          : triggerLabel

        const toggleModeBtn = document.createElement('button')
        toggleModeBtn.type = 'button'
        toggleModeBtn.className = 'mini-btn'
        toggleModeBtn.textContent = triggerLabel
        toggleModeBtn.addEventListener('click', e => {
          e.stopPropagation()
          pushHistory()
          const order = ['auto', 'button', 'both']
          const nextIdx =
            (order.indexOf(it.illust_trigger || 'auto') + 1) % order.length
          it.illust_trigger = order[nextIdx]
          autoShownIllustIds.delete(String(it.id))
          scheduleScriptSave()
          renderTree()
          renderScriptCards()
          renderPreview()
        })

        card.append(evText, toggleModeBtn)
      } else {
        const badge = document.createElement('span')
        badge.className = 'script-badge'
        if (it.type === 'narration') badge.classList.add('narration')
        else if (it.type === 'system') badge.classList.add('system')
        else badge.style.backgroundColor = meta.color
        badge.textContent = meta.speaker

        card.appendChild(badge)

        if (it.type === 'thought') {
          const mTag = document.createElement('span')
          mTag.className = 'script-mode-tag'
          mTag.textContent = '心の声'
          card.appendChild(mTag)
        }

        const ta = document.createElement('textarea')
        ta.className = 'script-inline-textarea'
        ta.rows = 1
        ta.value = it.text || ''
        let beforeEditSnapshot = null
        ta.addEventListener('focus', () => {
          selectedItemId = it.id
          novelContent
            .querySelectorAll('.script-card')
            .forEach(el => el.classList.remove('is-selected'))
          card.classList.add('is-selected')
          beforeEditSnapshot = JSON.stringify(chapters)
        })
        ta.addEventListener('input', () => {
          if (beforeEditSnapshot) {
            undoStack.push(beforeEditSnapshot)
            if (undoStack.length > 40) undoStack.shift()
            redoStack = []
            updateHistoryButtons()
            beforeEditSnapshot = null
          }
          it.text = ta.value
          autoResizeTextarea(ta)
          renderTree()
          renderPreview()
          scheduleScriptSave()
        })
        card.appendChild(ta)
        requestAnimationFrame(() => autoResizeTextarea(ta))
      }

      const actions = document.createElement('div')
      actions.className = 'script-actions'

      const upBtn = document.createElement('button')
      upBtn.type = 'button'
      upBtn.className = 'card-icon-btn'
      upBtn.textContent = '↑'
      upBtn.disabled = idx === 0
      upBtn.addEventListener('click', e => {
        e.stopPropagation()
        pushHistory()
        ;[items[idx - 1], items[idx]] = [items[idx], items[idx - 1]]
        scheduleScriptSave()
        renderTree()
        renderScriptCards()
        renderPreview()
      })

      const downBtn = document.createElement('button')
      downBtn.type = 'button'
      downBtn.className = 'card-icon-btn'
      downBtn.textContent = '↓'
      downBtn.disabled = idx === items.length - 1
      downBtn.addEventListener('click', e => {
        e.stopPropagation()
        pushHistory()
        ;[items[idx], items[idx + 1]] = [items[idx + 1], items[idx]]
        scheduleScriptSave()
        renderTree()
        renderScriptCards()
        renderPreview()
      })

      const menuWrap = document.createElement('div')
      menuWrap.className = 'card-menu-wrap'

      const menuBtn = document.createElement('button')
      menuBtn.type = 'button'
      menuBtn.className = 'card-icon-btn'
      menuBtn.title = 'メニュー'
      menuBtn.textContent = '⋯'

      const menuPop = document.createElement('div')
      menuPop.className = 'card-menu-popover'
      menuPop.hidden = true

      const makeMenuItem = (label, onClick) => {
        const b = document.createElement('button')
        b.type = 'button'
        b.className = 'card-menu-item'
        b.textContent = label
        b.addEventListener('click', e => {
          e.stopPropagation()
          menuPop.hidden = true
          onClick()
        })
        return b
      }

      const insertAboveBtn = makeMenuItem('↑ 上に挿入', () => {
        pushHistory()
        const newItem = createBlankItemFromComposer()
        items.splice(idx, 0, newItem)
        selectedItemId = newItem.id
        scheduleScriptSave()
        renderAll()
        requestAnimationFrame(() => {
          const el = novelContent.querySelector(
            `[data-item-id="${newItem.id}"] .script-inline-textarea`
          )
          if (el) el.focus()
        })
      })

      const insertBelowBtn = makeMenuItem('↓ 下に挿入', () => {
        pushHistory()
        const newItem = createBlankItemFromComposer()
        items.splice(idx + 1, 0, newItem)
        selectedItemId = newItem.id
        scheduleScriptSave()
        renderAll()
        requestAnimationFrame(() => {
          const el = novelContent.querySelector(
            `[data-item-id="${newItem.id}"] .script-inline-textarea`
          )
          if (el) el.focus()
        })
      })

      const dupBtn = makeMenuItem('⧉ 複製', () => {
        pushHistory()
        const copy = regenerateIdsDeep(it)
        items.splice(idx + 1, 0, copy)
        selectedItemId = copy.id
        scheduleScriptSave()
        renderAll()
        scrollCardToItem(copy.id)
        notifyToast('カードを複製しました')
      })

      const copyCellBtn = makeMenuItem('📄 セルをコピー', () => {
        copiedItemData = [JSON.parse(JSON.stringify(it))]
        notifyToast('セルをコピーしました')
      })

      const cutCellBtn = makeMenuItem('✂ セルを切り取り', () => {
        copiedItemData = [JSON.parse(JSON.stringify(it))]
        pushHistory()
        items.splice(idx, 1)
        selectedItemIds.delete(String(it.id))
        selectedItemId = null
        scheduleScriptSave()
        renderAll()
        notifyToast('セルを切り取りました')
      })

      const pasteAboveBtn = makeMenuItem('📥 上に貼り付け', () =>
        pasteCellsAt(idx)
      )
      const pasteBelowBtn = makeMenuItem('📥 下に貼り付け', () =>
        pasteCellsAt(idx + 1)
      )

      const copyTextBtn = makeMenuItem('📋 本文をコピー', async () => {
        const textToCopy =
          it.text || it.illust_title || it.flag_name || it.title || ''
        if (!textToCopy) {
          notifyToast('コピーする文字がありません')
          return
        }
        try {
          await navigator.clipboard.writeText(textToCopy)
          notifyToast('本文をコピーしました')
        } catch (err) {
          notifyToast('コピーに失敗しました')
        }
      })

      menuPop.append(
        insertAboveBtn,
        insertBelowBtn,
        dupBtn,
        copyCellBtn,
        cutCellBtn
      )
      if (copiedItemData) {
        menuPop.append(pasteAboveBtn, pasteBelowBtn)
      }
      menuPop.append(copyTextBtn)

      if (chapters.length > 1) {
        const divLine = document.createElement('div')
        divLine.className = 'card-menu-divider'
        menuPop.appendChild(divLine)

        const moveRow = document.createElement('div')
        moveRow.className = 'card-menu-move-row'
        moveRow.addEventListener('click', e => e.stopPropagation())

        const moveSel = document.createElement('select')
        moveSel.className = 'card-menu-move-select'
        chapters.forEach((c, cIdx) => {
          if (
            String(c.id) === String(activeChapterId) &&
            branchStack.length === 0
          )
            return
          const opt = document.createElement('option')
          opt.value = c.id
          opt.textContent = c.title || `第${cIdx + 1}章`
          moveSel.appendChild(opt)
        })

        const moveGoBtn = document.createElement('button')
        moveGoBtn.type = 'button'
        moveGoBtn.className = 'card-menu-move-btn'
        moveGoBtn.textContent = '移動'
        moveGoBtn.addEventListener('click', e => {
          e.stopPropagation()
          const targetCh = chapters.find(
            c => String(c.id) === String(moveSel.value)
          )
          if (!targetCh) return
          pushHistory()
          if (!Array.isArray(targetCh.items)) targetCh.items = []
          const [moved] = items.splice(idx, 1)
          targetCh.items.push(moved)
          selectedItemIds.delete(String(it.id))
          selectedItemId = null
          menuPop.hidden = true
          scheduleScriptSave()
          renderAll()
          notifyToast(`「${targetCh.title || '別の章'}」へ移動しました`)
        })

        moveRow.append(moveSel, moveGoBtn)
        menuPop.appendChild(moveRow)
      }

      menuBtn.addEventListener('click', e => {
        e.stopPropagation()
        const isOpen = !menuPop.hidden
        closeAllCardMenus()
        menuPop.hidden = isOpen
      })

      menuWrap.append(menuBtn, menuPop)

      const delBtn = document.createElement('button')
      delBtn.type = 'button'
      delBtn.className = 'card-icon-btn del'
      delBtn.textContent = '✕'
      delBtn.addEventListener('click', e => {
        e.stopPropagation()
        pushHistory()
        items.splice(idx, 1)
        selectedItemIds.delete(String(it.id))
        scheduleScriptSave()
        renderTree()
        renderScriptCards()
        renderPreview()
      })

      actions.append(upBtn, downBtn, menuWrap, delBtn)
      card.appendChild(actions)
      novelContent.appendChild(card)
    })

    if (selectedItemIds.size > 1) {
      const bar = document.createElement('div')
      bar.className = 'multi-select-bar'

      const countEl = document.createElement('span')
      countEl.className = 'multi-select-count'
      countEl.textContent = `${selectedItemIds.size}件選択中`
      bar.appendChild(countEl)

      const moveUpMultiBtn = document.createElement('button')
      moveUpMultiBtn.type = 'button'
      moveUpMultiBtn.className = 'mini-btn'
      moveUpMultiBtn.textContent = '↑ 上へ'
      moveUpMultiBtn.addEventListener('click', () => {
        const indices = items
          .map((x, i) => (selectedItemIds.has(String(x.id)) ? i : -1))
          .filter(i => i !== -1)
        if (indices.length === 0 || indices[0] === 0) return
        pushHistory()
        for (const i of indices) {
          ;[items[i - 1], items[i]] = [items[i], items[i - 1]]
        }
        scheduleScriptSave()
        renderAll()
      })

      const moveDownMultiBtn = document.createElement('button')
      moveDownMultiBtn.type = 'button'
      moveDownMultiBtn.className = 'mini-btn'
      moveDownMultiBtn.textContent = '↓ 下へ'
      moveDownMultiBtn.addEventListener('click', () => {
        const indices = items
          .map((x, i) => (selectedItemIds.has(String(x.id)) ? i : -1))
          .filter(i => i !== -1)
        if (
          indices.length === 0 ||
          indices[indices.length - 1] === items.length - 1
        )
          return
        pushHistory()
        for (let k = indices.length - 1; k >= 0; k--) {
          const i = indices[k]
          ;[items[i], items[i + 1]] = [items[i + 1], items[i]]
        }
        scheduleScriptSave()
        renderAll()
      })

      const dupMultiBtn = document.createElement('button')
      dupMultiBtn.type = 'button'
      dupMultiBtn.className = 'mini-btn'
      dupMultiBtn.textContent = '⧉ 複製'
      dupMultiBtn.addEventListener('click', () => {
        const chosen = getSelectedItemsInOrder(items)
        if (chosen.length === 0) return
        const lastIdx = items.reduce(
          (acc, x, i) => (selectedItemIds.has(String(x.id)) ? i : acc),
          -1
        )
        pushHistory()
        const copies = chosen.map(regenerateIdsDeep)
        items.splice(lastIdx + 1, 0, ...copies)
        selectedItemIds = new Set(copies.map(c => String(c.id)))
        selectedItemId = copies[copies.length - 1]?.id || null
        scheduleScriptSave()
        renderAll()
        notifyToast(`${copies.length}件を複製しました`)
      })

      const copyMultiBtn = document.createElement('button')
      copyMultiBtn.type = 'button'
      copyMultiBtn.className = 'mini-btn'
      copyMultiBtn.textContent = '📄 コピー'
      copyMultiBtn.addEventListener('click', copySelectedCells)

      const cutMultiBtn = document.createElement('button')
      cutMultiBtn.type = 'button'
      cutMultiBtn.className = 'mini-btn'
      cutMultiBtn.textContent = '✂ カット'
      cutMultiBtn.addEventListener('click', cutSelectedCells)

      bar.append(
        moveUpMultiBtn,
        moveDownMultiBtn,
        dupMultiBtn,
        copyMultiBtn,
        cutMultiBtn
      )

      if (copiedItemData) {
        const pasteMultiBtn = document.createElement('button')
        pasteMultiBtn.type = 'button'
        pasteMultiBtn.className = 'mini-btn'
        pasteMultiBtn.textContent = '📥 貼付'
        pasteMultiBtn.addEventListener('click', () => {
          const lastIdx = items.reduce(
            (acc, x, i) => (selectedItemIds.has(String(x.id)) ? i : acc),
            -1
          )
          pasteCellsAt(lastIdx + 1)
        })
        bar.appendChild(pasteMultiBtn)
      }

      if (chapters.length > 1) {
        const moveSel = document.createElement('select')
        moveSel.className = 'card-menu-move-select'
        chapters.forEach((c, cIdx) => {
          if (
            String(c.id) === String(activeChapterId) &&
            branchStack.length === 0
          )
            return
          const opt = document.createElement('option')
          opt.value = c.id
          opt.textContent = c.title || `第${cIdx + 1}章`
          moveSel.appendChild(opt)
        })

        const moveGoBtn = document.createElement('button')
        moveGoBtn.type = 'button'
        moveGoBtn.className = 'card-menu-move-btn'
        moveGoBtn.textContent = '章へ移動'
        moveGoBtn.addEventListener('click', () => {
          const targetCh = chapters.find(
            c => String(c.id) === String(moveSel.value)
          )
          if (!targetCh) return
          const chosen = getSelectedItemsInOrder(items)
          if (chosen.length === 0) return
          pushHistory()
          if (!Array.isArray(targetCh.items)) targetCh.items = []
          targetCh.items.push(...chosen)
          for (let i = items.length - 1; i >= 0; i--) {
            if (selectedItemIds.has(String(items[i].id))) {
              items.splice(i, 1)
            }
          }
          clearMultiSelection()
          selectedItemId = null
          scheduleScriptSave()
          renderAll()
          notifyToast(
            `${chosen.length}件を「${
              targetCh.title || '別の章'
            }」へ移動しました`
          )
        })

        bar.append(moveSel, moveGoBtn)
      }

      const delMultiBtn = document.createElement('button')
      delMultiBtn.type = 'button'
      delMultiBtn.className = 'mini-btn danger'
      delMultiBtn.textContent = '削除'
      delMultiBtn.addEventListener('click', deleteSelectedCells)

      const clearBtn = document.createElement('button')
      clearBtn.type = 'button'
      clearBtn.className = 'mini-btn'
      clearBtn.textContent = '解除'
      clearBtn.addEventListener('click', () => {
        clearMultiSelection()
        renderScriptCards()
      })

      bar.append(delMultiBtn, clearBtn)
      novelContent.appendChild(bar)
    }
  }

  function renderBranchBreadcrumb () {
    if (!branchBreadcrumbBar) return
    const ctx = getCurrentBranchContext()
    const ch = getActiveChapter()
    if (!ctx || !ch) {
      branchBreadcrumbBar.hidden = true
      return
    }
    branchBreadcrumbBar.hidden = false

    const trail = []
    let list = ch.items || []
    for (const frame of branchStack) {
      const b = list.find(
        x => String(x.id) === String(frame.branchId) && x.type === 'branch'
      )
      const r = b?.routes?.find(rt => String(rt.id) === String(frame.routeId))
      if (b && r) {
        trail.push(`${b.title || '分岐'} ＞ ${r.label || 'ルート'}`)
        list = r.items || []
      }
    }
    if (branchBreadcrumbTrail)
      branchBreadcrumbTrail.textContent = `🌿 ${trail.join(' / ')}`

    if (branchMergeFlagSelect) {
      const knownFlags = collectKnownFlagNames()
      branchMergeFlagSelect.innerHTML = ''
      const emptyOpt = document.createElement('option')
      emptyOpt.value = ''
      emptyOpt.textContent = '合流しない'
      branchMergeFlagSelect.appendChild(emptyOpt)
      knownFlags.forEach(fn => {
        const opt = document.createElement('option')
        opt.value = fn
        opt.textContent = `合流: ${fn}`
        if (ctx.route.merge_flag === fn) opt.selected = true
        branchMergeFlagSelect.appendChild(opt)
      })
    }
  }

  function renderEditor () {
    if (activeView === 'title') {
      if (chapterEditHeader) chapterEditHeader.hidden = true
      if (chapterEditorBody) chapterEditorBody.hidden = true
      if (titleScreenEditor) titleScreenEditor.hidden = false

      if (titleMetaSummary) {
        titleMetaSummary.innerHTML = `
                    <div><strong>タイトル：</strong>${escapeHtml(
                      novel.title || '無題の作品'
                    )}</div>
                    <div><strong>サブタイトル：</strong>${escapeHtml(
                      novel.subtitle || '未設定'
                    )}</div>
                    <div><strong>著者：</strong>${escapeHtml(
                      novel.author || '未設定'
                    )}</div>
                    <div><strong>ジャンル：</strong>${escapeHtml(
                      novel.genre || '未設定'
                    )}</div>
                `
      }
      return
    }

    if (titleScreenEditor) titleScreenEditor.hidden = true
    if (chapterEditHeader) chapterEditHeader.hidden = false
    if (chapterEditorBody) chapterEditorBody.hidden = false

    const ch = getActiveChapter()
    const chIdx = chapters.findIndex(
      c => String(c.id) === String(activeChapterId)
    )
    if (chapterNumberBadge)
      chapterNumberBadge.textContent = chIdx >= 0 ? `第${chIdx + 1}話` : '章'
    if (inputChapterTitle) inputChapterTitle.value = ch ? ch.title || '' : ''

    renderBranchBreadcrumb()

    if (cutinCharSelect) {
      cutinCharSelect.innerHTML = ''
      characters
        .filter(c => c.type !== 'prefab' && c.has_cutin)
        .forEach(c => {
          const opt = document.createElement('option')
          opt.value = c.id
          opt.textContent = c.name || '名称未設定'
          cutinCharSelect.appendChild(opt)
        })
    }

    renderSpeakerChips()
    updateComposerStatus()
    renderScriptCards()
  }

  function renderAll () {
    renderTree()
    renderPreview()
    renderEditor()
  }

  function appendItemToActiveChapter (item, insertAfterSelected = false) {
    const ch = getActiveChapter()
    if (!ch) return
    stopAutoplay(true)
    pushHistory()
    const items = getActiveItems()
    const newItem = {
      id: `item_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      ...item
    }

    let insertedAtEnd = true
    if (insertAfterSelected && selectedItemId) {
      const selIdx = items.findIndex(
        x => String(x.id) === String(selectedItemId)
      )
      if (selIdx >= 0 && selIdx < items.length - 1) {
        items.splice(selIdx + 1, 0, newItem)
        insertedAtEnd = false
      } else {
        items.push(newItem)
      }
    } else {
      items.push(newItem)
    }

    selectedItemId = newItem.id
    scheduleScriptSave()
    renderAll()
    requestAnimationFrame(() => {
      if (insertedAtEnd) {
        if (novelContent) novelContent.scrollTop = novelContent.scrollHeight
        if (chatStream) chatStream.scrollTop = chatStream.scrollHeight
      } else {
        scrollCardToItem(newItem.id)
        scrollPreviewToItem(newItem.id)
      }
    })
  }

  function sendComposerText (insertAfterSelected = false) {
    if (!scriptInput) return
    const text = scriptInput.value.trim()
    if (!text) return

    if (currentMode === 'narration' || currentMode === 'system') {
      appendItemToActiveChapter(
        { type: currentMode, text },
        insertAfterSelected
      )
    } else {
      const c = getCharacterById(selectedCharId) || characters[0]
      if (!c) return
      appendItemToActiveChapter(
        {
          type: currentMode,
          character_id: c.id,
          prefab_num:
            c.type === 'prefab'
              ? inputPrefabNum
                ? Number(inputPrefabNum.value) || 1
                : 1
              : 1,
          text
        },
        insertAfterSelected
      )
    }

    scriptInput.value = ''
    autoResizeTextarea(scriptInput)
    updateComposerLivePreview()
    scriptInput.focus()
  }

  function setComposerMode (mode) {
    const validModes = ['speech', 'thought', 'narration', 'system']
    if (!validModes.includes(mode)) return
    currentMode = mode
    if (modeToggleRow) {
      modeToggleRow.querySelectorAll('.mode-pill').forEach(b => {
        b.classList.toggle('is-active', b.dataset.mode === mode)
      })
    }
    renderSpeakerChips()
    updateComposerStatus()
    const labelMap = {
      speech: 'セリフ',
      thought: '心の声',
      narration: 'ナレーション',
      system: 'システム'
    }
    notifyToast(`種類：${labelMap[mode]}`)
  }

  function selectSpeakerByIndex (idx) {
    if (currentMode !== 'speech' && currentMode !== 'thought') {
      setComposerMode('speech')
    }
    const visible = getVisibleSpeakerChars()
    const target = visible[idx]
    if (!target) return false
    selectedCharId = target.id
    renderSpeakerChips()
    updateComposerStatus()
    notifyToast(`話者：${target.chat_name || target.name}`)
    return true
  }

  function selectAdjacentCard (delta) {
    const items = getActiveItems()
    if (!Array.isArray(items) || items.length === 0) return false
    let idx = items.findIndex(x => String(x.id) === String(selectedItemId))
    if (idx === -1) {
      idx = delta > 0 ? 0 : items.length - 1
    } else {
      idx = Math.max(0, Math.min(items.length - 1, idx + delta))
    }
    selectedItemId = items[idx].id
    lastClickedItemId = selectedItemId
    renderTree()
    renderScriptCards()
    scrollCardToItem(selectedItemId)
    scrollPreviewToItem(selectedItemId)
    return true
  }

  function moveSelectedCard (delta) {
    const items = getActiveItems()
    if (!Array.isArray(items) || !selectedItemId) return false
    const idx = items.findIndex(x => String(x.id) === String(selectedItemId))
    const nextIdx = idx + delta
    if (idx < 0 || nextIdx < 0 || nextIdx >= items.length) return false
    pushHistory()
    ;[items[idx], items[nextIdx]] = [items[nextIdx], items[idx]]
    scheduleScriptSave()
    renderTree()
    renderScriptCards()
    renderPreview()
    scrollCardToItem(selectedItemId)
    notifyToast(delta < 0 ? 'カードを上に移動' : 'カードを下に移動')
    return true
  }

  function duplicateSelectedCard () {
    const items = getActiveItems()
    if (!Array.isArray(items) || !selectedItemId) return false
    const idx = items.findIndex(x => String(x.id) === String(selectedItemId))
    if (idx < 0) return false
    pushHistory()
    const copy = regenerateIdsDeep(items[idx])
    items.splice(idx + 1, 0, copy)
    selectedItemId = copy.id
    scheduleScriptSave()
    renderAll()
    scrollCardToItem(copy.id)
    notifyToast('カードを複製')
    return true
  }

  function switchChapterByDelta (delta) {
    if (chapters.length === 0) return false
    stopAutoplay(true)
    const curIdx = chapters.findIndex(
      c => String(c.id) === String(activeChapterId)
    )
    const baseIdx = curIdx >= 0 ? curIdx : 0
    const nextIdx = (baseIdx + delta + chapters.length) % chapters.length
    activeView = 'chapter'
    activeChapterId = chapters[nextIdx].id
    branchStack = []
    clearMultiSelection()
    autoShownIllustIds.clear()
    selectedItemId = null
    renderAll()
    notifyToast(`${chapters[nextIdx].title || `第${nextIdx + 1}章`}`)
    return true
  }

  function createNewChapter () {
    stopAutoplay(true)
    pushHistory()
    const nextNum = chapters.length + 1
    const created = {
      id: `ch_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title: `第${nextNum}章`,
      items: []
    }
    chapters.push(created)
    activeView = 'chapter'
    activeChapterId = created.id
    branchStack = []
    clearMultiSelection()
    selectedItemId = null
    scheduleScriptSave()
    renderAll()
    notifyToast(`「${created.title}」を追加`)
  }

  function openFindReplaceModal () {
    let overlay = document.getElementById('create-find-replace-modal')
    if (overlay) {
      overlay.style.display = 'flex'
      const inp = overlay.querySelector('#fr-find-input')
      if (inp) {
        inp.focus()
        inp.select()
      }
      return
    }

    overlay = document.createElement('div')
    overlay.id = 'create-find-replace-modal'
    Object.assign(overlay.style, {
      position: 'fixed',
      inset: '0',
      background: 'rgba(6, 9, 16, 0.72)',
      backdropFilter: 'blur(4px)',
      zIndex: '9998',
      display: 'flex',
      alignItems: 'flex-start',
      justifyContent: 'center',
      paddingTop: '12vh'
    })

    overlay.innerHTML = `
            <div style="width:100%;max-width:400px;background:#0f172a;border:1px solid #4f46e5;border-radius:12px;padding:14px 16px;display:flex;flex-direction:column;gap:9px;box-shadow:0 20px 50px rgba(0,0,0,0.75);">
                <div style="display:flex;justify-content:space-between;align-items:center;">
                    <strong style="font-size:13.5px;color:#f8fafc;">全章検索・一括置換</strong>
                    <button type="button" id="fr-close-btn" style="border:1px solid #334155;border-radius:6px;background:#1e293b;color:#cbd5e1;padding:3px 9px;font-size:11px;cursor:pointer;">閉じる</button>
                </div>
                <input type="text" id="fr-find-input" placeholder="検索する文字列..." style="width:100%;padding:7px 10px;border-radius:7px;border:1px solid #334155;background:#1e293b;color:#f8fafc;font-size:12.5px;">
                <input type="text" id="fr-replace-input" placeholder="置換後の文字列..." style="width:100%;padding:7px 10px;border-radius:7px;border:1px solid #334155;background:#1e293b;color:#f8fafc;font-size:12.5px;">
                <div id="fr-status" style="font-size:11px;color:#94a3b8;min-height:16px;"></div>
                <div style="display:flex;justify-content:flex-end;gap:6px;">
                    <button type="button" id="fr-count-btn" class="mini-btn">件数確認</button>
                    <button type="button" id="fr-replace-all-btn" class="mini-btn accent">全章一括置換</button>
                </div>
            </div>
        `

    const findInput = overlay.querySelector('#fr-find-input')
    const replaceInput = overlay.querySelector('#fr-replace-input')
    const statusEl = overlay.querySelector('#fr-status')
    const closeBtn = overlay.querySelector('#fr-close-btn')
    const countBtn = overlay.querySelector('#fr-count-btn')
    const replaceAllBtn = overlay.querySelector('#fr-replace-all-btn')

    function closeModal () {
      overlay.style.display = 'none'
    }

    function countMatches (keyword) {
      if (!keyword) return 0
      let count = 0
      const walk = list => {
        if (!Array.isArray(list)) return
        list.forEach(it => {
          if (typeof it.text === 'string' && it.text.includes(keyword)) {
            count += it.text.split(keyword).length - 1
          }
          if (it.type === 'branch' && Array.isArray(it.routes)) {
            it.routes.forEach(rt => walk(rt.items))
          }
        })
      }
      chapters.forEach(ch => walk(ch.items))
      return count
    }

    countBtn.addEventListener('click', () => {
      const q = findInput.value
      const total = countMatches(q)
      statusEl.textContent = q
        ? `全章で ${total} 件一致`
        : '検索文字を入力してください'
    })

    replaceAllBtn.addEventListener('click', () => {
      const q = findInput.value
      const rep = replaceInput.value
      if (!q) {
        statusEl.textContent = '検索文字を入力してください'
        return
      }
      const total = countMatches(q)
      if (total === 0) {
        statusEl.textContent = '一致する箇所がありません'
        return
      }
      pushHistory()
      const walkReplace = list => {
        if (!Array.isArray(list)) return
        list.forEach(it => {
          if (typeof it.text === 'string' && it.text.includes(q)) {
            it.text = it.text.split(q).join(rep)
          }
          if (it.type === 'branch' && Array.isArray(it.routes)) {
            it.routes.forEach(rt => walkReplace(rt.items))
          }
        })
      }
      chapters.forEach(ch => walkReplace(ch.items))
      scheduleScriptSave()
      renderAll()
      statusEl.textContent = `${total} 件を置換しました`
      notifyToast(`${total} 件置換しました`)
    })

    closeBtn.addEventListener('click', closeModal)
    overlay.addEventListener('click', e => {
      if (e.target === overlay) closeModal()
    })
    overlay.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        closeModal()
      }
    })

    document.body.appendChild(overlay)
    findInput.focus()
  }

  function undoCreate () {
    if (undoStack.length === 0) return false
    stopAutoplay(true)
    redoStack.push(JSON.stringify(chapters))
    chapters = JSON.parse(undoStack.pop())
    if (!getActiveChapter()) {
      activeChapterId = chapters[0] ? chapters[0].id : null
      branchStack = []
    }
    clearMultiSelection()
    updateHistoryButtons()
    scheduleScriptSave()
    renderAll()
    notifyToast('元に戻しました')
    return true
  }

  function redoCreate () {
    if (redoStack.length === 0) return false
    stopAutoplay(true)
    undoStack.push(JSON.stringify(chapters))
    chapters = JSON.parse(redoStack.pop())
    if (!getActiveChapter()) {
      activeChapterId = chapters[0] ? chapters[0].id : null
      branchStack = []
    }
    clearMultiSelection()
    updateHistoryButtons()
    scheduleScriptSave()
    renderAll()
    notifyToast('やり直しました')
    return true
  }

  if (window.AppUndo && typeof window.AppUndo.setHandlers === 'function') {
    window.AppUndo.setHandlers({
      onUndo: undoCreate,
      onRedo: redoCreate
    })
  }

  document.addEventListener('app:save', saveScriptNow)

  if (undoBtn) undoBtn.addEventListener('click', undoCreate)
  if (redoBtn) redoBtn.addEventListener('click', redoCreate)

  if (branchBackBtn) {
    branchBackBtn.addEventListener('click', () => {
      if (branchStack.length === 0) return
      branchStack.pop()
      selectedItemId = null
      clearMultiSelection()
      renderAll()
    })
  }

  if (branchMergeFlagSelect) {
    branchMergeFlagSelect.addEventListener('change', () => {
      const ctx = getCurrentBranchContext()
      if (!ctx) return
      pushHistory()
      ctx.route.merge_flag = branchMergeFlagSelect.value
      scheduleScriptSave()
      renderTree()
      renderPreview()
    })
  }

  if (insertBranchBtn) {
    insertBranchBtn.addEventListener('click', () => {
      appendItemToActiveChapter({
        type: 'branch',
        title: 'どうする？',
        routes: [
          {
            id: `rt_${Date.now()}_1`,
            label: '選択肢1',
            merge_flag: '',
            items: []
          },
          {
            id: `rt_${Date.now()}_2`,
            label: '選択肢2',
            merge_flag: '',
            items: []
          }
        ]
      })
    })
  }

  if (modeToggleRow) {
    modeToggleRow.querySelectorAll('.mode-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        setComposerMode(btn.dataset.mode)
        if (scriptInput) scriptInput.focus()
      })
    })
  }

  if (prefabNumMinus && inputPrefabNum) {
    prefabNumMinus.addEventListener('click', () => {
      const cur = Math.max(1, (Number(inputPrefabNum.value) || 1) - 1)
      inputPrefabNum.value = cur
      updateComposerStatus()
    })
  }

  if (prefabNumPlus && inputPrefabNum) {
    prefabNumPlus.addEventListener('click', () => {
      const cur = Math.min(99, (Number(inputPrefabNum.value) || 1) + 1)
      inputPrefabNum.value = cur
      updateComposerStatus()
    })
  }

  if (inputPrefabNum)
    inputPrefabNum.addEventListener('input', updateComposerStatus)

  if (toggleAllCharsBtn && allCharsDrawer) {
    toggleAllCharsBtn.addEventListener('click', () => {
      const isOpen = !allCharsDrawer.hidden
      allCharsDrawer.hidden = isOpen
      toggleAllCharsBtn.classList.toggle('is-open', !isOpen)
    })
  }

  if (charDrawerSearch)
    charDrawerSearch.addEventListener('input', renderSpeakerChips)

  if (sendScriptBtn)
    sendScriptBtn.addEventListener('click', () => sendComposerText(false))
  if (scriptInput) {
    scriptInput.addEventListener('input', () => {
      autoResizeTextarea(scriptInput)
      updateComposerLivePreview()
    })
    scriptInput.addEventListener('keydown', e => {
      if (e.isComposing || isGlobalModalOpen()) return
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault()
        e.stopPropagation()
        sendComposerText(e.ctrlKey || e.metaKey)
      }
    })
  }

  function insertHelperText (before, after = '', cursorOffset = 0) {
    if (!scriptInput) return
    const start = scriptInput.selectionStart
    const end = scriptInput.selectionEnd
    const val = scriptInput.value
    const selected = val.slice(start, end)
    scriptInput.value =
      val.slice(0, start) + before + selected + after + val.slice(end)
    scriptInput.focus()
    const cursor =
      start + before.length + selected.length + after.length + cursorOffset
    scriptInput.setSelectionRange(cursor, cursor)
    autoResizeTextarea(scriptInput)
    updateComposerLivePreview()
  }

  helperBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const text = btn.dataset.insert || ''
      const offset = Number(btn.dataset.cursorOffset) || 0
      insertHelperText(text, '', offset)
    })
  })

  function hueToHex (hue) {
    const normalizedHue = ((Number(hue) % 360) + 360) % 360
    const chroma = 0.75
    const lightness = 0.58
    const x = chroma * (1 - Math.abs((normalizedHue / 60) % 2 - 1))
    const m = lightness - chroma / 2
    const [r, g, b] =
      normalizedHue < 60
        ? [chroma, x, 0]
        : normalizedHue < 120
        ? [x, chroma, 0]
        : normalizedHue < 180
        ? [0, chroma, x]
        : normalizedHue < 240
        ? [0, x, chroma]
        : normalizedHue < 300
        ? [x, 0, chroma]
        : [chroma, 0, x]
    return `#${[r, g, b]
      .map(value =>
        Math.round((value + m) * 255)
          .toString(16)
          .padStart(2, '0')
      )
      .join('')}`
  }

  function updateHueColorPreview (slider, preview) {
    if (!slider || !preview) return ''
    const color = hueToHex(slider.value)
    preview.style.backgroundColor = color
    preview.title = color
    return color
  }

  function renderRubyCharacterColors () {
    if (!rubyCharColorOptions) return
    rubyCharColorOptions.innerHTML = ''
    const seen = new Set()
    characters
      .filter(c => c.type !== 'prefab' && c.theme_color)
      .forEach(char => {
        const color = char.theme_color.toLowerCase()
        if (seen.has(color)) return
        seen.add(color)
        const button = document.createElement('button')
        button.type = 'button'
        button.className = 'color-swatch-btn'
        button.style.backgroundColor = char.theme_color
        button.title = `${char.chat_name || char.name || 'キャラクター'} ${char.theme_color}`
        button.setAttribute('aria-label', button.title)
        button.addEventListener('click', () => {
          rubySelectedColor = char.theme_color
          rubyColorPreview?.classList.remove('is-normal-color')
          if (rubyColorPreview) {
            rubyColorPreview.style.backgroundColor = rubySelectedColor
            rubyColorPreview.title = rubySelectedColor
          }
          rubyColorSlider.value = '210'
        })
        rubyCharColorOptions.appendChild(button)
      })
  }

  function setRubyColorToNormal () {
    rubySelectedColor = null
    if (rubyColorPreview) {
      rubyColorPreview.classList.add('is-normal-color')
      rubyColorPreview.style.backgroundColor = 'transparent'
      rubyColorPreview.title = '通常色'
    }
  }

  if (customTextColorInput && customTextColorPreview) {
    const updateCustomTextColor = () =>
      updateHueColorPreview(customTextColorInput, customTextColorPreview)
    customTextColorInput.addEventListener('input', updateCustomTextColor)
    updateCustomTextColor()
  }

  if (insertRubyBtn && rubyPopover) {
    insertRubyBtn.addEventListener('click', () => {
      if (colorPopover) colorPopover.hidden = true
      rubySelectionStart = scriptInput ? scriptInput.selectionStart : 0
      rubySelectionEnd = scriptInput ? scriptInput.selectionEnd : 0
      const selectedText = scriptInput
        ? scriptInput.value.slice(rubySelectionStart, rubySelectionEnd)
        : ''
      if (rubyBaseInput) rubyBaseInput.value = selectedText
      if (rubyReadingInput) rubyReadingInput.value = ''
      if (rubyColorSlider) rubyColorSlider.value = '210'
      setRubyColorToNormal()
      renderRubyCharacterColors()
      rubyPopover.classList.remove('is-align-right')
      rubyPopover.hidden = false
      requestAnimationFrame(() => {
        const popoverRect = rubyPopover.getBoundingClientRect()
        if (popoverRect.right > window.innerWidth - 12) {
          rubyPopover.classList.add('is-align-right')
        }
      })
      rubyBaseInput?.focus()
    })
  }

  if (rubyColorSlider) {
    rubyColorSlider.addEventListener('input', () => {
      rubySelectedColor = updateHueColorPreview(rubyColorSlider, rubyColorPreview)
      rubyColorPreview?.classList.remove('is-normal-color')
    })
  }

  if (rubyNormalColorBtn) {
    rubyNormalColorBtn.addEventListener('click', setRubyColorToNormal)
  }

  if (cancelRubyBtn && rubyPopover) {
    cancelRubyBtn.addEventListener('click', () => {
      rubyPopover.hidden = true
    })
  }

  if (applyRubyBtn && rubyPopover && scriptInput) {
    applyRubyBtn.addEventListener('click', () => {
      const base = (rubyBaseInput?.value || '').trim()
      const reading = (rubyReadingInput?.value || '').trim()
      if (!base || !reading) {
        notifyToast('ルビをつける文字とルビを入力してください')
        return
      }
      if (/[｜|《》\n]/.test(base) || /[｜|《》\n]/.test(reading)) {
        notifyToast('ルビには「｜」「《」「》」を使えません')
        return
      }
      const rubyTag = `｜${base}《${reading}${
        rubySelectedColor ? `｜${rubySelectedColor}` : ''
      }》`
      const value = scriptInput.value
      scriptInput.value =
        value.slice(0, rubySelectionStart) +
        rubyTag +
        value.slice(rubySelectionEnd)
      const cursor = rubySelectionStart + rubyTag.length
      scriptInput.focus()
      scriptInput.setSelectionRange(cursor, cursor)
      autoResizeTextarea(scriptInput)
      updateComposerLivePreview()
      rubyPopover.hidden = true
    })
  }

  function renderColorPalette () {
    if (!charColorChips) return
    charColorChips.innerHTML = ''
    const charColors = characters
      .filter(c => c.type !== 'prefab' && c.theme_color)
      .map(c => ({ hex: c.theme_color, label: c.chat_name || c.name || '' }))
    const seen = new Set()
    charColors.forEach(({ hex, label }) => {
      if (seen.has(hex.toLowerCase())) return
      seen.add(hex.toLowerCase())
      const btn = document.createElement('button')
      btn.type = 'button'
      btn.className = 'color-swatch-btn'
      btn.style.backgroundColor = hex
      btn.title = label ? `${label} ${hex}` : hex
      btn.addEventListener('click', () => applyTextColorTag(hex))
      charColorChips.appendChild(btn)
    })
  }

  function applyTextColorTag (hex) {
    if (!scriptInput) return
    const start = scriptInput.selectionStart
    const end = scriptInput.selectionEnd
    const hasSelection = start !== end
    insertHelperText(`｛${hex}｜`, '｝', hasSelection ? 0 : -1)
    if (colorPopover) colorPopover.hidden = true
  }

  function applyNormalTextColorTag () {
    if (!scriptInput) return
    insertHelperText('｛通常色｜', '｝', -1)
    if (colorPopover) colorPopover.hidden = true
  }

  if (openColorPopoverBtn && colorPopover) {
    openColorPopoverBtn.addEventListener('click', () => {
      if (changePopover) changePopover.hidden = true
      const isOpen = !colorPopover.hidden
      if (!isOpen) renderColorPalette()
      colorPopover.hidden = isOpen
    })
  }

  if (applyCustomColorBtn && customTextColorInput) {
    applyCustomColorBtn.addEventListener('click', () => {
      applyTextColorTag(
        updateHueColorPreview(customTextColorInput, customTextColorPreview)
      )
    })
  }

  if (applyNormalTextColorBtn) {
    applyNormalTextColorBtn.addEventListener('click', applyNormalTextColorTag)
  }

  if (closeColorPopoverBtn && colorPopover) {
    closeColorPopoverBtn.addEventListener('click', () => {
      colorPopover.hidden = true
    })
  }

  function syncChangeTriggerUI () {
    const type =
      [...changeTimingOptions].find(option => option.checked)?.value || 'flag'
    if (changeFlagFields) changeFlagFields.hidden = type !== 'flag'
    if (changeCutinFields) changeCutinFields.hidden = type !== 'cutin'
    changeTimingOptions.forEach(option => {
      option.closest('.mode-pill')?.classList.toggle('is-active', option.checked)
    })
  }

  function populateChangeCutinChars () {
    if (!changeCutinCharSelect) return
    changeCutinCharSelect.innerHTML = ''
    characters
      .filter(c => c.type !== 'prefab')
      .forEach(c => {
        const opt = document.createElement('option')
        opt.value = c.id
        opt.textContent = c.chat_name || c.name || '名称未設定'
        changeCutinCharSelect.appendChild(opt)
      })
  }

  function populateExistingFlagDatalist () {
    if (!existingFlagNamesList) return
    existingFlagNamesList.innerHTML = ''
    collectKnownFlagNames().forEach(name => {
      const opt = document.createElement('option')
      opt.value = name
      existingFlagNamesList.appendChild(opt)
    })
  }

  changeTimingOptions.forEach(option =>
    option.addEventListener('change', syncChangeTriggerUI)
  )

  if (changeColorResetBtn && changeColorInput) {
    changeColorResetBtn.addEventListener('click', () => {
      changeColorInput.value = DEFAULT_TEXT_COLOR
    })
  }

  if (openChangePopoverBtn && changePopover && scriptInput) {
    openChangePopoverBtn.addEventListener('click', () => {
      if (colorPopover) colorPopover.hidden = true
      const isOpen = !changePopover.hidden
      if (!isOpen) {
        changeSelectionStart = scriptInput.selectionStart
        changeSelectionEnd = scriptInput.selectionEnd
        const selectedText = scriptInput.value.slice(
          changeSelectionStart,
          changeSelectionEnd
        )
        if (changeBeforeInput) changeBeforeInput.value = selectedText
        if (changeAfterInput) changeAfterInput.value = ''
        if (changeColorInput) changeColorInput.value = DEFAULT_TEXT_COLOR
        changeTimingOptions.forEach(option => {
          option.checked = option.value === 'flag'
        })
        if (changeFlagNameInput) changeFlagNameInput.value = ''
        populateExistingFlagDatalist()
        populateChangeCutinChars()
        syncChangeTriggerUI()
      }
      changePopover.hidden = isOpen
    })
  }

  if (cancelChangeBtn && changePopover) {
    cancelChangeBtn.addEventListener('click', () => {
      changePopover.hidden = true
    })
  }

  if (applyChangeBtn && changePopover && scriptInput) {
    applyChangeBtn.addEventListener('click', () => {
      const beforeText = (
        changeBeforeInput ? changeBeforeInput.value : ''
      ).trim()
      const afterText = (changeAfterInput ? changeAfterInput.value : '').trim()
      const color = changeColorInput
        ? changeColorInput.value || DEFAULT_TEXT_COLOR
        : DEFAULT_TEXT_COLOR
      const triggerType =
        [...changeTimingOptions].find(option => option.checked)?.value || 'flag'

      if (!beforeText || !afterText) {
        notifyToast('変化前と変化後のセリフを入力してください')
        return
      }

      let tag = ''
      if (triggerType === 'cutin') {
        const charId = changeCutinCharSelect ? changeCutinCharSelect.value : ''
        if (!charId) {
          notifyToast('キャラを選択してください')
          return
        }
        tag = `｛${charId}｜${beforeText}→${afterText}｝`
      } else {
        const flagName = (
          changeFlagNameInput ? changeFlagNameInput.value : ''
        ).trim()
        if (!flagName) {
          notifyToast('ポイント名を入力してください')
          return
        }
        tag = `｛${color}｜${beforeText}→${afterText}｜${flagName}｝`
      }

      const val = scriptInput.value
      scriptInput.value =
        val.slice(0, changeSelectionStart) + tag + val.slice(changeSelectionEnd)
      const nextCursor = changeSelectionStart + tag.length
      scriptInput.focus()
      scriptInput.setSelectionRange(nextCursor, nextCursor)
      autoResizeTextarea(scriptInput)
      updateComposerLivePreview()
      changePopover.hidden = true
    })
  }

  function renderFlagChoiceList () {
    if (!flagChoiceList) return
    flagChoiceList.innerHTML = ''
    const names = collectKnownFlagNames()
    if (names.length === 0) {
      const empty = document.createElement('div')
      empty.style.fontSize = '11px'
      empty.style.color = 'var(--text-sub)'
      empty.textContent = '登録されたポイントはありません'
      flagChoiceList.appendChild(empty)
      return
    }
    names.forEach(name => {
      const btn = document.createElement('button')
      btn.type = 'button'
      btn.className = 'flag-choice-btn'
      btn.textContent = `🚩 ${name}`
      btn.addEventListener('click', () => {
        appendItemToActiveChapter({ type: 'flag', flag_name: name })
        if (flagPopover) flagPopover.hidden = true
      })
      flagChoiceList.appendChild(btn)
    })
  }

  if (openFlagPopoverBtn && flagPopover) {
    openFlagPopoverBtn.addEventListener('click', () => {
      if (bgPopover) bgPopover.hidden = true
      if (illustPopover) illustPopover.hidden = true
      const isOpen = !flagPopover.hidden
      if (!isOpen) renderFlagChoiceList()
      flagPopover.hidden = isOpen
    })
  }

  if (cancelFlagBtn && flagPopover) {
    cancelFlagBtn.addEventListener('click', () => {
      flagPopover.hidden = true
    })
  }

  if (insertNewFlagBtn && inputNewFlagName) {
    insertNewFlagBtn.addEventListener('click', () => {
      const name = inputNewFlagName.value.trim()
      if (!name) return
      appendItemToActiveChapter({ type: 'flag', flag_name: name })
      inputNewFlagName.value = ''
      if (flagPopover) flagPopover.hidden = true
    })
  }

  if (insertCutinBtn && cutinCharSelect) {
    insertCutinBtn.addEventListener('click', () => {
      const charId = cutinCharSelect.value
      if (!charId) return
      appendItemToActiveChapter({ type: 'cutin', character_id: charId })
    })
  }

  if (insertDividerBtn) {
    insertDividerBtn.addEventListener('click', () => {
      appendItemToActiveChapter({ type: 'divider' })
    })
  }

  if (openBgPopoverBtn && bgPopover) {
    openBgPopoverBtn.addEventListener('click', () => {
      if (illustPopover) illustPopover.hidden = true
      if (flagPopover) flagPopover.hidden = true
      bgPopover.hidden = !bgPopover.hidden
    })
  }
  if (cancelBgBtn && bgPopover) {
    cancelBgBtn.addEventListener('click', () => {
      bgPopover.hidden = true
    })
  }
  if (selectBgFileBtn && bgFileInput) {
    selectBgFileBtn.addEventListener('click', () => bgFileInput.click())
  }
  if (bgFileInput) {
    bgFileInput.addEventListener('change', async e => {
      const file = e.target.files[0]
      if (!file) return
      try {
        draftBgImage = await window.AppUtils.resizeImage(file, 1280, 1280, 0.85)
        if (bgPreviewBox) {
          bgPreviewBox.style.backgroundImage = `url("${draftBgImage}")`
          bgPreviewBox.textContent = ''
        }
        if (insertBgBtn) insertBgBtn.disabled = false
      } catch (err) {
        console.error('背景画像のリサイズに失敗:', err)
        notifyToast('画像の読み込みに失敗しました')
      }
      bgFileInput.value = ''
    })
  }
  if (inputBgOpacity && bgOpacityVal) {
    inputBgOpacity.addEventListener('input', () => {
      bgOpacityVal.textContent = `${Math.round(
        Number(inputBgOpacity.value) * 100
      )}%`
    })
  }
  if (insertBgClearBtn && bgPopover) {
    insertBgClearBtn.addEventListener('click', () => {
      appendItemToActiveChapter({
        type: 'background',
        bg_image: '',
        bg_scope: 'until_next',
        bg_opacity: 0
      })
      bgPopover.hidden = true
    })
  }
  if (insertBgBtn && bgPopover) {
    insertBgBtn.addEventListener('click', () => {
      if (!draftBgImage) return
      appendItemToActiveChapter({
        type: 'background',
        bg_image: draftBgImage,
        bg_scope: selectBgScope
          ? selectBgScope.value || 'until_next'
          : 'until_next',
        bg_opacity: inputBgOpacity ? Number(inputBgOpacity.value) || 0.2 : 0.2
      })
      bgPopover.hidden = true
    })
  }

  if (openIllustPopoverBtn && illustPopover) {
    openIllustPopoverBtn.addEventListener('click', () => {
      if (bgPopover) bgPopover.hidden = true
      if (flagPopover) flagPopover.hidden = true
      illustPopover.hidden = !illustPopover.hidden
    })
  }
  if (cancelIllustBtn && illustPopover) {
    cancelIllustBtn.addEventListener('click', () => {
      illustPopover.hidden = true
    })
  }
  if (selectIllustFileBtn && illustFileInput) {
    selectIllustFileBtn.addEventListener('click', () => illustFileInput.click())
  }
  if (illustFileInput) {
    illustFileInput.addEventListener('change', async e => {
      const file = e.target.files[0]
      if (!file) return
      try {
        draftIllustImage = await window.AppUtils.resizeImage(file, 1280, 1280, 0.85)
        if (illustPreviewBox) {
          illustPreviewBox.style.backgroundImage = `url("${draftIllustImage}")`
          illustPreviewBox.textContent = ''
        }
        if (insertIllustBtn) insertIllustBtn.disabled = false
      } catch (err) {
        console.error('挿絵のリサイズに失敗:', err)
        notifyToast('画像の読み込みに失敗しました')
      }
      illustFileInput.value = ''
    })
  }
  if (insertIllustBtn && illustPopover) {
    insertIllustBtn.addEventListener('click', () => {
      if (!draftIllustImage) return
      appendItemToActiveChapter({
        type: 'illustration',
        illust_image: draftIllustImage,
        illust_title: inputIllustTitle ? inputIllustTitle.value.trim() : '',
        illust_trigger: selectIllustTrigger
          ? selectIllustTrigger.value || 'auto'
          : 'auto'
      })
      if (inputIllustTitle) inputIllustTitle.value = ''
      illustPopover.hidden = true
    })
  }

  if (pvCutinOverlay) {
    pvCutinOverlay.addEventListener('click', () => {
      pvCutinOverlay.hidden = true
      resumeAutoplayAfterOverlay()
    })
  }

  if (pvIllustOverlay) {
    pvIllustOverlay.addEventListener('click', () => {
      pvIllustOverlay.hidden = true
      resumeAutoplayAfterOverlay()
    })
  }

  if (pvAvatarZoomModal) {
    pvAvatarZoomModal.addEventListener('click', () => {
      pvAvatarZoomModal.hidden = true
      if (
        (!pvCutinOverlay || pvCutinOverlay.hidden) &&
        (!pvIllustOverlay || pvIllustOverlay.hidden)
      ) {
        resumeAutoplayAfterOverlay()
      }
    })
  }

  if (pvChapterTrigger && pvChapterDropdown) {
    pvChapterTrigger.addEventListener('click', () => {
      const isOpen = !pvChapterDropdown.hidden
      pvChapterDropdown.hidden = isOpen
      pvChapterTrigger.classList.toggle('is-open', !isOpen)
    })
  }

  if (pvMenuBtn && pvSidebarMenu) {
    pvMenuBtn.addEventListener('click', () => {
      pvMenuBtn.classList.toggle('open')
      pvSidebarMenu.classList.toggle('open')
    })
  }

  if (pvProfilesToggle) {
    pvProfilesToggle.addEventListener('click', () => {
      pvProfilesToggle.classList.toggle('expanded')
    })
  }

  if (pvExt.pvAutoplayToggle) {
    pvExt.pvAutoplayToggle.addEventListener('click', () => {
      pvExt.pvAutoplayToggle.classList.toggle('expanded')
    })
  }

  if (pvExt.pvCheckpointToggle) {
    pvExt.pvCheckpointToggle.addEventListener('click', () => {
      pvExt.pvCheckpointToggle.classList.toggle('expanded')
    })
  }

  if (pvExt.pvBackTitleBtn) {
    pvExt.pvBackTitleBtn.addEventListener('click', () => {
      stopAutoplay(true)
      activeView = 'title'
      branchStack = []
      clearMultiSelection()
      renderAll()
    })
  }

  if (pvExt.pvAutoBtn) {
    pvExt.pvAutoBtn.addEventListener('click', toggleAutoplay)
  }

  pvExt.pvDisplayModeBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      pvSettings.displayMode = btn.dataset.pvDisplayMode
      savePvSettings()
      syncPvSettingsUI()
    })
  })

  if (pvExt.pvCharSpeedRange) {
    pvExt.pvCharSpeedRange.addEventListener('input', () => {
      pvSettings.charSpeed = Number(pvExt.pvCharSpeedRange.value)
      savePvSettings()
      syncPvSettingsUI()
    })
  }

  if (pvExt.pvLineDelayRange) {
    pvExt.pvLineDelayRange.addEventListener('input', () => {
      pvSettings.lineDelay = Number(pvExt.pvLineDelayRange.value)
      savePvSettings()
      syncPvSettingsUI()
    })
  }

  if (pvExt.pvRestartAutoBtn) {
    pvExt.pvRestartAutoBtn.addEventListener('click', () => {
      if (pvMenuBtn) pvMenuBtn.classList.remove('open')
      if (pvSidebarMenu) pvSidebarMenu.classList.remove('open')
      startAutoplay(true)
    })
  }

  if (pvExt.pvResetUnlockBtn) {
    pvExt.pvResetUnlockBtn.addEventListener('click', () => {
      stopAutoplay(true)
      unlockedCharIds.clear()
      triggeredFlagIds.clear()
      autoShownIllustIds.clear()
      renderPreview()
      notifyToast('ロック状態とフラグ履歴をリセットしました')
    })
  }

  if (pvExt.pvSaveCheckpointBtn) {
    pvExt.pvSaveCheckpointBtn.addEventListener('click', () => {
      const ch = getActiveChapter()
      if (!ch) return
      const anchor = getVisibleAnchorInPreview()
      const defaultName = `しおり ${checkpoints.length + 1}`
      const inputName = prompt('チェックポイント名', defaultName)
      if (inputName === null) return
      checkpoints.unshift({
        id: `cp_${Date.now()}`,
        name: inputName.trim() || defaultName,
        chapterId: ch.id,
        chapterTitle: ch.title || '章',
        itemId: anchor.itemId,
        snippet: anchor.snippet,
        scrollTop: chatStream ? chatStream.scrollTop : 0
      })
      saveCheckpoints()
      renderCheckpoints()
      notifyToast('チェックポイントを保存しました')
    })
  }

  if (tpStartBtn) {
    tpStartBtn.addEventListener('click', () => {
      activeView = 'chapter'
      if (!activeChapterId && chapters[0]) activeChapterId = chapters[0].id
      branchStack = []
      clearMultiSelection()
      renderAll()
    })
  }

  if (editTitleHomeBtn) {
    editTitleHomeBtn.addEventListener('click', () => {
      window.location.href = `/home/home.html?id=${encodeURIComponent(
        novelId || ''
      )}`
    })
  }

  if (goFirstChapterBtn) {
    goFirstChapterBtn.addEventListener('click', () => {
      activeView = 'chapter'
      if (!activeChapterId && chapters[0]) activeChapterId = chapters[0].id
      branchStack = []
      clearMultiSelection()
      renderAll()
    })
  }

  if (chatStream) {
    chatStream.addEventListener('scroll', () => {
      updatePreviewBackgroundByScroll()
      checkAutoIllustrationByScroll()
    })
  }

  if (treeSearchInput) treeSearchInput.addEventListener('input', renderTree)

  if (inputChapterTitle) {
    inputChapterTitle.addEventListener('input', () => {
      const ch = getActiveChapter()
      if (!ch) return
      ch.title = inputChapterTitle.value
      renderTree()
      renderPreview()
      scheduleScriptSave()
    })
  }

  if (addChapterBtn) addChapterBtn.addEventListener('click', createNewChapter)

  if (moveChapterBtn && moveChapterPopover && selectMoveTarget) {
    moveChapterBtn.addEventListener('click', async () => {
      selectMoveTarget.innerHTML = ''
      chapters.forEach((c, idx) => {
        const opt = document.createElement('option')
        opt.value = idx
        opt.textContent = `${idx + 1}番目 ${c.title || `第${idx + 1}章`}`
        if (String(c.id) === String(activeChapterId)) opt.selected = true
        selectMoveTarget.appendChild(opt)
      })
      moveChapterPopover.hidden = !moveChapterPopover.hidden
      if (moveChapterPopover.hidden || !selectMoveNovel) return

      selectMoveNovel.disabled = true
      selectMoveNovel.innerHTML = '<option value="">読み込み中...</option>'
      try {
        const response = await fetch('/api/novels')
        if (!response.ok) throw new Error(`HTTP ${response.status}`)
        const novels = await response.json()
        const targets = novels.filter(
          item => String(item.id) !== String(novelId) && !Number(item.is_deleted)
        )
        selectMoveNovel.innerHTML = ''
        if (targets.length === 0) {
          const option = document.createElement('option')
          option.value = ''
          option.textContent = '移動先の小説がありません'
          selectMoveNovel.appendChild(option)
        } else {
          targets.forEach(item => {
            const option = document.createElement('option')
            option.value = item.id
            option.textContent = item.title || '無題の小説'
            selectMoveNovel.appendChild(option)
          })
        }
        selectMoveNovel.disabled = targets.length === 0
      } catch (error) {
        console.error('移動先の小説を取得できませんでした:', error)
        selectMoveNovel.innerHTML = '<option value="">小説一覧を取得できませんでした</option>'
        notifyToast('移動先の小説を読み込めませんでした')
      }
    })
  }
  if (cancelMoveChapterBtn && moveChapterPopover) {
    cancelMoveChapterBtn.addEventListener('click', () => {
      moveChapterPopover.hidden = true
    })
  }
  if (confirmMoveChapterBtn && moveChapterPopover && selectMoveTarget) {
    confirmMoveChapterBtn.addEventListener('click', () => {
      const fromIdx = chapters.findIndex(
        c => String(c.id) === String(activeChapterId)
      )
      const toIdx = Number(selectMoveTarget.value)
      if (fromIdx >= 0 && toIdx >= 0 && fromIdx !== toIdx) {
        pushHistory()
        const [moved] = chapters.splice(fromIdx, 1)
        chapters.splice(toIdx, 0, moved)
        scheduleScriptSave()
        renderAll()
      }
      moveChapterPopover.hidden = true
    })
  }

  if (moveChapterToNovelBtn && selectMoveNovel) {
    moveChapterToNovelBtn.addEventListener('click', async () => {
      const chapter = chapters.find(
        item => String(item.id) === String(activeChapterId)
      )
      const targetNovel = selectMoveNovel.selectedOptions[0]
      if (!chapter || !targetNovel || !selectMoveNovel.value) return

      const targetNovelId = selectMoveNovel.value
      const confirmed = confirm(
        `「${chapter.title || '章'}」を「${targetNovel.textContent}」へ移動します。\n現在の小説からは削除されます。よろしいですか？`
      )
      if (!confirmed) return

      const fromIdx = chapters.findIndex(
        item => String(item.id) === String(activeChapterId)
      )
      const originalButtonText = moveChapterToNovelBtn.textContent
      const wasBodyInert = document.body.inert
      moveChapterToNovelBtn.disabled = true
      moveChapterToNovelBtn.textContent = '移動中…'
      document.body.inert = true
      stopAutoplay(true)

      try {
        const saved = await saveScriptNow()
        if (!saved) {
          notifyToast('保存できなかったため、章の移動を中止しました')
          return
        }

        const response = await fetch(
          `/api/novels/${encodeURIComponent(novelId)}/chapters/${encodeURIComponent(activeChapterId)}/move`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ targetNovelId })
          }
        )
        const result = await response.json()
        if (!response.ok) {
          throw new Error(result.error || '章を移動できませんでした')
        }

        chapters = normalizeChapters(result.sourceChapters)
        const nextChapter = chapters[Math.min(fromIdx, chapters.length - 1)]
        activeChapterId = nextChapter ? nextChapter.id : null
        activeView = activeChapterId ? 'chapter' : 'title'
        branchStack = []
        clearMultiSelection()
        selectedItemId = null
        undoStack = []
        redoStack = []
        updateHistoryButtons()
        moveChapterPopover.hidden = true
        renderAll()
        notifyToast(`「${chapter.title || '章'}」を「${targetNovel.textContent}」へ移動しました`)
      } catch (error) {
        console.error('章の移動に失敗しました:', error)
        notifyToast(error.message || '章を移動できませんでした')
      } finally {
        document.body.inert = wasBodyInert
        moveChapterToNovelBtn.disabled = false
        moveChapterToNovelBtn.textContent = originalButtonText
      }
    })
  }

  function deleteActiveChapter () {
    if (activeView !== 'chapter' || chapters.length === 0) return
    const idx = chapters.findIndex(
      c => String(c.id) === String(activeChapterId)
    )
    if (idx < 0) return
    const target = chapters[idx]
    if (!confirm(`「${target.title || `第${idx + 1}章`}」を削除しますか？`))
      return
    stopAutoplay(true)
    pushHistory()
    chapters.splice(idx, 1)
    const nextChapter = chapters[idx] || chapters[idx - 1] || null
    activeChapterId = nextChapter ? nextChapter.id : null
    branchStack = []
    clearMultiSelection()
    selectedItemId = null
    if (!activeChapterId) activeView = 'title'
    scheduleScriptSave()
    renderAll()
    notifyToast('章を削除しました。Ctrl+Zで戻せます')
  }

  if (deleteChapterBtn)
    deleteChapterBtn.addEventListener('click', deleteActiveChapter)

  document.addEventListener('click', e => {
    if (!(e.target instanceof Element)) return
    if (
      e.target.closest(
        '.script-card, .multi-select-bar, .card-menu-wrap, #data-content, .composer-area, .settings-panel'
      )
    ) {
      return
    }
    clearItemSelection()
  })

  document.addEventListener('mousedown', e => {
    const outsideTargets = [
      { el: moveChapterPopover, wrap: '#move-chapter-wrap' },
      { el: illustPopover, wrap: '#illust-event-wrap' },
      { el: bgPopover, wrap: '#bg-event-wrap' },
      { el: flagPopover, wrap: '#flag-event-wrap' },
      { el: colorPopover, wrap: '#color-helper-wrap' },
      { el: rubyPopover, wrap: '#ruby-helper-wrap' },
      { el: changePopover, wrap: '#change-helper-wrap' }
    ]

    outsideTargets.forEach(({ el, wrap }) => {
      if (el && !el.hidden && !e.target.closest(wrap)) {
        el.hidden = true
      }
    })

    if (
      pvChapterDropdown &&
      !pvChapterDropdown.hidden &&
      !e.target.closest('#pv-chapter-dropdown-wrap')
    ) {
      pvChapterDropdown.hidden = true
      if (pvChapterTrigger) pvChapterTrigger.classList.remove('is-open')
    }

    if (
      pvSidebarMenu &&
      pvSidebarMenu.classList.contains('open') &&
      !e.target.closest('#pv-sidebar-menu') &&
      !e.target.closest('#pv-menu-btn')
    ) {
      pvSidebarMenu.classList.remove('open')
      if (pvMenuBtn) pvMenuBtn.classList.remove('open')
    }

    if (
      allCharsDrawer &&
      !allCharsDrawer.hidden &&
      !e.target.closest('#all-chars-drawer') &&
      !e.target.closest('#toggle-all-chars-btn')
    ) {
      allCharsDrawer.hidden = true
      if (toggleAllCharsBtn) toggleAllCharsBtn.classList.remove('is-open')
    }

    if (!e.target.closest('.card-menu-wrap')) {
      closeAllCardMenus()
    }
  })

  window.addEventListener(
    'keydown',
    e => {
      if (e.isComposing || isGlobalModalOpen()) return

      const isMod = e.ctrlKey || e.metaKey
      const active = document.activeElement
      const tag = (active?.tagName || '').toUpperCase()
      const isTyping =
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        Boolean(active?.isContentEditable)
      const key = e.key.toLowerCase()

      if (e.key === 'Escape') {
        closeAllCardMenus()
        if (pvAvatarZoomModal && !pvAvatarZoomModal.hidden) {
          pvAvatarZoomModal.hidden = true
          if (
            (!pvCutinOverlay || pvCutinOverlay.hidden) &&
            (!pvIllustOverlay || pvIllustOverlay.hidden)
          ) {
            resumeAutoplayAfterOverlay()
          }
          return
        }
        if (pvCutinOverlay && !pvCutinOverlay.hidden) {
          pvCutinOverlay.hidden = true
          resumeAutoplayAfterOverlay()
          return
        }
        if (pvIllustOverlay && !pvIllustOverlay.hidden) {
          pvIllustOverlay.hidden = true
          resumeAutoplayAfterOverlay()
          return
        }
        if (colorPopover && !colorPopover.hidden) {
          colorPopover.hidden = true
          return
        }
        if (changePopover && !changePopover.hidden) {
          changePopover.hidden = true
          return
        }
        if (rubyPopover && !rubyPopover.hidden) {
          rubyPopover.hidden = true
          return
        }
        if (flagPopover && !flagPopover.hidden) {
          flagPopover.hidden = true
          return
        }
        if (moveChapterPopover && !moveChapterPopover.hidden) {
          moveChapterPopover.hidden = true
          return
        }
        if (bgPopover && !bgPopover.hidden) {
          bgPopover.hidden = true
          return
        }
        if (illustPopover && !illustPopover.hidden) {
          illustPopover.hidden = true
          return
        }
        if (allCharsDrawer && !allCharsDrawer.hidden) {
          allCharsDrawer.hidden = true
          if (toggleAllCharsBtn) toggleAllCharsBtn.classList.remove('is-open')
          return
        }
        if (selectedItemIds.size > 0 || selectedItemId) {
          clearItemSelection()
          return
        }
      }

      if (isMod && e.altKey && !e.shiftKey && key === 'n') {
        e.preventDefault()
        createNewChapter()
        return
      }

      if (isMod && !e.altKey && !e.shiftKey) {
        if (activeView === 'chapter' && !isTyping) {
          if (key === 'z') {
            e.preventDefault()
            undoCreate()
            return
          }
          if (key === 'y') {
            e.preventDefault()
            redoCreate()
            return
          }
          if (key === 'c') {
            if (copySelectedCells()) {
              e.preventDefault()
              return
            }
          }
          if (key === 'x') {
            if (cutSelectedCells()) {
              e.preventDefault()
              return
            }
          }
          if (key === 'v' && copiedItemData) {
            const items = getActiveItems()
            let insertAt = items.length
            if (selectedItemIds.size > 0) {
              const lastIdx = items.reduce(
                (acc, x, i) => (selectedItemIds.has(String(x.id)) ? i : acc),
                -1
              )
              if (lastIdx >= 0) insertAt = lastIdx + 1
            } else if (selectedItemId) {
              const selIdx = items.findIndex(
                x => String(x.id) === String(selectedItemId)
              )
              if (selIdx >= 0) insertAt = selIdx + 1
            }
            if (pasteCellsAt(insertAt)) {
              e.preventDefault()
              return
            }
          }
        }

        const digit = getDigitFromEvent(e)
        if (
          digit !== null &&
          digit >= '1' &&
          digit <= '9' &&
          activeView === 'chapter'
        ) {
          e.preventDefault()
          e.stopPropagation()
          selectSpeakerByIndex(Number(digit) - 1)
          return
        }

        if (key === 'i') {
          if (activeView === 'chapter' && scriptInput && !scriptInput.hidden) {
            e.preventDefault()
            scriptInput.focus()
          }
          return
        }

        if (key === 'r' && active === scriptInput) {
          e.preventDefault()
          insertHelperText('｜', '《》', -1)
          return
        }

        if (key === '[' && active === scriptInput) {
          e.preventDefault()
          insertHelperText('「', '」', -1)
          return
        }

        if (key === ']' && active === scriptInput) {
          e.preventDefault()
          insertHelperText('（', '）', -1)
          return
        }

        if (key === 'h') {
          e.preventDefault()
          openFindReplaceModal()
          return
        }

        if (key === 'd' && activeView === 'chapter' && !isTyping) {
          if (duplicateSelectedCard()) {
            e.preventDefault()
          }
          return
        }

        if (e.key === 'Backspace' && activeView === 'chapter' && !isTyping) {
          if (deleteSelectedCells()) {
            e.preventDefault()
          }
          return
        }

        if (e.key === 'PageUp') {
          e.preventDefault()
          switchChapterByDelta(-1)
          return
        }

        if (e.key === 'PageDown') {
          e.preventDefault()
          switchChapterByDelta(1)
          return
        }
      }

      if (isMod && e.shiftKey && !e.altKey) {
        if (key === 'z' && activeView === 'chapter' && !isTyping) {
          e.preventDefault()
          redoCreate()
          return
        }

        const modeKeys = {
          s: 'speech',
          t: 'thought',
          n: 'narration',
          y: 'system'
        }
        if (modeKeys[key] && activeView === 'chapter') {
          e.preventDefault()
          setComposerMode(modeKeys[key])
          return
        }

        if (key === 'm') {
          e.preventDefault()
          pvSettings.displayMode =
            pvSettings.displayMode === 'typing' ? 'instant' : 'typing'
          savePvSettings()
          syncPvSettingsUI()
          notifyToast(
            pvSettings.displayMode === 'typing'
              ? '表示モード：1文字ずつ'
              : '表示モード：一気に出す'
          )
          return
        }

        if (key === 'r') {
          e.preventDefault()
          startAutoplay(true)
          return
        }

        if (key === 'd' && activeView === 'chapter') {
          e.preventDefault()
          appendItemToActiveChapter({ type: 'divider' })
          notifyToast('区切り線を挿入')
          return
        }

        if (e.key === 'ArrowUp' && activeView === 'chapter') {
          if (moveSelectedCard(-1)) {
            e.preventDefault()
          }
          return
        }

        if (e.key === 'ArrowDown' && activeView === 'chapter') {
          if (moveSelectedCard(1)) {
            e.preventDefault()
          }
          return
        }
      }

      if (e.altKey && !isMod && !e.shiftKey) {
        if (e.key === 'ArrowUp' && activeView === 'chapter') {
          if (selectAdjacentCard(-1)) {
            e.preventDefault()
          }
          return
        }

        if (e.key === 'ArrowDown' && activeView === 'chapter') {
          if (selectAdjacentCard(1)) {
            e.preventDefault()
          }
          return
        }
      }

      if (!isMod && !e.altKey && !e.shiftKey && !isTyping) {
        if (e.code === 'Space') {
          e.preventDefault()
          if (pvAvatarZoomModal && !pvAvatarZoomModal.hidden) {
            pvAvatarZoomModal.hidden = true
            if (
              (!pvCutinOverlay || pvCutinOverlay.hidden) &&
              (!pvIllustOverlay || pvIllustOverlay.hidden)
            )
              resumeAutoplayAfterOverlay()
            return
          }
          if (pvCutinOverlay && !pvCutinOverlay.hidden) {
            pvCutinOverlay.hidden = true
            resumeAutoplayAfterOverlay()
            return
          }
          if (pvIllustOverlay && !pvIllustOverlay.hidden) {
            pvIllustOverlay.hidden = true
            resumeAutoplayAfterOverlay()
            return
          }
          toggleAutoplay()
          return
        }

        if (e.key === '/' && activeView === 'chapter' && scriptInput) {
          e.preventDefault()
          scriptInput.focus()
          return
        }

        if (e.key === 'ArrowUp' && activeView === 'chapter') {
          if (selectAdjacentCard(-1)) {
            e.preventDefault()
          }
          return
        }

        if (e.key === 'ArrowDown' && activeView === 'chapter') {
          if (selectAdjacentCard(1)) {
            e.preventDefault()
          }
          return
        }

        if (
          e.key === 'Enter' &&
          activeView === 'chapter' &&
          selectedItemId &&
          novelContent
        ) {
          const card = novelContent.querySelector(
            `[data-item-id="${selectedItemId}"]`
          )
          const ta = card ? card.querySelector('.script-inline-textarea') : null
          if (ta) {
            e.preventDefault()
            ta.focus()
            ta.setSelectionRange(ta.value.length, ta.value.length)
          }
          return
        }

        if (e.key === 'Delete') {
          if (
            (pvCutinOverlay && !pvCutinOverlay.hidden) ||
            (pvIllustOverlay && !pvIllustOverlay.hidden) ||
            (pvAvatarZoomModal && !pvAvatarZoomModal.hidden)
          )
            return
          if (
            (moveChapterPopover && !moveChapterPopover.hidden) ||
            (bgPopover && !bgPopover.hidden) ||
            (illustPopover && !illustPopover.hidden)
          )
            return
          if (
            activeView === 'chapter' &&
            (selectedItemIds.size > 0 || selectedItemId)
          ) {
            e.preventDefault()
            deleteSelectedCells()
            return
          }
          e.preventDefault()
          deleteActiveChapter()
        }
      }
    },
    true
  )

  const openImporterBtn = document.getElementById('open-importer-btn')
  if (
    window.ScriptImporter &&
    typeof window.ScriptImporter.init === 'function'
  ) {
    window.ScriptImporter.init({
      getNovelId: () => novelId,
      getCharacters: () => characters,
      getChapters: () => chapters,
      appendItem: item => {
        appendItemToActiveChapter(item, false)
      },
      undo: () => {
        undoCreate()
      },
      createChapter: title => {
        stopAutoplay(true)
        pushHistory()
        const created = {
          id: `ch_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          title: title || `第${chapters.length + 1}章`,
          items: []
        }
        chapters.push(created)
        activeView = 'chapter'
        activeChapterId = created.id
        branchStack = []
        clearMultiSelection()
        selectedItemId = null
        scheduleScriptSave()
        renderAll()
        notifyToast(`「${created.title}」を作成`)
      },
      createCharacter: async (name, type = 'person') => {
        if (!novelId) return null
        try {
          const res = await fetch(
            `/api/novels/${encodeURIComponent(novelId)}/characters`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                type: type === 'prefab' ? 'prefab' : 'person',
                name,
                chat_name: name,
                chat_side: 'left'
              })
            }
          )
          if (!res.ok) return null
          const created = await res.json()
          characters.push(created)
          renderSpeakerChips()
          renderPreviewSidebarChars()
          notifyToast(`キャラ「${name}」を追加`)
          return created
        } catch (e) {
          console.error('キャラ作成エラー:', e)
          return null
        }
      }
    })
  }

  if (openImporterBtn) {
    openImporterBtn.addEventListener('click', () => {
      if (window.ScriptImporter) window.ScriptImporter.open()
    })
  }

  loadPvSettings()

  if (novelId) {
    try {
      const [novelRes, charRes, scriptRes] = await Promise.all([
        fetch(`/api/novels/${encodeURIComponent(novelId)}`),
        fetch(`/api/novels/${encodeURIComponent(novelId)}/characters`),
        fetch(`/api/novels/${encodeURIComponent(novelId)}/script`)
      ])

      if (novelRes.ok) novel = await novelRes.json()
      if (charRes.ok) {
        characters = applySavedCharacterOrder(await charRes.json())
        loadPinnedChars()
        selectedCharId = characters[0] ? characters[0].id : null
      }
      if (scriptRes.ok) {
        const scriptData = await scriptRes.json()
        chapters = normalizeChapters(scriptData.chapters)
        if (chapters.length === 0) {
          chapters.push({
            id: `ch_${Date.now()}`,
            title: '第一章',
            items: []
          })
          scheduleScriptSave()
        }
        activeChapterId = chapters[0] ? chapters[0].id : null
      }
      loadCheckpoints()
      renderAll()
    } catch (e) {
      console.error('初期データの読み込みに失敗:', e)
    }
  }
})
