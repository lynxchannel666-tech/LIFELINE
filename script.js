(function(){
var $=function(i){return document.getElementById(i)};
var esc=function(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})};
var KEY="lifeline.v1";
var S={profile:{},meds:[],orders:[],lastSOS:null};
try{var raw=localStorage.getItem(KEY);if(raw)S=Object.assign(S,JSON.parse(raw))}catch(e){}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
var today=function(){return new Date().toISOString().slice(0,10)};

/* tabs */
var tabs=[["sos","SOS","M12 2l9 4v6c0 5-4 9-9 10-5-1-9-5-9-10V6z"],["meds","Medicines","M10.5 20.5l-7-7a4.9 4.9 0 017-7l7 7a4.9 4.9 0 01-7 7zM8.5 8.5l7 7"],["order","Order","M6 6h15l-2 9H8zM6 6L5 3H2M9 20a1 1 0 100-2 1 1 0 000 2zM18 20a1 1 0 100-2 1 1 0 000 2z"],["ai","Assistant","M21 12a8 8 0 01-11.6 7.1L3 21l1.9-6.4A8 8 0 1121 12z"],["prof","Profile","M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2M12 11a4 4 0 100-8 4 4 0 000 8z"]];
$("nav").innerHTML=tabs.map(function(t){return '<button data-t="'+t[0]+'"><svg viewBox="0 0 24 24"><path d="'+t[2]+'"/></svg>'+t[1]+'</button>'}).join("");
function show(id){tabs.forEach(function(t){$("t-"+t[0]).classList.toggle("on",t[0]===id)});
 [].forEach.call($("nav").children,function(b){b.setAttribute("aria-current",b.dataset.t===id)});
 if(location.hash!=="#"+id)history.replaceState(null,"","#"+id);render()}
$("nav").onclick=function(e){var b=e.target.closest("button");if(b)show(b.dataset.t)};
window.addEventListener("hashchange",function(){var h=location.hash.slice(1);if(tabs.some(function(t){return t[0]===h}))show(h)});

/* geohash for the location part of the code */
function gh(lat,lon,n){var B="0123456789bcdefghjkmnpqrstuvwxyz",la=[-90,90],lo=[-180,180],bit=0,ch=0,ev=true,s="";
 while(s.length<n){var r=ev?lo:la,v=ev?lon:lat,m=(r[0]+r[1])/2;if(v>m){ch=ch*2+1;r[0]=m}else{ch=ch*2;r[1]=m}ev=!ev;if(++bit===5){s+=B[ch];bit=0;ch=0}}return s.toUpperCase()}
function makeCode(pos){var p=S.profile,area=(p.area||"XXX").toUpperCase().slice(0,3),house=(p.house||"0").replace(/\s+/g,"").toUpperCase();
 var g=pos?gh(pos.lat,pos.lon,8):"NOGPSFIX";return area+"-"+house+"-"+g}

/* SOS: hold, countdown, send */
var holdT=null,cdT=null;
var sos=$("sos");
function startHold(e){e.preventDefault();sos.classList.add("hold");holdT=setTimeout(function(){sos.classList.remove("hold");countdown()},1500)}
function endHold(){clearTimeout(holdT);sos.classList.remove("hold")}
sos.addEventListener("pointerdown",startHold);["pointerup","pointerleave","pointercancel"].forEach(function(ev){sos.addEventListener(ev,endHold)});
sos.addEventListener("keydown",function(e){if(e.key==="Enter"||e.key===" "){e.preventDefault();countdown()}});
function countdown(){var n=5;$("cd").textContent=n;$("ov").classList.add("on");$("cancel").focus();
 if(navigator.vibrate)try{navigator.vibrate(200)}catch(e){}
 cdT=setInterval(function(){n--;$("cd").textContent=n;if(n<=0){clearInterval(cdT);$("ov").classList.remove("on");sendSOS()}},1000)}
$("cancel").onclick=function(){clearInterval(cdT);$("ov").classList.remove("on")};
function sendSOS(){
 $("sosout").innerHTML='<div class="card">Finding your location…</div>';
 var done=false;function fin(pos){if(done)return;done=true;build(pos)}
 if(navigator.geolocation){navigator.geolocation.getCurrentPosition(function(p){fin({lat:p.coords.latitude,lon:p.coords.longitude,acc:Math.round(p.coords.accuracy)})},function(){fin(null)},{enableHighAccuracy:true,timeout:7000,maximumAge:10000});setTimeout(function(){fin(null)},8000)}else fin(null)}
