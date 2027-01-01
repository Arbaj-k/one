/* OneBuddy icon normalization: replace decorative text glyphs in icon slots with one consistent inline SVG set. */
(function(){
 'use strict';
 const paths={
  grid:'<rect x="3.5" y="3.5" width="7" height="7" rx="1.4"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.4"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.4"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.4"/>',
  check:'<path d="m5 12.5 4.2 4.2L19.5 6.5"/>',
  note:'<path d="M6 3.5h8l4 4V20a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4.5a1 1 0 0 1 1-1Z"/><path d="M14 3.5V8h4M8 12h8M8 16h8"/>',
  file:'<path d="M6 3.5h8l4 4V20a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4.5a1 1 0 0 1 1-1Z"/><path d="M14 3.5V8h4"/>',
  folder:'<path d="M3.5 7a2 2 0 0 1 2-2h4l2 2h6.9a2 2 0 0 1 2 2v9.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2Z"/>',
  wallet:'<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 8.5h17M15 14h2"/>',
  spark:'<path d="m12 3 2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2Z"/>',
  chart:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
  users:'<path d="M16 20v-1.5a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4V20"/><circle cx="9.5" cy="7.5" r="3.5"/><path d="M17 11a3.5 3.5 0 1 0-1-6.8M21 20v-1.5a4 4 0 0 0-3-3.9"/>',
  link:'<path d="M10 13.5a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1.7 1.7"/><path d="M14 10.5a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1.7-1.7"/>',
  settings:'<circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1 1.2 1-1.4 2.4-1.5-.5a7.8 7.8 0 0 1-1.7 1l-.3 1.6h-2.8l-.3-1.6a7.8 7.8 0 0 1-1.7-1l-1.5.5-1.4-2.4 1.2-1a7.4 7.4 0 0 1 0-2l-1.2-1 1.4-2.4 1.5.5a7.8 7.8 0 0 1 1.7-1l.3-1.6h2.8l.3 1.6a7.8 7.8 0 0 1 1.7 1l1.5-.5 1.4 2.4-1.2 1a7.4 7.4 0 0 1 0 2Z"/>',
  search:'<circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4.5 4.5"/>',
  arrow:'<path d="M5 12h14M13 6l6 6-6 6"/>',
  reminder:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3 2"/>',
  memory:'<path d="M9 18h6M10 21h4M8 14a7 7 0 1 1 8 0c-.8.6-1 1.2-1 2H9c0-.8-.2-1.4-1-2Z"/>'
 };
 const glyphs={'✓':'check','☑':'check','○':'check','▤':'note','▧':'file','▣':'folder','▱':'folder','₹':'wallet','✦':'spark','✧':'spark','✳':'spark','✴':'spark','◈':'file','◷':'clock','⌕':'search','↗':'arrow','⚙':'settings','♙':'users','♧':'users','⌘':'link','▥':'chart','◉':'clock','⏰':'reminder','▢':'file','▣':'folder'};
 const classMap=[['today-brand-mark','grid'],['universal-search-scope-icon','grid'],['universal-search-soft-icon','spark'],['universal-search-symbol','search'],['universal-search-scope-arrow','arrow'],['planner-date-record-icon','file'],['today-task-alert','reminder'],['today-follow-avatar','users']];
 function svg(name){return '<svg class="one-icon-svg" viewBox="0 0 24 24" aria-hidden="true" focusable="false">'+(paths[name]||paths.file)+'</svg>'}
 function normalize(root){
  if(!root||!root.querySelectorAll)return;
  root.querySelectorAll('span[class],i[class],div[class]').forEach(el=>{
   if(el.querySelector('svg,.one-icon-svg')||el.dataset.oneIconDone)return;
   const cls=String(el.className&&el.className.baseVal||el.className||'');
   let name=classMap.find(([key])=>cls.split(/\s+/).includes(key))?.[1];
   const raw=(el.textContent||'').trim();
   if(!name&&raw.length<=2)name=glyphs[raw];
   if(!name)return;
   if(el.children.length||raw.length>2)return;
   el.dataset.oneIconDone='1';el.setAttribute('aria-hidden','true');el.innerHTML=svg(name);
  });
 }
 function start(){normalize(document);const target=document.getElementById('page-content');if(target)new MutationObserver(()=>normalize(target)).observe(target,{childList:true,subtree:true});}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
 window.OneIcons={refresh:()=>normalize(document)};
})();