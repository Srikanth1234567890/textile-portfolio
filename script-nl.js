const menuButton = document.querySelector(".menu-button");
const navLinks = document.querySelector(".nav-links");
const year = document.querySelector("#year");
const languageSelect = document.querySelector("[data-language-select]");

languageSelect?.addEventListener("change", () => {
  window.location.assign(languageSelect.value);
});

if ("scrollRestoration" in window.history) {
  window.history.scrollRestoration = window.location.hash ? "auto" : "manual";
}

window.addEventListener("pageshow", (event) => {
  if (event.persisted) return;
  if (!window.location.hash || window.location.hash === "#top") {
    window.scrollTo({ top: 0, behavior: "instant" });
  }
});

function restoreBrowserScroll() {
  if ("scrollRestoration" in window.history) {
    window.history.scrollRestoration = "auto";
  }
}

window.addEventListener("pagehide", restoreBrowserScroll);
["pointerdown", "keydown", "wheel", "touchstart"].forEach((eventName) => {
  window.addEventListener(eventName, restoreBrowserScroll, { once: true, passive: true });
});

if (year) {
  year.textContent = new Date().getFullYear();
}

function closeMenu() {
  if (!menuButton || !navLinks) return;
  navLinks.classList.remove("open");
  menuButton.setAttribute("aria-expanded", "false");
  menuButton.setAttribute("aria-label", "Navigatiemenu openen");
}

if (menuButton && navLinks) {
  menuButton.addEventListener("click", () => {
    const isOpen = navLinks.classList.toggle("open");
    menuButton.setAttribute("aria-expanded", String(isOpen));
    menuButton.setAttribute("aria-label", isOpen ? "Navigatiemenu sluiten" : "Navigatiemenu openen");
  });

  navLinks.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", closeMenu);
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeMenu();
  });

  document.addEventListener("click", (event) => {
    if (!navLinks.contains(event.target) && !menuButton.contains(event.target)) closeMenu();
  });
}

const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
let reducedMotion = motionPreference.matches;
motionPreference.addEventListener("change", (event) => {
  reducedMotion = event.matches;
});
const photoAutoplayInterval = 3000;

function createPhotoAutoplay(container, advance, isActive = () => !document.querySelector("dialog[open]")) {
  let timer = null;
  let isRunning = false;

  function clearTimer() {
    if (timer !== null) {
      window.clearTimeout(timer);
      timer = null;
    }
  }

  function isVisible() {
    if (!container?.isConnected || !container.getClientRects().length) return false;
    const bounds = container.getBoundingClientRect();
    return bounds.width > 0 && bounds.height > 0 && bounds.bottom > 0 && bounds.top < window.innerHeight;
  }

  function scheduleNext() {
    clearTimer();
    if (!isRunning || reducedMotion || document.hidden) return;
    timer = window.setTimeout(() => {
      timer = null;
      if (!reducedMotion && isActive() && isVisible()) advance();
      scheduleNext();
    }, photoAutoplayInterval);
  }

  document.addEventListener("visibilitychange", scheduleNext);
  motionPreference.addEventListener("change", scheduleNext);

  return {
    start() {
      isRunning = true;
      scheduleNext();
    },
    stop() {
      isRunning = false;
      clearTimer();
    }
  };
}

const folderTabs = [...document.querySelectorAll("[data-folder-tab]")];
const folderPanels = [...document.querySelectorAll("[data-folder-panel]")];
const folderNavigation = document.querySelector(".folder-navigation");
const folderAliases = {
  about: "about",
  experience: "experience",
  education: "education",
  "skills-interests": "skills-interests",
  "personal-projects": "personal-projects",
  contact: "contact",
  "professional-projects": "experience",
  top: "about"
};

function folderFromHash() {
  return folderAliases[window.location.hash.slice(1)] || null;
}

