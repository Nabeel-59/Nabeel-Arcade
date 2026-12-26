'use strict';
/* Profile picture is stored on the Arcade server so it follows the player across devices. */
(() => {
  const css = document.createElement('style');
  css.textContent = '.av.photo{display:block;object-fit:cover;background:#25203f}.prof>.av.photo{width:84px;height:84px;border:4px solid rgba(255,255,255,.85);border-radius:50%}.pod>.av.photo{width:46px;height:46px;border-radius:50%}.pod.p1>.av.photo{width:58px;height:58px;border:3px solid var(--gold)}.row>.av.photo{width:34px;height:34px;border-radius:50%;flex:none}.user>.av.photo{width:30px;height:30px;border-radius:50%}#pfEdit{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin:12px 0}#pfSave:disabled{opacity:.45}';
  document.head.appendChild(css);
  let busy = false;
  const $ = id => document.getElementById(id);
  function picture(el, url, nick) {
    if (!el) return;
    if (url) {
      if (el.tagName === 'IMG') { if (el.src !== url) el.src = url; return; }
      const img = document.createElement('img'); img.id = el.id; img.className = el.className + ' photo'; img.src = url; img.alt = nick + ' profile picture'; img.loading = 'lazy'; el.replaceWith(img);
    } else if (el.tagName === 'IMG') {
      const span = document.createElement('span'); span.id = el.id; span.className = el.className.replace(/\\bphoto\\b/g, '').trim();
      span.textContent = (nick || '?').trim().charAt(0).toUpperCase(); el.replaceWith(span);
    }
  }
  async function paint() {
    if (busy) return;
    const [player, prof] = await Promise.all([Arcade.getPlayer(), Arcade.profile()]);
    const url = prof && prof.data && prof.data.points && prof.data.points.avatar_url;
    picture($('userAv'), url, player && player.nick);
    const hero = document.querySelector('.prof');
    if (hero) picture(hero.querySelector('.av'), url, player && player.nick);
    document.querySelectorAll('.row,.pod').forEach(row => {
      const name = row.querySelector('.nm')?.textContent || row.querySelector('b')?.textContent || '';
      const match = (window.__arcadeRows || []).find(x => x.nickname === name);
      if (match?.avatar_url) picture(row.querySelector('.av'), match.avatar_url, name);
    });
    if (!hero || !player) return;
    let box = $('pfEdit');
    if (!box) {
      box = document.createElement('div'); box.id = 'pfEdit';
      box.innerHTML = '<label class="btn alt">Upload picture<input id="pfFile" type="file" accept="image/jpeg,image/png,image/webp" hidden></label><button class="btn alt" type="button" id="pfDel">Remove picture</button><span id="pfNote" role="status"></span>';
      hero.after(box);
      $('pfFile').onchange = async e => {
        const file=e.target.files[0]; e.target.value=''; if(!file)return;
        busy=true; $('pfNote').textContent='Uploading...';
        const r=await Arcade.uploadAvatar(file); busy=false;
        $('pfNote').textContent=r.ok?'✓ Profile picture updated':(r.error||'Upload failed');
        if(r.ok) { const u=$('userAv'); if(u) picture(u,r.avatar_url,player && player.nick); const p=document.querySelector('.prof .av'); if(p) picture(p,r.avatar_url,player && player.nick); render(); }
      };
      $('pfDel').onclick = async () => {
        busy=true; $('pfNote').textContent='Removing...'; const r=await Arcade.removeAvatar(); busy=false;
        $('pfNote').textContent=r.ok?'Picture removed':(r.error||'Could not remove picture');
        if(r.ok) render();
      };
    }
  }
  new MutationObserver(() => { if(!busy) paint(); }).observe(document.body,{childList:true,subtree:true});
  paint();
})();