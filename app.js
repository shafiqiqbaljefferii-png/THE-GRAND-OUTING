(() => {
  "use strict";

  const $ = id => document.getElementById(id);
  const screens = [...document.querySelectorAll(".screen")];
  const navLinks = [...document.querySelectorAll(".topnav a,.bottom-nav a")];
  const validRoutes = new Set(screens.map(screen => screen.id));
  let map = null, mapReady = false, searchMarker = null, searchTimer = null;
  let toastTimer = null, searchRequest = 0;

  function toast(message) {
    const el = $("toast");
    if (!el) return;
    el.textContent = message;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2800);
  }

  function currentRoute() {
    const candidate = (location.hash || "#discover").slice(1);
    return validRoutes.has(candidate) ? candidate : "discover";
  }

  function route() {
    const id = currentRoute();
    screens.forEach(screen => {
      const active = screen.id === id;
      screen.classList.toggle("active", active);
      screen.setAttribute("aria-hidden", String(!active));
    });
    navLinks.forEach(link => {
      const active = link.getAttribute("href") === "#" + id;
      link.classList.toggle("active", active);
      if (active) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });

    const root = document.documentElement;
    const previous = root.style.scrollBehavior;
    root.style.scrollBehavior = "auto";
    window.scrollTo(0, 0);
    root.style.scrollBehavior = previous;

    if (id === "world") {
      requestAnimationFrame(() => {
        initMap();
        if (map) setTimeout(() => map.invalidateSize(), 80);
      });
    }
  }

  function navigate(id) {
    if (!validRoutes.has(id)) return;
    const hash = "#" + id;
    if (location.hash === hash || (!location.hash && id === "discover")) route();
    else location.hash = hash;
  }

  // One navigation handler for desktop and mobile. Also handles tapping the
  // currently selected tab, which must still return the user to page top.
  document.addEventListener("click", event => {
    const link = event.target.closest('a[href^="#"]');
    if (!link) return;
    const id = link.getAttribute("href").slice(1);
    if (!validRoutes.has(id)) return;
    event.preventDefault();
    navigate(id);
  });

  window.addEventListener("hashchange", route);
  window.addEventListener("pageshow", route);
  if (!location.hash || !validRoutes.has(location.hash.slice(1))) {
    history.replaceState(null, "", location.pathname + location.search + "#discover");
  }
  route();

  const cities = [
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

  function setPlaceTitle(name, country) {
    const title = $("placeTitle");
    title.replaceChildren(document.createTextNode(name));
    if (country) {
      title.appendChild(document.createElement("br"));
      const em = document.createElement("em");
      em.textContent = country + ".";
      title.appendChild(em);
    }
  }

  function selectCity(city) {
    setPlaceTitle(city.name, city.country);
    $("placeDescription").textContent = city.desc || "Explore public destinations and experiences in this location.";
    $("placeRegion").textContent = city.region || "WORLD DIRECTORY";
    if (map) {
      map.setView(city.coords, city.name === "Miri" ? 9 : 11, {animate:true});
      if (searchMarker) map.removeLayer(searchMarker);
      const popup = document.createElement("div");
      const strong = document.createElement("strong");
      strong.textContent = city.name + ", " + city.country;
      const detail = document.createElement("div");
      detail.textContent = "Destination directory";
      popup.append(strong, detail);
      searchMarker = L.marker(city.coords).addTo(map).bindPopup(popup).openPopup();
    }
  }

  function initMap() {
    if (mapReady || !$("worldMap") || !window.L) return;
    mapReady = true;
    map = L.map("worldMap", {scrollWheelZoom:false, worldCopyJump:true}).setView([19,12],2);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom:18,
      attribution:'&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'
    }).addTo(map);

    cities.forEach(city => {
      const marker = L.circleMarker(city.coords, {
        radius:6, color:"#762f38", weight:2, fillColor:"#f4f1eb", fillOpacity:1
      }).addTo(map);
      const popup = document.createElement("div");
      const strong = document.createElement("strong");
      strong.textContent = city.name + ", " + city.country;
      const detail = document.createElement("div");
      detail.textContent = city.region;
      popup.append(strong, detail);
      marker.bindPopup(popup);
      marker.on("click", () => selectCity(city));
    });
    setTimeout(() => map.invalidateSize(), 100);
  }

  async function searchPlace(query) {
    const term = query.trim();
    if (!term) return;
    // Every new search invalidates older network responses, including when the
    // new query matches a featured city and does not need a network request.
    const requestId = ++searchRequest;
    const localMatch = cities.find(city => (city.name + " " + city.country).toLowerCase().includes(term.toLowerCase()));
    if (localMatch) { selectCity(localMatch); return; }
    try {
      const response = await fetch("https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=" + encodeURIComponent(term), {
        headers: {"Accept":"application/json"}
      });
      if (!response.ok) throw new Error("Search service unavailable");
      const results = await response.json();
      if (requestId !== searchRequest) return;
      if (!results.length) { toast("No destination found. Try another city or country."); return; }

      const item = results[0];
      const coords = [Number(item.lat), Number(item.lon)];
      if (!Number.isFinite(coords[0]) || !Number.isFinite(coords[1])) throw new Error("Invalid coordinates");
      if (map) {
        map.setView(coords, 10, {animate:true});
        if (searchMarker) map.removeLayer(searchMarker);
        const popup = document.createElement("div");
        const strong = document.createElement("strong");
        strong.textContent = item.name || term;
        const detail = document.createElement("div");
        detail.textContent = item.display_name || "";
        popup.append(strong, detail);
        searchMarker = L.marker(coords).addTo(map).bindPopup(popup).openPopup();
      }
      setPlaceTitle(item.name || term);
      $("placeDescription").textContent = item.display_name || "Map search result.";
      $("placeRegion").textContent = (item.type || "DESTINATION").replace(/_/g," ").toUpperCase();
    } catch (error) {
      if (requestId === searchRequest) toast("Destination search is temporarily unavailable. Try a featured city.");
    }
  }

  $("placeSearch")?.addEventListener("input", event => {
    clearTimeout(searchTimer);
    const query = event.target.value;
    searchTimer = setTimeout(() => {
      if (query.trim().length > 2) searchPlace(query);
    }, 900);
  });
  $("placeSearch")?.addEventListener("keydown", event => {
    if (event.key === "Enter") {
      clearTimeout(searchTimer);
      searchPlace(event.target.value);
    }
  });
  $("clearPlace")?.addEventListener("click", () => {
    $("placeSearch").value = "";
    searchRequest++;
    if (map) {
      map.setView([19,12],2);
      if (searchMarker) map.removeLayer(searchMarker);
      searchMarker = null;
    }
    setPlaceTitle("The world", "");
    $("placeDescription").textContent = "Choose a destination on the map or search for somewhere you would love to discover.";
    $("placeRegion").textContent = "ALL CONTINENTS";
  });
  $("openPlaceSearch")?.addEventListener("click", () => $("placeSearch")?.focus());

  $("locateMe")?.addEventListener("click", () => {
    if (!navigator.geolocation) { toast("Location is not available in this browser."); return; }
    toast("Finding an approximate area…");
    navigator.geolocation.getCurrentPosition(position => {
      const coords = [position.coords.latitude, position.coords.longitude];
      if (map) map.setView(coords,8,{animate:true});
      setPlaceTitle("Around", "your area");
      $("placeDescription").textContent = "The map is centred on an approximate area for this session. No personal location is saved or shown to other users.";
      $("placeRegion").textContent = "PRIVATE SESSION";
    }, () => toast("Location permission was not granted. Search for a city instead."), {
      enableHighAccuracy:false, timeout:8000, maximumAge:300000
    });
  });

  function openCity(name) {
    navigate("world");
    setTimeout(() => {
      initMap();
      const city = cities.find(item => item.name.toLowerCase() === name.toLowerCase());
      if (city) selectCity(city);
      else searchPlace(name);
    }, 180);
  }

  document.querySelectorAll(".city-chips [data-city]").forEach(button => {
    button.addEventListener("click", () => openCity(button.dataset.city));
  });

  const userSearch = $("userSearch");
  const peopleFilter = $("peopleFilter");
  function filterPeople() {
    const query = (userSearch?.value || "").trim().toLowerCase();
    const region = peopleFilter?.value || "all";
    let count = 0;
    document.querySelectorAll(".person-card").forEach(card => {
      const haystack = [card.dataset.username,card.dataset.name,card.dataset.city].join(" ").toLowerCase();
      const visible = haystack.includes(query) && (region === "all" || card.dataset.region === region);
      card.hidden = !visible;
      if (visible) count++;
    });
    $("peopleEmpty").hidden = count !== 0;
    $("peopleResultCount").textContent = count + " SAMPLE PROFILE" + (count === 1 ? "" : "S") + " FOUND";
  }
  userSearch?.addEventListener("input", filterPeople);
  peopleFilter?.addEventListener("change", filterPeople);
  $("searchFocus")?.addEventListener("click", () => {
    navigate("people");
    setTimeout(() => userSearch?.focus(), 100);
  });
  document.querySelectorAll(".profile-open").forEach(button => {
    button.addEventListener("click", () => toast("@" + button.dataset.profile + " is a fictional preview profile. Real member profiles are not connected yet."));
  });

  document.querySelectorAll(".destination[data-city]").forEach(card => {
    card.addEventListener("click", () => openCity(card.dataset.city));
  });

  const profileForm = $("profileForm");
  const profileFields = {
    displayName: $("editDisplayName"),
    username: $("editUsername"),
    bio: $("editBio")
  };
  const profileStorageKey = "tgo.profileDraft.v1";

  function renderProfileDraft(data) {
    $("profileDisplayName").textContent = data.displayName || "Your display name";
    $("profileHandle").textContent = data.username ? "@" + data.username + " · Profile draft" : "@yourusername · Profile draft";
    $("profileBio").textContent = data.bio || "Your short introduction will appear here. Share your interests and the kind of experiences you enjoy.";
  }

  function loadProfileDraft() {
    try {
      const saved = JSON.parse(localStorage.getItem(profileStorageKey) || "{}");
      Object.keys(profileFields).forEach(key => {
        if (profileFields[key]) profileFields[key].value = typeof saved[key] === "string" ? saved[key] : "";
      });
      renderProfileDraft(saved);
    } catch {
      $("profileFeedback").textContent = "This browser could not read the saved draft. You can still enter and save a new one.";
    }
  }

  profileForm?.addEventListener("submit", event => {
    event.preventDefault();
    const data = {
      displayName: profileFields.displayName.value.trim(),
      username: profileFields.username.value.trim().replace(/^@/, ""),
      bio: profileFields.bio.value.trim()
    };
    if (data.username && !/^[A-Za-z0-9._]{3,24}$/.test(data.username)) {
      $("profileFeedback").textContent = "Username must be 3–24 characters using letters, numbers, dots or underscores.";
      profileFields.username.focus();
      return;
    }
    if (data.displayName.length > 40 || data.bio.length > 180) {
      $("profileFeedback").textContent = "Please shorten the display name or introduction.";
      return;
    }
    try {
      localStorage.setItem(profileStorageKey, JSON.stringify(data));
      renderProfileDraft(data);
      $("profileDraftStatus").textContent = "SAVED ON THIS DEVICE";
      $("profileFeedback").textContent = "Profile draft saved on this browser only.";
    } catch {
      $("profileFeedback").textContent = "The browser could not save this draft. Check available device storage.";
    }
  });

  $("resetProfile")?.addEventListener("click", () => {
    try { localStorage.removeItem(profileStorageKey); } catch {}
    Object.values(profileFields).forEach(field => { if (field) field.value = ""; });
    renderProfileDraft({});
    $("profileDraftStatus").textContent = "LOCAL DRAFT";
    $("profileFeedback").textContent = "The local draft has been reset.";
  });

  loadProfileDraft();
})();