"use strict";
const $=id=>document.getElementById(id);
const money=n=>"$"+n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g,",");

/* Countdown */
if($("cd-days")){
  const tick=()=>{
    const now=new Date();let target=new Date(now.getFullYear(),11,25);
    if(now>new Date(now.getFullYear(),11,26))target=new Date(now.getFullYear()+1,11,25);
    const diff=Math.max(0,target-now);
    const d=Math.floor(diff/864e5),h=Math.floor(diff/36e5)%24,m=Math.floor(diff/6e4)%60,s=Math.floor(diff/1e3)%60;
    $("cd-days").textContent=d;$("cd-hours").textContent=h;$("cd-mins").textContent=m;$("cd-secs").textContent=s;
    $("cd-sleeps").textContent=diff===0?"Merry Christmas! 🎄":`That's ${d} sleep${d===1?"":"s"} to go!`;
    $("cd-date").textContent="Christmas Day: "+target.toLocaleDateString(undefined,{weekday:"long",year:"numeric",month:"long",day:"numeric"});
  };
  tick();setInterval(tick,1000);
}

/* Secret Santa — organizer draw + shareable group link (hash-encoded, client-side only) */
const ssEscape=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

/* Derangement via Sattolo's algorithm: a single cycle, so nobody draws themselves. */
function ssDraw(names){
  const a=names.map((_,i)=>i);
  for(let i=a.length-1;i>0;i--){
    const j=Math.floor(Math.random()*i); /* 0 <= j < i */
    [a[i],a[j]]=[a[j],a[i]];
  }
  return a; /* a[giverIndex] = receiverIndex */
}

function ssEncode(group){
  const bytes=new TextEncoder().encode(JSON.stringify(group));
  let bin="";bytes.forEach(b=>bin+=String.fromCharCode(b));
  return btoa(bin).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
}

function ssDecode(code){
  try{
    const b64=code.replace(/-/g,"+").replace(/_/g,"/");
    const bin=atob(b64+"=".repeat((4-b64.length%4)%4));
    const bytes=Uint8Array.from(bin,c=>c.charCodeAt(0));
    const g=JSON.parse(new TextDecoder().decode(bytes));
    if(!g||g.v!==1||!Array.isArray(g.n)||!Array.isArray(g.a))return null;
    if(g.n.length<3||g.n.length>200||g.a.length!==g.n.length)return null;
    if(!g.n.every(n=>typeof n==="string"&&n.trim()&&n.length<=80))return null;
    const seen=new Set();
    for(let i=0;i<g.a.length;i++){
      const r=g.a[i];
      if(!Number.isInteger(r)||r<0||r>=g.n.length||r===i||seen.has(r))return null;
      seen.add(r);
    }
    return {v:1,t:typeof g.t==="string"?g.t.slice(0,60):"",b:typeof g.b==="string"?g.b.slice(0,40):"",n:g.n,a:g.a};
  }catch{return null;}
}

if(typeof module!=="undefined"&&module.exports)module.exports={ssDraw,ssEncode,ssDecode};

