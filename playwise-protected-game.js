import{initializeApp}from"https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import{getAuth,onAuthStateChanged}from"https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
const auth=getAuth(initializeApp({apiKey:"AIzaSyBPuo0HcIfWIQ-kBA3bj4FUxyP1TTDxnp4",authDomain:"playwise-learning.firebaseapp.com",projectId:"playwise-learning",storageBucket:"playwise-learning.firebasestorage.app",messagingSenderId:"39738730345",appId:"1:39738730345:web:ada6b886306aaa62613ff8",measurementId:"G-T2G6DGPXE7"}));
const status=document.getElementById("status"),frame=document.getElementById("game"),panel=document.getElementById("panel"),link=document.getElementById("login");
let generation=0;
const passKey="playwise-access-pass-v2";
const gameName=document.body.dataset.protectedGame;
if(!/^[a-z0-9-]+\.html$/.test(gameName||""))throw Error("Invalid game name");
const endpoint="https://playwise-access.sivanelb1.workers.dev/games/"+encodeURIComponent(gameName);
function clearPass(){try{sessionStorage.removeItem(passKey)}catch{}}
function savePass(user,pass){try{if(pass)sessionStorage.setItem(passKey,JSON.stringify({uid:user.uid,pass}));else clearPass()}catch{}}
async function requestGame(user){
 let saved;try{saved=JSON.parse(sessionStorage.getItem(passKey)||"null")}catch{}
 const send=authorization=>fetch(endpoint,{headers:{Authorization:authorization},cache:"no-store"});
 let res;
 if(saved?.uid===user.uid&&typeof saved.pass==="string"){
   res=await send("Playwise "+saved.pass);
   if(res.status===401){clearPass();res=null;}
 }else clearPass();
 if(!res)res=await send("Bearer "+await user.getIdToken());
 if(auth.currentUser?.uid===user.uid&&res.ok)savePass(user,res.headers.get("X-Playwise-Pass"));
 else if(!res.ok)clearPass();
 return res;
}

function blocked(message){panel.classList.remove("loading");frame.hidden=true;frame.removeAttribute("srcdoc");panel.hidden=false;status.textContent=message;link.hidden=false;}
onAuthStateChanged(auth,async user=>{const run=++generation;if(!user){clearPass();blocked("כדי לשחק, יש להתחבר לחשבון.");return;}try{const res=await requestGame(user);if(run!==generation)return;if(!res.ok){const data=await res.json().catch(()=>({}));blocked(["TRIAL_EXPIRED","SUBSCRIPTION_EXPIRED"].includes(data.reason)?"תקופת הגישה הסתיימה. פנו למורה לחידוש המנוי.":data.reason==="ACCOUNT_DISABLED"?"החשבון אינו פעיל. פנו למורה.":"לא ניתן לפתוח את המשחק כרגע. ("+(data.reason||res.status)+")");return;}const html=await res.text();if(run!==generation)return;if(!/text\/html/i.test(res.headers.get("content-type")||"")||!/<head\b[^>]*>/i.test(html))throw Error("Unexpected response");frame.srcdoc=html.replace(/<head\b[^>]*>/i,m=>m+'<base href="https://sivanelb1.github.io/my-learning-games/">');frame.hidden=false;panel.hidden=true;}catch(e){if(run===generation)blocked("לא הצלחנו לטעון את המשחק. נסו שוב.");}});