function build(pos){var p=S.profile,code=makeCode(pos);
 var addr=[p.house,p.street,p.landmark].filter(Boolean).join(", ")||"No saved address";
 var map=pos?"https://maps.google.com/?q="+pos.lat.toFixed(6)+","+pos.lon.toFixed(6):"";
 var payload={code:code,sent:new Date().toLocaleTimeString(),location:pos?{lat:+pos.lat.toFixed(6),lon:+pos.lon.toFixed(6),accuracy_m:pos.acc}:"GPS unavailable, use saved address",address:addr,patient:{name:p.name||"Unknown",age:p.age||"Unknown",blood_group:p.bg||"Unknown",allergies:p.allergies||"None listed",conditions:p.conditions||"None listed",medicines:S.meds.map(function(m){return m.name+" "+m.dose}).join("; ")||"None listed"},family_contact:p.ec||"Not set"};
 S.lastSOS=payload;save();
 var h='<div class="card"><span class="badge">Prepared '+esc(payload.sent)+'</span><p class="mut" style="margin-top:8px">Your Emergency Code. Read it to the operator.</p><div class="code">'+esc(code)+'</div>';
 h+=pos?'<p class="mut">GPS accuracy about '+pos.acc+' m. <a href="'+map+'" target="_blank" rel="noopener">Open map pin</a></p>':'<div class="warn">No GPS fix. The operator will rely on your saved address, so say it aloud on the call.</div>';
 if(!p.house&&!p.street)h+='<div class="warn">Add your house number and street in Profile so the code is complete.</div>';
 h+='<a class="btn" href="tel:112">Call 112 now</a> <button id="cp">Copy code</button><p class="mut" style="margin-top:10px">What the operator would see:</p><pre>'+esc(JSON.stringify(payload,null,1))+'</pre></div>';
 $("sosout").innerHTML=h;
 $("cp").onclick=function(){var t=code+(map?" "+map:"");try{navigator.clipboard.writeText(t);$("cp").textContent="Copied"}catch(e){$("cp").textContent="Copy failed"}};
 $("sosout").scrollIntoView({behavior:"smooth"})}

/* Medicines */
function medList(){var h="";
 if(!S.meds.length)h='<div class="card mut">No medicines yet. Add one below to get reminders and low-stock alerts.</div>';
 S.meds.forEach(function(m){var taken=m.takenOn===today(),now=new Date(),hm=("0"+now.getHours()).slice(-2)+":"+("0"+now.getMinutes()).slice(-2),due=!taken&&hm>=m.time,low=m.stock<=5;
  h+='<div class="card"><div class="mrow"><div><b>'+esc(m.name)+'</b> '+esc(m.dose)+'<br><span class="mut">Daily at '+esc(m.time)+' · '+m.stock+' left</span><br>'+(taken?'<span class="badge">Taken today</span>':due?'<span class="badge w">Due now</span>':'<span class="badge w">Upcoming</span>')+(low?' <span class="badge w">Low stock</span>':'')+'</div><div style="display:flex;flex-direction:column;gap:6px"><button class="pri" data-take="'+m.id+'"'+(taken?' disabled':'')+'>Taken</button><button data-del="'+m.id+'">Remove</button></div></div>'+(m.taken&&m.taken.length?'<p class="mut" style="margin:8px 0 0">Doses logged: '+m.taken.length+'</p>':'')+'</div>'});
 $("medlist").innerHTML=h}
$("medlist").onclick=function(e){var b=e.target.closest("button");if(!b)return;
 if(b.dataset.take){var m=S.meds.find(function(x){return x.id==b.dataset.take});if(m&&m.takenOn!==today()){m.takenOn=today();m.stock=Math.max(0,m.stock-1);(m.taken=m.taken||[]).push(new Date().toISOString())}}
 if(b.dataset.del)S.meds=S.meds.filter(function(x){return x.id!=b.dataset.del});
 save();render()};
$("addmed").onclick=function(){var n=$("mn").value.trim();if(!n){$("mn").focus();return}
 S.meds.push({id:Date.now(),name:n,dose:$("md").value.trim(),time:$("mt").value||"08:00",stock:+$("ms").value||0,taken:[]});
 $("mn").value="";$("md").value="";save();render()};