function activateFolder(folderId, options = {}) {
  const activeTab = folderTabs.find((tab) => tab.dataset.folderTab === folderId);
  if (!activeTab) return;

  folderTabs.forEach((tab) => {
    const isActive = tab === activeTab;
    tab.setAttribute("aria-selected", String(isActive));
    tab.tabIndex = isActive ? 0 : -1;
  });
  folderPanels.forEach((panel) => {
    const isActive = panel.dataset.folderPanel === folderId;
    if (!isActive) {
      panel.querySelectorAll("video").forEach((video) => video.pause());
    }
    panel.hidden = !isActive;
  });

  const historyHash = options.historyHash || folderId;
  if (options.updateHistory && window.location.hash !== `#${historyHash}`) {
    window.history.pushState(null, "", `#${historyHash}`);
  }
  if (options.focus) activeTab.focus();
  if (options.scrollToNavigation) {
    if (folderNavigation) {
      const top = folderNavigation.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({ top, behavior: reducedMotion ? "auto" : "smooth" });
    }
  }
  if (options.scrollTarget) {
    document.getElementById(options.scrollTarget)?.scrollIntoView({
      behavior: reducedMotion ? "auto" : "smooth",
      block: "start"
    });
  }
  if (options.scrollToTop) {
    window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });
  }
}

folderTabs.forEach((tab, index) => {
  tab.addEventListener("click", () => {
    activateFolder(tab.dataset.folderTab, { updateHistory: true, scrollToNavigation: true });
  });
  tab.addEventListener("keydown", (event) => {
    let nextIndex = index;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") nextIndex = (index + 1) % folderTabs.length;
    else if (event.key === "ArrowLeft" || event.key === "ArrowUp") nextIndex = (index - 1 + folderTabs.length) % folderTabs.length;
    else if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = folderTabs.length - 1;
    else return;

    event.preventDefault();
    const nextTab = folderTabs[nextIndex];
    activateFolder(nextTab.dataset.folderTab, { updateHistory: true, focus: true, scrollToNavigation: true });
  });
});

document.querySelectorAll('a[href^="#"]').forEach((link) => {
  const targetId = link.getAttribute("href").slice(1);
  const folderId = folderAliases[targetId];
  if (!folderId) return;

  link.addEventListener("click", (event) => {
    event.preventDefault();
    activateFolder(folderId, {
      updateHistory: true,
      historyHash: targetId === "top" ? "top" : folderId,
      scrollTarget: targetId === "top" ? null : targetId,
      scrollToTop: targetId === "top"
    });
  });
});

function syncFolderToHash() {
  const folderId = folderFromHash();
  if (folderId) activateFolder(folderId);
}

window.addEventListener("popstate", syncFolderToHash);
window.addEventListener("hashchange", syncFolderToHash);
activateFolder(folderFromHash() || "about");

