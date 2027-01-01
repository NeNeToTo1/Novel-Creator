(() => {
    const STORAGE_KEY = 'script_importer_tabs_v1';
    const LEGACY_STORAGE_KEY = 'script_importer_state_v4';

    let api = null;
    let winEl = null;
    let keyListenerBound = false;
    let novelId = 'default';
    let tabs = [];
    let activeTabId = null;

    const createDefaultState = () => ({
        rawText: '',
        lines: [],
        currentIndex: 0,
        history: [],
        lastChoice: null,
        lastItem: null,
        selectedEnd: 0,
        selectedMode: 'speech',
        prefabNum: 1,
        isOpen: false,
        view: 'input',
        pos: null
    });

    let state = createDefaultState();

    function getVisibleTabs() {
        return tabs.filter(tab => tab.shared || tab.ownerNovelId === novelId);
    }

    function getActiveTab() {
        return getVisibleTabs().find(tab => tab.id === activeTabId) || null;
    }

    function getActiveTabKey() {
        return `script_importer_active_tab_v1:${encodeURIComponent(novelId)}`;
    }

    function getStateKey(tabId = activeTabId, forNovelId = novelId) {
        return `script_importer_state_v5:${encodeURIComponent(forNovelId)}:${encodeURIComponent(tabId)}`;
    }

    function saveTabs() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(tabs));
        } catch (e) {
            console.error('取込タブの保存に失敗しました:', e);
        }
    }

    function createTab(title = '') {
        const nextNumber = getVisibleTabs().filter(tab => tab.ownerNovelId === novelId).length + 1;
        return {
            id: `si_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
            title: title || `タブ ${nextNumber}`,
            ownerNovelId: novelId,
            shared: false,
            rawText: '',
            stateNovelIds: []
        };
    }

    function saveState() {
        const tab = getActiveTab();
        if (!tab) return;

        tab.rawText = state.rawText;
        if (!Array.isArray(tab.stateNovelIds)) tab.stateNovelIds = [];
        if (!tab.stateNovelIds.includes(novelId)) tab.stateNovelIds.push(novelId);

        try {
            const { rawText, ...savedState } = state;
            saveTabs();
            localStorage.setItem(getStateKey(), JSON.stringify(savedState));
        } catch (e) {
            console.error('取込状態の保存に失敗しました:', e);
        }
    }

    function loadState(tab, initialState = null) {
        state = createDefaultState();
        state.rawText = tab ? tab.rawText || '' : '';

        try {
            const raw = initialState
                ? JSON.stringify(initialState)
                : localStorage.getItem(getStateKey());
            if (!raw) return;
            const parsed = JSON.parse(raw);
            if (!parsed || typeof parsed !== 'object') return;
            state.lines = Array.isArray(parsed.lines) ? parsed.lines : [];
            state.currentIndex = Number.isInteger(parsed.currentIndex) ? parsed.currentIndex : 0;
            state.history = Array.isArray(parsed.history) ? parsed.history : [];
            state.lastChoice = parsed.lastChoice || null;
            state.lastItem = parsed.lastItem || null;
            state.selectedEnd = Number.isInteger(parsed.selectedEnd)
                ? Math.max(state.currentIndex, parsed.selectedEnd)
                : state.currentIndex;
            const validModes = ['speech', 'thought', 'narration', 'system'];
            state.selectedMode = validModes.includes(parsed.selectedMode) ? parsed.selectedMode : 'speech';
            state.prefabNum = Math.max(1, Math.min(99, Number(parsed.prefabNum) || 1));
            state.isOpen = Boolean(parsed.isOpen);
            state.view = parsed.view === 'process' && state.lines.length > 0 ? 'process' : 'input';
            state.pos = parsed.pos && typeof parsed.pos.left === 'number' && typeof parsed.pos.top === 'number'
                ? parsed.pos
                : null;
        } catch (e) {
            console.error('取込状態の読み込みに失敗しました:', e);
        }
    }

    function loadTabs() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            const parsed = raw ? JSON.parse(raw) : [];
            tabs = Array.isArray(parsed)
                ? parsed.filter(tab =>
                    tab &&
                    typeof tab.id === 'string' &&
                    typeof tab.ownerNovelId === 'string' &&
                    typeof tab.title === 'string'
                ).map(tab => ({
                    id: tab.id,
                    title: tab.title,
                    ownerNovelId: tab.ownerNovelId,
                    shared: Boolean(tab.shared),
                    rawText: typeof tab.rawText === 'string' ? tab.rawText : '',
                    stateNovelIds: Array.isArray(tab.stateNovelIds)
                        ? tab.stateNovelIds.filter(id => typeof id === 'string')
                        : []
                }))
                : [];
        } catch (e) {
            console.error('取込タブの読み込みに失敗しました:', e);
            tabs = [];
        }

        const legacyRaw = localStorage.getItem(LEGACY_STORAGE_KEY);
        if (legacyRaw && tabs.length === 0) {
            try {
                const legacyState = JSON.parse(legacyRaw);
                if (!legacyState || typeof legacyState !== 'object') {
                    throw new Error('既存の取込状態の形式が不正です');
                }
                const migratedTab = createTab('タブ 1');
                migratedTab.rawText = typeof legacyState.rawText === 'string' ? legacyState.rawText : '';
                migratedTab.stateNovelIds.push(novelId);
                tabs.push(migratedTab);
                activeTabId = migratedTab.id;
                saveTabs();
                const { rawText, ...savedState } = legacyState;
                localStorage.setItem(getStateKey(migratedTab.id), JSON.stringify(savedState));
                localStorage.removeItem(LEGACY_STORAGE_KEY);
            } catch (e) {
                console.error('既存の取込状態の移行に失敗しました:', e);
            }
        }

        if (!tabs.some(tab => tab.ownerNovelId === novelId)) {
            const tab = createTab();
            tabs.push(tab);
            saveTabs();
        }

        const savedTabId = localStorage.getItem(getActiveTabKey());
        const visibleTabs = getVisibleTabs();
        activeTabId = visibleTabs.some(tab => tab.id === savedTabId)
            ? savedTabId
            : (visibleTabs.find(tab => tab.ownerNovelId === novelId) || visibleTabs[0]).id;
        localStorage.setItem(getActiveTabKey(), activeTabId);
        loadState(getActiveTab());
    }

    function activateTab(tabId) {
        if (tabId === activeTabId || !getVisibleTabs().some(tab => tab.id === tabId)) return;
        saveState();
        activeTabId = tabId;
        localStorage.setItem(getActiveTabKey(), activeTabId);
        loadState(getActiveTab());

        if (!winEl) return;
        const textarea = winEl.querySelector('#si-raw-textarea');
        textarea.value = state.rawText;
        winEl.style.right = state.pos ? 'auto' : '28px';
        winEl.style.left = state.pos ? `${Math.max(0, Math.min(window.innerWidth - 120, state.pos.left))}px` : '';
        winEl.style.top = state.pos ? `${Math.max(0, Math.min(window.innerHeight - 60, state.pos.top))}px` : '84px';
        state.isOpen = true;
        winEl.hidden = false;
        if (state.view === 'process' && state.lines.length > 0) {
            showProcessView();
            renderProcess();
        } else {
            state.view = 'input';
            showInputView();
        }
        renderTabs();
        saveState();
    }

    function renderTabs() {
        if (!winEl) return;
        const tabList = winEl.querySelector('#si-tab-list');
        const renameBtn = winEl.querySelector('#si-rename-tab-btn');
        const shareBtn = winEl.querySelector('#si-share-tab-btn');
        const deleteBtn = winEl.querySelector('#si-delete-tab-btn');
        const visibleTabs = getVisibleTabs();
        tabList.innerHTML = '';
        visibleTabs.forEach(tab => {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = `si-tab${tab.id === activeTabId ? ' is-active' : ''}`;
            button.setAttribute('role', 'tab');
            button.setAttribute('aria-selected', String(tab.id === activeTabId));
            button.textContent = tab.shared ? `${tab.title}（共有）` : tab.title;
            button.title = tab.title;
            button.addEventListener('click', () => activateTab(tab.id));
            tabList.appendChild(button);
        });

        const activeTab = getActiveTab();
        renameBtn.disabled = !activeTab;
        shareBtn.textContent = activeTab && activeTab.shared
            ? (activeTab.ownerNovelId === novelId ? '共有を解除' : '共有中')
            : '他の小説と共有';
        shareBtn.disabled = !activeTab || (activeTab.shared && activeTab.ownerNovelId !== novelId);
        deleteBtn.disabled = visibleTabs.length <= 1;
    }

    function renameActiveTab() {
        const tab = getActiveTab();
        if (!tab) return;
        const title = window.prompt('タブ名を入力してください', tab.title);
        if (title === null) return;
        const normalizedTitle = title.trim();
        if (!normalizedTitle) return;
        tab.title = normalizedTitle.slice(0, 32);
        saveTabs();
        renderTabs();
    }

    function deleteActiveTab() {
        const tab = getActiveTab();
        if (!tab || getVisibleTabs().length <= 1) return;
        const message = tab.shared
            ? `共有タブ「${tab.title}」を削除すると、ほかの小説からも削除されます。よろしいですか？`
            : `タブ「${tab.title}」を削除しますか？`;
        if (!window.confirm(message)) return;

        (tab.stateNovelIds || []).forEach(id => {
            localStorage.removeItem(getStateKey(tab.id, id));
        });
        tabs = tabs.filter(item => item.id !== tab.id);
        saveTabs();
        const nextTab = getVisibleTabs()[0];
        activeTabId = nextTab.id;
        localStorage.setItem(getActiveTabKey(), activeTabId);
        loadState(nextTab);
        if (winEl) {
            winEl.querySelector('#si-raw-textarea').value = state.rawText;
            state.isOpen = true;
            winEl.hidden = false;
            if (state.view === 'process' && state.lines.length > 0) {
                showProcessView();
                renderProcess();
            } else {
                state.view = 'input';
                showInputView();
            }
            renderTabs();
            saveState();
        }
    }

    function getSelectionRange() {
        const total = state.lines.length;
        if (state.currentIndex >= total) {
            return { start: total, end: total - 1, count: 0 };
        }
        const start = state.currentIndex;
        const end = Math.min(total - 1, Math.max(start, state.selectedEnd));
        return { start, end, count: end - start + 1 };
    }

    function resetSelectionToCurrent() {
        state.selectedEnd = state.currentIndex;
    }

    function getShortLabel(name, fallback = '人') {
        const t = (name || '').trim();
        return t ? t.slice(0, 2) : fallback;
    }

    function parseLineHint(rawLine) {
        const trimmed = rawLine.trim();
        const namedMatch = trimmed.match(/^([^「『（(]+?)\s*([「『（(])([\s\S]*?)([」』）)])$/);
        if (namedMatch) {
            const isThought = namedMatch[2] === '（' || namedMatch[2] === '(';
            return {
                speakerHint: namedMatch[1].trim(),
                dialogueText: namedMatch[3].trim(),
                isDialogue: true,
                isThought
            };
        }
        const quoteMatch = trimmed.match(/^([「『])([\s\S]*?)([」』])$/);
        if (quoteMatch) {
            return {
                speakerHint: '',
                dialogueText: quoteMatch[2].trim(),
                isDialogue: true,
                isThought: false
            };
        }
        const thoughtMatch = trimmed.match(/^([（(])([\s\S]*?)([）)])$/);
        if (thoughtMatch) {
            return {
                speakerHint: '',
                dialogueText: thoughtMatch[2].trim(),
                isDialogue: true,
                isThought: true
            };
        }
        return {
            speakerHint: '',
            dialogueText: rawLine.replace(/^[ \s]+/, ''),
            isDialogue: false,
            isThought: false
        };
    }

    function findMatchedCharacter(chars, speakerHint) {
        if (!speakerHint) return null;
        return chars.find(c =>
            c.name === speakerHint ||
            c.chat_name === speakerHint ||
            c.alias === speakerHint ||
            (c.name && c.name.includes(speakerHint))
        ) || null;
    }

    function extractTextForChoice(rawLine, choice) {
        if (choice.type === 'narration') {
            return rawLine.replace(/^[ \s]+/, '');
        }
        if (choice.type === 'system') {
            return rawLine.trim();
        }
        if (choice.type === 'divider' || choice.type === 'cutin' || choice.type === 'background' || choice.type === 'illustration' || choice.type === 'flag' || choice.type === 'branch') {
            return '';
        }
        const hint = parseLineHint(rawLine);
        return hint.isDialogue ? hint.dialogueText : rawLine.trim();
    }

    function makeDraggable(windowEl, handleEl) {
        let isDragging = false;
        let startX = 0;
        let startY = 0;
        let origLeft = 0;
        let origTop = 0;

        handleEl.addEventListener('mousedown', (e) => {
            if (e.target.closest('button')) return;
            isDragging = true;
            const rect = windowEl.getBoundingClientRect();
            origLeft = rect.left;
            origTop = rect.top;
            startX = e.clientX;
            startY = e.clientY;
            windowEl.style.right = 'auto';
            windowEl.style.left = `${origLeft}px`;
            windowEl.style.top = `${origTop}px`;
            e.preventDefault();
        });

        window.addEventListener('mousemove', (e) => {
            if (!isDragging) return;
            const nextLeft = Math.max(0, Math.min(window.innerWidth - 120, origLeft + (e.clientX - startX)));
            const nextTop = Math.max(0, Math.min(window.innerHeight - 60, origTop + (e.clientY - startY)));
            windowEl.style.left = `${nextLeft}px`;
            windowEl.style.top = `${nextTop}px`;
            state.pos = { left: nextLeft, top: nextTop };
        });

        window.addEventListener('mouseup', () => {
            if (!isDragging) return;
            isDragging = false;
            saveState();
        });
    }

    function insertEventItemOnly(item) {
        if (api && typeof api.appendItem === 'function') {
            api.appendItem(item);
        }
    }

    function buildMergedItem(start, end, choice) {
        if (choice.type === 'divider') {
            return { type: 'divider' };
        }
        const parts = [];
        for (let i = start; i <= end; i++) {
            parts.push(extractTextForChoice(state.lines[i], choice));
        }
        const mergedText = parts.join('\n');
        if (choice.type === 'narration') {
            return { type: 'narration', text: mergedText };
        }
        if (choice.type === 'system') {
            return { type: 'system', text: mergedText };
        }
        return {
            type: choice.type === 'thought' ? 'thought' : 'speech',
            character_id: choice.character_id,
            prefab_num: choice.prefab_num || 1,
            text: mergedText
        };
    }

    function advanceWithChoice(choice) {
        const range = getSelectionRange();
        if (range.count <= 0) return;

        const item = buildMergedItem(range.start, range.end, choice);
        if (api && typeof api.appendItem === 'function') {
            api.appendItem(item);
        }

        const prevLastItem = state.lastItem;
        const prevLastChoice = state.lastChoice;

        state.lastItem = item;
        state.lastChoice = {
            type: choice.type,
            character_id: choice.character_id || null,
            prefab_num: choice.prefab_num || 1,
            label: choice.label
        };

        state.history.push({
            index: range.start,
            count: range.count,
            mode: 'new',
            prevLastItem,
            prevLastChoice
        });

        state.currentIndex = range.end + 1;
        resetSelectionToCurrent();
        saveState();
        renderProcess();
    }

    function appendToSameCell(withBlankLine = false) {
        const range = getSelectionRange();
        if (range.count <= 0 || !state.lastChoice || !state.lastItem) return;
        if (state.lastChoice.type === 'divider') return;

        const extraParts = [];
        for (let i = range.start; i <= range.end; i++) {
            extraParts.push(extractTextForChoice(state.lines[i], state.lastChoice));
        }

        const prevLastItem = state.lastItem;
        const prevLastChoice = state.lastChoice;
        const separator = withBlankLine ? '\n\n' : '\n';
        const mergedItem = Object.assign({}, prevLastItem, {
            text: `${prevLastItem.text || ''}${separator}${extraParts.join('\n')}`
        });

        if (api && typeof api.undo === 'function') {
            api.undo();
        }
        if (api && typeof api.appendItem === 'function') {
            api.appendItem(mergedItem);
        }

        state.lastItem = mergedItem;
        state.history.push({
            index: range.start,
            count: range.count,
            mode: 'merge',
            prevLastItem,
            prevLastChoice
        });

        state.currentIndex = range.end + 1;
        resetSelectionToCurrent();
        saveState();
        renderProcess();
    }

    function bindKeyboardShortcuts() {
        if (keyListenerBound) return;
        keyListenerBound = true;

        window.addEventListener('keydown', (e) => {
            if (!winEl || winEl.hidden || state.view !== 'process') return;
            const activeTag = document.activeElement ? document.activeElement.tagName : '';
            if (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT') return;
            if (state.currentIndex >= state.lines.length) return;

            if (e.shiftKey && e.key === 'ArrowUp') {
                e.preventDefault();
                if (state.selectedEnd < state.lines.length - 1) {
                    state.selectedEnd += 1;
                    saveState();
                    renderProcess();
                }
                return;
            }

            if (e.shiftKey && e.key === 'ArrowDown') {
                e.preventDefault();
                if (state.selectedEnd > state.currentIndex) {
                    state.selectedEnd -= 1;
                    saveState();
                    renderProcess();
                }
                return;
            }

            if (e.key === 'Enter' && !e.shiftKey && !e.ctrlKey && !e.metaKey) {
                const rawLine = state.lines[state.currentIndex];
                const hint = parseLineHint(rawLine);
                const chars = api && typeof api.getCharacters === 'function' ? api.getCharacters() : [];
                const matched = findMatchedCharacter(chars, hint.speakerHint);

                if (matched) {
                    e.preventDefault();
                    const isPrefab = matched.type === 'prefab';
                    const baseName = matched.chat_name || matched.name || '名称未設定';
                    const displayLabel = isPrefab ? `${baseName}${state.prefabNum}` : baseName;
                    const mode = hint.isThought ? 'thought' : (state.selectedMode === 'thought' ? 'thought' : 'speech');
                    const modeSuffix = mode === 'thought' ? '（心の声）' : '';
                    advanceWithChoice({
                        type: mode,
                        character_id: matched.id,
                        prefab_num: isPrefab ? state.prefabNum : 1,
                        label: `${displayLabel}${modeSuffix}`
                    });
                    return;
                }

                if (state.lastChoice && state.lastItem && state.lastChoice.type !== 'divider') {
                    e.preventDefault();
                    appendToSameCell(false);
                }
                return;
            }

            if (state.lastChoice && state.lastItem && state.lastChoice.type !== 'divider' && !e.ctrlKey && !e.metaKey) {
                if ((e.key === 'r' || e.key === 'R') && e.shiftKey) {
                    e.preventDefault();
                    appendToSameCell(true);
                    return;
                }
                if (e.key === 'b' || e.key === 'B') {
                    e.preventDefault();
                    appendToSameCell(true);
                    return;
                }
                if ((e.key === 'r' || e.key === 'R') && !e.shiftKey) {
                    e.preventDefault();
                    appendToSameCell(false);
                    return;
                }
            }
        });
    }

    function buildWindow() {
        if (winEl) return winEl;

        winEl = document.createElement('div');
        winEl.id = 'script-importer-window';
        winEl.className = 'si-floating-window';
        winEl.hidden = true;

        winEl.innerHTML = `
            <div class="si-header" id="si-drag-handle">
                <div class="si-title">
                    <span>📥 テキスト一括取り込み</span>
                    <span class="si-progress" id="si-progress"></span>
                </div>
                <div class="si-header-actions">
                    <button type="button" class="mini-btn" id="si-reset-btn" hidden>最初に戻る</button>
                    <button type="button" class="mini-btn" id="si-close-btn">✕</button>
                </div>
            </div>

            <div class="si-body">
                <div class="si-tab-toolbar">
                    <div class="si-tab-list" id="si-tab-list" role="tablist" aria-label="取込タブ"></div>
                    <div class="si-tab-actions">
                        <button type="button" class="mini-btn" id="si-add-tab-btn">＋</button>
                        <button type="button" class="mini-btn" id="si-rename-tab-btn">名前</button>
                        <button type="button" class="mini-btn" id="si-share-tab-btn"></button>
                        <button type="button" class="mini-btn" id="si-delete-tab-btn">削除</button>
                    </div>
                </div>
                <div class="si-input-view" id="si-input-view">
                    <div class="setting-label">文章を貼り付けるか、.txt ファイルを選択してください</div>
                    <textarea id="si-raw-textarea" class="si-textarea custom-scroll"></textarea>
                    <div class="si-input-footer">
                        <div>
                            <input type="file" id="si-file-input" accept=".txt,.md,text/plain" hidden>
                            <button type="button" class="mini-btn" id="si-select-file-btn">📄 ファイル選択</button>
                        </div>
                        <button type="button" class="mini-btn accent" id="si-start-btn">逆順にして開始 →</button>
                    </div>
                </div>

                <div class="si-process-view" id="si-process-view" hidden>
                    <div class="si-lines-area custom-scroll" id="si-lines-area"></div>
                    <div class="si-control-panel custom-scroll" id="si-control-panel"></div>
                    <div class="si-footer-nav">
                        <button type="button" class="mini-btn" id="si-back-btn">↶ 1行戻る</button>
                        <button type="button" class="mini-btn" id="si-skip-btn">スキップ →</button>
                    </div>
                </div>
            </div>
        `;

        document.body.appendChild(winEl);
        makeDraggable(winEl, winEl.querySelector('#si-drag-handle'));
        bindKeyboardShortcuts();

        if (state.pos) {
            winEl.style.right = 'auto';
            winEl.style.left = `${Math.max(0, Math.min(window.innerWidth - 120, state.pos.left))}px`;
            winEl.style.top = `${Math.max(0, Math.min(window.innerHeight - 60, state.pos.top))}px`;
        }

        const closeBtn = winEl.querySelector('#si-close-btn');
        const resetBtn = winEl.querySelector('#si-reset-btn');
        const rawTextarea = winEl.querySelector('#si-raw-textarea');
        const fileInput = winEl.querySelector('#si-file-input');
        const selectFileBtn = winEl.querySelector('#si-select-file-btn');
        const startBtn = winEl.querySelector('#si-start-btn');
        const backBtn = winEl.querySelector('#si-back-btn');
        const skipBtn = winEl.querySelector('#si-skip-btn');
        const addTabBtn = winEl.querySelector('#si-add-tab-btn');
        const renameTabBtn = winEl.querySelector('#si-rename-tab-btn');
        const shareTabBtn = winEl.querySelector('#si-share-tab-btn');
        const deleteTabBtn = winEl.querySelector('#si-delete-tab-btn');

        rawTextarea.value = state.rawText || '';
        renderTabs();
        rawTextarea.addEventListener('input', () => {
            state.rawText = rawTextarea.value;
            saveState();
        });

        addTabBtn.addEventListener('click', () => {
            saveState();
            const tab = createTab();
            tabs.push(tab);
            saveTabs();
            activeTabId = tab.id;
            localStorage.setItem(getActiveTabKey(), activeTabId);
            loadState(tab);
            rawTextarea.value = '';
            state.isOpen = true;
            showInputView();
            renderTabs();
            saveState();
        });

        renameTabBtn.addEventListener('click', renameActiveTab);

        shareTabBtn.addEventListener('click', () => {
            const tab = getActiveTab();
            if (!tab || (tab.shared && tab.ownerNovelId !== novelId)) return;
            tab.shared = !tab.shared;
            saveTabs();
            renderTabs();
        });

        deleteTabBtn.addEventListener('click', deleteActiveTab);

        closeBtn.addEventListener('click', () => {
            winEl.hidden = true;
            state.isOpen = false;
            saveState();
        });

        resetBtn.addEventListener('click', () => {
            state.view = 'input';
            saveState();
            showInputView();
        });

        selectFileBtn.addEventListener('click', () => fileInput.click());
        fileInput.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = (ev) => {
                rawTextarea.value = String(ev.target.result || '');
                state.rawText = rawTextarea.value;
                saveState();
            };
            reader.readAsText(file, 'UTF-8');
            fileInput.value = '';
        });

        startBtn.addEventListener('click', () => {
            const raw = rawTextarea.value || '';
            const lines = raw
                .replace(/\r\n/g, '\n')
                .split('\n')
                .map(l => l.trimEnd())
                .filter(l => l.trim().length > 0);

            if (lines.length === 0) return;

            state.rawText = raw;
            state.lines = lines;
            state.currentIndex = 0;
            state.selectedEnd = 0;
            state.history = [];
            state.lastChoice = null;
            state.lastItem = null;
            state.view = 'process';
            saveState();
            showProcessView();
            renderProcess();
        });

        backBtn.addEventListener('click', () => {
            if (state.history.length === 0) return;
            const prev = state.history.pop();

            if (prev.mode === 'merge') {
                if (api && typeof api.undo === 'function') {
                    api.undo();
                }
                if (prev.prevLastItem && api && typeof api.appendItem === 'function') {
                    api.appendItem(prev.prevLastItem);
                }
            } else if (prev.mode === 'new') {
                if (api && typeof api.undo === 'function') {
                    api.undo();
                }
            }

            state.lastItem = prev.prevLastItem || null;
            state.lastChoice = prev.prevLastChoice || null;
            state.currentIndex = prev.index;
            resetSelectionToCurrent();
            saveState();
            renderProcess();
        });

        skipBtn.addEventListener('click', () => {
            const range = getSelectionRange();
            if (range.count <= 0) return;
            state.history.push({
                index: range.start,
                count: range.count,
                mode: 'skip',
                prevLastItem: state.lastItem,
                prevLastChoice: state.lastChoice
            });
            state.currentIndex = range.end + 1;
            resetSelectionToCurrent();
            saveState();
            renderProcess();
        });

        if (state.view === 'process' && state.lines.length > 0) {
            showProcessView();
            renderProcess();
        } else {
            showInputView();
        }

        if (state.isOpen) {
            winEl.hidden = false;
        }

        return winEl;
    }

    function showInputView() {
        winEl.querySelector('#si-input-view').hidden = false;
        winEl.querySelector('#si-process-view').hidden = true;
        winEl.querySelector('#si-reset-btn').hidden = true;
        winEl.querySelector('#si-progress').textContent = '';
    }

    function showProcessView() {
        winEl.querySelector('#si-input-view').hidden = true;
        winEl.querySelector('#si-process-view').hidden = false;
        winEl.querySelector('#si-reset-btn').hidden = false;
    }

    function renderProcess() {
        const linesArea = winEl.querySelector('#si-lines-area');
        const panel = winEl.querySelector('#si-control-panel');
        const progressEl = winEl.querySelector('#si-progress');
        const backBtn = winEl.querySelector('#si-back-btn');
        const skipBtn = winEl.querySelector('#si-skip-btn');

        const total = state.lines.length;
        const idx = state.currentIndex;
        const range = getSelectionRange();

        progressEl.textContent = idx < total ? `${idx + 1} / ${total}` : '完了';
        backBtn.disabled = state.history.length === 0;
        skipBtn.disabled = idx >= total;
        backBtn.textContent = state.history.length > 0 && (state.history[state.history.length - 1].count || 1) > 1
            ? `↶ ${state.history[state.history.length - 1].count}行戻る`
            : '↶ 1行戻る';

        linesArea.innerHTML = '';
        for (let i = total - 1; i >= 0; i--) {
            if (i < idx) continue;
            const row = document.createElement('div');
            const isSelected = i >= range.start && i <= range.end && range.count > 1;
            row.className = 'si-line-row'
                + (i === idx ? ' is-current' : '')
                + (isSelected ? ' is-selected' : '');
            row.textContent = state.lines[i];
            row.title = 'Shift+クリック または Shift+↑ で複数行選択';
            row.addEventListener('click', (e) => {
                if (e.shiftKey) {
                    state.selectedEnd = Math.max(state.currentIndex, i);
                } else {
                    state.selectedEnd = i;
                }
                saveState();
                renderProcess();
            });
            linesArea.appendChild(row);
        }
        requestAnimationFrame(() => {
            linesArea.scrollTop = linesArea.scrollHeight;
        });

        panel.innerHTML = '';
        if (idx >= total) {
            panel.innerHTML = `
                <div class="si-current-preview">すべての行を取り込みました。</div>
                <div class="speaker-chip-list">
                    <button type="button" class="mini-btn accent" id="si-done-close-btn">閉じる</button>
                </div>
            `;
            panel.querySelector('#si-done-close-btn').addEventListener('click', () => {
                winEl.hidden = true;
                state.isOpen = false;
                saveState();
            });
            return;
        }

        const rawLine = state.lines[idx];
        const hint = parseLineHint(rawLine);
        const chars = api && typeof api.getCharacters === 'function' ? api.getCharacters() : [];
        const matchedChar = findMatchedCharacter(chars, hint.speakerHint);

        const preview = document.createElement('div');
        preview.className = 'si-current-preview';
        preview.textContent = rawLine.trim();
        if (range.count > 1) {
            const badge = document.createElement('span');
            badge.className = 'si-multi-badge';
            badge.textContent = `計 ${range.count} 行を結合`;
            preview.appendChild(badge);
        }
        panel.appendChild(preview);

        if (matchedChar) {
            const baseName = matchedChar.chat_name || matchedChar.name || '名称未設定';
            const displayLabel = matchedChar.type === 'prefab' ? `${baseName}${state.prefabNum}` : baseName;
            const autoBtn = document.createElement('button');
            autoBtn.type = 'button';
            autoBtn.className = 'si-repeat-btn';
            autoBtn.innerHTML = `自動認識で追加 ・ ${displayLabel} <span class="si-repeat-key">Enter</span>`;
            autoBtn.addEventListener('click', () => {
                const mode = hint.isThought ? 'thought' : (state.selectedMode === 'thought' ? 'thought' : 'speech');
                const modeSuffix = mode === 'thought' ? '（心の声）' : '';
                advanceWithChoice({
                    type: mode,
                    character_id: matchedChar.id,
                    prefab_num: matchedChar.type === 'prefab' ? state.prefabNum : 1,
                    label: `${displayLabel}${modeSuffix}`
                });
            });
            panel.appendChild(autoBtn);
        }

        if (state.lastChoice && state.lastChoice.label && state.lastItem && state.lastChoice.type !== 'divider') {
            const repeatRow = document.createElement('div');
            repeatRow.className = 'si-repeat-row';

            const repeatBtn = document.createElement('button');
            repeatBtn.type = 'button';
            repeatBtn.className = 'si-repeat-btn';
            repeatBtn.innerHTML = `同じセルに追加 ・ ${state.lastChoice.label} <span class="si-repeat-key">${matchedChar ? 'R' : 'R / Enter'}</span>`;
            repeatBtn.addEventListener('click', () => appendToSameCell(false));

            const repeatBlankBtn = document.createElement('button');
            repeatBlankBtn.type = 'button';
            repeatBlankBtn.className = 'si-repeat-btn';
            repeatBlankBtn.innerHTML = `空行を挟んで追加 <span class="si-repeat-key">B / Shift+R</span>`;
            repeatBlankBtn.addEventListener('click', () => appendToSameCell(true));

            repeatRow.append(repeatBtn, repeatBlankBtn);
            panel.appendChild(repeatRow);
        }

        const shortcutHint = document.createElement('div');
        shortcutHint.className = 'si-shortcut-hint';
        shortcutHint.textContent = 'Shift+↑ または Shift+クリックで複数行をまとめて1セルに結合';
        panel.appendChild(shortcutHint);

        const settingsRow = document.createElement('div');
        settingsRow.className = 'settings-row';

        const typeGroup = document.createElement('div');
        typeGroup.className = 'setting-group';
        const typeLabel = document.createElement('label');
        typeLabel.className = 'setting-label';
        typeLabel.textContent = '種類';
        const modeRow = document.createElement('div');
        modeRow.className = 'mode-toggle-row';

        const modes = [
            { key: 'speech', label: 'セリフ' },
            { key: 'thought', label: '心の声' },
            { key: 'narration', label: 'ナレーション' },
            { key: 'system', label: 'システム' }
        ];
        modes.forEach(m => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'mode-pill' + (state.selectedMode === m.key ? ' is-active' : '');
            b.textContent = m.label;
            b.addEventListener('click', () => {
                if (m.key === 'narration' || m.key === 'system') {
                    advanceWithChoice({ type: m.key, label: m.label });
                } else {
                    state.selectedMode = m.key;
                    saveState();
                    renderProcess();
                }
            });
            modeRow.appendChild(b);
        });
        typeGroup.append(typeLabel, modeRow);

        const eventGroup = document.createElement('div');
        eventGroup.className = 'setting-group event-group';
        const eventLabel = document.createElement('label');
        eventLabel.className = 'setting-label';
        eventLabel.textContent = 'イベント';
        const eventControls = document.createElement('div');
        eventControls.className = 'event-controls';

        const cutinSelect = document.createElement('select');
        cutinSelect.className = 'control-select';
        chars.filter(c => c.type !== 'prefab' && c.has_cutin).forEach(c => {
            const opt = document.createElement('option');
            opt.value = c.id;
            opt.textContent = c.name || '名称未設定';
            cutinSelect.appendChild(opt);
        });

        const cutinBtn = document.createElement('button');
        cutinBtn.type = 'button';
        cutinBtn.className = 'mini-btn accent';
        cutinBtn.textContent = '✦ カットイン';
        cutinBtn.addEventListener('click', () => {
            const charId = cutinSelect.value;
            if (!charId) return;
            insertEventItemOnly({ type: 'cutin', character_id: charId });
        });

        const illustBtn = document.createElement('button');
        illustBtn.type = 'button';
        illustBtn.className = 'mini-btn';
        illustBtn.textContent = '🎨 挿絵';

        const bgBtn = document.createElement('button');
        bgBtn.type = 'button';
        bgBtn.className = 'mini-btn';
        bgBtn.textContent = '🖼 背景';

        const dividerBtn = document.createElement('button');
        dividerBtn.type = 'button';
        dividerBtn.className = 'mini-btn';
        dividerBtn.textContent = '✦ ✦ ✦';
        dividerBtn.addEventListener('click', () => {
            insertEventItemOnly({ type: 'divider' });
        });

        const flagBtn = document.createElement('button');
        flagBtn.type = 'button';
        flagBtn.className = 'mini-btn';
        flagBtn.textContent = '🚩 ポイント';

        const branchBtn = document.createElement('button');
        branchBtn.type = 'button';
        branchBtn.className = 'mini-btn';
        branchBtn.textContent = '🌿 分岐';
        branchBtn.addEventListener('click', () => {
            insertEventItemOnly({
                type: 'branch',
                title: 'どうする？',
                routes: [
                    { id: `rt_${Date.now()}_1`, label: '選択肢1', merge_flag: '', items: [] },
                    { id: `rt_${Date.now()}_2`, label: '選択肢2', merge_flag: '', items: [] }
                ]
            });
        });

        const newChapBtn = document.createElement('button');
        newChapBtn.type = 'button';
        newChapBtn.className = 'mini-btn';
        newChapBtn.textContent = '＋ 章';
        newChapBtn.addEventListener('click', () => {
            if (api && typeof api.createChapter === 'function') {
                api.createChapter(rawLine.trim());
            }
            state.history.push({
                index: state.currentIndex,
                count: 1,
                mode: 'chapter',
                prevLastItem: state.lastItem,
                prevLastChoice: state.lastChoice
            });
            state.currentIndex += 1;
            resetSelectionToCurrent();
            saveState();
            renderProcess();
        });

        eventControls.append(cutinSelect, cutinBtn, illustBtn, bgBtn, dividerBtn, flagBtn, branchBtn, newChapBtn);
        eventGroup.append(eventLabel, eventControls);
        settingsRow.append(typeGroup, eventGroup);
        panel.appendChild(settingsRow);

        const inlinePopHost = document.createElement('div');
        panel.appendChild(inlinePopHost);

        let openPop = null;
        const closeInlinePop = () => {
            inlinePopHost.innerHTML = '';
            openPop = null;
        };

        illustBtn.addEventListener('click', () => {
            if (openPop === 'illust') {
                closeInlinePop();
                return;
            }
            openPop = 'illust';
            let draftImg = '';
            inlinePopHost.innerHTML = `
                <div class="bg-popover">
                    <div class="popover-title">挿絵設定</div>
                    <div class="bg-preview-box" id="si-illust-preview">未選択</div>
                    <input type="file" id="si-illust-file" accept="image/*" hidden>
                    <button type="button" id="si-illust-file-btn" class="mini-btn" style="width:100%;justify-content:center;">画像を選択</button>
                    <div class="bg-field-row">
                        <span>タイトル</span>
                        <input type="text" id="si-illust-title" class="control-input" placeholder="任意">
                    </div>
                    <div class="bg-field-row">
                        <span>表示方法</span>
                        <select id="si-illust-trigger" class="control-select">
                            <option value="auto">自動</option>
                            <option value="button">ボタン</option>
                            <option value="both">自動＋ボタン</option>
                        </select>
                    </div>
                    <div class="popover-actions">
                        <button type="button" id="si-illust-cancel" class="mini-btn">閉じる</button>
                        <button type="button" id="si-illust-insert" class="mini-btn accent" disabled>挿入</button>
                    </div>
                </div>
            `;
            const fileEl = inlinePopHost.querySelector('#si-illust-file');
            const previewEl = inlinePopHost.querySelector('#si-illust-preview');
            const insertEl = inlinePopHost.querySelector('#si-illust-insert');
            inlinePopHost.querySelector('#si-illust-file-btn').addEventListener('click', () => fileEl.click());
            fileEl.addEventListener('change', (e) => {
                const file = e.target.files[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = (ev) => {
                    draftImg = ev.target.result;
                    previewEl.style.backgroundImage = `url("${draftImg}")`;
                    previewEl.textContent = '';
                    insertEl.disabled = false;
                };
                reader.readAsDataURL(file);
                fileEl.value = '';
            });
            inlinePopHost.querySelector('#si-illust-cancel').addEventListener('click', closeInlinePop);
            insertEl.addEventListener('click', () => {
                if (!draftImg) return;
                insertEventItemOnly({
                    type: 'illustration',
                    illust_image: draftImg,
                    illust_title: inlinePopHost.querySelector('#si-illust-title').value.trim(),
                    illust_trigger: inlinePopHost.querySelector('#si-illust-trigger').value || 'auto'
                });
                closeInlinePop();
            });
        });

        bgBtn.addEventListener('click', () => {
            if (openPop === 'bg') {
                closeInlinePop();
                return;
            }
            openPop = 'bg';
            let draftImg = '';
            inlinePopHost.innerHTML = `
                <div class="bg-popover">
                    <div class="popover-title">背景設定</div>
                    <div class="bg-preview-box" id="si-bg-preview">未選択</div>
                    <input type="file" id="si-bg-file" accept="image/*" hidden>
                    <button type="button" id="si-bg-file-btn" class="mini-btn" style="width:100%;justify-content:center;">画像を選択</button>
                    <div class="bg-field-row">
                        <span>範囲</span>
                        <select id="si-bg-scope" class="control-select">
                            <option value="until_next">次の背景まで</option>
                            <option value="chapter">この章まで</option>
                            <option value="all">全章</option>
                        </select>
                    </div>
                    <div class="bg-field-row">
                        <span>濃さ</span>
                        <input type="range" id="si-bg-opacity" min="0.05" max="0.5" step="0.05" value="0.2">
                        <span id="si-bg-opacity-val">20%</span>
                    </div>
                    <div class="popover-actions">
                        <button type="button" id="si-bg-cancel" class="mini-btn">閉じる</button>
                        <button type="button" id="si-bg-clear" class="mini-btn">背景解除を挿入</button>
                        <button type="button" id="si-bg-insert" class="mini-btn accent" disabled>挿入</button>
                    </div>
                </div>
            `;
            const fileEl = inlinePopHost.querySelector('#si-bg-file');
            const previewEl = inlinePopHost.querySelector('#si-bg-preview');
            const opacityEl = inlinePopHost.querySelector('#si-bg-opacity');
            const opacityValEl = inlinePopHost.querySelector('#si-bg-opacity-val');
            const insertEl = inlinePopHost.querySelector('#si-bg-insert');
            inlinePopHost.querySelector('#si-bg-file-btn').addEventListener('click', () => fileEl.click());
            fileEl.addEventListener('change', (e) => {
                const file = e.target.files[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = (ev) => {
                    draftImg = ev.target.result;
                    previewEl.style.backgroundImage = `url("${draftImg}")`;
                    previewEl.textContent = '';
                    insertEl.disabled = false;
                };
                reader.readAsDataURL(file);
                fileEl.value = '';
            });
            opacityEl.addEventListener('input', () => {
                opacityValEl.textContent = `${Math.round(Number(opacityEl.value) * 100)}%`;
            });
            inlinePopHost.querySelector('#si-bg-cancel').addEventListener('click', closeInlinePop);
            inlinePopHost.querySelector('#si-bg-clear').addEventListener('click', () => {
                insertEventItemOnly({ type: 'background', bg_image: '', bg_scope: 'until_next', bg_opacity: 0 });
                closeInlinePop();
            });
            insertEl.addEventListener('click', () => {
                if (!draftImg) return;
                insertEventItemOnly({
                    type: 'background',
                    bg_image: draftImg,
                    bg_scope: inlinePopHost.querySelector('#si-bg-scope').value || 'until_next',
                    bg_opacity: Number(opacityEl.value) || 0.2
                });
                closeInlinePop();
            });
        });

        flagBtn.addEventListener('click', () => {
            if (openPop === 'flag') {
                closeInlinePop();
                return;
            }
            openPop = 'flag';
            inlinePopHost.innerHTML = `
                <div class="bg-popover">
                    <div class="popover-title">ポイント選択</div>
                    <div class="bg-field-row" style="margin-top:4px;">
                        <input type="text" id="si-new-flag-name" class="control-input" placeholder="新しいポイント名...">
                        <button type="button" id="si-insert-flag-btn" class="mini-btn accent">挿入</button>
                    </div>
                    <div class="popover-actions">
                        <button type="button" id="si-flag-cancel" class="mini-btn">閉じる</button>
                    </div>
                </div>
            `;
            inlinePopHost.querySelector('#si-flag-cancel').addEventListener('click', closeInlinePop);
            inlinePopHost.querySelector('#si-insert-flag-btn').addEventListener('click', () => {
                const name = inlinePopHost.querySelector('#si-new-flag-name').value.trim();
                if (!name) return;
                insertEventItemOnly({ type: 'flag', flag_name: name });
                closeInlinePop();
            });
        });

        const speakerBlock = document.createElement('div');
        speakerBlock.className = 'setting-group';

        const speakerHeaderRow = document.createElement('div');
        speakerHeaderRow.className = 'speaker-header-row';

        const speakerLabel = document.createElement('label');
        speakerLabel.className = 'setting-label';
        const activeModeLabel = state.selectedMode === 'thought' ? '心の声' : 'セリフ';
        speakerLabel.textContent = hint.speakerHint
            ? `キャラクター（${activeModeLabel} / 推測：${hint.speakerHint}）`
            : `キャラクター（${activeModeLabel}）`;

        const speakerHeaderRight = document.createElement('div');
        speakerHeaderRight.className = 'speaker-header-right';

        const prefabInline = document.createElement('div');
        prefabInline.className = 'prefab-num-inline';
        prefabInline.innerHTML = `
            <span>番号:</span>
            <button type="button" class="mini-btn" id="si-prefab-minus">－</button>
            <input type="number" id="si-prefab-num" min="1" max="99" value="${state.prefabNum}">
            <button type="button" class="mini-btn" id="si-prefab-plus">＋</button>
        `;
        speakerHeaderRight.appendChild(prefabInline);
        speakerHeaderRow.append(speakerLabel, speakerHeaderRight);
        speakerBlock.appendChild(speakerHeaderRow);

        prefabInline.querySelector('#si-prefab-minus').addEventListener('click', () => {
            state.prefabNum = Math.max(1, state.prefabNum - 1);
            saveState();
            prefabInline.querySelector('#si-prefab-num').value = String(state.prefabNum);
        });
        prefabInline.querySelector('#si-prefab-plus').addEventListener('click', () => {
            state.prefabNum = Math.min(99, state.prefabNum + 1);
            saveState();
            prefabInline.querySelector('#si-prefab-num').value = String(state.prefabNum);
        });
        prefabInline.querySelector('#si-prefab-num').addEventListener('input', (e) => {
            state.prefabNum = Math.max(1, Math.min(99, Number(e.target.value) || 1));
            saveState();
        });

        const chipList = document.createElement('div');
        chipList.className = 'speaker-chip-list';

        chars.forEach(c => {
            const isPrefab = c.type === 'prefab';
            const baseName = c.chat_name || c.name || '名称未設定';
            const displayLabel = isPrefab ? `${baseName}${state.prefabNum}` : baseName;
            const isMatch = matchedChar && matchedChar.id === c.id;

            const chip = document.createElement('div');
            chip.className = 'speaker-chip' + (isMatch ? ' is-active' : '');

            const av = document.createElement('div');
            av.className = 'speaker-chip-avatar';
            av.style.border = `1.5px solid ${isPrefab ? '#64748b' : (c.theme_color || '#818cf8')}`;
            if (c.avatar_image) {
                av.style.backgroundImage = `url("${c.avatar_image}")`;
            } else {
                av.textContent = getShortLabel(baseName, '人');
            }

            const label = document.createElement('span');
            label.textContent = baseName;

            chip.append(av, label);
            chip.addEventListener('click', () => {
                const mode = state.selectedMode === 'thought' ? 'thought' : 'speech';
                const modeSuffix = mode === 'thought' ? '（心の声）' : '';
                advanceWithChoice({
                    type: mode,
                    character_id: c.id,
                    prefab_num: isPrefab ? state.prefabNum : 1,
                    label: `${displayLabel}${modeSuffix}`
                });
            });
            chipList.appendChild(chip);
        });
        speakerBlock.appendChild(chipList);

        const createRow = document.createElement('div');
        createRow.className = 'si-create-char-row';

        const nameInput = document.createElement('input');
        nameInput.type = 'text';
        nameInput.placeholder = '新規キャラ名...';
        nameInput.value = (!matchedChar && hint.speakerHint) ? hint.speakerHint : '';

        const addPersonBtn = document.createElement('button');
        addPersonBtn.type = 'button';
        addPersonBtn.className = 'mini-btn accent';
        addPersonBtn.textContent = '＋ 人物追加';
        addPersonBtn.addEventListener('click', async () => {
            const name = nameInput.value.trim();
            if (!name || !api || typeof api.createCharacter !== 'function') return;
            const created = await api.createCharacter(name, 'person');
            if (created) {
                const mode = state.selectedMode === 'thought' ? 'thought' : 'speech';
                const modeSuffix = mode === 'thought' ? '（心の声）' : '';
                advanceWithChoice({
                    type: mode,
                    character_id: created.id,
                    prefab_num: 1,
                    label: `${name}${modeSuffix}`
                });
            }
        });

        const addPrefabBtn = document.createElement('button');
        addPrefabBtn.type = 'button';
        addPrefabBtn.className = 'mini-btn';
        addPrefabBtn.textContent = '＋ モブ追加';
        addPrefabBtn.addEventListener('click', async () => {
            const name = nameInput.value.trim();
            if (!name || !api || typeof api.createCharacter !== 'function') return;
            const created = await api.createCharacter(name, 'prefab');
            if (created) {
                const mode = state.selectedMode === 'thought' ? 'thought' : 'speech';
                const modeSuffix = mode === 'thought' ? '（心の声）' : '';
                advanceWithChoice({
                    type: mode,
                    character_id: created.id,
                    prefab_num: state.prefabNum,
                    label: `${name}${state.prefabNum}${modeSuffix}`
                });
            }
        });

        createRow.append(nameInput, addPersonBtn, addPrefabBtn);
        speakerBlock.appendChild(createRow);
        panel.appendChild(speakerBlock);
    }

    window.ScriptImporter = {
        init(callbacks) {
            api = callbacks;
            novelId = String(api.getNovelId ? api.getNovelId() : 'default');
            loadTabs();
            buildWindow();
        },
        open() {
            buildWindow();
            winEl.hidden = false;
            state.isOpen = true;
            saveState();
            if (state.view === 'process' && state.lines.length > 0) {
                renderProcess();
            }
        }
    };
})();