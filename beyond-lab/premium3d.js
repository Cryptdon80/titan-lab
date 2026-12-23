/* Premium 3D motion layer 2026-12-23. Reference direction: Spectral Web3 dark.
   Floating SVG chips, parallax, tilt spotlight, scroll reveal, mesh ambient.
   Preserves identity, layout, content, logic and logo. */
(function(){
"use strict";
var reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
var fine=window.matchMedia("(pointer: fine)").matches;
var CHIPS=[["<path d=\"M12 3l1.9 5.6L19.5 10l-5.6 1.9L12 17.5l-1.9-5.6L4.5 10l5.6-1.4z\"/><path d=\"M18.5 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z\"/>", "Idea scored"], ["<path d=\"M4 4v16h16\"/><path d=\"M8 16v-5M12 16V8M16 16v-8\"/>", "Numbers first"], ["<path d=\"M7 4h10v5a5 5 0 0 1-10 0z\"/><path d=\"M7 5H4a3 3 0 0 0 3.2 4M17 5h3a3 3 0 0 1-3.2 4M12 14v3M8.5 20.5h7M10 17h4l.7 3.5H9.3z\"/>", "One winner"]];
/* Ambient mesh */
var mesh=document.createElement("div");mesh.className="p3-mesh";mesh.setAttribute("aria-hidden","true");
document.body.insertBefore(mesh,document.body.firstChild);
/* Floating relevant chips in the hero */
var hero=document.querySelector(".hero");
if(hero){
  var wrap=document.createElement("div");wrap.className="p3-chips";wrap.setAttribute("aria-hidden","true");
  CHIPS.forEach(function(c,i){
    var chip=document.createElement("span");
    chip.className="p3-chip p3-chip-"+(i+1);chip.setAttribute("aria-hidden","true");
    chip.innerHTML='<span class="p3-chip-in"><svg viewBox="0 0 24 24" aria-hidden="true">'+c[0]+"</svg>"+c[1]+"</span>";
    wrap.appendChild(chip);
  });
  var lede=hero.querySelector(".lede");
  if(lede&&lede.parentNode)lede.parentNode.insertBefore(wrap,lede.nextSibling);
  else hero.appendChild(wrap);
  if(fine&&!reduced){
    var raf=0;
    hero.addEventListener("pointermove",function(e){
      if(raf)return;
      raf=requestAnimationFrame(function(){
        raf=0;var r=hero.getBoundingClientRect();
        hero.style.setProperty("--p3-px",(((e.clientX-r.left)/r.width)-.5).toFixed(3));
        hero.style.setProperty("--p3-py",(((e.clientY-r.top)/r.height)-.5).toFixed(3));
      });
    });
    hero.addEventListener("pointerleave",function(){
      hero.style.setProperty("--p3-px","0");hero.style.setProperty("--p3-py","0");
    });
  }
}
/* Header shadow plus gentle mesh parallax on scroll */
var header=document.querySelector("header"),ticking=false;
function onScroll(){
  if(ticking)return;ticking=true;
  requestAnimationFrame(function(){
    ticking=false;
    if(header)header.classList.toggle("p3-scrolled",window.scrollY>12);
    if(!reduced)mesh.style.transform="translate3d(0,"+Math.min(window.scrollY*.045,64).toFixed(1)+"px,0)";
  });
}
window.addEventListener("scroll",onScroll,{passive:true});onScroll();
/* Tilt plus spotlight on cards, pointer-fine only */
if(fine&&!reduced){
  var seen=new Set();
  document.querySelectorAll(".tile,.concept,.card,.step,.cards>*,.proof-grid>*,.hero-grid>*,.grid>*").forEach(function(el){
    if(seen.has(el)||el.querySelector("input,select,textarea"))return;
    seen.add(el);el.classList.add("p3-tilt");
    el.addEventListener("pointermove",function(e){
      var r=el.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
      el.style.setProperty("--p3-mx",(x*100).toFixed(1)+"%");
      el.style.setProperty("--p3-my",(y*100).toFixed(1)+"%");
      el.style.transform="perspective(900px) rotateY("+((x-.5)*7).toFixed(2)+"deg) rotateX("+((.5-y)*7).toFixed(2)+"deg) translateY(-3px)";
    });
    el.addEventListener("pointerleave",function(){el.style.transform="";});
  });
}
/* Scroll reveal for below-fold blocks only, so the hero never flashes */
var revealEls=[];
document.querySelectorAll("main section[id],main .tile,main .concept,main .card,main .step").forEach(function(el){
  if(el.getBoundingClientRect().top>window.innerHeight*.82)revealEls.push(el);
});
if(reduced||!("IntersectionObserver" in window)){
  revealEls.forEach(function(el){el.classList.add("p3-in");});
}else{
  var io=new IntersectionObserver(function(entries){
    entries.forEach(function(en){
      if(en.isIntersecting){en.target.classList.add("p3-in");io.unobserve(en.target);}
    });
  },{threshold:.12,rootMargin:"0px 0px -6% 0px"});
  revealEls.forEach(function(el,i){
    el.classList.add("p3-reveal");
    el.style.transitionDelay=((i%4)*70)+"ms";
    io.observe(el);
  });
}
/* Menu: sync hidden-based menus, straight close on link, Escape, outside tap */
var menu=document.getElementById("menu");
var burger=document.querySelector("header #burger,header #menuBtn,header .burger,header .menu-btn");
function isOpen(){if(!menu)return false;
  if(menu.hasAttribute("data-p3-hidden-menu"))return !menu.hidden;
  return menu.classList.contains("open");}
function sync(){
  if(!menu)return;
  var open=menu.hasAttribute("data-p3-hidden-menu")?!menu.hidden:menu.classList.contains("open");
  /* Hidden-attribute menus (NodeProof, WaitlistLedger) need the open class for the drawer. */
  menu.classList.toggle("open",open);
  menu.setAttribute("aria-hidden",String(!open));
  if(burger){burger.classList.toggle("open",open);
    burger.setAttribute("aria-expanded",String(open));
    burger.setAttribute("aria-label",open?"Close menu":"Open menu");}
  document.body.classList.toggle("p3-menu-open",open);
}
function closeMenu(){
  if(!menu)return;
  menu.classList.remove("open");
  if(menu.hasAttribute("data-p3-hidden-menu"))menu.hidden=true;
  menu.setAttribute("aria-hidden","true");
  if(burger){burger.classList.remove("open");
    burger.setAttribute("aria-expanded","false");
    burger.setAttribute("aria-label","Open menu");}
  document.body.classList.remove("p3-menu-open");
  document.body.style.overflow="";
}
if(menu&&burger){
  if(menu.hidden)menu.setAttribute("data-p3-hidden-menu","1");
  var wasOpen=false;
  burger.addEventListener("click",function(){wasOpen=isOpen();},true);
  burger.addEventListener("click",function(){
    /* WaitlistLedger burger only opens in app.js; second tap must close. */
    if(wasOpen&&!menu.hidden&&menu.hasAttribute("data-p3-hidden-menu")){closeMenu();return;}
    requestAnimationFrame(sync);
  });
  menu.querySelectorAll("a").forEach(function(a){
    a.addEventListener("click",function(){closeMenu();});
  });
  document.addEventListener("keydown",function(e){
    if(e.key==="Escape"&&isOpen()){closeMenu();burger.focus();}
  });
  document.addEventListener("click",function(e){
    if(isOpen()&&!menu.contains(e.target)&&!burger.contains(e.target))closeMenu();
  });
  new MutationObserver(function(){
    if(!menu.hidden&&!menu.classList.contains("open"))sync();
  }).observe(menu,{attributes:true,attributeFilter:["hidden"]});
}
})();