const educationModal = document.querySelector("#education-modal");
const educationModalImage = document.querySelector("#education-modal-image");
const educationModalVideo = document.querySelector("#education-modal-video");
const educationModalTitle = document.querySelector("#education-modal-title");
const educationProjectTitle = document.querySelector("#education-project-title");
const educationProjectObjective = document.querySelector("#education-project-objective");
const educationProjectSkillsTitle = document.querySelector("#education-project-skills-title");
const educationProjectSkills = document.querySelector("#education-project-skills");
const educationMediaCount = document.querySelector("#education-media-count");
const educationGalleryThumbnails = document.querySelector("#education-gallery-thumbnails");
const educationEntries = [
  {
    label: "Masterscriptie",
    title: "Sustainability Assessment: Hand Printing vs. Rotary Screen Printing",
    objective: "Onderzoeksstagiair · Textiel Factorij, Amsterdam · Oktober 2020 – Augustus 2021. Vergelijking van traditionele handbedrukking met industrieel rotatief zeefdrukken op drie aspecten.",
    skillsTitle: "Onderzoeksgebieden",
    skills: [
      "Milieu-impact · levenscyclusanalyse in SimaPro",
      "Sociaaleconomische factoren",
      "Productiekosten"
    ],
    media: [
      { type: "image", src: "assets/master-thesis/hand-printed-products.jpg", alt: "Handbedrukte textielproducten en verpakkingen voor het scriptieproject" },
      { type: "image", src: "assets/master-thesis/life-cycle-assessment.jpg", alt: "Diagram van de levenscyclusanalyse met stappen van grondstoffen tot einde levensduur" },
      { type: "image", src: "assets/master-thesis/hand-block-printing.jpg", alt: "Ambachtsman brengt met een handstempel een patroon aan op textiel" }
    ]
  },
  {
    label: "Kwartaal 1",
    title: "New Product Opportunities for Flatbed Lamination",
    objective: "Onderzocht en ontwikkelde duurzame, functionele gelamineerde textielmaterialen. Voerde een marktonderzoek uit en stelde productvereisten vast voor een mogelijke eindtoepassing.",
    skills: ["Samenwerken", "Besluitvorming", "Constructieve feedback geven", "Plannen en organiseren"],
    media: [
      { type: "image", src: "assets/saxion-msc/q1-textile-printing-fabric.jpg", alt: "Felgekleurde textielstof met bloemenprint, in overlappende plooien neergelegd" },
      { type: "image", src: "assets/saxion-msc/q1-rotary-screen-printer.jpg", alt: "Rotatief zeefdrukmachine voor textielbedrukking" },
      { type: "image", src: "assets/saxion-msc/q1-laminated-textile-sample.jpg", alt: "Gelamineerd textielmonster voor het vlakbedlamineringsproject" }
    ]
  },
  {
    label: "Kwartaal 2",
    title: "Composite Tape Weaving",
    objective: "Stelde een weefpatroon voor kleine dieptrekbare composietonderdelen voor. Paste de proefweefmachine van Saxion aan, zodat het bedrijf composiettapes tot organosheets kon weven.",
    skills: ["Ideeën ontwikkelen", "Samenwerken", "Probleemoplossing", "Besluitvorming", "Plannen en organiseren"],
    media: [
      { type: "image", src: "assets/saxion-msc/q2-composite-tape-weaving.jpg", alt: "Composiettapes worden op een proefmachine geweven" },
      { type: "image", src: "assets/saxion-msc/q2-weaving-machine.jpeg", alt: "Aangepaste proefweefmachine met gekleurde composiettapes" },
      { type: "image", src: "assets/saxion-msc/q2-composite-tape-setup.jpg", alt: "Opstelling voor het weven van composiettape" }
    ]
  },
  {
    label: "Kwartaal 3",
    title: "Sustainability Analysis of Hybrid Artificial Grass",
    objective: "Voerde een vergelijkende levenscyclusanalyse (LCA) uit van hybride synthetisch kunstgras (HSAG) en een nieuw biologisch afbreekbaar alternatief (HBAG) om de milieu-impact te meten en vergelijken.",
    skills: ["Gegevensverwerking en -analyse", "Samenwerken", "Besluitvorming"],
    media: [
      { type: "image", src: "assets/saxion-msc/q3-simapro.jpg", alt: "SimaPro-software voor levenscyclusanalyse" },
      { type: "image", src: "assets/saxion-msc/q3-hybrid-artificial-grass.jpg", alt: "Synthetisch kunstgras voor de vergelijkende duurzaamheidsanalyse" }
    ]
  },
  {
    label: "Kwartaal 4",
    title: "Application of Low-Drag and Hydrophobic Coatings on Textiles",
    objective: "Ontwikkelde een concept voor een zwemkledingstuk met lage wrijving voor sporters. Onderzocht naad- en afdichtingsmethoden die de weerstand in water verminderen. Behandelde textiel met hydrofobe nano- en micropartikelcoatings en mat vervolgens contacthoeken om behandelde en onbehandelde stoffen te vergelijken.",
    skills: ["Plannen", "Besluitvorming", "Samenwerken"],
    media: [
      { type: "image", src: "assets/saxion-msc/q4-coated-textile-test.jpg", alt: "Textielmonster voorbereid op coatingtests" },
      { type: "image", src: "assets/saxion-msc/q4-fabric-touch-testing.jpg", alt: "Stoftaster om textieleigenschappen te beoordelen" },
      { type: "image", src: "assets/saxion-msc/q4-low-drag-textile.jpg", alt: "Wrijvingsarm textielmonster in een laboratoriumtestmachine" }
    ]
  }
];
let activeEducationEntry = 1;
let activeEducationMedia = 0;

