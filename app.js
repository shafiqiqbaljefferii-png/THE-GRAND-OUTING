(() => {
  const views=[...document.querySelectorAll(".view")];
  const navLinks=[...document.querySelectorAll(".nav-link")];
  const desktopLinks=[...document.querySelectorAll(".desktop-nav a")];
  const validViews=new Set(views.map(v=>v.id));
  function route(){
    const requested=(location.hash||"#lobby").slice(1);
    const id=validViews.has(requested)?requested:"lobby";
    views.forEach(view=>view.classList.toggle("active",view.id===id));
    [...navLinks,...desktopLinks].forEach(link=>link.classList.toggle("active",link.getAttribute("href")==="#"+id));
    window.scrollTo({top:0,behavior:"smooth"});
  }
  window.addEventListener("hashchange",route);route();

  const filters=[...document.querySelectorAll(".filter")];
  filters.forEach(button=>button.addEventListener("click",()=>{
    filters.forEach(item=>item.classList.toggle("active",item===button));
    const category=button.dataset.filter;
    document.querySelectorAll(".directory-card").forEach(card=>{
      card.hidden=category!=="all"&&card.dataset.category!==category;
    });
  }));

  document.querySelectorAll(".save-btn").forEach(button=>button.addEventListener("click",()=>{
    const saved=button.classList.toggle("saved");
    button.textContent=saved?"♥":"♡";
    button.setAttribute("aria-pressed",String(saved));
  }));

  const dialog=document.getElementById("ideaDialog");
  const openDialog=document.getElementById("newActivity");
  if(openDialog&&dialog)openDialog.addEventListener("click",()=>dialog.showModal());
  const closeDialog=document.querySelector(".dialog-close");
  if(closeDialog)closeDialog.addEventListener("click",()=>dialog.close());
  const submit=document.getElementById("submitIdea");
  if(submit)submit.addEventListener("click",event=>{
    event.preventDefault();
    const title=document.getElementById("ideaTitle").value.trim();
    if(!title){document.getElementById("ideaTitle").focus();return;}
    const category=document.getElementById("ideaType").value;
    const card=document.createElement("article");card.className="directory-card";card.dataset.category=category;
    const image=document.createElement("div");image.className="directory-image";
    image.style.background="linear-gradient(135deg,#8a7770,#c8b7a6)";
    const label=document.createElement("span");label.textContent="COMMUNITY SUGGESTION";
    const save=document.createElement("button");save.className="save-btn";save.type="button";save.textContent="♡";save.setAttribute("aria-label","Save experience");
    save.addEventListener("click",()=>{const active=save.classList.toggle("saved");save.textContent=active?"♥":"♡";save.setAttribute("aria-pressed",String(active));});
    image.append(label,save);
    const info=document.createElement("div");info.className="directory-info";
    const copy=document.createElement("div");const heading=document.createElement("h3");heading.textContent=title;
    const description=document.createElement("p");description.textContent="A community-suggested idea, saved in this browser.";
    const arrow=document.createElement("span");arrow.textContent="↗";copy.append(heading,description);info.append(copy,arrow);card.append(image,info);
    document.getElementById("activityGrid").prepend(card);
    dialog.close();document.getElementById("ideaTitle").value="";
    filters.forEach(item=>item.classList.toggle("active",item.dataset.filter==="all"));
    document.querySelectorAll(".directory-card").forEach(item=>item.hidden=false);
  });

  const languageSelect=document.getElementById("languageSelect");
  const languageButton=document.getElementById("languageButton");
  if(languageButton)languageButton.addEventListener("click",()=>{location.hash="#settings";setTimeout(()=>languageSelect?.focus(),100);});
  if(languageSelect){
    const saved=localStorage.getItem("tgo-language");
    if(saved&&[...languageSelect.options].some(option=>option.value===saved))languageSelect.value=saved;
    languageSelect.addEventListener("change",()=>{localStorage.setItem("tgo-language",languageSelect.value);languageButton.textContent=languageSelect.value.toUpperCase()+" ⌄";});
    languageButton.textContent=languageSelect.value.toUpperCase()+" ⌄";
  }

  const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{
    if(entry.isIntersecting){entry.target.classList.add("seen");observer.unobserve(entry.target);}
  }),{threshold:.12});
  document.querySelectorAll(".experience-card,.directory-card,.section-title-row,.community-copy,.settings-row").forEach(element=>{
    element.classList.add("reveal");observer.observe(element);
  });
})();