if($("ss-form")){
  let last="",groupLink="";

  /* Participant view: a group link carries the draw in the URL hash. */
  const hashMatch=location.hash.match(/^#g=([A-Za-z0-9_-]+)$/);
  const group=hashMatch?ssDecode(hashMatch[1]):null;
  if(group){
    $("ss-organizer").hidden=true;
    $("ss-participant").hidden=false;
    if(group.t)$("ss-group-title").textContent=group.t;
    if(group.b){$("ss-group-budget").hidden=false;$("ss-group-budget").textContent="Spending limit: "+group.b;}
    const grid=$("ss-name-grid"),reveal=$("ss-reveal");
    group.n.forEach((name,i)=>{
      const btn=document.createElement("button");
      btn.type="button";btn.className="btn ghost ss-name-btn";btn.textContent=name;
      btn.addEventListener("click",()=>{
        grid.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",b===btn?"true":"false"));
        reveal.innerHTML='<div class="result center"><p class="big">'+ssEscape(name)+', you are buying for</p>'+
          '<p class="ss-reveal-name">🎁 '+ssEscape(group.n[group.a[i]])+'</p>'+
          (group.b?'<p>Spending limit: <strong>'+ssEscape(group.b)+'</strong></p>':"")+
          '<p class="small">Keep it secret! Tap another name only if you tapped the wrong one.</p>'+
          '<button class="btn ghost" type="button" id="ss-hide">Hide my person</button></div>';
        $("ss-hide").addEventListener("click",()=>{
          reveal.innerHTML="";
          grid.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed","false"));
        });
        reveal.scrollIntoView({behavior:"smooth",block:"nearest"});
      });
      btn.setAttribute("aria-pressed","false");
      grid.appendChild(btn);
    });
  }else if(hashMatch){
    $("ss-results").innerHTML='<div class="result">That group link looks broken or incomplete. Ask your organizer to copy and send the full link again — or create a new group below.</div>';
  }

  /* Organizer view */
  $("ss-form").addEventListener("submit",e=>{
    e.preventDefault();
    const raw=$("ss-names").value.split("\n").map(s=>s.trim()).filter(Boolean);
    const names=[...new Set(raw)];
    const box=$("ss-results");
    if(names.length<3){box.innerHTML='<div class="result">Please add at least 3 different names.</div>';return;}
    if(names.length>200){box.innerHTML='<div class="result">That is a big group — please keep it to 200 names or fewer per draw.</div>';return;}
    const draw=ssDraw(names);
    const payload={v:1,t:$("ss-group-name").value.trim(),b:$("ss-budget").value.trim(),n:names,a:draw};
    groupLink=location.origin+location.pathname+"#g="+ssEncode(payload);
    last=names.map((n,i)=>`${n} → ${names[draw[i]]}`).join("\n");
    $("ss-link").value=groupLink;
    $("ss-preview").href=groupLink;
    $("ss-share").hidden=false;
    $("ss-copy-link").textContent="Copy group link";
    if(navigator.share)$("ss-native-share").hidden=false;
    box.innerHTML='<div class="result"><h2>Draw results (organizer view)</h2>'+
      '<p class="small">You can see every pairing here. Participants using the group link only see their own.</p><ul>'+
      names.map((n,i)=>`<li><strong>${ssEscape(n)}</strong> buys for <strong>${ssEscape(names[draw[i]])}</strong></li>`).join("")+"</ul></div>";
    $("ss-copy").hidden=false;
    $("ss-share").scrollIntoView({behavior:"smooth",block:"nearest"});
  });

  const copyText=async(text,btn,done)=>{
    try{await navigator.clipboard.writeText(text);btn.textContent=done;}
    catch{btn.textContent="Copy failed — copy it manually";}
  };
  $("ss-copy").addEventListener("click",e=>copyText(last,e.currentTarget,"Copied!"));
  $("ss-copy-link").addEventListener("click",e=>{
    copyText(groupLink,e.currentTarget,"Link copied!");
    $("ss-link").select();
  });
  $("ss-native-share").addEventListener("click",async()=>{
    try{
      await navigator.share({
        title:"Secret Santa group",
        text:"Open this link, tap your name, and reveal who you're buying for 🎄",
        url:groupLink
      });
    }catch{/* user cancelled the share sheet — nothing to do */}
  });
}

/* Gift budget */
if($("gb-form")){
  $("gb-form").addEventListener("submit",e=>{
    e.preventDefault();
    const total=+$("gb-total").value||0,people=Math.max(1,+$("gb-people").value||1),
          reserve=Math.min(90,Math.max(0,+$("gb-reserve").value||0));
    const setAside=total*reserve/100,gifts=total-setAside,per=gifts/people;
    $("gb-results").innerHTML=`<div class="result"><p>Gift money: <strong>${money(gifts)}</strong></p>
      <p>Per person (${people} people): <strong>${money(per)}</strong></p>
      <p>Set aside for cards, wrap &amp; postage: <strong>${money(setAside)}</strong></p></div>`;
  });
}

/* Dinner cost */
if($("dc-form")){
  $("dc-form").addEventListener("submit",e=>{
    e.preventDefault();
    const g=Math.max(1,+$("dc-guests").value||1);
    const lbs=g*1.25,turkey=lbs*(+$("dc-turkey").value||0),
          total=turkey+g*(+$("dc-sides").value||0)+g*(+$("dc-drinks").value||0)+(+$("dc-dessert").value||0);
    $("dc-results").innerHTML=`<div class="result"><p>Suggested turkey size: <strong>${lbs.toFixed(1)} lb</strong> (about ${(lbs*0.4536).toFixed(1)} kg)</p>
      <p>Estimated total: <strong>${money(total)}</strong> · per guest: <strong>${money(total/g)}</strong></p>
      <p class="small">Planning estimate only — local prices vary.</p></div>`;
  });
}

/* Holiday tip */
if($("tip-form")){
  $("tip-form").addEventListener("submit",e=>{
    e.preventDefault();
    const base=+$("tip-who").value,visit=+$("tip-visit").value||0,level=+$("tip-level").value;
    let amount=visit>0?Math.max(base*0.6,visit):base;
    amount=Math.round(amount*level/5)*5||5;
    $("tip-results").innerHTML=`<div class="result"><p>Suggested holiday tip: <strong>${money(amount)}</strong></p>
      <p class="small">Put it in a card with a short thank-you note. Check any employer or postal rules on cash gifts first.</p></div>`;
  });
}

/* Shipping deadlines */
if($("ship-form")){
  $("ship-form").addEventListener("submit",e=>{
    e.preventDefault();
    const now=new Date();let xmas=new Date(now.getFullYear(),11,25);
    if(now>xmas)xmas=new Date(now.getFullYear()+1,11,25);
    const days=Math.ceil((xmas-now)/864e5),dest=$("ship-to").value,from=$("ship-from").value;
    const need={domestic:5,near:10,far:16}[dest];
    let verdict;
    if(days>need+7)verdict="✅ Comfortable — standard shipping should be fine, but posting this week is still wise.";
    else if(days>need)verdict="⏰ Getting tight — post within the next few days and keep the receipt/tracking.";
    else if(days>3)verdict="⚠️ Risky for standard post — choose express, local pickup, or a digital gift.";
    else verdict="🎁 Too late to rely on post — go digital, printable, or same-day local pickup.";
    $("ship-results").innerHTML=`<div class="result"><p><strong>${days} day${days===1?"":"s"}</strong> until Christmas.</p>
      <p>Posting from ${from}: ${verdict}</p>
      <p class="small">Planning guide only — confirm the exact last posting date with your carrier.</p></div>`;
  });
}
