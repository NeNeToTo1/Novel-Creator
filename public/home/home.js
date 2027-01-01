document.addEventListener('DOMContentLoaded', async () => {
    const params = new URLSearchParams(window.location.search);
    const novelId = params.get('id');

    if (!novelId) {
        alert('作品が選択されていません。一覧画面に戻ります。');
        window.location.href = '/';
        return;
    }

    const thumbnailPreview = document.getElementById('thumbnail-preview');
    const inputCoverImage = document.getElementById('input-cover-image');
    const selectImageBtn = document.getElementById('select-image-btn');
    const clearImageBtn = document.getElementById('clear-image-btn');

    const cropModal = document.getElementById('cover-crop-modal');
    const cropStage = document.getElementById('cover-crop-stage');
    const cropTargetImg = document.getElementById('cover-crop-target-img');
    const cropMask = document.getElementById('cover-crop-mask');
    const cropMainGuide = document.querySelector('.crop-main-guide');
    const cropZoomSlider = document.getElementById('cover-crop-zoom-slider');
    const cropZoomValue = document.getElementById('cover-crop-zoom-value');
    const cropResetBtn = document.getElementById('cover-crop-reset-btn');
    const cropCancelBtn = document.getElementById('cover-crop-cancel-btn');
    const cropCancelX = document.getElementById('cover-crop-cancel-x');
    const cropApplyBtn = document.getElementById('cover-crop-apply-btn');

    const inputTitle = document.getElementById('input-title');
    const inputSubtitle = document.getElementById('input-subtitle');
    const inputAuthor = document.getElementById('input-author');
    const inputGenre = document.getElementById('input-genre');
    const inputHueShift = document.getElementById('input-hue-shift');
    const themeColorDot = document.getElementById('theme-color-dot');
    const inputStatus = document.getElementById('input-status');
    const publicStatus = document.getElementById('public-status');

    const inputTags = document.getElementById('input-tags');
    const tagInputBox = document.getElementById('tag-input-box');
    const tagChipList = document.getElementById('tag-chip-list');
    const inputTagsEntry = document.getElementById('input-tags-entry');
    const tagSuggestList = document.getElementById('tag-suggest-list');
    const tagPresetsRow = document.getElementById('tag-presets-row');
    const tagCountHint = document.getElementById('tag-count-hint');
    const inputSynopsis = document.getElementById('input-synopsis');
    const synopsisRichPreview = document.getElementById('synopsis-rich-preview');
    if (window.TextFormatting) window.TextFormatting.init();

    const inputTitleFlow = document.getElementById('input-title-flow');
    const inputTitleShine = document.getElementById('input-title-shine');
    const inputBtnFlow = document.getElementById('input-btn-flow');
    const inputBtnShine = document.getElementById('input-btn-shine');

    const coverCanvas = document.getElementById('cover-canvas');
    const previewGenre = document.getElementById('preview-genre');
    const previewTitle = document.getElementById('preview-title');
    const previewSubtitle = document.getElementById('preview-subtitle');
    const previewAuthor = document.getElementById('preview-author');
    const readStoryBtn = document.getElementById('read-story-btn');

    const chapterAccordion = document.getElementById('chapter-accordion');
    const characterAccordion = document.getElementById('character-accordion');

    const statTotalChars = document.getElementById('stat-total-chars');
    const statTotalLines = document.getElementById('stat-total-lines');
    const statTotalChapters = document.getElementById('stat-total-chapters');
    const statTotalCharsCount = document.getElementById('stat-total-chars-count');
    const chapterStatsList = document.getElementById('chapter-stats-list');
    const characterAvatarStack = document.getElementById('character-avatar-stack');
    const overviewCharacterList = document.getElementById('overview-character-list');

    const PRESET_TAGS = ['異世界', '恋愛', 'ファンタジー', 'バトル', '学園', '日常', 'ミステリー', 'SF', 'ホラー'];
    const MAX_TAGS = 10;
    const MAX_TAG_LENGTH = 15;

    let currentTags = [];
    let allKnownTags = [];
    let suggestFocusIdx = -1;
    let isPublic = 0;
    let currentCoverImage = '';
    let rawCoverSource = '';
    let currentCoverPosY = 50;
    let saveTimer = null;
    let undoStack = [];
    let redoStack = [];
    let lastCommittedState = null;

    const GUIDE_HEIGHT_RATIO = 0.70;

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

    const guideState = {
        posY: 50,
        isDragging: false,
        startY: 0,
        startTopPx: 0
    };

    function notifyToast(text) {
        if (window.AppShortcuts && typeof window.AppShortcuts.toast === 'function') {
            window.AppShortcuts.toast(text);
        }
    }

    function renderPublicStatus() {
        if (!publicStatus) return;
        const pub = Boolean(Number(isPublic));
        publicStatus.classList.toggle('is-public', pub);
        publicStatus.textContent = pub ? '公開中' : '非公開';
    }

    function normalizeTag(raw) {
        return String(raw || '')
            .replace(/^[#＃]+/, '')
            .trim()
            .slice(0, MAX_TAG_LENGTH);
    }

    function parseTagString(str) {
        if (!str || typeof str !== 'string') return [];
        const list = [];
        str.split(/[,、\s #＃]+/).forEach(part => {
            const t = normalizeTag(part);
            if (t && !list.includes(t) && list.length < MAX_TAGS) {
                list.push(t);
            }
        });
        return list;
    }

    function syncTagsToHiddenInput() {
        if (inputTags) {
            inputTags.value = currentTags.join(',');
        }
    }

    function hideTagSuggest() {
        if (!tagSuggestList) return;
        tagSuggestList.hidden = true;
        tagSuggestList.innerHTML = '';
        suggestFocusIdx = -1;
    }

    function renderTagSuggest() {
        if (!tagSuggestList || !inputTagsEntry) return;
        const query = normalizeTag(inputTagsEntry.value).toLowerCase();
        if (!query) {
            hideTagSuggest();
            return;
        }

        const matched = allKnownTags
            .filter(item => !currentTags.includes(item.name) && item.name.toLowerCase().includes(query))
            .slice(0, 6);

        if (matched.length === 0) {
            hideTagSuggest();
            return;
        }

        suggestFocusIdx = -1;
        tagSuggestList.innerHTML = '';
        matched.forEach((item, idx) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'tag-suggest-item';
            btn.dataset.tag = item.name;
            btn.dataset.idx = String(idx);

            const nameSpan = document.createElement('span');
            nameSpan.textContent = `#${item.name}`;

            const countSpan = document.createElement('span');
            countSpan.className = 'tag-suggest-count';
            countSpan.textContent = `${item.count}件`;

            btn.append(nameSpan, countSpan);
            btn.addEventListener('mousedown', (e) => {
                e.preventDefault();
                addTagsFromRaw(item.name);
                inputTagsEntry.value = '';
                hideTagSuggest();
            });
            tagSuggestList.appendChild(btn);
        });
        tagSuggestList.hidden = false;
    }

    async function loadKnownTags() {
        try {
            const res = await fetch('/api/tags');
            if (!res.ok) return;
            const data = await res.json();
            if (Array.isArray(data)) {
                allKnownTags = data;
            }
        } catch (_) {
        }
    }

    function renderTagUI() {
        syncTagsToHiddenInput();

        if (tagChipList) {
            tagChipList.innerHTML = '';
            currentTags.forEach((tag, idx) => {
                const chip = document.createElement('span');
                chip.className = 'app-tag-chip';

                const text = document.createElement('span');
                text.textContent = `#${tag}`;

                const removeBtn = document.createElement('button');
                removeBtn.type = 'button';
                removeBtn.className = 'app-tag-chip-remove';
                removeBtn.setAttribute('aria-label', `${tag}を削除`);
                removeBtn.textContent = '✕';
                removeBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    currentTags.splice(idx, 1);
                    renderTagUI();
                    scheduleSave();
                });

                chip.append(text, removeBtn);
                tagChipList.appendChild(chip);
            });
        }

        if (tagCountHint) {
            tagCountHint.textContent = `${currentTags.length} / ${MAX_TAGS}`;
        }

        if (tagPresetsRow) {
            tagPresetsRow.querySelectorAll('.tag-preset-btn').forEach(btn => {
                btn.classList.toggle('is-active', currentTags.includes(btn.dataset.tag));
            });
        }
    }

    function addTagsFromRaw(rawText) {
        const parts = String(rawText || '').split(/[,、]+/);
        let changed = false;

        for (const part of parts) {
            const tag = normalizeTag(part);
            if (!tag) continue;
            if (currentTags.includes(tag)) continue;
            if (currentTags.length >= MAX_TAGS) {
                notifyToast(`タグは最大${MAX_TAGS}個までです`);
                break;
            }
            currentTags.push(tag);
            changed = true;
        }

        if (changed) {
            renderTagUI();
            scheduleSave();
        }
        return changed;
    }

    function initTagPresets() {
        if (!tagPresetsRow) return;
        PRESET_TAGS.forEach(tag => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'app-tag-chip is-interactive tag-preset-btn';
            btn.dataset.tag = tag;
            btn.textContent = `#${tag}`;
            btn.addEventListener('click', () => {
                const idx = currentTags.indexOf(tag);
                if (idx !== -1) {
                    currentTags.splice(idx, 1);
                    renderTagUI();
                    scheduleSave();
                } else {
                    if (currentTags.length >= MAX_TAGS) {
                        notifyToast(`タグは最大${MAX_TAGS}個までです`);
                        return;
                    }
                    currentTags.push(tag);
                    renderTagUI();
                    scheduleSave();
                }
            });
            tagPresetsRow.insertBefore(btn, tagCountHint || null);
        });
    }

    if (tagInputBox && inputTagsEntry) {
        tagInputBox.addEventListener('click', () => {
            inputTagsEntry.focus();
        });
    }

    if (inputTagsEntry) {
        inputTagsEntry.addEventListener('input', renderTagSuggest);

        inputTagsEntry.addEventListener('keydown', (e) => {
            if (e.isComposing) return;

            const items = tagSuggestList && !tagSuggestList.hidden
                ? Array.from(tagSuggestList.querySelectorAll('.tag-suggest-item'))
                : [];

            if (items.length > 0 && e.key === 'ArrowDown') {
                e.preventDefault();
                suggestFocusIdx = (suggestFocusIdx + 1) % items.length;
                items.forEach((el, i) => el.classList.toggle('is-focused', i === suggestFocusIdx));
                return;
            }

            if (items.length > 0 && e.key === 'ArrowUp') {
                e.preventDefault();
                suggestFocusIdx = (suggestFocusIdx - 1 + items.length) % items.length;
                items.forEach((el, i) => el.classList.toggle('is-focused', i === suggestFocusIdx));
                return;
            }

            if (e.key === 'Escape') {
                hideTagSuggest();
                return;
            }

            if (e.key === 'Enter' || e.key === ',' || e.key === '、') {
                e.preventDefault();
                if (suggestFocusIdx >= 0 && items[suggestFocusIdx]) {
                    addTagsFromRaw(items[suggestFocusIdx].dataset.tag);
                    inputTagsEntry.value = '';
                    hideTagSuggest();
                    return;
                }
                if (inputTagsEntry.value.trim()) {
                    addTagsFromRaw(inputTagsEntry.value);
                    inputTagsEntry.value = '';
                    hideTagSuggest();
                }
                return;
            }

            if (e.key === 'Backspace' && !inputTagsEntry.value && currentTags.length > 0) {
                e.preventDefault();
                currentTags.pop();
                renderTagUI();
                scheduleSave();
            }
        });

        inputTagsEntry.addEventListener('blur', () => {
            setTimeout(() => {
                if (inputTagsEntry.value.trim()) {
                    addTagsFromRaw(inputTagsEntry.value);
                    inputTagsEntry.value = '';
                }
                hideTagSuggest();
            }, 120);
        });

        inputTagsEntry.addEventListener('paste', (e) => {
            const text = (e.clipboardData || window.clipboardData).getData('text');
            if (text && /[,、\n]/.test(text)) {
                e.preventDefault();
                addTagsFromRaw(text);
                hideTagSuggest();
            }
        });
    }

    initTagPresets();

    function getCropMaskSize() {
        return {
            w: (cropMask && cropMask.offsetWidth) || 240,
            h: (cropMask && cropMask.offsetHeight) || 320
        };
    }

    function updateMainGuidePosition() {
        if (!cropMainGuide) return;
        const clamped = Math.min(100, Math.max(0, guideState.posY));
        guideState.posY = clamped;
        const topPercent = (clamped / 100) * (1 - GUIDE_HEIGHT_RATIO) * 100;
        cropMainGuide.style.top = `${topPercent}%`;
    }

    function clampCropOffsets() {
        const { w: maskW, h: maskH } = getCropMaskSize();
        const scale = cropState.baseScale * cropState.zoom;
        const scaledW = cropState.natW * scale;
        const scaledH = cropState.natH * scale;
        const maxX = Math.max(0, (scaledW - maskW) / 2);
        const maxY = Math.max(0, (scaledH - maskH) / 2);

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

    function openCoverCropModal(imageSrc) {
        if (!imageSrc || !cropModal || !cropTargetImg) return;
        cropTargetImg.onload = () => {
            cropState.natW = cropTargetImg.naturalWidth || 1;
            cropState.natH = cropTargetImg.naturalHeight || 1;

            const { w: maskW, h: maskH } = getCropMaskSize();
            cropState.baseScale = Math.max(maskW / cropState.natW, maskH / cropState.natH);
            cropState.zoom = 1;
            cropState.offsetX = 0;
            cropState.offsetY = 0;

            guideState.posY = currentCoverPosY;
            updateMainGuidePosition();

            if (cropZoomSlider) cropZoomSlider.value = '1';
            updateCropTransform();
        };
        cropModal.hidden = false;
        cropTargetImg.src = imageSrc;
    }

    function closeCoverCropModal() {
        if (!cropModal) return;
        cropModal.hidden = true;
        cropState.isDragging = false;
        guideState.isDragging = false;
        inputCoverImage.value = '';
    }

    if (cropMainGuide) {
        cropMainGuide.addEventListener('pointerdown', (e) => {
            e.stopPropagation();
            guideState.isDragging = true;
            guideState.startY = e.clientY;
            const { h: maskH } = getCropMaskSize();
            const maxTopPx = maskH * (1 - GUIDE_HEIGHT_RATIO);
            guideState.startTopPx = (guideState.posY / 100) * maxTopPx;
            cropMainGuide.setPointerCapture(e.pointerId);
        });

        cropMainGuide.addEventListener('pointermove', (e) => {
            if (!guideState.isDragging) return;
            e.stopPropagation();
            const { h: maskH } = getCropMaskSize();
            const maxTopPx = maskH * (1 - GUIDE_HEIGHT_RATIO);
            if (maxTopPx <= 0) return;

            const nextTopPx = Math.min(maxTopPx, Math.max(0, guideState.startTopPx + (e.clientY - guideState.startY)));
            guideState.posY = Math.round((nextTopPx / maxTopPx) * 100);
            updateMainGuidePosition();
        });

        const stopGuideDrag = (e) => {
            if (!guideState.isDragging) return;
            e.stopPropagation();
            guideState.isDragging = false;
            if (e && e.pointerId !== undefined && cropMainGuide.hasPointerCapture(e.pointerId)) {
                cropMainGuide.releasePointerCapture(e.pointerId);
            }
        };

        cropMainGuide.addEventListener('pointerup', stopGuideDrag);
        cropMainGuide.addEventListener('pointercancel', stopGuideDrag);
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
            if (guideState.isDragging) return;
            cropState.isDragging = true;
            cropState.startX = e.clientX - cropState.offsetX;
            cropState.startY = e.clientY - cropState.offsetY;
            cropStage.setPointerCapture(e.pointerId);
        });

        cropStage.addEventListener('pointermove', (e) => {
            if (!cropState.isDragging || guideState.isDragging) return;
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
            guideState.posY = 50;
            if (cropZoomSlider) cropZoomSlider.value = '1';
            updateCropTransform();
            updateMainGuidePosition();
        });
    }

    if (cropCancelBtn) cropCancelBtn.addEventListener('click', closeCoverCropModal);
    if (cropCancelX) cropCancelX.addEventListener('click', closeCoverCropModal);

    if (cropApplyBtn) {
        cropApplyBtn.addEventListener('click', async () => {
            if (!cropTargetImg || !cropTargetImg.complete) return;

            const { w: maskW, h: maskH } = getCropMaskSize();
            const scale = cropState.baseScale * cropState.zoom;
            const outW = 600;
            const outH = 800;

            const canvas = document.createElement('canvas');
            canvas.width = outW;
            canvas.height = outH;
            const ctx = canvas.getContext('2d');

            const srcW = maskW / scale;
            const srcH = maskH / scale;
            const srcCenterX = (cropState.natW / 2) - (cropState.offsetX / scale);
            const srcCenterY = (cropState.natH / 2) - (cropState.offsetY / scale);
            const sx = srcCenterX - (srcW / 2);
            const sy = srcCenterY - (srcH / 2);

            ctx.drawImage(cropTargetImg, sx, sy, srcW, srcH, 0, 0, outW, outH);

            rawCoverSource = cropTargetImg.src;
            const rawCropped = canvas.toDataURL('image/jpeg', 0.9);
            try {
                currentCoverImage = await window.AppUtils.resizeImage(rawCropped, 600, 800, 0.88);
            } catch (_) {
                currentCoverImage = rawCropped;
            }
            currentCoverPosY = guideState.posY;
            closeCoverCropModal();
            updatePreview();
            saveNovel();
        });
    }

    function getThemeHex() {
        const h = Number(inputHueShift ? inputHueShift.value : 239) || 0;
        return window.AppTheme.hslToHex(h, 80, 65);
    }

    function getCurrentColorConfig() {
        const h = Number(inputHueShift ? inputHueShift.value : 239) || 0;
        return {
            hueShift: h,
            titleFlow: Boolean(inputTitleFlow && inputTitleFlow.checked),
            titleShine: Boolean(inputTitleShine && inputTitleShine.checked),
            btnFlow: Boolean(inputBtnFlow && inputBtnFlow.checked),
            btnShine: Boolean(inputBtnShine && inputBtnShine.checked),
            coverPosY: currentCoverPosY
        };
    }

    function applyColorConfigToInputs(cfg, fallbackThemeHex) {
        if (cfg && typeof cfg === 'object') {
            if (typeof cfg.hueShift === 'number' && inputHueShift) {
                inputHueShift.value = String(cfg.hueShift);
            } else if (fallbackThemeHex && inputHueShift) {
                inputHueShift.value = String(window.AppTheme.hexToHue(fallbackThemeHex));
            }
            if (inputTitleFlow) inputTitleFlow.checked = Boolean(cfg.titleFlow || cfg.titleAnim === 'flow');
            if (inputTitleShine) inputTitleShine.checked = Boolean(cfg.titleShine || cfg.titleAnim === 'shine');
            if (inputBtnFlow) inputBtnFlow.checked = Boolean(cfg.btnFlow || cfg.btnAnim === 'flow');
            if (inputBtnShine) inputBtnShine.checked = Boolean(cfg.btnShine || cfg.btnAnim === 'shine');
            if (typeof cfg.coverPosY === 'number') {
                currentCoverPosY = Math.min(100, Math.max(0, cfg.coverPosY));
            }
        } else if (fallbackThemeHex && inputHueShift) {
            inputHueShift.value = String(window.AppTheme.hexToHue(fallbackThemeHex));
        }
    }

    function captureState() {
        syncTagsToHiddenInput();
        return JSON.stringify({
            title: inputTitle.value,
            subtitle: inputSubtitle.value,
            author: inputAuthor.value,
            genre: inputGenre.value,
            theme_color: getThemeHex(),
            color_config: getCurrentColorConfig(),
            status: inputStatus.value,
            tags: inputTags.value,
            synopsis: inputSynopsis.value,
            cover_image: currentCoverImage
        });
    }

    function commitHistory() {
        const current = captureState();
        if (lastCommittedState && current !== lastCommittedState) {
            undoStack.push(lastCommittedState);
            if (undoStack.length > 40) undoStack.shift();
            redoStack = [];
        }
        lastCommittedState = current;
    }

    function applyState(rawState) {
        if (!rawState) return;
        const data = JSON.parse(rawState);
        inputTitle.value = data.title || '';
        inputSubtitle.value = data.subtitle || '';
        inputAuthor.value = data.author || '';
        inputGenre.value = data.genre || '';
        applyColorConfigToInputs(data.color_config, data.theme_color);
        inputStatus.value = data.status || '未執筆';
        currentTags = parseTagString(data.tags || '');
        renderTagUI();
        inputSynopsis.value = data.synopsis || '';
        currentCoverImage = data.cover_image || '';
        lastCommittedState = rawState;
        updatePreview();
        saveNovel(true);
    }

    function undoHome() {
        const current = captureState();
        if (lastCommittedState && current !== lastCommittedState) {
            redoStack.push(current);
            applyState(lastCommittedState);
            return true;
        }
        if (undoStack.length === 0) return false;
        redoStack.push(current);
        applyState(undoStack.pop());
        return true;
    }

    function redoHome() {
        if (redoStack.length === 0) return false;
        const current = captureState();
        undoStack.push(current);
        applyState(redoStack.pop());
        return true;
    }

    if (window.AppUndo && typeof window.AppUndo.setHandlers === 'function') {
        window.AppUndo.setHandlers({
            onUndo: undoHome,
            onRedo: redoHome
        });
    }

    function extractRawChapters(novel, scriptData) {
        if (scriptData && Array.isArray(scriptData.chapters) && scriptData.chapters.length > 0) {
            return scriptData.chapters;
        }
        if (novel && novel.script_data) {
            try {
                const parsed = typeof novel.script_data === 'string'
                    ? JSON.parse(novel.script_data)
                    : novel.script_data;
                if (parsed && Array.isArray(parsed.chapters) && parsed.chapters.length > 0) {
                    return parsed.chapters;
                }
            } catch (_) {
            }
        }
        if (Array.isArray(novel.chapters) && novel.chapters.length > 0) {
            return novel.chapters;
        }
        return [];
    }

    function parseBlocks(ch) {
        const blockCandidates = [ch.blocks, ch.items, ch.lines, ch.messages, ch.contents];
        for (const b of blockCandidates) {
            if (Array.isArray(b)) return b;
            if (typeof b === 'string' && b.trim().startsWith('[')) {
                try {
                    const parsed = JSON.parse(b);
                    if (Array.isArray(parsed)) return parsed;
                } catch (_) {
                }
            }
        }
        return null;
    }

    function normalizeChapterStats(novel, scriptData) {
        const rawChapters = extractRawChapters(novel, scriptData);
        return rawChapters.map((ch, idx) => {
            const title = ch.title || ch.name || `第${idx + 1}話`;
            const blocks = parseBlocks(ch);

            if (blocks) {
                let chars = 0;
                let lines = 0;
                let images = 0;

                const countBlocks = items => {
                    if (!Array.isArray(items)) return;
                    items.forEach(block => {
                        if (!block || typeof block !== 'object') return;
                        const text = String(block.text ?? block.content ?? block.body ?? block.message ?? '');
                        chars += text.replace(/\s/g, '').length;

                        const isDialogue =
                            block.type === 'dialogue' ||
                            block.type === 'chat' ||
                            block.type === 'speech' ||
                            block.type === 'thought' ||
                            Boolean(block.character_id) ||
                            Boolean(block.characterId) ||
                            Boolean(block.speaker);

                        if (isDialogue) lines += 1;
                        if (
                            block.type === 'illustration' ||
                            block.type === 'image' ||
                            block.illust_image ||
                            block.image
                        ) {
                            images += 1;
                        }

                        if (block.type === 'branch') {
                            const routes = Array.isArray(block.choices)
                                ? block.choices
                                : Array.isArray(block.routes)
                                    ? block.routes
                                    : [];
                            routes.forEach(route => {
                                countBlocks(
                                    Array.isArray(route.items)
                                        ? route.items
                                        : route.blocks
                                );
                            });
                        }
                    });
                };
                countBlocks(blocks);

                return {
                    id: ch.id || idx + 1,
                    title,
                    chars,
                    lines,
                    images
                };
            }

            const content = String(ch.content ?? ch.body ?? ch.script ?? ch.text ?? '');
            const cleanChars = content.replace(/\s/g, '').length;
            const dialogueMatches = content.match(/「[^」]+」|『[^』]+』|^[^:\n]+[:：]/gm);
            const imageMatches = content.match(/\[(?:img|image|挿絵)[^\]]*\]|<img/gi);

            return {
                id: ch.id || idx + 1,
                title,
                chars: typeof ch.char_count === 'number' ? ch.char_count : cleanChars,
                lines: typeof ch.line_count === 'number' ? ch.line_count : (dialogueMatches ? dialogueMatches.length : 0),
                images: typeof ch.image_count === 'number' ? ch.image_count : (imageMatches ? imageMatches.length : 0)
            };
        });
    }

    function renderChapterStats(chapters) {
        let totalChars = 0;
        let totalLines = 0;

        chapters.forEach(ch => {
            totalChars += ch.chars || 0;
            totalLines += ch.lines || 0;
        });

        statTotalChars.textContent = totalChars.toLocaleString();
        statTotalLines.textContent = totalLines.toLocaleString();
        statTotalChapters.textContent = `${chapters.length}話`;

        if (!chapters || chapters.length === 0) {
            chapterStatsList.innerHTML = '<p class="overview-empty">話数データがありません</p>';
            return;
        }

        chapterStatsList.innerHTML = '';
        chapters.forEach(ch => {
            const item = document.createElement('div');
            item.className = 'chapter-stat-item';

            const titleEl = document.createElement('div');
            titleEl.className = 'chapter-stat-title';
            titleEl.textContent = ch.title;

            const metricsEl = document.createElement('div');
            metricsEl.className = 'chapter-stat-metrics';
            metricsEl.innerHTML = `
                <span>${(ch.chars || 0).toLocaleString()}字</span>
                <span>セリフ ${ch.lines || 0}</span>
                <span>挿絵 ${ch.images || 0}</span>
            `;

            item.append(titleEl, metricsEl);
            item.addEventListener('click', () => {
                window.location.href = `/viewer/viewer.html?id=${encodeURIComponent(novelId)}`;
            });
            chapterStatsList.appendChild(item);
        });
    }

    function renderOverviewCharacters(characters) {
        const list = Array.isArray(characters) ? characters : [];
        statTotalCharsCount.textContent = `${list.length}人`;

        characterAvatarStack.innerHTML = '';
        const maxStack = 5;
        list.slice(0, maxStack).forEach((char, idx) => {
            const isPrefab = char.type === 'prefab';
            const dot = document.createElement('div');
            dot.className = 'avatar-stack-item';
            dot.style.borderColor = isPrefab ? '#64748b' : (char.theme_color || '#818CF8');
            dot.style.zIndex = String(maxStack - idx);
            dot.title = char.name || (isPrefab ? 'モブ' : '名称未設定');

            if (char.avatar_image) {
                dot.style.backgroundImage = `url("${char.avatar_image}")`;
            } else {
                const label = (char.chat_name || char.name || (isPrefab ? 'モ' : '人')).trim();
                dot.textContent = label.slice(0, 1);
            }
            characterAvatarStack.appendChild(dot);
        });

        if (list.length > maxStack) {
            const more = document.createElement('div');
            more.className = 'avatar-stack-item avatar-stack-more';
            more.style.zIndex = '0';
            more.textContent = `+${list.length - maxStack}`;
            characterAvatarStack.appendChild(more);
        }

        if (list.length === 0) {
            overviewCharacterList.innerHTML = '<p class="overview-empty">キャラクター未登録</p>';
            return;
        }

        overviewCharacterList.innerHTML = '';
        list.forEach(char => {
            const isPrefab = char.type === 'prefab';
            const item = document.createElement('div');
            item.className = 'overview-char-item';

            const avatar = document.createElement('div');
            avatar.className = 'overview-char-avatar';
            avatar.style.borderColor = isPrefab ? '#64748b' : (char.theme_color || '#818CF8');

            if (char.avatar_image) {
                avatar.style.backgroundImage = `url("${char.avatar_image}")`;
            } else {
                const label = (char.chat_name || char.name || (isPrefab ? 'モ' : '人')).trim();
                avatar.textContent = label.slice(0, 2);
            }

            const info = document.createElement('div');
            info.className = 'overview-char-info';

            const nameEl = document.createElement('span');
            nameEl.className = 'overview-char-name';
            nameEl.textContent = char.name || (isPrefab ? 'モブ' : '名称未設定');

            const roleEl = document.createElement('span');
            roleEl.className = 'overview-char-role';
            roleEl.textContent = isPrefab ? 'プレファブ' : (char.alias || char.title_tag || '登場人物');

            info.append(nameEl, roleEl);
            item.append(avatar, info);

            item.addEventListener('click', () => {
                window.location.href = `/character/character.html?id=${encodeURIComponent(novelId)}`;
            });
            overviewCharacterList.appendChild(item);
        });
    }

    function updatePreview() {
        const titleVal = inputTitle.value.trim() || 'タイトル未定';
        const subtitleVal = inputSubtitle.value.trim();
        const authorVal = inputAuthor.value.trim() || '著者名';
        const genreVal = inputGenre.value.trim() || 'GENRE NOTATION';
        const cfg = getCurrentColorConfig();

        previewTitle.textContent = titleVal;
        previewSubtitle.textContent = subtitleVal;
        previewSubtitle.style.display = subtitleVal ? 'block' : 'none';
        previewAuthor.textContent = authorVal;
        previewGenre.textContent = genreVal;
        if (synopsisRichPreview) {
            const synopsis = inputSynopsis.value.trim();
            synopsisRichPreview.hidden = !synopsis;
            synopsisRichPreview.innerHTML = window.TextFormatting
                ? window.TextFormatting.formatText(synopsis)
                : '';
        }

        const theme = window.AppTheme.applyTo(
            { color_config: cfg },
            {
                genreEl: previewGenre,
                titleEl: previewTitle,
                btnEl: readStoryBtn
            }
        );

        if (themeColorDot) themeColorDot.style.backgroundColor = theme.mainHex;

        if (currentCoverImage) {
            thumbnailPreview.classList.add('has-image');
            thumbnailPreview.style.backgroundImage = `url("${currentCoverImage}")`;
            coverCanvas.style.backgroundImage = `linear-gradient(180deg, rgba(15, 17, 26, 0.82) 0%, rgba(22, 25, 37, 0.92) 100%), url("${currentCoverImage}")`;
        } else {
            thumbnailPreview.classList.remove('has-image');
            thumbnailPreview.style.backgroundImage = 'none';
            coverCanvas.style.backgroundImage = 'linear-gradient(180deg, #0f111a 0%, #161925 100%)';
        }
    }

    async function saveNovel(skipHistory = false) {
        clearTimeout(saveTimer);
        syncTagsToHiddenInput();
        if (!skipHistory) commitHistory();
        try {
            const payload = {
                title: inputTitle.value.trim() || 'タイトル未定',
                subtitle: inputSubtitle.value.trim(),
                author: inputAuthor.value.trim(),
                genre: inputGenre.value.trim(),
                theme_color: getThemeHex(),
                color_config: JSON.stringify(getCurrentColorConfig()),
                status: inputStatus.value || '未執筆',
                tags: inputTags.value.trim(),
                synopsis: inputSynopsis.value,
                cover_image: currentCoverImage
            };

            const res = await fetch(`/api/novels/${encodeURIComponent(novelId)}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if (!res.ok) throw new Error('保存に失敗しました');
        } catch (err) {
            console.error('作品データの保存エラー:', err);
        }
    }

    function scheduleSave() {
        updatePreview();
        clearTimeout(saveTimer);
        saveTimer = setTimeout(saveNovel, 400);
    }

    async function openStoryViewer() {
        if (inputTagsEntry && inputTagsEntry.value.trim()) {
            addTagsFromRaw(inputTagsEntry.value);
            inputTagsEntry.value = '';
        }
        await saveNovel();
        window.location.href = `/viewer/viewer.html?id=${encodeURIComponent(novelId)}`;
    }

    document.addEventListener('app:save', () => saveNovel(false));

    try {
        const [novelRes, charsRes, scriptRes] = await Promise.all([
            fetch(`/api/novels/${encodeURIComponent(novelId)}`),
            fetch(`/api/novels/${encodeURIComponent(novelId)}/characters`).catch(() => null),
            fetch(`/api/novels/${encodeURIComponent(novelId)}/script`).catch(() => null),
            loadKnownTags()
        ]);

        if (!novelRes.ok) throw new Error('作品が見つかりません');
        const novel = await novelRes.json();
        const scriptData = scriptRes && scriptRes.ok ? await scriptRes.json() : null;

        inputTitle.value = novel.title || '';
        inputSubtitle.value = novel.subtitle || '';
        inputAuthor.value = novel.author || '';
        inputGenre.value = novel.genre || '';
        inputStatus.value = novel.status || '未執筆';
        isPublic = Number(novel.is_public) ? 1 : 0;
        renderPublicStatus();

        currentTags = parseTagString(novel.tags || '');
        renderTagUI();
        inputSynopsis.value = novel.synopsis || '';
        currentCoverImage = novel.cover_image || '';

        let parsedCfg = null;
        if (novel.color_config) {
            try {
                parsedCfg = typeof novel.color_config === 'string'
                    ? JSON.parse(novel.color_config)
                    : novel.color_config;
            } catch (_) {
            }
        }
        applyColorConfigToInputs(parsedCfg, novel.theme_color);

        lastCommittedState = captureState();
        updatePreview();
        renderChapterStats(normalizeChapterStats(novel, scriptData));

        if (charsRes && charsRes.ok) {
            const characters = await charsRes.json();
            renderOverviewCharacters(characters);
        } else {
            renderOverviewCharacters([]);
        }
    } catch (err) {
        console.error('作品データの読み込みエラー:', err);
        alert('作品の読み込みに失敗しました。');
    }

    [inputTitle, inputSubtitle, inputAuthor, inputGenre, inputSynopsis].forEach(el => {
        el.addEventListener('input', scheduleSave);
    });
    if (inputHueShift) {
        inputHueShift.addEventListener('input', scheduleSave);
    }
    [inputStatus, inputTitleFlow, inputTitleShine, inputBtnFlow, inputBtnShine].filter(Boolean).forEach(el => {
        el.addEventListener('change', scheduleSave);
    });

    selectImageBtn.addEventListener('click', () => {
        inputCoverImage.click();
    });

    inputCoverImage.addEventListener('change', async (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;

        try {
            const resized = await window.AppUtils.resizeImage(file, 1400, 1400, 0.9);
            openCoverCropModal(resized);
        } catch (err) {
            console.error('表紙画像の読み込みエラー:', err);
            notifyToast('画像の読み込みに失敗しました');
        } finally {
            inputCoverImage.value = '';
        }
    });

    thumbnailPreview.addEventListener('click', () => {
        if (!currentCoverImage) return;
        openCoverCropModal(rawCoverSource || currentCoverImage);
    });

    clearImageBtn.addEventListener('click', () => {
        if (!currentCoverImage) return;
        currentCoverImage = '';
        rawCoverSource = '';
        currentCoverPosY = 50;
        updatePreview();
        saveNovel();
        notifyToast('表紙画像を解除しました');
    });

    readStoryBtn.addEventListener('click', openStoryViewer);

    window.addEventListener('keydown', (e) => {
        if (e.isComposing || window.AppUtils.isGlobalModalOpen()) return;

        if (cropModal && !cropModal.hidden) {
            if (e.key === 'Escape') {
                e.preventDefault();
                closeCoverCropModal();
            }
            return;
        }

        const isMod = e.ctrlKey || e.metaKey;
        const key = e.key.toLowerCase();

        if (isMod && e.key === 'Enter' && !e.altKey && !e.shiftKey) {
            e.preventDefault();
            openStoryViewer();
            return;
        }

        if (isMod && e.shiftKey && !e.altKey) {
            const fieldMap = {
                '1': inputTitle,
                '!': inputTitle,
                '2': inputSubtitle,
                '"': inputSubtitle,
                '3': inputAuthor,
                '#': inputAuthor,
                '4': inputGenre,
                '$': inputGenre,
                '5': inputTagsEntry,
                '%': inputTagsEntry,
                '6': inputSynopsis,
                '&': inputSynopsis
            };
            const targetField = fieldMap[e.key] || (e.code && e.code.startsWith('Digit') ? fieldMap[e.code.slice(5)] : null);
            if (targetField) {
                e.preventDefault();
                targetField.focus();
                if (typeof targetField.select === 'function' && targetField.tagName === 'INPUT') {
                    targetField.select();
                }
                return;
            }

            if (key === 'i') {
                e.preventDefault();
                inputCoverImage.click();
                return;
            }

            if (e.key === 'Backspace') {
                e.preventDefault();
                if (currentCoverImage) {
                    currentCoverImage = '';
                    rawCoverSource = '';
                    currentCoverPosY = 50;
                    updatePreview();
                    saveNovel();
                    notifyToast('表紙画像を解除しました');
                }
                return;
            }

            if (key === 's') {
                e.preventDefault();
                const options = Array.from(inputStatus.options).map(o => o.value);
                const nextIdx = (options.indexOf(inputStatus.value) + 1) % options.length;
                inputStatus.value = options[nextIdx];
                scheduleSave();
                notifyToast(`ステータス：${inputStatus.value}`);
                return;
            }

            if (key === 'e' && chapterAccordion) {
                e.preventDefault();
                chapterAccordion.open = !chapterAccordion.open;
                return;
            }

            if (key === 'c' && characterAccordion) {
                e.preventDefault();
                characterAccordion.open = !characterAccordion.open;
                return;
            }
        }
    }, true);
});