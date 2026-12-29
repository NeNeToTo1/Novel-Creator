(() => {
    const MAX_HISTORY = 50;
    const historyStack = [];
    const redoStack = [];
    let isRestoring = false;
    let debounceTimer = null;
    const restoreCallbacks = [];
    let customUndoHandler = null;
    let customRedoHandler = null;
    let currentUser = null;

    const FEEDBACK_ADMIN_USERNAME = 'ねねとと';

    const APP_PAGES = [
        { key: 'main', label: '作品一覧', shortcut: 'Alt + 0', digit: '0', url: '/main/main.html' },
        { key: 'home', label: 'Home', shortcut: 'Alt + 1', digit: '1', url: '/home/home.html' },
        { key: 'library', label: '公開ライブラリ', shortcut: 'Alt + 6', digit: '6', url: '/library/library.html' },
        { key: 'create', label: 'Create', shortcut: 'Alt + 2', digit: '2', url: '/create/create.html' },
        { key: 'character', label: 'Character', shortcut: 'Alt + 3', digit: '3', url: '/character/character.html' },
        { key: 'viewer', label: 'Viewer', shortcut: 'Alt + 4', digit: '4', url: '/viewer/viewer.html' },
        { key: 'setting', label: 'Setting', shortcut: 'Alt + 5', digit: '5', url: '/setting/setting.html' }
    ];

    function isStandaloneViewer() {
        return Boolean(window.__STANDALONE_NOVEL_DATA__);
    }

    function isPublicPage() {
        const path = window.location.pathname;
        return isStandaloneViewer() || path.includes('/library');
    }

    function isEditableElement(el) {
        if (!el) return false;
        const tag = el.tagName;
        if (tag === 'TEXTAREA') return true;
        if (tag === 'INPUT') {
            const type = (el.type || 'text').toLowerCase();
            return ['text', 'search', 'url', 'tel', 'email', 'password', 'number'].includes(type);
        }
        return el.isContentEditable;
    }

    function captureFormValues(root) {
        const values = [];
        root.querySelectorAll('input, textarea, select').forEach((el, idx) => {
            if (el.type === 'password' || el.type === 'file') return;
            values.push({
                index: idx,
                value: el.value,
                checked: el.checked
            });
        });
        return values;
    }

    function applyFormValues(root, values) {
        const fields = root.querySelectorAll('input, textarea, select');
        values.forEach(item => {
            const el = fields[item.index];
            if (!el || el.type === 'password' || el.type === 'file') return;
            if (el.type === 'checkbox' || el.type === 'radio') {
                el.checked = item.checked;
            } else {
                el.value = item.value;
            }
        });
    }

    function getTargetContainer() {
        return document.getElementById('area4')
            || document.getElementById('main-container')
            || document.querySelector('main')
            || document.body;
    }

    function shouldUseAutoUndo() {
        const pageKey = getCurrentPageKey();
        return !isStandaloneViewer() && pageKey !== 'viewer';
    }

    function createSnapshot() {
        const container = getTargetContainer();
        if (!container) return null;
        return {
            html: container.innerHTML,
            forms: captureFormValues(container),
            scrollTop: container.scrollTop
        };
    }

    function pushHistory() {
        if (isRestoring || typeof customUndoHandler === 'function' || !shouldUseAutoUndo()) return;
        const snap = createSnapshot();
        if (!snap) return;

        const last = historyStack[historyStack.length - 1];
        if (last && last.html === snap.html && JSON.stringify(last.forms) === JSON.stringify(snap.forms)) {
            return;
        }

        historyStack.push(snap);
        if (historyStack.length > MAX_HISTORY) {
            historyStack.shift();
        }
        redoStack.length = 0;
    }

    function schedulePushHistory(delay = 250) {
        if (isRestoring || typeof customUndoHandler === 'function' || !shouldUseAutoUndo()) return;
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(pushHistory, delay);
    }

    function applySnapshot(snap) {
        const container = getTargetContainer();
        if (!container || !snap) return;

        isRestoring = true;
        try {
            container.innerHTML = snap.html;
            applyFormValues(container, snap.forms);
            container.scrollTop = snap.scrollTop || 0;

            if (container.querySelector('#sidebar-slot')) {
                setupSidebarNavigation();
            }

            restoreCallbacks.forEach(cb => {
                try {
                    cb(snap);
                } catch (e) {
                    console.error('Undo callback error:', e);
                }
            });

            document.dispatchEvent(new CustomEvent('app:undo-restored', { detail: snap }));
        } finally {
            setTimeout(() => {
                isRestoring = false;
            }, 50);
        }
    }

    function undo() {
        if (typeof customUndoHandler === 'function') {
            return customUndoHandler();
        }
        if (historyStack.length <= 1) return false;
        const current = historyStack.pop();
        redoStack.push(current);
        const prev = historyStack[historyStack.length - 1];
        applySnapshot(prev);
        return true;
    }

    function redo() {
        if (typeof customRedoHandler === 'function') {
            return customRedoHandler();
        }
        if (redoStack.length === 0) return false;
        const next = redoStack.pop();
        historyStack.push(next);
        applySnapshot(next);
        return true;
    }

    function getAltDigit(e) {
        if (/^[0-9]$/.test(e.key)) return e.key;
        if (e.code && e.code.startsWith('Digit') && e.code.length === 6) {
            return e.code.slice(5);
        }
        if (e.code && e.code.startsWith('Numpad') && e.code.length === 7 && /^[0-9]$/.test(e.code.slice(6))) {
            return e.code.slice(6);
        }
        return null;
    }

    function navigateWithId(targetUrl) {
        if (isStandaloneViewer()) return;

        const currentParams = new URLSearchParams(window.location.search);
        let novelId = currentParams.get('id');

        if (!novelId) {
            const activeCard = document.querySelector('.novel-card.is-selected, .novel-card.active, [data-novel-id].is-selected');
            if (activeCard) {
                novelId = activeCard.dataset.novelId || activeCard.dataset.id || null;
            }
        }

        if (targetUrl === '/main/main.html' || targetUrl === '/') {
            window.location.href = '/main/main.html';
            return;
        }

        if (novelId) {
            window.location.href = `${targetUrl}?id=${encodeURIComponent(novelId)}`;
        } else {
            showShortcutToast('先に作品を選択してください');
        }
    }

    let toastTimer = null;
    function showShortcutToast(text) {
        let toast = document.getElementById('app-shortcut-toast');
        if (!toast) {
            toast = document.createElement('div');
            toast.id = 'app-shortcut-toast';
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

    function isOverlayOpen(el) {
        return Boolean(el && !el.hidden && el.style.display !== 'none');
    }

    function setOverlayOpen(el, open) {
        if (!el) return;
        if ('hidden' in el && (el.id === 'app-auth-modal' || el.id === 'app-feedback-modal')) {
            el.hidden = !open;
        } else {
            el.style.display = open ? 'flex' : 'none';
        }
    }

    function getCurrentPageKey() {
        const path = window.location.pathname;
        if (path.includes('/library')) return 'library';
        if (path.includes('/create')) return 'create';
        if (path.includes('/home')) return 'home';
        if (path.includes('/character')) return 'character';
        if (path.includes('/setting')) return 'setting';
        if (path.includes('/viewer') || isStandaloneViewer()) return 'viewer';
        return 'global';
    }

    function updateHeaderAuthUI() {
        const userEl = document.getElementById('header-auth-user');
        const loginBtn = document.getElementById('header-auth-login-btn');
        const logoutBtn = document.getElementById('header-auth-logout-btn');
        const fbBtn = document.getElementById('header-feedback-btn');
        const fbLabel = document.getElementById('header-feedback-btn-label');

        if (fbBtn && fbLabel) {
            if (currentUser && currentUser.username) {
                fbLabel.textContent = currentUser.username === FEEDBACK_ADMIN_USERNAME ? '受信箱' : 'フィードバック';
                fbBtn.hidden = false;
            } else {
                fbBtn.hidden = true;
            }
        }

        if (!loginBtn || !logoutBtn || !userEl) return;

        if (currentUser && currentUser.username) {
            userEl.textContent = currentUser.username;
            userEl.hidden = false;
            loginBtn.hidden = true;
            logoutBtn.hidden = false;
        } else {
            userEl.textContent = '';
            userEl.hidden = true;
            loginBtn.hidden = false;
            logoutBtn.hidden = true;
        }
    }

    async function fetchAuthState() {
        if (isStandaloneViewer()) return null;
        try {
            const res = await fetch('/api/auth/me');
            if (!res.ok) return null;
            const data = await res.json();
            currentUser = data.loggedIn ? data.user : null;
            updateHeaderAuthUI();
            if (!currentUser && !isPublicPage()) {
                openAuthModal('login', true);
            }
            document.dispatchEvent(new CustomEvent('app:auth-changed', { detail: { user: currentUser } }));
            return currentUser;
        } catch (_) {
            currentUser = null;
            updateHeaderAuthUI();
            if (!isPublicPage()) {
                openAuthModal('login', true);
            }
            return null;
        }
    }

    function getEyeIconSvg(isVisible) {
        if (isVisible) {
            return `
                <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/>
                    <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/>
                    <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24"/>
                    <line x1="1" y1="1" x2="23" y2="23"/>
                </svg>
            `;
        }
        return `
            <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                <circle cx="12" cy="12" r="3"/>
            </svg>
        `;
    }

    function openAuthModal(defaultMode = 'login', required = false) {
        if (isStandaloneViewer()) return;
        let overlay = document.getElementById('app-auth-modal');
        if (!overlay) {
            overlay = document.createElement('div');
            overlay.id = 'app-auth-modal';
            overlay.className = 'auth-modal-overlay';
            overlay.innerHTML = `
                <div class="auth-modal-card">
                    <div class="auth-modal-header">
                        <h3 id="auth-modal-title">ログイン</h3>
                        <button type="button" id="auth-modal-close-btn" class="auth-modal-close" aria-label="閉じる">✕</button>
                    </div>
                    <div class="auth-tabs">
                        <button type="button" class="auth-tab-btn is-active" data-auth-mode="login">ログイン</button>
                        <button type="button" class="auth-tab-btn" data-auth-mode="register">新規登録</button>
                    </div>
                    <form id="auth-form" style="display:flex;flex-direction:column;gap:10px;">
                        <label class="auth-field">
                            <span>ユーザー名</span>
                            <input type="text" id="auth-username" class="auth-input" placeholder="2〜24文字" autocomplete="username" required>
                        </label>
                        <label class="auth-field">
                            <span>パスワード</span>
                            <div class="auth-password-wrap">
                                <input type="password" id="auth-password" class="auth-input" placeholder="4文字以上" autocomplete="current-password" required>
                                <button type="button" id="auth-password-toggle" class="auth-password-toggle" aria-label="パスワードを表示" title="パスワードを表示">
                                    ${getEyeIconSvg(false)}
                                </button>
                            </div>
                        </label>
                        <p id="auth-error-msg" class="auth-error"></p>
                        <button type="submit" id="auth-submit-btn" class="auth-submit-btn">ログイン</button>
                        <a href="/library/library.html" id="auth-library-link" class="auth-library-link" hidden>ログインせずに公開ライブラリを見る</a>
                    </form>
                </div>
            `;
            document.body.appendChild(overlay);

            let mode = 'login';
            const titleEl = overlay.querySelector('#auth-modal-title');
            const closeBtn = overlay.querySelector('#auth-modal-close-btn');
            const libraryLink = overlay.querySelector('#auth-library-link');
            const submitBtn = overlay.querySelector('#auth-submit-btn');
            const errorEl = overlay.querySelector('#auth-error-msg');
            const usernameInput = overlay.querySelector('#auth-username');
            const passwordInput = overlay.querySelector('#auth-password');
            const togglePwdBtn = overlay.querySelector('#auth-password-toggle');

            overlay._required = Boolean(required);

            const setRequired = (isReq) => {
                overlay._required = Boolean(isReq);
                closeBtn.hidden = overlay._required;
                libraryLink.hidden = !overlay._required;
            };
            overlay._setRequired = setRequired;

            const setPasswordVisible = (visible) => {
                passwordInput.type = visible ? 'text' : 'password';
                togglePwdBtn.innerHTML = getEyeIconSvg(visible);
                togglePwdBtn.setAttribute('aria-label', visible ? 'パスワードを隠す' : 'パスワードを表示');
                togglePwdBtn.title = visible ? 'パスワードを隠す' : 'パスワードを表示';
            };
            overlay._setPasswordVisible = setPasswordVisible;

            const setMode = (nextMode) => {
                mode = nextMode === 'register' ? 'register' : 'login';
                titleEl.textContent = mode === 'register' ? '新規登録' : 'ログイン';
                submitBtn.textContent = mode === 'register' ? 'アカウントを作成' : 'ログイン';
                passwordInput.autocomplete = mode === 'register' ? 'new-password' : 'current-password';
                errorEl.textContent = '';
                setPasswordVisible(false);
                overlay.querySelectorAll('.auth-tab-btn').forEach(btn => {
                    btn.classList.toggle('is-active', btn.dataset.authMode === mode);
                });
            };
            overlay._setMode = setMode;

            togglePwdBtn.addEventListener('click', () => {
                setPasswordVisible(passwordInput.type === 'password');
            });

            overlay.querySelectorAll('.auth-tab-btn').forEach(btn => {
                btn.addEventListener('click', () => setMode(btn.dataset.authMode));
            });

            closeBtn.addEventListener('click', () => {
                if (overlay._required) return;
                setOverlayOpen(overlay, false);
            });

            overlay.addEventListener('click', (e) => {
                if (e.target === overlay && !overlay._required) {
                    setOverlayOpen(overlay, false);
                }
            });

            overlay.querySelector('#auth-form').addEventListener('submit', async (e) => {
                e.preventDefault();
                errorEl.textContent = '';
                const username = usernameInput.value.trim();
                const password = passwordInput.value;
                const endpoint = mode === 'register' ? '/api/auth/register' : '/api/auth/login';

                submitBtn.disabled = true;
                try {
                    const res = await fetch(endpoint, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ username, password })
                    });
                    const data = await res.json().catch(() => ({}));
                    if (!res.ok) {
                        errorEl.textContent = data.error || '認証に失敗しました';
                        return;
                    }
                    const wasRequired = overlay._required;
                    currentUser = { id: data.id, username: data.username };
                    setRequired(false);
                    updateHeaderAuthUI();
                    setOverlayOpen(overlay, false);
                    passwordInput.value = '';
                    setPasswordVisible(false);
                    showShortcutToast(mode === 'register' ? 'アカウントを作成しました' : 'ログインしました');
                    document.dispatchEvent(new CustomEvent('app:auth-changed', { detail: { user: currentUser } }));
                    if (wasRequired) {
                        window.location.reload();
                    }
                } catch (_) {
                    errorEl.textContent = '通信エラーが発生しました';
                } finally {
                    submitBtn.disabled = false;
                }
            });
        }

        if (typeof overlay._setRequired === 'function') {
            overlay._setRequired(required);
        }
        if (typeof overlay._setMode === 'function') {
            overlay._setMode(defaultMode);
        }
        setOverlayOpen(overlay, true);
        const inp = overlay.querySelector('#auth-username');
        if (inp) inp.focus();
    }

    async function logout() {
        try {
            await fetch('/api/auth/logout', { method: 'POST' });
        } catch (_) {}
        currentUser = null;
        updateHeaderAuthUI();
        showShortcutToast('ログアウトしました');
        document.dispatchEvent(new CustomEvent('app:auth-changed', { detail: { user: null } }));
        if (!isPublicPage()) {
            openAuthModal('login', true);
        }
    }

    async function openFeedbackModal() {
        if (!currentUser || !currentUser.username) {
            openAuthModal('login', false);
            return;
        }

        const isAdmin = currentUser.username === FEEDBACK_ADMIN_USERNAME;
        let overlay = document.getElementById('app-feedback-modal');
        if (overlay) {
            overlay.remove();
        }

        overlay = document.createElement('div');
        overlay.id = 'app-feedback-modal';
        overlay.className = 'auth-modal-overlay';

        if (isAdmin) {
            overlay.innerHTML = `
                <div class="auth-modal-card feedback-modal-card">
                    <div class="auth-modal-header">
                        <h3>フィードバック受信箱</h3>
                        <button type="button" id="fb-modal-close-btn" class="auth-modal-close" aria-label="閉じる">✕</button>
                    </div>
                    <div id="fb-inbox-list" class="feedback-list">読み込み中...</div>
                </div>
            `;
        } else {
            overlay.innerHTML = `
                <div class="auth-modal-card feedback-modal-card">
                    <div class="auth-modal-header">
                        <h3>フィードバックを送る</h3>
                        <button type="button" id="fb-modal-close-btn" class="auth-modal-close" aria-label="閉じる">✕</button>
                    </div>
                    <form id="fb-send-form" style="display:flex;flex-direction:column;gap:10px;">
                        <label class="auth-field">
                            <span>種類</span>
                            <select id="fb-category" class="auth-input">
                                <option value="評価・感想">評価・感想</option>
                                <option value="機能の要望">こういう機能がほしい</option>
                                <option value="不具合報告">不具合報告</option>
                            </select>
                        </label>
                        <div class="auth-field">
                            <span>評価</span>
                            <div class="feedback-stars" id="fb-star-group" role="radiogroup" aria-label="評価">
                                <button type="button" class="feedback-star-btn is-active" data-value="1" aria-label="1つ星">★</button>
                                <button type="button" class="feedback-star-btn is-active" data-value="2" aria-label="2つ星">★</button>
                                <button type="button" class="feedback-star-btn is-active" data-value="3" aria-label="3つ星">★</button>
                                <button type="button" class="feedback-star-btn is-active" data-value="4" aria-label="4つ星">★</button>
                                <button type="button" class="feedback-star-btn is-active" data-value="5" aria-label="5つ星">★</button>
                                <span id="fb-star-label" class="feedback-star-label">5 / 5</span>
                            </div>
                            <input type="hidden" id="fb-rating" value="5">
                        </div>
                        <label class="auth-field">
                            <span>メッセージ</span>
                            <textarea id="fb-message" class="auth-input" rows="4" placeholder="感想やほしい機能を書いてください" required></textarea>
                        </label>
                        <p id="fb-error-msg" class="auth-error"></p>
                        <button type="submit" id="fb-submit-btn" class="auth-submit-btn">送信する</button>
                    </form>
                </div>
            `;
        }

        document.body.appendChild(overlay);

        const closeBtn = overlay.querySelector('#fb-modal-close-btn');
        closeBtn.addEventListener('click', () => setOverlayOpen(overlay, false));
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) setOverlayOpen(overlay, false);
        });

        if (isAdmin) {
            const listEl = overlay.querySelector('#fb-inbox-list');
            try {
                const res = await fetch('/api/feedback');
                const data = await res.json().catch(() => ({}));
                if (!res.ok) {
                    listEl.textContent = data.error || '読み込みに失敗しました';
                    return;
                }
                const items = Array.isArray(data.feedbacks) ? data.feedbacks : [];
                if (items.length === 0) {
                    listEl.textContent = 'まだフィードバックはありません。';
                    return;
                }
                listEl.innerHTML = '';
                items.forEach((fb) => {
                    const card = document.createElement('div');
                    card.className = 'feedback-item';

                    const header = document.createElement('div');
                    header.className = 'feedback-item-header';

                    const meta = document.createElement('div');
                    meta.className = 'feedback-item-meta';

                    const userSpan = document.createElement('strong');
                    userSpan.style.color = 'var(--text-main)';
                    userSpan.textContent = fb.username;

                    const catSpan = document.createElement('span');
                    catSpan.className = 'feedback-badge';
                    catSpan.textContent = fb.category;

                    const rateSpan = document.createElement('span');
                    rateSpan.textContent = fb.rating ? `★${fb.rating}` : '';

                    const dateSpan = document.createElement('span');
                    dateSpan.textContent = fb.created_at || '';

                    meta.append(userSpan, catSpan, rateSpan, dateSpan);

                    const delBtn = document.createElement('button');
                    delBtn.type = 'button';
                    delBtn.className = 'feedback-delete-btn';
                    delBtn.textContent = '削除';
                    delBtn.addEventListener('click', async () => {
                        const delRes = await fetch(`/api/feedback/${encodeURIComponent(fb.id)}`, { method: 'DELETE' });
                        if (delRes.ok) {
                            card.remove();
                            if (listEl.children.length === 0) {
                                listEl.textContent = 'まだフィードバックはありません。';
                            }
                            showShortcutToast('フィードバックを削除しました');
                        }
                    });

                    header.append(meta, delBtn);

                    const body = document.createElement('p');
                    body.className = 'feedback-item-message';
                    body.textContent = fb.message;

                    card.append(header, body);
                    listEl.appendChild(card);
                });
            } catch (_) {
                listEl.textContent = '通信エラーが発生しました';
            }
        } else {
            const ratingInput = overlay.querySelector('#fb-rating');
            const starLabel = overlay.querySelector('#fb-star-label');
            const starButtons = overlay.querySelectorAll('.feedback-star-btn');

            const renderStars = (val) => {
                starButtons.forEach((btn) => {
                    btn.classList.toggle('is-active', Number(btn.dataset.value) <= val);
                });
                starLabel.textContent = `${val} / 5`;
            };

            starButtons.forEach((btn) => {
                btn.addEventListener('click', () => {
                    const val = Number(btn.dataset.value);
                    ratingInput.value = String(val);
                    renderStars(val);
                });
                btn.addEventListener('mouseenter', () => {
                    renderStars(Number(btn.dataset.value));
                });
            });

            const starGroup = overlay.querySelector('#fb-star-group');
            starGroup.addEventListener('mouseleave', () => {
                renderStars(Number(ratingInput.value));
            });

            const form = overlay.querySelector('#fb-send-form');
            const submitBtn = overlay.querySelector('#fb-submit-btn');
            const errEl = overlay.querySelector('#fb-error-msg');
            form.addEventListener('submit', async (e) => {
                e.preventDefault();
                errEl.textContent = '';
                submitBtn.disabled = true;
                try {
                    const res = await fetch('/api/feedback', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            category: overlay.querySelector('#fb-category').value,
                            rating: Number(ratingInput.value),
                            message: overlay.querySelector('#fb-message').value
                        })
                    });
                    const data = await res.json().catch(() => ({}));
                    if (!res.ok) {
                        errEl.textContent = data.error || '送信に失敗しました';
                        return;
                    }
                    setOverlayOpen(overlay, false);
                    showShortcutToast('フィードバックを送信しました');
                } catch (_) {
                    errEl.textContent = '通信エラーが発生しました';
                } finally {
                    submitBtn.disabled = false;
                }
            });
        }
    }

    function toggleShortcutHelpModal() {
        const currentPageKey = getCurrentPageKey();
        let overlay = document.getElementById('app-shortcut-help-modal');
        if (overlay) {
            const nextOpen = !isOverlayOpen(overlay);
            setOverlayOpen(overlay, nextOpen);
            if (nextOpen) {
                if (typeof overlay._syncTabs === 'function') {
                    overlay._syncTabs(currentPageKey);
                }
                const closeBtn = overlay.querySelector('#close-shortcut-help-btn');
                if (closeBtn) closeBtn.focus();
            }
            return;
        }

        overlay = document.createElement('div');
        overlay.id = 'app-shortcut-help-modal';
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
            global: {
                label: '共通',
                items: isStandaloneViewer()
                    ? [
                        ['コピー', 'Ctrl + C'],
                        ['全選択', 'Ctrl + A'],
                        ['キー一覧開閉', 'F1 / Ctrl + F1'],
                        ['再読み込み', 'F5']
                    ]
                    : [
                        ['コピー', 'Ctrl + C'],
                        ['切り取り', 'Ctrl + X'],
                        ['貼り付け', 'Ctrl + V'],
                        ['全選択', 'Ctrl + A'],
                        ['元に戻す', 'Ctrl + Z'],
                        ['やり直し', 'Ctrl + Y / Ctrl + Shift + Z'],
                        ['保存', 'Ctrl + S'],
                        ['検索欄へ移動', 'Ctrl + F / Ctrl + F3'],
                        ['クイック画面切替', 'Ctrl + P'],
                        ...APP_PAGES.map(p => [`${p.label}へ`, p.shortcut]),
                        ['キー一覧開閉', 'F1 / Ctrl + F1'],
                        ['タイトル編集へ', 'F2'],
                        ['再読み込み', 'F5']
                    ]
            },
            home: {
                label: 'Home',
                items: [
                    ['タイトル欄へ移動', 'Ctrl + Shift + 1'],
                    ['サブタイトル欄へ移動', 'Ctrl + Shift + 2'],
                    ['著者名欄へ移動', 'Ctrl + Shift + 3'],
                    ['ジャンル欄へ移動', 'Ctrl + Shift + 4'],
                    ['タグ欄へ移動', 'Ctrl + Shift + 5'],
                    ['あらすじ欄へ移動', 'Ctrl + Shift + 6'],
                    ['表紙画像を選択', 'Ctrl + Shift + I'],
                    ['表紙画像を解除', 'Ctrl + Shift + Backspace'],
                    ['ステータス切替', 'Ctrl + Shift + S'],
                    ['話数ごとの統計 開閉', 'Ctrl + Shift + E'],
                    ['キャラクター一覧 開閉', 'Ctrl + Shift + C'],
                    ['保存して物語を読む', 'Ctrl + Enter']
                ]
            },
            library: {
                label: '公開ライブラリ',
                items: [
                    ['検索欄へ移動', '/ または Ctrl + K / Ctrl + F'],
                    ['先頭の検索結果を読む', 'Enter (検索欄で)'],
                    ['検索をクリア／検索欄を閉じる', 'Esc'],
                    ['公開ライブラリへ移動', 'Alt + 6'],
                    ['キー一覧を開く', 'F1 / Ctrl + F1']
                ]
            },
            create: {
                label: 'Create',
                items: [
                    ['入力欄へ移動', 'Ctrl + I'],
                    ['テキスト追加', 'Enter'],
                    ['選択カードの下に挿入', 'Ctrl + Enter'],
                    ['改行', 'Shift + Enter'],
                    ['話者切替 (1〜9番)', 'Ctrl + 1〜9'],
                    ['種類切替 (セリフ/心/地/SYS)', 'Ctrl + Shift + S / T / N / Y'],
                    ['ルビ挿入', 'Ctrl + R'],
                    ['鍵括弧・丸括弧挿入', 'Ctrl + [ / ]'],
                    ['区切り線挿入', 'Ctrl + Shift + D'],
                    ['カード選択移動', 'Alt + ↑ / ↓'],
                    ['選択カード編集', 'Enter (カード選択中)'],
                    ['カード順番入替', 'Ctrl + Shift + ↑ / ↓'],
                    ['カード複製', 'Ctrl + D'],
                    ['カード削除', 'Ctrl + Backspace'],
                    ['全章検索・一括置換', 'Ctrl + H'],
                    ['章の切替', 'Ctrl + PageUp / PageDown'],
                    ['新規章を追加', 'Ctrl + Alt + N'],
                    ['末尾の章を削除', 'Delete']
                ]
            },
            character: {
                label: 'Character',
                items: [
                    ['キャラクター選択移動', 'Alt + ↑ / ↓'],
                    ['表示順を入れ替え', 'Ctrl + Shift + ↑ / ↓'],
                    ['新規人物を追加', 'Ctrl + Alt + N'],
                    ['新規プレファブを追加', 'Ctrl + Alt + P'],
                    ['選択キャラクターを複製', 'Ctrl + D'],
                    ['吹き出しの左右切替', 'Ctrl + Shift + L'],
                    ['カットイン有効/無効切替', 'Ctrl + Shift + C'],
                    ['カットイン再生 / 色変更', 'Ctrl + Shift + R'],
                    ['アイコン画像を選択', 'Ctrl + Shift + I'],
                    ['アイコン画像をトリミング', 'Ctrl + Shift + E'],
                    ['アイコン画像を解除', 'Ctrl + Shift + Backspace'],
                    ['設定グループを追加', 'Ctrl + Shift + A'],
                    ['末尾のデータを削除', 'Delete']
                ]
            },
            viewer: {
                label: 'Viewer',
                items: [
                    ['オート再生 開始 / 停止', 'Space'],
                    ['次のセリフへ / 即時表示', 'Enter / →'],
                    ['表示方式切替 (1文字/一気)', 'Ctrl + Shift + M'],
                    ['文字送り速度 遅く / 速く', 'Ctrl + Shift + [ / ]'],
                    ['最初からオート再生', 'Ctrl + Shift + R'],
                    ['前 / 次の章へ移動', 'Alt + ↑ / ↓'],
                    ['章メニュー開閉', 'Ctrl + Shift + C'],
                    ['サイドメニュー開閉', 'Ctrl + Shift + P'],
                    ['タイトル画面へ戻る', 'Ctrl + Shift + T']
                ]
            }
        };

        overlay.innerHTML = `
            <div style="width:100%;max-width:440px;background:#0f172a;border:1px solid #334155;border-radius:14px;padding:16px 18px;display:flex;flex-direction:column;gap:10px;box-shadow:0 20px 50px rgba(0,0,0,0.7);">
                <div style="display:flex;justify-content:space-between;align-items:center;">
                    <strong style="font-size:14px;color:#f8fafc;">ショートカット一覧</strong>
                    <button type="button" id="close-shortcut-help-btn" style="border:1px solid #334155;border-radius:6px;background:#1e293b;color:#cbd5e1;padding:4px 10px;font-size:11px;cursor:pointer;">閉じる (Esc)</button>
                </div>
                <div id="shortcut-help-tabs" style="display:flex;gap:6px;"></div>
                <div id="shortcut-help-list" style="display:flex;flex-direction:column;gap:5px;max-height:60vh;overflow-y:auto;padding-right:2px;"></div>
            </div>
        `;

        const tabsEl = overlay.querySelector('#shortcut-help-tabs');
        const listEl = overlay.querySelector('#shortcut-help-list');

        function renderTab(tabKey) {
            const group = shortcutGroups[tabKey] || shortcutGroups.global;
            listEl.innerHTML = group.items.map(([label, keys]) => `
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 10px;border-radius:6px;background:rgba(255,255,255,0.03);font-size:12px;">
                    <span style="color:#e2e8f0;">${label}</span>
                    <kbd style="padding:2px 7px;border-radius:5px;background:#1e293b;border:1px solid #475569;color:#a5b4fc;font-family:monospace;font-size:11px;white-space:nowrap;">${keys}</kbd>
                </div>
            `).join('');

            tabsEl.querySelectorAll('[data-sc-tab]').forEach(btn => {
                const active = btn.dataset.scTab === tabKey;
                btn.style.background = active ? 'rgba(99, 102, 241, 0.25)' : '#1e293b';
                btn.style.border = active ? '1px solid #818cf8' : '1px solid #334155';
                btn.style.color = active ? '#f8fafc' : '#94a3b8';
            });
            listEl.scrollTop = 0;
        }

        function syncTabs(pageKey) {
            const tabKeys = pageKey !== 'global' && shortcutGroups[pageKey]
                ? [pageKey, 'global']
                : ['global'];

            tabsEl.innerHTML = tabKeys.map(k => `
                <button type="button" data-sc-tab="${k}" style="flex:1;padding:6px 10px;border-radius:8px;font-size:12px;font-weight:bold;cursor:pointer;transition:all 0.15s;">${shortcutGroups[k].label}</button>
            `).join('');

            tabsEl.querySelectorAll('[data-sc-tab]').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    renderTab(btn.dataset.scTab);
                });
            });

            renderTab(tabKeys[0]);
        }

        overlay._syncTabs = syncTabs;

        const closeBtn = overlay.querySelector('#close-shortcut-help-btn');
        if (closeBtn) {
            closeBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                setOverlayOpen(overlay, false);
            });
        }

        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) {
                setOverlayOpen(overlay, false);
            }
        });

        document.body.appendChild(overlay);
        syncTabs(currentPageKey);
        if (closeBtn) closeBtn.focus();
    }

    function openQuickSwitchModal() {
        if (isStandaloneViewer()) return;

        let overlay = document.getElementById('app-quick-switch-modal');
        if (overlay) {
            setOverlayOpen(overlay, true);
            const inp = overlay.querySelector('input');
            if (inp) {
                inp.value = '';
                inp.dispatchEvent(new Event('input'));
                inp.focus();
            }
            return;
        }

        overlay = document.createElement('div');
        overlay.id = 'app-quick-switch-modal';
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
        });

        overlay.innerHTML = `
            <div style="width:100%;max-width:380px;background:#0f172a;border:1px solid #4f46e5;border-radius:12px;padding:12px;display:flex;flex-direction:column;gap:8px;box-shadow:0 20px 50px rgba(0,0,0,0.75);">
                <input type="text" placeholder="移動先を入力..." style="width:100%;padding:8px 10px;border-radius:8px;border:1px solid #334155;background:#1e293b;color:#f8fafc;font-size:13px;">
                <div class="qs-list" style="display:flex;flex-direction:column;gap:4px;"></div>
            </div>
        `;

        const input = overlay.querySelector('input');
        const listEl = overlay.querySelector('.qs-list');
        let selectedIdx = 0;
        let filtered = [...APP_PAGES];

        function renderList() {
            listEl.innerHTML = '';
            filtered.forEach((p, idx) => {
                const row = document.createElement('div');
                Object.assign(row.style, {
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '7px 10px',
                    borderRadius: '7px',
                    background: idx === selectedIdx ? 'rgba(99, 102, 241, 0.28)' : 'transparent',
                    border: idx === selectedIdx ? '1px solid #818cf8' : '1px solid transparent',
                    boxShadow: idx === selectedIdx ? '0 0 0 2px rgba(129, 140, 248, 0.25)' : 'none',
                    color: '#f8fafc',
                    fontSize: '12.5px',
                    cursor: 'pointer'
                });
                row.innerHTML = `
                    <span>${p.label}</span>
                    <span style="font-size:10.5px;color:#94a3b8;font-family:monospace;">${p.shortcut}</span>
                `;
                row.addEventListener('click', () => navigateWithId(p.url));
                listEl.appendChild(row);
            });
        }

        input.addEventListener('input', () => {
            const q = input.value.trim().toLowerCase();
            filtered = APP_PAGES.filter(p => p.label.toLowerCase().includes(q));
            selectedIdx = 0;
            renderList();
        });

        input.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowDown') {
                e.preventDefault();
                if (filtered.length > 0) {
                    selectedIdx = (selectedIdx + 1) % filtered.length;
                    renderList();
                }
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                if (filtered.length > 0) {
                    selectedIdx = (selectedIdx - 1 + filtered.length) % filtered.length;
                    renderList();
                }
            } else if (e.key === 'Enter') {
                e.preventDefault();
                if (filtered[selectedIdx]) {
                    navigateWithId(filtered[selectedIdx].url);
                }
            } else if (e.key === 'Escape') {
                e.preventDefault();
                e.stopPropagation();
                setOverlayOpen(overlay, false);
            }
        });

        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) setOverlayOpen(overlay, false);
        });

        document.body.appendChild(overlay);
        renderList();
        input.focus();
    }

    document.addEventListener('click', (e) => {
        if (e.target.closest('#header-feedback-btn')) {
            openFeedbackModal();
            return;
        }
        if (e.target.closest('#header-shortcut-btn')) {
            toggleShortcutHelpModal();
            return;
        }
        if (e.target.closest('#header-auth-login-btn')) {
            openAuthModal('login', false);
            return;
        }
        if (e.target.closest('#header-auth-logout-btn')) {
            logout();
        }
    });

    window.addEventListener('keydown', (e) => {
        const isMod = e.ctrlKey || e.metaKey;
        const active = document.activeElement;
        const key = e.key.toLowerCase();

        if (e.key === 'Escape') {
            const authModal = document.getElementById('app-auth-modal');
            if (isOverlayOpen(authModal)) {
                e.preventDefault();
                e.stopPropagation();
                if (!authModal._required) {
                    setOverlayOpen(authModal, false);
                }
                return;
            }
            const fbModal = document.getElementById('app-feedback-modal');
            if (isOverlayOpen(fbModal)) {
                e.preventDefault();
                e.stopPropagation();
                setOverlayOpen(fbModal, false);
                return;
            }
            const helpModal = document.getElementById('app-shortcut-help-modal');
            if (isOverlayOpen(helpModal)) {
                e.preventDefault();
                e.stopPropagation();
                setOverlayOpen(helpModal, false);
                return;
            }
            const qsModal = document.getElementById('app-quick-switch-modal');
            if (isOverlayOpen(qsModal)) {
                e.preventDefault();
                e.stopPropagation();
                setOverlayOpen(qsModal, false);
                return;
            }
        }

        const authModal = document.getElementById('app-auth-modal');
        if (isOverlayOpen(authModal)) {
            return;
        }

        if (e.key === 'F1') {
            e.preventDefault();
            e.stopPropagation();
            toggleShortcutHelpModal();
            return;
        }

        const fbModal = document.getElementById('app-feedback-modal');
        const helpModal = document.getElementById('app-shortcut-help-modal');
        const qsModal = document.getElementById('app-quick-switch-modal');
        if (isOverlayOpen(fbModal) || isOverlayOpen(helpModal) || isOverlayOpen(qsModal)) {
            return;
        }

        if (e.key === 'F2') {
            const target = document.getElementById('input-chapter-title')
                || document.getElementById('input-name')
                || document.getElementById('input-title');
            if (target && !target.hidden) {
                e.preventDefault();
                target.focus();
                if (typeof target.select === 'function') target.select();
            }
            return;
        }

        if (e.altKey && !isMod && !e.shiftKey) {
            const digit = getAltDigit(e);
            if (digit !== null) {
                const targetPage = APP_PAGES.find(p => p.digit === digit);
                if (targetPage) {
                    e.preventDefault();
                    e.stopPropagation();
                    navigateWithId(targetPage.url);
                    return;
                }
            }
        }

        if (!isMod || e.altKey) return;

        if (!e.shiftKey && key === 's') {
            e.preventDefault();
            if (isEditableElement(active)) {
                active.dispatchEvent(new Event('input', { bubbles: true }));
                active.dispatchEvent(new Event('change', { bubbles: true }));
            }
            document.dispatchEvent(new CustomEvent('app:save'));
            showShortcutToast('保存しました (Ctrl + S)');
            return;
        }

        if (!e.shiftKey && key === 'p') {
            e.preventDefault();
            openQuickSwitchModal();
            return;
        }

        if (!e.shiftKey && key === 'f') {
            const searchInput = document.getElementById('tree-search-input')
                || document.getElementById('char-drawer-search')
                || document.querySelector('input[type="search"]');
            if (searchInput) {
                e.preventDefault();
                searchInput.focus();
                searchInput.select();
            }
            return;
        }

        if (isEditableElement(active) && !(active.id === 'script-input' && active.value === '')) {
            return;
        }

        if (!e.shiftKey && key === 'z') {
            if (undo()) {
                e.preventDefault();
                showShortcutToast('元に戻す (Ctrl + Z)');
            }
        } else if ((!e.shiftKey && key === 'y') || (e.shiftKey && key === 'z')) {
            if (redo()) {
                e.preventDefault();
                showShortcutToast('やり直し (Ctrl + Y)');
            }
        }
    }, true);

    window.AppAuth = {
        getUser: () => currentUser,
        refresh: fetchAuthState,
        openModal: openAuthModal,
        logout
    };

    window.AppUndo = {
        save: pushHistory,
        undo,
        redo,
        onRestore(callback) {
            if (typeof callback === 'function') {
                restoreCallbacks.push(callback);
            }
        },
        setHandlers({ onUndo, onRedo } = {}) {
            customUndoHandler = typeof onUndo === 'function' ? onUndo : null;
            customRedoHandler = typeof onRedo === 'function' ? onRedo : null;
            if (customUndoHandler) {
                historyStack.length = 0;
                redoStack.length = 0;
            }
        }
    };

    window.AppShortcuts = {
        toast: showShortcutToast,
        openHelp: toggleShortcutHelpModal,
        openQuickSwitch: openQuickSwitchModal,
        isModalOpen: () => window.AppUtils.isGlobalModalOpen()
    };

    window.AppUtils = {
        hexToRgba(hex, alpha = 1) {
            const clean = String(hex || '#818CF8').replace('#', '');
            const r = parseInt(clean.substring(0, 2), 16) || 129;
            const g = parseInt(clean.substring(2, 4), 16) || 140;
            const b = parseInt(clean.substring(4, 6), 16) || 248;
            return `rgba(${r}, ${g}, ${b}, ${alpha})`;
        },

        getShortLabel(name, fallback = '？') {
            const t = String(name || '').trim();
            return t ? t.slice(0, 2) : fallback;
        },

        escapeHtml(str) {
            return String(str || '')
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;');
        },

        applySavedCharacterOrder(novelId, list) {
            try {
                const raw = localStorage.getItem(`novel_char_order_${novelId || 'default'}`);
                if (!raw) return list;
                const orderIds = JSON.parse(raw);
                if (!Array.isArray(orderIds) || orderIds.length === 0) return list;
                const orderMap = new Map(orderIds.map((id, idx) => [String(id), idx]));
                return [...list].sort((a, b) => {
                    const ia = orderMap.has(String(a.id)) ? orderMap.get(String(a.id)) : Number.MAX_SAFE_INTEGER;
                    const ib = orderMap.has(String(b.id)) ? orderMap.get(String(b.id)) : Number.MAX_SAFE_INTEGER;
                    return ia - ib;
                });
            } catch {
                return list;
            }
        },

        async resizeImage(source, {
            maxWidth = 1200,
            maxHeight = 1200,
            mimeType = 'image/webp',
            quality = 0.82
        } = {}) {
            if (!source) return '';

            const img = new Image();
            const objectUrl = (source instanceof Blob) ? URL.createObjectURL(source) : null;

            try {
                await new Promise((resolve, reject) => {
                    img.onload = resolve;
                    img.onerror = () => reject(new Error('画像の読み込みに失敗しました'));
                    img.src = objectUrl || source;
                });

                let { width, height } = img;
                const ratio = Math.min(maxWidth / width, maxHeight / height, 1);
                width = Math.max(1, Math.round(width * ratio));
                height = Math.max(1, Math.round(height * ratio));

                const canvas = document.createElement('canvas');
                canvas.width = width;
                canvas.height = height;

                const ctx = canvas.getContext('2d');
                ctx.imageSmoothingEnabled = true;
                ctx.imageSmoothingQuality = 'high';
                ctx.drawImage(img, 0, 0, width, height);

                let result = canvas.toDataURL(mimeType, quality);

                if (mimeType === 'image/webp' && !result.startsWith('data:image/webp')) {
                    result = canvas.toDataURL('image/jpeg', quality);
                }

                return result;
            } finally {
                if (objectUrl) {
                    URL.revokeObjectURL(objectUrl);
                }
            }
        },

        getPrefabColor(charId, num = 1, baseHex = '#64748B') {
            const clean = String(baseHex || '#64748B').replace('#', '');
            const r = (parseInt(clean.substring(0, 2), 16) || 100) / 255;
            const g = (parseInt(clean.substring(2, 4), 16) || 116) / 255;
            const b = (parseInt(clean.substring(4, 6), 16) || 139) / 255;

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

            const baseHue = Math.round(h * 360);
            const n = Math.max(1, Number(num) || 1);

            const hueOffsets = [0, 10, -10, 16, -16];
            const hue = (baseHue + hueOffsets[(n - 1) % hueOffsets.length] + 360) % 360;

            const sat = Math.min(Math.max(Math.round(s * 100), 18), 30);

            const lightOffsets = [0, 5, -5, 8, -8];
            const baseLight = Math.min(Math.max(Math.round(l * 100), 38), 46);
            const light = Math.min(Math.max(baseLight + lightOffsets[(n - 1) % lightOffsets.length], 30), 54);

            if (window.AppTheme && typeof window.AppTheme.hslToHex === 'function') {
                return window.AppTheme.hslToHex(hue, sat, light);
            }
            const sNorm = sat / 100;
            const lNorm = light / 100;
            const a = sNorm * Math.min(lNorm, 1 - lNorm);
            const f = n => {
                const k = (n + hue / 30) % 12;
                const c = lNorm - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
                return Math.round(255 * c).toString(16).padStart(2, '0');
            };
            return `#${f(0)}${f(8)}${f(4)}`;
        },

        isGlobalModalOpen() {
            return isOverlayOpen(document.getElementById('app-shortcut-help-modal'))
                || isOverlayOpen(document.getElementById('app-quick-switch-modal'))
                || isOverlayOpen(document.getElementById('app-auth-modal'))
                || isOverlayOpen(document.getElementById('app-feedback-modal'));
        },

        getTitleGradient(baseHex = '#9D4EDD') {
            const clean = String(baseHex || '#9D4EDD').replace('#', '');
            const r = (parseInt(clean.substring(0, 2), 16) || 157) / 255;
            const g = (parseInt(clean.substring(2, 4), 16) || 78) / 255;
            const b = (parseInt(clean.substring(4, 6), 16) || 221) / 255;

            const max = Math.max(r, g, b);
            const min = Math.min(r, g, b);
            let h = 0, s = 0;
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

            const baseHue = Math.round(h * 360);
            const endHue = (baseHue + 40) % 360;
            const sat = Math.max(Math.round(s * 100), 70);
            const light = Math.min(Math.max(Math.round(l * 100), 55), 68);

            const startColor = `hsl(${baseHue}, ${sat}%, ${light}%)`;
            const endColor = `hsl(${endHue}, ${Math.min(sat + 10, 95)}%, ${Math.min(light + 6, 76)}%)`;
            return `linear-gradient(135deg, ${startColor}, ${endColor})`;
        }
    };

    document.addEventListener('DOMContentLoaded', async () => {
        if (isStandaloneViewer()) return;

        const headerSlot = document.getElementById('header-slot');
        if (headerSlot) {
            try {
                const res = await fetch('/components/header.html');
                if (res.ok) {
                    const headerTemplate = document.createElement('template');
                    headerTemplate.innerHTML = await res.text();
                    const pageNav = headerTemplate.content.querySelector('#header-page-nav');
                    const path = window.location.pathname;
                    if (pageNav && (path === '/' || path.includes('/main'))) {
                        pageNav.href = '/library/library.html';
                        pageNav.textContent = '公開ライブラリ';
                        pageNav.hidden = false;
                    } else if (pageNav && path.includes('/library')) {
                        pageNav.href = '/main/main.html';
                        pageNav.textContent = '作品一覧';
                        pageNav.hidden = false;
                    }
                    headerSlot.replaceChildren(headerTemplate.content.cloneNode(true));
                    await fetchAuthState();
                }
            } catch (e) {
                console.error('ヘッダーの読み込みに失敗しました', e);
            }
        } else {
            await fetchAuthState();
        }

        const sidebarSlot = document.getElementById('sidebar-slot');
        if (sidebarSlot) {
            try {
                const res = await fetch('/components/sidebar.html');
                if (res.ok) {
                    sidebarSlot.innerHTML = await res.text();
                    setupSidebarNavigation();
                }
            } catch (e) {
                console.error('サイドメニューの読み込みに失敗しました', e);
            }
        }

        const container = getTargetContainer();
        if (container && shouldUseAutoUndo() && typeof customUndoHandler !== 'function') {
            pushHistory();
            setTimeout(pushHistory, 600);

            const observer = new MutationObserver(() => {
                if (typeof customUndoHandler === 'function') {
                    observer.disconnect();
                    return;
                }
                schedulePushHistory(200);
            });
            observer.observe(container, {
                childList: true,
                subtree: true,
                attributes: true,
                attributeFilter: ['class', 'hidden', 'data-id', 'style']
            });

            container.addEventListener('change', () => {
                if (typeof customUndoHandler === 'function') return;
                schedulePushHistory(100);
            }, true);
        }
    });
})();

