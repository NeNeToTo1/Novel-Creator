(() => {
    function escapeHtml(value) {
        return String(value || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function formatText(value) {
        const html = escapeHtml(String(value || '').replace(/\r\n?/g, '\n'))
            .replace(
                /[｜|]([^｜|《》\n]+)《([^《》｜|\n]+?)(?:[｜|](#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})))?》/g,
                (_, base, reading, color) =>
                    `<ruby>${base}<rt${color ? ` style="color:${color};"` : ''}>${reading}</rt></ruby>`
            )
            .replace(
                /[｛{](#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}))[｜|]([^｝}\n]*)[｝}]/g,
                '<span style="color:$1;">$2</span>'
            )
            .replace(/[｛{]通常色[｜|]([^｝}\n]*)[｝}]/g, '$1');
        return html.replace(/\n/g, '<br>');
    }

    function fitLabel(element, text) {
        if (!element) return;
        const label = String(text || '').trim() || '人';
        const span = document.createElement('span');
        span.className = 'avatar-fallback-label';
        span.textContent = label;
        element.replaceChildren(span);

        function adjustFontSize() {
            if (!element.isConnected || !span.isConnected) return;
            const maxSize = 24;
            const minSize = 6;
            const availableWidth = element.clientWidth * 0.8;
            const availableHeight = element.clientHeight * 0.62;
            let fontSize = maxSize;
            span.style.fontSize = `${fontSize}px`;

            if (availableWidth && availableHeight) {
                while (
                    fontSize > minSize &&
                    (span.scrollWidth > availableWidth || span.scrollHeight > availableHeight)
                ) {
                    fontSize -= 1;
                    span.style.fontSize = `${fontSize}px`;
                }
                if (span.scrollWidth > availableWidth) {
                    fontSize = Math.max(minSize, Math.floor(fontSize * availableWidth / span.scrollWidth));
                    span.style.fontSize = `${fontSize}px`;
                }
            } else {
                const characterCount = Array.from(label).length;
                fontSize = Math.max(minSize, Math.min(maxSize, Math.floor(maxSize * 3 / characterCount)));
                span.style.fontSize = `${fontSize}px`;
            }
        }

        adjustFontSize();
        window.requestAnimationFrame(adjustFontSize);
    }

    function init() {
        if (window.__textFormattingInitialized) return;
        window.__textFormattingInitialized = true;

        const toolbar = document.createElement('div');
        toolbar.className = 'text-format-toolbar';
        toolbar.id = 'text-format-toolbar';
        toolbar.hidden = true;

        const colorInput = document.createElement('input');
        colorInput.type = 'color';
        colorInput.value = '#ffffff';
        colorInput.setAttribute('aria-label', '文字色');
        colorInput.title = '文字色';

        const colorButton = document.createElement('button');
        colorButton.type = 'button';
        colorButton.className = 'text-format-btn';
        colorButton.textContent = '色';
        colorButton.title = '選択した文字に色をつける';

        const normalButton = document.createElement('button');
        normalButton.type = 'button';
        normalButton.className = 'text-format-btn';
        normalButton.textContent = '標準色';
        normalButton.title = '選択した文字を通常色に戻す';

        const rubyButton = document.createElement('button');
        rubyButton.type = 'button';
        rubyButton.className = 'text-format-btn';
        rubyButton.textContent = 'ルビ';
        rubyButton.title = '選択した文字にルビをつける';

        toolbar.append(colorInput, colorButton, normalButton, rubyButton);
        document.body.appendChild(toolbar);

        let activeField = null;
        let selectionStart = 0;
        let selectionEnd = 0;

        function isRichTextField(element) {
            return element instanceof HTMLElement &&
                element.matches('[data-rich-text]') &&
                (element.tagName === 'INPUT' || element.tagName === 'TEXTAREA');
        }

        function captureSelection(field = activeField) {
            if (!field) return;
            activeField = field;
            selectionStart = field.selectionStart ?? 0;
            selectionEnd = field.selectionEnd ?? selectionStart;
            const hasSelection = selectionEnd > selectionStart;
            colorInput.disabled = !hasSelection;
            colorButton.disabled = !hasSelection;
            normalButton.disabled = !hasSelection;
            rubyButton.disabled = !hasSelection;
        }

        function positionToolbar() {
            if (!activeField || toolbar.hidden || !activeField.isConnected) return;
            const rect = activeField.getBoundingClientRect();
            const toolbarRect = toolbar.getBoundingClientRect();
            const left = Math.max(8, Math.min(window.innerWidth - toolbarRect.width - 8, rect.left));
            const below = rect.bottom + 6;
            const top = below + toolbarRect.height <= window.innerHeight - 8
                ? below
                : Math.max(8, rect.top - toolbarRect.height - 6);
            toolbar.style.left = `${left}px`;
            toolbar.style.top = `${top}px`;
        }

        function showToolbar(field) {
            activeField = field;
            captureSelection(field);
            toolbar.hidden = false;
            positionToolbar();
        }

        function hideToolbar() {
            toolbar.hidden = true;
            activeField = null;
            selectionStart = 0;
            selectionEnd = 0;
        }

        function replaceSelection(replacement) {
            if (!activeField || selectionStart === selectionEnd) return;
            const selectedText = activeField.value.slice(selectionStart, selectionEnd);
            if (!selectedText || /[\r\n]/.test(selectedText)) {
                window.alert('改行を含めずに文字を選択してください');
                return;
            }

            activeField.dispatchEvent(new CustomEvent('text-formatting:beforechange', { bubbles: true }));
            const replacementText = replacement(selectedText);
            activeField.setRangeText(replacementText, selectionStart, selectionEnd, 'end');
            activeField.focus();
            const cursor = selectionStart + replacementText.length;
            activeField.setSelectionRange(cursor, cursor);
            selectionStart = activeField.selectionStart;
            selectionEnd = activeField.selectionEnd;
            activeField.dispatchEvent(new Event('input', { bubbles: true }));
            captureSelection(activeField);
            positionToolbar();
        }

        document.addEventListener('focusin', event => {
            if (isRichTextField(event.target)) showToolbar(event.target);
        });

        ['keyup', 'mouseup', 'select', 'input'].forEach(type => {
            document.addEventListener(type, event => {
                if (event.target === activeField) {
                    captureSelection(activeField);
                    positionToolbar();
                }
            });
        });

        document.addEventListener('focusout', () => {
            setTimeout(() => {
                if (
                    document.activeElement !== activeField &&
                    !toolbar.contains(document.activeElement) &&
                    !isRichTextField(document.activeElement)
                ) {
                    hideToolbar();
                }
            }, 0);
        });

        document.addEventListener('pointerdown', event => {
            if (!toolbar.contains(event.target) && !isRichTextField(event.target)) hideToolbar();
        });

        toolbar.addEventListener('pointerdown', event => {
            if (event.target !== colorInput) event.preventDefault();
        });

        colorButton.addEventListener('click', () => {
            replaceSelection(text => `｛${colorInput.value}｜${text}｝`);
        });

        normalButton.addEventListener('click', () => {
            replaceSelection(text => `｛通常色｜${text}｝`);
        });

        rubyButton.addEventListener('click', () => {
            if (!activeField || selectionStart === selectionEnd) return;
            const base = activeField.value.slice(selectionStart, selectionEnd);
            const reading = window.prompt('ルビを入力してください');
            if (reading === null || !reading.trim()) return;
            if (/[｜|《》\r\n]/.test(base) || /[｜|《》\r\n]/.test(reading)) {
                window.alert('ルビには「｜」「《」「》」や改行を使えません');
                return;
            }
            replaceSelection(text => `｜${text}《${reading.trim()}》`);
        });

        document.addEventListener('scroll', positionToolbar, true);
        window.addEventListener('resize', positionToolbar);
        window.TextFormatting = { formatText, fitLabel, init };
    }

    window.TextFormatting = { formatText, fitLabel, init };
})();