/* Orders */
function orderView(){var low=S.meds.filter(function(m){return m.stock<=7});
 $("lowstock").innerHTML=low.length?'<div class="card"><b>Running low</b>'+low.map(function(m){return '<div class="mrow" style="margin-top:8px"><span>'+esc(m.name)+' · '+m.stock+' left</span><button class="pri" data-re="'+m.id+'">Reorder 30</button></div>'}).join("")+'</div>':"";
 $("orders").innerHTML=S.orders.length?S.orders.slice().reverse().map(function(o){return '<div class="card"><div class="mrow"><div><b>'+esc(o.name)+'</b> × '+o.qty+'<br><span class="mut">'+esc(o.speed)+(o.rx?' · prescription attached':'')+'</span></div><span class="badge '+(o.status==="Delivered"?"":"w")+'">'+esc(o.status)+'</span></div></div>'}).join(""):'<div class="card mut">No orders yet.</div>'}
function addOrder(name,qty,speed,rx){var o={name:name,qty:qty,speed:speed,rx:rx,status:"Pharmacist reviewing"};S.orders.push(o);save();orderView();
 setTimeout(function(){o.status="Out for delivery";save();if($("t-order").classList.contains("on"))orderView()},4000);
 setTimeout(function(){o.status="Delivered";save();if($("t-order").classList.contains("on"))orderView()},9000)}
$("lowstock").onclick=function(e){var b=e.target.closest("[data-re]");if(!b)return;var m=S.meds.find(function(x){return x.id==b.dataset.re});if(m)addOrder(m.name+" "+m.dose,30,"Standard (next day)",false)};
$("placeord").onclick=function(){var n=$("on").value.trim();if(!n){$("on").focus();return}addOrder(n,+$("oq").value||1,$("ou").value,!!$("rx").files.length);$("on").value=""};

/* Assistant: rule-based and safety-first */
var RED=/chest pain|can.?t breathe|cannot breathe|difficulty breathing|short(ness)? of breath|stroke|face droop|slurred|unconscious|not breathing|seizure|heavy bleeding|bleeding (a lot|heavily)|overdose|poison|suicid|want to die|severe allergic|(swelling.*(throat|tongue)|(throat|tongue).*swell)|anaphyla/i;
var DRUGS={
 paracetamol:"Paracetamol (acetaminophen) treats pain and fever. Adults usually take 500–1000 mg per dose, with at least 4–6 hours between doses and no more than 4 g in 24 hours. Taking more can seriously damage the liver. Many cold remedies already contain it, so check labels. Follow the label or your doctor’s advice.",
 ibuprofen:"Ibuprofen is an anti-inflammatory for pain, fever and swelling. Take it with food. Avoid it if you have stomach ulcers, kidney disease, or are in late pregnancy, and ask a doctor first if you take blood thinners or have asthma triggered by painkillers.",
 metformin:"Metformin lowers blood sugar in type 2 diabetes. Take it with meals to reduce nausea or an upset stomach. Do not stop it without your doctor. Get urgent help for unusual muscle pain, fast breathing or extreme tiredness.",
 amoxicillin:"Amoxicillin is a penicillin-type antibiotic for bacterial infections. Finish the course your doctor prescribed. Do not use it if you are allergic to penicillin. It does not work on colds or flu.",
 omeprazole:"Omeprazole reduces stomach acid for reflux and ulcers. It works best taken 30 minutes before a meal. Long-term use should be reviewed by a doctor.",
 cetirizine:"Cetirizine is an antihistamine for allergies and itching. It can cause drowsiness in some people, so be careful when driving. Alcohol can make that worse.",
 aspirin:"Aspirin eases pain and, in low doses, is sometimes prescribed to protect the heart. It raises bleeding risk and is not suitable for children with fever. Do not combine it with other anti-inflammatories without advice."};