function showEducationMedia(index) {
  if (!educationModalImage || !educationModalVideo || !educationMediaCount) return;
  const media = educationEntries[activeEducationEntry].media;
  activeEducationMedia = (index + media.length) % media.length;
  const activeMedia = media[activeEducationMedia];
  educationGalleryThumbnails?.querySelectorAll("button").forEach((button, buttonIndex) => {
    button.setAttribute("aria-pressed", String(buttonIndex === activeEducationMedia));
  });

  educationModalVideo.pause();
  educationModalVideo.classList.remove("is-active");
  educationModalImage.classList.remove("is-hidden");

  if (activeMedia.type === "video") {
    educationModalImage.classList.add("is-hidden");
    educationModalVideo.classList.add("is-active");
    educationModalVideo.src = activeMedia.src;
    educationModalVideo.setAttribute("aria-label", activeMedia.alt);
    educationModalVideo.load();
  } else {
    educationModalVideo.removeAttribute("src");
    educationModalVideo.load();
    educationModalImage.src = activeMedia.src;
    educationModalImage.alt = activeMedia.alt;
  }

  educationMediaCount.textContent = `${String(activeEducationMedia + 1).padStart(2, "0")} / ${String(media.length).padStart(2, "0")}`;
}

const educationPhotoAutoplay = createPhotoAutoplay(
  educationModal?.querySelector(".education-modal-gallery"),
  () => showEducationMedia(activeEducationMedia + 1),
  () => Boolean(educationModal?.open)
);

function renderEducationThumbnails() {
  if (!educationGalleryThumbnails) return;
  const media = educationEntries[activeEducationEntry].media;
  const thumbnails = media.map((item, index) => {
    const button = document.createElement("button");
    const mediaLabel = item.type === "video" ? "video" : "foto";
    button.type = "button";
    button.setAttribute("aria-label", `Toon ${mediaLabel} ${index + 1} van ${media.length}: ${item.alt}`);
    button.setAttribute("aria-pressed", String(index === activeEducationMedia));
    button.addEventListener("click", () => showEducationMedia(index));

    if (item.type === "image") {
      const image = document.createElement("img");
      image.src = item.src;
      image.alt = "";
      button.append(image);
    } else {
      button.textContent = "Video";
    }

    return button;
  });
  educationGalleryThumbnails.replaceChildren(...thumbnails);
}

function showEducationEntry(index) {
  if (!educationModalTitle || !educationProjectTitle || !educationProjectObjective || !educationProjectSkillsTitle || !educationProjectSkills) return;
  activeEducationEntry = (index + educationEntries.length) % educationEntries.length;
  activeEducationMedia = 0;
  const entry = educationEntries[activeEducationEntry];

  educationModalTitle.textContent = entry.label;
  educationProjectTitle.textContent = entry.title;
  educationProjectObjective.textContent = entry.objective;
  educationProjectSkillsTitle.textContent = entry.skillsTitle || "Ontwikkelde vaardigheden";
  educationProjectSkills.replaceChildren(...entry.skills.map((skill) => {
    const item = document.createElement("li");
    item.textContent = skill;
    return item;
  }));
  educationModal.querySelectorAll("[data-education-entry]").forEach((button, buttonIndex) => {
    button.setAttribute("aria-pressed", String(buttonIndex === activeEducationEntry));
  });
  renderEducationThumbnails();
  showEducationMedia(0);
}

function openEducationModal() {
  if (!educationModal) return;
  showEducationEntry(1);
  if (typeof educationModal.showModal === "function") {
    educationModal.showModal();
  } else {
    educationModal.setAttribute("open", "");
  }
  document.body.style.overflow = "hidden";
  educationPhotoAutoplay.start();
}

function closeEducationModal() {
  if (!educationModal) return;
  educationPhotoAutoplay.stop();
  educationModalVideo?.pause();
  if (typeof educationModal.close === "function") {
    educationModal.close();
  } else {
    educationModal.removeAttribute("open");
  }
  document.body.style.overflow = "";
}

