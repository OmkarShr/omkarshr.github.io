'use strict';
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
const menu = document.querySelector('.menu-button');
const navigation = document.getElementById('navigation');
if (menu && navigation) {
  menu.hidden = false; navigation.dataset.enhanced = 'true';
  const closeMenu = () => { navigation.classList.remove('is-open'); menu.setAttribute('aria-expanded', 'false'); };
  menu.addEventListener('click', () => { const open = menu.getAttribute('aria-expanded') !== 'true'; menu.setAttribute('aria-expanded', String(open)); navigation.classList.toggle('is-open', open); });
  navigation.addEventListener('click', e => { if (e.target.closest('a')) closeMenu(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') { closeMenu(); menu.focus(); } });
  window.matchMedia('(min-width:721px)').addEventListener('change', closeMenu);
}
const grid = document.querySelector('.project-grid');
if (grid) {
  document.documentElement.classList.add('enhanced');
  const controls = document.querySelector('.view-controls'); controls.hidden = false;
  const tiles = [...grid.querySelectorAll('.project-tile')];
  const moving = [...grid.querySelectorAll('.image-link, .feature-copy, .peek')];
  let animations = [];
  // First / Last / Invert / Play, using the SAME DOM image nodes in both layouts.
  // No fade substitute: images retain identity and interpolate real geometry.
  const setLayout = layout => {
    if (grid.dataset.layout === layout) return;
    animations.forEach(a => a.cancel()); animations = [];
    const first = moving.map(el => el.getBoundingClientRect());
    const oldHeight = grid.getBoundingClientRect().height;
    grid.dataset.layout = layout;
    controls.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === layout)));
    if (reduced.matches) return;
    const last = moving.map(el => el.getBoundingClientRect());
    moving.forEach((el, i) => {
      const a = first[i], b = last[i];
      if (!a.width || !b.width || !a.height || !b.height) return;
      const image = el.classList.contains('image-link');
      animations.push(el.animate([
        {transformOrigin:'0 0', transform:`translate(${a.left-b.left}px,${a.top-b.top}px) scale(${image?a.width/b.width:1},${image?a.height/b.height:1})`},
        {transformOrigin:'0 0', transform:'none'}
      ], {duration:650,easing:'cubic-bezier(.22,.75,.15,1)'}));
    });
    animations.push(grid.animate([{height:`${oldHeight}px`},{height:`${grid.getBoundingClientRect().height}px`}],{duration:650,easing:'cubic-bezier(.22,.75,.15,1)'}));
  };
  controls.addEventListener('click', e => { const b=e.target.closest('[data-view]'); if(b) setLayout(b.dataset.view); });
  reduced.addEventListener('change', () => animations.forEach(a => a.cancel()));
  const dialog = document.querySelector('.project-dialog');
  const content = dialog.querySelector('.preview-content');
  let opener = null;
  const videos = {
    'nagar-rakshak': ['assets/NagarRakshak/ConversationalAiDemo.mp4','Conversational AI demonstration'],
    'swarm': ['assets/SwarmDrones/DronePlatform.mp4','Drone platform demonstration'],
    'robotic-arm': ['assets/RoboticArm/6DOFArminAction.mp4','6-DOF arm in action']
  };
  const openPreview = (tile, button) => {
    opener = button;
    const origin = tile.querySelector('img').getBoundingClientRect();
    const media = document.createElement('div'); media.className='preview-media';
    const img = tile.querySelector('img').cloneNode(true); img.removeAttribute('sizes'); img.loading='eager'; media.append(img);
    const copy = tile.querySelector('.feature-copy').cloneNode(true);
    copy.querySelectorAll('.read-link').forEach(a=>a.remove());
    const title = document.createElement('h2'); title.id='preview-title'; title.textContent=copy.querySelector('h3').textContent; copy.querySelector('h3').replaceWith(title);
    const link = document.createElement('a'); link.className='read-link';link.href=tile.querySelector('.image-link').getAttribute('href');link.textContent='Full case study ↗';copy.append(link);
    if (videos[tile.dataset.project]) {
      const [src,label]=videos[tile.dataset.project];
      const play = document.createElement('button'); play.className='preview-video-toggle'; play.type='button'; play.textContent='Watch original recording →';
      play.addEventListener('click',()=>{
        const video=document.createElement('video');video.src=src;video.controls=true;video.playsInline=true;video.preload='metadata';video.setAttribute('aria-label',label);video.poster=img.src;
        img.replaceWith(video);play.remove();video.focus();video.play().catch(()=>{});
      },{once:true});media.append(play);
      const note=document.createElement('p');note.className='preview-help';note.textContent='Original project footage. Audio plays only when requested.';media.append(note);
    }
    content.replaceChildren(media,copy);dialog.showModal();
    if(!reduced.matches){
      const target=img.getBoundingClientRect();
      img.animate([{transformOrigin:'0 0',transform:`translate(${origin.left-target.left}px,${origin.top-target.top}px) scale(${origin.width/target.width},${origin.height/target.height})`,opacity:.5},{transformOrigin:'0 0',transform:'none',opacity:1}],{duration:450,easing:'cubic-bezier(.22,.75,.15,1)'});
    }
  };
  tiles.forEach(tile=>{const button=tile.querySelector('.peek');button.hidden=false;button.addEventListener('click',()=>openPreview(tile,button));});
  dialog.querySelector('.close-preview').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
  dialog.addEventListener('close',()=>{content.querySelectorAll('video').forEach(v=>{v.pause();v.removeAttribute('src');v.load();});content.replaceChildren();opener?.focus({preventScroll:true});});
  // Arrow keys traverse useful project actions without trapping normal Tab order.
  grid.addEventListener('keydown', e=>{
    if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
    const tile=e.target.closest('.project-tile');if(!tile)return;
    const i=tiles.indexOf(tile),next=tiles[(i+(e.key==='ArrowRight'?1:-1)+tiles.length)%tiles.length];
    const target=next.querySelector(e.target.closest('.peek')?'.peek':'.image-link');e.preventDefault();target.focus();
  });
  // Native cross-document view transition: the actual selected photograph persists.
  grid.querySelectorAll('.image-link').forEach(link=>link.addEventListener('click',()=>{
    grid.querySelectorAll('img').forEach(img=>img.style.viewTransitionName='none');link.querySelector('img').style.viewTransitionName='project-image';
  }));
}