var INTER=[["ibuprofen","aspirin","Taking two anti-inflammatory painkillers together raises the risk of stomach bleeding."],["aspirin","warfarin","Aspirin with warfarin raises bleeding risk. Ask your doctor before combining."],["ibuprofen","warfarin","Ibuprofen with warfarin raises bleeding risk. Ask your doctor before combining."],["metformin","alcohol","Alcohol with metformin raises the risk of a rare but serious acid build-up."]];
var FIRST={"burn":"Cool the burn under cool running water for 20 minutes. Remove rings and tight items nearby. Do not use ice, butter or toothpaste. Cover loosely with clean cling film or a non-fluffy cloth. Seek care for burns larger than your palm, on the face or hands, or that blister heavily.","fever":"Rest, drink fluids and dress lightly. Paracetamol can help. See a doctor if fever lasts over 3 days, goes above 39.5 °C (103 °F), or comes with a stiff neck, rash or confusion. Infants under 3 months with any fever need urgent care.","cut":"Press firmly with a clean cloth for 10 minutes without lifting. Rinse with clean water once bleeding slows, then cover. Seek care if bleeding will not stop, the cut is deep or gaping, or it was caused by something dirty or an animal bite.","headache":"Rest in a quiet place, drink water and consider paracetamol. Get urgent help if it is sudden and the worst of your life, or comes with weakness, vision changes, confusion, stiff neck or fever."};
function reply(q){var l=q.toLowerCase();
 if(RED.test(q))return{alert:true,t:"This sounds like it could be an emergency. Please call for an ambulance now instead of waiting. Stay with the person, keep them calm, and unlock the door for responders."};
 var out=[];
 Object.keys(DRUGS).forEach(function(d){if(l.indexOf(d)>-1){out.push(DRUGS[d]);var al=(S.profile.allergies||"").toLowerCase();if(al&&al.indexOf(d)>-1)out.push("⚠ Your profile lists "+d+" as an allergy. Do not take it without asking a doctor.")}});
 INTER.forEach(function(r){var a=l.indexOf(r[0])>-1,b=l.indexOf(r[1])>-1;var mine=S.meds.map(function(m){return m.name.toLowerCase()}).join(" ");
  if((a&&(b||mine.indexOf(r[1])>-1))||(b&&mine.indexOf(r[0])>-1))out.push("Possible interaction: "+r[2])});
 Object.keys(FIRST).forEach(function(k){if(l.indexOf(k)>-1)out.push(FIRST[k])});
 if(/interact|together|mix|combine/.test(l)&&!out.some(function(x){return x.indexOf("interaction")>-1})&&S.meds.length)out.push("Your current medicines: "+S.meds.map(function(m){return m.name}).join(", ")+". Name the new medicine and I will check the ones I know about. A pharmacist can check the full list.");
 if(!out.length)out.push("I do not have a safe, specific answer for that. I can explain common medicines (paracetamol, ibuprofen, metformin, amoxicillin, omeprazole, cetirizine, aspirin), check interactions with your list, and give first-aid basics for burns, cuts, fever and headache. For anything else, please ask a pharmacist or doctor.");
 else out.push("This is general information, not a diagnosis. See a doctor if symptoms are severe or last.");
 return{t:out.join("\n\n")}}
var chat=[{r:"bot",t:"Hi. Ask me about a medicine, a possible interaction, or basic first aid."}];
["What is paracetamol for?","Can I take ibuprofen with aspirin?","How do I treat a burn?","I have chest pain"].forEach(function(q){var b=document.createElement("button");b.textContent=q;b.onclick=function(){ask(q)};$("chips").appendChild(b)});
function drawChat(){$("chat").innerHTML=chat.map(function(m){return '<div class="msg '+(m.r==="me"?"me":"bot")+(m.alert?" alert":"")+'">'+esc(m.t)+(m.alert?'<br><a class="btn" href="tel:112" style="margin-top:8px">Call 112 now</a><button data-sos style="margin-top:8px">Go to SOS</button>':"")+'</div>'}).join("")}
function ask(q){chat.push({r:"me",t:q});var a=reply(q);chat.push({r:"bot",t:a.t,alert:a.alert});drawChat();window.scrollTo(0,document.body.scrollHeight)}
$("cf").onsubmit=function(e){e.preventDefault();var v=$("ci").value.trim();if(v){$("ci").value="";ask(v)}};
$("chat").onclick=function(e){if(e.target.closest("[data-sos]"))show("sos")};

/* Profile */
var F={name:"p-name",age:"p-age",bg:"p-bg",allergies:"p-all",conditions:"p-con",area:"p-area",house:"p-house",street:"p-st",landmark:"p-lm",ec:"p-ec"};
Object.keys(F).forEach(function(k){$(F[k]).value=S.profile[k]||""});
$("savep").onclick=function(){Object.keys(F).forEach(function(k){S.profile[k]=$(F[k]).value.trim()});save();$("saved").textContent="Saved on this device";setTimeout(function(){$("saved").textContent=""},2500)};

function render(){medList();orderView();drawChat()}
setInterval(function(){if($("t-meds").classList.contains("on"))medList()},30000);
var h0=location.hash.slice(1);show(tabs.some(function(t){return t[0]===h0})?h0:"sos");
})();