function setupSidebarNavigation() {
    const currentParams = new URLSearchParams(window.location.search);
    const novelId = currentParams.get('id');
    const currentPath = window.location.pathname;

    const buttons = document.querySelectorAll('#sidebar-slot .button[data-url]');
    buttons.forEach((button) => {
        const targetUrl = button.dataset.url;
        const dirPath = targetUrl.replace(/\/[^/]+$/, '/');

        if (currentPath === targetUrl || (dirPath !== '/' && currentPath.startsWith(dirPath))) {
            button.classList.add('is-active');
        }

        button.addEventListener('click', () => {
            if (targetUrl === '/main/main.html' || !novelId) {
                window.location.href = targetUrl;
            } else {
                window.location.href = `${targetUrl}?id=${encodeURIComponent(novelId)}`;
            }
        });
    });
}

window.AppTheme = {
    hslToHex(h, s, l) {
        const hue = ((h % 360) + 360) % 360;
        const sat = s / 100;
        const light = l / 100;
        const a = sat * Math.min(light, 1 - light);
        const f = n => {
            const k = (n + hue / 30) % 12;
            const color = light - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
            return Math.round(255 * color).toString(16).padStart(2, '0');
        };
        return `#${f(0)}${f(8)}${f(4)}`;
    },

    hexToHue(hex) {
        const clean = String(hex || '#6366f1').replace('#', '');
        const r = (parseInt(clean.substring(0, 2), 16) || 99) / 255;
        const g = (parseInt(clean.substring(2, 4), 16) || 102) / 255;
        const b = (parseInt(clean.substring(4, 6), 16) || 241) / 255;
        const max = Math.max(r, g, b), min = Math.min(r, g, b);
        if (max === min) return 239;
        const d = max - min;
        let h = 0;
        if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
        else if (max === g) h = ((b - r) / d + 2) / 6;
        else h = ((r - g) / d + 4) / 6;
        return Math.round(h * 360);
    },

    hexToRgba(hex, alpha) {
        const clean = String(hex || '#6366f1').replace('#', '');
        const r = parseInt(clean.substring(0, 2), 16) || 99;
        const g = parseInt(clean.substring(2, 4), 16) || 102;
        const b = parseInt(clean.substring(4, 6), 16) || 241;
        return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    },

    resolve(novel, fallbackHex = '#6366f1') {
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
        const h = typeof cfg.hueShift === 'number'
            ? cfg.hueShift
            : this.hexToHue((novel && novel.theme_color) || fallbackHex);

        return {
            h,
            mainHex: this.hslToHex(h, 80, 65),
            genreHex: this.hslToHex(h, 85, 76),
            subHex: this.hslToHex(h + 32, 82, 60),
            deepHex: this.hslToHex(h - 24, 78, 58),
            titleFlow: Boolean(cfg.titleFlow || cfg.titleAnim === 'flow'),
            titleShine: Boolean(cfg.titleShine || cfg.titleAnim === 'shine'),
            btnFlow: Boolean(cfg.btnFlow || cfg.btnAnim === 'flow'),
            btnShine: Boolean(cfg.btnShine || cfg.btnAnim === 'shine')
        };
    },

    applyTo(novel, { genreEl, titleEl, btnEl, fallbackHex } = {}) {
        const t = this.resolve(novel, fallbackHex);

        if (genreEl) {
            genreEl.style.color = t.genreHex;
        }
        if (titleEl) {
            titleEl.classList.add('theme-title-text');
            titleEl.classList.toggle('anim-flow', t.titleFlow);
            titleEl.classList.toggle('anim-shine', t.titleShine);
            titleEl.style.background = `linear-gradient(45deg, ${t.deepHex}, ${t.subHex}, ${t.mainHex})`;
            titleEl.style.backgroundClip = 'text';
            titleEl.style.webkitBackgroundClip = 'text';
            titleEl.style.color = 'transparent';
            titleEl.style.webkitTextFillColor = 'transparent';
        }
        if (btnEl) {
            btnEl.classList.add('theme-action-btn');
            btnEl.classList.toggle('anim-flow', t.btnFlow);
            btnEl.classList.toggle('anim-shine', t.btnShine);
            btnEl.style.background = `linear-gradient(135deg, ${t.deepHex} 0%, ${t.subHex} 100%)`;
            btnEl.style.boxShadow = `0 4px 20px ${this.hexToRgba(t.deepHex, 0.42)}`;
        }
        return t;
    }
};
