/* Master audit fix: Escape closes menus, remove injected email pills. Premium polish 2026-12-23. */
(function(){
 function clean(){document.querySelectorAll('a,button,div,span').forEach(function(e){var t=(e.textContent||'').trim();if((t==='Send email'||t.indexOf('stillj046@gmail.com')>-1)&&e.children.length===0){var p=e.closest('a,button')||e;p.remove();}});}
 clean();
 function closeMenu(){
  var menu=document.getElementById('menu');
  if(menu){menu.classList.remove('open');menu.setAttribute('aria-hidden','true');}
  document.querySelectorAll('#menuBtn,.menu-btn,.burger').forEach(function(b){
   b.classList.remove('open');b.setAttribute('aria-expanded','false');b.setAttribute('aria-label','Open menu');
  });
  document.body.classList.remove('menu-open','menuOpen','cl-open','nav-open');
 }
 document.addEventListener('keydown',function(ev){if(ev.key==='Escape')closeMenu();});
 document.addEventListener('click',function(ev){
  var menu=document.getElementById('menu');
  if(!menu||!menu.classList.contains('open'))return;
  if(menu.contains(ev.target))return;
  if(ev.target.closest&&ev.target.closest('#menuBtn,.menu-btn,.burger,header'))return;
  closeMenu();
 });
})();
