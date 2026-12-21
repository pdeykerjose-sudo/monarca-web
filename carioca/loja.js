"use strict";
const form=document.querySelector("#uidform"), uid=document.querySelector("#uid"), status=document.querySelector("#status"), catalog=document.querySelector("#catalog");
form.addEventListener("submit",e=>{
  e.preventDefault();
  if(uid.value.trim().toUpperCase()!=="DEMO-CARIOCA"){status.textContent="Use somente o UID fictício DEMO-CARIOCA.";return;}
  uid.value="";status.textContent="";form.hidden=true;catalog.hidden=false;
  catalog.querySelector("#reset").focus();
});
document.querySelector("#reset").addEventListener("click",()=>{catalog.hidden=true;form.hidden=false;uid.focus();});
