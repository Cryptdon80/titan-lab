/* Super 2026-12-24 layer for nodeproof: menu ownership, first screen motion
   where needed, and two deterministic local tools. No network, no fake claims. */
(function(root){
  "use strict";

  function jobBudget(o){
    o=o||{};var jobs=Math.min(1000000,Math.max(1,Math.floor(Number(o.jobs)||1)));
    var tokens=Math.min(1000000,Math.max(1,Number(o.tokens)||1));
    var price=Math.min(100,Math.max(0,Number(o.price)||0));
    var rate=Math.min(100,Math.max(1,Number(o.rate)||100))/100;
    var need=Math.min(1000000,Math.max(1,Math.floor(Number(o.need)||1)));
    var gross=jobs*tokens/1000*price;
    var verified=Math.floor(jobs*rate);
    var perVerified=verified>0?gross/verified:0;
    var submitForNeed=Math.ceil(need/rate);
    var budgetForNeed=submitForNeed*tokens/1000*price;
    function money(n){return "$"+n.toFixed(2);}
    return {jobs:jobs,gross:+gross.toFixed(2),verified:verified,perVerified:+perVerified.toFixed(4),
      submitForNeed:submitForNeed,budgetForNeed:+budgetForNeed.toFixed(2),
      verdict:verified>=need?("Batch covers the need with "+(verified-need)+" verified to spare at "+money(perVerified)+" each.")
        :("Short by "+(need-verified)+" verified. Submit "+submitForNeed+" jobs, about "+money(budgetForNeed)+", at this sample price.")};
  }
  function slaCheck(o){
    o=o||{};function n(k,d){var v=Number(o[k]);return isFinite(v)?v:d;}
    var checks=[
      {name:"Latency",pass:n("latency",420)<=n("latencyTarget",600),detail:n("latency",420)+"ms against "+n("latencyTarget",600)+"ms target"},
      {name:"Proof rate",pass:n("proof",94)>=n("proofTarget",90),detail:n("proof",94)+"% against "+n("proofTarget",90)+"% target"},
      {name:"Reputation",pass:n("reputation",88)>=n("reputationTarget",80),detail:n("reputation",88)+" against "+n("reputationTarget",80)+" target"}
    ];
    var passed=checks.filter(function(c){return c.pass;}).length;
    return {checks:checks,passed:passed,overall:passed===3?"Meets your SLA on these inputs. Recompute receipts before paying anyone."
      :"Fails "+(3-passed)+" of your thresholds. Do not route paid work on a sample profile."};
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
    row.innerHTML="<span class=\"super-tile\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" aria-hidden=\"true\"><circle cx=\"6\" cy=\"6\" r=\"3\"/><circle cx=\"18\" cy=\"8\" r=\"3\"/><circle cx=\"10\" cy=\"18\" r=\"3\"/><path d=\"M8.5 7.5l6.5.3M7.5 8.8l1.6 6.2M16 10.6l-3.8 5\"/></svg><span>Nodes</span></span><span class=\"super-tile\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" aria-hidden=\"true\"><path d=\"M12 3l7 3v5c0 4.6-3 8.4-7 10-4-1.6-7-5.4-7-10V6z\"/><path d=\"M9 12l2 2 4-4\"/></svg><span>Receipts</span></span><span class=\"super-tile\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" aria-hidden=\"true\"><path d=\"M13 2L4.5 13.5H11L9.5 22 19 10h-6.5z\"/></svg><span>Verify</span></span>";
    h1.insertAdjacentElement("afterend",row);
  }

  function val(id){var e=document.getElementById(id);return e?e.value:"";}
  function setOut(id,html){var e=document.getElementById(id);if(e)e.innerHTML=html;}
  function on(id,fn){var e=document.getElementById(id);if(e){e.addEventListener("input",fn);e.addEventListener("change",fn);}}
  function initTools(){

    var budget=null;
    function runBudget(){
      budget=jobBudget({jobs:val("spJobs"),tokens:val("spTokens"),price:val("spPrice"),rate:val("spRate"),need:val("spNeed")});
      setOut("spBudgetOut","<strong>"+budget.verified+" verified expected</strong> from "+budget.jobs+" jobs. Gross $"+budget.gross.toFixed(2)+", about $"+budget.perVerified.toFixed(4)+" per verified receipt.\n"+esc(budget.verdict)+"\nSample price input. No payment is made here.");
    }
    function runSla(){
      var s=slaCheck({latency:val("spLatency"),latencyTarget:val("spLatencyT"),proof:val("spProof"),proofTarget:val("spProofT"),reputation:val("spRep"),reputationTarget:val("spRepT")});
      setOut("spSlaOut","<strong>"+s.passed+" / 3 thresholds passed</strong>\n"+
        s.checks.map(function(c){return (c.pass?"Pass":"Fail")+" "+c.name+": "+esc(c.detail);}).join("\n")+"\n"+esc(s.overall));
    }
    ["spJobs","spTokens","spPrice","spRate","spNeed"].forEach(function(id){on(id,runBudget);});
    ["spLatency","spLatencyT","spProof","spProofT","spRep","spRepT"].forEach(function(id){on(id,runSla);});
    var cb=document.getElementById("spBudgetCopy");
    if(cb)cb.addEventListener("click",function(){
      if(!budget)runBudget();
      copyText("NodeProof budget note (sample price): "+budget.jobs+" jobs, "+budget.verified+" verified expected, gross $"+budget.gross.toFixed(2)+", $"+budget.perVerified.toFixed(4)+" per verified. "+budget.verdict,document.getElementById("spBudgetOut"));
    });
    runBudget();runSla();

  }
  var api={jobBudget:jobBudget,slaCheck:slaCheck};
  if(typeof module==="object"&&module.exports)module.exports=api;
  root.Super1224=api;
  if(typeof document!=="undefined"){
    var start=function(){initMenu();initOrbit();initTools();};
    if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();
  }
})(typeof window!=="undefined"?window:globalThis);
