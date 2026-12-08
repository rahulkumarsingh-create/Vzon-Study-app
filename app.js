const $ = (s, root=document) => root.querySelector(s);
const $$ = (s, root=document) => [...root.querySelectorAll(s)];

const courses = [
  {id:"ioe",title:"IOE Entrance Preparation",subtitle:"Engineering entrance preparation with focused science and mathematics practice.",symbol:"IOE",tone:"purple",status:"AVAILABLE NOW",category:"available",lessons:"Physics · Chemistry · Mathematics",detail:"Prepare for engineering entrance exams with topic-based learning and practice."},
  {id:"cee",title:"CEE Medical Preparation",subtitle:"Build a strong foundation for medical entrance examination subjects.",symbol:"CEE",tone:"teal",status:"AVAILABLE NOW",category:"available",lessons:"Biology · Chemistry · Physics",detail:"Revise core science concepts and practise sample questions."},
  {id:"ielts",title:"IELTS Preparation",subtitle:"Develop your English skills for academic and general training.",symbol:"IELTS",tone:"orange",status:"AVAILABLE NOW",category:"available",lessons:"Listening · Reading · Writing · Speaking",detail:"Explore English practice activities and exam-style questions."},
  {id:"cyber",title:"Cybersecurity Foundations",subtitle:"Explore networks, security principles and safe digital practices.",symbol:"CY",tone:"blue",status:"AVAILABLE NOW",category:"available",lessons:"Networks · Security · Digital safety",detail:"Start learning core cybersecurity concepts and terminology."},
  {id:"neb",title:"NEB & +2 Preparation",subtitle:"School-level learning and revision for NEB and +2 examinations.",symbol:"NEB",tone:"purple",status:"COMING SOON",category:"soon",lessons:"Science · Management · Humanities",detail:"NEB and +2 study materials are planned for a future release."},
  {id:"ml",title:"Machine Learning",subtitle:"A guided introduction to data, models and intelligent systems.",symbol:"ML",tone:"teal",status:"COMING SOON",category:"soon",lessons:"Python · Data · ML concepts",detail:"A beginner-friendly machine learning path is planned."}
];

const questions = [
 {topic:"IOE • PHYSICS",q:"What is the SI unit of force?",options:["Joule","Newton","Watt","Pascal"],answer:1,explain:"The SI unit of force is the newton (N)."},
 {topic:"IOE • MATHEMATICS",q:"What is the derivative of x² with respect to x?",options:["x","2x","x²","2"],answer:1,explain:"Using the power rule, d(x²)/dx = 2x."},
 {topic:"CEE • BIOLOGY",q:"Which organelle is commonly called the powerhouse of the cell?",options:["Nucleus","Ribosome","Mitochondrion","Golgi apparatus"],answer:2,explain:"Mitochondria produce most of the cell's usable energy."},
 {topic:"IELTS • VOCABULARY",q:"Choose the closest meaning of “accurate”.",options:["Correct","Difficult","Unusual","Temporary"],answer:0,explain:"Accurate means correct or free from errors."},
 {topic:"CYBERSECURITY • BASICS",q:"Which is the strongest password practice?",options:["Use your name","Reuse one password","Use a long unique passphrase","Share it with friends"],answer:2,explain:"A long, unique passphrase is harder to guess and should not be reused."}
];

let currentUser = JSON.parse(localStorage.getItem("vzon_current_user") || "null");
let authMode = "login";
let quizIndex = 0, quizAnswers = [], selectedOption = null, quizActive = false;
let courseFilter = "all";

function getUsers(){ return JSON.parse(localStorage.getItem("vzon_users") || "[]"); }
function saveUsers(users){ localStorage.setItem("vzon_users", JSON.stringify(users)); }
function getAttempts(){ return JSON.parse(localStorage.getItem("vzon_attempts") || "[]"); }
function toast(message){ const el=$("#toast"); el.textContent=message; el.classList.add("show"); setTimeout(()=>el.classList.remove("show"),2600); }
function initials(name){ return (name||"G").trim().split(/\s+/).slice(0,2).map(x=>x[0]).join("").toUpperCase(); }

