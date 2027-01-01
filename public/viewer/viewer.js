document.addEventListener('DOMContentLoaded', async () => {
    const params = new URLSearchParams(window.location.search);
    const novelId = params.get('id');
    const isStandalone = Boolean(window.__STANDALONE_NOVEL_DATA__);

    const viewerContainer = document.getElementById('viewer-container');
    const pvBgLayer = document.getElementById('pv-bg-layer');
    const titlePage = document.getElementById('viewer-title-page');
    const backBtn = document.getElementById('viewer-back-btn');
    const tpGenre = document.getElementById('tp-genre');
    const tpTitle = document.getElementById('tp-title');
    const tpSubtitle = document.getElementById('tp-subtitle');
    const tpAuthor = document.getElementById('tp-author');
    const tpStartBtn = document.getElementById('tp-start-btn');

    const fixedHeader = document.getElementById('viewer-fixed-header');
    const toTitleBtn = document.getElementById('viewer-to-title-btn');
    const pvChapterDropdownWrap = document.getElementById('pv-chapter-dropdown-wrap');
    const pvChapterTrigger = document.getElementById('pv-chapter-trigger');
    const pvNovelTitle = document.getElementById('pv-novel-title');
    const pvEpTitle = document.getElementById('pv-ep-title');
    const pvChapterDropdown = document.getElementById('pv-chapter-dropdown');

    const pvAutoToggleBtn = document.getElementById('pv-auto-toggle-btn');
    const pvAutoIcon = document.getElementById('pv-auto-icon');
    const pvAutoLabel = document.getElementById('pv-auto-label');

    const pvMenuBtn = document.getElementById('pv-menu-btn');
    const pvSidebarMenu = document.getElementById('pv-sidebar-menu');
    const pvAutoSettingsToggle = document.getElementById('pv-auto-settings-toggle');
    const pvDisplayModeGroup = document.getElementById('pv-display-mode-group');
    const pvTypingSpeedGroup = document.getElementById('pv-typing-speed-group');
    const pvTypingSpeedRange = document.getElementById('pv-typing-speed-range');
    const pvTypingSpeedVal = document.getElementById('pv-typing-speed-val');
    const pvLineDelayRange = document.getElementById('pv-line-delay-range');
    const pvLineDelayVal = document.getElementById('pv-line-delay-val');
    const pvRestartAutoBtn = document.getElementById('pv-restart-auto-btn');
    const pvCheckpointsToggle = document.getElementById('pv-checkpoints-toggle');
    const pvCpNameInput = document.getElementById('pv-cp-name-input');
    const pvCpAddBtn = document.getElementById('pv-cp-add-btn');
    const pvCheckpointList = document.getElementById('pv-checkpoint-list');
    const pvBranchesToggle = document.getElementById('pv-branches-toggle');
    const pvBranchList = document.getElementById('pv-branch-list');
    const pvProfilesToggle = document.getElementById('pv-profiles-toggle');
    const pvProfileList = document.getElementById('pv-profile-list');

    const chatStream = document.getElementById('chat-viewer-stream');

    const cutinOverlay = document.getElementById('viewer-cutin-overlay');
    const cutinBgMark = document.getElementById('cutin-bg-mark');
    const cutinAvatarSlot = document.getElementById('cutin-avatar-slot');
    const cutinTitleTag = document.getElementById('cutin-title-tag');
    const cutinName = document.getElementById('cutin-name');
    const cutinAlias = document.getElementById('cutin-alias');
    const cutinProfileGrid = document.getElementById('cutin-profile-grid');
    const cutinCustomSections = document.getElementById('cutin-custom-sections');

    const illustOverlay = document.getElementById('viewer-illust-overlay');
    const illustImg = document.getElementById('viewer-illust-img');
    const illustCaption = document.getElementById('viewer-illust-caption');

    const zoomModal = document.getElementById('pv-avatar-zoom-modal');
    const zoomCircle = document.getElementById('pv-avatar-zoom-circle');

    const MASKED_DISPLAY = {
        name: '？？？',
        avatarText: '？'
    };

    let novel = null;
    let characters = [];
    let chapters = [];
    let currentChapterIndex = 0;
    let checkpoints = [];
    let branchRecords = [];

    let branchSelections = {};
    const autoSavedBranchIds = new Set();

    const cutinRequiredCharIds = new Set();
    const unlockedCharIds = new Set();
    const triggeredCutinIds = new Set();
    const triggeredIllustIds = new Set();

    function recordPublicNovelRead(readNovel) {
        if (!readNovel || !Number(readNovel.is_public) || Number(readNovel.is_deleted)) return;
        const key = 'novelCreator.publicReadHistory';
        try {
            const stored = JSON.parse(localStorage.getItem(key) || '[]');
            const history = Array.isArray(stored) ? stored : [];
            const id = String(readNovel.id);
            const previous = history.find(item => String(item.id) === id);
            const next = history.filter(item => String(item.id) !== id);
            next.unshift({
                id,
                viewedAt: Date.now(),
                views: (Number(previous && previous.views) || 0) + 1
            });
            localStorage.setItem(key, JSON.stringify(next.slice(0, 100)));
        } catch (error) {
            console.warn('公開作品の閲覧履歴を保存できません:', error);
        }
    }

    function normalizeCharacterData(raw) {
        const type = raw.type === 'prefab' ? 'prefab' : 'person';
        return {
            id: String(raw.id ?? ''),
            type,
            name: raw.name || '',
            chatName: raw.chat_name || raw.chatName || raw.name || '',
            chatSide: (raw.chat_side || raw.chatSide) === 'right' ? 'right' : 'left',
            themeColor: raw.theme_color || raw.themeColor || '#818cf8',
            avatarImage: raw.avatar_image || raw.avatarImage || '',
            hasCutin: type !== 'prefab' && raw.has_cutin !== false && raw.hasCutin !== false,
            titleTag: raw.title_tag || raw.titleTag || '',
            alias: raw.alias || '',
            profileFields: [
                ['年齢', raw.age],
                ['性別', raw.gender],
                ['誕生日', raw.birthday],
                ['血液型', raw.blood],
                ['身長', raw.height],
                ['体重', raw.weight]
            ],
            customSections: Array.isArray(raw.custom_sections || raw.customSections)
                ? (raw.custom_sections || raw.customSections)
                : []
        };
    }

    function normalizeChapterBlock(raw, chIdx, bIdx, parentPath = '') {
        const type = raw.type || 'dialogue';
        const cid = raw.characterId ?? raw.character_id ?? null;
        const baseId = raw.id || `ch_${chIdx}_${parentPath}blk_${bIdx}`;
        const rawChoices = Array.isArray(raw.choices)
            ? raw.choices
            : (Array.isArray(raw.routes) ? raw.routes : []);
        const choices = rawChoices.map((c, cIdx) => ({
            id: String(c.id || `${baseId}_c${cIdx}`),
            label: c.label || `選択肢 ${cIdx + 1}`,
            mergeFlag: (c.merge_flag || c.mergeFlag || '').trim(),
            items: Array.isArray(c.items) ? c.items : (Array.isArray(c.blocks) ? c.blocks : [])
        }));

        return {
            id: String(baseId),
            type,
            characterId: cid !== null && cid !== '' ? String(cid) : null,
            text: raw.text || '',
            side: raw.side || '',
            isThought: type === 'thought' || Boolean(raw.isThought),
            speakerName: raw.speakerName || raw.speaker_name || '',
            prefabNum: Number(raw.prefabNum ?? raw.prefab_num ?? raw.prefabIndex) || 1,
            image: raw.image || raw.bg_image || raw.illust_image || '',
            opacity: raw.opacity ?? raw.bg_opacity ?? 0.2,
            scope: raw.scope || raw.bg_scope || 'until_next',
            title: (raw.title || raw.illust_title || '').trim(),
            trigger: raw.trigger || raw.illust_trigger || 'auto',
            flagName: (raw.flag_name || raw.flagName || raw.name || '').trim(),
            choices
        };
    }

    const AUTO_SETTINGS_KEY = 'novel_viewer_auto_settings_v1';
    const autoSettings = {
        displayMode: 'typing',
        charDelay: 40,
        lineDelay: 1000
    };

    try {
        const savedAuto = JSON.parse(localStorage.getItem(AUTO_SETTINGS_KEY) || 'null');
        if (savedAuto && typeof savedAuto === 'object') {
            if (savedAuto.displayMode === 'typing' || savedAuto.displayMode === 'instant') {
                autoSettings.displayMode = savedAuto.displayMode;
            }
            if (typeof savedAuto.charDelay === 'number' && savedAuto.charDelay >= 10 && savedAuto.charDelay <= 100) {
                autoSettings.charDelay = savedAuto.charDelay;
            }
            if (typeof savedAuto.lineDelay === 'number' && savedAuto.lineDelay >= 200 && savedAuto.lineDelay <= 4000) {
                autoSettings.lineDelay = savedAuto.lineDelay;
            }
        }
    } catch (e) {
    }

    function saveAutoSettings() {
        try {
            localStorage.setItem(AUTO_SETTINGS_KEY, JSON.stringify(autoSettings));
        } catch (e) {
        }
    }

    function getCheckpointStorageKey() {
        const keyId = (novel && novel.id != null) ? novel.id : (novelId || 'default');
        return `novel_viewer_checkpoints_v1_${keyId}`;
    }

    function loadCheckpoints() {
        try {
            const raw = JSON.parse(localStorage.getItem(getCheckpointStorageKey()) || '[]');
            checkpoints = Array.isArray(raw) ? raw : [];
        } catch (e) {
            checkpoints = [];
        }
    }

    function saveCheckpoints() {
        try {
            localStorage.setItem(getCheckpointStorageKey(), JSON.stringify(checkpoints));
        } catch (e) {
        }
    }

    function getBranchStorageKey() {
        const keyId = (novel && novel.id != null) ? novel.id : (novelId || 'default');
        return `novel_viewer_branches_v1_${keyId}`;
    }

    function loadBranchRecords() {
        try {
            const raw = JSON.parse(localStorage.getItem(getBranchStorageKey()) || '[]');
            branchRecords = Array.isArray(raw) ? raw : [];
        } catch (e) {
            branchRecords = [];
        }
    }

    function pruneBranchRecords() {
        const currentBranchIds = new Set();
        const collect = (items, chIdx, parentPath = '') => {
            if (!Array.isArray(items)) return;
            items.forEach((raw, itemIdx) => {
                const block = normalizeChapterBlock(raw, chIdx, itemIdx, parentPath);
                if (block.type !== 'branch') return;
                currentBranchIds.add(String(block.id));
                block.choices.forEach(choice => {
                    collect(
                        choice.items,
                        chIdx,
                        `${block.id}_${choice.id}_`
                    );
                });
            });
        };

        chapters.forEach((chapter, chIdx) => {
            collect(
                Array.isArray(chapter.blocks)
                    ? chapter.blocks
                    : Array.isArray(chapter.items)
                    ? chapter.items
                    : [],
                chIdx
            );
        });

        const currentRecords = branchRecords.filter(
            record =>
                record &&
                record.branchId != null &&
                currentBranchIds.has(String(record.branchId))
        );
        if (currentRecords.length !== branchRecords.length) {
            branchRecords = currentRecords;
            saveBranchRecords();
        }
    }

    function saveBranchRecords() {
        try {
            localStorage.setItem(getBranchStorageKey(), JSON.stringify(branchRecords));
        } catch (e) {
        }
    }

    let isAutoPlaying = false;
    let isAutoPausedByOverlay = false;
    let autoPlayQueue = [];
    let autoCursor = 0;
    let autoStepTimer = null;
    let activeTypingState = null;

    let toastTimer = null;
    function notifyToast(text) {
        if (window.AppShortcuts && typeof window.AppShortcuts.toast === 'function') {
            window.AppShortcuts.toast(text);
            return;
        }
        let toast = document.getElementById('viewer-shortcut-toast');
        if (!toast) {
            toast = document.createElement('div');
            toast.id = 'viewer-shortcut-toast';
            Object.assign(toast.style, {
                position: 'fixed',
                bottom: '18px',
                right: '18px',
                padding: '7px 14px',
                borderRadius: '8px',
                background: 'rgba(15, 23, 42, 0.94)',
                border: '1px solid rgba(129, 140, 248, 0.5)',
                color: '#f8fafc',
                fontSize: '12px',
                fontFamily: 'inherit',
                zIndex: '9999',
                boxShadow: '0 8px 24px rgba(0, 0, 0, 0.5)',
                pointerEvents: 'none',
                transition: 'opacity 0.2s ease'
            });
            document.body.appendChild(toast);
        }
        toast.textContent = text;
        toast.style.opacity = '1';
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => {
            toast.style.opacity = '0';
        }, 1400);
    }

    function toggleViewerHelpModal() {
        if (window.AppShortcuts && typeof window.AppShortcuts.openHelp === 'function') {
            window.AppShortcuts.openHelp();
            return;
        }

        let overlay = document.getElementById('viewer-shortcut-help-modal');
        if (overlay) {
            const isOpen = overlay.style.display !== 'none';
            overlay.style.display = isOpen ? 'none' : 'flex';
            if (!isOpen) {
                const closeBtn = overlay.querySelector('#close-viewer-help-btn');
                if (closeBtn) closeBtn.focus();
            }
            return;
        }

        overlay = document.createElement('div');
        overlay.id = 'viewer-shortcut-help-modal';
        Object.assign(overlay.style, {
            position: 'fixed',
            inset: '0',
            background: 'rgba(6, 9, 16, 0.82)',
            backdropFilter: 'blur(6px)',
            zIndex: '9998',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px'
        });

        const shortcutGroups = {
            viewer: {
                label: 'Viewer',
                items: [
                    ['オート再生 開始 / 停止', 'Space'],
                    ['次のセリフへ / 即時表示', 'Enter / →'],
                    ['表示方式切替 1文字 / 一気', 'Ctrl + Shift + M'],
                    ['文字送り速度 遅く / 速く', 'Ctrl + Shift + [ / ]'],
                    ['最初からオート再生', 'Ctrl + Shift + R'],
                    ['前 / 次の章へ移動', 'Alt + ↑ / ↓'],
                    ['章メニュー開閉', 'Ctrl + Shift + C'],
                    ['サイドメニュー開閉', 'Ctrl + Shift + P'],
                    ['タイトル画面へ戻る', 'Ctrl + Shift + T'],
                    ['画面・メニューを閉じる', 'Esc'],
                    ['キー一覧開閉', 'F1 / Ctrl + F1']
                ]
            },
            global: {
                label: '共通',
                items: isStandalone
                    ? [
                        ['コピー', 'Ctrl + C'],
                        ['全選択', 'Ctrl + A'],
                        ['キー一覧開閉', 'F1 / Ctrl + F1'],
                        ['再読み込み', 'F5']
                    ]
                    : [
                        ['コピー', 'Ctrl + C'],
                        ['全選択', 'Ctrl + A'],
                        ['クイック画面切替', 'Ctrl + P'],
                        ['作品一覧へ', 'Alt + 0'],
                        ['Homeへ', 'Alt + 1'],
                        ['Createへ', 'Alt + 2'],
                        ['Characterへ', 'Alt + 3'],
                        ['Viewerへ', 'Alt + 4'],
                        ['キー一覧開閉', 'F1 / Ctrl + F1'],
                        ['再読み込み', 'F5']
                    ]
            }
        };

        overlay.innerHTML = `
            <div style="width:100%;max-width:440px;background:#0f172a;border:1px solid #334155;border-radius:14px;padding:16px 18px;display:flex;flex-direction:column;gap:10px;box-shadow:0 20px 50px rgba(0,0,0,0.7);">
                <div style="display:flex;justify-content:space-between;align-items:center;">
                    <strong style="font-size:14px;color:#f8fafc;">ショートカット一覧</strong>
                    <button type="button" id="close-viewer-help-btn" style="border:1px solid #334155;border-radius:6px;background:#1e293b;color:#cbd5e1;padding:4px 10px;font-size:11px;cursor:pointer;">閉じる Esc</button>
                </div>
                <div id="viewer-help-tabs" style="display:flex;gap:6px;">
                    <button type="button" data-vtab="viewer" style="flex:1;padding:6px 10px;border-radius:8px;font-size:12px;font-weight:bold;cursor:pointer;">Viewer プレビュー閲覧</button>
                    <button type="button" data-vtab="global" style="flex:1;padding:6px 10px;border-radius:8px;font-size:12px;font-weight:bold;cursor:pointer;">すべて 共通</button>
                </div>
                <div id="viewer-help-list" style="display:flex;flex-direction:column;gap:5px;max-height:60vh;overflow-y:auto;padding-right:2px;"></div>
            </div>
        `;

        const tabsEl = overlay.querySelector('#viewer-help-tabs');
        const listEl = overlay.querySelector('#viewer-help-list');

        function renderTab(tabKey) {
            const group = shortcutGroups[tabKey] || shortcutGroups.viewer;
            listEl.innerHTML = group.items.map(([label, keys]) => `
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 10px;border-radius:6px;background:rgba(255,255,255,0.03);font-size:12px;">
                    <span style="color:#e2e8f0;">${label}</span>
                    <kbd style="padding:2px 7px;border-radius:5px;background:#1e293b;border:1px solid #475569;color:#a5b4fc;font-family:monospace;font-size:11px;white-space:nowrap;">${keys}</kbd>
                </div>
            `).join('');

            tabsEl.querySelectorAll('[data-vtab]').forEach(btn => {
                const active = btn.dataset.vtab === tabKey;
                btn.style.background = active ? 'rgba(99, 102, 241, 0.25)' : '#1e293b';
                btn.style.border = active ? '1px solid #818cf8' : '1px solid #334155';
                btn.style.color = active ? '#f8fafc' : '#94a3b8';
            });
            listEl.scrollTop = 0;
        }

        tabsEl.querySelectorAll('[data-vtab]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                renderTab(btn.dataset.vtab);
            });
        });

        const closeBtn = overlay.querySelector('#close-viewer-help-btn');
        closeBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            overlay.style.display = 'none';
        });

        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) {
                overlay.style.display = 'none';
            }
        });

        document.body.appendChild(overlay);
        renderTab('viewer');
        closeBtn.focus();
    }

    function updateAutoButtonUI() {
        if (!pvAutoToggleBtn) return;
        const active = isAutoPlaying || isAutoPausedByOverlay;
        pvAutoToggleBtn.classList.toggle('is-playing', active);
        if (pvAutoIcon) pvAutoIcon.textContent = active ? '❚❚' : '▶';
        if (pvAutoLabel) pvAutoLabel.textContent = active ? '停止' : 'オート';
    }

    function syncAutoSettingsUI() {
        if (pvDisplayModeGroup) {
            pvDisplayModeGroup.querySelectorAll('[data-mode]').forEach(btn => {
                btn.classList.toggle('is-active', btn.dataset.mode === autoSettings.displayMode);
            });
        }
        if (pvTypingSpeedGroup) {
            pvTypingSpeedGroup.classList.toggle('is-disabled', autoSettings.displayMode !== 'typing');
        }
        if (pvTypingSpeedRange) {
            pvTypingSpeedRange.value = String(autoSettings.charDelay);
        }
        if (pvTypingSpeedVal) {
            pvTypingSpeedVal.textContent = `${autoSettings.charDelay}ms / 文字`;
        }
        if (pvLineDelayRange) {
            pvLineDelayRange.value = String(autoSettings.lineDelay);
        }
        if (pvLineDelayVal) {
            pvLineDelayVal.textContent = `${(autoSettings.lineDelay / 1000).toFixed(1)}秒`;
        }
    }

    function tokenizeHtmlForTyping(html) {
        const container = document.createElement('div');
        container.innerHTML = html;
        const tokens = [];

        function walk(node) {
            if (node.nodeType === Node.TEXT_NODE) {
                for (const ch of Array.from(node.textContent || '')) {
                    tokens.push(escapeHtml(ch));
                }
            } else if (node.nodeType === Node.ELEMENT_NODE) {
                const tag = node.tagName.toUpperCase();
                if (tag === 'RUBY' || tag === 'SPAN') {
                    tokens.push(node.outerHTML);
                } else if (tag === 'BR') {
                    tokens.push('<br>');
                } else {
                    node.childNodes.forEach(walk);
                }
            }
        }

        container.childNodes.forEach(walk);
        return tokens;
    }

    function finishActiveTyping(restoreFull = true) {
        clearTimeout(autoStepTimer);
        autoStepTimer = null;
        if (!activeTypingState) return;
        const { targetEl, fullHtml } = activeTypingState;
        if (targetEl && restoreFull) {
            targetEl.innerHTML = fullHtml;
        }
        activeTypingState = null;
    }

    function revealAllAutoItems() {
        finishActiveTyping(true);
        autoPlayQueue.forEach(item => {
            item.el.classList.remove('pv-auto-hidden');
            if (item.textTarget && item.fullHtml !== null) {
                item.textTarget.innerHTML = item.fullHtml;
            }
        });
    }

    function stopAutoPlay(revealRemaining = true) {
        clearTimeout(autoStepTimer);
        autoStepTimer = null;
        isAutoPlaying = false;
        isAutoPausedByOverlay = false;
        if (revealRemaining) {
            revealAllAutoItems();
        } else {
            finishActiveTyping(true);
        }
        updateAutoButtonUI();
    }

    function pauseAutoForOverlay() {
        if (!isAutoPlaying) return;
        clearTimeout(autoStepTimer);
        autoStepTimer = null;
        isAutoPlaying = false;
        isAutoPausedByOverlay = true;
        updateAutoButtonUI();
    }

    function resumeAutoAfterOverlay() {
        if (!isAutoPausedByOverlay) return;
        if (!cutinOverlay.hidden || !illustOverlay.hidden || !zoomModal.hidden) return;
        isAutoPausedByOverlay = false;
        isAutoPlaying = true;
        updateAutoButtonUI();
        autoStepTimer = setTimeout(runNextAutoStep, 260);
    }

    function scrollAutoItemIntoView(el) {
        if (!el || chatStream.hidden) return;
        const streamTop = chatStream.offsetTop;
        const itemBottom = (el.offsetTop - streamTop) + el.offsetHeight;
        const desiredScroll = Math.max(0, itemBottom - chatStream.clientHeight + 48);
        if (desiredScroll > chatStream.scrollTop) {
            chatStream.scrollTo({ top: desiredScroll, behavior: 'smooth' });
        }
        syncBackgroundWithScroll();
        updateCurrentChapterHeader();
    }

    function resetCharacterLocks() {
        triggeredCutinIds.clear();
        triggeredIllustIds.clear();
        unlockedCharIds.clear();
        characters.forEach(c => {
            if (c.type !== 'prefab' && !cutinRequiredCharIds.has(c.id)) {
                unlockedCharIds.add(c.id);
            }
        });
        syncMaskedMessageRows();
        renderProfileDrawer();
    }

    function syncMaskedMessageRows() {
        if (!chatStream) return;
        chatStream.querySelectorAll('.pv-msg-row[data-char-id]').forEach(row => {
            const cid = row.dataset.charId;
            if (!cid || !cutinRequiredCharIds.has(cid)) return;

            const isUnlocked = unlockedCharIds.has(cid);
            row.classList.toggle('is-masked', !isUnlocked);

            const nameEl = row.querySelector('.pv-name');
            if (nameEl) {
                nameEl.textContent = isUnlocked ? (row.dataset.realName || '') : MASKED_DISPLAY.name;
            }

            const avatarEl = row.querySelector('.pv-avatar');
            if (avatarEl) {
                if (isUnlocked) {
                    const realImg = row.dataset.realAvatarImg || '';
                    if (realImg) {
                        avatarEl.style.backgroundImage = `url("${realImg}")`;
                        avatarEl.textContent = '';
                    } else {
                        avatarEl.style.backgroundImage = 'none';
                        avatarEl.textContent = row.dataset.realAvatarText || '';
                    }
                } else {
                    avatarEl.style.backgroundImage = 'none';
                    avatarEl.textContent = MASKED_DISPLAY.avatarText;
                }
            }
        });
    }

    function unlockCharacterById(charId) {
        const cid = String(charId);
        if (unlockedCharIds.has(cid)) return;
        unlockedCharIds.add(cid);
        syncMaskedMessageRows();
        renderProfileDrawer();
    }

    function triggerElementOverlays(el) {
        if (!el) return false;
        let opened = false;

        if (el.dataset.cutinTriggers) {
            try {
                const list = JSON.parse(el.dataset.cutinTriggers || '[]');
                list.forEach(item => {
                    if (!item.id || !item.characterId || triggeredCutinIds.has(item.id)) return;
                    triggeredCutinIds.add(item.id);
                    unlockCharacterById(item.characterId);
                    openCutin(item.characterId);
                    opened = true;
                });
            } catch (e) {
            }
        }

        if (el.dataset.illustTriggers) {
            try {
                const list = JSON.parse(el.dataset.illustTriggers || '[]');
                list.forEach(item => {
                    if (!item.id || !item.image || triggeredIllustIds.has(item.id)) return;
                    triggeredIllustIds.add(item.id);
                    openIllustration(item.image, item.title);
                    opened = true;
                });
            } catch (e) {
            }
        }

        return opened;
    }

    function runNextAutoStep() {
        if (!isAutoPlaying) return;

        if (!cutinOverlay.hidden || !illustOverlay.hidden || !zoomModal.hidden) {
            pauseAutoForOverlay();
            return;
        }

        if (autoCursor >= autoPlayQueue.length) {
            stopAutoPlay(true);
            notifyToast('最後まで再生しました');
            return;
        }

        const item = autoPlayQueue[autoCursor];
        item.el.classList.remove('pv-auto-hidden');

        if (item.isBranch) {
            scrollAutoItemIntoView(item.el);
            saveAutoBranchCheckpoint(item.chapterIndex, item.chapterTitle, item.branchId, item.branchTitle);
            stopAutoPlay(false);
            notifyToast('選択肢を選んでください');
            return;
        }

        if (item.isChapterBanner) {
            scrollAutoItemIntoView(item.el);
            const opened = triggerElementOverlays(item.el);
            autoCursor += 1;
            if (opened) return;
            autoStepTimer = setTimeout(runNextAutoStep, Math.min(autoSettings.lineDelay, 650));
            return;
        }

        const useTyping = autoSettings.displayMode === 'typing'
            && item.textTarget
            && item.tokens
            && item.tokens.length > 0;

        if (!useTyping) {
            if (item.textTarget && item.fullHtml !== null) {
                item.textTarget.innerHTML = item.fullHtml;
            }
            scrollAutoItemIntoView(item.el);
            const opened = triggerElementOverlays(item.el);
            autoCursor += 1;
            if (opened) return;
            autoStepTimer = setTimeout(runNextAutoStep, autoSettings.lineDelay);
            return;
        }

        item.textTarget.innerHTML = '';
        scrollAutoItemIntoView(item.el);

        let tokenIdx = 0;
        const total = item.tokens.length;
        activeTypingState = {
            targetEl: item.textTarget,
            fullHtml: item.fullHtml,
            itemEl: item.el
        };

        const tickChar = () => {
            if (!isAutoPlaying || !activeTypingState) return;

            if (tokenIdx >= total) {
                item.textTarget.innerHTML = item.fullHtml;
                activeTypingState = null;
                scrollAutoItemIntoView(item.el);
                const opened = triggerElementOverlays(item.el);
                autoCursor += 1;
                if (opened) return;
                autoStepTimer = setTimeout(runNextAutoStep, autoSettings.lineDelay);
                return;
            }

            tokenIdx += 1;
            const visibleHtml = item.tokens.slice(0, tokenIdx).join('');
            item.textTarget.innerHTML = `${visibleHtml}<span class="pv-typing-caret" aria-hidden="true"></span>`;
            scrollAutoItemIntoView(item.el);
            autoStepTimer = setTimeout(tickChar, autoSettings.charDelay);
        };

        tickChar();
    }

    function startAutoPlay(fromBeginning = false) {
        if (autoPlayQueue.length === 0) return;

        if (titlePage && !titlePage.hidden) {
            titlePage.hidden = true;
            fixedHeader.hidden = false;
            chatStream.hidden = false;
        }

        finishActiveTyping(true);
        isAutoPausedByOverlay = false;

        if (fromBeginning) {
            resetCharacterLocks();
            autoPlayQueue.forEach(item => {
                item.el.classList.add('pv-auto-hidden');
                if (item.textTarget && item.fullHtml !== null) {
                    item.textTarget.innerHTML = item.fullHtml;
                }
            });
            autoCursor = 0;
            chatStream.scrollTop = 0;
            applyViewerBackground(null);
        } else {
            const streamTop = chatStream.offsetTop;
            const currentBottom = chatStream.scrollTop + chatStream.clientHeight;
            let nextIdx = autoPlayQueue.findIndex(item => {
                if (item.el.classList.contains('pv-auto-hidden')) return true;
                const top = item.el.offsetTop - streamTop;
                return top >= currentBottom - 24;
            });

            if (nextIdx === -1) {
                resetCharacterLocks();
                nextIdx = 0;
                chatStream.scrollTop = 0;
            }

            for (let i = 0; i < nextIdx; i++) {
                autoPlayQueue[i].el.classList.remove('pv-auto-hidden');
                if (autoPlayQueue[i].textTarget && autoPlayQueue[i].fullHtml !== null) {
                    autoPlayQueue[i].textTarget.innerHTML = autoPlayQueue[i].fullHtml;
                }
            }
            for (let i = nextIdx; i < autoPlayQueue.length; i++) {
                autoPlayQueue[i].el.classList.add('pv-auto-hidden');
            }
            autoCursor = nextIdx;
        }

        isAutoPlaying = true;
        updateAutoButtonUI();
        runNextAutoStep();
    }

    function toggleAutoPlay() {
        if (isAutoPlaying || isAutoPausedByOverlay) {
            stopAutoPlay(true);
            notifyToast('オート再生を停止しました');
        } else {
            startAutoPlay(false);
            notifyToast('オート再生を開始しました');
        }
    }

    function advanceAutoStepNow() {
        if (!isAutoPlaying) return false;
        if (activeTypingState) {
            const { itemEl } = activeTypingState;
            finishActiveTyping(true);
            scrollAutoItemIntoView(itemEl);
            const opened = triggerElementOverlays(itemEl);
            autoCursor += 1;
            if (!opened) {
                autoStepTimer = setTimeout(runNextAutoStep, autoSettings.lineDelay);
            }
            return true;
        }
        clearTimeout(autoStepTimer);
        runNextAutoStep();
        return true;
    }

    function saveAutoBranchCheckpoint(chIdx, chTitle, branchId, branchTitle) {
        if (!branchId || autoSavedBranchIds.has(branchId)) return;
        const alreadyExists = branchRecords.some(br => br.branchId === branchId);
        if (alreadyExists) {
            autoSavedBranchIds.add(branchId);
            return;
        }

        autoSavedBranchIds.add(branchId);
        branchRecords.unshift({
            id: `br_auto_${branchId}`,
            name: (branchTitle || '選択').trim(),
            chapterIndex: chIdx,
            chapterTitle: chTitle || `第${chIdx + 1}章`,
            branchId,
            selectionsSnapshot: { ...branchSelections },
            createdAt: new Date().toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' })
        });
        saveBranchRecords();
        renderBranchList();
    }

    function jumpToBranchBefore(branchId, chIdx = 0, selectionsSnapshot = null) {
        if (!branchId) return;
        stopAutoPlay(true);

        if (titlePage && !titlePage.hidden) {
            titlePage.hidden = true;
            fixedHeader.hidden = false;
            chatStream.hidden = false;
        }

        if (selectionsSnapshot && typeof selectionsSnapshot === 'object') {
            branchSelections = { ...selectionsSnapshot };
        }
        delete branchSelections[branchId];

        renderChatStream();
        renderChapterDropdown();

        requestAnimationFrame(() => {
            const targetEl = chatStream.querySelector(`[data-anchor-id="${CSS.escape(branchId)}"]`);
            if (targetEl) {
                const top = Math.max(0, targetEl.offsetTop - chatStream.offsetTop - 40);
                chatStream.scrollTo({ top, behavior: 'smooth' });
            }
            setTimeout(() => {
                syncBackgroundWithScroll();
                updateCurrentChapterHeader();
            }, 180);
        });

        closeChapterDropdown();
        closeSidebarMenu();
        notifyToast('分岐を選ぶ前へ戻りました');
    }

    function getCurrentAnchorInfo() {
        const streamTop = chatStream.offsetTop;
        const viewTop = chatStream.scrollTop;
        const candidates = chatStream.querySelectorAll('[data-anchor-id]');
        let chosen = null;

        for (const el of candidates) {
            if (el.classList.contains('pv-auto-hidden')) continue;
            const elTop = el.offsetTop - streamTop;
            if (elTop <= viewTop + 36) {
                chosen = el;
            } else {
                if (!chosen) chosen = el;
                break;
            }
        }

        return {
            anchorId: chosen ? chosen.dataset.anchorId : '',
            offsetInAnchor: chosen ? Math.max(0, viewTop - (chosen.offsetTop - streamTop)) : 0,
            scrollTop: viewTop,
            chapterIndex: currentChapterIndex,
            chapterTitle: pvEpTitle.textContent || ''
        };
    }

    function addCheckpoint(rawName = '') {
        if (chatStream.hidden) return;
        const anchor = getCurrentAnchorInfo();
        const defaultName = `${anchor.chapterTitle || `第${anchor.chapterIndex + 1}章`} のしおり #${checkpoints.length + 1}`;
        const name = (rawName || '').trim() || defaultName;

        checkpoints.unshift({
            id: `cp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            name,
            chapterIndex: anchor.chapterIndex,
            chapterTitle: anchor.chapterTitle,
            anchorId: anchor.anchorId,
            offsetInAnchor: anchor.offsetInAnchor,
            scrollTop: anchor.scrollTop,
            selectionsSnapshot: { ...branchSelections },
            createdAt: new Date().toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' })
        });
        saveCheckpoints();
        renderCheckpointList();
        notifyToast(`しおり「${name}」を挟みました`);
    }

    function jumpToCheckpoint(cp) {
        if (!cp) return;
        if (cp.branchId) {
            jumpToBranchBefore(cp.branchId, cp.chapterIndex || 0, cp.selectionsSnapshot);
            return;
        }

        stopAutoPlay(true);

        if (titlePage && !titlePage.hidden) {
            titlePage.hidden = true;
            fixedHeader.hidden = false;
            chatStream.hidden = false;
        }

        if (cp.selectionsSnapshot && typeof cp.selectionsSnapshot === 'object') {
            branchSelections = { ...cp.selectionsSnapshot };
            renderChatStream();
        }

        const streamTop = chatStream.offsetTop;
        let targetScroll = typeof cp.scrollTop === 'number' ? cp.scrollTop : 0;

        if (cp.anchorId) {
            const targetEl = chatStream.querySelector(`[data-anchor-id="${CSS.escape(cp.anchorId)}"]`);
            if (targetEl) {
                targetScroll = Math.max(0, (targetEl.offsetTop - streamTop) + (cp.offsetInAnchor || 0));
            }
        }

        chatStream.scrollTo({ top: targetScroll, behavior: 'smooth' });
        setTimeout(() => {
            syncBackgroundWithScroll();
            updateCurrentChapterHeader();
        }, 180);

        closeSidebarMenu();
        notifyToast(`しおり「${cp.name}」へ移動しました`);
    }

    function renderCheckpointList() {
        if (!pvCheckpointList) return;
        pvCheckpointList.innerHTML = '';

        const manualBookmarks = checkpoints.filter(cp => !cp.auto && !cp.branchId);

        if (manualBookmarks.length === 0) {
            pvCheckpointList.innerHTML = '<div class="pv-cp-empty">挟んだしおりはありません</div>';
            return;
        }

        manualBookmarks.forEach(cp => {
            const card = document.createElement('div');
            card.className = 'pv-cp-card is-bookmark';

            const info = document.createElement('div');
            info.className = 'pv-cp-info';

            const nameEl = document.createElement('div');
            nameEl.className = 'pv-cp-name';
            nameEl.textContent = cp.name;

            const metaEl = document.createElement('div');
            metaEl.className = 'pv-cp-meta';
            metaEl.textContent = `${cp.chapterTitle || `第${(cp.chapterIndex || 0) + 1}章`}${cp.createdAt ? ` ・ ${cp.createdAt}` : ''}`;

            info.append(nameEl, metaEl);

            const actions = document.createElement('div');
            actions.className = 'pv-cp-actions';

            const renameBtn = document.createElement('button');
            renameBtn.type = 'button';
            renameBtn.className = 'pv-cp-icon-btn';
            renameBtn.title = 'メモを変更';
            renameBtn.textContent = '✎';
            renameBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                const nextName = prompt('しおりのメモを入力', cp.name);
                if (nextName === null) return;
                const trimmed = nextName.trim();
                if (!trimmed) return;
                cp.name = trimmed;
                saveCheckpoints();
                renderCheckpointList();
            });

            const delBtn = document.createElement('button');
            delBtn.type = 'button';
            delBtn.className = 'pv-cp-icon-btn is-del';
            delBtn.title = 'しおりを外す';
            delBtn.textContent = '✕';
            delBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                checkpoints = checkpoints.filter(item => item.id !== cp.id);
                saveCheckpoints();
                renderCheckpointList();
            });

            actions.append(renameBtn, delBtn);
            card.append(info, actions);
            card.addEventListener('click', () => jumpToCheckpoint(cp));

            pvCheckpointList.appendChild(card);
        });
    }

    function renderBranchList() {
        if (!pvBranchList) return;
        pvBranchList.innerHTML = '';

        if (branchRecords.length === 0) {
            pvBranchList.innerHTML = '<div class="pv-cp-empty">到達した分岐はありません</div>';
            return;
        }

        branchRecords.forEach(br => {
            const card = document.createElement('div');
            card.className = 'pv-cp-card is-auto-branch';

            const info = document.createElement('div');
            info.className = 'pv-cp-info';

            const nameEl = document.createElement('div');
            nameEl.className = 'pv-cp-name';
            nameEl.textContent = `⑂ ${br.name}`;

            const metaEl = document.createElement('div');
            metaEl.className = 'pv-cp-meta';
            metaEl.textContent = `${br.chapterTitle || `第${(br.chapterIndex || 0) + 1}章`}${br.createdAt ? ` ・ ${br.createdAt}` : ''}`;

            info.append(nameEl, metaEl);
            card.appendChild(info);
            card.addEventListener('click', () => {
                jumpToBranchBefore(br.branchId, br.chapterIndex || 0, br.selectionsSnapshot);
            });

            pvBranchList.appendChild(card);
        });
    }

    if (backBtn) {
        if (novelId) {
            backBtn.href = `/home/home.html?id=${encodeURIComponent(novelId)}`;
            backBtn.textContent = '← 作品ホームへ';
            backBtn.addEventListener('click', (e) => {
                if (document.referrer && document.referrer.startsWith(window.location.origin) && window.history.length > 1) {
                    e.preventDefault();
                    window.history.back();
                }
            });
        } else {
            backBtn.href = '/';
            backBtn.textContent = '← 一覧へ戻る';
        }
    }

    if (toTitleBtn) {
        toTitleBtn.addEventListener('click', () => {
            stopAutoPlay(true);
            closeChapterDropdown();
            closeSidebarMenu();
            cutinOverlay.hidden = true;
            cutinOverlay.classList.remove('is-entering');
            illustOverlay.hidden = true;
            zoomModal.hidden = true;

            resetCharacterLocks();
            fixedHeader.hidden = true;
            chatStream.hidden = true;
            titlePage.hidden = false;
            applyViewerBackground(null);
        });
    }

    function hexToRgb(hex) {
        const clean = (hex || '#9D4EDD').replace('#', '');
        const full = clean.length === 3
            ? clean.split('').map(c => c + c).join('')
            : clean;
        return {
            r: parseInt(full.substring(0, 2), 16) || 157,
            g: parseInt(full.substring(2, 4), 16) || 78,
            b: parseInt(full.substring(4, 6), 16) || 221
        };
    }

    function hexToRgba(hex, alpha) {
        const { r, g, b } = hexToRgb(hex);
        return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }

    function buildColorPalette(hex) {
        const clean = (hex || '#9D4EDD').replace('#', '');
        const full = clean.length === 3
            ? clean.split('').map(c => c + c).join('')
            : clean;
        const r = parseInt(full.substring(0, 2), 16) / 255;
        const g = parseInt(full.substring(2, 4), 16) / 255;
        const b = parseInt(full.substring(4, 6), 16) / 255;

        const max = Math.max(r, g, b);
        const min = Math.min(r, g, b);
        let h = 0;
        let s = 0;
        const l = (max + min) / 2;

        if (max !== min) {
            const d = max - min;
            s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
            switch (max) {
                case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
                case g: h = ((b - r) / d + 2) / 6; break;
                case b: h = ((r - g) / d + 4) / 6; break;
            }
        }

        const hue = Math.round(h * 360);
        const sat = Math.max(Math.round(s * 100), 65);
        const light = Math.min(Math.max(Math.round(l * 100), 48), 65);

        return {
            main: `hsl(${hue}, ${sat}%, ${light}%)`,
            genre: `hsl(${hue}, ${Math.min(sat + 10, 100)}%, ${Math.min(light + 15, 82)}%)`,
            subAccent: `hsl(${(hue + 38) % 360}, ${sat}%, ${Math.max(light - 6, 42)}%)`,
            deepAccent: `hsl(${(hue - 32 + 360) % 360}, ${sat}%, ${Math.max(light - 10, 38)}%)`
        };
    }

    function escapeHtml(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function formatRichText(str, activeFlags = new Set()) {
        let escaped = escapeHtml(str);
        escaped = escaped.replace(/｛([^｜|}]+)[｜|]([^→]+?)→([^｜|}]+?)[｜|]([^}]+)｝/g, (_, color, beforeText, afterText, flagName) => {
            const c = color.trim();
            const isAfter = activeFlags.has(flagName.trim());
            const shown = isAfter ? afterText : beforeText;
            const style = c && c !== '-' ? ` style="color:${escapeHtml(c)};"` : '';
            return `<span${style}>${shown}</span>`;
        });
        escaped = escaped.replace(/[｛{](#[0-9a-fA-F]{3,6})[｜|]([^｝}\n]+)[｝}]/g, (_, color, text) => {
            return `<span style="color:${color};">${text}</span>`;
        });
        escaped = escaped.replace(/｛([^｜|}]+)[｜|]([^}]+)｝/g, (_, charId, hiddenName) => {
            const cid = charId.trim();
            const char = characters.find(c => c.id === cid);
            if (!char) return hiddenName;
            const isUnlocked = !cutinRequiredCharIds.has(cid) || unlockedCharIds.has(cid);
            return isUnlocked ? escapeHtml(char.name || hiddenName) : hiddenName;
        });
        escaped = escaped.replace(/[｜|]([^｜|《》\n]+)《([^《》｜|\n]+)(?:[｜|](#[0-9a-fA-F]{6}))?》/g, (_, base, reading, color) => {
            const style = color ? ` style="color:${color};"` : '';
            return `<ruby>${base}<rt${style}>${reading}</rt></ruby>`;
        });
        return escaped;
    }

    function getShortLabel(name, fallback = '人') {
        const trimmed = (name || '').trim();
        return trimmed ? trimmed.slice(0, 2) : fallback;
    }

    function getPrefabColor(charId, num, baseHex = '#64748B') {
        if (window.AppUtils && typeof window.AppUtils.getPrefabColor === 'function') {
            return window.AppUtils.getPrefabColor(charId, num, baseHex);
        }
        return baseHex;
    }

    function applyViewerBackground(bgState) {
        if (!pvBgLayer) return;
        if (!bgState || !bgState.image || chatStream.hidden) {
            pvBgLayer.style.opacity = '0';
            return;
        }
        pvBgLayer.style.backgroundImage = `url("${bgState.image}")`;
        pvBgLayer.style.opacity = String(bgState.opacity ?? 0.2);
    }

    function syncBackgroundWithScroll() {
        if (chatStream.hidden) {
            applyViewerBackground(null);
            return;
        }

        const streamTop = chatStream.offsetTop;
        const threshold = chatStream.scrollTop + chatStream.clientHeight * 0.45;
        let currentBg = null;

        const markers = chatStream.querySelectorAll('[data-bg-change]');
        markers.forEach(el => {
            if (el.classList.contains('pv-auto-hidden')) return;
            const elTop = el.offsetTop - streamTop;
            if (elTop <= threshold) {
                const img = el.dataset.bgImage || '';
                const opacity = parseFloat(el.dataset.bgOpacity || '0');
                currentBg = img ? { image: img, opacity } : null;
            }
        });

        applyViewerBackground(currentBg);
    }

    function openIllustration(imageUrl, titleText = '') {
        if (!imageUrl) return;
        pauseAutoForOverlay();
        illustImg.src = imageUrl;
        const cleanTitle = (titleText || '').trim();
        illustCaption.textContent = cleanTitle;
        illustCaption.hidden = !cleanTitle;
        illustOverlay.hidden = false;
    }

    illustOverlay.addEventListener('click', (e) => {
        e.stopPropagation();
        illustOverlay.hidden = true;
        resumeAutoAfterOverlay();
    });

    function openAvatarZoom(imageUrl, color) {
        if (!imageUrl) return;
        pauseAutoForOverlay();
        zoomCircle.style.backgroundImage = `url("${imageUrl}")`;
        zoomCircle.style.boxShadow = `0 16px 36px rgba(0, 0, 0, 0.65), 0 0 24px ${hexToRgba(color || '#818CF8', 0.45)}`;
        zoomModal.hidden = false;
    }

    zoomModal.addEventListener('click', () => {
        zoomModal.hidden = true;
        resumeAutoAfterOverlay();
    });

    function openCutin(charId) {
        const char = characters.find(c => c.id === String(charId));
        if (!char) return;

        pauseAutoForOverlay();

        const color = char.themeColor || '#818cf8';
        cutinOverlay.style.setProperty('--char-color', color);
        cutinBgMark.style.borderColor = hexToRgba(color, 0.22);
        cutinAvatarSlot.style.borderColor = color;
        cutinAvatarSlot.style.boxShadow = `0 0 20px ${hexToRgba(color, 0.5)}`;

        if (char.avatarImage) {
            cutinAvatarSlot.style.backgroundImage = `url("${char.avatarImage}")`;
            cutinAvatarSlot.classList.add('has-img');
            cutinAvatarSlot.innerHTML = '';
            cutinAvatarSlot.onclick = (e) => {
                e.stopPropagation();
                openIllustration(char.avatarImage, char.name || '');
            };
        } else {
            cutinAvatarSlot.style.backgroundImage = 'none';
            cutinAvatarSlot.classList.remove('has-img');
            if (window.TextFormatting) {
                window.TextFormatting.fitLabel(cutinAvatarSlot, char.chatName || char.name || '人');
            } else {
                cutinAvatarSlot.textContent = char.chatName || char.name || '人';
            }
            cutinAvatarSlot.onclick = null;
        }

        cutinTitleTag.innerHTML = formatRichText(char.titleTag || '肩書き');
        cutinTitleTag.style.borderLeftColor = color;
        cutinName.textContent = char.name || '名前未定';
        cutinAlias.innerHTML = formatRichText(char.alias || '役割');
        cutinAlias.style.color = color;

        cutinProfileGrid.innerHTML = char.profileFields
            .map(([label, val]) => `<div>${escapeHtml(label)}: <span>${escapeHtml((val || '').trim() || '-')}</span></div>`)
            .join('');

        cutinCustomSections.innerHTML = '';
        char.customSections.forEach(sec => {
            const secTitle = document.createElement('div');
            secTitle.className = 'skills-section-title';
            secTitle.innerHTML = `<span style="color:${color};">✦</span> <span>${formatRichText(sec.title || '項目')}</span>`;
            cutinCustomSections.appendChild(secTitle);

            (sec.items || []).forEach(item => {
                const itemBox = document.createElement('div');
                itemBox.className = 'skill-item';
                itemBox.style.borderLeftColor = hexToRgba(color, 0.6);

                const nameDiv = document.createElement('div');
                nameDiv.className = 'skill-name';
                nameDiv.innerHTML = formatRichText(`・${item.name || ''}`);

                const descDiv = document.createElement('div');
                descDiv.innerHTML = formatRichText(item.desc || '');

                itemBox.append(nameDiv, descDiv);
                cutinCustomSections.appendChild(itemBox);
            });
        });

        cutinOverlay.classList.remove('is-entering');
        cutinOverlay.hidden = false;
        requestAnimationFrame(() => {
            cutinOverlay.classList.add('is-entering');
        });
    }

    let cutinTouchStartY = 0;
    let isCutinDragging = false;

    cutinOverlay.addEventListener('pointerdown', (e) => {
        cutinTouchStartY = e.clientY;
        isCutinDragging = false;
    });

    cutinOverlay.addEventListener('pointermove', (e) => {
        if (Math.abs(e.clientY - cutinTouchStartY) > 8) {
            isCutinDragging = true;
        }
    });

    cutinOverlay.addEventListener('click', () => {
        if (isCutinDragging) return;
        cutinOverlay.hidden = true;
        cutinOverlay.classList.remove('is-entering');
        resumeAutoAfterOverlay();
    });

    function applyFallbackTitleStyle() {
        tpGenre.style.color = '#818cf8';
        tpTitle.style.background = 'linear-gradient(45deg, #ffffff 0%, #c084fc 50%, #818cf8 100%)';
        tpTitle.style.setProperty('background-clip', 'text');
        tpTitle.style.setProperty('-webkit-background-clip', 'text');
        tpTitle.style.color = 'transparent';
        tpTitle.style.setProperty('-webkit-text-fill-color', 'transparent');
    }

    function renderTitleAndHeader() {
        const themeHex = (novel && novel.theme_color) || '#9D4EDD';
        const palette = buildColorPalette(themeHex);

        if (viewerContainer) {
            viewerContainer.style.setProperty('--theme-main', palette.main);
            viewerContainer.style.setProperty('--theme-sub', palette.subAccent);
        }

        const titleVal = (novel && novel.title || '').trim();
        const subtitleVal = (novel && novel.subtitle || '').trim();
        const authorVal = (novel && novel.author || '').trim();
        const genreVal = (novel && novel.genre || '').trim();

        document.title = titleVal || '無題の作品';
        tpTitle.textContent = titleVal || '無題の作品';
        tpSubtitle.textContent = subtitleVal;
        tpSubtitle.hidden = !subtitleVal;
        tpAuthor.textContent = authorVal ? `著：${authorVal}` : '';
        tpGenre.textContent = genreVal || 'NOVEL';
        pvNovelTitle.textContent = titleVal || '無題の作品';

        if (window.AppTheme && typeof window.AppTheme.applyTo === 'function') {
            window.AppTheme.applyTo(novel, {
                genreEl: tpGenre,
                titleEl: tpTitle,
                btnEl: tpStartBtn,
                fallbackHex: themeHex
            });
        } else {
            const titleGradient = (window.AppUtils && typeof window.AppUtils.getTitleGradient === 'function')
                ? window.AppUtils.getTitleGradient(themeHex)
                : null;

            tpGenre.style.color = palette.genre;
            if (titleGradient) {
                tpTitle.style.background = titleGradient;
                tpStartBtn.style.background = titleGradient;
            } else {
                tpTitle.style.background = `linear-gradient(45deg, ${palette.genre} 0%, ${palette.main} 50%, ${palette.subAccent} 100%)`;
                tpStartBtn.style.background = `linear-gradient(135deg, ${palette.deepAccent} 0%, ${palette.main} 100%)`;
            }
            tpTitle.style.setProperty('background-clip', 'text');
            tpTitle.style.setProperty('-webkit-background-clip', 'text');
            tpTitle.style.color = 'transparent';
            tpTitle.style.setProperty('-webkit-text-fill-color', 'transparent');
            tpStartBtn.style.boxShadow = `0 4px 20px ${themeHex}66`;
        }

        if (novel && novel.cover_image) {
            titlePage.style.backgroundImage = `linear-gradient(180deg, rgba(15, 17, 26, 0.82) 0%, rgba(22, 25, 37, 0.92) 100%), url("${novel.cover_image}")`;
            titlePage.style.backgroundSize = 'cover';
            titlePage.style.backgroundPosition = 'center';
        }
    }

    function jumpToChapter(idx) {
        if (idx < 0 || idx >= chapters.length) return false;
        stopAutoPlay(true);
        const targetSection = chatStream.querySelector(`[data-chapter-index="${idx}"]`);
        if (!targetSection) return false;
        currentChapterIndex = idx;
        pvEpTitle.textContent = targetSection.dataset.chapterTitle || `第${idx + 1}章`;
        const top = targetSection.offsetTop - chatStream.offsetTop;
        chatStream.scrollTo({ top, behavior: 'smooth' });
        return true;
    }

    function collectBranchesInChapter(rawBlocks, chIdx, parentPath = '', out = []) {
        (rawBlocks || []).forEach((rawBlock, bIdx) => {
            const block = normalizeChapterBlock(rawBlock, chIdx, bIdx, parentPath);
            if (block.type === 'branch') {
                out.push({
                    id: block.id,
                    title: block.title || '選択',
                    chapterIndex: chIdx
                });
                const selectedChoiceId = branchSelections[block.id];
                if (selectedChoiceId) {
                    const selectedChoice = block.choices.find(c => c.id === selectedChoiceId);
                    if (selectedChoice && selectedChoice.items.length > 0) {
                        collectBranchesInChapter(selectedChoice.items, chIdx, `${block.id}_${selectedChoice.id}_`, out);
                    }
                }
            }
        });
        return out;
    }

    function renderChapterDropdown() {
        pvChapterDropdown.innerHTML = '';
        chapters.forEach((ch, idx) => {
            const chTitle = ch.title || `第${idx + 1}章`;
            const item = document.createElement('div');
            item.className = `pv-chapter-jump-item${idx === currentChapterIndex ? ' is-current' : ''}`;
            item.innerHTML = `
                <div class="pv-jump-badge">${idx + 1}</div>
                <div class="pv-jump-info">
                    <div class="pv-jump-title">${escapeHtml(chTitle)}</div>
                    <div class="pv-jump-sub">タップして移動</div>
                </div>
            `;
            item.addEventListener('click', (e) => {
                e.stopPropagation();
                closeChapterDropdown();
                jumpToChapter(idx);
            });
            pvChapterDropdown.appendChild(item);

            const rawBlocks = Array.isArray(ch.blocks) ? ch.blocks : (Array.isArray(ch.items) ? ch.items : []);
            const branches = collectBranchesInChapter(rawBlocks, idx);
            branches.forEach(br => {
                const brItem = document.createElement('div');
                brItem.className = 'pv-chapter-jump-item is-branch-jump';
                brItem.innerHTML = `
                    <div class="pv-jump-badge">⑂</div>
                    <div class="pv-jump-info">
                        <div class="pv-jump-title">分岐前：${escapeHtml(br.title)}</div>
                        <div class="pv-jump-sub">タップして選び直す</div>
                    </div>
                `;
                brItem.addEventListener('click', (e) => {
                    e.stopPropagation();
                    jumpToBranchBefore(br.id, idx);
                });
                pvChapterDropdown.appendChild(brItem);
            });
        });
    }

    function openChapterDropdown() {
        renderChapterDropdown();
        pvChapterDropdown.hidden = false;
        pvChapterTrigger.classList.add('is-open');
    }

    function closeChapterDropdown() {
        pvChapterDropdown.hidden = true;
        pvChapterTrigger.classList.remove('is-open');
    }

    function closeSidebarMenu() {
        pvSidebarMenu.classList.remove('open');
        pvMenuBtn.classList.remove('open');
        [
            pvAutoSettingsToggle,
            pvCheckpointsToggle,
            pvBranchesToggle,
            pvProfilesToggle
        ].forEach(toggle => toggle && toggle.classList.remove('expanded'));
        pvSidebarMenu.scrollTop = 0;
        pvSidebarMenu.querySelectorAll('.pv-menu-list').forEach(list => {
            list.scrollTop = 0;
        });
    }

    function renderProfileDrawer() {
        pvProfileList.innerHTML = '';
        const persons = characters.filter(
            c => c.type !== 'prefab' && unlockedCharIds.has(c.id)
        );

        if (persons.length === 0) {
            const hint = document.createElement('div');
            hint.className = 'pv-cp-empty';
            hint.textContent = characters.some(
                c => c.type !== 'prefab' && cutinRequiredCharIds.has(c.id)
            )
                ? 'カットイン後にプロフィールが解放されます'
                : '登録キャラクターなし';
            pvProfileList.appendChild(hint);
            return;
        }

        persons.forEach(char => {
            const color = char.themeColor || '#818cf8';
            const shortText = getShortLabel(char.chatName || char.name, '人');

            const card = document.createElement('div');
            card.className = 'pv-profile-card';

            const avatar = document.createElement('div');
            avatar.className = 'pv-prof-avatar';

            avatar.style.borderColor = color;
            if (char.avatarImage) {
                avatar.classList.add('has-img');
                avatar.style.backgroundImage = `url("${char.avatarImage}")`;
                avatar.addEventListener('click', (e) => {
                    e.stopPropagation();
                    openAvatarZoom(char.avatarImage, color);
                });
            } else {
                avatar.textContent = shortText;
            }

            const info = document.createElement('div');
            info.className = 'pv-prof-info';

            const nameSpan = document.createElement('span');
            nameSpan.className = 'pv-prof-name';
            nameSpan.textContent = char.name || '名称未設定';

            const tagSpan = document.createElement('span');
            tagSpan.className = 'pv-prof-tag';
            tagSpan.textContent = char.titleTag || char.alias || '';

            info.append(nameSpan, tagSpan);
            card.append(avatar, info);

            card.addEventListener('click', () => {
                closeSidebarMenu();
                openCutin(char.id);
            });

            pvProfileList.appendChild(card);
        });
    }

    function attachPendingTriggers(el, pendingCutins, pendingBg, pendingIllusts) {
        if (pendingCutins.length > 0) {
            el.dataset.cutinTriggers = JSON.stringify(pendingCutins);
            pendingCutins.length = 0;
        }
        if (pendingIllusts && pendingIllusts.length > 0) {
            el.dataset.illustTriggers = JSON.stringify(pendingIllusts);
            pendingIllusts.length = 0;
        }
        if (pendingBg) {
            el.dataset.bgChange = '1';
            el.dataset.bgImage = pendingBg.image || '';
            el.dataset.bgOpacity = String(pendingBg.opacity ?? 0);
        }
    }

    function collectRequiredCutins(rawList, chIdx, parentPath = '') {
        (rawList || []).forEach((rawBlock, bIdx) => {
            const block = normalizeChapterBlock(rawBlock, chIdx, bIdx, parentPath);
            if (block.type === 'cutin' && block.characterId) {
                cutinRequiredCharIds.add(block.characterId);
            } else if (block.type === 'branch') {
                block.choices.forEach(c => {
                    collectRequiredCutins(c.items, chIdx, `${block.id}_${c.id}_`);
                });
            }
        });
    }

    function renderChatStream() {
        chatStream.innerHTML = '';
        autoPlayQueue = [];
        cutinRequiredCharIds.clear();
        unlockedCharIds.clear();

        chapters.forEach((ch, chIdx) => {
            const rawList = Array.isArray(ch.blocks) ? ch.blocks : (Array.isArray(ch.items) ? ch.items : []);
            collectRequiredCutins(rawList, chIdx);
        });

        characters.forEach(c => {
            if (c.type !== 'prefab' && !cutinRequiredCharIds.has(c.id)) {
                unlockedCharIds.add(c.id);
            }
        });

        let activeBgState = null;
        const activeFlags = new Set();
        const pendingCutins = [];
        const pendingIllusts = [];
        let pendingBg = null;

        function renderBlockList(rawBlocks, section, chIdx, epTitle, parentPath = '') {
            (rawBlocks || []).forEach((rawBlock, bIdx) => {
                const block = normalizeChapterBlock(rawBlock, chIdx, bIdx, parentPath);

                if (block.type === 'flag') {
                    if (block.flagName) activeFlags.add(block.flagName);
                    return;
                }

                if (block.type === 'background') {
                    if (block.image) {
                        activeBgState = {
                            image: block.image,
                            opacity: block.opacity,
                            scope: block.scope
                        };
                        pendingBg = { image: activeBgState.image, opacity: activeBgState.opacity };
                    } else {
                        activeBgState = null;
                        pendingBg = { image: '', opacity: 0 };
                    }
                    return;
                }

                if (block.type === 'cutin') {
                    if (block.characterId) {
                        pendingCutins.push({
                            id: `${chIdx}_${parentPath}${bIdx}_${block.characterId}`,
                            characterId: block.characterId
                        });
                    }
                    return;
                }

                if (block.type === 'branch') {
                    const box = document.createElement('div');
                    box.className = 'pv-branch-box';
                    box.dataset.anchorId = block.id;
                    box.dataset.branchId = block.id;
                    box.dataset.branchTitle = block.title || '選択';
                    box.dataset.chapterIndex = String(chIdx);
                    box.dataset.chapterTitle = epTitle;

                    const titleEl = document.createElement('div');
                    titleEl.className = 'pv-branch-title';
                    titleEl.textContent = block.title || 'どうする？';
                    box.appendChild(titleEl);

                    const btnList = document.createElement('div');
                    btnList.className = 'pv-branch-btn-list';

                    const selectedChoiceId = branchSelections[block.id] || '';
                    let selectedChoiceObj = null;

                    block.choices.forEach(choice => {
                        const isSelected = choice.id === selectedChoiceId;
                        if (isSelected) selectedChoiceObj = choice;

                        const btn = document.createElement('button');
                        btn.type = 'button';
                        btn.className = `pv-branch-choice-btn${isSelected ? ' is-selected' : ''}`;

                        const labelSpan = document.createElement('span');
                        labelSpan.textContent = choice.label;
                        btn.appendChild(labelSpan);

                        if (choice.mergeFlag) {
                            const tag = document.createElement('span');
                            tag.className = 'pv-branch-merge-tag';
                            tag.textContent = `→ ${choice.mergeFlag}`;
                            btn.appendChild(tag);
                        }

                        btn.addEventListener('click', (e) => {
                            e.stopPropagation();
                            saveAutoBranchCheckpoint(chIdx, epTitle, block.id, block.title || '選択');
                            branchSelections[block.id] = choice.id;
                            renderChatStream();
                            renderChapterDropdown();
                            requestAnimationFrame(() => {
                                const el = chatStream.querySelector(`[data-anchor-id="${CSS.escape(block.id)}"]`);
                                if (el) {
                                    const top = Math.max(0, el.offsetTop - chatStream.offsetTop - 24);
                                    chatStream.scrollTo({ top, behavior: 'smooth' });
                                }
                            });
                        });

                        btnList.appendChild(btn);
                    });

                    box.appendChild(btnList);
                    attachPendingTriggers(box, pendingCutins, pendingBg, pendingIllusts);
                    pendingBg = null;
                    section.appendChild(box);
                    autoPlayQueue.push({
                        el: box,
                        textTarget: null,
                        fullHtml: null,
                        tokens: null,
                        isChapterBanner: false,
                        isBranch: true,
                        branchId: block.id,
                        branchTitle: block.title || '選択',
                        chapterIndex: chIdx,
                        chapterTitle: epTitle
                    });

                    if (selectedChoiceObj) {
                        if (selectedChoiceObj.items.length > 0) {
                            renderBlockList(selectedChoiceObj.items, section, chIdx, epTitle, `${block.id}_${selectedChoiceObj.id}_`);
                        }
                        if (selectedChoiceObj.mergeFlag) {
                            activeFlags.add(selectedChoiceObj.mergeFlag);
                        }
                    }
                    return;
                }

                if (block.type === 'illustration') {
                    if (!block.image) return;

                    if (block.trigger === 'auto' || block.trigger === 'both') {
                        pendingIllusts.push({
                            id: block.id,
                            image: block.image,
                            title: block.title
                        });
                    }

                    if (block.trigger === 'button' || block.trigger === 'both') {
                        const btnCard = document.createElement('div');
                        btnCard.className = 'pv-illust-banner';
                        btnCard.dataset.anchorId = block.id;

                        const left = document.createElement('div');
                        left.className = 'pv-illust-banner-left';

                        const thumb = document.createElement('div');
                        thumb.className = 'pv-illust-banner-thumb';
                        thumb.style.backgroundImage = `url("${block.image}")`;
                        left.appendChild(thumb);

                        const titleEl = document.createElement('span');
                        titleEl.className = 'pv-illust-banner-title';
                        titleEl.textContent = block.title || '挿絵';
                        left.appendChild(titleEl);

                        const actionEl = document.createElement('span');
                        actionEl.className = 'pv-illust-banner-action';
                        actionEl.textContent = '挿絵を見る ▶';

                        btnCard.append(left, actionEl);
                        btnCard.addEventListener('click', () => openIllustration(block.image, block.title));

                        attachPendingTriggers(btnCard, pendingCutins, pendingBg, pendingIllusts);
                        pendingBg = null;
                        section.appendChild(btnCard);
                        autoPlayQueue.push({
                            el: btnCard,
                            textTarget: null,
                            fullHtml: null,
                            tokens: null,
                            isChapterBanner: false
                        });
                    }
                    return;
                }

                let rowEl = null;
                let textTarget = null;
                let fullHtml = null;

                if (block.type === 'narration') {
                    rowEl = document.createElement('div');
                    rowEl.className = 'pv-narration';
                    fullHtml = formatRichText(block.text, activeFlags);
                    rowEl.innerHTML = fullHtml;
                    textTarget = rowEl;
                } else if (block.type === 'system') {
                    rowEl = document.createElement('div');
                    rowEl.className = 'pv-system-msg';
                    fullHtml = formatRichText(block.text, activeFlags);
                    rowEl.innerHTML = fullHtml;
                    textTarget = rowEl;
                } else if (block.type === 'divider') {
                    rowEl = document.createElement('div');
                    rowEl.className = 'pv-divider';
                    rowEl.textContent = '✦ ✦ ✦';
                } else {
                    const char = characters.find(c => c.id === block.characterId);
                    const isPrefab = char && char.type === 'prefab';
                    const side = (block.side || (char && char.chatSide) || 'left') === 'right' ? 'right' : 'left';
                    const isMasked = Boolean(char && !isPrefab && !unlockedCharIds.has(char.id));

                    const baseName = block.speakerName || (char ? (char.chatName || char.name) : '人物');
                    const realDisplayName = isPrefab ? `${baseName}${block.prefabNum}` : baseName;
                    const realAvatarImg = (char && char.avatarImage) || '';
                    const realAvatarText = isPrefab
                        ? `${getShortLabel(baseName, 'モ')}${block.prefabNum}`
                        : getShortLabel(baseName, '人');
                    const color = isPrefab
                        ? getPrefabColor(char.id, block.prefabNum, char.themeColor || '#64748B')
                        : ((char && char.themeColor) || '#818cf8');

                    rowEl = document.createElement('div');
                    rowEl.className = `pv-msg-row ${side}${isMasked ? ' is-masked' : ''}`;
                    rowEl.style.setProperty('--char-color', color);

                    if (char && !isPrefab) {
                        rowEl.dataset.charId = char.id;
                        rowEl.dataset.realName = realDisplayName;
                        rowEl.dataset.realAvatarImg = realAvatarImg;
                        rowEl.dataset.realAvatarText = realAvatarText;
                    }

                    if (side === 'left') {
                        const avatar = document.createElement('div');
                        avatar.className = 'pv-avatar';
                        avatar.style.border = `1.5px solid ${color}`;
                        if (isMasked) {
                            avatar.textContent = MASKED_DISPLAY.avatarText;
                        } else if (realAvatarImg) {
                            avatar.style.backgroundImage = `url("${realAvatarImg}")`;
                        } else {
                            avatar.textContent = realAvatarText;
                        }
                        rowEl.appendChild(avatar);
                    }

                    const content = document.createElement('div');
                    content.className = 'pv-msg-content';

                    if (realDisplayName) {
                        const nameEl = document.createElement('span');
                        nameEl.className = 'pv-name';
                        nameEl.textContent = isMasked ? MASKED_DISPLAY.name : realDisplayName;
                        content.appendChild(nameEl);
                    }

                    const bubble = document.createElement('div');
                    bubble.className = `pv-bubble${block.isThought ? ' is-thought' : ''}`;
                    fullHtml = formatRichText(block.text, activeFlags);
                    bubble.innerHTML = fullHtml;
                    textTarget = bubble;

                    if (block.isThought) {
                        bubble.style.backgroundColor = hexToRgba(color, 0.08);
                        bubble.style.border = `1px dashed ${hexToRgba(color, 0.45)}`;
                        bubble.style.color = '#cbd5e1';
                        bubble.style.fontStyle = 'italic';
                    } else {
                        bubble.style.backgroundColor = hexToRgba(color, 0.25);
                        bubble.style.border = `1px solid ${hexToRgba(color, 0.55)}`;
                        bubble.style.color = '#f1f5f9';
                        bubble.style.fontStyle = 'normal';
                    }

                    content.appendChild(bubble);
                    rowEl.appendChild(content);
                }

                rowEl.dataset.anchorId = block.id;
                attachPendingTriggers(rowEl, pendingCutins, pendingBg, pendingIllusts);
                pendingBg = null;
                section.appendChild(rowEl);
                autoPlayQueue.push({
                    el: rowEl,
                    textTarget,
                    fullHtml,
                    tokens: fullHtml !== null ? tokenizeHtmlForTyping(fullHtml) : null,
                    isChapterBanner: false
                });
            });
        }

        chapters.forEach((chapter, chIdx) => {
            const epTitle = chapter.title || `第${chIdx + 1}章`;
            const section = document.createElement('div');
            section.className = 'pv-episode-section';
            section.dataset.chapterIndex = String(chIdx);
            section.dataset.chapterTitle = epTitle;

            const banner = document.createElement('div');
            banner.className = 'pv-episode-banner';
            banner.dataset.anchorId = `ch_${chIdx}_banner`;
            banner.textContent = epTitle;

            if (activeBgState && activeBgState.scope === 'chapter') {
                activeBgState = null;
                pendingBg = { image: '', opacity: 0 };
            }

            attachPendingTriggers(banner, pendingCutins, pendingBg, pendingIllusts);
            pendingBg = null;
            section.appendChild(banner);
            autoPlayQueue.push({
                el: banner,
                textTarget: null,
                fullHtml: null,
                tokens: null,
                isChapterBanner: true
            });

            const rawBlocks = Array.isArray(chapter.blocks)
                ? chapter.blocks
                : (Array.isArray(chapter.items) ? chapter.items : []);

            renderBlockList(rawBlocks, section, chIdx, epTitle);
            chatStream.appendChild(section);
        });

        if (pendingCutins.length > 0 || pendingIllusts.length > 0 || pendingBg) {
            const tail = document.createElement('div');
            tail.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none;';
            attachPendingTriggers(tail, pendingCutins, pendingBg, pendingIllusts);
            chatStream.appendChild(tail);
        }

        if (chapters[0]) {
            pvEpTitle.textContent = chapters[0].title || '第一章';
        }
    }

    function updateCurrentChapterHeader() {
        const sections = chatStream.querySelectorAll('.pv-episode-section');
        if (sections.length === 0) return;

        let activeIdx = 0;
        let activeTitle = sections[0].dataset.chapterTitle || '第一章';
        sections.forEach((sec, idx) => {
            if (sec.classList.contains('pv-auto-hidden')) return;
            const top = sec.offsetTop - chatStream.offsetTop;
            if (chatStream.scrollTop >= top - 120) {
                activeIdx = idx;
                activeTitle = sec.dataset.chapterTitle || activeTitle;
            }
        });
        currentChapterIndex = activeIdx;
        pvEpTitle.textContent = activeTitle;
    }

    function checkScrollTriggers() {
        if (chatStream.hidden || isAutoPlaying) return;
        const streamTop = chatStream.offsetTop;
        const viewportBottom = chatStream.scrollTop + chatStream.clientHeight;

        chatStream.querySelectorAll('.pv-branch-box[data-branch-id]').forEach(el => {
            if (el.classList.contains('pv-auto-hidden')) return;
            const triggerTop = el.offsetTop - streamTop;
            if (viewportBottom >= triggerTop + 40) {
                const branchId = el.dataset.branchId;
                const branchTitle = el.dataset.branchTitle || '選択';
                const chIdx = Number(el.dataset.chapterIndex) || 0;
                const chTitle = el.dataset.chapterTitle || `第${chIdx + 1}章`;
                saveAutoBranchCheckpoint(chIdx, chTitle, branchId, branchTitle);
            }
        });

        const cutinEls = chatStream.querySelectorAll('[data-cutin-triggers]');
        cutinEls.forEach(el => {
            if (el.classList.contains('pv-auto-hidden')) return;
            let list = [];
            try {
                list = JSON.parse(el.dataset.cutinTriggers || '[]');
            } catch (e) {
                return;
            }
            if (!Array.isArray(list) || list.length === 0) return;

            const triggerTop = el.offsetTop - streamTop;
            if (viewportBottom >= triggerTop + 30) {
                list.forEach(item => {
                    if (!item.id || !item.characterId || triggeredCutinIds.has(item.id)) return;
                    triggeredCutinIds.add(item.id);
                    unlockCharacterById(item.characterId);
                    openCutin(item.characterId);
                });
            }
        });

        const illustEls = chatStream.querySelectorAll('[data-illust-triggers]');
        illustEls.forEach(el => {
            if (el.classList.contains('pv-auto-hidden')) return;
            let list = [];
            try {
                list = JSON.parse(el.dataset.illustTriggers || '[]');
            } catch (e) {
                return;
            }
            if (!Array.isArray(list) || list.length === 0) return;

            const triggerTop = el.offsetTop - streamTop;
            if (viewportBottom >= triggerTop + 30) {
                list.forEach(item => {
                    if (!item.id || !item.image || triggeredIllustIds.has(item.id)) return;
                    triggeredIllustIds.add(item.id);
                    openIllustration(item.image, item.title);
                });
            }
        });
    }

    chatStream.addEventListener('scroll', () => {
        syncBackgroundWithScroll();
        updateCurrentChapterHeader();
        checkScrollTriggers();
    });

    chatStream.addEventListener('click', (e) => {
        if (!isAutoPlaying) return;
        if (e.target.closest('.pv-illust-banner') || e.target.closest('.pv-branch-box')) return;
        advanceAutoStepNow();
    });

    tpStartBtn.addEventListener('click', () => {
        titlePage.hidden = true;
        fixedHeader.hidden = false;
        chatStream.hidden = false;
        chatStream.scrollTop = 0;
        syncBackgroundWithScroll();

        setTimeout(() => {
            checkScrollTriggers();
        }, 200);
    });

    if (pvAutoToggleBtn) {
        pvAutoToggleBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            toggleAutoPlay();
        });
    }

    if (pvAutoSettingsToggle) {
        pvAutoSettingsToggle.addEventListener('click', (e) => {
            e.stopPropagation();
            pvAutoSettingsToggle.classList.toggle('expanded');
        });
    }

    if (pvCheckpointsToggle) {
        pvCheckpointsToggle.addEventListener('click', (e) => {
            e.stopPropagation();
            pvCheckpointsToggle.classList.toggle('expanded');
        });
    }

    if (pvBranchesToggle) {
        pvBranchesToggle.addEventListener('click', (e) => {
            e.stopPropagation();
            pvBranchesToggle.classList.toggle('expanded');
        });
    }

    if (pvCpAddBtn) {
        pvCpAddBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            addCheckpoint(pvCpNameInput ? pvCpNameInput.value : '');
            if (pvCpNameInput) pvCpNameInput.value = '';
        });
    }

    if (pvCpNameInput) {
        pvCpNameInput.addEventListener('keydown', (e) => {
            if (e.isComposing) return;
            if (e.key === 'Enter') {
                e.preventDefault();
                e.stopPropagation();
                addCheckpoint(pvCpNameInput.value);
                pvCpNameInput.value = '';
            }
        });
    }

    if (pvDisplayModeGroup) {
        pvDisplayModeGroup.querySelectorAll('[data-mode]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                autoSettings.displayMode = btn.dataset.mode;
                saveAutoSettings();
                syncAutoSettingsUI();
            });
        });
    }

    if (pvTypingSpeedRange) {
        pvTypingSpeedRange.addEventListener('input', () => {
            autoSettings.charDelay = Number(pvTypingSpeedRange.value) || 40;
            saveAutoSettings();
            syncAutoSettingsUI();
        });
    }

    if (pvLineDelayRange) {
        pvLineDelayRange.addEventListener('input', () => {
            autoSettings.lineDelay = Number(pvLineDelayRange.value) || 1000;
            saveAutoSettings();
            syncAutoSettingsUI();
        });
    }

    if (pvRestartAutoBtn) {
        pvRestartAutoBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            closeSidebarMenu();
            startAutoPlay(true);
            notifyToast('最初からオート再生を開始しました');
        });
    }

    pvChapterTrigger.addEventListener('click', (e) => {
        e.stopPropagation();
        if (pvChapterDropdown.hidden) {
            openChapterDropdown();
        } else {
            closeChapterDropdown();
        }
    });

    pvMenuBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        closeChapterDropdown();
        if (pvSidebarMenu.classList.contains('open')) {
            closeSidebarMenu();
        } else {
            pvSidebarMenu.classList.add('open');
            pvMenuBtn.classList.add('open');
        }
    });

    pvProfilesToggle.addEventListener('click', (e) => {
        e.stopPropagation();
        pvProfilesToggle.classList.toggle('expanded');
    });

    document.addEventListener('click', (e) => {
        if (!pvChapterDropdown.hidden && !pvChapterDropdownWrap.contains(e.target)) {
            closeChapterDropdown();
        }
        if (pvSidebarMenu.classList.contains('open') && !pvSidebarMenu.contains(e.target) && !pvMenuBtn.contains(e.target)) {
            closeSidebarMenu();
        }
    });

    window.addEventListener('keydown', (e) => {
        if (e.isComposing) return;

        const isMod = e.ctrlKey || e.metaKey;
        const key = e.key.toLowerCase();
        const activeTag = document.activeElement ? document.activeElement.tagName : '';
        const isTypingInput = activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT';

        if (e.key === 'F1') {
            e.preventDefault();
            e.stopPropagation();
            toggleViewerHelpModal();
            return;
        }

        if (e.key === 'Escape') {
            const helpModal = document.getElementById('viewer-shortcut-help-modal');
            if (helpModal && helpModal.style.display !== 'none') {
                e.preventDefault();
                helpModal.style.display = 'none';
                return;
            }
            if (!zoomModal.hidden) {
                e.preventDefault();
                zoomModal.hidden = true;
                resumeAutoAfterOverlay();
                return;
            }
            if (!illustOverlay.hidden) {
                e.preventDefault();
                illustOverlay.hidden = true;
                resumeAutoAfterOverlay();
                return;
            }
            if (!cutinOverlay.hidden) {
                e.preventDefault();
                cutinOverlay.hidden = true;
                cutinOverlay.classList.remove('is-entering');
                resumeAutoAfterOverlay();
                return;
            }
            if (!pvChapterDropdown.hidden) {
                e.preventDefault();
                closeChapterDropdown();
                return;
            }
            if (pvSidebarMenu.classList.contains('open')) {
                e.preventDefault();
                closeSidebarMenu();
                return;
            }
        }

        if (isMod && e.shiftKey && !e.altKey) {
            if (key === 'm') {
                e.preventDefault();
                autoSettings.displayMode = autoSettings.displayMode === 'typing' ? 'instant' : 'typing';
                saveAutoSettings();
                syncAutoSettingsUI();
                notifyToast(`表示方式：${autoSettings.displayMode === 'typing' ? '1文字ずつ' : '一気に出す'}`);
                return;
            }
            if (e.key === '[' || e.key === '{' || e.code === 'BracketLeft') {
                e.preventDefault();
                autoSettings.charDelay = Math.min(100, autoSettings.charDelay + 10);
                saveAutoSettings();
                syncAutoSettingsUI();
                notifyToast(`文字送り速度：${autoSettings.charDelay}ms / 文字`);
                return;
            }
            if (e.key === ']' || e.key === '}' || e.code === 'BracketRight') {
                e.preventDefault();
                autoSettings.charDelay = Math.max(10, autoSettings.charDelay - 10);
                saveAutoSettings();
                syncAutoSettingsUI();
                notifyToast(`文字送り速度：${autoSettings.charDelay}ms / 文字`);
                return;
            }
            if (key === 'r') {
                e.preventDefault();
                startAutoPlay(true);
                notifyToast('最初からオート再生');
                return;
            }
            if (key === 'c' && !fixedHeader.hidden) {
                e.preventDefault();
                if (pvChapterDropdown.hidden) openChapterDropdown();
                else closeChapterDropdown();
                return;
            }
            if (key === 'p' && !fixedHeader.hidden) {
                e.preventDefault();
                closeChapterDropdown();
                if (pvSidebarMenu.classList.contains('open')) {
                    closeSidebarMenu();
                } else {
                    pvSidebarMenu.classList.add('open');
                    pvMenuBtn.classList.add('open');
                }
                return;
            }
            if (key === 't' && !fixedHeader.hidden && toTitleBtn) {
                e.preventDefault();
                toTitleBtn.click();
                return;
            }
        }

        if (e.altKey && !isMod && !e.shiftKey && !fixedHeader.hidden) {
            if (e.key === 'ArrowUp') {
                if (jumpToChapter(currentChapterIndex - 1)) {
                    e.preventDefault();
                }
                return;
            }
            if (e.key === 'ArrowDown') {
                if (jumpToChapter(currentChapterIndex + 1)) {
                    e.preventDefault();
                }
                return;
            }
        }

        if (!isMod && !e.altKey && !e.shiftKey && !isTypingInput) {
            if (e.code === 'Space' || e.key === ' ') {
                if (!zoomModal.hidden) {
                    e.preventDefault();
                    zoomModal.hidden = true;
                    resumeAutoAfterOverlay();
                    return;
                }
                if (!illustOverlay.hidden) {
                    e.preventDefault();
                    illustOverlay.hidden = true;
                    resumeAutoAfterOverlay();
                    return;
                }
                if (!cutinOverlay.hidden) {
                    e.preventDefault();
                    cutinOverlay.hidden = true;
                    cutinOverlay.classList.remove('is-entering');
                    resumeAutoAfterOverlay();
                    return;
                }
                if (!titlePage.hidden) {
                    e.preventDefault();
                    tpStartBtn.click();
                    return;
                }
                if (!fixedHeader.hidden) {
                    e.preventDefault();
                    toggleAutoPlay();
                    return;
                }
            }

            if ((e.key === 'Enter' || e.key === 'ArrowRight') && isAutoPlaying) {
                e.preventDefault();
                advanceAutoStepNow();
            }
        }
    });

    syncAutoSettingsUI();
    updateAutoButtonUI();

    try {
        let rawCharacters = [];
        if (isStandalone) {
            novel = window.__STANDALONE_NOVEL_DATA__.novel;
            rawCharacters = window.__STANDALONE_NOVEL_DATA__.characters || [];
            chapters = window.__STANDALONE_NOVEL_DATA__.chapters || [];
            if (backBtn) backBtn.hidden = true;
        } else if (novelId) {
            const [novelRes, charRes, scriptRes] = await Promise.all([
                fetch(`/api/novels/${encodeURIComponent(novelId)}`),
                fetch(`/api/novels/${encodeURIComponent(novelId)}/characters`),
                fetch(`/api/novels/${encodeURIComponent(novelId)}/script`)
            ]);

            if (!novelRes.ok) throw new Error('作品データが見つかりません');
            novel = await novelRes.json();
            rawCharacters = charRes.ok ? await charRes.json() : [];
            const scriptData = scriptRes.ok ? await scriptRes.json() : { chapters: [] };
            chapters = Array.isArray(scriptData.chapters) ? scriptData.chapters : [];
            recordPublicNovelRead(novel);
        } else {
            applyFallbackTitleStyle();
            tpTitle.textContent = '作品が選択されていません';
            tpAuthor.textContent = '';
            tpStartBtn.hidden = true;
            return;
        }

        characters = rawCharacters.map(normalizeCharacterData);

        loadCheckpoints();
        loadBranchRecords();
        pruneBranchRecords();
        renderTitleAndHeader();
        renderChatStream();
        renderCheckpointList();
        renderBranchList();
        renderProfileDrawer();
        renderChapterDropdown();
    } catch (err) {
        console.error('Viewer読み込みエラー:', err);
        applyFallbackTitleStyle();
        tpTitle.textContent = '読み込みに失敗しました';
        tpAuthor.textContent = '';
        tpStartBtn.hidden = true;
    }
});