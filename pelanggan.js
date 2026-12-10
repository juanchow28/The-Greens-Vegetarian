import{FB}from"./firebase-config.js";
import{BASE}from"./menu-data.js";
import{initializeApp}from"https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import{getAuth,onAuthStateChanged,signInAnonymously}from"https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import{getFirestore,doc,setDoc,collection,onSnapshot}from"https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
const $=id=>document.getElementById(id),rp=n=>"Rp "+Number(n).toLocaleString("id-ID");
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const im=s=>/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/=]+$/.test(s||"")?s:"";
function say(m){const d=document.createElement("div");d.className="modal";d.innerHTML='<div class="card" style="max-width:320px;text-align:center"><p></p><button>OK</button></div>';d.querySelector("p").textContent=m;d.querySelector("button").onclick=()=>d.remove();document.body.appendChild(d)}
let custom=[],MENU=BASE,cart={},notes={},cat="Makanan",CS=[],started=false,FIXED=0,db,auth;
const mk=()=>{const ov={};custom.forEach(m=>{if(m.bid!==undefined)ov[m.bid]=m});MENU=BASE.filter(b=>!(ov[b.id]&&ov[b.id].del)).map(b=>ov[b.id]?{id:b.id,c:ov[b.id].c,n:ov[b.id].n,p:ov[b.id].p,d:ov[b.id].d,img:ov[b.id].img}:b).concat(custom.filter(m=>m.bid===undefined))},fm=i=>MENU.find(x=>String(x.id)===String(i));
function buildMenu(){
 CS=[...new Set(MENU.map(m=>m.c))];if(!CS.includes(cat))cat=CS[0];
 $("cats").innerHTML=CS.map((c,i)=>`<button class="${c===cat?"on":""}" data-a="cat" data-i="${i}">${esc(c)}</button>`).join("");
 $("menu").innerHTML=MENU.filter(m=>m.c===cat).map(m=>`<div class="card item">${im(m.img)?`<img class="ph" src="${im(m.img)}" alt="${esc(m.n)}" loading="lazy">`:`<div class="em">${({Makanan:"🥗",Camilan:"🥟",Minuman:"🥤"})[m.c]||"🌱"}</div>`}<b>${esc(m.n)}</b><small>${esc(m.d)}</small><b style="color:var(--g)">${rp(m.p)}</b>
 <div class="q"><button class="o" data-a="chg" data-i="${esc(m.id)}" data-d="-1">−</button><span id="q${esc(m.id)}">${cart[m.id]||0}</span><button data-a="chg" data-i="${esc(m.id)}" data-d="1">+</button></div>
 <div class="nt ${cart[m.id]?"":"hide"}" id="n${esc(m.id)}"><input data-n="${esc(m.id)}" maxlength="80" placeholder="Catatan, cth: tanpa pedas" value="${esc(notes[m.id]||"")}"><div class="chips">${(m.c==="Minuman"?["Kurangi gula","Tanpa es","Es dipisah"]:["Tanpa pedas","Tanpa bawang","Tanpa sambal","Pedas sedang"]).map(t=>`<button type="button" class="o" data-a="chip" data-i="${esc(m.id)}" data-d="${t}">${t}</button>`).join("")}</div></div></div>`).join("");cartUI()}
function chg(id,d){cart[id]=Math.max(0,(cart[id]||0)+d);if(!cart[id])delete cart[id];const e=$("q"+id);if(e)e.textContent=cart[id]||0;const n=$("n"+id);if(n)n.classList.toggle("hide",!cart[id]);if(!cart[id])delete notes[id];cartUI()}
function cartUI(){let t=0;const ids=Object.keys(cart).filter(i=>fm(i));$("cartList").textContent=ids.length?ids.map(i=>{const m=fm(i);t+=m.p*cart[i];return cart[i]+"× "+m.n+(notes[i]?" ("+notes[i]+")":"")}).join(", "):"Keranjang kosong";$("cartTot").textContent=rp(t)}
async function submit(){
 const tb=FIXED||parseInt($("tbl").value);if(!tb||tb<1)return say("Masukkan nomor meja terlebih dahulu.");
 const items=Object.keys(cart).filter(i=>fm(i)).map(i=>({n:fm(i).n,q:cart[i],p:fm(i).p,note:(notes[i]||"").trim().slice(0,80)}));if(!items.length)return say("Pilih minimal satu menu.");
 const o={id:Date.now().toString(36)+Math.random().toString(36).slice(2,5),table:tb,items,total:items.reduce((s,x)=>s+x.q*x.p,0),ts:Date.now(),paid:false,src:"pelanggan",by:"pelanggan",note:$("note").value.trim().slice(0,120)};
 try{await setDoc(doc(db,"orders",o.id),o);setDoc(doc(db,"logs",o.id),{ts:Date.now(),uid:auth.currentUser.uid,user:"pelanggan",action:"Pesanan pelanggan",detail:"Meja "+tb+" · "+rp(o.total)}).catch(()=>{});cart={};notes={};$("note").value="";$("dmsg").textContent="Meja "+tb+" · Total "+rp(o.total);$("order").classList.add("hide");$("done").classList.remove("hide");buildMenu()}
 catch(e){say("Pesanan belum terkirim. Silakan coba lagi atau panggil pelayan.")}}
document.addEventListener("input",e=>{const id=e.target.dataset.n;if(id!==undefined){notes[id]=e.target.value;cartUI()}});
const A={chip:(i,d)=>{const c=(notes[i]||"").split(", ").filter(Boolean);if(!c.includes(d))c.push(d);notes[i]=c.join(", ").slice(0,80);const inp=document.querySelector(`input[data-n="${CSS.escape(i)}"]`);if(inp)inp.value=notes[i];cartUI()},cat:i=>{cat=CS[i];buildMenu()},chg:(i,d)=>chg(i,+d),submit,again:()=>{$("done").classList.add("hide");$("order").classList.remove("hide")}};
document.addEventListener("click",e=>{const b=e.target.closest("[data-a]");if(b)A[b.dataset.a]?.(b.dataset.i,b.dataset.d)});
function start(){started=true;onSnapshot(collection(db,"menu"),s=>{custom=s.docs.map(d=>d.data());mk();buildMenu()},()=>say("Menu tidak dapat dimuat. Silakan muat ulang halaman."))}
if(FB.apiKey.startsWith("ISI")){$("cfg").classList.remove("hide");$("order").classList.add("hide")}
else{const app=initializeApp(FB);auth=getAuth(app);db=getFirestore(app);
 const m=new URLSearchParams(location.search).get("meja");if(m&&/^\d{1,3}$/.test(m)&&+m>0){FIXED=+m;$("tbl").value=m;$("tbl").readOnly=true;$("tbl").style.opacity=".75";$("tl").textContent="Nomor Meja 🔒 (tetap)";$("th").classList.add("hide")}
 buildMenu();onAuthStateChanged(auth,u=>{if(u){if(!started)start()}else signInAnonymously(auth).catch(()=>say("Tidak dapat terhubung ke server."))})}
