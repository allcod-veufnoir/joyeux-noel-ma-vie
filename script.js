(() => {
  const chapters = Array.from(document.querySelectorAll(".chapter"));
  const chapterLinks = Array.from(document.querySelectorAll(".chapter-link"));
  const previousButton = document.querySelector(".chapter-control.previous");
  const nextButton = document.querySelector(".chapter-control.next");
  const musicButton = document.querySelector(".music-toggle");
  const music = document.querySelector("#love-song");
  const musicStatus = document.querySelector("#music-status");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let currentChapter = 0;
  let userPausedMusic = false;
  let musicUnavailable = false;

  function setMusicStatus(message) {
    musicStatus.textContent = message;
    document.body.classList.toggle("has-music-notice", Boolean(message));
  }

  function updateMusicButton() {
    const playing = !music.paused;
    musicButton.setAttribute("aria-pressed", String(playing));
    musicButton.setAttribute("aria-label", playing ? "Mettre la musique en pause" : "Lancer la musique");
  }

  function reportMusicFailure(error) {
    if (error && error.name === "NotAllowedError") {
      setMusicStatus("Touchez « Notre musique » pour lancer la musique.");
      return;
    }
    if (error && error.name === "AbortError") {
      return;
    }
    musicUnavailable = true;
    setMusicStatus("Musique indisponible : vérifiez images/amour.mp3.");
  }

  function playMusic() {
    if (musicUnavailable) {
      setMusicStatus("Musique indisponible : vérifiez images/amour.mp3.");
      return;
    }
    const playback = music.play();
    if (playback && typeof playback.then === "function") {
      playback.then(() => {
        setMusicStatus("");
        updateMusicButton();
      }).catch((error) => {
        updateMusicButton();
        reportMusicFailure(error);
      });
    }
  }

  function goToChapter(index, moveFocus) {
    const target = Math.max(0, Math.min(chapters.length - 1, index));
    const previous = chapters[currentChapter];
    const next = chapters[target];
    if (!next) {
      return;
    }

    if (target !== currentChapter && currentChapter === 3) {
      pauseAllVideos();
    }

    if (previous !== next) {
      previous.classList.remove("is-active");
      previous.setAttribute("aria-hidden", "true");
      next.classList.add("is-active");
      next.setAttribute("aria-hidden", "false");
      next.querySelector(".chapter-scroll").scrollTop = 0;
      currentChapter = target;
    }

    chapterLinks.forEach((link, linkIndex) => {
      if (linkIndex === currentChapter) {
        link.classList.add("is-current");
        link.setAttribute("aria-current", "step");
      } else {
        link.classList.remove("is-current");
        link.removeAttribute("aria-current");
      }
    });

    document.querySelector(".current-number").textContent = String(currentChapter + 1).padStart(2, "0");
    previousButton.disabled = currentChapter === 0;
    nextButton.disabled = currentChapter === chapters.length - 1;
    document.body.dataset.scene = String(currentChapter);

    if (moveFocus) {
      next.querySelector("h1, h2").focus({ preventScroll: true });
    }

    if (!userPausedMusic && music.paused) {
      playMusic();
    }
    updateCarouselAutoplay();
  }

  document.documentElement.classList.add("is-enhanced");
  chapters.forEach((chapter, index) => {
    chapter.setAttribute("aria-hidden", String(index !== 0));
  });

  document.querySelectorAll("[data-go]").forEach((button) => {
    button.addEventListener("click", () => {
      goToChapter(Number(button.dataset.go), true);
    });
  });

  function openGallery() {
    goToChapter(3, false);
    if (window.matchMedia("(max-width: 880px)").matches) {
      window.requestAnimationFrame(() => {
        gallery.scrollIntoView({
          block: "start",
          behavior: reducedMotion.matches ? "auto" : "smooth"
        });
        gallery.querySelector("h3").focus({ preventScroll: true });
      });
    }
  }

  document.querySelectorAll("[data-gallery-open]").forEach((button) => {
    button.addEventListener("click", openGallery);
  });

  document.querySelectorAll("[data-step]").forEach((button) => {
    button.addEventListener("click", () => {
      goToChapter(currentChapter + Number(button.dataset.step), true);
    });
  });

  musicButton.addEventListener("click", () => {
    if (music.paused) {
      userPausedMusic = false;
      playMusic();
    } else {
      userPausedMusic = true;
      music.pause();
    }
    updateMusicButton();
  });

  music.addEventListener("play", updateMusicButton);
  music.addEventListener("pause", updateMusicButton);
  music.addEventListener("error", () => {
    musicUnavailable = true;
    setMusicStatus("Musique indisponible : vérifiez images/amour.mp3.");
    updateMusicButton();
  });

  document.addEventListener("keydown", (event) => {
    const target = event.target;
    const isInteractive = target instanceof Element
      && target.closest("input, textarea, select, button, a, video, audio, [contenteditable='true']");
    if (isInteractive || event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }
    if (event.key === "ArrowRight" && currentChapter < chapters.length - 1) {
      goToChapter(currentChapter + 1, true);
    } else if (event.key === "ArrowLeft" && currentChapter > 0) {
      goToChapter(currentChapter - 1, true);
    }
  });

  const slidesRoot = document.querySelector(".carousel-slides");
  const pagination = document.querySelector(".carousel-pagination");
  const galleryCount = document.querySelector(".gallery-count");
  const gallery = document.querySelector(".gallery");
  const carouselStage = document.querySelector(".carousel-stage");
  const mediaFiles = [
    "images/1.webp",
    "images/2.webp",
    "images/3.webp",
    "images/4.webp",
    "images/5.webp",
    "images/6.webp",
    "images/7.mp4",
    "images/8.mp4",
    "images/9.mp4",
    "images/10.mp4",
    "images/11.mp4",
    "images/12.mp4",
    "images/13.mp4",
    "images/14.mp4",
    "images/15.webp",
    "images/16.webp"
  ];
  const slideCount = mediaFiles.length;
  const slides = [];
  const paginationButtons = [];
  let currentSlide = 0;
  let autoplayTimer = 0;
  let pointerStartX = null;
  let galleryHovered = false;
  let galleryFocused = false;

  function showMediaFallback(figure, message, path) {
    const fallback = figure.querySelector(".image-missing");
    fallback.querySelector("span").textContent = message;
    fallback.querySelector("small").textContent = path;
    fallback.hidden = false;
    figure.querySelector(".media-asset").hidden = true;
  }

  function ensureMediaLoaded(index) {
    const figure = slides[index];
    const asset = figure.querySelector(".media-asset");
    if (asset.dataset.loaded === "true") {
      return;
    }

    asset.dataset.loaded = "true";
    asset.src = mediaFiles[index];
    if (asset instanceof HTMLVideoElement) {
      asset.load();
    }
  }

  function pauseAllVideos() {
    slides.forEach((slide) => {
      const video = slide.querySelector("video");
      if (video && !video.paused) {
        video.pause();
      }
    });
    syncMusicWithVideos();
  }

  function syncMusicWithVideos() {
    const videoHasSound = slides.some((slide) => {
      const video = slide.querySelector("video");
      return video && !video.paused && !video.muted && video.volume > 0;
    });
    if (videoHasSound) {
      music.pause();
    } else if (currentChapter === 3 && !userPausedMusic && music.paused) {
      playMusic();
    }
    updateMusicButton();
  }

  function setSlide(index, fromAutoplay) {
    const nextSlide = (index + slideCount) % slideCount;
    if (nextSlide !== currentSlide) {
      const previousVideo = slides[currentSlide] && slides[currentSlide].querySelector("video");
      if (previousVideo && !previousVideo.paused) {
        previousVideo.pause();
      }
    }
    currentSlide = nextSlide;

    slides.forEach((slide, slideIndex) => {
      slide.classList.toggle("is-current", slideIndex === currentSlide);
      slide.classList.toggle("is-previous", slideIndex === (currentSlide + slideCount - 1) % slideCount);
      slide.classList.toggle("is-next", slideIndex === (currentSlide + 1) % slideCount);
      slide.setAttribute("aria-hidden", String(slideIndex !== currentSlide));
      slide.inert = slideIndex !== currentSlide;
    });

    paginationButtons.forEach((button, buttonIndex) => {
      button.setAttribute("aria-current", String(buttonIndex === currentSlide));
    });

    galleryCount.querySelector(".current-photo").textContent = String(currentSlide + 1).padStart(2, "0");
    ensureMediaLoaded(currentSlide);
    ensureMediaLoaded((currentSlide + 1) % slideCount);

    const activeFigure = slides[currentSlide];
    const activeVideo = activeFigure.querySelector("video");
    const activeImage = activeFigure.querySelector("img");
    if (activeImage) {
      activeImage.style.setProperty("--parallax-x", "0");
      activeImage.style.setProperty("--parallax-y", "0");
    }
    if (activeVideo && !reducedMotion.matches && activeVideo.paused) {
      const playback = activeVideo.play();
      if (playback && typeof playback.catch === "function") {
        playback.catch((error) => {
          if (error.name !== "NotAllowedError" && error.name !== "AbortError") {
            showMediaFallback(activeFigure, "Vidéo indisponible", mediaFiles[nextSlide]);
          }
        });
      }
    }

    if (!fromAutoplay) {
      clearAutoplay();
      scheduleAutoplay();
    }
  }

  function clearAutoplay() {
    window.clearTimeout(autoplayTimer);
    autoplayTimer = 0;
  }

  function updateCarouselAutoplay() {
    clearAutoplay();
    if (currentChapter !== 3 || galleryHovered || galleryFocused || document.hidden || reducedMotion.matches) {
      return;
    }
    const activeVideo = slides[currentSlide] && slides[currentSlide].querySelector("video");
    const videoDuration = activeVideo && Number.isFinite(activeVideo.duration) ? activeVideo.duration * 1000 + 1200 : 0;
    const delay = Math.max(9500, videoDuration);
    autoplayTimer = window.setTimeout(() => {
      setSlide(currentSlide + 1, true);
      scheduleAutoplay();
    }, delay);
  }

  function scheduleAutoplay() {
    updateCarouselAutoplay();
  }

  mediaFiles.forEach((path, index) => {
    const figure = document.createElement("figure");
    const mediaType = path.match(/\.(mp4|webm|mov|ogv)$/i) ? "video" : "image";
    const asset = document.createElement(mediaType === "video" ? "video" : "img");
    const fallback = document.createElement("div");
    const fallbackTitle = document.createElement("span");
    const fallbackPath = document.createElement("small");
    const number = index + 1;

    figure.className = `memory-slide media-${mediaType}`;
    figure.setAttribute("aria-label", `${mediaType === "video" ? "Vidéo" : "Photographie"} ${number} sur ${slideCount}`);
    asset.className = "media-asset";
    asset.dataset.loaded = "false";
    if (mediaType === "video") {
      asset.controls = true;
      asset.preload = "metadata";
      asset.playsInline = true;
      asset.muted = true;
      asset.addEventListener("loadedmetadata", () => {
        if (index === currentSlide) {
          scheduleAutoplay();
        }
      });
      asset.addEventListener("play", () => {
        syncMusicWithVideos();
        updateCarouselAutoplay();
      });
      asset.addEventListener("pause", () => {
        syncMusicWithVideos();
        updateCarouselAutoplay();
      });
      asset.addEventListener("volumechange", syncMusicWithVideos);
      asset.addEventListener("error", () => {
        showMediaFallback(figure, "Vidéo indisponible", path);
      }, { once: true });
      asset.setAttribute("aria-label", `Vidéo ${number}`);
    } else {
      asset.alt = `Photographie ${number}`;
      asset.decoding = "async";
      asset.loading = "lazy";
      asset.addEventListener("error", () => {
        showMediaFallback(figure, "Photographie indisponible", path);
      }, { once: true });
      asset.addEventListener("load", () => {
        fallback.hidden = true;
      }, { once: true });
    }
    asset.addEventListener("load", () => {
      fallback.hidden = true;
    }, { once: true });

    fallback.className = "image-missing";
    fallback.hidden = true;
    fallbackTitle.textContent = `${mediaType === "video" ? "Vidéo" : "Photographie"} indisponible`;
    fallbackPath.textContent = path;
    fallback.append(fallbackTitle, fallbackPath);
    const typeLabel = document.createElement("span");
    typeLabel.className = "media-type";
    typeLabel.textContent = mediaType === "video" ? "Vidéo" : "Photographie";
    figure.append(asset, fallback, typeLabel);
    slidesRoot.append(figure);
    slides.push(figure);

    const pageButton = document.createElement("button");
    pageButton.className = "pagination-dot";
    pageButton.type = "button";
    pageButton.setAttribute("aria-label", `Afficher le média ${number} sur ${slideCount}`);
    pageButton.setAttribute("aria-current", "false");
    pageButton.addEventListener("click", () => {
      setSlide(number - 1, false);
    });
    pagination.append(pageButton);
    paginationButtons.push(pageButton);
  });

  setSlide(0, true);

  document.querySelectorAll(".carousel-button").forEach((button) => {
    button.addEventListener("click", () => {
      setSlide(currentSlide + Number(button.dataset.direction), false);
    });
  });

  carouselStage.addEventListener("pointerdown", (event) => {
    pointerStartX = event.target instanceof Element && event.target.closest("video") ? null : event.clientX;
  });
  carouselStage.addEventListener("pointermove", (event) => {
    if (event.target instanceof Element && event.target.closest("video")) {
      return;
    }
    const bounds = carouselStage.getBoundingClientRect();
    const image = slides[currentSlide].querySelector("img");
    if (!image) {
      return;
    }
    const horizontal = (event.clientX - bounds.left) / bounds.width - 0.5;
    const vertical = (event.clientY - bounds.top) / bounds.height - 0.5;
    image.style.setProperty("--parallax-x", `${horizontal * 9}px`);
    image.style.setProperty("--parallax-y", `${vertical * 9}px`);
  });
  carouselStage.addEventListener("pointerup", (event) => {
    if (pointerStartX === null) {
      return;
    }
    const distance = event.clientX - pointerStartX;
    pointerStartX = null;
    if (Math.abs(distance) > 45) {
      setSlide(currentSlide + (distance < 0 ? 1 : -1), false);
    }
  });
  carouselStage.addEventListener("pointercancel", () => {
    pointerStartX = null;
  });
  carouselStage.addEventListener("pointerleave", () => {
    const image = slides[currentSlide].querySelector("img");
    if (image) {
      image.style.setProperty("--parallax-x", "0");
      image.style.setProperty("--parallax-y", "0");
    }
  });

  gallery.addEventListener("pointerenter", () => {
    galleryHovered = true;
    updateCarouselAutoplay();
  });
  gallery.addEventListener("pointerleave", () => {
    galleryHovered = false;
    updateCarouselAutoplay();
  });
  gallery.addEventListener("focusin", () => {
    galleryFocused = true;
    updateCarouselAutoplay();
  });
  gallery.addEventListener("focusout", () => {
    window.setTimeout(() => {
      galleryFocused = gallery.contains(document.activeElement);
      updateCarouselAutoplay();
    }, 0);
  });

  document.addEventListener("visibilitychange", () => {
    updateCarouselAutoplay();
  });
  reducedMotion.addEventListener("change", updateCarouselAutoplay);

  goToChapter(0, false);
  updateMusicButton();

  function createThreeScene(THREE) {
    const canvas = document.querySelector("#world");
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: window.innerWidth > 700,
        powerPreference: "low-power"
      });
    } catch (error) {
      console.warn("Le décor 3D est indisponible; le récit reste accessible.", error);
      return;
    }
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = window.innerWidth > 760;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x080c16, 0.038);
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 50);
    const stage = new THREE.Group();
    scene.add(stage);

    scene.add(new THREE.AmbientLight(0xb8a8a1, 1.05));
    const moonlight = new THREE.DirectionalLight(0xc6d3e8, 2.1);
    moonlight.position.set(-3, 5, 5);
    moonlight.castShadow = true;
    moonlight.shadow.mapSize.set(1024, 1024);
    moonlight.shadow.camera.near = 0.5;
    moonlight.shadow.camera.far = 18;
    moonlight.shadow.bias = -0.0004;
    scene.add(moonlight);
    const candlelight = new THREE.PointLight(0xe3a875, 14, 11, 2);
    candlelight.position.set(2.5, 1.1, 3.5);
    scene.add(candlelight);
    const roseLight = new THREE.PointLight(0x8d314d, 8, 9, 2);
    roseLight.position.set(3, -1.3, 1.8);
    scene.add(roseLight);
    const heartLight = new THREE.PointLight(0xb44c68, 12, 5, 2);
    heartLight.position.set(2.15, 0.35, 2.5);
    scene.add(heartLight);

    const tree = new THREE.Group();
    const evergreen = new THREE.MeshStandardMaterial({
      color: 0x18372f,
      roughness: 0.84,
      metalness: 0.08
    });
    const treeLevels = [
      { radius: 0.43, height: 1.05, y: 1.2 },
      { radius: 0.7, height: 1.35, y: 0.62 },
      { radius: 0.98, height: 1.62, y: -0.15 },
      { radius: 1.24, height: 1.88, y: -1.05 }
    ];
    treeLevels.forEach((level) => {
      const mesh = new THREE.Mesh(
        new THREE.ConeGeometry(level.radius, level.height, 24, 1),
        evergreen
      );
      mesh.position.y = level.y;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      tree.add(mesh);
    });

    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.19, 0.7, 12),
      new THREE.MeshStandardMaterial({ color: 0x392721, roughness: 1 })
    );
    trunk.position.y = -2.03;
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    tree.add(trunk);

    const ornamentColors = [0xd8c18f, 0x9b4655, 0xe4d7b7];
    const ornamentMaterials = ornamentColors.map((color) => new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.34,
      roughness: 0.28,
      metalness: 0.56
    }));
    const ornamentGeometry = new THREE.SphereGeometry(0.052, 12, 10);
    const ornamentRings = [
      { radius: 0.56, y: 1.05, count: 5 },
      { radius: 0.76, y: 0.39, count: 7 },
      { radius: 1.02, y: -0.43, count: 9 },
      { radius: 1.19, y: -1.35, count: 10 }
    ];
    ornamentRings.forEach((ring, ringIndex) => {
      for (let index = 0; index < ring.count; index += 1) {
        const angle = (index / ring.count) * Math.PI * 2 + ringIndex * 0.36;
        const ornament = new THREE.Mesh(ornamentGeometry, ornamentMaterials[(index + ringIndex) % ornamentMaterials.length]);
        ornament.position.set(
          Math.cos(angle) * ring.radius,
          ring.y + Math.sin(index * 2.1) * 0.12,
          Math.sin(angle) * ring.radius
        );
        tree.add(ornament);
      }
    });

    const garlandPoints = [];
    for (let index = 0; index <= 90; index += 1) {
      const progress = index / 90;
      const angle = progress * Math.PI * 2 * 3.5;
      const y = 1.8 - progress * 3.65;
      const radius = 0.3 + progress * 0.93;
      garlandPoints.push(new THREE.Vector3(Math.cos(angle) * radius, y, Math.sin(angle) * radius));
    }
    const garland = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(garlandPoints),
      new THREE.LineBasicMaterial({ color: 0xd8c18f, transparent: true, opacity: 0.58 })
    );
    tree.add(garland);

    const starShape = new THREE.Shape();
    for (let point = 0; point < 10; point += 1) {
      const angle = (point / 10) * Math.PI * 2 - Math.PI / 2;
      const radius = point % 2 === 0 ? 0.2 : 0.085;
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;
      if (point === 0) {
        starShape.moveTo(x, y);
      } else {
        starShape.lineTo(x, y);
      }
    }
    starShape.closePath();
    const star = new THREE.Mesh(
      new THREE.ExtrudeGeometry(starShape, { depth: 0.07, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 2 }),
      new THREE.MeshStandardMaterial({ color: 0xd8c18f, emissive: 0xb28745, emissiveIntensity: 0.7, metalness: 0.65, roughness: 0.32 })
    );
    star.position.set(0, 1.79, 0);
    tree.add(star);
    tree.position.set(2.15, -0.2, -0.4);
    stage.add(tree);

    const heartShape = new THREE.Shape();
    heartShape.moveTo(0, 0.43);
    heartShape.bezierCurveTo(-0.62, 0.96, -1.05, 0.18, 0, -0.7);
    heartShape.bezierCurveTo(1.05, 0.18, 0.62, 0.96, 0, 0.43);
    const heartGeometry = new THREE.ExtrudeGeometry(heartShape, {
      depth: 0.22,
      bevelEnabled: true,
      bevelSegments: 4,
      steps: 1,
      bevelSize: 0.07,
      bevelThickness: 0.07,
      curveSegments: 14
    });
    const heart = new THREE.Mesh(
      heartGeometry,
      new THREE.MeshPhysicalMaterial({
        color: 0x7e263f,
        emissive: 0x35101d,
        emissiveIntensity: 0.48,
        roughness: 0.25,
        metalness: 0.36,
        clearcoat: 0.8
      })
    );
    heart.position.set(0, 0, 0);
    heart.rotation.set(0.12, -0.18, 0.13);
    heart.scale.setScalar(1.06);
    heart.castShadow = true;
    heart.receiveShadow = true;

    const heartCluster = new THREE.Group();
    heartCluster.add(heart);
    const satelliteMaterials = [
      new THREE.MeshPhysicalMaterial({ color: 0xd8c18f, emissive: 0x84652f, emissiveIntensity: 0.22, roughness: 0.2, metalness: 0.72, clearcoat: 1 }),
      new THREE.MeshPhysicalMaterial({ color: 0xb98291, emissive: 0x451525, emissiveIntensity: 0.35, roughness: 0.24, metalness: 0.3, clearcoat: 0.9 })
    ];
    const heartSatellites = [];
    [
      { x: -1.25, y: 0.76, z: -0.2, size: 0.19 },
      { x: 1.26, y: 0.62, z: -0.15, size: 0.16 },
      { x: -1.38, y: -0.62, z: 0.22, size: 0.14 },
      { x: 1.35, y: -0.76, z: 0.1, size: 0.21 }
    ].forEach((position, index) => {
      const satellite = new THREE.Mesh(heartGeometry, satelliteMaterials[index % satelliteMaterials.length]);
      satellite.position.set(position.x, position.y, position.z);
      satellite.rotation.z = index % 2 === 0 ? -0.18 : 0.16;
      satellite.scale.setScalar(position.size);
      satellite.castShadow = true;
      heartCluster.add(satellite);
      heartSatellites.push({ mesh: satellite, baseY: position.y, phase: index * 1.4 });
    });
    heartCluster.position.set(2.22, 0.2, 1.08);
    stage.add(heartCluster);

    const petalShape = new THREE.Shape();
    petalShape.moveTo(0, 0);
    petalShape.bezierCurveTo(-0.11, 0.18, -0.22, 0.35, 0, 0.52);
    petalShape.bezierCurveTo(0.22, 0.35, 0.11, 0.18, 0, 0);
    const petalGeometry = new THREE.ExtrudeGeometry(petalShape, {
      depth: 0.035,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.018,
      bevelThickness: 0.012,
      curveSegments: 8
    });
    const flowerMaterials = [
      new THREE.MeshStandardMaterial({ color: 0x8d3d53, roughness: 0.5, metalness: 0.06, side: THREE.DoubleSide }),
      new THREE.MeshStandardMaterial({ color: 0xb98291, roughness: 0.58, metalness: 0.03, side: THREE.DoubleSide }),
      new THREE.MeshStandardMaterial({ color: 0xa76778, roughness: 0.53, metalness: 0.04, side: THREE.DoubleSide })
    ];
    const leafMaterial = new THREE.MeshStandardMaterial({ color: 0x24483d, roughness: 0.82, side: THREE.DoubleSide });
    const flowerPositions = [
      { x: 0.95, y: -1.62, z: 0.72, size: 1.05 },
      { x: 3.18, y: -1.55, z: 0.42, size: 0.94 },
      { x: 3.84, y: -0.8, z: -0.12, size: 0.75 },
      { x: 0.7, y: -2.18, z: -0.25, size: 0.72 },
      { x: 2.72, y: -2.25, z: 0.25, size: 0.82 }
    ];
    const flowers = [];
    flowerPositions.forEach((position, flowerIndex) => {
      const bloom = new THREE.Group();
      for (let layer = 0; layer < 2; layer += 1) {
        const petalsInLayer = layer === 0 ? 9 : 7;
        for (let petalIndex = 0; petalIndex < petalsInLayer; petalIndex += 1) {
          const angle = (petalIndex / petalsInLayer) * Math.PI * 2 + layer * 0.22;
          const petal = new THREE.Mesh(petalGeometry, flowerMaterials[(petalIndex + flowerIndex + layer) % flowerMaterials.length]);
          const radius = layer === 0 ? 0.08 : 0.035;
          petal.position.set(Math.cos(angle) * radius, Math.sin(angle) * radius, layer * 0.035);
          petal.rotation.z = angle;
          petal.rotation.x = 0.08 + (petalIndex % 3) * 0.07;
          petal.scale.setScalar(layer === 0 ? 0.82 : 0.58);
          bloom.add(petal);
        }
      }
      for (let leafIndex = 0; leafIndex < 5; leafIndex += 1) {
        const angle = (leafIndex / 5) * Math.PI * 2;
        const leaf = new THREE.Mesh(petalGeometry, leafMaterial);
        leaf.position.set(Math.cos(angle) * 0.16, Math.sin(angle) * 0.16, -0.06);
        leaf.rotation.z = angle - 0.5;
        leaf.scale.set(0.52, 0.68, 0.5);
        bloom.add(leaf);
      }
      const center = new THREE.Mesh(
        new THREE.SphereGeometry(0.075, 16, 12),
        new THREE.MeshStandardMaterial({ color: 0xd8c18f, emissive: 0x7b5a27, emissiveIntensity: 0.25, roughness: 0.4, metalness: 0.45 })
      );
      bloom.add(center);
      bloom.position.set(position.x, position.y, position.z);
      bloom.scale.setScalar(position.size);
      bloom.rotation.x = -0.16;
      stage.add(bloom);
      flowers.push(bloom);
    });

    const floatingPetals = [];
    for (let index = 0; index < 12; index += 1) {
      const petal = new THREE.Mesh(petalGeometry, flowerMaterials[index % flowerMaterials.length]);
      petal.position.set(
        0.4 + Math.sin(index * 8.7) * 2.8,
        -1.9 + ((index * 0.91) % 4.1),
        -0.6 + Math.cos(index * 4.3) * 1.1
      );
      petal.scale.setScalar(0.25 + (index % 3) * 0.07);
      stage.add(petal);
      floatingPetals.push({ mesh: petal, offset: index * 0.74 });
    }

    const wingShape = new THREE.Shape();
    wingShape.moveTo(0, 0);
    wingShape.bezierCurveTo(-0.13, 0.2, -0.36, 0.62, -0.72, 0.52);
    wingShape.bezierCurveTo(-0.98, 0.45, -0.82, 0.09, -0.49, -0.06);
    wingShape.bezierCurveTo(-0.28, -0.17, -0.12, -0.1, 0, 0);
    const wingGeometry = new THREE.ExtrudeGeometry(wingShape, {
      depth: 0.045,
      bevelEnabled: true,
      bevelSegments: 3,
      steps: 1,
      bevelSize: 0.025,
      bevelThickness: 0.02,
      curveSegments: 12
    });
    const butterflyMaterials = [
      new THREE.MeshPhysicalMaterial({ color: 0xd8c18f, emissive: 0x765b2f, emissiveIntensity: 0.16, roughness: 0.32, metalness: 0.62, clearcoat: 0.9, side: THREE.DoubleSide }),
      new THREE.MeshPhysicalMaterial({ color: 0xb98291, emissive: 0x4a1b2a, emissiveIntensity: 0.2, roughness: 0.36, metalness: 0.34, clearcoat: 0.9, side: THREE.DoubleSide }),
      new THREE.MeshPhysicalMaterial({ color: 0xe2d4c0, emissive: 0x74644f, emissiveIntensity: 0.18, roughness: 0.3, metalness: 0.58, clearcoat: 1, side: THREE.DoubleSide })
    ];
    const butterflyBodyMaterial = new THREE.MeshStandardMaterial({
      color: 0x211720,
      metalness: 0.42,
      roughness: 0.4
    });
    const butterflySpotGeometry = new THREE.SphereGeometry(0.047, 10, 8);
    const butterflies = [];
    for (let index = 0; index < 6; index += 1) {
      const butterfly = new THREE.Group();
      const material = butterflyMaterials[index % butterflyMaterials.length];
      const wings = [];
      [-1, 1].forEach((side) => {
        const wingPivot = new THREE.Group();
        wingPivot.scale.x = side;
        const forewing = new THREE.Mesh(wingGeometry, material);
        forewing.scale.setScalar(0.78);
        const hindwing = new THREE.Mesh(wingGeometry, material);
        hindwing.position.set(-0.03, -0.12, 0.035);
        hindwing.scale.set(0.57, 0.64, 0.58);
        wingPivot.add(forewing, hindwing);
        for (let spotIndex = 0; spotIndex < 2; spotIndex += 1) {
          const spot = new THREE.Mesh(butterflySpotGeometry, satelliteMaterials[(spotIndex + index) % satelliteMaterials.length]);
          spot.position.set(-0.35 - spotIndex * 0.17, 0.24 - spotIndex * 0.24, 0.085);
          spot.scale.setScalar(0.55);
          wingPivot.add(spot);
        }
        butterfly.add(wingPivot);
        wings.push(wingPivot);
      });
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(0.025, 0.038, 0.38, 8),
        butterflyBodyMaterial
      );
      body.position.set(0, 0.04, 0.08);
      butterfly.add(body);
      [-1, 1].forEach((side) => {
        const curve = new THREE.QuadraticBezierCurve3(
          new THREE.Vector3(0, 0.18, 0.08),
          new THREE.Vector3(side * 0.12, 0.42, 0.08),
          new THREE.Vector3(side * 0.26, 0.38, 0.08)
        );
        butterfly.add(new THREE.Line(
          new THREE.BufferGeometry().setFromPoints(curve.getPoints(8)),
          new THREE.LineBasicMaterial({ color: 0xd8c18f, transparent: true, opacity: 0.78 })
        ));
      });
      const pearl = new THREE.Mesh(
        new THREE.SphereGeometry(0.055, 12, 10),
        satelliteMaterials[index % satelliteMaterials.length]
      );
      pearl.position.set(0, 0.2, 0.09);
      butterfly.add(pearl);
      const scale = 0.72 + (index % 3) * 0.1;
      butterfly.scale.setScalar(scale);
      stage.add(butterfly);
      butterflies.push({
        group: butterfly,
        wings,
        phase: index * 1.13,
        desktop: new THREE.Vector3(0.35 + (index % 3) * 1.32, 1.65 - Math.floor(index / 3) * 1.35, 0.3 + (index % 2) * 0.7),
        mobile: new THREE.Vector3(0.08 + (index % 3) * 0.58, 1.6 - Math.floor(index / 3) * 1.5, 0.3)
      });
    }

    const particleCount = window.innerWidth < 700 ? 88 : 240;
    const snowPositions = new Float32Array(particleCount * 3);
    const snowSpeeds = new Float32Array(particleCount);
    const mobileScene = window.innerWidth < 700;
    for (let index = 0; index < particleCount; index += 1) {
      snowPositions[index * 3] = Math.sin(index * 19.17) * (mobileScene ? 1.6 : 5.8);
      snowPositions[index * 3 + 1] = ((index * 37.13) % 8) - 4;
      snowPositions[index * 3 + 2] = -1.5 + ((index * 7.3) % 4.5);
      snowSpeeds[index] = 0.16 + (index % 7) * 0.03;
    }
    const snowGeometry = new THREE.BufferGeometry();
    snowGeometry.setAttribute("position", new THREE.BufferAttribute(snowPositions, 3));
    const snow = new THREE.Points(
      snowGeometry,
      new THREE.PointsMaterial({
        color: 0xe8dfd5,
        size: mobileScene ? 0.055 : 0.064,
        transparent: true,
        opacity: 0.8,
        sizeAttenuation: true,
        depthWrite: false
      })
    );
    scene.add(snow);

    const beams = [];
    [0, 1].forEach((index) => {
      const beam = new THREE.Mesh(
        new THREE.ConeGeometry(0.9, 4.3, 18, 1, true),
        new THREE.MeshBasicMaterial({
          color: index === 0 ? 0xd8c18f : 0x9b4655,
          transparent: true,
          opacity: 0.055,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending
        })
      );
      beam.position.set(index === 0 ? 2.8 : 1.2, 0.1, -1.5);
      beam.rotation.z = index === 0 ? -0.16 : 0.18;
      stage.add(beam);
      beams.push(beam);
    });

    let frame = 0;
    let lastTime = 0;
    let width = 0;
    let height = 0;
    let mobileLayout = window.innerWidth < 700;
    let pointerX = 0;
    let pointerY = 0;

    const mobileFlowerPositions = [
      [-0.5, -1.3, 0.8],
      [1.28, -1.55, 0.45],
      [1.45, -0.68, -0.1],
      [-0.32, -1.95, -0.2],
      [0.72, -2.1, 0.3]
    ];

    function resize() {
      width = window.innerWidth;
      height = window.innerHeight;
      mobileLayout = width < 700;
      renderer.shadowMap.enabled = width > 760;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobileLayout ? 1.2 : 1.55));
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.position.set(mobileLayout ? 0.2 : 0.45, mobileLayout ? 0.45 : 0.7, 9.4);
      camera.lookAt(mobileLayout ? 0.45 : 0.9, 0.05, 0);
      tree.position.set(mobileLayout ? 0.9 : 2.15, mobileLayout ? -0.86 : -0.2, -0.4);
      tree.scale.setScalar(mobileLayout ? 0.72 : 1);
      heartCluster.position.set(mobileLayout ? 0.95 : 2.22, mobileLayout ? 0.15 : 0.2, 1.08);
      heartCluster.scale.setScalar(mobileLayout ? 0.62 : 1);
      heartLight.position.set(mobileLayout ? 1.25 : 2.15, mobileLayout ? 0.3 : 0.35, 2.5);
      flowers.forEach((flower, index) => {
        const position = flowerPositions[index];
        const mobilePosition = mobileFlowerPositions[index];
        flower.position.set(
          mobileLayout ? mobilePosition[0] : position.x,
          mobileLayout ? mobilePosition[1] : position.y,
          mobileLayout ? mobilePosition[2] : position.z
        );
        flower.scale.setScalar(position.size * (mobileLayout ? 0.8 : 1));
      });
      butterflies.forEach((butterfly, index) => {
        butterfly.group.position.copy(mobileLayout ? butterfly.mobile : butterfly.desktop);
        butterfly.group.scale.setScalar(mobileLayout ? 0.55 : 0.72 + (index % 3) * 0.1);
      });
      for (let index = 0; index < particleCount; index += 1) {
        snowPositions[index * 3] = Math.sin(index * 19.17) * (mobileLayout ? 1.6 : 5.8);
      }
      snowGeometry.attributes.position.needsUpdate = true;
      snow.material.size = mobileLayout ? 0.055 : 0.064;
      camera.updateProjectionMatrix();
      renderer.render(scene, camera);
    }

    window.addEventListener("pointermove", (event) => {
      if (event.pointerType === "mouse" && width > 760) {
        pointerX = (event.clientX / width - 0.5) * 2;
        pointerY = (event.clientY / height - 0.5) * 2;
      }
    }, { passive: true });

    function render(time) {
      frame = 0;
      if (document.hidden) {
        return;
      }
      const seconds = time * 0.001;
      const delta = Math.min((time - lastTime) * 0.001 || 0, 0.05);
      lastTime = time;

      tree.rotation.y = Math.sin(seconds * 0.22) * 0.045;
      tree.position.y = (mobileLayout ? -0.86 : -0.2) + Math.sin(seconds * 0.45) * 0.018;
      heartCluster.position.y = (mobileLayout ? 0.15 : 0.2) + Math.sin(seconds * 0.55) * 0.075;
      heartCluster.rotation.y = Math.sin(seconds * 0.3) * 0.045;
      heart.rotation.y = -0.18 + Math.sin(seconds * 0.4) * 0.09;
      heart.scale.setScalar(1.06 + Math.sin(seconds * 1.15) * 0.022);
      heartLight.intensity = 10 + (Math.sin(seconds * 1.1) + 1) * 2.2;
      heartSatellites.forEach(({ mesh, baseY, phase }) => {
        mesh.position.y = baseY + Math.sin(seconds * 0.7 + phase) * 0.08;
        mesh.rotation.y = Math.sin(seconds * 0.9 + phase) * 0.3;
      });
      flowers.forEach((flower, index) => {
        flower.rotation.z = Math.sin(seconds * 0.24 + index) * 0.055;
      });

      butterflies.forEach(({ group, wings, phase, desktop, mobile }) => {
        const anchor = mobileLayout ? mobile : desktop;
        group.position.x = anchor.x + Math.sin(seconds * 0.44 + phase) * (mobileLayout ? 0.08 : 0.18);
        group.position.y = anchor.y + Math.sin(seconds * 0.62 + phase) * 0.12;
        group.rotation.z = Math.sin(seconds * 0.38 + phase) * 0.1;
        const wingbeat = Math.sin(seconds * 7.2 + phase) * 0.62;
        wings[0].rotation.y = wingbeat;
        wings[1].rotation.y = -wingbeat;
      });

      floatingPetals.forEach(({ mesh, offset }) => {
        mesh.position.y -= delta * 0.13;
        mesh.position.x += Math.sin(seconds * 0.4 + offset) * delta * 0.07;
        mesh.rotation.z += delta * 0.16;
        if (mesh.position.y < -2.3) {
          mesh.position.y = 2.2;
        }
      });

      const positions = snowGeometry.attributes.position.array;
      for (let index = 0; index < particleCount; index += 1) {
        const offset = index * 3;
        positions[offset + 1] -= delta * snowSpeeds[index];
        positions[offset] += Math.sin(seconds * 0.6 + index) * delta * 0.025;
        if (positions[offset + 1] < -4.2) {
          positions[offset + 1] = 4.2;
        }
      }
      snowGeometry.attributes.position.needsUpdate = true;
      beams.forEach((beam, index) => {
        beam.material.opacity = 0.038 + (Math.sin(seconds * 0.7 + index * 2) + 1) * 0.018;
      });

      const chapter = Number(document.body.dataset.scene) || 0;
      const cameraDrift = (chapter - 2) * 0.045;
      camera.position.x += ((mobileLayout ? 0.2 : 0.45) + pointerX * 0.12 + cameraDrift - camera.position.x) * 0.018;
      camera.position.y += ((mobileLayout ? 0.45 : 0.7) - pointerY * 0.08 - camera.position.y) * 0.018;
      camera.lookAt(
        (mobileLayout ? 0.45 : 0.9) + cameraDrift * 0.5,
        0.05 + (chapter - 2) * 0.025,
        0
      );
      stage.rotation.y += ((chapter - 2) * 0.018 - stage.rotation.y) * 0.012;

      renderer.render(scene, camera);
      if (!reducedMotion.matches) {
        frame = window.requestAnimationFrame(render);
      }
    }

    function startRendering() {
      if (!document.hidden && !frame) {
        lastTime = performance.now();
        if (reducedMotion.matches) {
          render(lastTime);
        } else {
          frame = window.requestAnimationFrame(render);
        }
      }
    }

    function updateMotionPreference() {
      if (reducedMotion.matches) {
        if (frame) {
          window.cancelAnimationFrame(frame);
          frame = 0;
        }
        renderer.render(scene, camera);
      } else {
        startRendering();
      }
    }

    window.addEventListener("resize", resize, { passive: true });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        window.cancelAnimationFrame(frame);
        frame = 0;
      } else {
        startRendering();
      }
    });
    reducedMotion.addEventListener("change", updateMotionPreference);
    resize();
    startRendering();
  }

  import("https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js")
    .then((THREE) => {
      createThreeScene(THREE);
    })
    .catch((error) => {
      console.warn("Three.js n'a pas pu être chargé; le récit reste accessible sans décor 3D.", error);
    });
})();
