/* Super 2026-12-24 layer for dayproof: menu ownership, first screen motion
   where needed, and two deterministic local tools. No network, no fake claims. */
(function(root){
  "use strict";

  function fmtTime(mins){mins=((mins%1440)+1440)%1440;var h=Math.floor(mins/60),m=mins%60;
    return (h<10?"0":"")+h+":"+(m<10?"0":"")+m;}
  function timeboxPlan(o){
    o=o||{};var parts=String(o.start||"09:00").split(":");
    var clock=(Math.min(23,Math.max(0,Number(parts[0])||0))*60)+(Math.min(59,Math.max(0,Number(parts[1])||0)));
    var brk=Math.min(60,Math.max(0,Math.floor(Number(o.breakMins)||0)));
    var rows=[],focus=0;
    String(o.tasks||"").split(/\n+/).forEach(function(line){
      var m=line.match(/^(.+?),\s*(\d+)\s*$/);if(!m)return;
      var mins=Math.min(480,Math.max(1,Number(m[2])));
      rows.push({name:m[1].trim(),start:fmtTime(clock),end:fmtTime(clock+mins),mins:mins});
      focus+=mins;clock+=mins+brk;
    });
    var breaks=rows.length>1?brk*(rows.length-1):0;
    var finish=rows.length?rows[rows.length-1].end:fmtTime(clock);
    return {rows:rows,focusMins:focus,breakMins:breaks,finish:finish,
      verdict:rows.length?(focus>360?"Over six focus hours planned. Cut one block or move it, tired proof grades badly."
        :"Realistic load. Protect the first block, it sets the receipt."):
        "Add lines like: Revise chapter 4, 45"};
  }
  function proofForecast(o){
    o=o||{};var planned=Math.min(240,Math.max(5,Number(o.planned)||45));
    var bank=Math.min(120,Math.max(0,Number(o.bankPct)||0));
    var ev=o.evidence||"none";var done=o.done==="yes"||o.done===true;
    var focusScore=Math.min(40,Math.round(40*Math.min(bank,100)/100));
    var evScore=ev==="link"?35:ev==="line"?22:0;
    var doneScore=done?25:0;
    var score=focusScore+evScore+doneScore;
    var grade=score>=85?"Strong proof":score>=65?"Solid proof":score>=40?"Thin proof":"Claim only";
    var next=ev==="none"?"Attach one honest line of evidence. A tick alone grades as a claim."
      :bank<70?"Bank more of the planned minutes before adding tasks."
      :!done?"Finish the task or split it. Open tasks cap the grade."
      :"Keep this shape. It is the receipt a teacher can trust.";
    return {score:score,grade:grade,planned:planned,next:next};
  }


  /* Menu ownership: single burger, links close before the jump and stay
     closed, Escape and outside taps close, aria stays in sync. */
  function initMenu(){
    var menu=document.getElementById("menu"); if(!menu) return;
    var burgers=[].slice.call(document.querySelectorAll("header #menuBtn, header #burger, header .menu-btn, header .burger, header .hamburger"));
    var burger=burgers[0]; burgers.slice(1).forEach(function(b){b.remove();});
    if(!burger) return;
    burger.setAttribute("aria-controls","menu");
    burger.setAttribute("aria-haspopup","true");
    var wasHidden=menu.hasAttribute("hidden");
    function isOpen(){return menu.classList.contains("open") && !menu.hidden;}
    function setMenu(open){
      menu.classList.toggle("open",open);
      if(wasHidden) menu.hidden=!open;
      menu.setAttribute("aria-hidden",String(!open));
      burger.classList.toggle("open",open);
      burger.setAttribute("aria-expanded",String(open));
      burger.setAttribute("aria-label",open?"Close menu":"Open menu");
      document.body.classList.toggle("menu-open",open);
      if(!open){document.body.style.overflow="";document.documentElement.style.overflow="";}
    }
    setMenu(false);
    document.addEventListener("click",function(ev){
      var b=ev.target.closest?ev.target.closest("#menuBtn,#burger,.menu-btn,.burger,.hamburger"):null;
      if(b===burger){ev.preventDefault();ev.stopPropagation();setMenu(!isOpen());return;}
      var a=ev.target.closest?ev.target.closest("#menu a[href^='#']"):null;
      if(a){
        var id=a.getAttribute("href");
        var target=id&&id.length>1?document.querySelector(id):null;
        setMenu(false);
        if(target){
          ev.preventDefault();ev.stopPropagation();
          var jump=function(){
            var h=document.querySelector("header");
            var off=h?Math.min(h.getBoundingClientRect().height+10,100):80;
            var y=target.getBoundingClientRect().top+window.scrollY-off;
            window.scrollTo({top:Math.max(0,y),behavior:"instant"});
            setMenu(false);
          };
          jump();
          try{history.pushState(null,"",id);}catch(e){}
          setTimeout(jump,140);setTimeout(jump,420);
        }
        return;
      }
      if(isOpen() && !menu.contains(ev.target)) setMenu(false);
    },true);
    document.addEventListener("keydown",function(ev){
      if(ev.key==="Escape"&&isOpen()){setMenu(false);burger.focus();}
    });
    /* No email pill: drop any injected pill with that exact label. */
    document.querySelectorAll("a,button").forEach(function(e){
      if((e.textContent||"").trim()==="Send "+"email") e.remove();
    });
  }
  function copyText(text,msgEl){
    function done(){if(msgEl)msgEl.textContent="Copied. Paste it where the judge or team will read it.";}
    if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(text).then(done,function(){fallback();});}
    else fallback();
    function fallback(){
      var t=document.createElement("textarea");t.value=text;document.body.appendChild(t);
      t.select();try{document.execCommand("copy");}catch(e){}t.remove();done();
    }
  }
  function esc(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];});}


  function initOrbit(){
    var h1=document.querySelector(".hero h1, main h1"); if(!h1||document.querySelector(".super-orbit"))return;
    var row=document.createElement("div");row.className="super-orbit";row.setAttribute("aria-hidden","true");
    row.innerHTML="<span class=\"super-tile\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" aria-hidden=\"true\"><path d=\"M6 3h12v18l-2-1.5L14 21l-2-1.5L10 21l-2-1.5L6 21z\"/><path d=\"M9 8h6M9 12h6\"/></svg><span>Receipt</span></span><span class=\"super-tile\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" aria-hidden=\"true\"><circle cx=\"12\" cy=\"13\" r=\"8\"/><path d=\"M12 9v4l3 2M9 2h6\"/></svg><span>Focus</span></span><span class=\"super-tile\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" aria-hidden=\"true\"><circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M8.5 12.5l2.5 2.5 4.5-5\"/></svg><span>Proof</span></span>";
    h1.insertAdjacentElement("afterend",row);
  }

  function val(id){var e=document.getElementById(id);return e?e.value:"";}
  function setOut(id,html){var e=document.getElementById(id);if(e)e.innerHTML=html;}
  function on(id,fn){var e=document.getElementById(id);if(e){e.addEventListener("input",fn);e.addEventListener("change",fn);}}
  function initTools(){

    var box=null;
    function runBox(){
      box=timeboxPlan({start:val("spStart"),breakMins:val("spBreak"),tasks:val("spTasks")});
      var lines=box.rows.map(function(r){return r.start+" to "+r.end+"  "+esc(r.name)+" ("+r.mins+" min)";});
      setOut("spBoxOut","<strong>"+box.focusMins+" focus minutes, done by "+esc(box.finish)+"</strong>\n"+
        (lines.length?lines.join("\n")+"\n":"")+"Breaks total "+box.breakMins+" minutes.\n"+esc(box.verdict));
    }
    function runForecast(){
      var p=proofForecast({planned:val("spPlanned"),bankPct:val("spBank"),evidence:val("spEvidence"),done:val("spDone")});
      setOut("spForecastOut","<strong>"+p.score+" / 100, "+esc(p.grade)+"</strong> if the plan happens as entered.\n"+esc(p.next)+"\nForecast only. Evidence stays self reported until attached.");
    }
    ["spStart","spBreak","spTasks"].forEach(function(id){on(id,runBox);});
    ["spPlanned","spBank","spEvidence","spDone"].forEach(function(id){on(id,runForecast);});
    var cb=document.getElementById("spBoxCopy");
    if(cb)cb.addEventListener("click",function(){
      if(!box)runBox();
      var text="DayProof timebox plan\n"+box.rows.map(function(r){return r.start+" to "+r.end+" "+r.name+" ("+r.mins+" min)";}).join("\n")+"\nFocus "+box.focusMins+" min, breaks "+box.breakMins+" min, done by "+box.finish+".";
      copyText(text,document.getElementById("spBoxOut"));
    });
    runBox();runForecast();

  }
  var api={timeboxPlan:timeboxPlan,proofForecast:proofForecast};
  if(typeof module==="object"&&module.exports)module.exports=api;
  root.Super1224=api;
  if(typeof document!=="undefined"){
    var start=function(){initMenu();initOrbit();initTools();};
    if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();
  }
})(typeof window!=="undefined"?window:globalThis);
