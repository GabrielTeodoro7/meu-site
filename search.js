(function(){
function normalize(s){return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");}
[["repo-search","repos"],["post-search","posts"]].forEach(function(pair){
var input=document.getElementById(pair[0]), container=document.getElementById(pair[1]);if(!input||!container)return;
var status=document.createElement("p");status.className="muted";status.setAttribute("role","status");container.after(status);
function filter(){var q=normalize(input.value.trim()), items=container.querySelectorAll("article"), count=0;items.forEach(function(item){var match=normalize(item.textContent).includes(q);item.hidden=!match;if(match)count++;});status.textContent=q&&items.length?count+" resultado(s)":"";}
input.addEventListener("input",filter);new MutationObserver(filter).observe(container,{childList:true});filter();
});
})();