(() => {
  "use strict";
  const screens=[...document.querySelectorAll(".screen")];
  const nav=[...document.querySelectorAll(".topnav a,.bottom-nav a")];
  const valid=new Set(screens.map(s=>s.id));
  let map=null, mapReady=false, searchMarker=null, searchTimer=null;
  const $=id=>document.getElementById(id);
  const toast=(message)=>{const el=$("toast");if(!el)return;el.textContent=message;el.classList.add("show");clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove("show"),2800)};
  function route(){
    const wanted=(location.hash||"#discover").slice(1), id=valid.has(wanted)?wanted:"discover";
    screens.forEach(s=>s.classList.toggle("active",s.id===id));
    nav.forEach(a=>a.classList.toggle("active",a.getAttribute("href")==="#"+id));
    window.scrollTo({top:0,behavior:"instant"});
    if(id==="world")setTimeout(initMap,80);
  }
  window.addEventListener("hashchange",route);route();

  const cities=[
    {name:"Miri",country:"Malaysia",region:"Southeast Asia",coords:[4.3995,113.9914],desc:"A coastal city in Sarawak, known for its waterfront, food and access to rainforest experiences."},
    {name:"Kuala Lumpur",country:"Malaysia",region:"Southeast Asia",coords:[3.139,101.6869],desc:"A lively capital of food, architecture, shopping and culture."},
    {name:"Singapore",country:"Singapore",region:"Southeast Asia",coords:[1.3521,103.8198],desc:"A garden city with bold architecture, neighbourhood discoveries and a rich food culture."},
    {name:"Tokyo",country:"Japan",region:"East Asia",coords:[35.6762,139.6503],desc:"A city of distinct neighbourhoods, late-night streets, design and remarkable food."},
    {name:"Seoul",country:"South Korea",region:"East Asia",coords:[37.5665,126.978],desc:"A meeting point of contemporary culture, historic streets and creative energy."},
    {name:"London",country:"United Kingdom",region:"Europe",coords:[51.5072,-0.1276],desc:"Museums, markets, parks and neighbourhoods with stories around every corner."},
    {name:"Paris",country:"France",region:"Europe",coords:[48.8566,2.3522],desc:"Art, architecture, cafés and long walks along the river."},
    {name:"New York",country:"United States",region:"North America",coords:[40.7128,-74.006],desc:"An ever-moving city of culture, food, music and neighbourhood character."},
    {name:"Sydney",country:"Australia",region:"Oceania",coords:[-33.8688,151.2093],desc:"Harbour walks, beaches, galleries and a relaxed outdoor rhythm."},
    {name:"Dubai",country:"United Arab Emirates",region:"Middle East",coords:[25.2048,55.2708],desc:"A global crossroads known for architecture, hospitality and desert landscapes."},
    {name:"Cape Town",country:"South Africa",region:"Africa",coords:[-33.9249,18.4241],desc:"Ocean, mountain trails, food and creative neighbourhoods."},
    {name:"Vancouver",country:"Canada",region:"North America",coords:[49.2827,-123.1207],desc:"A coastal city where urban culture meets mountains and the Pacific."}
  ];
  function selectCity(city){
    $("placeTitle").innerHTML=city.name+"<br><em>"+city.country+".</em>";
    $("placeDescription").textContent=city.desc||"Explore public destinations and experiences in this location.";
    $("placeRegion").textContent=city.region||"WORLD DIRECTORY";
    if(map){map.setView(city.coords,city.name==="Miri"?9:11,{animate:true});if(searchMarker)map.removeLayer(searchMarker);searchMarker=L.marker(city.coords).addTo(map).bindPopup("<b>"+city.name+", "+city.country+"</b><br>Destination search result").openPopup();}
  }
  function initMap(){
    if(mapReady||!$("worldMap")||!window.L)return;
    mapReady=true;
    map=L.map("worldMap",{scrollWheelZoom:false,worldCopyJump:true}).setView([19,12],2);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:18,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'}).addTo(map);
    cities.forEach(city=>L.circleMarker(city.coords,{radius:6,color:"#763b3c",weight:2,fillColor:"#f2f0e9",fillOpacity:1}).addTo(map).bindPopup("<b>"+city.name+", "+city.country+"</b><br><span style='color:#777'>"+city.region+"</span>").on("click",()=>selectCity(city)));
    setTimeout(()=>map.invalidateSize(),100);
  }
  async function searchPlace(query){
    if(!query.trim())return;
    const match=cities.find(c=>(c.name+" "+c.country).toLowerCase().includes(query.toLowerCase()));
    if(match){selectCity(match);return;}
    try{
      const response=await fetch("https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q="+encodeURIComponent(query));
      if(!response.ok)throw new Error("Search service unavailable");
      const results=await response.json();
      if(!results.length){toast("No destination found. Try another city or country.");return;}
      const item=results[0], coords=[Number(item.lat),Number(item.lon)];
      if(map){map.setView(coords,10,{animate:true});if(searchMarker)map.removeLayer(searchMarker);searchMarker=L.marker(coords).addTo(map).bindPopup("<b>"+item.display_name.split(",").slice(0,2).join(",")+"</b><br>Map search result").openPopup();}
      $("placeTitle").innerHTML=item.name||query;
      $("placeDescription").textContent=item.display_name;
      $("placeRegion").textContent=(item.type||"DESTINATION").replace(/_/g," ").toUpperCase();
    }catch(error){toast("Destination search is temporarily unavailable. Try a featured city.");}
  }
  $("placeSearch")?.addEventListener("input",e=>{clearTimeout(searchTimer);const q=e.target.value;searchTimer=setTimeout(()=>{if(q.trim().length>2)searchPlace(q)},650)});
  $("placeSearch")?.addEventListener("keydown",e=>{if(e.key==="Enter"){clearTimeout(searchTimer);searchPlace(e.target.value)}});
  $("clearPlace")?.addEventListener("click",()=>{$("placeSearch").value="";if(map){map.setView([19,12],2);if(searchMarker)map.removeLayer(searchMarker);}});
  $("city-chips");
  document.querySelectorAll("[data-city]").forEach(button=>button.addEventListener("click",()=>{const name=button.dataset.city;location.hash="#world";setTimeout(()=>{initMap();const city=cities.find(c=>c.name.toLowerCase()===name.toLowerCase());if(city)selectCity(city);else searchPlace(name);},120)}));
  $("openPlaceSearch")?.addEventListener("click",()=>$("placeSearch")?.focus());
  $("locateMe")?.addEventListener("click",()=>{
    if(!navigator.geolocation){toast("Location is not available in this browser.");return;}
    toast("Finding an approximate area…");
    navigator.geolocation.getCurrentPosition(pos=>{
      const coords=[pos.coords.latitude,pos.coords.longitude];
      if(map)map.setView(coords,8,{animate:true});
      $("placeTitle").innerHTML="Around<br><em>your area.</em>";
      $("placeDescription").textContent="The map is centred on an approximate area for this session. No personal location is saved or shown to other users.";
      $("placeRegion").textContent="PRIVATE SESSION";
    },()=>toast("Location permission was not granted. Search for a city instead."),{enableHighAccuracy:false,timeout:8000,maximumAge:300000});
  });

  const userSearch=$("userSearch"), peopleFilter=$("peopleFilter");
  function filterPeople(){
    const query=(userSearch?.value||"").trim().toLowerCase(), region=peopleFilter?.value||"all";
    let count=0;
    document.querySelectorAll(".person-card").forEach(card=>{
      const hay=(card.dataset.username+" "+card.dataset.name+" "+card.dataset.city).toLowerCase();
      const visible=hay.includes(query)&&(region==="all"||card.dataset.region===region);
      card.hidden=!visible;if(visible)count++;
    });
    $("peopleEmpty").hidden=count!==0;
    $("peopleResultCount").textContent=count+" SAMPLE PROFILE"+(count===1?"":"S")+" FOUND";
  }
  userSearch?.addEventListener("input",filterPeople);
  peopleFilter?.addEventListener("change",filterPeople);
  $("searchFocus")?.addEventListener("click",()=>{location.hash="#people";setTimeout(()=>$("userSearch")?.focus(),100)});
  document.querySelectorAll(".profile-open").forEach(button=>button.addEventListener("click",()=>toast("@"+button.dataset.profile+" is a fictional preview profile. Real member profiles are not connected yet.")));

  document.querySelectorAll(".destination").forEach(card=>card.addEventListener("click",()=>{const city=card.dataset.city;location.hash="#world";setTimeout(()=>{initMap();const match=cities.find(c=>c.name===city);if(match)selectCity(match)},120)}));
})();