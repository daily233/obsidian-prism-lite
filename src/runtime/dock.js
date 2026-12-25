window.__prismLiteOpen ??= false;
const cfg = window.__agPrismLite.getState().cfg;
const t = (zh, en) => cfg.language === 'zh' ? zh : en;
const host = document.createElement('div');
host.id = 'prism-lite';
host.style.cssText = 'position:fixed;bottom:12px;left:12px;z-index:2147483630';
const root = host.attachShadow({ mode: 'closed' });
function add(parent, tag, text = '') {
  const el = document.createElement(tag);
  el.textContent = text;
  parent.append(el);
  return el;
}
add(root, 'style', `
  :host{font:13px/1.5 system-ui;color:#f6f7fc}
  button,section{background:#222634;border:1px solid #ffffff30;color:inherit;border-radius:12px;padding:8px 12px}
  section{margin-bottom:8px;padding:16px;width:258px;max-height:70vh;overflow:auto;box-shadow:0 8px 32px #0004}
  label{display:flex;align-items:center;justify-content:space-between;margin:10px 0;gap:8px}
  input{accent-color:#acbaff;max-width:145px}
  button{cursor:pointer}button:hover{background:#363d57}button:last-child{color:#ffc7be}
`);
const panel = add(root, 'section');
panel.hidden = !window.__prismLiteOpen;
const toggle = add(root, 'button', '◇ Lite');
toggle.onclick = () => { panel.hidden = !panel.hidden; window.__prismLiteOpen = !panel.hidden; };
add(panel, 'strong', 'Obsidian Prism Lite');
add(panel, 'div', 'Obsidian Prism © RMvdesi');
const save = (key, value) => window.__agPrismSetting(JSON.stringify({ key, value }));
for (const [key, name] of [
  ['wallpaper', t('背景','Wallpaper')],
  ['telemetryModule', t('上下文与缓存','Context & cache')],
  ['contextGuard', t('自动压缩','Auto-compact')],
  ['contextMenu', t('右键菜单与 /btw','Context menu & /btw')],
  ['effortSliderModule', t('思考程度','Reasoning effort')],
]) {
  const input = add(add(panel, 'label', name), 'input');
  input.type = 'checkbox';
  input.checked = cfg[key] === 'on';
  input.onchange = () => save(key, input.checked ? 'on' : 'off');
}
const picker = add(add(panel, 'label', t('背景图','Image')), 'input');
picker.type = 'file';
picker.accept = 'image/png,image/jpeg,image/webp';
picker.onchange = () => {
  const file = picker.files[0];
  if (!file) return;
  if (file.size > 3145728 || !picker.accept.split(',').includes(file.type)) {
    alert(t('请选择不超过 3 MB 的 PNG、JPEG 或 WebP','Choose PNG, JPEG or WebP up to 3 MB'));
    return;
  }
  const reader = new FileReader();
  reader.onload = () => save('image', reader.result);
  reader.readAsDataURL(file);
};
add(panel, 'button', t('恢复默认背景','Reset image')).onclick = () => save('image', '');
const opacity = add(add(panel, 'label', t('不透明度','Opacity')), 'input');
Object.assign(opacity, { type: 'range', min: 5, max: 95, value: cfg.opacity });
opacity.onchange = () => save('opacity', Number(opacity.value));
const threshold = add(add(panel, 'label', t('压缩阈值','Compact at')), 'select');
for (const pct of ['75','80','85','90']) threshold.add(new Option(pct + '%', pct));
threshold.value = cfg.compactThreshold;
threshold.onchange = () => save('compactThreshold', threshold.value);
add(panel, 'button', t('卸载并还原','Uninstall & restore')).onclick = event => {
  if (event.isTrusted && confirm(t('卸载 Lite 并还原快捷方式？','Uninstall Lite and restore shortcuts?'))) {
    window.__agPrismSetting(JSON.stringify({ uninstall: '__LITE_UNINSTALL_NONCE__' }));
  }
};
document.body.append(host);
window.__agPrismDock = { destroy() { host.remove(); delete window.__agPrismDock; } };
