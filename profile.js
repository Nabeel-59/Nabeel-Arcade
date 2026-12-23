'use strict';
/* Profile picture and colour, saved on this device. */
(() => {
  const get = k => { try { return localStorage.getItem('arcade.' + k) || ''; } catch (e) { return ''; } };
  const set = (k, v) => { try { v ? localStorage.setItem('arcade.' + k, v) : localStorage.removeItem('arcade.' + k); return true; } catch (e) { return false; } };
  const css = document.createElement('style');
  css.textContent = '#pfEdit{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin:12px 0}#pfSave:disabled{opacity:.45}#pfEdit input[type=color]{width:48px;height:40px;border:0;background:none}';
  document.head.appendChild(css);
  let draft = {};                                   /* changes not saved yet */
  const val = k => k in draft ? draft[k] : get(k);
  function avatar(el, p, c) {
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
      draft.photo = c.toDataURL('image/jpeg', .85); paint();
    };
    img.src = URL.createObjectURL(file);
  }
  function note(t) { const n = document.getElementById('pfNote'); if (n && n.textContent !== t) n.textContent = t; }
  function paint() {
    const u = document.getElementById('userAv'); if (u) avatar(u, get('photo'), get('color'));
    const prof = document.querySelector('.prof');
    if (!prof) { draft = {}; return; }
    avatar(prof.querySelector('.av'), val('photo'), val('color'));
    const changed = Object.keys(draft).length > 0;
    let box = document.getElementById('pfEdit');
    if (!box) {
      box = document.createElement('div');
      box.id = 'pfEdit';
      box.innerHTML = '<label class="btn alt">Upload picture<input type="file" accept="image/*" hidden></label><button class="btn alt" type="button" id="pfDel">Remove picture</button><label>Colour <input type="color" value="' + (val('color') || '#6b4cff') + '"></label><button class="btn lime" type="button" id="pfSave">Save changes</button><span id="pfNote" role="status"></span>';
      box.querySelector('input[type=file]').onchange = e => { if (e.target.files[0]) upload(e.target.files[0]); e.target.value = ''; };
      box.querySelector('#pfDel').onclick = () => { draft.photo = ''; paint(); };
      box.querySelector('input[type=color]').oninput = e => { draft.color = e.target.value; paint(); };
      box.querySelector('#pfSave').onclick = () => {
        const ok = Object.keys(draft).every(k => set(k, draft[k]));
        if (ok) draft = {};
        paint(); note(ok ? '✓ Changes saved' : 'Could not save. Storage may be full.');
      };
      prof.after(box);
      note(changed ? 'You have unsaved changes' : '');
    }
    box.querySelector('#pfSave').disabled = !changed;
    if (changed) note('You have unsaved changes');
  }
  new MutationObserver(paint).observe(document.body, { childList: true, subtree: true });
  paint();
})();
