export const loginPage = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Reading desk</title>
<style>body{background:#f8f8f4;color:#172a44;font:17px/1.6 system-ui;margin:12vh auto;padding:24px;max-width:520px}h1{font:46px Georgia}button{background:#284bb4;color:white;font:inherit;border:0;border-radius:12px;padding:12px 20px;cursor:pointer}small{color:#284bb4;letter-spacing:2px}</style>
<small>PRIVATE STUDY</small><h1>Reading desk</h1><p id="status">Sign in to review your sources, review suggestions and continue practice.</p>
<button id="login">Sign in with GitHub</button>
<script>
const statusBox=document.querySelector("#status");
const hex=b=>Array.from(new Uint8Array(b),n=>n.toString(16).padStart(2,"0")).join("");
document.querySelector("#login").onclick=async()=>{
const nonce=hex(crypto.getRandomValues(new Uint8Array(32)));
sessionStorage.setItem("study",nonce);
location.assign("/login?study=1&challenge="+hex(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(nonce))));
};
(async()=>{
const fragment=location.hash.slice(1);
if(!fragment)return;
history.replaceState(null,"","/study/");
const nonce=sessionStorage.getItem("study");
sessionStorage.removeItem("study");
try{
if(!nonce||!fragment.startsWith("ticket="))throw Error();
const r=await fetch("/exchange",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({ticket:fragment.slice(7),nonce,study:true})});
if(!r.ok)throw Error();
location.replace("/study/")
}catch{statusBox.textContent="Owner login failed or expired. Please retry."}
})();
</script>`;
