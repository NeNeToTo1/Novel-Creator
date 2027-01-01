document.addEventListener('DOMContentLoaded', async () => {
    if (window.TextFormatting) window.TextFormatting.init();

    const params = new URLSearchParams(window.location.search);
    const novelId = params.get('id');

    const characterListEl = document.getElementById('character-list');
    const addPersonBtn = document.getElementById('add-person-btn');
    const addPrefabBtn = document.getElementById('add-prefab-btn');
    const deleteCharBtn = document.getElementById('delete-character-btn');

    const editAreaTitle = document.getElementById('edit-area-title');
    const editFormBody = document.getElementById('edit-form-body');
    const labelName = document.getElementById('label-name');
    const labelChatName = document.getElementById('label-chat-name');
    const themeColorGroup = document.getElementById('theme-color-group');
    const memoGroup = document.getElementById('memo-group');

    const avatarPreview = document.getElementById('avatar-preview');
    const inputAvatarImage = document.getElementById('input-avatar-image');
    const selectAvatarBtn = document.getElementById('select-avatar-btn');
    const clearAvatarBtn = document.getElementById('clear-avatar-btn');

    const cropModal = document.getElementById('avatar-crop-modal');
    const cropStage = document.getElementById('crop-stage');
    const cropTargetImg = document.getElementById('crop-target-img');
    const cropCircleMask = document.getElementById('crop-circle-mask');
    const cropZoomSlider = document.getElementById('crop-zoom-slider');
    const cropZoomValue = document.getElementById('crop-zoom-value');
    const cropResetBtn = document.getElementById('crop-reset-btn');
    const cropCancelBtn = document.getElementById('crop-cancel-btn');
    const cropCancelX = document.getElementById('crop-cancel-x');
    const cropApplyBtn = document.getElementById('crop-apply-btn');

    const inputName = document.getElementById('input-name');
    const inputChatName = document.getElementById('input-chat-name');
    const inputThemeHue = document.getElementById('input-theme-hue');
    const themeColorSwatch = document.getElementById('theme-color-swatch');
    const inputMemo = document.getElementById('input-memo');
    const sideRadios = document.querySelectorAll('input[name="chat-side"]');

    const personOnlyFields = document.getElementById('person-only-fields');
    const toggleCutin = document.getElementById('toggle-cutin');
    const cutinDetailFields = document.getElementById('cutin-detail-fields');

    const inputTitleTag = document.getElementById('input-title-tag');
    const inputAlias = document.getElementById('input-alias');
    const inputAge = document.getElementById('input-age');
    const inputGender = document.getElementById('input-gender');
    const inputBirthday = document.getElementById('input-birthday');
    const inputBlood = document.getElementById('input-blood');
    const inputHeight = document.getElementById('input-height');
    const inputWeight = document.getElementById('input-weight');

    const addCustomSectionBtn = document.getElementById('add-custom-section-btn');
    const customSectionsListEl = document.getElementById('custom-sections-list');

    const shufflePrefabColorBtn = document.getElementById('shuffle-prefab-color-btn');
    const previewMsgNormal = document.getElementById('preview-msg-normal');
    const previewMsgThought = document.getElementById('preview-msg-thought');
    const previewChatAvatar1 = document.getElementById('preview-chat-avatar');
    const previewChatAvatar2 = document.getElementById('preview-chat-avatar-thk');
    const previewChatName1 = document.getElementById('preview-chat-name');
    const previewChatName2 = document.getElementById('preview-chat-name-2');
    const previewBubbleNormal = document.getElementById('preview-bubble-normal');
    const previewBubbleThought = document.getElementById('preview-bubble-thought');

    const cutinPreviewBlock = document.getElementById('cutin-preview-block');
    const replayCutinBtn = document.getElementById('replay-cutin-btn');
    const cutinCanvas = document.getElementById('cutin-canvas');
    const cutinBgMark = document.getElementById('cutin-bg-mark');
    const cutinAvatarSlot = document.getElementById('cutin-avatar-slot');
    const cutinTitleTag = document.getElementById('cutin-title-tag');
    const cutinName = document.getElementById('cutin-name');
    const cutinAlias = document.getElementById('cutin-alias');
    const cutinProfileGrid = document.getElementById('cutin-profile-grid');
    const cutinCustomSections = document.getElementById('cutin-custom-sections');

    let characters = [];
    let activeCharacterId = null;
    let saveTimer = null;
    let draggedCharId = null;
    let draggedCharType = null;

    let undoStack = [];
    let redoStack = [];
    let pendingHistorySnapshot = null;

    const rawAvatarSources = new Map();
    const cropState = {
        natW: 0,
        natH: 0,
        baseScale: 1,
        zoom: 1,
        offsetX: 0,
        offsetY: 0,
        isDragging: false,
        startX: 0,
        startY: 0
    };

    function notifyToast(text) {
        if (window.AppShortcuts && typeof window.AppShortcuts.toast === 'function') {
            window.AppShortcuts.toast(text);
        }
    }

    function isGlobalModalOpen() {
        const helpModal = document.getElementById('app-shortcut-help-modal');
        if (helpModal && helpModal.style.display !== 'none') return true;
        const qsModal = document.getElementById('app-quick-switch-modal');
        if (qsModal && qsModal.style.display !== 'none') return true;
        return false;
    }

    function pushHistory(snapshotOverride = null) {
        const snap = snapshotOverride || JSON.stringify(characters);
        if (undoStack.length > 0 && undoStack[undoStack.length - 1] === snap) {
            return;
        }
        undoStack.push(snap);
        if (undoStack.length > 40) undoStack.shift();
        redoStack = [];
    }

    function undoCharacter() {
        if (undoStack.length === 0) return false;
        redoStack.push(JSON.stringify(characters));
        const prev = JSON.parse(undoStack.pop());
        characters = prev;
        if (!getActiveCharacter()) {
            const ordered = getOrderedCharacters();
            activeCharacterId = ordered[0] ? ordered[0].id : null;
        }
        pendingHistorySnapshot = null;
        selectCharacter(activeCharacterId, true);
        persistCharacterOrder();
        saveActiveCharacter();
        return true;
    }

    function redoCharacter() {
        if (redoStack.length === 0) return false;
        undoStack.push(JSON.stringify(characters));
        const next = JSON.parse(redoStack.pop());
        characters = next;
        if (!getActiveCharacter()) {
            const ordered = getOrderedCharacters();
            activeCharacterId = ordered[0] ? ordered[0].id : null;
        }
        pendingHistorySnapshot = null;
        selectCharacter(activeCharacterId, true);
        persistCharacterOrder();
        saveActiveCharacter();
        return true;
    }

    if (window.AppUndo && typeof window.AppUndo.setHandlers === 'function') {
        window.AppUndo.setHandlers({
            onUndo: undoCharacter,
            onRedo: redoCharacter
        });
    }

    function getOrderStorageKey() {
        return `novel_char_order_${novelId || 'default'}`;
    }

    function applySavedCharacterOrder(list) {
        try {
            const raw = localStorage.getItem(getOrderStorageKey());
            if (!raw) return list;
            const orderIds = JSON.parse(raw);
            if (!Array.isArray(orderIds) || orderIds.length === 0) return list;

            const orderMap = new Map(orderIds.map((id, idx) => [String(id), idx]));
            return [...list].sort((a, b) => {
                const ia = orderMap.has(String(a.id)) ? orderMap.get(String(a.id)) : Number.MAX_SAFE_INTEGER;
                const ib = orderMap.has(String(b.id)) ? orderMap.get(String(b.id)) : Number.MAX_SAFE_INTEGER;
                return ia - ib;
            });
        } catch (e) {
            return list;
        }
    }

    async function persistCharacterOrder() {
        const orderIds = getOrderedCharacters().map(c => c.id);
        try {
            localStorage.setItem(getOrderStorageKey(), JSON.stringify(orderIds.map(String)));
        } catch (e) {
        }

        if (!novelId) return;
        try {
            await fetch(`/api/novels/${encodeURIComponent(novelId)}/characters/order`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ order: orderIds })
            });
        } catch (e) {
        }
    }

    function hexToRgba(hex, alpha) {
        const clean = (hex || '#818CF8').replace('#', '');
        const r = parseInt(clean.substring(0, 2), 16) || 129;
        const g = parseInt(clean.substring(2, 4), 16) || 140;
        const b = parseInt(clean.substring(4, 6), 16) || 248;
        return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }

    function hueToThemeHex(hue) {
        if (window.AppTheme && typeof window.AppTheme.hslToHex === 'function') {
            return window.AppTheme.hslToHex(Number(hue), 78, 62);
        }
        const h = ((Number(hue) % 360) + 360) % 360;
        const s = 0.78;
        const l = 0.62;
        const a = s * Math.min(l, 1 - l);
        const f = n => {
            const k = (n + h / 30) % 12;
            const c = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
            return Math.round(255 * c).toString(16).padStart(2, '0');
        };
        return `#${f(0)}${f(8)}${f(4)}`;
    }

    function themeHexToHue(hex) {
        if (window.AppTheme && typeof window.AppTheme.hexToHue === 'function') {
            return window.AppTheme.hexToHue(hex);
        }
        return 239;
    }

    function getActiveCharacter() {
        return characters.find(c => String(c.id) === String(activeCharacterId)) || null;
    }

    function getOrderedCharacters() {
        const persons = characters.filter(c => c.type !== 'prefab');
        const prefabs = characters.filter(c => c.type === 'prefab');
        return [...persons, ...prefabs];
    }

    function getShortLabel(name, fallback = '？') {
        const trimmed = (name || '').trim();
        if (!trimmed) return fallback;
        return trimmed.slice(0, 2);
    }

    function clearCharDropIndicators() {
        characterListEl.querySelectorAll('.char-item').forEach(el => {
            el.classList.remove('drop-before', 'drop-after', 'is-dragging');
        });
    }

    document.addEventListener('focusin', (e) => {
        const el = e.target;
        if (el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && el.type === 'text')) {
            pendingHistorySnapshot = JSON.stringify(characters);
            el.select();
        }
    });

    document.addEventListener('focusout', (event) => {
        if (event.relatedTarget && event.relatedTarget.closest?.('#text-format-toolbar')) return;
        pendingHistorySnapshot = null;
    });
    document.addEventListener('text-formatting:beforechange', () => {
        if (!pendingHistorySnapshot) pendingHistorySnapshot = JSON.stringify(characters);
    });

    function getCircleDiameter() {
        return (cropCircleMask && cropCircleMask.offsetWidth) || 260;
    }

    function clampCropOffsets() {
        const circleD = getCircleDiameter();
        const scale = cropState.baseScale * cropState.zoom;
        const scaledW = cropState.natW * scale;
        const scaledH = cropState.natH * scale;
        const maxX = Math.max(0, (scaledW - circleD) / 2);
        const maxY = Math.max(0, (scaledH - circleD) / 2);

        cropState.offsetX = Math.min(maxX, Math.max(-maxX, cropState.offsetX));
        cropState.offsetY = Math.min(maxY, Math.max(-maxY, cropState.offsetY));
    }

    function updateCropTransform() {
        if (!cropTargetImg) return;
        clampCropOffsets();
        const scale = cropState.baseScale * cropState.zoom;
        cropTargetImg.style.width = `${cropState.natW}px`;
        cropTargetImg.style.height = `${cropState.natH}px`;
        cropTargetImg.style.transform = `translate(calc(-50% + ${cropState.offsetX}px), calc(-50% + ${cropState.offsetY}px)) scale(${scale})`;
        if (cropZoomValue) {
            cropZoomValue.textContent = `${Math.round(cropState.zoom * 100)}%`;
        }
    }

    function openAvatarCropModal(imageSrc) {
        if (!imageSrc || !cropModal || !cropTargetImg) return;
        cropTargetImg.onload = () => {
            cropState.natW = cropTargetImg.naturalWidth || 1;
            cropState.natH = cropTargetImg.naturalHeight || 1;

            const circleD = getCircleDiameter();
            cropState.baseScale = Math.max(circleD / cropState.natW, circleD / cropState.natH);
            cropState.zoom = 1;
            cropState.offsetX = 0;
            cropState.offsetY = 0;

            if (cropZoomSlider) cropZoomSlider.value = '1';
            updateCropTransform();
        };
        cropModal.hidden = false;
        cropTargetImg.src = imageSrc;
    }

    function closeAvatarCropModal() {
        if (!cropModal) return;
        cropModal.hidden = true;
        cropState.isDragging = false;
        inputAvatarImage.value = '';
    }

    if (cropZoomSlider) {
        cropZoomSlider.addEventListener('input', () => {
            cropState.zoom = parseFloat(cropZoomSlider.value) || 1;
            updateCropTransform();
        });
    }

    if (cropStage) {
        cropStage.addEventListener('wheel', (e) => {
            e.preventDefault();
            const delta = e.deltaY < 0 ? 0.12 : -0.12;
            const nextZoom = Math.min(4, Math.max(1, cropState.zoom + delta));
            cropState.zoom = Number(nextZoom.toFixed(2));
            if (cropZoomSlider) cropZoomSlider.value = String(cropState.zoom);
            updateCropTransform();
        }, { passive: false });

        cropStage.addEventListener('pointerdown', (e) => {
            cropState.isDragging = true;
            cropState.startX = e.clientX - cropState.offsetX;
            cropState.startY = e.clientY - cropState.offsetY;
            cropStage.setPointerCapture(e.pointerId);
        });

        cropStage.addEventListener('pointermove', (e) => {
            if (!cropState.isDragging) return;
            cropState.offsetX = e.clientX - cropState.startX;
            cropState.offsetY = e.clientY - cropState.startY;
            updateCropTransform();
        });

        const stopCropDrag = (e) => {
            if (!cropState.isDragging) return;
            cropState.isDragging = false;
            if (e && e.pointerId !== undefined && cropStage.hasPointerCapture(e.pointerId)) {
                cropStage.releasePointerCapture(e.pointerId);
            }
        };

        cropStage.addEventListener('pointerup', stopCropDrag);
        cropStage.addEventListener('pointercancel', stopCropDrag);
    }

    if (cropResetBtn) {
        cropResetBtn.addEventListener('click', () => {
            cropState.zoom = 1;
            cropState.offsetX = 0;
            cropState.offsetY = 0;
            if (cropZoomSlider) cropZoomSlider.value = '1';
            updateCropTransform();
        });
    }

    if (cropCancelBtn) cropCancelBtn.addEventListener('click', closeAvatarCropModal);
    if (cropCancelX) cropCancelX.addEventListener('click', closeAvatarCropModal);

    if (cropApplyBtn) {
        cropApplyBtn.addEventListener('click', async () => {
            const char = getActiveCharacter();
            if (!char || !cropTargetImg || !cropTargetImg.complete) return;

            pushHistory();

            const circleD = getCircleDiameter();
            const scale = cropState.baseScale * cropState.zoom;
            const outputSize = 256;

            const canvas = document.createElement('canvas');
            canvas.width = outputSize;
            canvas.height = outputSize;
            const ctx = canvas.getContext('2d');

            const srcSize = circleD / scale;
            const srcCenterX = (cropState.natW / 2) - (cropState.offsetX / scale);
            const srcCenterY = (cropState.natH / 2) - (cropState.offsetY / scale);
            const sx = srcCenterX - (srcSize / 2);
            const sy = srcCenterY - (srcSize / 2);

            ctx.clearRect(0, 0, outputSize, outputSize);
            ctx.save();
            ctx.beginPath();
            ctx.arc(outputSize / 2, outputSize / 2, outputSize / 2, 0, Math.PI * 2);
            ctx.closePath();
            ctx.clip();

            ctx.drawImage(cropTargetImg, sx, sy, srcSize, srcSize, 0, 0, outputSize, outputSize);
            ctx.restore();

            rawAvatarSources.set(String(char.id), cropTargetImg.src);

            const rawCropped = canvas.toDataURL('image/png');
            try {
                char.avatar_image = await window.AppUtils.resizeImage(rawCropped, 256, 256, 0.9);
            } catch (_) {
                char.avatar_image = rawCropped;
            }
            closeAvatarCropModal();
            renderCharacterList();
            updatePreview();
            saveActiveCharacter();
        });
    }

    function renderCharacterList() {
        characterListEl.innerHTML = '';

        const persons = characters.filter(c => c.type !== 'prefab');
        const prefabs = characters.filter(c => c.type === 'prefab');

        const personLabel = document.createElement('div');
        personLabel.className = 'list-group-label';
        personLabel.textContent = '登場人物';
        characterListEl.appendChild(personLabel);

        persons.forEach(char => {
            characterListEl.appendChild(createListItemElement(char));
        });

        const prefabLabel = document.createElement('div');
        prefabLabel.className = 'list-group-label';
        prefabLabel.textContent = 'プレファブ';
        characterListEl.appendChild(prefabLabel);

        prefabs.forEach(char => {
            characterListEl.appendChild(createListItemElement(char));
        });
    }

    function createListItemElement(char) {
        const isPrefab = char.type === 'prefab';
        const charTypeKey = isPrefab ? 'prefab' : 'person';

        const item = document.createElement('div');
        item.className = 'char-item' + (String(char.id) === String(activeCharacterId) ? ' is-active' : '');
        item.dataset.charId = char.id;
        item.draggable = true;

        item.addEventListener('dragstart', (e) => {
            draggedCharId = char.id;
            draggedCharType = charTypeKey;
            item.classList.add('is-dragging');
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('text/plain', String(char.id));
        });

        item.addEventListener('dragover', (e) => {
            e.preventDefault();
            if (!draggedCharId || String(draggedCharId) === String(char.id) || draggedCharType !== charTypeKey) {
                return;
            }
            const rect = item.getBoundingClientRect();
            const isAfter = e.clientY > rect.top + rect.height / 2;
            item.classList.toggle('drop-after', isAfter);
            item.classList.toggle('drop-before', !isAfter);
        });

        item.addEventListener('dragleave', () => {
            item.classList.remove('drop-before', 'drop-after');
        });

        item.addEventListener('drop', (e) => {
            e.preventDefault();
            if (!draggedCharId || String(draggedCharId) === String(char.id) || draggedCharType !== charTypeKey) {
                clearCharDropIndicators();
                return;
            }

            const fromIdx = characters.findIndex(c => String(c.id) === String(draggedCharId));
            let toIdx = characters.findIndex(c => String(c.id) === String(char.id));
            if (fromIdx === -1 || toIdx === -1) {
                clearCharDropIndicators();
                return;
            }

            const rect = item.getBoundingClientRect();
            const isAfter = e.clientY > rect.top + rect.height / 2;
            if (isAfter) toIdx += 1;
            if (fromIdx < toIdx) toIdx -= 1;

            if (fromIdx !== toIdx) {
                pushHistory();
                const [moved] = characters.splice(fromIdx, 1);
                characters.splice(toIdx, 0, moved);
                renderCharacterList();
                persistCharacterOrder();
            } else {
                clearCharDropIndicators();
            }

            draggedCharId = null;
            draggedCharType = null;
        });

        item.addEventListener('dragend', () => {
            draggedCharId = null;
            draggedCharType = null;
            clearCharDropIndicators();
        });

        const dragHandle = document.createElement('span');
        dragHandle.className = 'char-drag-handle';
        dragHandle.textContent = '⋮⋮';

        const avatar = document.createElement('div');
        avatar.className = 'char-item-avatar';
        avatar.style.borderColor = isPrefab
            ? ((window.AppUtils && typeof window.AppUtils.getPrefabColor === 'function')
                ? window.AppUtils.getPrefabColor(char.id, 1, char.theme_color || '#64748B')
                : '#64748b')
            : (char.theme_color || '#818CF8');

        if (char.avatar_image) {
            avatar.style.backgroundImage = `url("${char.avatar_image}")`;
            avatar.textContent = '';
        } else {
            avatar.style.backgroundImage = 'none';
            avatar.textContent = getShortLabel(char.chat_name || char.name, isPrefab ? 'モブ' : '人');
        }

        const info = document.createElement('div');
        info.className = 'char-item-info';

        const titleRow = document.createElement('div');
        titleRow.className = 'char-item-title-row';

        const nameSpan = document.createElement('span');
        nameSpan.className = 'char-item-name';
        nameSpan.textContent = char.name || (isPrefab ? 'モブ' : '名称未設定');
        titleRow.appendChild(nameSpan);

        if (isPrefab) {
            const badge = document.createElement('span');
            badge.className = 'prefab-badge';
            badge.textContent = 'PREFAB';
            titleRow.appendChild(badge);
        }

        const subSpan = document.createElement('span');
        subSpan.className = 'char-item-sub';
        const sideText = char.chat_side === 'right' ? '右' : '左';
        subSpan.textContent = isPrefab
            ? `${sideText} / 自動色`
            : `${sideText} / ${char.has_cutin ? 'カットイン' : 'チャット'}`;

        info.append(titleRow, subSpan);
        item.append(dragHandle, avatar, info);

        item.addEventListener('click', () => {
            selectCharacter(char.id);
        });

        return item;
    }

    function renderAvatarSlot(el, imageSrc, fallbackText, fitFallback = false) {
        if (imageSrc) {
            el.style.backgroundImage = `url("${imageSrc}")`;
            el.textContent = '';
        } else {
            el.style.backgroundImage = 'none';
            if (fitFallback && window.TextFormatting) {
                window.TextFormatting.fitLabel(el, fallbackText);
            } else {
                el.textContent = fallbackText;
            }
        }
    }

    function renderCustomSectionsEditor(sections) {
        customSectionsListEl.innerHTML = '';

        sections.forEach((sec, secIdx) => {
            const card = document.createElement('div');
            card.className = 'custom-section-card';

            const top = document.createElement('div');
            top.className = 'custom-section-top';

            const titleInput = document.createElement('input');
            titleInput.type = 'text';
            titleInput.dataset.richText = 'true';
            titleInput.className = 'section-title-input';
            titleInput.value = sec.title || '';
            titleInput.placeholder = '見出し';
            titleInput.addEventListener('input', () => {
                if (pendingHistorySnapshot) {
                    pushHistory(pendingHistorySnapshot);
                    pendingHistorySnapshot = null;
                }
                sec.title = titleInput.value;
                updatePreview();
                scheduleAutoSave();
            });

            const removeSecBtn = document.createElement('button');
            removeSecBtn.type = 'button';
            removeSecBtn.className = 'icon-remove-btn';
            removeSecBtn.textContent = '✕';
            removeSecBtn.addEventListener('click', () => {
                pushHistory();
                sections.splice(secIdx, 1);
                renderCustomSectionsEditor(sections);
                updatePreview();
                scheduleAutoSave();
            });

            top.append(titleInput, removeSecBtn);

            const itemsList = document.createElement('div');
            itemsList.className = 'custom-items-list';

            (sec.items || []).forEach((item, itemIdx) => {
                const row = document.createElement('div');
                row.className = 'custom-item-row';

                const itemNameInput = document.createElement('input');
                itemNameInput.type = 'text';
                itemNameInput.dataset.richText = 'true';
                itemNameInput.className = 'item-name-input';
                itemNameInput.value = item.name || '';
                itemNameInput.placeholder = '項目名';
                itemNameInput.addEventListener('input', () => {
                    if (pendingHistorySnapshot) {
                        pushHistory(pendingHistorySnapshot);
                        pendingHistorySnapshot = null;
                    }
                    item.name = itemNameInput.value;
                    updatePreview();
                    scheduleAutoSave();
                });

                const removeItemBtn = document.createElement('button');
                removeItemBtn.type = 'button';
                removeItemBtn.className = 'icon-remove-btn small';
                removeItemBtn.textContent = '✕';
                removeItemBtn.addEventListener('click', () => {
                    pushHistory();
                    sec.items.splice(itemIdx, 1);
                    renderCustomSectionsEditor(sections);
                    updatePreview();
                    scheduleAutoSave();
                });

                const descInput = document.createElement('textarea');
                descInput.dataset.richText = 'true';
                descInput.className = 'item-desc-input';
                descInput.rows = 2;
                descInput.value = item.desc || '';
                descInput.placeholder = '説明';
                descInput.addEventListener('input', () => {
                    if (pendingHistorySnapshot) {
                        pushHistory(pendingHistorySnapshot);
                        pendingHistorySnapshot = null;
                    }
                    item.desc = descInput.value;
                    updatePreview();
                    scheduleAutoSave();
                });

                row.append(itemNameInput, removeItemBtn, descInput);
                itemsList.appendChild(row);
            });

            const addItemBtn = document.createElement('button');
            addItemBtn.type = 'button';
            addItemBtn.className = 'sub-btn add-item-btn';
            addItemBtn.textContent = '＋ 項目追加';
            addItemBtn.addEventListener('click', () => {
                pushHistory();
                sec.items = sec.items || [];
                sec.items.push({ name: '新規項目', desc: '' });
                renderCustomSectionsEditor(sections);
                updatePreview();
                scheduleAutoSave();
            });

            card.append(top, itemsList, addItemBtn);
            customSectionsListEl.appendChild(card);
        });
    }

    function selectCharacter(id, preserveHistory = false) {
        activeCharacterId = id;
        const char = getActiveCharacter();
        renderCharacterList();

        const activeItemEl = characterListEl.querySelector(`.char-item[data-char-id="${id}"]`);
        if (activeItemEl) {
            activeItemEl.scrollIntoView({ block: 'nearest' });
        }

        if (!char) {
            editFormBody.style.visibility = 'hidden';
            return;
        }
        editFormBody.style.visibility = 'visible';

        const isPrefab = char.type === 'prefab';

        editAreaTitle.textContent = isPrefab ? 'プレファブ設定' : '人物設定';
        labelName.textContent = isPrefab ? 'プレファブ名' : '名前';
        labelChatName.textContent = '表示名';

        themeColorGroup.hidden = false;
        memoGroup.hidden = !isPrefab;
        shufflePrefabColorBtn.hidden = true;
        personOnlyFields.hidden = isPrefab;

        inputName.value = char.name || '';
        inputChatName.value = char.chat_name || '';
        const currentHex = char.theme_color || '#818CF8';
        if (inputThemeHue) inputThemeHue.value = String(themeHexToHue(currentHex));
        if (themeColorSwatch) {
            themeColorSwatch.style.backgroundColor = currentHex;
            themeColorSwatch.style.boxShadow = `0 0 8px ${hexToRgba(currentHex, 0.6)}`;
        }
        inputMemo.value = char.memo || '';

        sideRadios.forEach(radio => {
            radio.checked = radio.value === (char.chat_side || 'left');
        });

        toggleCutin.checked = Boolean(char.has_cutin);
        cutinDetailFields.style.display = char.has_cutin ? 'flex' : 'none';

        inputTitleTag.value = char.title_tag || '';
        inputAlias.value = char.alias || '';
        inputAge.value = char.age || '';
        inputGender.value = char.gender || '';
        inputBirthday.value = char.birthday || '';
        inputBlood.value = char.blood || '';
        inputHeight.value = char.height || '';
        inputWeight.value = char.weight || '';

        char.custom_sections = Array.isArray(char.custom_sections) ? char.custom_sections : [];
        renderCustomSectionsEditor(char.custom_sections);

        if (!preserveHistory) {
            pendingHistorySnapshot = null;
        }

        updatePreview();
    }

    function updatePreview() {
        const char = getActiveCharacter();
        if (!char) return;

        const isPrefab = char.type === 'prefab';
        const side = char.chat_side || 'left';
        const baseName = (char.chat_name || char.name || (isPrefab ? 'モブ' : '主人公')).trim();
        const shortText = getShortLabel(baseName, isPrefab ? 'モブ' : '主');

        renderAvatarSlot(avatarPreview, char.avatar_image, shortText);
        avatarPreview.classList.toggle('has-image', Boolean(char.avatar_image));
        avatarPreview.style.borderStyle = char.avatar_image ? 'solid' : 'dashed';
        avatarPreview.style.borderColor = isPrefab ? '#64748b' : (char.theme_color || '#818CF8');

        previewMsgNormal.className = `preview-msg-row ${side}`;
        previewMsgThought.className = `preview-msg-row ${side}`;

        if (isPrefab) {
            const baseHex = char.theme_color || '#64748B';
            const getColor = (num) => (window.AppUtils && typeof window.AppUtils.getPrefabColor === 'function')
                ? window.AppUtils.getPrefabColor(char.id, num, baseHex)
                : baseHex;

            const color1 = getColor(1);
            const color2 = getColor(2);

            previewChatName1.textContent = `${baseName}1`;
            previewChatName2.textContent = `${baseName}2`;
            previewChatName2.hidden = false;

            renderAvatarSlot(previewChatAvatar1, char.avatar_image, `${shortText}1`);
            renderAvatarSlot(previewChatAvatar2, char.avatar_image, `${shortText}2`);
            previewChatAvatar1.style.border = `1.5px solid ${color1}`;
            previewChatAvatar2.style.border = `1.5px solid ${color2}`;

            previewBubbleNormal.style.backgroundColor = hexToRgba(color1, 0.42);
            previewBubbleNormal.style.border = `1px solid ${hexToRgba(color1, 0.85)}`;
            previewBubbleNormal.style.color = '#ffffff';
            previewBubbleNormal.style.fontStyle = 'normal';
            previewBubbleNormal.textContent = `${baseName}1のセリフ`;

            previewBubbleThought.style.backgroundColor = hexToRgba(color2, 0.42);
            previewBubbleThought.style.border = `1px solid ${hexToRgba(color2, 0.85)}`;
            previewBubbleThought.style.color = '#ffffff';
            previewBubbleThought.style.fontStyle = 'normal';
            previewBubbleThought.textContent = `${baseName}2のセリフ`;

            cutinPreviewBlock.hidden = true;
            return;
        }

        const color = char.theme_color || '#818CF8';
        previewChatName1.textContent = baseName;
        previewChatName2.hidden = true;

        renderAvatarSlot(previewChatAvatar1, char.avatar_image, shortText);
        renderAvatarSlot(previewChatAvatar2, char.avatar_image, shortText);
        previewChatAvatar1.style.border = `1.5px solid ${color}`;
        previewChatAvatar2.style.border = `1.5px solid ${color}`;

        previewBubbleNormal.style.backgroundColor = hexToRgba(color, 0.42);
        previewBubbleNormal.style.border = `1px solid ${hexToRgba(color, 0.85)}`;
        previewBubbleNormal.style.color = '#ffffff';
        previewBubbleNormal.style.fontStyle = 'normal';
        previewBubbleNormal.textContent = '通常のセリフ';

        previewBubbleThought.style.backgroundColor = hexToRgba(color, 0.16);
        previewBubbleThought.style.border = `1px dashed ${hexToRgba(color, 0.45)}`;
        previewBubbleThought.style.color = '#cbd5e1';
        previewBubbleThought.style.fontStyle = 'italic';
        previewBubbleThought.textContent = '（心の声）';

        cutinPreviewBlock.hidden = !char.has_cutin;
        if (!char.has_cutin) return;

        cutinCanvas.style.setProperty('--char-theme-color', color);
        cutinBgMark.style.borderColor = hexToRgba(color, 0.22);
        renderAvatarSlot(cutinAvatarSlot, char.avatar_image, baseName, true);
        cutinAvatarSlot.style.borderColor = color;
        cutinAvatarSlot.style.boxShadow = `0 0 22px ${hexToRgba(color, 0.55)}`;

        cutinTitleTag.innerHTML = formatRubyText(char.title_tag || '肩書き');
        cutinTitleTag.style.borderLeftColor = color;
        cutinName.textContent = char.name || '名前未定';
        cutinAlias.innerHTML = formatRubyText(char.alias || '役割');
        cutinAlias.style.color = color;

        const profileItems = [
            ['年齢', char.age],
            ['性別', char.gender],
            ['誕生日', char.birthday],
            ['血液型', char.blood],
            ['身長', char.height],
            ['体重', char.weight]
        ];
        cutinProfileGrid.innerHTML = profileItems
            .map(([label, val]) => `<div>${label}: <span>${(val || '').trim() || '-'}</span></div>`)
            .join('');

        cutinCustomSections.innerHTML = '';
        (char.custom_sections || []).forEach(sec => {
            const secTitle = document.createElement('div');
            secTitle.className = 'skills-section-title';
            secTitle.innerHTML = `<span style="color:${color};">✦</span> ${formatRubyText(sec.title || '項目')}`;
            cutinCustomSections.appendChild(secTitle);

            (sec.items || []).forEach(item => {
                const itemBox = document.createElement('div');
                itemBox.className = 'skill-item';
                itemBox.style.borderLeftColor = hexToRgba(color, 0.6);

                const nameDiv = document.createElement('div');
                nameDiv.className = 'skill-name';
                nameDiv.innerHTML = `・${formatRubyText(item.name || '項目')}`;

                const descDiv = document.createElement('div');
                descDiv.innerHTML = formatRubyText(item.desc || '');

                itemBox.append(nameDiv, descDiv);
                cutinCustomSections.appendChild(itemBox);
            });
        });
    }

    function escapeHtml(str) {
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function formatRubyText(str) {
        if (window.TextFormatting) return window.TextFormatting.formatText(str);
        return escapeHtml(str).replace(/[｜|]([^｜|《》\n]+)《([^《》\n]+)》/g, '<ruby>$1<rt>$2</rt></ruby>');
    }

    async function saveActiveCharacter() {
        clearTimeout(saveTimer);
        const char = getActiveCharacter();
        if (!char || !char.id) return;

        try {
            const res = await fetch(`/api/characters/${encodeURIComponent(char.id)}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(char)
            });
            if (!res.ok) throw new Error('保存失敗');
        } catch (err) {
            console.error(err);
        }
    }

    function scheduleAutoSave() {
        clearTimeout(saveTimer);
        saveTimer = setTimeout(saveActiveCharacter, 500);
    }

    document.addEventListener('app:save', saveActiveCharacter);

    function bindField(el, key, syncChatName = false) {
        const affectsList = key === 'name' || key === 'chat_name' || key === 'theme_color';
        el.addEventListener('input', () => {
            const char = getActiveCharacter();
            if (!char) return;
            if (pendingHistorySnapshot) {
                pushHistory(pendingHistorySnapshot);
                pendingHistorySnapshot = null;
            }
            const prevName = char.name;
            char[key] = el.value;
            if (syncChatName && (!char.chat_name || char.chat_name === prevName)) {
                char.chat_name = el.value;
                inputChatName.value = el.value;
            }
            if (affectsList) {
                renderCharacterList();
            }
            updatePreview();
            scheduleAutoSave();
        });
    }

    bindField(inputName, 'name', true);
    bindField(inputChatName, 'chat_name');
    if (inputThemeHue) {
        inputThemeHue.addEventListener('pointerdown', () => {
            pendingHistorySnapshot = JSON.stringify(characters);
        });
        inputThemeHue.addEventListener('input', () => {
            const char = getActiveCharacter();
            if (!char) return;
            if (pendingHistorySnapshot) {
                pushHistory(pendingHistorySnapshot);
                pendingHistorySnapshot = null;
            }
            const nextHex = hueToThemeHex(inputThemeHue.value);
            char.theme_color = nextHex;
            if (themeColorSwatch) {
                themeColorSwatch.style.backgroundColor = nextHex;
                themeColorSwatch.style.boxShadow = `0 0 8px ${hexToRgba(nextHex, 0.6)}`;
            }
            renderCharacterList();
            updatePreview();
            scheduleAutoSave();
        });
    }
    bindField(inputMemo, 'memo');
    bindField(inputTitleTag, 'title_tag');
    bindField(inputAlias, 'alias');
    bindField(inputAge, 'age');
    bindField(inputGender, 'gender');
    bindField(inputBirthday, 'birthday');
    bindField(inputBlood, 'blood');
    bindField(inputHeight, 'height');
    bindField(inputWeight, 'weight');

    sideRadios.forEach(radio => {
        radio.addEventListener('change', () => {
            const char = getActiveCharacter();
            if (!char || !radio.checked) return;
            pushHistory();
            char.chat_side = radio.value;
            renderCharacterList();
            updatePreview();
            saveActiveCharacter();
        });
    });

    toggleCutin.addEventListener('change', () => {
        const char = getActiveCharacter();
        if (!char) return;
        pushHistory();
        char.has_cutin = toggleCutin.checked;
        cutinDetailFields.style.display = char.has_cutin ? 'flex' : 'none';
        renderCharacterList();
        updatePreview();
        saveActiveCharacter();
    });

    selectAvatarBtn.addEventListener('click', () => {
        inputAvatarImage.click();
    });

    inputAvatarImage.addEventListener('change', async (e) => {
        const file = e.target.files[0];
        const char = getActiveCharacter();
        if (!file || !char) return;

        try {
            const resized = await window.AppUtils.resizeImage(file, 1024, 1024, 0.9);
            openAvatarCropModal(resized);
        } catch (err) {
            console.error('画像の読み込みエラー:', err);
            notifyToast('画像の読み込みに失敗しました');
        } finally {
            inputAvatarImage.value = '';
        }
    });

    function reopenAvatarCrop() {
        const char = getActiveCharacter();
        if (!char || !char.avatar_image) return;
        const source = rawAvatarSources.get(String(char.id)) || char.avatar_image;
        openAvatarCropModal(source);
    }

    avatarPreview.addEventListener('click', reopenAvatarCrop);

    clearAvatarBtn.addEventListener('click', () => {
        const char = getActiveCharacter();
        if (!char || !char.avatar_image) return;
        pushHistory();
        char.avatar_image = '';
        rawAvatarSources.delete(String(char.id));
        inputAvatarImage.value = '';
        renderCharacterList();
        updatePreview();
        saveActiveCharacter();
        notifyToast('画像解除');
    });

    function addCustomSectionToActive() {
        const char = getActiveCharacter();
        if (!char || char.type === 'prefab') return false;
        pushHistory();
        char.custom_sections = char.custom_sections || [];
        char.custom_sections.push({
            title: '設定',
            items: [{ name: '項目', desc: '' }]
        });
        renderCustomSectionsEditor(char.custom_sections);
        updatePreview();
        scheduleAutoSave();
        return true;
    }

    addCustomSectionBtn.addEventListener('click', addCustomSectionToActive);

    function replayCutinAnimation() {
        const char = getActiveCharacter();
        if (!char || !char.has_cutin) return false;
        cutinCanvas.style.opacity = '0';
        cutinCanvas.style.transform = 'scale(0.96)';
        cutinCanvas.style.transition = 'none';
        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                cutinCanvas.style.transition = 'opacity 0.45s ease, transform 0.45s ease';
                cutinCanvas.style.opacity = '1';
                cutinCanvas.style.transform = 'scale(1)';
            });
        });
        return true;
    }

    replayCutinBtn.addEventListener('click', replayCutinAnimation);

    async function createCharacter(type) {
        if (!novelId) return;
        const isPrefab = type === 'prefab';
        const payload = isPrefab
            ? {
                type: 'prefab',
                name: 'モブ',
                chat_name: 'モブ',
                chat_side: 'left',
                theme_color: '#64748B',
                memo: ''
            }
            : {
                type: 'person',
                name: '新規人物',
                chat_name: '新規人物',
                chat_side: 'left',
                theme_color: '#818CF8',
                has_cutin: true,
                title_tag: '肩書き',
                alias: '役割',
                custom_sections: [
                    { title: '設定', items: [{ name: '性格', desc: '' }] }
                ]
            };

        try {
            const res = await fetch(`/api/novels/${encodeURIComponent(novelId)}/characters`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            if (!res.ok) throw new Error('作成失敗');
            const created = await res.json();
            characters.push(created);
            persistCharacterOrder();
            selectCharacter(created.id);
            notifyToast(isPrefab ? 'プレファブ追加' : '人物追加');
        } catch (err) {
            console.error(err);
        }
    }

    async function duplicateActiveCharacter() {
        const char = getActiveCharacter();
        if (!char || !novelId) return;
        const payload = JSON.parse(JSON.stringify(char));
        delete payload.id;
        payload.name = `${char.name || 'キャラ'} (コピー)`;
        if (payload.chat_name) {
            payload.chat_name = `${char.chat_name} (コピー)`;
        }

        try {
            const res = await fetch(`/api/novels/${encodeURIComponent(novelId)}/characters`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            if (!res.ok) throw new Error('複製失敗');
            const created = await res.json();
            const curIdx = characters.findIndex(c => String(c.id) === String(char.id));
            if (curIdx >= 0) {
                characters.splice(curIdx + 1, 0, created);
            } else {
                characters.push(created);
            }
            persistCharacterOrder();
            selectCharacter(created.id);
            notifyToast('複製完了');
        } catch (err) {
            console.error(err);
        }
    }

    function selectAdjacentCharacter(delta) {
        const ordered = getOrderedCharacters();
        if (ordered.length === 0) return false;
        let idx = ordered.findIndex(c => String(c.id) === String(activeCharacterId));
        if (idx < 0) {
            idx = delta > 0 ? 0 : ordered.length - 1;
        } else {
            idx = (idx + delta + ordered.length) % ordered.length;
        }
        selectCharacter(ordered[idx].id);
        return true;
    }

    function moveActiveCharacterOrder(delta) {
        const char = getActiveCharacter();
        if (!char) return false;
        const isPrefab = char.type === 'prefab';
        const sameGroup = characters.filter(c => (c.type === 'prefab') === isPrefab);
        const groupIdx = sameGroup.findIndex(c => String(c.id) === String(char.id));
        const nextGroupIdx = groupIdx + delta;
        if (groupIdx < 0 || nextGroupIdx < 0 || nextGroupIdx >= sameGroup.length) return false;

        const targetChar = sameGroup[nextGroupIdx];
        const idxA = characters.findIndex(c => String(c.id) === String(char.id));
        const idxB = characters.findIndex(c => String(c.id) === String(targetChar.id));
        if (idxA < 0 || idxB < 0) return false;

        pushHistory();
        [characters[idxA], characters[idxB]] = [characters[idxB], characters[idxA]];
        renderCharacterList();
        persistCharacterOrder();
        notifyToast(delta < 0 ? '上へ移動' : '下へ移動');
        return true;
    }

    addPersonBtn.addEventListener('click', () => createCharacter('person'));
    addPrefabBtn.addEventListener('click', () => createCharacter('prefab'));

    async function deleteActiveCharacter() {
        const target = getActiveCharacter();
        if (!target) return;
        if (!confirm(`「${target.name || 'このデータ'}」を削除しますか？`)) return;

        const orderedBefore = getOrderedCharacters();
        const targetIdx = orderedBefore.findIndex(c => String(c.id) === String(target.id));

        try {
            const res = await fetch(`/api/characters/${encodeURIComponent(target.id)}`, { method: 'DELETE' });
            if (!res.ok) throw new Error('削除失敗');
            characters = characters.filter(c => String(c.id) !== String(target.id));
            persistCharacterOrder();

            const nextOrdered = getOrderedCharacters();
            const next = nextOrdered[targetIdx] || nextOrdered[targetIdx - 1] || nextOrdered[0] || null;
            selectCharacter(next ? next.id : null);
            notifyToast('削除しました');
        } catch (err) {
            console.error(err);
        }
    }

    deleteCharBtn.addEventListener('click', deleteActiveCharacter);

    window.addEventListener('keydown', (e) => {
        if (e.isComposing || isGlobalModalOpen()) return;

        if (cropModal && !cropModal.hidden) {
            if (e.key === 'Escape') {
                e.preventDefault();
                closeAvatarCropModal();
            }
            return;
        }

        const isMod = e.ctrlKey || e.metaKey;
        const key = e.key.toLowerCase();
        const activeTag = document.activeElement ? document.activeElement.tagName : '';
        const isTyping = activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT';

        if (isMod && e.altKey && !e.shiftKey) {
            if (key === 'n') {
                e.preventDefault();
                createCharacter('person');
                return;
            }
            if (key === 'p') {
                e.preventDefault();
                createCharacter('prefab');
                return;
            }
        }

        if (isMod && !e.altKey && !e.shiftKey) {
            if (key === 'd' && !isTyping) {
                e.preventDefault();
                duplicateActiveCharacter();
                return;
            }
        }

        if (isMod && e.shiftKey && !e.altKey) {
            if (e.key === 'ArrowUp') {
                if (moveActiveCharacterOrder(-1)) {
                    e.preventDefault();
                }
                return;
            }
            if (e.key === 'ArrowDown') {
                if (moveActiveCharacterOrder(1)) {
                    e.preventDefault();
                }
                return;
            }
            if (key === 'l') {
                const char = getActiveCharacter();
                if (char) {
                    e.preventDefault();
                    pushHistory();
                    const nextSide = char.chat_side === 'right' ? 'left' : 'right';
                    char.chat_side = nextSide;
                    sideRadios.forEach(r => { r.checked = r.value === nextSide; });
                    renderCharacterList();
                    updatePreview();
                    saveActiveCharacter();
                    notifyToast(nextSide === 'right' ? '位置：右' : '位置：左');
                }
                return;
            }
            if (key === 'c') {
                const char = getActiveCharacter();
                if (char && char.type !== 'prefab') {
                    e.preventDefault();
                    toggleCutin.checked = !toggleCutin.checked;
                    toggleCutin.dispatchEvent(new Event('change'));
                    notifyToast(`カットイン：${toggleCutin.checked ? 'ON' : 'OFF'}`);
                }
                return;
            }
            if (key === 'r') {
                const char = getActiveCharacter();
                if (char) {
                    e.preventDefault();
                    if (char.type !== 'prefab' && replayCutinAnimation()) {
                        notifyToast('カットイン再生');
                    }
                }
                return;
            }
            if (key === 'i') {
                const char = getActiveCharacter();
                if (char) {
                    e.preventDefault();
                    inputAvatarImage.click();
                }
                return;
            }
            if (key === 'e') {
                const char = getActiveCharacter();
                if (char && char.avatar_image) {
                    e.preventDefault();
                    reopenAvatarCrop();
                }
                return;
            }
            if (e.key === 'Backspace') {
                const char = getActiveCharacter();
                if (char && char.avatar_image) {
                    e.preventDefault();
                    clearAvatarBtn.click();
                }
                return;
            }
            if (key === 'a') {
                if (addCustomSectionToActive()) {
                    e.preventDefault();
                    notifyToast('グループ追加');
                }
                return;
            }
        }

        if (e.altKey && !isMod && !e.shiftKey) {
            if (e.key === 'ArrowUp') {
                if (selectAdjacentCharacter(-1)) {
                    e.preventDefault();
                }
                return;
            }
            if (e.key === 'ArrowDown') {
                if (selectAdjacentCharacter(1)) {
                    e.preventDefault();
                }
                return;
            }
        }

        if (!isMod && !e.altKey && !isTyping) {
            if (e.key === 'ArrowUp') {
                if (selectAdjacentCharacter(-1)) {
                    e.preventDefault();
                }
                return;
            }
            if (e.key === 'ArrowDown') {
                if (selectAdjacentCharacter(1)) {
                    e.preventDefault();
                }
                return;
            }
            if (e.key === 'Delete') {
                e.preventDefault();
                deleteActiveCharacter();
            }
        }
    }, true);

    if (novelId) {
        try {
            const res = await fetch(`/api/novels/${encodeURIComponent(novelId)}/characters`);
            if (res.ok) {
                const fetched = await res.json();
                characters = applySavedCharacterOrder(fetched);
                if (characters.length === 0) {
                    const defaultRes = await fetch(`/api/novels/${encodeURIComponent(novelId)}/characters`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            type: 'person',
                            name: '主人公',
                            chat_name: '主人公',
                            chat_side: 'right',
                            theme_color: '#818CF8',
                            has_cutin: true,
                            title_tag: '肩書き',
                            alias: '主人公',
                            custom_sections: [
                                { title: '設定', items: [{ name: '性格', desc: '' }] }
                            ]
                        })
                    });
                    if (defaultRes.ok) {
                        const firstChar = await defaultRes.json();
                        characters.push(firstChar);
                        persistCharacterOrder();
                    }
                }
                selectCharacter(characters[0] ? characters[0].id : null);
            }
        } catch (err) {
            console.error(err);
        }
    } else {
        editFormBody.style.visibility = 'hidden';
    }
});