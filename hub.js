(function(){
"use strict";
const sections={sobre:"Sobre mim",projetos:"Projetos",resenha:"Resenha",conquistas:"Conquistas",aovivo:"Ao vivo"};
function navigate(name){const tab=document.querySelector('[data-tab="'+name+'"]');if(tab){tab.click();document.getElementById("panel-"+name).scrollIntoView({block:"start"});}}
const form=document.getElementById("terminal-form"), input=document.getElementById("terminal-input"), out=document.getElementById("terminal-output");
function line(value){const p=document.createElement("div");p.textContent=value;out.append(p);while(out.children.length>60)out.firstElementChild.remove();out.scrollTop=out.scrollHeight;}
const commands={help:"Comandos: about, projects, blog, awards, live, skills, github, clear",skills:"Java, JavaScript, HTML, CSS, MySQL, Spring Boot, React, Angular e Supabase.",github:"GitHub: github.com/GabrielTeodoro7"};
const routes={about:"sobre",projects:"projetos",blog:"resenha",awards:"conquistas",live:"aovivo"};
form.addEventListener("submit",function(e){e.preventDefault();const cmd=input.value.trim().toLowerCase();input.value="";if(!cmd)return;if(cmd==="clear"){out.textContent="";return;}line("> "+cmd);if(Object.hasOwn(routes,cmd)){line("Abrindo "+sections[routes[cmd]]);navigate(routes[cmd]);}else line(Object.hasOwn(commands,cmd)?commands[cmd]:"Comando desconhecido. Digite help.");});
const dialog=document.getElementById("command-dialog"), search=document.getElementById("command-search"), items=document.getElementById("command-items");
function render(){items.replaceChildren();Object.entries(sections).filter(([k,v])=>v.toLowerCase().includes(search.value.toLowerCase())).forEach(([k,v])=>{const b=document.createElement("button");b.type="button";b.className="btn ghost";b.textContent=v;b.onclick=()=>{dialog.close();navigate(k);};items.append(b);});}
function open(){if(!dialog.open){search.value="";render();dialog.showModal();search.focus();}}
document.getElementById("command-open").onclick=open;search.oninput=render;document.addEventListener("keydown",e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"){e.preventDefault();open();}});
const stats=document.getElementById("github-stats");
fetch("https://api.github.com/users/GabrielTeodoro7").then(r=>{if(!r.ok)throw Error();return r.json();}).then(p=>{[["Repositórios públicos",p.public_repos],["Seguidores",p.followers],["Seguindo",p.following]].forEach(([label,value])=>{const card=document.createElement("article");card.className="card";const title=document.createElement("h3");title.textContent=String(value);const desc=document.createElement("p");desc.textContent=label;card.append(title,desc);stats.append(card);});}).catch(()=>{stats.textContent="Estatísticas temporariamente indisponíveis.";});
})();