// Older in-app browsers refuse the clipboard API but still allow this.
function copyWithSelection(text) {
    const field = document.createElement('textarea');
    field.value = text;
    field.setAttribute('readonly', '');
    field.style.position = 'fixed';
    field.style.opacity = '0';
    document.body.appendChild(field);
    field.select();
    const copied = document.execCommand('copy');
    field.remove();
    if (!copied) throw new Error('Copying is blocked in this browser');
}

export async function copyText(text) {
    try {
        await navigator.clipboard.writeText(text);
    } catch {
        copyWithSelection(text);
    }
}
