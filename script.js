"use strict";
/* ---------- Sample data (replace with your database/API) ---------- */
const COURSES=["B.Tech / Engineering","MBBS / Medical","B.Com / BBA","BA / BSc (Arts & Science)","MBA","Law (LLB)"];
const STATES=["Andhra Pradesh","Arunachal Pradesh","Assam","Bihar","Chhattisgarh","Goa","Gujarat","Haryana","Himachal Pradesh","Jharkhand","Karnataka","Kerala","Madhya Pradesh","Maharashtra","Manipur","Meghalaya","Mizoram","Nagaland","Odisha","Punjab","Rajasthan","Sikkim","Tamil Nadu","Telangana","Tripura","Uttar Pradesh","Uttarakhand","West Bengal","Andaman and Nicobar Islands","Chandigarh","Dadra and Nagar Haveli and Daman and Diu","Delhi","Jammu and Kashmir","Ladakh","Lakshadweep","Puducherry"];
const COLLEGES=[
 {n:"IIT Bombay",c:"Mumbai, Maharashtra",state:"Maharashtra",type:"Government",k:0,f:230000,t:"Govt. institute · JEE Advanced"},
 {n:"NIT Trichy",c:"Tiruchirappalli, Tamil Nadu",state:"Tamil Nadu",type:"Government",k:0,f:150000,t:"Govt. institute · JEE Main"},
 {n:"VIT Vellore",c:"Vellore, Tamil Nadu",state:"Tamil Nadu",type:"Private",k:0,f:200000,t:"Private · VITEEE"},
 {n:"Manipal Institute of Technology",c:"Manipal, Karnataka",state:"Karnataka",type:"Private",k:0,f:350000,t:"Private · MET"},
 {n:"AIIMS New Delhi",c:"New Delhi",state:"Delhi",type:"Government",k:1,f:6000,t:"Govt. institute · NEET UG"},
 {n:"Maulana Azad Medical College",c:"New Delhi",state:"Delhi",type:"Government",k:1,f:30000,t:"Govt. college · NEET UG"},
 {n:"Shri Ram College of Commerce",c:"New Delhi",state:"Delhi",type:"Government",k:2,f:35000,t:"Central university · CUET"},
 {n:"Christ University",c:"Bengaluru, Karnataka",state:"Karnataka",type:"Private",k:2,f:180000,t:"Private deemed university"},
 {n:"St. Stephen’s College",c:"New Delhi",state:"Delhi",type:"Government",k:3,f:40000,t:"Central university · CUET"},
 {n:"Presidency University",c:"Kolkata, West Bengal",state:"West Bengal",type:"Government",k:3,f:15000,t:"State university"},
 {n:"IIM Ahmedabad",c:"Ahmedabad, Gujarat",state:"Gujarat",type:"Government",k:4,f:2500000,t:"Govt. institute · CAT"},
 {n:"FMS Delhi",c:"New Delhi",state:"Delhi",type:"Government",k:4,f:1000000,t:"Univ. of Delhi · CAT"},
 {n:"NLSIU Bengaluru",c:"Bengaluru, Karnataka",state:"Karnataka",type:"Government",k:5,f:300000,t:"National law university · CLAT"},
 {n:"NALSAR Hyderabad",c:"Hyderabad, Telangana",state:"Telangana",type:"Government",k:5,f:280000,t:"National law university · CLAT"}
];
const NEWS=[
 {h:"Entrance exam dates",b:"NTA and other exam bodies publish dates on their official sites. Check them often."},
 {h:"Counselling rounds",b:"JoSAA, MCC and state counselling portals announce round schedules during admission season."},
 {h:"Scholarships",b:"The National Scholarship Portal lists central and state schemes for eligible students."},
 {h:"Live news feed",b:"Connect a news API or RSS feed in the backend to show real-time college news here."}
];
const $=id=>document.getElementById(id);
const inr=v=>v>=100000?"₹"+(v/100000).toFixed(v%100000?1:0)+" lakh/yr":"₹"+v.toLocaleString("en-IN")+"/yr";
const store={get(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
let mem={user:null,profile:null,otp:null};   // fallback if storage is blocked
let demoMode=true;
const getUser=()=>store.get("cf_user")||mem.user;
const getProfile=()=>mem.profile;

/* ---------- Login with mobile + OTP (demo) ---------- */
function say(el,t,bad){el.textContent=t;el.className="msg"+(bad?" err":"");}
$("sendOtp").onclick=()=>{
  const name=$("name").value.trim();
  const m=$("mobile").value.trim();
  if(!name){say($("lmsg"),"Enter your name to continue.",1);return;}
  if(!/^[6-9]\d{9}$/.test(m)){say($("lmsg"),"Enter a valid 10-digit Indian mobile number.",1);return;}
  mem.otp=String(Math.floor(100000+Math.random()*900000));
  $("step1").classList.add("hide");$("step2").classList.remove("hide");
  say($("lmsg"),"Demo mode: no SMS is sent. Your OTP is "+mem.otp+".");
};
$("back").onclick=()=>{$("step2").classList.add("hide");$("step1").classList.remove("hide");$("lmsg").className="hide";};
$("verifyOtp").onclick=()=>{
  if($("otp").value.trim()!==mem.otp){say($("lmsg"),"That OTP is wrong. Check the code and try again.",1);return;}
  const u={name:$("name").value.trim(),mobile:$("mobile").value.trim()};mem.user=u;store.set("cf_user",u);start();
};
$("logout").onclick=()=>{mem.user=null;mem.profile=null;try{localStorage.removeItem("cf_user")}catch(e){}location.hash="";location.reload();};

/* ---------- Pages ---------- */
function route(){
  const p=(location.hash||"#home").slice(1);
  const page=["home","profile","colleges"].includes(p)?p:"home";
  ["home","profile","colleges"].forEach(x=>$("p-"+x).classList.toggle("hide",x!==page));
  document.querySelectorAll("#nav a").forEach(a=>a.classList.toggle("on",a.dataset.p===page));
  if(page==="home")renderHome();
  if(page==="colleges")renderColleges();
}
function card(c){const index=COLLEGES.indexOf(c);return `<article class="card college-card" role="button" tabindex="0" aria-haspopup="dialog" aria-controls="collegeDialog" aria-label="View details for ${c.n}" data-college-index="${index}"><h3>${c.n}</h3><div class="muted">${c.c}</div><p><span class="fee">${inr(c.f)}</span> <small>(approx.)</small></p><span class="tag">${COURSES[c.k]}</span><span class="tag">${c.t}</span></article>`;}
function showCollege(index){
  const c=COLLEGES[index];
  if(!c)return;
  $("collegeTitle").textContent=c.n;
  $("collegeLocation").textContent=c.c;
  $("collegeCourse").textContent=COURSES[c.k];
  $("collegeFees").textContent=inr(c.f)+" (approx.)";
  $("collegeAdmission").textContent=c.t;
  $("collegeDialog").showModal();
}
$("recs").addEventListener("click",e=>{
  const item=e.target.closest(".college-card");
  if(item)showCollege(Number(item.dataset.collegeIndex));
});
$("recs").addEventListener("keydown",e=>{
  const item=e.target.closest(".college-card");
  if(item&&(e.key==="Enter"||e.key===" ")){e.preventDefault();showCollege(Number(item.dataset.collegeIndex));}
});
function renderColleges(){
  $("courseDirectory").innerHTML=COURSES.map((course,index)=>{
    const colleges=COLLEGES.filter(college=>college.k===index);
    return `<section class="course-group"><h2>${course}</h2><div class="grid course-colleges">${colleges.map(card).join("")}</div></section>`;
  }).join("");
}
$("courseDirectory").addEventListener("click",e=>{
  const item=e.target.closest(".college-card");
  if(item)showCollege(Number(item.dataset.collegeIndex));
});
$("courseDirectory").addEventListener("keydown",e=>{
  const item=e.target.closest(".college-card");
  if(item&&(e.key==="Enter"||e.key===" ")){e.preventDefault();showCollege(Number(item.dataset.collegeIndex));}
});
$("closeCollegeDialog").onclick=()=>$("collegeDialog").close();
function recommend(p){
  let list=COLLEGES.slice();
  if(p&&p.course!==""&&p.course!=null)list=list.filter(c=>c.k===+p.course);
  if(p&&p.minFees!==null&&p.minFees!==undefined)list=list.filter(c=>c.f>=+p.minFees);
  if(p&&p.maxFees!==null&&p.maxFees!==undefined)list=list.filter(c=>c.f<=+p.maxFees);
  if(p&&p.preferredState)list=list.filter(c=>c.state===p.preferredState);
  if(p&&p.collegeType&&p.collegeType!=="Any")list=list.filter(c=>c.type===p.collegeType);
  return list.sort((a,b)=>a.f-b.f);
}
function renderHome(){
  const p=getProfile();
  if(!p){$("homeNote").textContent="Complete your profile to get suggestions that match your course and budget. Here are some popular colleges.";$("recs").innerHTML=COLLEGES.slice(0,6).map(card).join("");}
  else{const r=recommend(p);const course=p.course==null?"your selected courses":COURSES[p.course];const lower=p.minFees?inr(p.minFees):"no minimum";const upper=p.maxFees?inr(p.maxFees):"no maximum";const location=p.preferredState?` in ${p.preferredState}`:"";const ownership=p.collegeType&&p.collegeType!=="Any"?` (${p.collegeType.toLowerCase()} only)`:"";$("homeNote").textContent=r.length?`Matches for ${course}${location}${ownership}, from ${lower} to ${upper}:`:"No sample college fits those preferences. Clear a filter or widen your fee range.";$("recs").innerHTML=r.map(card).join("");}
  $("news").innerHTML=NEWS.map(n=>`<article class="card"><h3>${n.h}</h3><p class="muted">${n.b}</p></article>`).join("");
}
$("course").innerHTML='<option value="">Select</option>'+COURSES.map((c,i)=>`<option value="${i}">${c}</option>`).join("");
const feeSteps=[0,50000,100000,200000,500000,1000000,2500000];
const feeOption=v=>`<option value="${v}">${v===0?"₹0 (no minimum)":inr(v)}</option>`;
$("minFees").innerHTML=feeSteps.map(feeOption).join("");
$("maxFees").innerHTML='<option value="">No maximum</option>'+feeSteps.slice(1).map(feeOption).join("");
$("preferredState").innerHTML='<option value="">Any state or union territory</option>'+STATES.map(state=>`<option value="${state}">${state}</option>`).join("");
async function loadProfile(user){
  const response=await fetch(`/api/profile?phone=${encodeURIComponent(user.mobile)}`);
  if(!response.ok)throw new Error("Saved profile could not be loaded.");
  const result=await response.json();
  mem.profile=result.profile;
  if(mem.profile){
    $("edu").value=mem.profile.education;
    $("yr").value=mem.profile.year;
    $("minFees").value=mem.profile.minFees??0;
    $("maxFees").value=mem.profile.maxFees??"";
    $("preferredState").value=mem.profile.preferredState??"";
    $("collegeType").value=mem.profile.collegeType??"Any";
    $("hostelRequired").checked=Boolean(mem.profile.hostelRequired);
    $("scholarshipInterest").checked=Boolean(mem.profile.scholarshipInterest);
    $("course").value=mem.profile.course;
  }
}
$("saveProfile").onclick=async()=>{
  const user=getUser();
  const p={education:$("edu").value,year:Number($("yr").value),minFees:Number($("minFees").value),maxFees:$("maxFees").value===""?null:Number($("maxFees").value),preferredState:$("preferredState").value,collegeType:$("collegeType").value,hostelRequired:$("hostelRequired").checked,scholarshipInterest:$("scholarshipInterest").checked,course:Number($("course").value)};
  if(!p.education||!p.year||$("course").value===""){say($("pmsg"),"Fill in your education, completion year, and course.",1);return;}
  if(p.maxFees!==null&&p.minFees>p.maxFees){say($("pmsg"),"Minimum fees must be less than or equal to maximum fees.",1);return;}
  if(demoMode){mem.profile=p;route();say($("pmsg"),"Preferences saved for this browser session only; the public demo does not store profiles.");return;}
  const button=$("saveProfile");button.disabled=true;
  try{
    const response=await fetch("/api/profile",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({phone:user.mobile,...p})});
    const result=await response.json();
    if(!response.ok)throw new Error(result.error||"Profile could not be saved.");
    mem.profile=result.profile;route();say($("pmsg"),"Profile saved on this device. Open Home to see matching colleges.");
  }catch(error){say($("pmsg"),error.message||"Could not reach the server. Start the app using npm start.",1);}
  finally{button.disabled=false;}
};
$("sendMsg").onclick=async()=>{
  if(demoMode){say($("cmsg"),"Contact message storage is disabled in this public demo.");return;}
  const name=$("cn").value.trim();
  const phone=$("cmobile").value.trim();
  const message=$("cm").value.trim();
  if(!name||!phone||!message){say($("cmsg"),"Enter your name, contact number, and message.",1);return;}
  if(!/^[6-9]\d{9}$/.test(phone)){say($("cmsg"),"Enter a valid 10-digit Indian mobile number.",1);return;}
  const button=$("sendMsg");button.disabled=true;
  try{
    const response=await fetch("/api/messages",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name,phone,message})});
    const result=await response.json();
    if(!response.ok)throw new Error(result.error||"Message could not be saved.");
    say($("cmsg"),`Message saved. Reference number: ${result.id}.`);
    $("cn").value="";$("cmobile").value="";$("cm").value="";
  }catch(error){say($("cmsg"),error.message||"Could not reach the server. Start the app using npm start.",1);}
  finally{button.disabled=false;}
};
async function loadContactPhone(){
  try{
    const response=await fetch("/api/contact-info");
    if(!response.ok)return;
    const details=await response.json();
    if(!/^[6-9]\d{9}$/.test(details.phone))return;
    $("appPhone").textContent=details.phone;
    $("appPhone").href=`tel:${details.phone}`;
    $("contact-phone-line").classList.remove("hide");
  }catch(error){console.error("Contact details could not be loaded.",error);}
}
loadContactPhone();