document.querySelector("[data-open-education]")?.addEventListener("click", openEducationModal);
educationModal?.querySelectorAll("[data-education-entry]").forEach((button) => {
  button.addEventListener("click", () => showEducationEntry(Number(button.dataset.educationEntry)));
});
document.querySelector(".education-modal-close")?.addEventListener("click", closeEducationModal);
document.querySelector(".education-modal-prev")?.addEventListener("click", () => showEducationMedia(activeEducationMedia - 1));
document.querySelector(".education-modal-next")?.addEventListener("click", () => showEducationMedia(activeEducationMedia + 1));
educationModal?.addEventListener("click", (event) => {
  if (event.target === educationModal) closeEducationModal();
});
educationModal?.addEventListener("close", () => {
  educationPhotoAutoplay.stop();
  educationModalVideo?.pause();
  document.body.style.overflow = "";
});

const bachelorModal = document.querySelector("#bachelor-modal");

function openBachelorModal() {
  if (!bachelorModal) return;
  if (typeof bachelorModal.showModal === "function") {
    bachelorModal.showModal();
  } else {
    bachelorModal.setAttribute("open", "");
  }
  document.body.style.overflow = "hidden";
}

function closeBachelorModal() {
  if (!bachelorModal) return;
  if (typeof bachelorModal.close === "function") {
    bachelorModal.close();
  } else {
    bachelorModal.removeAttribute("open");
  }
  document.body.style.overflow = "";
}

document.querySelector("[data-open-bachelor]")?.addEventListener("click", openBachelorModal);
document.querySelector(".bachelor-modal-close")?.addEventListener("click", closeBachelorModal);
bachelorModal?.addEventListener("click", (event) => {
  if (event.target === bachelorModal) closeBachelorModal();
});
bachelorModal?.addEventListener("close", () => {
  document.body.style.overflow = "";
});

const counters = document.querySelectorAll("[data-count]");
if ("IntersectionObserver" in window && !reducedMotion) {
  const counterObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const counter = entry.target;
      const target = Number(counter.dataset.count);
      const suffix = counter.dataset.suffix || "";
      const start = performance.now();
      const duration = 950;

      function updateCounter(now) {
        if (reducedMotion) {
          counter.textContent = `${target}${suffix}`;
          observer.unobserve(counter);
          return;
        }
        const progress = Math.min((now - start) / duration, 1);
        const easedProgress = 1 - Math.pow(1 - progress, 3);
        counter.textContent = `${Math.round(target * easedProgress)}${suffix}`;
        if (progress < 1) {
          requestAnimationFrame(updateCounter);
        } else {
          observer.unobserve(counter);
        }
      }

      requestAnimationFrame(updateCounter);
    });
  }, { threshold: 0.55 });

  counters.forEach((counter) => {
    counter.textContent = `0${counter.dataset.suffix || ""}`;
    counterObserver.observe(counter);
  });
}

window.addEventListener("beforeprint", () => {
  counters.forEach((counter) => {
    counter.textContent = `${counter.dataset.count}${counter.dataset.suffix || ""}`;
  });
});

const heroVisual = document.querySelector(".hero-visual");
if (heroVisual && window.matchMedia("(pointer: fine)").matches) {
  heroVisual.addEventListener("pointermove", (event) => {
    if (reducedMotion) return;
    const bounds = heroVisual.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - 0.5;
    const y = (event.clientY - bounds.top) / bounds.height - 0.5;
    heroVisual.style.setProperty("--pointer-x", `${x * -9}px`);
    heroVisual.style.setProperty("--pointer-y", `${y * -9}px`);
  });

  heroVisual.addEventListener("pointerleave", () => {
    heroVisual.style.setProperty("--pointer-x", "0px");
    heroVisual.style.setProperty("--pointer-y", "0px");
  });
  motionPreference.addEventListener("change", (event) => {
    if (event.matches) {
      heroVisual.style.setProperty("--pointer-x", "0px");
      heroVisual.style.setProperty("--pointer-y", "0px");
    }
  });
}

const satinModal = document.querySelector("#satin-modal");
const satinModalImage = document.querySelector("#satin-modal-image");
const satinPhotoCount = document.querySelector("#satin-photo-count");
const satinPhotos = [
  "assets/satin-royal/IMG_4920.jpg",
  "assets/satin-royal/IMG_4921.jpg",
  "assets/satin-royal/IMG_4922.jpg"
];
let activeSatinPhoto = 0;

