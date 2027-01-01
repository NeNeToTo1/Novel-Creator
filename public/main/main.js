document.addEventListener('DOMContentLoaded', async () => {
    const novelListContainer = document.querySelector('.novel-list-container');
    const addNovelButton = document.getElementById('add-novel-button');
    const menuBody = document.getElementById('menu-body');

    const searchInput = document.getElementById('search-input');
    const filterStatus = document.getElementById('filter-status');
    const sortSelect = document.getElementById('sort-select');

    const tagFilterWrap = document.getElementById('tag-filter-wrap');
    const tagFilterToggleBtn = document.getElementById('tag-filter-toggle-btn');
    const tagFilterBadge = document.getElementById('tag-filter-badge');
    const tagFilterPanel = document.getElementById('tag-filter-panel');
    const tagSearchInput = document.getElementById('tag-search-input');
    const tagPickerList = document.getElementById('tag-picker-list');
    const activeTagFilterBar = document.getElementById('active-tag-filter-bar');

    const renameFromSelect = document.getElementById('rename-from-select');
    const renameToInput = document.getElementById('rename-to-input');
    const renameExecBtn = document.getElementById('rename-exec-btn');
    const renameStatusMsg = document.getElementById('rename-status-msg');

    const dataBackupBtn = document.getElementById('data-backup-btn');
    const backupModal = document.getElementById('backup-modal');
    const backupCloseBtn = document.getElementById('backup-close-btn');
    const backupExportBtn = document.getElementById('backup-export-btn');
    const backupImportBtn = document.getElementById('backup-import-btn');
    const backupImportFile = document.getElementById('backup-import-file');
    const backupStatusMsg = document.getElementById('backup-status-msg');

    const trashToggleBtn = document.getElementById('trash-toggle-btn');
    const trashCountBadge = document.getElementById('trash-count-badge');
    const trashModal = document.getElementById('trash-modal');
    const trashCloseBtn = document.getElementById('trash-close-btn');
    const trashListEl = document.getElementById('trash-list');
    const trashEmptyBtn = document.getElementById('trash-empty-btn');

    let novelsList = [];
    let selectedNovelId = null;
    let selectedFilterTags = [];
    let isDeleting = false;
    let draggedNovelId = null;

    function generateRandomThemeHex() {
        const h = Math.floor(Math.random() * 360);
        const s = 0.75;
        const l = 0.58;
        const c = (1 - Math.abs(2 * l - 1)) * s;
        const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
        const m = l - c / 2;

        let r = 0, g = 0, b = 0;
        if (h < 60) { r = c; g = x; b = 0; }
        else if (h < 120) { r = x; g = c; b = 0; }
        else if (h < 180) { r = 0; g = c; b = x; }
        else if (h < 240) { r = 0; g = x; b = c; }
        else if (h < 300) { r = x; g = 0; b = c; }
        else { r = c; g = 0; b = x; }

        const toHex = (val) => Math.round((val + m) * 255).toString(16).padStart(2, '0');
        return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
    }

    function parseTags(tagString) {
        if (!tagString || typeof tagString !== 'string') return [];
        const parts = tagString
            .split(/[,、\s #＃]+/)
            .map(t => t.trim())
            .filter(Boolean);
        return Array.from(new Set(parts));
    }

    function parseColorConfig(novel) {
        let cfg = {};
        if (novel && novel.color_config) {
            try {
                cfg = typeof novel.color_config === 'string'
                    ? JSON.parse(novel.color_config)
                    : novel.color_config;
            } catch (_) {
                cfg = {};
            }
        }
        return cfg && typeof cfg === 'object' ? cfg : {};
    }

    function buildColorPalette(novel) {
        const cfg = parseColorConfig(novel);

        const hex = (novel && novel.theme_color) || '#9D4EDD';
        const clean = hex.replace('#', '');
        const r = parseInt(clean.substring(0, 2), 16) / 255;
        const g = parseInt(clean.substring(2, 4), 16) / 255;
        const b = parseInt(clean.substring(4, 6), 16) / 255;

        const max = Math.max(r, g, b);
        const min = Math.min(r, g, b);
        let h = 0;
        if (max !== min) {
            const d = max - min;
            switch (max) {
                case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
                case g: h = ((b - r) / d + 2) / 6; break;
                case b: h = ((r - g) / d + 4) / 6; break;
            }
        }

        const hue = typeof cfg.hueShift === 'number'
            ? ((cfg.hueShift % 360) + 360) % 360
            : Math.round(h * 360);

        const main = `hsl(${hue}, 80%, 65%)`;
        const genre = `hsl(${hue}, 85%, 76%)`;
        const subAccent = `hsl(${(hue + 32) % 360}, 82%, 60%)`;
        const deep = `hsl(${(hue - 24 + 360) % 360}, 78%, 58%)`;

        return {
            main,
            genre,
            subAccent,
            deep,
            genreBg: `hsla(${hue}, 80%, 65%, 0.18)`,
            btnBg: `linear-gradient(135deg, ${deep} 0%, ${subAccent} 100%)`,
            btnShadow: `0 4px 16px hsla(${(hue - 24 + 360) % 360}, 78%, 58%, 0.35)`,
            titleGradient: `linear-gradient(45deg, ${deep}, ${subAccent}, ${main})`
        };
    }

    function escapeHtml(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function getActiveNovels() {
        return novelsList.filter(n => !Number(n.is_deleted));
    }

    function getTrashedNovels() {
        return novelsList.filter(n => Number(n.is_deleted) === 1);
    }

    function collectAllTags() {
        const tagSet = new Set();
        getActiveNovels().forEach(n => {
            parseTags(n.tags).forEach(t => tagSet.add(t));
        });
        return Array.from(tagSet).sort((a, b) => a.localeCompare(b, 'ja'));
    }

    function setManageMsg(el, text, isError = false) {
        if (!el) return;
        el.textContent = text;
        el.classList.toggle('is-error', isError);
        el.hidden = !text;
    }

    function renderTagPickerList() {
        if (!tagPickerList) return;
        const tags = collectAllTags();
        const query = (tagSearchInput ? tagSearchInput.value : '')
            .replace(/^[#＃]+/, '')
            .trim()
            .toLowerCase();

        const filtered = query
            ? tags.filter(t => t.toLowerCase().includes(query))
            : tags;

        tagPickerList.innerHTML = '';

        if (filtered.length === 0) {
            const empty = document.createElement('p');
            empty.className = 'tag-picker-empty';
            empty.textContent = tags.length === 0 ? 'タグはまだありません' : '一致するタグがありません';
            tagPickerList.appendChild(empty);
            return;
        }

        filtered.forEach(tag => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'tag-picker-chip';
            if (selectedFilterTags.includes(tag)) {
                btn.classList.add('is-selected');
            }
            btn.textContent = `#${tag}`;
            btn.addEventListener('click', () => {
                if (selectedFilterTags.includes(tag)) {
                    removeFilterTag(tag);
                } else {
                    addFilterTag(tag);
                }
            });
            tagPickerList.appendChild(btn);
        });
    }

    function updateTagFilterOptions() {
        const tags = collectAllTags();
        selectedFilterTags = selectedFilterTags.filter(t => tags.includes(t));

        if (tagFilterBadge) {
            tagFilterBadge.textContent = String(selectedFilterTags.length);
            tagFilterBadge.hidden = selectedFilterTags.length === 0;
        }

        if (renameFromSelect) {
            const prev = renameFromSelect.value;
            renameFromSelect.innerHTML = '';
            const emptyOpt = document.createElement('option');
            emptyOpt.value = '';
            emptyOpt.textContent = tags.length > 0 ? '変更元のタグ' : 'タグがありません';
            renameFromSelect.appendChild(emptyOpt);

            tags.forEach(t => {
                const opt = document.createElement('option');
                opt.value = t;
                opt.textContent = `#${t}`;
                renameFromSelect.appendChild(opt);
            });

            if (prev && tags.includes(prev)) {
                renameFromSelect.value = prev;
            }
        }

        renderTagPickerList();
        renderActiveTagFilterBar();
    }

    function addFilterTag(tag) {
        if (!tag || tag === 'all') return;
        if (!selectedFilterTags.includes(tag)) {
            selectedFilterTags.push(tag);
        }
        updateTagFilterOptions();
        renderNovelList();
    }

    function removeFilterTag(tag) {
        selectedFilterTags = selectedFilterTags.filter(t => t !== tag);
        updateTagFilterOptions();
        renderNovelList();
    }

    function renderActiveTagFilterBar() {
        if (!activeTagFilterBar) return;
        if (selectedFilterTags.length === 0) {
            activeTagFilterBar.hidden = true;
            activeTagFilterBar.innerHTML = '';
            return;
        }

        activeTagFilterBar.hidden = false;
        activeTagFilterBar.innerHTML = '';

        const label = document.createElement('span');
        label.className = 'active-tag-label';
        label.textContent = '絞り込み中:';
        activeTagFilterBar.appendChild(label);

        selectedFilterTags.forEach(tag => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'active-tag-chip';
            btn.textContent = `#${tag} ✕`;
            btn.title = `#${tag} を絞り込みから外す`;
            btn.addEventListener('click', () => removeFilterTag(tag));
            activeTagFilterBar.appendChild(btn);
        });

        const clearBtn = document.createElement('button');
        clearBtn.type = 'button';
        clearBtn.className = 'active-tag-clear-btn';
        clearBtn.textContent = 'すべて解除';
        clearBtn.addEventListener('click', () => {
            selectedFilterTags = [];
            updateTagFilterOptions();
            renderNovelList();
        });
        activeTagFilterBar.appendChild(clearBtn);
    }

    async function saveCustomOrderToDb(orderIds) {
        orderIds.forEach((id, idx) => {
            const target = novelsList.find(n => String(n.id) === String(id));
            if (target) target.sort_order = idx + 1;
        });
        try {
            await fetch('/api/novels/reorder', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ orderIds })
            });
        } catch (err) {
            console.error('並び順の保存に失敗しました:', err);
        }
    }

    async function setNovelTrashState(novelId, isDeleted) {
        const res = await fetch(`/api/novels/${encodeURIComponent(novelId)}/trash`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ is_deleted: isDeleted })
        });
        if (!res.ok) throw new Error('ゴミ箱状態の更新に失敗しました');
        const target = novelsList.find(n => String(n.id) === String(novelId));
        if (target) target.is_deleted = isDeleted ? 1 : 0;
    }

    function getFilteredAndSortedNovels() {
        const query = (searchInput ? searchInput.value : '').trim().toLowerCase();
        const statusVal = filterStatus ? filterStatus.value : 'all';
        const sortVal = sortSelect ? sortSelect.value : 'custom';

        let list = getActiveNovels();

        if (statusVal !== 'all') {
            list = list.filter(n => (n.status || '未執筆') === statusVal);
        }

        if (selectedFilterTags.length > 0) {
            list = list.filter(n => {
                const novelTags = parseTags(n.tags);
                return selectedFilterTags.every(t => novelTags.includes(t));
            });
        }

        if (query) {
            const normalizedQuery = query.replace(/^[#＃]+/, '');
            list = list.filter(n => {
                const target = [
                    n.title,
                    n.subtitle,
                    n.author,
                    n.genre,
                    n.tags
                ].join(' ').toLowerCase();
                return target.includes(normalizedQuery);
            });
        }

        const sorted = [...list];
        if (sortVal === 'custom') {
            sorted.sort((a, b) => {
                const orderA = Number(a.sort_order) || 0;
                const orderB = Number(b.sort_order) || 0;
                if (orderA !== orderB) return orderA - orderB;
                return Number(a.id) - Number(b.id);
            });
        } else if (sortVal === 'newest') {
            sorted.sort((a, b) => {
                const tA = new Date(a.updated_at || a.created_at || 0).getTime();
                const tB = new Date(b.updated_at || b.created_at || 0).getTime();
                if (tA !== tB) return tB - tA;
                return Number(b.id) - Number(a.id);
            });
        } else if (sortVal === 'oldest') {
            sorted.sort((a, b) => {
                const tA = new Date(a.updated_at || a.created_at || 0).getTime();
                const tB = new Date(b.updated_at || b.created_at || 0).getTime();
                if (tA !== tB) return tA - tB;
                return Number(a.id) - Number(b.id);
            });
        } else if (sortVal === 'title') {
            sorted.sort((a, b) => String(a.title || '').localeCompare(String(b.title || ''), 'ja'));
        }

        return sorted;
    }

    function updateTrashBadge() {
        const trashed = getTrashedNovels();
        if (!trashCountBadge) return;
        trashCountBadge.textContent = String(trashed.length);
        trashCountBadge.hidden = trashed.length === 0;
    }

    function renderTrashModal() {
        if (!trashListEl) return;
        const trashed = getTrashedNovels();
        updateTrashBadge();

        if (trashEmptyBtn) {
            trashEmptyBtn.disabled = trashed.length === 0;
        }

        if (trashed.length === 0) {
            trashListEl.innerHTML = '<p class="trash-empty">ゴミ箱は空です</p>';
            return;
        }

        trashListEl.innerHTML = '';
        trashed.forEach(novel => {
            const item = document.createElement('div');
            item.className = 'trash-item';

            const info = document.createElement('div');
            info.className = 'trash-item-info';

            const title = document.createElement('div');
            title.className = 'trash-item-title';
            title.textContent = novel.title || '無題';

            const meta = document.createElement('div');
            meta.className = 'trash-item-meta';
            meta.textContent = `${novel.genre || '未設定'} ／ ${novel.status || '未執筆'}${novel.author ? ` ／ ${novel.author}` : ''}`;

            info.append(title, meta);

            const actions = document.createElement('div');
            actions.className = 'trash-item-actions';

            const restoreBtn = document.createElement('button');
            restoreBtn.type = 'button';
            restoreBtn.className = 'trash-action-btn';
            restoreBtn.textContent = '復元';
            restoreBtn.addEventListener('click', async () => {
                try {
                    await setNovelTrashState(novel.id, false);
                    selectedNovelId = novel.id;
                    updateTagFilterOptions();
                    renderNovelList();
                    renderTrashModal();
                } catch (err) {
                    alert(`エラー: ${err.message}`);
                }
            });

            const deleteBtn = document.createElement('button');
            deleteBtn.type = 'button';
            deleteBtn.className = 'trash-action-btn delete-forever';
            deleteBtn.textContent = '完全削除';
            deleteBtn.addEventListener('click', async () => {
                await permanentlyDeleteNovel(novel);
            });

            actions.append(restoreBtn, deleteBtn);
            item.append(info, actions);
            trashListEl.appendChild(item);
        });
    }

    async function permanentlyDeleteNovel(novel) {
        if (isDeleting || !novel) return;
        const ok = window.confirm(`「${novel.title}」を完全に削除しますか？\n※キャラクターや本文もすべて削除され、元に戻せません。`);
        if (!ok) return;

        isDeleting = true;
        try {
            const res = await fetch(`/api/novels/${encodeURIComponent(novel.id)}`, {
                method: 'DELETE'
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(data.error || '削除に失敗しました');
            }

            novelsList = novelsList.filter(n => String(n.id) !== String(novel.id));
            updateTagFilterOptions();
            renderNovelList();
            renderTrashModal();
        } catch (err) {
            alert(`エラー: ${err.message}`);
        } finally {
            isDeleting = false;
        }
    }

    async function emptyTrash() {
        const trashed = getTrashedNovels();
        if (trashed.length === 0 || isDeleting) return;

        const ok = window.confirm(`ゴミ箱内の ${trashed.length} 作品をすべて完全に削除しますか？\n※元に戻せません。`);
        if (!ok) return;

        isDeleting = true;
        try {
            for (const novel of trashed) {
                const res = await fetch(`/api/novels/${encodeURIComponent(novel.id)}`, {
                    method: 'DELETE'
                });
                if (res.ok) {
                    novelsList = novelsList.filter(n => String(n.id) !== String(novel.id));
                }
            }
            updateTagFilterOptions();
            renderNovelList();
            renderTrashModal();
        } catch (err) {
            alert(`エラー: ${err.message}`);
        } finally {
            isDeleting = false;
        }
    }

    async function moveSelectedNovelToTrash() {
        const active = getFilteredAndSortedNovels();
        const novel = active.find(n => String(n.id) === String(selectedNovelId));
        if (!novel) return;

        const ok = window.confirm(`「${novel.title}」をゴミ箱に移動しますか？\n※ゴミ箱からいつでも復元できます。`);
        if (!ok) return;

        const prevIndex = active.findIndex(n => String(n.id) === String(novel.id));
        try {
            await setNovelTrashState(novel.id, true);
        } catch (err) {
            alert(`エラー: ${err.message}`);
            return;
        }

        updateTagFilterOptions();

        const nextActive = getFilteredAndSortedNovels();
        if (nextActive.length > 0) {
            const nextIndex = Math.min(prevIndex, nextActive.length - 1);
            selectedNovelId = nextActive[nextIndex].id;
        } else {
            selectedNovelId = null;
        }

        renderNovelList();
        updateTrashBadge();
    }

    async function duplicateSelectedNovel() {
        const novel = novelsList.find(n => String(n.id) === String(selectedNovelId));
        if (!novel) return;

        const dupBtn = document.getElementById('menu-duplicate-btn');
        if (dupBtn) {
            dupBtn.disabled = true;
            dupBtn.innerHTML = '<span>⏳</span><span>複製中...</span>';
        }

        try {
            const createRes = await fetch('/api/novels', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    title: `${novel.title || '無題'}（コピー）`,
                    genre: novel.genre || '未設定',
                    status: '未執筆',
                    theme_color: novel.theme_color || generateRandomThemeHex()
                })
            });
            if (!createRes.ok) throw new Error('複製の作成に失敗しました');
            const created = await createRes.json();

            const copyPayload = {
                title: `${novel.title || '無題'}（コピー）`,
                subtitle: novel.subtitle || '',
                author: novel.author || '',
                genre: novel.genre || '',
                theme_color: novel.theme_color || generateRandomThemeHex(),
                color_config: typeof novel.color_config === 'string'
                    ? novel.color_config
                    : JSON.stringify(novel.color_config || {}),
                status: '未執筆',
                tags: novel.tags || '',
                synopsis: novel.synopsis || '',
                cover_image: novel.cover_image || ''
            };

            const updateRes = await fetch(`/api/novels/${encodeURIComponent(created.id)}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(copyPayload)
            });

            const fullNovel = updateRes.ok ? { ...created, ...copyPayload } : created;
            novelsList.push(fullNovel);

            const orderedIds = getFilteredAndSortedNovels().map(n => String(n.id));
            const originIdx = orderedIds.indexOf(String(novel.id));
            const copyIdStr = String(fullNovel.id);
            const filteredIds = orderedIds.filter(id => id !== copyIdStr);
            if (originIdx !== -1) {
                filteredIds.splice(originIdx + 1, 0, copyIdStr);
            } else {
                filteredIds.push(copyIdStr);
            }
            const restIds = novelsList
                .map(n => String(n.id))
                .filter(id => !filteredIds.includes(id));
            await saveCustomOrderToDb([...filteredIds, ...restIds]);

            selectedNovelId = fullNovel.id;
            updateTagFilterOptions();
            renderNovelList();
        } catch (err) {
            alert(`複製エラー: ${err.message}`);
            if (dupBtn) {
                dupBtn.disabled = false;
                dupBtn.innerHTML = '<span>⧉</span><span>複製</span>';
            }
        }
    }

    async function createNewNovel() {
        try {
            const response = await fetch('/api/novels', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    title: '新しい小説',
                    genre: '未設定',
                    status: '未執筆',
                    theme_color: generateRandomThemeHex()
                })
            });

            if (!response.ok) throw new Error('サーバーエラーが発生しました');

            const newNovel = await response.json();
            novelsList.push(newNovel);

            selectedNovelId = newNovel.id;
            updateTagFilterOptions();
            renderNovelList();

            const newCard = novelListContainer.querySelector(`.novel-card[data-id="${newNovel.id}"]`);
            if (newCard) {
                newCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            }
        } catch (error) {
            console.error('小説の追加に失敗しました:', error);
        }
    }

    function renderSidebarMenu() {
        const active = getFilteredAndSortedNovels();
        const novel = active.find(n => String(n.id) === String(selectedNovelId));

        document.querySelectorAll('.novel-card').forEach(card => {
            const isSelected = String(card.dataset.id) === String(selectedNovelId);
            card.classList.toggle('is-selected', isSelected);
            if (isSelected) {
                card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            }
        });

        if (!novel) {
            menuBody.innerHTML = `
                <p class="menu-empty-hint">小説を選択してください</p>
            `;
            return;
        }

        const palette = buildColorPalette(novel);
        const novelTags = parseTags(novel.tags);
        const isPub = Boolean(Number(novel.is_public));
        const tagsHtml = novelTags.length > 0
            ? `<div class="menu-selected-meta">${novelTags.map(t => `<button type="button" class="menu-meta-tag menu-tag-btn" data-tag="${escapeHtml(t)}" style="border: none; cursor: pointer; font-family: inherit; color: ${palette.genre}; background-color: ${palette.genreBg};">#${escapeHtml(t)}</button>`).join('')}</div>`
            : '';

        menuBody.innerHTML = `
            <div class="menu-selected-card" style="--menu-theme: ${palette.main};">
                <span class="menu-selected-label" style="color: ${palette.genre};">✦ 選択中${isPub ? '・公開中' : ''}</span>
                <div class="menu-selected-title" style="background: ${palette.titleGradient}; background-size: 200% 200%; -webkit-background-clip: text; background-clip: text; color: transparent; -webkit-text-fill-color: transparent;">${escapeHtml(novel.title)}</div>
                <div class="menu-selected-meta">
                    <span class="menu-meta-tag" style="color: ${palette.genre}; background-color: ${palette.genreBg};">${escapeHtml(novel.genre || '未設定')}</span>
                    <span class="menu-meta-tag" style="color: ${palette.genre}; background-color: ${palette.genreBg};">${escapeHtml(novel.status || '未執筆')}</span>
                </div>
                ${tagsHtml}
                ${novel.synopsis ? `<p class="menu-selected-synopsis">${window.TextFormatting ? window.TextFormatting.formatText(novel.synopsis) : escapeHtml(novel.synopsis)}</p>` : ''}
            </div>

            <div class="menu-action-list">
                <button type="button" class="menu-action-btn primary" id="menu-read-btn" style="--btn-theme: ${palette.main}; background: ${palette.btnBg}; background-size: 200% 200%; box-shadow: ${palette.btnShadow}; border-color: transparent;">
                    <span>▶</span><span>読む</span><kbd class="shortcut-hint">Shift+Enter</kbd>
                </button>
                <button type="button" class="menu-action-btn" id="menu-edit-btn" style="--btn-theme: ${palette.main};">
                    <span>✎</span><span>編集</span><kbd class="shortcut-hint">Enter</kbd>
                </button>
                <button type="button" class="menu-action-btn${isPub ? ' danger' : ''}" id="menu-publish-btn" style="--btn-theme: ${palette.main};">
                    <span>${isPub ? '↩' : '🌐'}</span><span>${isPub ? '公開を取り消す' : '公開する'}</span>
                </button>
                <button type="button" class="menu-action-btn" id="menu-duplicate-btn" style="--btn-theme: ${palette.main};">
                    <span>⧉</span><span>複製</span>
                </button>
                <button type="button" class="menu-action-btn" id="menu-export-btn" style="--btn-theme: ${palette.main};">
                    <span>⬇</span><span>ダウンロード</span>
                </button>
                <button type="button" class="menu-action-btn danger" id="menu-delete-btn">
                    <span>🗑</span><span>ゴミ箱へ</span><kbd class="shortcut-hint">Del</kbd>
                </button>
            </div>

            <div class="menu-export-status" id="menu-export-status" style="border-color: ${palette.main}; background: ${palette.genreBg};" hidden></div>
        `;

        menuBody.querySelectorAll('.menu-tag-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                addFilterTag(btn.dataset.tag);
            });
        });

        if (window.AppTheme && typeof window.AppTheme.applyTo === 'function') {
            window.AppTheme.applyTo(novel, {
                titleEl: menuBody.querySelector('.menu-selected-title'),
                btnEl: document.getElementById('menu-read-btn'),
                fallbackHex: novel.theme_color || '#9D4EDD'
            });
        }

        document.getElementById('menu-read-btn').addEventListener('click', () => {
            window.location.href = `/viewer/viewer.html?id=${encodeURIComponent(novel.id)}`;
        });

        document.getElementById('menu-edit-btn').addEventListener('click', () => {
            window.location.href = `/home/home.html?id=${encodeURIComponent(novel.id)}`;
        });

        document.getElementById('menu-publish-btn').addEventListener('click', async (event) => {
            const button = event.currentTarget;
            const nextValue = Number(novel.is_public) ? 0 : 1;
            button.disabled = true;
            button.textContent = '更新中...';
            try {
                const response = await fetch(`/api/novels/${encodeURIComponent(novel.id)}/public`, {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ is_public: nextValue })
                });
                const data = await response.json().catch(() => ({}));
                if (!response.ok) throw new Error(data.error || '公開状態を更新できませんでした');

                novel.is_public = nextValue;
                renderNovelList();
                if (window.AppShortcuts && typeof window.AppShortcuts.toast === 'function') {
                    window.AppShortcuts.toast(nextValue ? '作品を公開しました' : '作品の公開を取り消しました');
                }
            } catch (error) {
                console.error('公開状態の更新に失敗しました:', error);
                button.disabled = false;
                button.innerHTML = `<span>${nextValue ? '🌐' : '↩'}</span><span>${nextValue ? '公開する' : '公開を取り消す'}</span>`;
                if (window.AppShortcuts && typeof window.AppShortcuts.toast === 'function') {
                    window.AppShortcuts.toast(error.message || '公開状態の更新に失敗しました');
                }
            }
        });

        document.getElementById('menu-duplicate-btn').addEventListener('click', duplicateSelectedNovel);

        const exportBtn = document.getElementById('menu-export-btn');
        const exportStatus = document.getElementById('menu-export-status');

        exportBtn.addEventListener('click', () => {
            exportBtn.disabled = true;
            exportBtn.innerHTML = '<span>⏳</span><span>準備中...</span>';
            exportStatus.hidden = true;

            const a = document.createElement('a');
            a.href = `/api/novels/${encodeURIComponent(novel.id)}/export`;
            a.download = '';
            document.body.appendChild(a);
            a.click();
            a.remove();

            exportStatus.hidden = false;
            exportStatus.innerHTML = 'ブラウザのダウンロードを開始しました。';

            setTimeout(() => {
                exportBtn.disabled = false;
                exportBtn.innerHTML = '<span>⬇</span><span>ダウンロード</span>';
            }, 1000);
        });

        document.getElementById('menu-delete-btn').addEventListener('click', moveSelectedNovelToTrash);
    }

    const createCardElement = (novel) => {
        const cfg = parseColorConfig(novel);
        const coverPosY = typeof cfg.coverPosY === 'number'
            ? Math.min(100, Math.max(0, cfg.coverPosY))
            : 50;
        const palette = buildColorPalette(novel);
        const isCustomSort = !sortSelect || sortSelect.value === 'custom';

        const novelCard = document.createElement('div');
        novelCard.className = 'novel-card';
        novelCard.dataset.id = novel.id;
        novelCard.style.setProperty('--card-theme', palette.main);
        novelCard.draggable = isCustomSort;

        const cardImage = document.createElement('div');
        cardImage.className = 'card-image';

        if (novel.cover_image) {
            cardImage.classList.add('has-image');
            const img = document.createElement('img');
            img.src = novel.cover_image;
            img.alt = '表紙';
            img.style.objectPosition = `center ${coverPosY}%`;
            cardImage.appendChild(img);
        } else {
            const noImage = document.createElement('span');
            noImage.className = 'no-image';
            noImage.textContent = 'No Image';
            cardImage.appendChild(noImage);
        }

        if (Number(novel.is_public)) {
            const pubBadge = document.createElement('span');
            pubBadge.className = 'card-public-badge';
            pubBadge.textContent = '公開中';
            cardImage.appendChild(pubBadge);
        }

        const cardContent = document.createElement('div');
        cardContent.className = 'card-content';

        const cardInfo = document.createElement('div');
        cardInfo.className = 'card-info';

        const genreSpan = document.createElement('span');
        genreSpan.className = 'novel-genre';
        genreSpan.textContent = novel.genre || '未設定';
        genreSpan.style.color = palette.genre;
        genreSpan.style.backgroundColor = palette.genreBg;

        const statusSpan = document.createElement('span');
        statusSpan.className = 'novel-status';
        statusSpan.textContent = novel.status || '未執筆';
        statusSpan.style.color = palette.genre;
        statusSpan.style.backgroundColor = palette.genreBg;

        cardInfo.append(genreSpan, statusSpan);

        const cardTitles = document.createElement('div');
        cardTitles.className = 'card-titles';

        const titleDiv = document.createElement('div');
        titleDiv.className = 'novel-title';

        const titleSpan = document.createElement('span');
        titleSpan.textContent = novel.title;
        titleSpan.style.background = palette.titleGradient;
        titleSpan.style.backgroundSize = '200% 200%';
        titleSpan.style.backgroundClip = 'text';
        titleSpan.style.webkitBackgroundClip = 'text';
        titleSpan.style.color = 'transparent';
        titleSpan.style.webkitTextFillColor = 'transparent';

        titleDiv.appendChild(titleSpan);
        cardTitles.appendChild(titleDiv);

        if (novel.subtitle && novel.subtitle.trim()) {
            const subtitleDiv = document.createElement('div');
            subtitleDiv.className = 'novel-subtitle';
            subtitleDiv.textContent = novel.subtitle;
            subtitleDiv.title = novel.subtitle;
            cardTitles.appendChild(subtitleDiv);
        }

        if (window.AppTheme && typeof window.AppTheme.applyTo === 'function') {
            window.AppTheme.applyTo(novel, {
                titleEl: titleSpan,
                fallbackHex: novel.theme_color || '#9D4EDD'
            });
        }

        const authorDiv = document.createElement('div');
        authorDiv.className = 'novel-author';
        authorDiv.textContent = (novel.author && novel.author.trim()) ? novel.author : '著者未設定';

        const novelTags = parseTags(novel.tags);
        if (novelTags.length > 0) {
            const cardTags = document.createElement('div');
            cardTags.className = 'card-tags';

            novelTags.slice(0, 2).forEach(tag => {
                const tagSpan = document.createElement('span');
                tagSpan.className = 'card-tag-chip';
                tagSpan.textContent = `#${tag}`;
                tagSpan.title = `#${tag}`;
                tagSpan.style.color = palette.genre;
                tagSpan.style.backgroundColor = palette.genreBg;
                tagSpan.style.borderColor = 'transparent';
                cardTags.appendChild(tagSpan);
            });

            if (novelTags.length > 2) {
                const moreSpan = document.createElement('span');
                moreSpan.className = 'card-tag-more';
                moreSpan.textContent = '...';
                moreSpan.title = novelTags.slice(2).map(t => `#${t}`).join(' ');
                cardTags.appendChild(moreSpan);
            }

            cardContent.append(cardInfo, cardTitles, cardTags, authorDiv);
        } else {
            cardContent.append(cardInfo, cardTitles, authorDiv);
        }

        novelCard.append(cardImage, cardContent);

        novelCard.addEventListener('click', () => {
            selectedNovelId = novel.id;
            renderSidebarMenu();
        });

        novelCard.addEventListener('dblclick', () => {
            window.location.href = `/home/home.html?id=${novel.id}`;
        });

        novelCard.addEventListener('dragstart', (e) => {
            if (!isCustomSort) {
                e.preventDefault();
                return;
            }
            draggedNovelId = String(novel.id);
            novelCard.classList.add('is-dragging');
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('text/plain', draggedNovelId);
        });

        novelCard.addEventListener('dragend', () => {
            draggedNovelId = null;
            novelCard.classList.remove('is-dragging');
            novelListContainer.querySelectorAll('.novel-card.drag-over').forEach(el => el.classList.remove('drag-over'));
        });

        novelCard.addEventListener('dragover', (e) => {
            if (!draggedNovelId || draggedNovelId === String(novel.id)) return;
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
            novelCard.classList.add('drag-over');
        });

        novelCard.addEventListener('dragleave', () => {
            novelCard.classList.remove('drag-over');
        });

        novelCard.addEventListener('drop', async (e) => {
            e.preventDefault();
            novelCard.classList.remove('drag-over');
            const fromId = draggedNovelId || e.dataTransfer.getData('text/plain');
            const toId = String(novel.id);
            if (!fromId || fromId === toId) return;

            const currentIds = getFilteredAndSortedNovels().map(n => String(n.id));
            const fromIdx = currentIds.indexOf(fromId);
            const toIdx = currentIds.indexOf(toId);
            if (fromIdx === -1 || toIdx === -1) return;

            currentIds.splice(fromIdx, 1);
            currentIds.splice(toIdx, 0, fromId);

            const remaining = novelsList
                .map(n => String(n.id))
                .filter(id => !currentIds.includes(id));

            await saveCustomOrderToDb([...currentIds, ...remaining]);
            selectedNovelId = fromId;
            renderNovelList();
        });

        return novelCard;
    };

    function renderNovelList() {
        novelListContainer.querySelectorAll('.novel-card, .list-empty-state').forEach(el => el.remove());

        const filtered = getFilteredAndSortedNovels();

        if (filtered.length === 0 && getActiveNovels().length > 0) {
            const empty = document.createElement('div');
            empty.className = 'list-empty-state';
            empty.textContent = '条件に一致する作品が見つかりません。';
            novelListContainer.insertBefore(empty, addNovelButton);
        } else {
            filtered.forEach(novel => {
                const novelCard = createCardElement(novel);
                novelListContainer.insertBefore(novelCard, addNovelButton);
            });
        }

        if (filtered.length > 0 && !filtered.some(n => String(n.id) === String(selectedNovelId))) {
            selectedNovelId = filtered[0].id;
        } else if (filtered.length === 0) {
            selectedNovelId = null;
        }

        renderSidebarMenu();
        checkTitleOverflow();
        updateTrashBadge();
    }

    const checkTitleOverflow = () => {
        const titles = document.querySelectorAll('.novel-title');
        titles.forEach(titleElement => {
            const span = titleElement.querySelector('span');
            if (!span) return;

            if (span.scrollWidth > titleElement.clientWidth) {
                titleElement.classList.add('is-overflowing');
            } else {
                titleElement.classList.remove('is-overflowing');
            }
        });
    };

    const loadNovels = async () => {
        try {
            const response = await fetch('/api/novels');
            if (!response.ok) {
                novelsList = [];
                updateTagFilterOptions();
                renderNovelList();
                return;
            }
            const data = await response.json();
            novelsList = Array.isArray(data) ? data : [];
            updateTagFilterOptions();
            renderNovelList();
        } catch (error) {
            console.error('小説データの取得に失敗しました:', error);
        }
    };

    await loadNovels();

    document.addEventListener('app:auth-changed', () => {
        loadNovels();
    });

    window.addEventListener('pageshow', (event) => {
        if (event.persisted) {
            loadNovels();
        }
    });

    if (searchInput) {
        searchInput.addEventListener('input', renderNovelList);
        searchInput.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                e.preventDefault();
                searchInput.blur();
            }
        });
    }
    if (filterStatus) filterStatus.addEventListener('change', renderNovelList);
    if (sortSelect) sortSelect.addEventListener('change', renderNovelList);

    if (tagFilterToggleBtn && tagFilterPanel) {
        tagFilterToggleBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const willOpen = tagFilterPanel.hidden;
            tagFilterPanel.hidden = !willOpen;
            if (willOpen) {
                setManageMsg(renameStatusMsg, '');
                updateTagFilterOptions();
                if (tagSearchInput) {
                    tagSearchInput.focus();
                }
            }
        });
    }

    if (tagSearchInput) {
        tagSearchInput.addEventListener('input', renderTagPickerList);
        tagSearchInput.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                e.preventDefault();
                if (tagFilterPanel) tagFilterPanel.hidden = true;
            }
        });
    }

    document.addEventListener('click', (e) => {
        if (tagFilterPanel && !tagFilterPanel.hidden && tagFilterWrap && !tagFilterWrap.contains(e.target)) {
            tagFilterPanel.hidden = true;
        }
    });

    if (renameExecBtn) {
        renameExecBtn.addEventListener('click', async () => {
            const from = renameFromSelect ? renameFromSelect.value : '';
            const to = renameToInput ? renameToInput.value.replace(/^[#＃]+/, '').trim() : '';

            if (!from || !to) {
                setManageMsg(renameStatusMsg, '変更元と新しいタグ名を入力してください。', true);
                return;
            }

            renameExecBtn.disabled = true;
            try {
                const res = await fetch('/api/tags/rename', {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ from, to })
                });
                const data = await res.json().catch(() => ({}));
                if (!res.ok) throw new Error(data.error || '変更に失敗しました');

                if (selectedFilterTags.includes(from)) {
                    selectedFilterTags = Array.from(new Set(selectedFilterTags.map(t => t === from ? to : t)));
                }
                if (renameToInput) renameToInput.value = '';
                await loadNovels();
                setManageMsg(renameStatusMsg, `${data.updatedCount} 作品の #${from} を #${to} に変更しました。`);
            } catch (err) {
                setManageMsg(renameStatusMsg, `エラー: ${err.message}`, true);
            } finally {
                renameExecBtn.disabled = false;
            }
        });
    }

    if (dataBackupBtn && backupModal) {
        dataBackupBtn.addEventListener('click', () => {
            setManageMsg(backupStatusMsg, '');
            if (tagFilterPanel) tagFilterPanel.hidden = true;
            backupModal.hidden = false;
        });
    }
    if (backupCloseBtn && backupModal) {
        backupCloseBtn.addEventListener('click', () => {
            backupModal.hidden = true;
        });
    }
    if (backupModal) {
        backupModal.addEventListener('click', (e) => {
            if (e.target === backupModal) backupModal.hidden = true;
        });
    }

    if (backupExportBtn) {
        backupExportBtn.addEventListener('click', () => {
            backupExportBtn.disabled = true;
            setManageMsg(backupStatusMsg, '');

            const a = document.createElement('a');
            a.href = '/api/backup';
            a.download = '';
            document.body.appendChild(a);
            a.click();
            a.remove();

            setManageMsg(backupStatusMsg, 'ブラウザのダウンロードを開始しました。');

            setTimeout(() => {
                backupExportBtn.disabled = false;
            }, 1000);
        });
    }

    if (backupImportBtn && backupImportFile) {
        backupImportBtn.addEventListener('click', () => {
            backupImportFile.value = '';
            backupImportFile.click();
        });

        backupImportFile.addEventListener('change', async (e) => {
            const file = e.target.files && e.target.files[0];
            if (!file) return;

            try {
                const text = await file.text();
                const parsed = JSON.parse(text);
                if (!parsed || !Array.isArray(parsed.novels)) {
                    throw new Error('正しいバックアップ JSON ファイルではありません');
                }

                const res = await fetch('/api/backup/import', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(parsed)
                });
                const data = await res.json().catch(() => ({}));
                if (!res.ok) throw new Error(data.error || 'インポートに失敗しました');

                await loadNovels();
                setManageMsg(
                    backupStatusMsg,
                    `作品 ${data.importedNovels} 件・キャラ ${data.importedChars} 人を追加しました。`
                );
            } catch (err) {
                setManageMsg(backupStatusMsg, `エラー: ${err.message}`, true);
            }
        });
    }

    if (trashToggleBtn && trashModal) {
        trashToggleBtn.addEventListener('click', () => {
            renderTrashModal();
            if (tagFilterPanel) tagFilterPanel.hidden = true;
            trashModal.hidden = false;
        });
    }
    if (trashCloseBtn && trashModal) {
        trashCloseBtn.addEventListener('click', () => {
            trashModal.hidden = true;
        });
    }
    if (trashModal) {
        trashModal.addEventListener('click', (e) => {
            if (e.target === trashModal) trashModal.hidden = true;
        });
    }
    if (trashEmptyBtn) {
        trashEmptyBtn.addEventListener('click', emptyTrash);
    }

    addNovelButton.addEventListener('click', createNewNovel);

    document.addEventListener('keydown', (e) => {
        if (backupModal && !backupModal.hidden) {
            if (e.key === 'Escape') {
                e.preventDefault();
                backupModal.hidden = true;
            }
            return;
        }

        if (trashModal && !trashModal.hidden) {
            if (e.key === 'Escape') {
                e.preventDefault();
                trashModal.hidden = true;
            }
            return;
        }

        if (tagFilterPanel && !tagFilterPanel.hidden && e.key === 'Escape') {
            e.preventDefault();
            tagFilterPanel.hidden = true;
            return;
        }

        const helpModal = document.getElementById('app-shortcut-help-modal');
        const qsModal = document.getElementById('app-quick-switch-modal');
        if ((helpModal && helpModal.style.display !== 'none') || (qsModal && qsModal.style.display !== 'none')) {
            return;
        }

        if ((e.ctrlKey || e.metaKey) && e.key === 'F3') {
            if (searchInput) {
                e.preventDefault();
                searchInput.focus();
                searchInput.select();
            }
            return;
        }

        const tag = document.activeElement ? document.activeElement.tagName : '';
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'n') {
            e.preventDefault();
            createNewNovel();
            return;
        }

        const active = getFilteredAndSortedNovels();
        if (active.length === 0) return;
        const currentIndex = active.findIndex(n => String(n.id) === String(selectedNovelId));

        if (e.key === 'Delete' || e.key === 'Backspace') {
            if (selectedNovelId) {
                e.preventDefault();
                moveSelectedNovelToTrash();
            }
            return;
        }

        if (e.key === 'Enter' && selectedNovelId) {
            e.preventDefault();
            if (e.shiftKey) {
                window.location.href = `/viewer/viewer.html?id=${encodeURIComponent(selectedNovelId)}`;
            } else {
                window.location.href = `/home/home.html?id=${encodeURIComponent(selectedNovelId)}`;
            }
            return;
        }

        if (['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp'].includes(e.key)) {
            e.preventDefault();
            let nextIndex = currentIndex === -1 ? 0 : currentIndex;

            if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
                nextIndex = (nextIndex + 1) % active.length;
            } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
                nextIndex = (nextIndex - 1 + active.length) % active.length;
            }

            selectedNovelId = active[nextIndex].id;
            renderSidebarMenu();
        }
    });

    window.addEventListener('resize', checkTitleOverflow);
});