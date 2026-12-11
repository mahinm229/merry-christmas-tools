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

/* Secret Santa */
if($("ss-form")){
  let last="";
  $("ss-form").addEventListener("submit",e=>{
    e.preventDefault();
    const names=[...new Set($("ss-names").value.split("\n").map(s=>s.trim()).filter(Boolean))];
    const box=$("ss-results");
    if(names.length<3){box.innerHTML='<div class="result">Please add at least 3 different names.</div>';return;}
    let receivers;
    do{receivers=[...names].sort(()=>Math.random()-0.5);}
    while(receivers.some((r,i)=>r===names[i]));
    last=names.map((n,i)=>`${n} → ${receivers[i]}`).join("\n");
    box.innerHTML='<div class="result"><h2>Draw results</h2><ul>'+
      names.map((n,i)=>`<li><strong>${n}</strong> buys for <strong>${receivers[i]}</strong></li>`).join("")+"</ul></div>";
    $("ss-copy").hidden=false;
  });
  $("ss-copy").addEventListener("click",async()=>{
    try{await navigator.clipboard.writeText(last);$("ss-copy").textContent="Copied!";}
    catch{ $("ss-copy").textContent="Copy failed — select the list manually"; }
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