function showSatinPhoto(index) {
  if (!satinModalImage || !satinPhotoCount) return;
  activeSatinPhoto = (index + satinPhotos.length) % satinPhotos.length;
  satinModalImage.src = satinPhotos[activeSatinPhoto];
  satinModalImage.alt = `Projectfoto ${activeSatinPhoto + 1} van Satin Royal`;
  satinPhotoCount.textContent = `0${activeSatinPhoto + 1} / 03`;
}

const satinPhotoAutoplay = createPhotoAutoplay(
  satinModal?.querySelector(".modal-gallery"),
  () => showSatinPhoto(activeSatinPhoto + 1),
  () => Boolean(satinModal?.open)
);

function openSatinModal(index = 0) {
  if (!satinModal) return;
  showSatinPhoto(index);
  if (typeof satinModal.showModal === "function") {
    satinModal.showModal();
  } else {
    satinModal.setAttribute("open", "");
  }
  document.body.style.overflow = "hidden";
  satinPhotoAutoplay.start();
}

function closeSatinModal() {
  if (!satinModal) return;
  satinPhotoAutoplay.stop();
  if (typeof satinModal.close === "function") {
    satinModal.close();
  } else {
    satinModal.removeAttribute("open");
  }
  document.body.style.overflow = "";
}

document.querySelectorAll("[data-satin-photo]").forEach((button) => {
  button.addEventListener("click", () => openSatinModal(Number(button.dataset.satinPhoto)));
});

document.querySelectorAll("[data-open-satin]").forEach((button) => {
  button.addEventListener("click", () => openSatinModal(0));
});

satinModal?.querySelector(".modal-close")?.addEventListener("click", closeSatinModal);
satinModal?.querySelector(".modal-prev")?.addEventListener("click", () => showSatinPhoto(activeSatinPhoto - 1));
satinModal?.querySelector(".modal-next")?.addEventListener("click", () => showSatinPhoto(activeSatinPhoto + 1));

satinModal?.addEventListener("click", (event) => {
  if (event.target === satinModal) closeSatinModal();
});
satinModal?.addEventListener("close", () => {
  satinPhotoAutoplay.stop();
  document.body.style.overflow = "";
});

const rtwModal = document.querySelector("#rtw-modal");
const rtwModalImage = document.querySelector("#rtw-modal-image");
const rtwModalVideo = document.querySelector("#rtw-modal-video");
const rtwMediaCount = document.querySelector("#rtw-media-count");
motionPreference.addEventListener("change", (event) => {
  if (event.matches && rtwModalVideo?.classList.contains("is-active")) rtwModalVideo.pause();
});
const rtwMedia = [
  { type: "image", src: "assets/vlisco-dialogues-rtw/SHOT_16_VDAW00209_VDAW00256_DAY02_0963.jpg" },
  { type: "image", src: "assets/vlisco-dialogues-rtw/srikanth-dialogues-rtw.jpeg" },
  { type: "video", src: "assets/vlisco-dialogues-rtw/dialogues-rtw.mp4" }
];
let activeRtwMedia = 0;

function showRtwMedia(index) {
  if (!rtwModalImage || !rtwModalVideo || !rtwMediaCount) return;
  activeRtwMedia = (index + rtwMedia.length) % rtwMedia.length;
  const media = rtwMedia[activeRtwMedia];

  rtwModalVideo.pause();
  rtwModalVideo.classList.remove("is-active");
  rtwModalImage.classList.remove("is-hidden");

  if (media.type === "video") {
    rtwModalImage.classList.add("is-hidden");
    rtwModalVideo.classList.add("is-active");
    rtwPhotoAutoplay.stop();
    rtwModalVideo.currentTime = 0;
    if (!reducedMotion) {
      rtwModalVideo.play().catch((error) => {
        if (rtwModal?.open) {
          console.error("De Ready-to-wearprojectvideo kon niet automatisch worden afgespeeld.", error);
          rtwPhotoAutoplay.start();
        }
      });
    }
  } else {
    rtwModalImage.src = media.src;
    rtwModalImage.alt = `Projectfoto ${activeRtwMedia + 1} van de Vlisco Dialogues-confectiecollectie`;
    if (rtwModal?.open) rtwPhotoAutoplay.start();
  }

  rtwMediaCount.textContent = `0${activeRtwMedia + 1} / 03`;
}

