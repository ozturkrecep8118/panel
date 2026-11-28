const escapeHtml = (value) => String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const escapeBlock = (value) => String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/\*/g, '&#42;')
    .replace(/_/g, '&#95;')
    .replace(/`/g, '&#96;');

const inline = (text) =>
    escapeHtml(text)
        .replace(/`([^`]+)`/g, '<code>$1</code>')
        .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
        .replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, '$1<em>$2</em>')
        .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');

export function renderMarkdown(source) {
    const text = String(source || '');

    if (text.includes('```')) {
        const parts = text.split(/```/);
        let html = '';
        for (let i = 0; i < parts.length; i += 1) {
            if (i % 2 === 0) {
                html += blocks(parts[i]);
            } else {
                const code = parts[i].replace(/^\n+/, '').replace(/\n+$/, '');
                html += `<pre class="chat-code">${escapeBlock(code)}</pre>`;
            }
        }
        return html;
    }

    return blocks(text);
}

function blocks(text) {
    const lines = String(text).split('\n');
    const out = [];
    let list = [];
    let paragraph = [];

    const flushList = () => {
        if (list.length) {
            out.push(`<ul class="chat-markdown-list">${list.map((item) => `<li>${item}</li>`).join('')}</ul>`);
            list = [];
        }
    };
    const flushParagraph = () => {
        if (paragraph.length) {
            out.push(`<p>${paragraph.join('<br />')}</p>`);
            paragraph = [];
        }
    };

    for (const rawLine of lines) {
        const line = rawLine.replace(/\r$/, '');
        const trimmed = line.trim();

        if (trimmed === '') {
            flushList();
            flushParagraph();
            continue;
        }

        const listMatch = trimmed.match(/^[-•*]\s+(.*)$/);
        if (listMatch) {
            flushParagraph();
            list.push(inline(listMatch[1]));
            continue;
        }

        if (/^\d+\.\s+/.test(trimmed)) {
            flushParagraph();
            list.push(inline(trimmed.replace(/^\d+\.\s+/, '')));
            continue;
        }

        const heading = trimmed.match(/^(#{1,3})\s+(.*)$/);
        if (heading) {
            flushList();
            flushParagraph();
            const level = heading[1].length;
            out.push(`<h${level + 2} class="chat-markdown-h${level}">${inline(heading[2])}</h${level + 2}>`);
            continue;
        }

        flushList();
        paragraph.push(inline(trimmed));
    }

    flushList();
    flushParagraph();
    return out.join('');
}
