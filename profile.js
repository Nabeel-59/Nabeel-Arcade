'use strict';
/* Profile picture and colour, saved on this device. */
(() => {
  const get = k => { try { return localStorage.getItem('arcade.' + k) || ''; } catch (e) { return ''; } };
  const set = (k, v) => { try { v ? localStorage.setItem('arcade.' + k, v) : localStorage.removeItem('arcade.' + k); return true; } catch (e) { return false; } };
  const css = document.createElement('style');
  css.textContent = '#pfEdit{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin:12px 0}#pfEdit input[type=color]{width:48px;height:40px;border:0;background:none}';
  document.head.appendChild(css);
  function avatar(el) {
    const p = get('photo'), c = get('color');
    const bg = p ? 'center/cover url("' + p + '")' : c;
    if (el.dataset.pf === bg) return;
    el.dataset.pf = bg; el.style.background = bg; el.style.color = p ? 'transparent' : '';
  }
  function upload(file) {
    const img = new Image();
    img.onload = () => {
      const s = Math.min(img.width, img.height), c = document.createElement('canvas');
      c.width = c.height = 192;
      c.getContext('2d').drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 192, 192);
      URL.revokeObjectURL(img.src);
      if (set('photo', c.toDataURL('image/jpeg', .85))) paint();
    };
    img.src = URL.createObjectURL(file);
  }
  function paint() {
    document.querySelectorAll('#userAv, .prof .av').forEach(avatar);
    const prof = document.querySelector('.prof');
    if (!prof || document.getElementById('pfEdit')) return;
    const box = document.createElement('div');
    box.id = 'pfEdit';
    box.innerHTML = '<label class="btn">Upload picture<input type="file" accept="image/*" hidden></label><button class="btn alt" type="button">Remove picture</button><label>Colour <input type="color" value="' + (get('color') || '#6b4cff') + '"></label>';
    box.querySelector('input[type=file]').onchange = e => { if (e.target.files[0]) upload(e.target.files[0]); };
    box.querySelector('button').onclick = () => { set('photo', ''); paint(); };
    box.querySelector('input[type=color]').oninput = e => { set('color', e.target.value); paint(); };
    prof.after(box);
  }
  new MutationObserver(paint).observe(document.body, { childList: true, subtree: true });
  paint();
})();