/* ---------- Local AI assistant ---------- */
const SUGG=["Suggest B.Tech colleges","Colleges under ₹50,000","How do entrance exams work?","How do I choose a course?"];
const chatHistory=[];
function add(t,who){const d=document.createElement("div");d.className="m "+who;d.textContent=t;$("cb-log").appendChild(d);$("cb-log").scrollTop=1e9;}
function demoAnswer(question){
  const text=question.toLowerCase().replace(/[’']/g,"");
  const college=COLLEGES.find(item=>text.includes(item.n.toLowerCase().replace(/[’']/g,"")));
  if(college)return `${college.n} — ${college.c}\nCourse: ${COURSES[college.k]}\nSample fees: ${inr(college.f)}\n${college.t}\nFees and admissions are sample estimates. Check the college’s official website for current details.`;

  const courseRules=[
    [/\bb\.?\s?tech\b|\bbtech\b|engineer|iit|nit/,0],
    [/\bmbbs\b|medical|neet|doctor/,1],
    [/\bb\.?\s?com\b|\bbcom\b|\bbba\b|commerce/,2],
    [/\barts\b|\bscience\b|\bbsc\b/,3],
    [/\bmba\b|management|\bcat\b/,4],
    [/\blaw\b|\bllb\b|\bclat\b/,5]
  ];
  const course=courseRules.find(([pattern])=>pattern.test(text));
  const feeMatch=text.match(/(?:under|below|within|less than|upto|up to)\s*₹?\s*([\d,]+(?:\.\d+)?)\s*(lakh|lakhs|l\b|k\b)?/);
  let maxFees=null;
  if(feeMatch){
    maxFees=Number(feeMatch[1].replace(/,/g,""));
    if(/^(?:lakh|lakhs|l)$/.test(feeMatch[2]||""))maxFees*=100000;
    else if(feeMatch[2]==="k")maxFees*=1000;
  }
  if(course||maxFees!==null||/\bcheap(?:est)?\b|\blow fees?\b|\baffordable\b/.test(text)){
    const matches=COLLEGES.filter(item=>(!course||item.k===course[1])&&(maxFees===null||item.f<=maxFees)).sort((a,b)=>a.f-b.f);
    if(!matches.length)return "I couldn’t find a college in my sample list for those filters. Try another course or a higher budget.";
    return `Here are matching sample colleges:\n${matches.slice(0,6).map(item=>`• ${item.n} — ${inr(item.f)}`).join("\n")}\nCheck official college websites to confirm current fees and admission requirements.`;
  }
  if(/\b(exam|entrance|admission|jee|neet|cuet|clat|cat)\b/.test(text)){
    return "Entrance exams and eligibility depend on the college and course. My sample list mentions JEE Advanced (IIT Bombay), JEE Main (NIT Trichy), NEET UG (AIIMS and MAMC), CUET (some listed colleges), CAT (MBA examples), and CLAT (law examples). Confirm current requirements and dates with the exam authority and college.";
  }
  if(/\b(scholarship|financial aid|funding)\b/.test(text))return "The National Scholarship Portal lists central and state scholarship schemes. Eligibility and deadlines vary, so check the portal and your college’s official financial-aid page.";
  if(/\b(compare|choose|select|decide|what should i look)\b/.test(text))return "Compare course accreditation and curriculum, eligibility and entrance exams, total yearly costs, location, facilities, placement information, and scholarship options. Confirm details directly with each college.";
  if(/\b(suggest|recommend|for me|my profile)\b/.test(text)){
    const profile=getProfile();
    const matches=profile?recommend(profile):[];
    if(matches.length)return `Based on the preferences saved in this browser session:\n${matches.slice(0,6).map(item=>`• ${item.n} — ${inr(item.f)}`).join("\n")}\nThese are sample matches, not an admission prediction.`;
    return "Tell me a course (for example B.Tech, MBBS, or MBA) or a yearly-fee limit, and I’ll filter the sample college list. You can also save preferences in Profile for this browser session.";
  }
  return "I can help filter the sample college list by course or yearly fees, look up a listed college, or share general admissions-planning tips. Try “B.Tech colleges under ₹2 lakh” or ask about IIT Bombay.";
}
async function ask(q){
  const question=q.trim();if(!question)return;
  add(question,"me");chatHistory.push({role:"user",content:question});
  if(demoMode){const reply=demoAnswer(question);add(reply,"bot");chatHistory.push({role:"assistant",content:reply});$("cb-status").textContent="Sample college assistant replied.";return;}
  const send=$("cb-form").querySelector("button[type='submit']");send.disabled=true;$("cb-status").textContent="Thinking…";
  try{
    const response=await fetch("/api/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({question,history:chatHistory.slice(-7,-1),profile:getProfile()})});
    const result=await response.json();
    if(!response.ok)throw new Error(result.error||"The assistant is unavailable.");
    add(result.reply,"bot");chatHistory.push({role:"assistant",content:result.reply});
    if(chatHistory.length>12)chatHistory.splice(0,chatHistory.length-12);
    $("cb-status").textContent="Reply received.";
  }catch(error){add(error.message||"Could not reach the local AI. Check that Ollama is running.","bot");$("cb-status").textContent="Assistant request failed.";}
  finally{send.disabled=false;}
}
function openChat(open){$("cb").classList.toggle("open",open);$("cb-btn").setAttribute("aria-expanded",open);if(open&&!$("cb-log").children.length)add("Hi! Ask me about courses, admissions planning, or any study question. I’ll flag details that need checking with an official source.","bot");}
$("cb-btn").onclick=()=>openChat(!$("cb").classList.contains("open"));
$("cb-x").onclick=()=>openChat(false);
$("cb-form").onsubmit=e=>{e.preventDefault();ask($("cb-in").value);$("cb-in").value="";};
$("cb-chips").innerHTML=SUGG.map(t=>`<button type="button">${t}</button>`).join("");
$("cb-chips").onclick=e=>{if(e.target.tagName==="BUTTON")ask(e.target.textContent);};
const SpeechRecognition=window.SpeechRecognition||window.webkitSpeechRecognition;
const micButton=$("cb-mic");
if(!SpeechRecognition){
  micButton.disabled=true;
  micButton.title="Voice input is not supported in this browser.";
}else{
  const recognition=new SpeechRecognition();
  recognition.lang="en-IN";
  recognition.interimResults=false;
  recognition.maxAlternatives=1;
  micButton.onclick=()=>{
    if(micButton.classList.contains("listening")){recognition.stop();return;}
    try{recognition.start();micButton.classList.add("listening");micButton.setAttribute("aria-pressed","true");$("cb-status").textContent="Listening. Speak now.";}
    catch{$("cb-status").textContent="Voice input could not start. Check microphone permission.";}
  };
  recognition.onresult=event=>{
    $("cb-in").value=event.results[0][0].transcript;
    $("cb-in").focus();
    $("cb-status").textContent="Voice captured. Review your question and press Send.";
  };
  recognition.onerror=event=>{$("cb-status").textContent=event.error==="not-allowed"?"Microphone permission was denied.":"Voice recognition failed. Try typing your question.";};
  recognition.onend=()=>{micButton.classList.remove("listening");micButton.setAttribute("aria-pressed","false");};
}

/* ---------- Start ---------- */
async function start(){
  document.body.classList.remove("login-page");$("login").classList.add("hide");$("app").classList.remove("hide");
  const user=getUser();$("welcomeName").textContent=user&&user.name?user.name:"there";
  $("accountName").textContent=user&&user.name?user.name:"Student";
  $("accountMobile").textContent=user&&user.mobile?user.mobile:"Not available";
  try{
    const response=await fetch("/api/health");
    if(!response.ok)throw new Error("The app status could not be checked.");
    demoMode=Boolean((await response.json()).demoMode);
    if(!demoMode)await loadProfile(user);
  }catch(error){demoMode=true;say($("pmsg"),"Could not verify server settings. Profile, contact, and AI services are disabled for this session.",1);}
  route();
}
window.addEventListener("hashchange",route);
if(getUser())start();