function renderCourses(target, filter="all"){
  const list = courses.filter(c=>filter==="all" || c.category===filter);
  target.innerHTML = list.map(c=>`
    <article class="course-card">
      <div class="course-card-top"><span class="course-symbol symbol-${c.tone}">${c.symbol}</span><span class="course-status ${c.category==="soon"?"soon":""}">${c.status}</span></div>
      <h3>${c.title}</h3><p>${c.subtitle}</p>
      <div class="course-card-foot"><span>${c.lessons}</span><button class="course-action" data-course="${c.id}" ${c.category==="soon"?"disabled":""}>${c.category==="soon"?"Coming soon":"Explore →"}</button></div>
    </article>`).join("");
}
function updateUserUI(){
  const name=currentUser?.name || "Guest learner";
  $("#sidebar-name").textContent=name; $("#sidebar-avatar").textContent=initials(name);
  $("#top-avatar").textContent=initials(name); $("#top-user-name").textContent=currentUser?name.split(" ")[0]:"Guest";
  $("#top-login").textContent=currentUser?"Log out":"Log in";
}
function showPage(name){
  if(name==="auth"){ setAuthMode("login"); }
  $$(".page").forEach(p=>p.classList.remove("active-page"));
  const page=$("#page-"+name); if(page) page.classList.add("active-page");
  const labels={home:"Overview",courses:"Explore classes",practice:"Practice tests",progress:"My progress",auth:"Account",quiz:"Sample test"};
  $("#breadcrumb-current").textContent=labels[name]||"Overview";
  $$(".nav-link").forEach(a=>a.classList.toggle("active",a.dataset.page===name));
  $("#sidebar").classList.remove("open");
  if(name==="progress") renderProgress();
  if(name==="practice") renderAttempts();
  window.scrollTo({top:0,behavior:"smooth"});
}
function setAuthMode(mode){
  authMode=mode;
  $("#auth-title").textContent=mode==="login"?"Welcome back.":"Create your account.";
  $("#auth-subtitle").textContent=mode==="login"?"Log in to continue your preparation.":"Join VZON and start your learning journey.";
  $("#name-field").hidden=mode==="login"; $("#confirm-field").hidden=mode==="login";
  $("#auth-name").required=mode==="register"; $("#auth-confirm").required=mode==="register";
  $("#auth-password").autocomplete=mode==="login"?"current-password":"new-password";
  $("#auth-submit").innerHTML=(mode==="login"?"Log in":"Create account")+" <span>→</span>";
  $$(".auth-tab").forEach(t=>t.classList.toggle("selected",t.dataset.auth===mode));
  $("#auth-error").textContent="";
}
function handleAuth(e){
  e.preventDefault();
  const email=$("#auth-email").value.trim().toLowerCase(), password=$("#auth-password").value;
  const error=$("#auth-error"); error.textContent="";
  if(authMode==="register"){
    const name=$("#auth-name").value.trim(), confirm=$("#auth-confirm").value;
    if(name.length<2){error.textContent="Please enter your full name.";return;}
    if(password.length<6){error.textContent="Use a password with at least 6 characters.";return;}
    if(password!==confirm){error.textContent="Your passwords do not match.";return;}
    const users=getUsers();
    if(users.some(u=>u.email===email)){error.textContent="An account with this email already exists.";return;}
    users.push({name,email,password}); saveUsers(users);
    currentUser={name,email}; localStorage.setItem("vzon_current_user",JSON.stringify(currentUser));
    updateUserUI(); toast("Your VZON account is ready."); showPage("home");
  }else{
    const user=getUsers().find(u=>u.email===email && u.password===password);
    if(!user){error.textContent="Email or password is incorrect. Please try again.";return;}
    currentUser={name:user.name,email:user.email};localStorage.setItem("vzon_current_user",JSON.stringify(currentUser));
    updateUserUI();toast("Welcome back, "+user.name.split(" ")[0]+".");showPage("home");
  }
}
function startQuiz(){
  quizIndex=0;quizAnswers=[];selectedOption=null;quizActive=true;renderQuestion();showPage("quiz");
}
function renderQuestion(){
  const q=questions[quizIndex];selectedOption=null;
  $("#quiz-topic").textContent=q.topic;$("#quiz-question").textContent=q.q;
  $("#quiz-counter").textContent=String(quizIndex+1).padStart(2,"0")+" / "+String(questions.length).padStart(2,"0");
  $("#quiz-progress-bar").style.width=((quizIndex+1)/questions.length*100)+"%";
  $("#quiz-options").innerHTML=q.options.map((o,i)=>`<button class="option-button" data-option="${i}"><span class="option-letter">${String.fromCharCode(65+i)}</span>${o}</button>`).join("");
  $("#next-question").disabled=true;$("#next-question").innerHTML=quizIndex===questions.length-1?"Finish test <span>✓</span>":"Next question <span>→</span>";
}
function finishQuiz(){
  const score=quizAnswers.reduce((sum,a,i)=>sum+(a===questions[i].answer?1:0),0);
  const attempt={date:new Date().toISOString(),score,total:questions.length,percent:Math.round(score/questions.length*100)};
  const attempts=getAttempts();attempts.unshift(attempt);localStorage.setItem("vzon_attempts",JSON.stringify(attempts.slice(0,30)));
  quizActive=false;
  const content=$(".quiz-content");
  content.innerHTML=`<div class="eyebrow">TEST COMPLETED</div><h1>Your effort is progress.</h1><div class="result-score">${attempt.percent}<span>%</span></div><p class="result-copy">You answered <b>${score} out of ${questions.length}</b> questions correctly.</p><div class="result-review">${questions.map((q,i)=>`<div class="review-row"><span class="${quizAnswers[i]===q.answer?"correct":"incorrect"}">${quizAnswers[i]===q.answer?"✓":"×"}</span><div><b>${q.q}</b><small>${q.explain}</small></div></div>`).join("")}</div><div class="quiz-bottom"><button class="btn btn-quiet" id="result-home">Back to overview</button><button class="btn btn-primary" id="retry-quiz">Try again <span>↻</span></button></div>`;
  $("#result-home").addEventListener("click",()=>showPage("home"));$("#retry-quiz").addEventListener("click",startQuiz);
  renderProgress();renderAttempts();
}
function renderAttempts(){
  const attempts=getAttempts(), box=$("#recent-attempts");
  if(!attempts.length){box.innerHTML='<div class="empty-state"><span>▤</span><b>No attempts yet</b><small>Your completed practice tests will appear here.</small></div>';return;}
  box.innerHTML=attempts.slice(0,4).map(a=>`<div class="history-row"><div><b>VZON Sample Test</b><small>${new Date(a.date).toLocaleString()}</small></div><span class="history-score">${a.score}/${a.total} · ${a.percent}%</span></div>`).join("");
}
function renderProgress(){
  const attempts=getAttempts(), total=attempts.length;
  $("#stat-tests").textContent=total;
  $("#stat-score").textContent=total?Math.round(attempts.reduce((s,a)=>s+a.percent,0)/total)+"%":"—";
  $("#stat-best").textContent=total?Math.max(...attempts.map(a=>a.percent))+"%":"—";
  $("#progress-history").innerHTML=total?attempts.slice(0,8).map(a=>`<div class="history-row"><div><b>VZON Sample Test</b><small>${new Date(a.date).toLocaleDateString()}</small></div><span class="history-score">${a.percent}%</span></div>`).join(""):'<div class="empty-state"><span>▥</span><b>Your progress starts here</b><small>Complete a sample test to see your results.</small></div>';
}