const rtwPhotoAutoplay = createPhotoAutoplay(
  rtwModal?.querySelector(".modal-gallery"),
  () => showRtwMedia(activeRtwMedia + 1),
  () => Boolean(rtwModal?.open)
);

function openRtwModal(index = 0) {
  if (!rtwModal) return;
  if (typeof rtwModal.showModal === "function") {
    rtwModal.showModal();
  } else {
    rtwModal.setAttribute("open", "");
  }
  document.body.style.overflow = "hidden";
  showRtwMedia(index);
  if (rtwMedia[activeRtwMedia].type === "image") rtwPhotoAutoplay.start();
}

function closeRtwModal() {
  if (!rtwModal) return;
  rtwPhotoAutoplay.stop();
  rtwModalVideo?.pause();
  if (typeof rtwModal.close === "function") {
    rtwModal.close();
  } else {
    rtwModal.removeAttribute("open");
  }
  document.body.style.overflow = "";
}

document.querySelectorAll("[data-rtw-media]").forEach((button) => {
  button.addEventListener("click", () => openRtwModal(Number(button.dataset.rtwMedia)));
});
document.querySelectorAll("[data-open-rtw]").forEach((button) => {
  button.addEventListener("click", () => openRtwModal(0));
});
rtwModalVideo?.addEventListener("ended", () => {
  if (rtwModal?.open) showRtwMedia(0);
});

document.querySelectorAll("[data-personal-project-gallery]").forEach((gallery) => {
  const slides = [...gallery.querySelectorAll(".personal-project-slide")];
  const count = gallery.querySelector("[data-personal-project-count]");
  const mediaSlide = slides.find((slide) => slide.querySelector("iframe, video"));
  const mediaSlideIndex = slides.indexOf(mediaSlide);
  const video = mediaSlide?.querySelector("iframe");
  const nativeVideo = mediaSlide?.querySelector("video");
  const videoPoster = mediaSlide?.querySelector("img");
  const videoPlayButton = mediaSlide?.querySelector("[data-play-personal-project-video]");
  let activeSlide = 0;

  if (!slides.length) return;

  function resetVideo() {
    if (video) {
      video.removeAttribute("src");
      video.hidden = true;
      if (videoPoster) videoPoster.hidden = false;
      if (videoPlayButton) videoPlayButton.hidden = false;
    }
    nativeVideo?.pause();
  }

  videoPlayButton?.addEventListener("click", () => {
    if (!video || !video.dataset.src) return;
    video.src = video.dataset.src;
    video.hidden = false;
    if (videoPoster) videoPoster.hidden = true;
    videoPlayButton.hidden = true;
  });

  function showSlide(index) {
    activeSlide = (index + slides.length) % slides.length;
    slides.forEach((slide, slideIndex) => {
      slide.hidden = slideIndex !== activeSlide;
    });

    if (activeSlide !== mediaSlideIndex) resetVideo();

    if (count) {
      count.textContent = `0${activeSlide + 1} / 0${slides.length}`;
    }
  }

  gallery.querySelector("[data-personal-project-prev]")?.addEventListener("click", () => {
    showSlide(activeSlide - 1);
  });
  gallery.querySelector("[data-personal-project-next]")?.addEventListener("click", () => {
    showSlide(activeSlide + 1);
  });
});

document.querySelector(".rtw-modal-close")?.addEventListener("click", closeRtwModal);
document.querySelector(".rtw-modal-prev")?.addEventListener("click", () => showRtwMedia(activeRtwMedia - 1));
document.querySelector(".rtw-modal-next")?.addEventListener("click", () => showRtwMedia(activeRtwMedia + 1));

rtwModal?.addEventListener("click", (event) => {
  if (event.target === rtwModal) closeRtwModal();
});
rtwModal?.addEventListener("close", () => {
  rtwPhotoAutoplay.stop();
  rtwModalVideo?.pause();
  document.body.style.overflow = "";
});

