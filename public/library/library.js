document.addEventListener('DOMContentLoaded', () => {
  const libraryTitle = document.getElementById('library-title')
  const searchInput = document.getElementById('library-search')
  const libraryFilter = document.getElementById('library-filter')
  const sortFilter = document.getElementById('sort-filter')
  const mylistModeBtn = document.getElementById('mylist-mode-btn')

  const viewSwitcher = document.getElementById('library-view-switcher')
  const mylistTabSwitcher = document.getElementById('mylist-tab-switcher')

  const mylistListsSection = document.getElementById('mylist-lists-section')
  const mylistListsGrid = document.getElementById('mylist-lists-grid')
  const mylistListsMessage = document.getElementById('mylist-lists-message')
  const mylistInlineName = document.getElementById('mylist-inline-name')
  const mylistInlineCreateBtn = document.getElementById('mylist-inline-create-btn')

  const resultsCount = document.getElementById('results-count')
  const novelList = document.getElementById('library-novel-list')
  const recommendGrid = document.getElementById('recommend-grid')
  const continueGrid = document.getElementById('continue-grid')
  const continueSection = document.getElementById('continue-section')
  const recommendSection = document.getElementById('recommend-section')
  const allNovelsSection = document.getElementById('all-novels-section')
  const allNovelsTitle = document.getElementById('all-novels-title')
  const recommendCaption = document.getElementById('recommend-caption')
  const libraryMessage = document.getElementById('library-message')
  const menuBody = document.getElementById('library-menu-body')

  const editModal = document.getElementById('playlist-edit-modal')
  const editCloseBtn = document.getElementById('playlist-edit-close-btn')
  const editCancelBtn = document.getElementById('playlist-edit-cancel-btn')
  const editSaveBtn = document.getElementById('playlist-edit-save-btn')
  const editNameInput = document.getElementById('playlist-edit-name')
  const editTagsInput = document.getElementById('playlist-edit-tags')
  const editSearchInput = document.getElementById('playlist-edit-search')
  const editWorksList = document.getElementById('playlist-edit-works-list')

  const HISTORY_KEY = 'novelCreator.publicReadHistory'
  const WATCH_LATER_KEY = 'novelCreator.watchLater'
  const LIKED_KEY = 'novelCreator.libraryLiked'
  const READ_STATE_KEY = 'novelCreator.libraryReadState'

  let publicNovels = []
  let playlists = []
  let isLoggedIn = false
  let isMyListMode = false
  let activeView = 'all'
  let activeMyListTab = 'lists'
  let selectedNovelId = null
  let selectedPlaylistId = null
  let watchLaterIds = loadIdSet(WATCH_LATER_KEY)
  let likedIds = loadIdSet(LIKED_KEY)
  let readStates = loadJson(READ_STATE_KEY, {})
  let activePopover = null
  let editingPlaylist = null
  let editingWorkIds = new Set()

  function setVisible (el, visible) {
    if (!el) return
    el.hidden = !visible
    el.style.display = visible ? '' : 'none'
  }

  function loadJson (key, fallback) {
    try {
      const raw = localStorage.getItem(key)
      if (!raw) return fallback
      const parsed = JSON.parse(raw)
      return parsed ?? fallback
    } catch (_) {
      return fallback
    }
  }

  function saveJson (key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value))
      return true
    } catch (error) {
      console.error(`${key} を保存できません:`, error)
      return false
    }
  }

  function loadIdSet (key) {
    const list = loadJson(key, [])
    return new Set(Array.isArray(list) ? list.map(String) : [])
  }

  function saveIdSet (key, set) {
    return saveJson(key, [...set])
  }

  function parseTags (raw) {
    if (Array.isArray(raw)) {
      return raw.map(String).map(tag => tag.trim()).filter(Boolean)
    }
    return String(raw || '')
      .split(/[,、\s#＃]+/)
      .map(tag => tag.trim())
      .filter(Boolean)
  }

  function normalizeSearchText (value) {
    return String(value || '')
      .normalize('NFKC')
      .toLocaleLowerCase('ja')
  }

  function getHistory () {
    const history = loadJson(HISTORY_KEY, [])
    return Array.isArray(history) ? history : []
  }

  function syncReadStatesFromHistory () {
    const history = getHistory()
    let changed = false

    history.forEach(item => {
      if (!item || item.id === undefined || item.id === null) return
      const id = String(item.id)
      const progress = Number(item.progress)
      const isFinished =
        Boolean(item.completed || item.finished || item.isDone) ||
        (!Number.isNaN(progress) &&
          ((progress <= 1 && progress >= 0.98) || progress >= 98))

      const nextState = isFinished
        ? 'done'
        : readStates[id] === 'done'
        ? 'done'
        : 'reading'
      if (readStates[id] !== nextState) {
        readStates[id] = nextState
        changed = true
      }
    })

    if (changed) saveJson(READ_STATE_KEY, readStates)
  }

  function getReadState (id) {
    const state = readStates[String(id)]
    if (state === 'reading' || state === 'done') return state
    return 'unread'
  }

  function markNovelAsReading (id) {
    const key = String(id)
    if (readStates[key] !== 'done') {
      readStates[key] = 'reading'
      saveJson(READ_STATE_KEY, readStates)
    }
  }

  function getReadStateLabel (state) {
    if (state === 'reading') return '読書中'
    if (state === 'done') return '読了'
    return '未読'
  }

  function toggleLike (id) {
    const key = String(id)
    if (likedIds.has(key)) likedIds.delete(key)
    else likedIds.add(key)
    saveIdSet(LIKED_KEY, likedIds)
    renderAll()
  }

  function parseColorConfig (novel) {
    try {
      return typeof novel.color_config === 'string'
        ? JSON.parse(novel.color_config || '{}')
        : novel.color_config || {}
    } catch (_) {
      return {}
    }
  }

  function buildColorPalette (novel) {
    const cfg = parseColorConfig(novel)
    const hex = (novel && novel.theme_color) || '#9D4EDD'
    const clean = hex.replace('#', '')
    const r = parseInt(clean.substring(0, 2), 16) / 255
    const g = parseInt(clean.substring(2, 4), 16) / 255
    const b = parseInt(clean.substring(4, 6), 16) / 255

    const max = Math.max(r, g, b)
    const min = Math.min(r, g, b)
    let h = 0
    if (max !== min) {
      const d = max - min
      switch (max) {
        case r:
          h = ((g - b) / d + (g < b ? 6 : 0)) / 6
          break
        case g:
          h = ((b - r) / d + 2) / 6
          break
        case b:
          h = ((r - g) / d + 4) / 6
          break
      }
    }

    const hue =
      typeof cfg.hueShift === 'number'
        ? ((cfg.hueShift % 360) + 360) % 360
        : Math.round(h * 360)

    const main = `hsl(${hue}, 80%, 65%)`
    const genre = `hsl(${hue}, 85%, 76%)`
    const subAccent = `hsl(${(hue + 32) % 360}, 82%, 60%)`
    const deep = `hsl(${(hue - 24 + 360) % 360}, 78%, 58%)`

    return {
      main,
      genre,
      genreBg: `hsla(${hue}, 80%, 65%, 0.18)`,
      btnBg: `linear-gradient(135deg, ${deep} 0%, ${subAccent} 100%)`,
      btnShadow: `0 4px 16px hsla(${(hue - 24 + 360) % 360}, 78%, 58%, 0.35)`
    }
  }

  function getNovelTheme (novel) {
    if (window.AppTheme && typeof window.AppTheme.resolve === 'function') {
      return window.AppTheme.resolve(novel, novel.theme_color || '#6366f1')
    }
    return {
      mainHex: novel.theme_color || '#6366f1',
      genreHex: '#c7d2fe'
    }
  }

  function closePlaylistPopover () {
    if (activePopover) {
      activePopover.remove()
      activePopover = null
    }
  }

  function openPlaylistPopover (anchorEl, novelId) {
    if (!isLoggedIn) return
    closePlaylistPopover()
    const id = String(novelId)

    const popover = document.createElement('div')
    popover.className = 'library-playlist-popover'

    const title = document.createElement('div')
    title.className = 'library-playlist-popover-title'
    title.textContent = '追加するマイリスト'
    popover.appendChild(title)

    if (playlists.length === 0) {
      const empty = document.createElement('div')
      empty.className = 'library-playlist-popover-empty'
      empty.textContent = 'リストはまだありません。「マイリスト」ボタンから作成できます。'
      popover.appendChild(empty)
    } else {
      playlists.forEach(pl => {
        const ids = Array.isArray(pl.ids) ? pl.ids.map(String) : []
        const included = ids.includes(id)

        const label = document.createElement('label')
        label.className = 'library-playlist-popover-item'

        const checkbox = document.createElement('input')
        checkbox.type = 'checkbox'
        checkbox.checked = included
        checkbox.addEventListener('change', async () => {
          const currentIds = new Set(Array.isArray(pl.ids) ? pl.ids.map(String) : [])
          if (checkbox.checked) currentIds.add(id)
          else currentIds.delete(id)
          try {
            const res = await fetch(`/api/playlists/${encodeURIComponent(pl.id)}`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ ids: [...currentIds] })
            })
            if (!res.ok) throw new Error('更新に失敗しました')
            const updated = await res.json()
            Object.assign(pl, updated)
            renderAll()
          } catch (error) {
            console.error(error)
            checkbox.checked = !checkbox.checked
            alert('マイリストの更新に失敗しました。')
          }
        })

        const nameSpan = document.createElement('span')
        nameSpan.textContent = pl.name
        label.append(checkbox, nameSpan)
        popover.appendChild(label)
      })
    }

    document.body.appendChild(popover)
    const rect = anchorEl.getBoundingClientRect()
    const top = Math.min(window.innerHeight - popover.offsetHeight - 10, rect.bottom + 6)
    const left = Math.min(window.innerWidth - popover.offsetWidth - 10, Math.max(10, rect.right - popover.offsetWidth))
    popover.style.top = `${Math.max(10, top)}px`
    popover.style.left = `${left}px`

    activePopover = popover
  }

  document.addEventListener('click', event => {
    if (activePopover && !activePopover.contains(event.target)) {
      closePlaylistPopover()
    }
  })

  function renderEditWorksList () {
    if (!editWorksList) return
    const query = normalizeSearchText(editSearchInput?.value || '')
    const candidates = publicNovels.filter(novel => {
      if (!query) return true
      const target = normalizeSearchText([
        novel.title,
        novel.subtitle,
        novel.author,
        novel.genre,
        novel.tags
      ].join(' '))
      return target.includes(query)
    })

    editWorksList.innerHTML = ''
    if (candidates.length === 0) {
      editWorksList.innerHTML = '<p class="menu-selected-synopsis">一致する作品がありません。</p>'
      return
    }

    candidates.forEach(novel => {
      const id = String(novel.id)
      const checked = editingWorkIds.has(id)

      const label = document.createElement('label')
      label.className = `playlist-edit-work-item${checked ? ' is-checked' : ''}`

      const checkbox = document.createElement('input')
      checkbox.type = 'checkbox'
      checkbox.checked = checked
      checkbox.addEventListener('change', () => {
        if (checkbox.checked) editingWorkIds.add(id)
        else editingWorkIds.delete(id)
        label.classList.toggle('is-checked', checkbox.checked)
      })

      const info = document.createElement('div')
      info.className = 'playlist-edit-work-info'

      const title = document.createElement('div')
      title.className = 'playlist-edit-work-title'
      title.textContent = novel.title || '無題'

      const meta = document.createElement('div')
      meta.className = 'playlist-edit-work-meta'
      meta.textContent = `${novel.genre || '未設定'} / ${novel.author || '著者未設定'}`

      info.append(title, meta)
      label.append(checkbox, info)
      editWorksList.appendChild(label)
    })
  }

  function openPlaylistEditModal (pl) {
    if (!editModal) return
    editingPlaylist = pl
    editingWorkIds = new Set(Array.isArray(pl.ids) ? pl.ids.map(String) : [])
    editNameInput.value = pl.name || ''
    editTagsInput.value = pl.tags || ''
    editSearchInput.value = ''
    renderEditWorksList()
    setVisible(editModal, true)
    editNameInput.focus()
  }

  function closePlaylistEditModal () {
    setVisible(editModal, false)
    editingPlaylist = null
  }

  async function savePlaylistEdit () {
    if (!editingPlaylist) return
    const nextName = editNameInput.value.trim()
    if (!nextName) {
      editNameInput.focus()
      return
    }
    const nextTags = editTagsInput.value.trim()
    const nextIds = [...editingWorkIds]

    try {
      const res = await fetch(`/api/playlists/${encodeURIComponent(editingPlaylist.id)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: nextName,
          tags: nextTags,
          ids: nextIds
        })
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const updated = await res.json()
      Object.assign(editingPlaylist, updated)
      closePlaylistEditModal()
      syncFilterOptions()
      renderAll()
    } catch (error) {
      console.error('リスト更新エラー:', error)
      alert('リストの保存に失敗しました。サーバーを再起動したか確認してください。')
    }
  }

  function syncFilterOptions () {
    const current = libraryFilter.value
    const baseOptions = [
      { value: 'all', label: 'すべての作品' },
      { value: 'liked', label: 'いいね' },
      { value: 'watch-later', label: 'あとから読む' },
      { value: 'status:unread', label: '未読' },
      { value: 'status:reading', label: '読書中' },
      { value: 'status:done', label: '読了' }
    ]

    libraryFilter.innerHTML = ''
    baseOptions.forEach(item => {
      const opt = document.createElement('option')
      opt.value = item.value
      opt.textContent = item.label
      libraryFilter.appendChild(opt)
    })

    if (isLoggedIn) {
      playlists.forEach(pl => {
        const opt = document.createElement('option')
        opt.value = `playlist:${pl.id}`
        opt.textContent = `リスト: ${pl.name}`
        libraryFilter.appendChild(opt)
      })
    }

    const exists = Array.from(libraryFilter.options).some(opt => opt.value === current)
    libraryFilter.value = exists ? current : 'all'
  }

  function syncSwitchButtons () {
    setVisible(mylistModeBtn, isLoggedIn)
    if (mylistModeBtn) {
      mylistModeBtn.classList.toggle('is-active', isLoggedIn && isMyListMode)
    }

    setVisible(viewSwitcher, !(isLoggedIn && isMyListMode))
    if (viewSwitcher) {
      viewSwitcher.querySelectorAll('.library-switch-btn').forEach(btn => {
        btn.classList.toggle('is-active', btn.dataset.view === activeView)
      })
    }

    setVisible(mylistTabSwitcher, isLoggedIn && isMyListMode)
    if (mylistTabSwitcher) {
      mylistTabSwitcher.querySelectorAll('.library-switch-btn').forEach(btn => {
        btn.classList.toggle('is-active', btn.dataset.mylistTab === activeMyListTab)
      })
    }
  }

  function getFilteredNovels () {
    const tokens = normalizeSearchText(searchInput.value)
      .split(/\s+/)
      .filter(Boolean)
    const filterVal = libraryFilter.value

    const result = publicNovels.filter(novel => {
      const id = String(novel.id)
      if (filterVal === 'watch-later' && !watchLaterIds.has(id)) return false
      if (filterVal === 'liked' && !likedIds.has(id)) return false
      if (filterVal.startsWith('status:')) {
        if (getReadState(id) !== filterVal.slice(7)) return false
      }
      if (filterVal.startsWith('playlist:')) {
        const plId = filterVal.slice(9)
        const pl = playlists.find(item => String(item.id) === plId)
        if (!pl || !Array.isArray(pl.ids) || !pl.ids.map(String).includes(id)) return false
      }

      const searchable = normalizeSearchText(
        [
          novel.title,
          novel.subtitle,
          novel.author,
          novel.genre,
          novel.synopsis,
          ...parseTags(novel.tags)
        ].join(' ')
      )
      return tokens.every(token => searchable.includes(token))
    })

    result.sort((a, b) => {
      if (sortFilter.value === 'title') {
        return (a.title || '').localeCompare(b.title || '', 'ja')
      }
      const key = sortFilter.value === 'created' ? 'created_at' : 'updated_at'
      const dateDiff = new Date(b[key] || 0) - new Date(a[key] || 0)
      return Number.isNaN(dateDiff) || dateDiff === 0
        ? (a.title || '').localeCompare(b.title || '', 'ja')
        : dateDiff
    })
    return result
  }

  function createPlaylistCard (pl) {
    const ids = Array.isArray(pl.ids) ? pl.ids.map(String) : []
    const works = publicNovels.filter(n => ids.includes(String(n.id)))
    const coverNovel = works.find(n => n.cover_image) || works[0]
    const isSelected = String(pl.id) === String(selectedPlaylistId)
    const isPub = Boolean(Number(pl.is_public))

    const card = document.createElement('article')
    card.className = 'novel-card library-card playlist-card'
    card.dataset.playlistId = String(pl.id)
    card.tabIndex = 0
    card.setAttribute('role', 'button')
    card.setAttribute('aria-pressed', String(isSelected))
    card.classList.toggle('is-selected', isSelected)
    card.style.setProperty('--card-theme', coverNovel?.theme_color || '#6366f1')

    const image = document.createElement('div')
    image.className = 'card-image'
    if (coverNovel?.cover_image) {
      image.classList.add('has-image')
      const img = document.createElement('img')
      img.src = coverNovel.cover_image
      img.alt = pl.name
      img.loading = 'lazy'
      image.appendChild(img)
    } else {
      const placeholder = document.createElement('span')
      placeholder.className = 'no-image'
      placeholder.textContent = 'LIST'
      image.appendChild(placeholder)
    }

    const marks = document.createElement('div')
    marks.className = 'library-card-marks'
    const badge = document.createElement('span')
    badge.className = `card-status-badge${isPub ? ' is-public' : ''}`
    badge.textContent = isPub ? '公開中' : '非公開'
    marks.appendChild(badge)
    image.appendChild(marks)

    const content = document.createElement('div')
    content.className = 'card-content'

    const info = document.createElement('div')
    info.className = 'card-info'
    const label = document.createElement('span')
    label.className = 'novel-genre'
    label.textContent = 'マイリスト'
    const count = document.createElement('span')
    count.className = 'novel-status'
    count.textContent = `${works.length} 作品`
    info.append(label, count)

    const titles = document.createElement('div')
    titles.className = 'card-titles'
    const title = document.createElement('div')
    title.className = 'novel-title'
    const titleText = document.createElement('span')
    titleText.textContent = pl.name
    title.appendChild(titleText)
    titles.appendChild(title)

    const sub = document.createElement('div')
    sub.className = 'novel-author'
    sub.textContent = works.length
      ? `${works[0].title || '無題'}${works.length > 1 ? ` ほか${works.length - 1}作品` : ''}`
      : 'まだ作品はありません'

    const plTags = parseTags(pl.tags)
    if (plTags.length) {
      const tagRow = document.createElement('div')
      tagRow.className = 'card-tags'
      plTags.slice(0, 2).forEach(tag => {
        const chip = document.createElement('span')
        chip.className = 'card-tag-chip'
        chip.textContent = `#${tag}`
        tagRow.appendChild(chip)
      })
      if (plTags.length > 2) {
        const more = document.createElement('span')
        more.className = 'card-tag-more'
        more.textContent = '...'
        tagRow.appendChild(more)
      }
      content.append(info, titles, tagRow, sub)
    } else {
      content.append(info, titles, sub)
    }

    card.append(image, content)

    const selectPlaylist = () => {
      selectedPlaylistId = String(pl.id)
      selectedNovelId = null
      document.querySelectorAll('.playlist-card').forEach(el => {
        const active = el.dataset.playlistId === selectedPlaylistId
        el.classList.toggle('is-selected', active)
        el.setAttribute('aria-pressed', String(active))
      })
      renderPlaylistSidebar()
    }

    card.addEventListener('click', selectPlaylist)
    card.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        selectPlaylist()
      }
    })
    return card
  }

  function renderPlaylistSidebar () {
    const pl = playlists.find(item => String(item.id) === String(selectedPlaylistId))
    if (!pl) {
      menuBody.innerHTML = '<p class="menu-empty-hint">リストを選択してください</p>'
      return
    }

    const ids = Array.isArray(pl.ids) ? pl.ids.map(String) : []
    const works = publicNovels.filter(n => ids.includes(String(n.id)))
    const isPub = Boolean(Number(pl.is_public))

    const previewCard = createPlaylistCard(pl)
    previewCard.classList.add('library-sidebar-novel-card')

    const details = document.createElement('div')
    details.className = 'library-sidebar-details'

    const plTags = parseTags(pl.tags)
    const tagsHeading = document.createElement('h3')
    tagsHeading.className = 'library-sidebar-heading'
    tagsHeading.textContent = 'タグ'
    const tagList = document.createElement('div')
    tagList.className = 'library-sidebar-tags'
    if (plTags.length) {
      plTags.forEach(tag => {
        const chip = document.createElement('span')
        chip.className = 'library-sidebar-tag'
        chip.textContent = `#${tag}`
        tagList.appendChild(chip)
      })
    } else {
      const empty = document.createElement('p')
      empty.className = 'menu-selected-synopsis'
      empty.textContent = 'タグは登録されていません。'
      tagList.appendChild(empty)
    }

    const worksHeading = document.createElement('h3')
    worksHeading.className = 'library-sidebar-heading'
    worksHeading.textContent = '含まれる作品'
    const worksText = document.createElement('p')
    worksText.className = 'menu-selected-synopsis'
    worksText.textContent = works.length
      ? works.map(w => `・${w.title || '無題'}`).join('\n')
      : 'まだ作品は追加されていません。'

    const actions = document.createElement('div')
    actions.className = 'menu-action-list'

    const openBtn = document.createElement('button')
    openBtn.type = 'button'
    openBtn.className = 'menu-action-btn primary'
    openBtn.innerHTML = '<span>▶</span><span>リストを開く</span>'
    openBtn.addEventListener('click', () => {
      isMyListMode = false
      activeView = 'all'
      libraryFilter.value = `playlist:${pl.id}`
      renderAll()
    })

    const publishBtn = document.createElement('button')
    publishBtn.type = 'button'
    publishBtn.className = `menu-action-btn${isPub ? ' is-danger' : ''}`
    publishBtn.innerHTML = isPub
      ? '<span>🔒</span><span>公開を取り消す</span>'
      : '<span>🌐</span><span>公開する</span>'
    publishBtn.addEventListener('click', async () => {
      const nextPublic = isPub ? 0 : 1
      try {
        const res = await fetch(`/api/playlists/${encodeURIComponent(pl.id)}/public`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ is_public: nextPublic })
        })
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        pl.is_public = nextPublic
        renderAll()
      } catch (error) {
        console.error(error)
        alert('公開状態の更新に失敗しました。サーバーを再起動したか確認してください。')
      }
    })

    const renameBtn = document.createElement('button')
    renameBtn.type = 'button'
    renameBtn.className = 'menu-action-btn'
    renameBtn.innerHTML = '<span>✎</span><span>リストを編集</span>'
    renameBtn.addEventListener('click', () => openPlaylistEditModal(pl))

    const deleteBtn = document.createElement('button')
    deleteBtn.type = 'button'
    deleteBtn.className = 'menu-action-btn is-danger'
    deleteBtn.innerHTML = '<span>🗑</span><span>リストを削除</span>'
    deleteBtn.addEventListener('click', async () => {
      const ok = window.confirm(`「${pl.name}」を削除しますか？`)
      if (!ok) return
      try {
        const res = await fetch(`/api/playlists/${encodeURIComponent(pl.id)}`, {
          method: 'DELETE'
        })
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        playlists = playlists.filter(item => String(item.id) !== String(pl.id))
        selectedPlaylistId = null
        syncFilterOptions()
        renderAll()
      } catch (error) {
        console.error(error)
        alert('リストの削除に失敗しました。')
      }
    })

    actions.append(openBtn, publishBtn, renameBtn, deleteBtn)
    details.append(tagsHeading, tagList, worksHeading, worksText, actions)
    menuBody.replaceChildren(previewCard, details)
  }

  function createNovelCard (novel) {
    const theme = getNovelTheme(novel)
    const colorConfig = parseColorConfig(novel)
    const id = String(novel.id)
    const readState = getReadState(id)
    const isLiked = likedIds.has(id)
    const isWatchLater = watchLaterIds.has(id)

    const card = document.createElement('article')
    card.className = 'novel-card library-card'
    card.dataset.id = id
    card.tabIndex = 0
    card.setAttribute('role', 'button')
    card.setAttribute('aria-label', `${novel.title || '無題'}を選択`)
    card.setAttribute('aria-pressed', String(id === String(selectedNovelId)))
    card.classList.toggle('is-selected', id === String(selectedNovelId))
    card.style.setProperty('--card-theme', theme.mainHex)

    const image = document.createElement('div')
    image.className = 'card-image'
    if (novel.cover_image) {
      image.classList.add('has-image')
      const cover = document.createElement('img')
      cover.src = novel.cover_image
      cover.alt = `${novel.title || '小説'}の表紙`
      cover.loading = 'lazy'
      const coverPosY =
        typeof colorConfig.coverPosY === 'number'
          ? Math.min(100, Math.max(0, colorConfig.coverPosY))
          : 50
      cover.style.objectPosition = `center ${coverPosY}%`
      image.appendChild(cover)
    } else {
      const placeholder = document.createElement('span')
      placeholder.className = 'no-image'
      placeholder.textContent = 'No Image'
      image.appendChild(placeholder)
    }

    const marks = document.createElement('div')
    marks.className = 'library-card-marks'
    const statusBadge = document.createElement('span')
    statusBadge.className = `card-status-badge is-${readState}`
    statusBadge.textContent = getReadStateLabel(readState)
    marks.appendChild(statusBadge)
    image.appendChild(marks)

    const actionsWrap = document.createElement('div')
    actionsWrap.className = 'library-card-actions'

    const likeBtn = document.createElement('button')
    likeBtn.type = 'button'
    likeBtn.className = `card-like-btn${isLiked ? ' is-liked' : ''}`
    likeBtn.title = isLiked ? 'いいねを解除' : 'いいねする'
    likeBtn.textContent = isLiked ? '♥' : '♡'
    likeBtn.addEventListener('click', event => {
      event.stopPropagation()
      toggleLike(id)
    })

    const watchLaterBtn = document.createElement('button')
    watchLaterBtn.type = 'button'
    watchLaterBtn.className = `card-like-btn${isWatchLater ? ' is-active' : ''}`
    watchLaterBtn.title = isWatchLater ? 'あとから読むを解除' : 'あとから読む'
    watchLaterBtn.textContent = isWatchLater ? '✓' : '＋'
    watchLaterBtn.addEventListener('click', event => {
      event.stopPropagation()
      if (watchLaterIds.has(id)) watchLaterIds.delete(id)
      else watchLaterIds.add(id)
      saveIdSet(WATCH_LATER_KEY, watchLaterIds)
      renderAll()
    })

    actionsWrap.append(likeBtn, watchLaterBtn)

    if (isLoggedIn) {
      const playlistBtn = document.createElement('button')
      playlistBtn.type = 'button'
      playlistBtn.className = 'card-like-btn'
      playlistBtn.title = 'マイリストに追加'
      playlistBtn.textContent = '≡'
      playlistBtn.addEventListener('click', event => {
        event.stopPropagation()
        openPlaylistPopover(playlistBtn, id)
      })
      actionsWrap.appendChild(playlistBtn)
    }

    image.appendChild(actionsWrap)

    const content = document.createElement('div')
    content.className = 'card-content'
    const info = document.createElement('div')
    info.className = 'card-info'
    const genre = document.createElement('span')
    genre.className = 'novel-genre'
    genre.textContent = novel.genre || 'ジャンル未設定'
    genre.style.color = theme.genreHex
    genre.style.backgroundColor =
      window.AppUtils?.hexToRgba(theme.mainHex, 0.14) ||
      'rgba(99, 102, 241, 0.14)'
    const status = document.createElement('span')
    status.className = 'novel-status'
    status.textContent = novel.status || '未設定'
    info.append(genre, status)

    const titles = document.createElement('div')
    titles.className = 'card-titles'
    const title = document.createElement('div')
    title.className = 'novel-title'
    const titleText = document.createElement('span')
    titleText.textContent = novel.title || '無題'
    title.appendChild(titleText)
    titles.appendChild(title)
    if (novel.subtitle) {
      const subtitle = document.createElement('div')
      subtitle.className = 'novel-subtitle'
      subtitle.textContent = novel.subtitle
      subtitle.title = novel.subtitle
      titles.appendChild(subtitle)
    }
    if (window.AppTheme && typeof window.AppTheme.applyTo === 'function') {
      window.AppTheme.applyTo(novel, { titleEl: titleText })
    }

    const tags = parseTags(novel.tags)
    const author = document.createElement('div')
    author.className = 'novel-author'
    author.textContent = `著者：${novel.author || '未設定'}`
    content.append(info, titles)
    if (tags.length) {
      const tagRow = document.createElement('div')
      tagRow.className = 'card-tags'
      tags.slice(0, 2).forEach(tag => {
        const chip = document.createElement('span')
        chip.className = 'card-tag-chip'
        chip.textContent = `#${tag}`
        chip.title = `#${tag}`
        chip.style.color = theme.genreHex
        chip.style.backgroundColor =
          window.AppUtils?.hexToRgba(theme.mainHex, 0.14) ||
          'rgba(99, 102, 241, 0.14)'
        chip.style.borderColor = 'transparent'
        tagRow.appendChild(chip)
      })
      if (tags.length > 2) {
        const more = document.createElement('span')
        more.className = 'card-tag-more'
        more.textContent = '...'
        tagRow.appendChild(more)
      }
      content.appendChild(tagRow)
    }
    content.appendChild(author)
    card.append(image, content)

    const select = () => {
      selectedNovelId = id
      selectedPlaylistId = null
      document.querySelectorAll('.library-card').forEach(item => {
        const selected = item.dataset.id === selectedNovelId
        item.classList.toggle('is-selected', selected)
        item.setAttribute('aria-pressed', String(selected))
      })
      renderSidebar()
    }
    card.addEventListener('click', select)
    card.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        select()
      }
    })
    return card
  }

  function renderSidebar () {
    const novel = publicNovels.find(item => String(item.id) === String(selectedNovelId))
    if (!novel) {
      menuBody.innerHTML = '<p class="menu-empty-hint">作品を選択してください</p>'
      return
    }
    const id = String(novel.id)
    const palette = buildColorPalette(novel)
    const tags = parseTags(novel.tags)
    const isLiked = likedIds.has(id)
    const isSavedForLater = watchLaterIds.has(id)

    const card = createNovelCard(novel)
    card.classList.add('library-sidebar-novel-card')

    const details = document.createElement('div')
    details.className = 'library-sidebar-details'

    const synopsisLabel = document.createElement('h3')
    synopsisLabel.className = 'library-sidebar-heading'
    synopsisLabel.textContent = 'あらすじ'
    const synopsis = document.createElement('p')
    synopsis.className = 'menu-selected-synopsis'
    if (novel.synopsis && window.TextFormatting) {
      synopsis.innerHTML = window.TextFormatting.formatText(novel.synopsis)
    } else {
      synopsis.textContent = novel.synopsis || 'あらすじは登録されていません。'
    }

    const tagsHeading = document.createElement('h3')
    tagsHeading.className = 'library-sidebar-heading'
    tagsHeading.textContent = 'タグ'
    const tagList = document.createElement('div')
    tagList.className = 'library-sidebar-tags'
    if (tags.length) {
      tags.forEach(tag => {
        const chip = document.createElement('button')
        chip.type = 'button'
        chip.className = 'library-sidebar-tag'
        chip.textContent = `#${tag}`
        chip.addEventListener('click', () => {
          searchInput.value = tag
          isMyListMode = false
          renderAll()
          searchInput.focus()
        })
        tagList.appendChild(chip)
      })
    } else {
      const empty = document.createElement('p')
      empty.className = 'menu-selected-synopsis'
      empty.textContent = 'タグは登録されていません。'
      tagList.appendChild(empty)
    }

    const actions = document.createElement('div')
    actions.className = 'menu-action-list'

    const read = document.createElement('a')
    read.className = 'menu-action-btn primary'
    read.href = `/viewer/viewer.html?id=${encodeURIComponent(novel.id)}`
    read.style.background = palette.btnBg
    read.style.boxShadow = palette.btnShadow
    read.style.borderColor = 'transparent'
    read.innerHTML = '<span>▶</span><span>読む</span>'
    read.addEventListener('click', () => markNovelAsReading(id))

    const download = document.createElement('a')
    download.className = 'menu-action-btn'
    download.href = `/api/public/novels/${encodeURIComponent(novel.id)}/export`
    download.innerHTML = '<span>⬇</span><span>ダウンロード</span>'

    const likeBtn = document.createElement('button')
    likeBtn.type = 'button'
    likeBtn.className = `menu-action-btn${isLiked ? ' is-liked' : ''}`
    likeBtn.innerHTML = isLiked
      ? '<span class="menu-like-heart">♥</span><span>いいね済み</span>'
      : '<span class="menu-like-heart">♡</span><span>いいね</span>'
    likeBtn.addEventListener('click', () => toggleLike(id))

    const watchLater = document.createElement('button')
    watchLater.type = 'button'
    watchLater.className = `menu-action-btn${isSavedForLater ? ' is-active' : ''}`
    watchLater.innerHTML = isSavedForLater
      ? '<span>✓</span><span>あとから読むに保存済み</span>'
      : '<span>＋</span><span>あとから読む</span>'
    watchLater.addEventListener('click', () => {
      if (watchLaterIds.has(id)) watchLaterIds.delete(id)
      else watchLaterIds.add(id)
      saveIdSet(WATCH_LATER_KEY, watchLaterIds)
      renderAll()
    })

    actions.append(read, download, likeBtn, watchLater)
    details.append(synopsisLabel, synopsis, tagsHeading, tagList)

    if (isLoggedIn) {
      const playlistHeading = document.createElement('h3')
      playlistHeading.className = 'library-sidebar-heading'
      playlistHeading.textContent = 'マイリスト'
      const playlistRow = document.createElement('div')
      playlistRow.className = 'library-playlist-row'
      if (playlists.length === 0) {
        const empty = document.createElement('p')
        empty.className = 'menu-selected-synopsis'
        empty.textContent = 'マイリストは作成されていません。'
        playlistRow.appendChild(empty)
      } else {
        playlists.forEach(pl => {
          const ids = Array.isArray(pl.ids) ? pl.ids.map(String) : []
          const included = ids.includes(id)
          const chip = document.createElement('button')
          chip.type = 'button'
          chip.className = `library-playlist-chip${included ? ' is-active' : ''}`
          chip.textContent = `${included ? '✓ ' : '+ '}${pl.name}`
          chip.addEventListener('click', async () => {
            const nextIds = included
              ? ids.filter(itemId => itemId !== id)
              : [...ids, id]
            try {
              const res = await fetch(`/api/playlists/${encodeURIComponent(pl.id)}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ids: nextIds })
              })
              if (!res.ok) throw new Error('更新に失敗しました')
              const updated = await res.json()
              Object.assign(pl, updated)
              renderAll()
            } catch (error) {
              console.error(error)
              alert('リストの更新に失敗しました。')
            }
          })
          playlistRow.appendChild(chip)
        })
      }
      details.append(playlistHeading, playlistRow)
    }

    details.append(actions)
    menuBody.replaceChildren(card, details)
  }

  function getRecommendations () {
    const history = getHistory()
    const tagScores = new Map()
    const viewedIds = new Set(history.map(item => String(item.id)))
    history.forEach(item => {
      const novel = publicNovels.find(candidate => String(candidate.id) === String(item.id))
      if (!novel) return
      const weight = Math.max(1, Number(item.views) || 1)
      parseTags(novel.tags).forEach(tag =>
        tagScores.set(tag, (tagScores.get(tag) || 0) + weight)
      )
    })

    const unseen = publicNovels.filter(novel => !viewedIds.has(String(novel.id)))
    const candidates = unseen.length ? unseen : publicNovels
    if (!tagScores.size) {
      recommendCaption.textContent = '新着作品からピックアップ'
      return [...candidates]
        .sort((a, b) => new Date(b.updated_at || 0) - new Date(a.updated_at || 0))
        .slice(0, 8)
    }

    const ranked = candidates
      .map(novel => ({
        novel,
        score: parseTags(novel.tags).reduce((sum, tag) => sum + (tagScores.get(tag) || 0), 0)
      }))
      .sort(
        (a, b) =>
          b.score - a.score ||
          new Date(b.updated_at || 0) - new Date(a.updated_at || 0)
      )
    recommendCaption.textContent = 'よく読むタグに近い作品を表示中'
    const matched = ranked.filter(item => item.score > 0).slice(0, 8).map(item => item.novel)
    return matched.length ? matched : ranked.slice(0, 8).map(item => item.novel)
  }

  function getSectionTitle (filterVal) {
    if (filterVal === 'watch-later') return 'あとから読む'
    if (filterVal === 'liked') return 'いいねした作品'
    if (filterVal === 'status:unread') return '未読'
    if (filterVal === 'status:reading') return '読書中'
    if (filterVal === 'status:done') return '読了'
    if (filterVal.startsWith('playlist:')) {
      const pl = playlists.find(item => String(item.id) === filterVal.slice(9))
      return pl ? pl.name : 'リスト'
    }
    return '作品一覧'
  }

  function renderAll () {
    if (!isLoggedIn) isMyListMode = false

    syncReadStatesFromHistory()
    syncSwitchButtons()

    if (libraryTitle) {
      libraryTitle.textContent = isMyListMode ? 'マイリスト' : '公開ライブラリー'
    }

    const history = getHistory()
    const recent = history
      .map(item => publicNovels.find(novel => String(novel.id) === String(item.id)))
      .filter(Boolean)
      .filter((novel, index, list) => list.findIndex(item => String(item.id) === String(novel.id)) === index)
      .slice(0, 6)

    if (isMyListMode) {
      setVisible(continueSection, false)
      setVisible(recommendSection, false)

      if (activeMyListTab === 'lists') {
        setVisible(mylistListsSection, true)
        setVisible(allNovelsSection, false)
        mylistListsGrid.replaceChildren(...playlists.map(createPlaylistCard))
        if (playlists.length === 0) {
          mylistListsMessage.textContent = 'リストはまだありません。上の入力欄から作成できます。'
          setVisible(mylistListsMessage, true)
        } else {
          setVisible(mylistListsMessage, false)
        }
        if (selectedPlaylistId && playlists.some(p => String(p.id) === String(selectedPlaylistId))) {
          renderPlaylistSidebar()
        } else if (playlists.length > 0) {
          selectedPlaylistId = String(playlists[0].id)
          renderPlaylistSidebar()
        } else {
          menuBody.innerHTML = '<p class="menu-empty-hint">リストを作成してください</p>'
        }
        return
      }

      setVisible(mylistListsSection, false)
      setVisible(allNovelsSection, true)

      let listWorks = []
      if (activeMyListTab === 'continue') {
        allNovelsTitle.textContent = '続きから見る'
        listWorks = recent
      } else if (activeMyListTab === 'liked') {
        allNovelsTitle.textContent = 'いいねした作品'
        listWorks = publicNovels.filter(n => likedIds.has(String(n.id)))
      } else if (activeMyListTab === 'watch-later') {
        allNovelsTitle.textContent = 'あとから見る'
        listWorks = publicNovels.filter(n => watchLaterIds.has(String(n.id)))
      }

      novelList.replaceChildren(...listWorks.map(createNovelCard))
      resultsCount.textContent = `${listWorks.length.toLocaleString()}作品`
      if (listWorks.length === 0) {
        libraryMessage.textContent = 'まだ作品はありません。'
        setVisible(libraryMessage, true)
      } else {
        setVisible(libraryMessage, false)
      }

      if (selectedNovelId && listWorks.some(n => String(n.id) === String(selectedNovelId))) {
        renderSidebar()
      } else if (listWorks.length > 0) {
        selectedNovelId = String(listWorks[0].id)
        renderSidebar()
      } else {
        menuBody.innerHTML = '<p class="menu-empty-hint">作品を選択してください</p>'
      }
      return
    }

    setVisible(mylistListsSection, false)
    const novels = getFilteredNovels()
    const queryActive = Boolean(searchInput.value.trim())
    const filterVal = libraryFilter.value
    const isFiltered = filterVal !== 'all'

    const recommendations = getRecommendations().filter(novel => !queryActive || novels.includes(novel))
    continueGrid.replaceChildren(...recent.map(createNovelCard))
    recommendGrid.replaceChildren(...recommendations.map(createNovelCard))
    recommendCaption.textContent = queryActive ? '検索結果に一致するおすすめ' : recommendCaption.textContent

    if (activeView === 'continue') {
      setVisible(continueSection, true)
      setVisible(recommendSection, false)
      setVisible(allNovelsSection, false)
    } else if (activeView === 'recommend') {
      setVisible(continueSection, false)
      setVisible(recommendSection, true)
      setVisible(allNovelsSection, false)
    } else {
      setVisible(continueSection, !(queryActive || isFiltered || recent.length === 0))
      setVisible(recommendSection, !isFiltered)
      setVisible(allNovelsSection, true)
    }

    allNovelsTitle.textContent = getSectionTitle(filterVal)
    novelList.replaceChildren(...novels.map(createNovelCard))
    resultsCount.textContent = `${novels.length.toLocaleString()}作品`
    if (publicNovels.length === 0) {
      libraryMessage.textContent = '現在公開中の作品はありません。'
      setVisible(libraryMessage, true)
    } else if (novels.length === 0) {
      libraryMessage.textContent = '条件に合う作品がありません。'
      setVisible(libraryMessage, true)
    } else {
      setVisible(libraryMessage, false)
    }

    const selected = publicNovels.find(novel => String(novel.id) === String(selectedNovelId))
    if (!selected && novels.length) selectedNovelId = String(novels[0].id)
    if (selectedNovelId && publicNovels.some(novel => String(novel.id) === String(selectedNovelId))) {
      renderSidebar()
    } else {
      menuBody.innerHTML = '<p class="menu-empty-hint">作品を選択してください</p>'
    }
  }

  async function loadPlaylists () {
    try {
      const response = await fetch('/api/playlists')
      if (response.status === 401 || response.status === 403 || !response.ok) {
        isLoggedIn = false
        isMyListMode = false
        playlists = []
        return
      }
      const data = await response.json()
      isLoggedIn = true
      playlists = Array.isArray(data) ? data : []
    } catch (_) {
      isLoggedIn = false
      isMyListMode = false
      playlists = []
    }
  }

  async function loadPublicNovels () {
    resultsCount.textContent = '作品を読み込み中...'
    setVisible(libraryMessage, false)
    syncSwitchButtons()
    try {
      const [novelsRes] = await Promise.all([
        fetch('/api/public/novels'),
        loadPlaylists()
      ])
      if (!novelsRes.ok) throw new Error('公開作品を取得できませんでした')
      const data = await novelsRes.json()
      publicNovels = Array.isArray(data) ? data : []
      syncFilterOptions()
      renderAll()
    } catch (error) {
      console.error('公開ライブラリの読み込みに失敗しました:', error)
      resultsCount.textContent = '読み込みエラー'
      libraryMessage.textContent = '公開作品を読み込めませんでした。時間をおいて再読み込みしてください。'
      setVisible(libraryMessage, true)
    }
  }

  async function createPlaylistInline () {
    if (!mylistInlineName || !isLoggedIn) return
    const name = mylistInlineName.value.trim()
    if (!name) {
      mylistInlineName.focus()
      return
    }
    try {
      const res = await fetch('/api/playlists', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, tags: '', ids: [], is_public: 0 })
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const created = await res.json()
      playlists.unshift(created)
      selectedPlaylistId = String(created.id)
      mylistInlineName.value = ''
      syncFilterOptions()
      renderAll()
    } catch (error) {
      console.error('リスト作成エラー:', error)
      alert('リストの作成に失敗しました。サーバーを再起動したか確認してください。')
    }
  }

  if (mylistModeBtn) {
    mylistModeBtn.addEventListener('click', () => {
      if (!isLoggedIn) return
      isMyListMode = !isMyListMode
      renderAll()
    })
  }

  if (mylistTabSwitcher) {
    mylistTabSwitcher.querySelectorAll('.library-switch-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        if (!isLoggedIn) return
        activeMyListTab = btn.dataset.mylistTab
        renderAll()
      })
    })
  }

  if (mylistInlineCreateBtn && mylistInlineName) {
    mylistInlineCreateBtn.addEventListener('click', createPlaylistInline)
    mylistInlineName.addEventListener('keydown', event => {
      if (event.key === 'Enter') {
        event.preventDefault()
        createPlaylistInline()
      }
    })
  }

  editCloseBtn?.addEventListener('click', closePlaylistEditModal)
  editCancelBtn?.addEventListener('click', closePlaylistEditModal)
  editSaveBtn?.addEventListener('click', savePlaylistEdit)
  editSearchInput?.addEventListener('input', renderEditWorksList)
  editModal?.addEventListener('click', event => {
    if (event.target === editModal) closePlaylistEditModal()
  })

  searchInput.addEventListener('input', () => {
    isMyListMode = false
    renderAll()
  })

  libraryFilter.addEventListener('change', () => {
    isMyListMode = false
    activeView = 'all'
    renderAll()
  })

  sortFilter.addEventListener('change', renderAll)

  if (viewSwitcher) {
    viewSwitcher.querySelectorAll('.library-switch-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        activeView = btn.dataset.view
        libraryFilter.value = 'all'
        renderAll()
      })
    })
  }

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      if (editModal && !editModal.hidden) {
        closePlaylistEditModal()
        return
      }
      if (activePopover) {
        closePlaylistPopover()
      }
    }
  })

  document.addEventListener('app:auth-changed', async () => {
    await loadPlaylists()
    syncFilterOptions()
    renderAll()
  })

  loadPublicNovels()
})