document.addEventListener("click",e=>{
  const page=e.target.closest("[data-page]");if(page){e.preventDefault();showPage(page.dataset.page);return;}
  const course=e.target.closest("[data-course]");if(course){const c=courses.find(x=>x.id===course.dataset.course);if(c?.category==="soon"){toast("This learning path is coming soon.");}else{toast(c.title+" content is being prepared for this demo.");}return;}
  const auth=e.target.closest("[data-auth]");if(auth){setAuthMode(auth.dataset.auth);return;}
  const option=e.target.closest("[data-option]");if(option){selectedOption=Number(option.dataset.option);$$(".option-button").forEach(b=>b.classList.toggle("selected",Number(b.dataset.option)===selectedOption));$("#next-question").disabled=false;return;}
});
$("#auth-form").addEventListener("submit",handleAuth);
$("#start-quiz").addEventListener("click",startQuiz);
$("#next-question").addEventListener("click",()=>{if(selectedOption===null)return;quizAnswers.push(selectedOption);if(quizIndex===questions.length-1)finishQuiz();else{quizIndex++;renderQuestion();}});
$("#exit-quiz").addEventListener("click",()=>{if(confirm("Exit this test? Your current answers will not be saved."))showPage("practice");});
$("#top-login").addEventListener("click",()=>{if(currentUser){currentUser=null;localStorage.removeItem("vzon_current_user");updateUserUI();toast("You have logged out.");showPage("home");}else showPage("auth");});
$("#user-chip").addEventListener("click",()=>showPage(currentUser?"progress":"auth"));
$("#sidebar-profile").addEventListener("click",()=>showPage(currentUser?"progress":"auth"));
$("#theme-toggle").addEventListener("click",()=>{document.body.classList.toggle("dark");localStorage.setItem("vzon_theme",document.body.classList.contains("dark")?"dark":"light");});
$("#mobile-menu").addEventListener("click",()=>$("#sidebar").classList.toggle("open"));
$("#course-filters").addEventListener("click",e=>{const b=e.target.closest("[data-filter]");if(!b)return;courseFilter=b.dataset.filter;$$(".filter-chip").forEach(x=>x.classList.toggle("selected",x===b));renderCourses($("#all-courses"),courseFilter);});

renderCourses($("#featured-courses"));
renderCourses($("#all-courses"));
updateUserUI();
renderAttempts();
if(localStorage.getItem("vzon_theme")==="dark")document.body.classList.add("dark");