const launchesModal = document.querySelector("#launches-modal");
const launchesModalImage = document.querySelector("#launches-modal-image");
const launchesPhotoCount = document.querySelector("#launches-photo-count");
const launchPhotos = [
  "assets/other-launches/launch-production-1.jpeg",
  "assets/other-launches/launch-production-2.jpeg",
  "assets/other-launches/launch-production-3.jpg"
];
let activeLaunchPhoto = 0;

function showLaunchPhoto(index) {
  if (!launchesModalImage || !launchesPhotoCount) return;
  activeLaunchPhoto = (index + launchPhotos.length) % launchPhotos.length;
  launchesModalImage.src = launchPhotos[activeLaunchPhoto];
  launchesModalImage.alt = `Productiefoto ${activeLaunchPhoto + 1} van overige productintroducties`;
  launchesPhotoCount.textContent = `${String(activeLaunchPhoto + 1).padStart(2, "0")} / ${String(launchPhotos.length).padStart(2, "0")}`;
}

const launchesPhotoAutoplay = createPhotoAutoplay(
  launchesModal?.querySelector(".modal-gallery"),
  () => showLaunchPhoto(activeLaunchPhoto + 1),
  () => Boolean(launchesModal?.open)
);

function openLaunchesModal(index = 0) {
  if (!launchesModal) return;
  showLaunchPhoto(index);
  if (typeof launchesModal.showModal === "function") {
    launchesModal.showModal();
  } else {
    launchesModal.setAttribute("open", "");
  }
  document.body.style.overflow = "hidden";
  launchesPhotoAutoplay.start();
}

function closeLaunchesModal() {
  if (!launchesModal) return;
  launchesPhotoAutoplay.stop();
  if (typeof launchesModal.close === "function") {
    launchesModal.close();
  } else {
    launchesModal.removeAttribute("open");
  }
  document.body.style.overflow = "";
}

document.querySelectorAll("[data-launch-photo]").forEach((button) => {
  button.addEventListener("click", () => openLaunchesModal(Number(button.dataset.launchPhoto)));
});
document.querySelectorAll("[data-open-launches]").forEach((button) => {
  button.addEventListener("click", () => openLaunchesModal(0));
});

document.querySelector(".launches-modal-close")?.addEventListener("click", closeLaunchesModal);
document.querySelector(".launches-modal-prev")?.addEventListener("click", () => showLaunchPhoto(activeLaunchPhoto - 1));
document.querySelector(".launches-modal-next")?.addEventListener("click", () => showLaunchPhoto(activeLaunchPhoto + 1));

launchesModal?.addEventListener("click", (event) => {
  if (event.target === launchesModal) closeLaunchesModal();
});
launchesModal?.addEventListener("close", () => {
  launchesPhotoAutoplay.stop();
  document.body.style.overflow = "";
});

const digitalPrintingModal = document.querySelector("#digital-printing-modal");

function openDigitalPrintingModal() {
  if (!digitalPrintingModal) return;
  if (typeof digitalPrintingModal.showModal === "function") {
    digitalPrintingModal.showModal();
  } else {
    digitalPrintingModal.setAttribute("open", "");
  }
  document.body.style.overflow = "hidden";
}

function closeDigitalPrintingModal() {
  if (!digitalPrintingModal) return;
  if (typeof digitalPrintingModal.close === "function") {
    digitalPrintingModal.close();
  } else {
    digitalPrintingModal.removeAttribute("open");
  }
  document.body.style.overflow = "";
}

document.querySelectorAll("[data-open-digital-printing]").forEach((button) => {
  button.addEventListener("click", openDigitalPrintingModal);
});
digitalPrintingModal?.querySelector(".digital-printing-modal-close")?.addEventListener("click", closeDigitalPrintingModal);
digitalPrintingModal?.addEventListener("click", (event) => {
  if (event.target === digitalPrintingModal) closeDigitalPrintingModal();
});
digitalPrintingModal?.addEventListener("close", () => {
  document.body.style.overflow = "";
});
