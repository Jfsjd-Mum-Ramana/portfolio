const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const hasGsap = Boolean(window.gsap);
const hasLenis = typeof window.Lenis === "function";
const hasMotionPath = Boolean(window.MotionPathPlugin);
const hasTyped = typeof window.Typed === "function";

const body = document.body;
const preloader = document.querySelector(".preloader");
const cursorGlow = document.querySelector(".cursor-glow");
const constellationCanvas = document.querySelector(".constellation-canvas");
const particleField = document.querySelector(".particle-field");
const themeLayers = document.querySelectorAll(".theme-wash__layer");
const progressBar = document.querySelector(".scroll-progress__bar");
const counters = document.querySelectorAll("[data-counter]");
const tiltCards = document.querySelectorAll("[data-tilt-card]");
const magneticNodes = document.querySelectorAll(".magnetic");
const spotlightNodes = document.querySelectorAll(".depth-card, .spotlight-card, .metric-card, .story-card, .contact-panel");
const parallaxGroups = document.querySelectorAll("[data-parallax-group]");
const splitTargets = document.querySelectorAll(".split-target");
const nav = document.querySelector("[data-nav]");
const assistantToggle = document.querySelector("[data-assistant-toggle]");
const assistantPanel = document.querySelector(".assistant-panel");
const assistantClose = document.querySelector("[data-assistant-close]");
const assistantForm = document.querySelector("[data-assistant-form]");
const assistantInput = document.querySelector("#assistantInput");
const assistantMessages = document.querySelector("[data-assistant-messages]");
const assistantSuggestions = document.querySelectorAll("[data-suggest]");
const assistantStatus = document.querySelector("[data-assistant-status]");
const assistantNote = document.querySelector("[data-assistant-note]");
const assistantModeButtons = document.querySelectorAll("[data-assistant-mode]");
const assistantExpand = document.querySelector("[data-assistant-expand]");

prepareSplitText();
setupTypedHero();
syncStaticCopy();

if (hasGsap) {
  if (hasMotionPath) {
    gsap.registerPlugin(ScrollTrigger, ScrollToPlugin, MotionPathPlugin);
  } else {
    gsap.registerPlugin(ScrollTrigger, ScrollToPlugin);
  }
}

if (!prefersReducedMotion) {
  setupPreloader();
  setupCursorGlow();
  setupConstellationCanvas();
  createParticles();
  setupSpotlights();
  setupMagnetic();
  setupTilt();
  setupParallaxGroups();
} else if (preloader) {
  preloader.style.display = "none";
}

setupScrollProgress();
setupCounters();
setupNavScroll();
setupLenis();
setupAssistant();

if (hasGsap && !prefersReducedMotion) {
  setupGsapAnimations();
  setupThemeWash();
  setupStageScroll();
  setupOrbitMotion();
}

function prepareSplitText() {
  const accentMap = {
    ai: "word-accent-cyan",
    backend: "word-accent-gold",
    cloud: "word-accent-violet",
    scalable: "word-accent-blue",
    architecture: "word-accent-cyan",
    delivery: "word-accent-gold",
    impact: "word-accent-violet",
    modern: "word-accent-blue",
    execution: "word-accent-cyan",
    trust: "word-accent-gold",
    performance: "word-accent-cyan",
  };

  splitTargets.forEach((node) => {
    const text = node.textContent.trim().replace(/\s+/g, " ");
    node.dataset.originalText = text;
    node.innerHTML = "";

    const words = text.split(" ");
    words.forEach((word, index) => {
      const span = document.createElement("span");
      span.className = "split-word";
      span.textContent = word;
      const normalized = word.toLowerCase().replace(/[^a-z0-9]/g, "");

      if (accentMap[normalized]) {
        span.classList.add(accentMap[normalized]);
      }

      node.appendChild(span);

      if (index < words.length - 1) {
        node.appendChild(document.createTextNode(" "));
      }
    });
  });
}

function setupTypedHero() {
  const typedTarget = document.querySelector("[data-typed]");
  if (!typedTarget) {
    return;
  }

  const strings = [
    "SPACE data collection and SSH collector delivery.",
    "Kafka, Flink, and real-time backend workflows.",
    "OnePipeline, UCS, and Airwave DP platform contributions.",
    "Copilot, GenAI, and AI-assisted testing acceleration.",
  ];

  if (prefersReducedMotion || !hasTyped) {
    typedTarget.textContent = strings[0];
    return;
  }

  new Typed(typedTarget, {
    strings,
    typeSpeed: 34,
    backSpeed: 18,
    backDelay: 1200,
    startDelay: 900,
    loop: true,
    smartBackspace: true,
    showCursor: true,
    cursorChar: "|",
  });
}

function syncStaticCopy() {
  const contactHeading = document.querySelector(".contact-section .contact-panel h2");
  const contactCopy = document.querySelector(".contact-section .contact-copy");

  if (contactHeading) {
    contactHeading.textContent = "Let's build secure, scalable, and high-performance systems together.";
  }

  if (contactCopy) {
    contactCopy.textContent = "Open to backend, full-stack, cloud, and AI-integrated engineering opportunities where architecture quality, platform understanding, and visible delivery matter.";
  }
}

function createParticles() {
  if (!particleField) {
    return;
  }

  const palette = [
    "rgba(109, 240, 255, 0.95)",
    "rgba(120, 168, 255, 0.9)",
    "rgba(130, 120, 255, 0.9)",
    "rgba(255, 201, 118, 0.9)",
  ];

  const total = 28;

  for (let index = 0; index < total; index += 1) {
    const particle = document.createElement("span");
    const size = Math.random() * 8 + 4;
    const duration = Math.random() * 18 + 14;
    const delay = Math.random() * -20;
    const xDrift = `${Math.random() * 120 - 60}px`;
    const color = palette[index % palette.length];

    particle.className = "particle";
    particle.style.left = `${Math.random() * 100}%`;
    particle.style.width = `${size}px`;
    particle.style.height = `${size}px`;
    particle.style.animationDuration = `${duration}s`;
    particle.style.animationDelay = `${delay}s`;
    particle.style.setProperty("--particle-x", xDrift);
    particle.style.background = `radial-gradient(circle, ${color} 0%, rgba(255,255,255,0) 72%)`;

    particleField.appendChild(particle);
  }
}

function setupConstellationCanvas() {
  if (!constellationCanvas) {
    return;
  }

  const context = constellationCanvas.getContext("2d");
  const particles = [];
  const particleCount = 54;
  let width = 0;
  let height = 0;
  let pointerX = window.innerWidth / 2;
  let pointerY = window.innerHeight / 2;

  const palette = [
    "109,240,255",
    "120,168,255",
    "130,120,255",
    "255,201,118",
  ];

  const resize = () => {
    const dpr = window.devicePixelRatio || 1;
    width = window.innerWidth;
    height = window.innerHeight;
    constellationCanvas.width = width * dpr;
    constellationCanvas.height = height * dpr;
    constellationCanvas.style.width = `${width}px`;
    constellationCanvas.style.height = `${height}px`;
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const createParticle = () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    vx: (Math.random() - 0.5) * 0.35,
    vy: (Math.random() - 0.5) * 0.35,
    radius: Math.random() * 1.9 + 1,
    color: palette[Math.floor(Math.random() * palette.length)],
  });

  const init = () => {
    particles.length = 0;
    for (let index = 0; index < particleCount; index += 1) {
      particles.push(createParticle());
    }
  };

  const draw = () => {
    context.clearRect(0, 0, width, height);

    particles.forEach((particle, index) => {
      particle.x += particle.vx;
      particle.y += particle.vy;

      if (particle.x < -20 || particle.x > width + 20) {
        particle.vx *= -1;
      }
      if (particle.y < -20 || particle.y > height + 20) {
        particle.vy *= -1;
      }

      const pointerDistance = Math.hypot(pointerX - particle.x, pointerY - particle.y);
      if (pointerDistance < 160) {
        particle.x += (particle.x - pointerX) * 0.002;
        particle.y += (particle.y - pointerY) * 0.002;
      }

      for (let match = index + 1; match < particles.length; match += 1) {
        const other = particles[match];
        const distance = Math.hypot(particle.x - other.x, particle.y - other.y);
        if (distance < 130) {
          context.beginPath();
          context.moveTo(particle.x, particle.y);
          context.lineTo(other.x, other.y);
          context.strokeStyle = `rgba(${particle.color}, ${0.11 - distance / 1800})`;
          context.lineWidth = 1;
          context.stroke();
        }
      }

      context.beginPath();
      context.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
      context.fillStyle = `rgba(${particle.color}, 0.72)`;
      context.fill();
    });

    requestAnimationFrame(draw);
  };

  window.addEventListener("pointermove", (event) => {
    pointerX = event.clientX;
    pointerY = event.clientY;
  });

  window.addEventListener("resize", () => {
    resize();
    init();
  });

  resize();
  init();
  draw();
}

function setupPreloader() {
  const finishPreloader = () => {
    if (!preloader) {
      return;
    }

    if (hasGsap) {
      const tl = gsap.timeline({
        defaults: { ease: "power3.out" },
      });

      tl.from(".preloader__eyebrow, .preloader__title, .preloader__copy", {
        y: 24,
        autoAlpha: 0,
        duration: 0.8,
        stagger: 0.12,
      })
        .to(".preloader__content", {
          y: -18,
          autoAlpha: 0,
          duration: 0.7,
          delay: 0.25,
        })
        .to(preloader, {
          autoAlpha: 0,
          duration: 0.8,
          onComplete: () => {
            preloader.style.display = "none";
          },
        }, "-=0.2");
    } else {
      preloader.style.display = "none";
    }
  };

  window.addEventListener("load", finishPreloader, { once: true });
}

function setupLenis() {
  if (prefersReducedMotion || !hasLenis) {
    return;
  }

  const lenis = new Lenis({
    duration: 1.15,
    smoothWheel: true,
    smoothTouch: false,
    gestureOrientation: "vertical",
  });

  window.lenis = lenis;

  if (hasGsap) {
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((time) => {
      lenis.raf(time * 1000);
    });
    gsap.ticker.lagSmoothing(0);
  } else {
    const raf = (time) => {
      lenis.raf(time);
      requestAnimationFrame(raf);
    };
    requestAnimationFrame(raf);
  }
}

function setupCursorGlow() {
  if (!cursorGlow) {
    return;
  }

  let x = window.innerWidth / 2;
  let y = window.innerHeight / 2;
  let currentX = x;
  let currentY = y;

  window.addEventListener("pointermove", (event) => {
    x = event.clientX;
    y = event.clientY;
  });

  const render = () => {
    currentX += (x - currentX) * 0.12;
    currentY += (y - currentY) * 0.12;
    cursorGlow.style.transform = `translate3d(${currentX - cursorGlow.offsetWidth / 2}px, ${currentY - cursorGlow.offsetHeight / 2}px, 0)`;
  };

  if (hasGsap) {
    gsap.ticker.add(render);
  } else {
    const loop = () => {
      render();
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
}

function setupScrollProgress() {
  const update = () => {
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const progress = docHeight <= 0 ? 0 : scrollTop / docHeight;
    progressBar.style.transform = `scaleX(${progress})`;
  };

  update();
  window.addEventListener("scroll", update, { passive: true });
}

function setupCounters() {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) {
          return;
        }

        const node = entry.target;
        const target = Number(node.dataset.counter || 0);

        if (hasGsap && !prefersReducedMotion) {
          const state = { value: 0 };
          gsap.to(state, {
            value: target,
            duration: 1.6,
            ease: "power2.out",
            onUpdate: () => {
              node.textContent = Math.round(state.value);
            },
          });
        } else {
          node.textContent = String(target);
        }

        observer.unobserve(node);
      });
    },
    { threshold: 0.45 }
  );

  counters.forEach((counter) => observer.observe(counter));
}

function setupMagnetic() {
  if (!hasGsap) {
    return;
  }

  magneticNodes.forEach((node) => {
    node.addEventListener("pointermove", (event) => {
      const rect = node.getBoundingClientRect();
      const x = event.clientX - rect.left - rect.width / 2;
      const y = event.clientY - rect.top - rect.height / 2;

      gsap.to(node, {
        x: x * 0.12,
        y: y * 0.12,
        duration: 0.35,
        ease: "power2.out",
      });
    });

    node.addEventListener("pointerleave", () => {
      gsap.to(node, {
        x: 0,
        y: 0,
        duration: 0.45,
        ease: "elastic.out(1, 0.4)",
      });
    });
  });
}

function setupSpotlights() {
  spotlightNodes.forEach((node) => {
    node.addEventListener("pointermove", (event) => {
      const rect = node.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width) * 100;
      const y = ((event.clientY - rect.top) / rect.height) * 100;
      node.style.setProperty("--spot-x", `${x}%`);
      node.style.setProperty("--spot-y", `${y}%`);
    });
  });
}

function setupTilt() {
  if (!hasGsap) {
    return;
  }

  tiltCards.forEach((card) => {
    card.addEventListener("pointermove", (event) => {
      const rect = card.getBoundingClientRect();
      const rotateY = ((event.clientX - rect.left) / rect.width - 0.5) * 10;
      const rotateX = -((event.clientY - rect.top) / rect.height - 0.5) * 10;

      gsap.to(card, {
        rotateX,
        rotateY,
        transformPerspective: 1000,
        duration: 0.35,
        ease: "power2.out",
      });
    });

    card.addEventListener("pointerleave", () => {
      gsap.to(card, {
        rotateX: 0,
        rotateY: 0,
        duration: 0.5,
        ease: "power3.out",
      });
    });
  });
}

function setupParallaxGroups() {
  if (!hasGsap) {
    return;
  }

  parallaxGroups.forEach((group) => {
    const layers = group.querySelectorAll("[data-parallax-layer]");

    group.addEventListener("pointermove", (event) => {
      const rect = group.getBoundingClientRect();
      const relX = event.clientX - rect.left - rect.width / 2;
      const relY = event.clientY - rect.top - rect.height / 2;

      layers.forEach((layer) => {
        const depth = Number(layer.dataset.depth || 10);
        gsap.to(layer, {
          x: relX / depth,
          y: relY / depth,
          duration: 0.5,
          ease: "power2.out",
        });
      });
    });

    group.addEventListener("pointerleave", () => {
      layers.forEach((layer) => {
        gsap.to(layer, {
          x: 0,
          y: 0,
          duration: 0.6,
          ease: "power3.out",
        });
      });
    });
  });
}

function setupNavScroll() {
  document.querySelectorAll('.nav-links a[href^="#"], .brand[href^="#"]').forEach((anchor) => {
    anchor.addEventListener("click", (event) => {
      const targetId = anchor.getAttribute("href");
      const target = document.querySelector(targetId);
      if (!target) {
        return;
      }

      event.preventDefault();
      const offsetY = nav ? nav.offsetHeight + 18 : 24;

      if (window.lenis && !prefersReducedMotion) {
        window.lenis.scrollTo(target, {
          offset: -offsetY,
          duration: 1.4,
        });
      } else if (hasGsap && !prefersReducedMotion) {
        gsap.to(window, {
          duration: 1.05,
          ease: "power3.inOut",
          scrollTo: {
            y: target,
            offsetY,
          },
        });
      } else {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
  });
}

function setupThemeWash() {
  const config = [
    { trigger: ".hero", layer: ".theme-wash__layer--one" },
    { trigger: ".stage-section", layer: ".theme-wash__layer--two" },
    { trigger: "#ai", layer: ".theme-wash__layer--three" },
    { trigger: "#growth", layer: ".theme-wash__layer--four" },
    { trigger: "#achievements", layer: ".theme-wash__layer--four" },
  ];

  gsap.set(themeLayers, { autoAlpha: 0 });

  config.forEach(({ trigger, layer }) => {
    gsap.to(layer, {
      autoAlpha: 1,
      ease: "none",
      scrollTrigger: {
        trigger,
        start: "top 70%",
        end: "bottom 35%",
        scrub: 1.2,
      },
    });
  });

  gsap.to("body", {
    filter: "hue-rotate(16deg) saturate(1.06)",
    ease: "none",
    scrollTrigger: {
      trigger: "#showcase",
      start: "top bottom",
      end: "#contact bottom top",
      scrub: 2,
    },
  });
}

function setupStageScroll() {
  const stageViewport = document.querySelector(".stage-viewport");
  const stageTrack = document.querySelector("[data-stage-track]");
  const stageCards = Array.from(document.querySelectorAll(".stage-card"));
  const prevButton = document.querySelector("[data-stage-prev]");
  const nextButton = document.querySelector("[data-stage-next]");
  const dots = Array.from(document.querySelectorAll("[data-stage-dot]"));
  if (!stageViewport || !stageTrack || !stageCards.length) {
    return;
  }

  let activeIndex = 0;
  let autoRotateId;
  let touchStartX = 0;

  const getRelation = (index) => {
    if (index === activeIndex) {
      return "active";
    }
    if (index === (activeIndex + 1) % stageCards.length) {
      return "next";
    }
    if (index === (activeIndex - 1 + stageCards.length) % stageCards.length) {
      return "prev";
    }
    return index > activeIndex ? "hidden-right" : "hidden-left";
  };

  const paint = (nextIndex, direction = 1) => {
    activeIndex = (nextIndex + stageCards.length) % stageCards.length;

    stageCards.forEach((card, index) => {
      const relation = getRelation(index);
      const isActive = relation === "active";
      const isNext = relation === "next";
      const isPrev = relation === "prev";

      card.classList.toggle("is-active", isActive);
      card.classList.toggle("is-next", isNext);
      card.classList.toggle("is-prev", isPrev);
      card.style.pointerEvents = isActive ? "auto" : "none";

      if (hasGsap) {
        const stateMap = {
          active: { xPercent: 0, scale: 1, rotateY: 0, autoAlpha: 1, zIndex: 3 },
          next: { xPercent: 18, scale: 0.9, rotateY: -16, autoAlpha: 0.35, zIndex: 2 },
          prev: { xPercent: -14, scale: 0.88, rotateY: 16, autoAlpha: 0.18, zIndex: 1 },
          "hidden-right": { xPercent: 32, scale: 0.84, rotateY: -22, autoAlpha: 0, zIndex: 0 },
          "hidden-left": { xPercent: -26, scale: 0.84, rotateY: 22, autoAlpha: 0, zIndex: 0 },
        };

        gsap.to(card, {
          ...stateMap[relation],
          duration: isActive ? 0.65 : 0.55,
          ease: "power3.out",
          overwrite: true,
        });
      }
    });

    dots.forEach((dot, index) => {
      dot.classList.toggle("is-active", index === activeIndex);
    });

    if (hasGsap) {
      gsap.fromTo(
        stageCards[activeIndex],
        {
          autoAlpha: 0,
          y: 18,
          rotateY: direction > 0 ? -10 : 10,
          scale: 0.96,
        },
        {
          autoAlpha: 1,
          y: 0,
          rotateY: 0,
          scale: 1,
          duration: 0.7,
          ease: "power3.out",
          overwrite: true,
        }
      );
    }
  };

  const startAutoRotate = () => {
    clearInterval(autoRotateId);
    autoRotateId = window.setInterval(() => {
      paint(activeIndex + 1, 1);
    }, 4200);
  };

  prevButton?.addEventListener("click", () => {
    paint(activeIndex - 1, -1);
    startAutoRotate();
  });

  nextButton?.addEventListener("click", () => {
    paint(activeIndex + 1, 1);
    startAutoRotate();
  });

  dots.forEach((dot, index) => {
    dot.addEventListener("click", () => {
      paint(index, index > activeIndex ? 1 : -1);
      startAutoRotate();
    });
  });

  stageViewport.addEventListener("wheel", (event) => {
    if (Math.abs(event.deltaY) < 20) {
      return;
    }

    event.preventDefault();
    paint(activeIndex + (event.deltaY > 0 ? 1 : -1), event.deltaY > 0 ? 1 : -1);
    startAutoRotate();
  }, { passive: false });

  stageViewport.addEventListener("touchstart", (event) => {
    touchStartX = event.touches[0].clientX;
  }, { passive: true });

  stageViewport.addEventListener("touchend", (event) => {
    const deltaX = event.changedTouches[0].clientX - touchStartX;
    if (Math.abs(deltaX) < 45) {
      return;
    }

    paint(activeIndex + (deltaX < 0 ? 1 : -1), deltaX < 0 ? 1 : -1);
    startAutoRotate();
  }, { passive: true });

  stageViewport.addEventListener("mouseenter", () => clearInterval(autoRotateId));
  stageViewport.addEventListener("mouseleave", startAutoRotate);

  paint(0, 1);
  startAutoRotate();

  if (hasGsap) {
    gsap.from(".stage-viewport", {
      autoAlpha: 0,
      y: 28,
      duration: 1,
      ease: "power3.out",
      scrollTrigger: {
        trigger: ".stage-section",
        start: "top 82%",
      },
    });

    gsap.from(".stage-controls", {
      autoAlpha: 0,
      y: 20,
      duration: 0.8,
      ease: "power3.out",
      scrollTrigger: {
        trigger: ".stage-controls",
        start: "top 90%",
      },
    });
  }
}

function setupAssistant() {
  if (!assistantToggle || !assistantPanel || !assistantForm || !assistantInput || !assistantMessages) {
    return;
  }

  const assistantSend = assistantForm.querySelector(".assistant-send");
  const storageKey = "ramana-assistant-mode";
  const state = {
    previousResponseId: "",
    busy: false,
    online: false,
    hasApiKey: false,
    usingFallback: false,
    model: "",
    providers: {
      openai: false,
      gemini: false,
    },
    selectedMode: getStoredAssistantMode(storageKey),
    expanded: false,
    protocolSupported: /^https?:$/i.test(window.location.protocol),
    objectUrls: [],
  };

  const setStatus = (tone, label, note) => {
    if (assistantStatus) {
      assistantStatus.className = `assistant-status assistant-status--${tone}`;
      assistantStatus.textContent = label;
    }

    if (assistantNote) {
      assistantNote.textContent = note;
    }
  };

  const autoResizeInput = () => {
    assistantInput.style.height = "auto";
    assistantInput.style.height = `${Math.min(assistantInput.scrollHeight, 160)}px`;
  };

  const syncExpandedState = () => {
    assistantPanel.classList.toggle("is-expanded", state.expanded);
    body.classList.toggle("assistant-expanded", state.expanded);

    if (assistantExpand) {
      assistantExpand.textContent = state.expanded ? "Collapse" : "Expand";
      assistantExpand.setAttribute("aria-label", state.expanded ? "Collapse assistant" : "Expand assistant");
      assistantExpand.setAttribute("title", state.expanded ? "Collapse assistant" : "Expand assistant");
    }
  };

  const syncModeButtons = () => {
    assistantModeButtons.forEach((button) => {
      const isActive = button.dataset.assistantMode === state.selectedMode;
      button.classList.toggle("is-active", isActive);
      button.setAttribute("aria-selected", String(isActive));
    });

    if (assistantPanel) {
      assistantPanel.dataset.mode = state.selectedMode;
    }

    if (assistantToggle) {
      assistantToggle.dataset.mode = state.selectedMode;
    }
  };

  const applySelectedMode = (mode, { persist = true } = {}) => {
    const nextMode = ["auto", "gpt", "gemini", "smart"].includes(mode) ? mode : "auto";
    state.selectedMode = nextMode;
    state.previousResponseId = "";
    syncModeButtons();

    if (persist) {
      try {
        window.localStorage.setItem(storageKey, nextMode);
      } catch (error) {
        // Ignore storage issues and continue without persistence.
      }
    }

    if (nextMode === "gpt") {
      setStatus(
        state.online ? "online" : "hybrid",
        state.online ? "GPT Live" : "GPT Requested",
        state.online
          ? "GPT Live mode is active. Responses will use the live model when available."
          : "GPT Live was selected. If live AI is unavailable, I will answer in smart local mode."
      );
      void checkHealth();
      return;
    }

    if (nextMode === "gemini") {
      setStatus(
        state.providers.gemini ? "online" : "hybrid",
        state.providers.gemini ? "Gemini Live" : "Gemini Requested",
        state.providers.gemini
          ? "Gemini mode is active. Responses will use the Gemini API."
          : "Gemini mode was selected. If Gemini is unavailable, I will answer in smart local mode."
      );
      void checkHealth();
      return;
    }

    if (nextMode === "smart") {
      state.usingFallback = true;
      setStatus("hybrid", "Smart Local Mode", "Smart Local mode is active. You will still get portfolio answers, code help, and image prompt guidance.");
      return;
    }

    void checkHealth();
  };

  const toggleExpanded = (force) => {
    state.expanded = typeof force === "boolean" ? force : !state.expanded;
    syncExpandedState();
  };

  const openAssistant = () => {
    assistantPanel.hidden = false;
    assistantToggle.setAttribute("aria-expanded", "true");

    if (hasGsap && !prefersReducedMotion) {
      gsap.fromTo(
        assistantPanel,
        { autoAlpha: 0, y: 24, scale: 0.96 },
        { autoAlpha: 1, y: 0, scale: 1, duration: 0.45, ease: "power3.out" }
      );
    }

    syncExpandedState();
    syncModeButtons();
    void checkHealth();
    window.setTimeout(() => assistantInput.focus(), 80);
  };

  const closeAssistant = () => {
    toggleExpanded(false);
    assistantToggle.setAttribute("aria-expanded", "false");

    if (hasGsap && !prefersReducedMotion) {
      gsap.to(assistantPanel, {
        autoAlpha: 0,
        y: 18,
        scale: 0.96,
        duration: 0.3,
        ease: "power2.in",
        onComplete: () => {
          assistantPanel.hidden = true;
        },
      });
    } else {
      assistantPanel.hidden = true;
    }
  };

  const appendMessage = (payload, role, options = {}) => {
    const { text = "", images = [] } = typeof payload === "string" ? { text: payload } : payload;
    const article = document.createElement("article");
    article.className = `assistant-message assistant-message--${role}`;
    if (options.variant) {
      article.classList.add(`assistant-message--${options.variant}`);
    }

    const content = document.createElement("div");
    content.className = "assistant-message__content";

    if (options.typing) {
      const typing = document.createElement("div");
      typing.className = "assistant-typing";
      for (let index = 0; index < 3; index += 1) {
        const dot = document.createElement("span");
        typing.appendChild(dot);
      }
      content.appendChild(typing);
    } else {
      if (text) {
        content.appendChild(createAssistantRichText(text));
      }

      const imageGrid = createAssistantImageGrid(images, state);
      if (imageGrid) {
        content.appendChild(imageGrid);
      }
    }

    article.appendChild(content);
    assistantMessages.appendChild(article);
    assistantMessages.scrollTop = assistantMessages.scrollHeight;

    if (hasGsap && !prefersReducedMotion) {
      gsap.fromTo(article, { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.35, ease: "power3.out" });
    }

    return article;
  };

  const setBusy = (busy) => {
    state.busy = busy;
    assistantForm.classList.toggle("is-busy", busy);
    assistantInput.disabled = busy;

    if (assistantSend) {
      assistantSend.disabled = busy;
      assistantSend.textContent = busy ? "Thinking..." : "Send";
    }
  };

  const checkHealth = async () => {
    if (state.selectedMode === "smart") {
      state.online = false;
      state.usingFallback = true;
      setStatus("hybrid", "Smart Local Mode", "Smart Local mode is active. You will still get portfolio answers, code help, and image prompt guidance.");
      return;
    }

    if (!state.protocolSupported) {
      state.online = false;
      state.usingFallback = true;
      if (state.selectedMode === "gpt") {
        setStatus("hybrid", "GPT Requested", "This page is not running from the local server, so GPT Live cannot connect. I will answer in smart local mode.");
      } else if (state.selectedMode === "gemini") {
        setStatus("hybrid", "Gemini Requested", "This page is not running from the local server, so Gemini cannot connect. I will answer in smart local mode.");
      } else {
        setStatus("hybrid", "Smart Local Mode", "Live AI is unavailable here, but I can still answer, explain code, and guide image ideas.");
      }
      return;
    }

    try {
      const response = await fetch("/api/health", {
        cache: "no-store",
        headers: {
          Accept: "application/json",
        },
      });

      if (!response.ok) {
        throw new Error("Assistant health check failed.");
      }

      const data = await response.json();
      state.model = typeof data.model === "string" ? data.model : "";
      state.hasApiKey = Boolean(data.hasApiKey);
      state.online = Boolean(data.ok && data.hasApiKey);
      state.usingFallback = !state.online;
      state.providers = {
        openai: Boolean(data.providers?.openai?.available),
        gemini: Boolean(data.providers?.gemini?.available),
      };
      const preferredProvider = typeof data.preferredProvider === "string" ? data.preferredProvider : "";
      const envSource = typeof data.envSource === "string" ? data.envSource : "process";
      const envHint = envSource && envSource !== "process" ? ` Loaded from ${envSource}.` : "";
      const bothProvidersReady = state.providers.openai && state.providers.gemini;

      if (state.online) {
        const label = state.model ? `${state.model} Live` : "AI Live";
        if (state.selectedMode === "gpt") {
          setStatus(
            state.providers.openai ? "online" : "hybrid",
            state.providers.openai ? "GPT Live" : "GPT Requested",
            state.providers.openai
              ? `GPT Live mode is active and ready.${envHint}`
              : `OpenAI key is not ready, so GPT mode will fall back when needed.${envHint}`
          );
        } else if (state.selectedMode === "gemini") {
          setStatus(
            state.providers.gemini ? "online" : "hybrid",
            state.providers.gemini ? "Gemini Live" : "Gemini Requested",
            state.providers.gemini
              ? `Gemini mode is active and ready.${envHint}`
              : `Gemini key is not ready, so Gemini mode will fall back when needed.${envHint}`
          );
        } else {
          const autoLabel = bothProvidersReady
            ? "Auto: GPT + Gemini"
            : state.providers.openai
              ? "Auto: GPT First"
              : state.providers.gemini
                ? "Auto: Gemini First"
                : label;
          const autoNote = bothProvidersReady
            ? `Both OpenAI and Gemini are ready. Auto mode will prefer ${preferredProvider === "gemini" ? "Gemini" : "OpenAI"} first and fall back when needed.${envHint}`
            : `Ask anything, request code, or say what image you want to create.${envHint}`;
          setStatus("online", autoLabel, autoNote);
        }
      } else {
        if (state.selectedMode === "gpt") {
          setStatus("hybrid", "GPT Requested", `GPT Live is not ready yet, so I will answer in smart local mode.${envHint}`);
        } else if (state.selectedMode === "gemini") {
          setStatus("hybrid", "Gemini Requested", `Gemini is not ready yet, so I will answer in smart local mode.${envHint}`);
        } else {
          setStatus("hybrid", "Smart Local Mode", `Live AI is not ready yet, so I will answer in local smart mode.${envHint}`);
        }
      }
    } catch (error) {
      state.online = false;
      state.usingFallback = true;
      if (state.selectedMode === "gpt") {
        setStatus("hybrid", "GPT Requested", "GPT Live could not connect, so I will continue with smart local replies and code help.");
      } else if (state.selectedMode === "gemini") {
        setStatus("hybrid", "Gemini Requested", "Gemini could not connect, so I will continue with smart local replies and code help.");
      } else {
        setStatus("hybrid", "Smart Local Mode", "Live AI could not connect, so I will continue with local smart replies, code help, and portfolio answers.");
      }
    }
  };

  const sendPrompt = async (prompt) => {
    if (!state.protocolSupported) {
      throw new Error("Live AI works only when this site is opened from the local server, not from a direct file.");
    }

    const response = await fetch("/api/assistant", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        message: prompt,
        previousResponseId: state.previousResponseId || undefined,
        requestedModel: state.selectedMode === "gpt" && state.model ? state.model : undefined,
        requestedProvider:
          state.selectedMode === "gpt"
            ? "openai"
            : state.selectedMode === "gemini"
              ? "gemini"
              : "auto",
      }),
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(typeof data.error === "string" ? data.error : "The AI request failed.");
    }

    state.previousResponseId = typeof data.responseId === "string" ? data.responseId : state.previousResponseId;
    return data;
  };

  assistantToggle.addEventListener("click", () => {
    if (assistantPanel.hidden) {
      openAssistant();
    } else {
      closeAssistant();
    }
  });

  assistantClose?.addEventListener("click", closeAssistant);
  assistantExpand?.addEventListener("click", () => toggleExpanded());

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !assistantPanel.hidden) {
      if (state.expanded) {
        toggleExpanded(false);
        return;
      }
      closeAssistant();
    }
  });

  assistantModeButtons.forEach((button) => {
    button.addEventListener("click", () => {
      applySelectedMode(button.dataset.assistantMode || "auto");
    });
  });

  assistantSuggestions.forEach((button) => {
    button.addEventListener("click", () => {
      const prompt = button.dataset.suggest || "";
      assistantInput.value = prompt;
      autoResizeInput();
      assistantForm.requestSubmit();
    });
  });

  assistantInput.addEventListener("input", autoResizeInput);
  assistantInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      assistantForm.requestSubmit();
    }
  });

  assistantForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (state.busy) {
      return;
    }

    const prompt = assistantInput.value.trim();
    if (!prompt) {
      return;
    }

    appendMessage({ text: prompt }, "user");
    assistantInput.value = "";
    autoResizeInput();

    const typingMessage = appendMessage({ text: "" }, "bot", { typing: true });
    setBusy(true);
    setStatus(
      "thinking",
      state.selectedMode === "gpt"
        ? "GPT Thinking..."
        : state.selectedMode === "gemini"
          ? "Gemini Thinking..."
          : "Thinking...",
      state.selectedMode === "smart"
        ? "Smart Local mode is preparing the answer now."
        : state.selectedMode === "gemini"
          ? "Gemini mode is preparing the answer now."
        : "Working on the reply, code, or image request now."
    );

    try {
      if (state.selectedMode === "smart") {
        typingMessage.remove();
        appendMessage(
          {
            text: getFallbackAssistantReply(prompt),
          },
          "bot",
          { variant: "fallback" }
        );
        state.online = false;
        state.usingFallback = true;
        setStatus("hybrid", "Smart Local Mode", "Smart Local mode answered your request. Switch to GPT Live or Gemini Live any time.");
      } else {
        const data = await sendPrompt(prompt);
        state.usingFallback = false;
        typingMessage.remove();
        appendMessage(
          {
            text: typeof data.reply === "string" ? data.reply : "I am ready to help.",
            images: Array.isArray(data.images) ? data.images : [],
          },
          "bot"
        );

        const liveProvider = typeof data.provider === "string" ? data.provider : "openai";
        const liveModel = typeof data.model === "string" ? data.model : state.model;
        const label = state.selectedMode === "gpt"
          ? liveProvider === "openai"
            ? "GPT Live"
            : "Gemini Fallback"
          : state.selectedMode === "gemini"
            ? liveProvider === "gemini"
              ? "Gemini Live"
              : "GPT Fallback"
            : liveProvider === "gemini"
              ? "Auto: Gemini Live"
              : (liveModel ? `${liveModel} Live` : "AI Live");
        const note = Array.isArray(data.images) && data.images.length
          ? "Image created successfully. Ask for another variation, edits, or more code."
          : state.selectedMode === "gpt"
            ? liveProvider === "openai"
              ? "GPT Live answered successfully. Ask for code, image generation, or deeper explanations."
              : "OpenAI was unavailable for this request, so Gemini answered successfully instead."
            : state.selectedMode === "gemini"
              ? liveProvider === "gemini"
                ? "Gemini answered successfully. Ask for code, summaries, or another prompt."
                : "Gemini was unavailable for this request, so OpenAI answered successfully instead."
              : "Ask anything, request code, or say what image you want next.";
        setStatus("online", label, note);
      }
    } catch (error) {
      typingMessage.remove();
      state.online = false;
      state.usingFallback = true;
      appendMessage(
        {
          text: getFallbackAssistantReply(prompt, error, state.selectedMode),
        },
        "bot",
        { variant: "fallback" }
      );
      setStatus(
        "hybrid",
        state.selectedMode === "gpt"
          ? "GPT Fallback Active"
          : state.selectedMode === "gemini"
            ? "Gemini Fallback Active"
            : "Smart Local Mode",
        state.selectedMode === "gpt"
          ? "GPT Live failed on this request, so I switched to Smart Local and still answered you."
          : state.selectedMode === "gemini"
            ? "Gemini failed on this request, so I switched to Smart Local and still answered you."
            : "Live AI failed on this request, so I switched to local smart mode and still answered you."
      );
    } finally {
      setBusy(false);
      assistantMessages.scrollTop = assistantMessages.scrollHeight;
      assistantInput.focus();
    }
  });

  window.addEventListener("beforeunload", () => {
    state.objectUrls.forEach((url) => URL.revokeObjectURL(url));
  });

  autoResizeInput();
  syncExpandedState();
  syncModeButtons();
  applySelectedMode(state.selectedMode, { persist: false });
  void checkHealth();
}

function getStoredAssistantMode(storageKey) {
  try {
    const stored = window.localStorage.getItem(storageKey);
    return ["auto", "gpt", "gemini", "smart"].includes(stored) ? stored : "auto";
  } catch (error) {
    return "auto";
  }
}

function createAssistantRichText(text) {
  const fragment = document.createDocumentFragment();
  const codeBlockPattern = /```([\w.+-]+)?\n([\s\S]*?)```/g;
  let cursor = 0;
  let match;

  while ((match = codeBlockPattern.exec(text)) !== null) {
    appendAssistantPlainText(fragment, text.slice(cursor, match.index));
    fragment.appendChild(createAssistantCodeBlock(match[2], match[1]));
    cursor = codeBlockPattern.lastIndex;
  }

  appendAssistantPlainText(fragment, text.slice(cursor));

  if (!fragment.childNodes.length) {
    const paragraph = document.createElement("p");
    paragraph.className = "assistant-paragraph";
    paragraph.textContent = text;
    fragment.appendChild(paragraph);
  }

  return fragment;
}

function appendAssistantPlainText(fragment, text) {
  const normalized = text.trim();
  if (!normalized) {
    return;
  }

  normalized
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean)
    .forEach((block) => {
      const lines = block
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean);

      if (!lines.length) {
        return;
      }

      if (lines.every((line) => /^[-*]\s+/.test(line))) {
        const list = document.createElement("ul");
        list.className = "assistant-list";
        lines.forEach((line) => {
          const item = document.createElement("li");
          appendAssistantInlineContent(item, line.replace(/^[-*]\s+/, ""));
          list.appendChild(item);
        });
        fragment.appendChild(list);
        return;
      }

      if (lines.every((line) => /^\d+\.\s+/.test(line))) {
        const list = document.createElement("ol");
        list.className = "assistant-list assistant-list--ordered";
        lines.forEach((line) => {
          const item = document.createElement("li");
          appendAssistantInlineContent(item, line.replace(/^\d+\.\s+/, ""));
          list.appendChild(item);
        });
        fragment.appendChild(list);
        return;
      }

      const paragraph = document.createElement("p");
      paragraph.className = "assistant-paragraph";
      lines.forEach((line, index) => {
        appendAssistantInlineContent(paragraph, line);
        if (index < lines.length - 1) {
          paragraph.appendChild(document.createElement("br"));
        }
      });
      fragment.appendChild(paragraph);
    });
}

function appendAssistantInlineContent(parent, text) {
  const parts = text.split(/(`[^`]+`)/g).filter(Boolean);

  parts.forEach((part) => {
    if (/^`[^`]+`$/.test(part)) {
      const inlineCode = document.createElement("code");
      inlineCode.className = "assistant-inline-code";
      inlineCode.textContent = part.slice(1, -1);
      parent.appendChild(inlineCode);
      return;
    }

    parent.appendChild(document.createTextNode(part));
  });
}

function createAssistantCodeBlock(codeText, language) {
  const figure = document.createElement("figure");
  figure.className = "assistant-codeblock";

  const label = document.createElement("figcaption");
  label.className = "assistant-codeblock__label";
  label.textContent = language || "code";

  const pre = document.createElement("pre");
  pre.className = "assistant-code";

  const code = document.createElement("code");
  code.textContent = codeText.replace(/\n+$/, "");

  pre.appendChild(code);
  figure.appendChild(label);
  figure.appendChild(pre);
  return figure;
}

function createAssistantImageGrid(images, state) {
  if (!Array.isArray(images) || !images.length) {
    return null;
  }

  const grid = document.createElement("div");
  grid.className = "assistant-image-grid";

  images.forEach((image, index) => {
    if (!image?.base64) {
      return;
    }

    const mimeType = typeof image.mimeType === "string" ? image.mimeType : "image/png";
    const objectUrl = createAssistantObjectUrl(image.base64, mimeType, state);
    const extension = getAssistantImageExtension(mimeType);
    const card = document.createElement("figure");
    card.className = "assistant-image-card";

    const preview = document.createElement("img");
    preview.className = "assistant-image";
    preview.src = objectUrl;
    preview.alt = `Generated artwork ${index + 1}`;
    preview.loading = "lazy";

    const actions = document.createElement("div");
    actions.className = "assistant-image-actions";

    const download = document.createElement("a");
    download.className = "assistant-image-download";
    download.href = objectUrl;
    download.download = `ramana-ai-${Date.now()}-${index + 1}.${extension}`;
    download.textContent = "Download image";

    actions.appendChild(download);
    card.appendChild(preview);
    card.appendChild(actions);
    grid.appendChild(card);
  });

  return grid;
}

function createAssistantObjectUrl(base64, mimeType, state) {
  try {
    const binary = window.atob(base64);
    const bytes = new Uint8Array(binary.length);

    for (let index = 0; index < binary.length; index += 1) {
      bytes[index] = binary.charCodeAt(index);
    }

    const objectUrl = URL.createObjectURL(new Blob([bytes], { type: mimeType }));
    state.objectUrls.push(objectUrl);
    return objectUrl;
  } catch (error) {
    return `data:${mimeType};base64,${base64}`;
  }
}

function getAssistantImageExtension(mimeType) {
  if (mimeType === "image/jpeg") {
    return "jpg";
  }

  if (mimeType === "image/webp") {
    return "webp";
  }

  if (mimeType === "image/svg+xml") {
    return "svg";
  }

  return "png";
}

function getFallbackAssistantReply(prompt, error, mode = "auto") {
  const text = prompt.toLowerCase();
  const intro = mode === "gpt"
    ? "GPT Live is unavailable for this request, so I switched to smart local mode."
    : mode === "gemini"
      ? "Gemini is unavailable for this request, so I switched to smart local mode."
      : "I switched to smart local mode for this request.";

  if (/(image|poster|logo|avatar|banner|illustration|art|wallpaper|portrait)/.test(text)) {
    return [
      intro,
      "",
      "I cannot render the actual image without live AI right now, but I can give you a strong production-ready prompt:",
      "",
      "```text",
      `Create a cinematic futuristic portrait scene of Ramana Margam as a premium backend and AI engineer, glowing multi-color interface panels, holographic code, cloud architecture diagrams, neon cyan, electric blue, gold, coral and violet light accents, ultra-detailed, professional, sharp focus, premium portfolio hero artwork.`,
      "```",
      "",
      "If you want, ask for:",
      "- a linkedin banner prompt",
      "- a profile avatar prompt",
      "- a website hero image prompt",
      "- a dark tech poster prompt",
    ].join("\n");
  }

  if (/(code|coding|api|spring|java|react|node|javascript|typescript|sql|backend|microservice)/.test(text)) {
    return getFallbackCodeReply(prompt);
  }

  if (/(experience|verizon|years|engineer|summary|about)/.test(text)) {
    return [
      intro,
      "",
      "Ramana Margam is a Software Engineer II with nearly 3 years of experience at Verizon. He joined as Engr 1, learned the domain quickly, and grew into Engineer II while contributing across SPACE data collection, OnePipeline, UCS, and Airwave DP work.",
      "",
      "Key highlights:",
      "- Promoted from Engineer I to Engineer II",
      "- Built SSH collector services for SevOne stats collection",
      "- Contributed to SPACE data collection, OnePipeline, and SPOG deliverables",
      "- Increased code coverage from 5% to 90%",
      "- Improved API performance by 25%",
      "- Maintained 99.9% uptime",
      "- Used Microsoft Copilot and GenAI workflows to improve productivity by nearly 150%",
    ].join("\n");
  }

  if (/(ai|copilot|genai|productivity|prompt|anomaly)/.test(text)) {
    return [
      "Ramana uses Microsoft Copilot and Generative AI as engineering accelerators across code exploration, debugging, documentation, prototyping, and anomaly analysis systems.",
      "",
      "AI impact summary:",
      "- Faster code understanding and delivery",
      "- Better debugging and documentation speed",
      "- Support for AI-powered anomaly detection systems",
      "- Discovery work for AI-assisted unit test automation in Airwave DP",
      "- Nearly 150% productivity improvement in assisted workflows",
    ].join("\n");
  }

  if (/(contact|email|phone|linkedin|resume|cv)/.test(text)) {
    return [
      "You can still use local smart mode for Ramana's details:",
      "- Email: ramanamargam.16@gmail.com",
      "- Phone: +91-8686068643",
      "- LinkedIn: https://www.linkedin.com/in/ramana05/",
      "- Resume: use the Open Resume or Download Resume buttons in the hero section",
    ].join("\n");
  }

  if (/(skill|stack|tools|aws|docker|kubernetes|flink|nifi|postgres|cassandra)/.test(text)) {
    return [
      "Ramana's actual stack includes:",
      "- Languages: Java, TypeScript, JavaScript, SQL",
      "- Backend: Spring Boot, Node.js, Express, REST APIs, Microservices, gRPC, JUnit, TDD",
      "- Streaming and data: Kafka, Apache NiFi, Apache Flink, Apache Pulsar",
      "- Frontend: React.js, HTML5, CSS3",
      "- Databases: PostgreSQL, Cassandra, Lucene",
      "- Cloud and DevOps: AWS, Docker, Kubernetes, Helm, Jenkins, GitHub Actions",
      "- Quality and platform tooling: Gherkin, Stored Procedures, New Relic, SonarQube, Fortify, BlackDuck",
      "- AI and automation: Generative AI APIs, Prompt Engineering, Microsoft Copilot",
      "- Domain exposure: SPACE, UCS, Airwave DP, SevOne, OnePipeline, SPOG",
    ].join("\n");
  }

  return [
    intro,
    "",
    "You can ask me about:",
    "- Ramana's experience and summary",
    "- backend, cloud, and AI skills",
    "- code examples in Java, Spring Boot, Node.js, React, SQL, or TypeScript",
    "- resume and contact details",
    "- image prompt ideas for portfolio visuals",
    "",
    error instanceof Error && error.message
      ? `Live AI note: ${error.message}`
      : "Live AI is unavailable for this request right now.",
  ].join("\n");
}

function getFallbackCodeReply(prompt) {
  const text = prompt.toLowerCase();

  if (/(spring|java|rest|controller)/.test(text)) {
    return [
      "I switched to smart local mode and still prepared a clean Spring Boot example for you.",
      "",
      "```java",
      "@RestController",
      '@RequestMapping(\"/api/projects\")',
      "public class ProjectController {",
      "    private final ProjectService projectService;",
      "",
      "    public ProjectController(ProjectService projectService) {",
      "        this.projectService = projectService;",
      "    }",
      "",
      "    @GetMapping",
      "    public List<ProjectDto> getProjects() {",
      "        return projectService.getProjects();",
      "    }",
      "}",
      "```",
      "",
      "```java",
      "@Service",
      "public class ProjectService {",
      "    public List<ProjectDto> getProjects() {",
      "        return List.of(",
      '            new ProjectDto(1L, \"AI Alerting Engine\"),',
      '            new ProjectDto(2L, \"Microservice Migration\")',
      "        );",
      "    }",
      "}",
      "```",
      "",
      "If you want, I can next give repository + entity + JUnit test version too.",
    ].join("\n");
  }

  if (/(react|frontend|component)/.test(text)) {
    return [
      "Here is a clean React example in smart local mode:",
      "",
      "```jsx",
      "import { useEffect, useState } from \"react\";",
      "",
      "export default function SkillsPanel() {",
      "  const [skills, setSkills] = useState([]);",
      "",
      "  useEffect(() => {",
      "    setSkills([\"Java\", \"Spring Boot\", \"Node.js\", \"AWS\", \"Kubernetes\"]);",
      "  }, []);",
      "",
      "  return (",
      "    <section>",
      "      <h2>Core Skills</h2>",
      "      <ul>{skills.map((skill) => <li key={skill}>{skill}</li>)}</ul>",
      "    </section>",
      "  );",
      "}",
      "```",
    ].join("\n");
  }

  if (/(node|express|typescript|javascript)/.test(text)) {
    return [
      "Here is a simple Node.js API example in smart local mode:",
      "",
      "```js",
      "import express from \"express\";",
      "",
      "const app = express();",
      "app.get(\"/api/health\", (_req, res) => {",
      "  res.json({ ok: true, service: \"portfolio-ai\" });",
      "});",
      "",
      "app.listen(3001, () => {",
      "  console.log(\"Server running on http://localhost:3001\");",
      "});",
      "```",
    ].join("\n");
  }

  return [
    "I can still help with code in smart local mode.",
    "",
    "Try asking one of these:",
    "- build a Spring Boot CRUD API",
    "- write a React component",
    "- create a Node.js Express route",
    "- write a SQL query example",
    "- generate a TypeScript utility",
  ].join("\n");
}

function setupOrbitMotion() {
  if (!hasMotionPath) {
    return;
  }

  const nodes = [
    { selector: ".orbit-node-one", path: "#orbitPathOne", start: 0.05, duration: 14 },
    { selector: ".orbit-node-two", path: "#orbitPathTwo", start: 0.2, duration: 17 },
    { selector: ".orbit-node-three", path: "#orbitPathOne", start: 0.42, duration: 15 },
    { selector: ".orbit-node-four", path: "#orbitPathTwo", start: 0.58, duration: 18 },
    { selector: ".orbit-node-five", path: "#orbitPathOne", start: 0.74, duration: 13 },
    { selector: ".orbit-node-six", path: "#orbitPathTwo", start: 0.88, duration: 16 },
  ];

  nodes.forEach(({ selector, path, start, duration }) => {
    gsap.set(selector, { xPercent: -50, yPercent: -50 });
    gsap.to(selector, {
      duration,
      repeat: -1,
      ease: "none",
      motionPath: {
        path,
        align: path,
        alignOrigin: [0.5, 0.5],
        autoRotate: false,
        start,
        end: start + 1,
      },
    });
  });

  gsap.to(".ai-bot__head", {
    boxShadow: "0 20px 40px rgba(0, 0, 0, 0.28), 0 0 30px rgba(109, 240, 255, 0.18)",
    repeat: -1,
    yoyo: true,
    duration: 1.6,
    ease: "sine.inOut",
  });

  gsap.to(".ai-bot__pulse", {
    scale: 1.18,
    opacity: 0.16,
    repeat: -1,
    yoyo: true,
    duration: 2.1,
    ease: "sine.inOut",
  });
}

function setupGsapAnimations() {
  gsap.set(".hero-animate", { autoAlpha: 0, y: 30 });
  gsap.set(".portrait-card", { autoAlpha: 0, y: 48, scale: 0.92 });
  gsap.set(".profile-ribbon", { autoAlpha: 0, y: 24 });

  const heroWords = document.querySelectorAll(".hero-title .split-word");

  const heroTimeline = gsap.timeline({
    defaults: { ease: "power3.out" },
    delay: 1.35,
  });

  heroTimeline
    .to(".hero-animate", {
      autoAlpha: 1,
      y: 0,
      duration: 0.95,
      stagger: 0.12,
    })
    .from(heroWords, {
      yPercent: 120,
      autoAlpha: 0,
      duration: 0.9,
      ease: "power4.out",
      stagger: 0.03,
    }, "-=0.7")
    .to(".portrait-card", {
      autoAlpha: 1,
      y: 0,
      scale: 1,
      duration: 1.15,
    }, "-=0.9")
    .from(".floating-chip", {
      autoAlpha: 0,
      y: 20,
      scale: 0.92,
      duration: 0.72,
      stagger: 0.08,
    }, "-=0.75")
    .from(".hero-stat", {
      autoAlpha: 0,
      y: 18,
      duration: 0.7,
      stagger: 0.08,
    }, "-=0.5")
    .to(".profile-ribbon", {
      autoAlpha: 1,
      y: 0,
      duration: 0.9,
    }, "-=0.45");

  gsap.to(".ambient-one", {
    y: 60,
    x: 20,
    ease: "none",
    scrollTrigger: {
      trigger: "body",
      start: "top top",
      end: "bottom bottom",
      scrub: 1.2,
    },
  });

  gsap.to(".ambient-two", {
    y: -40,
    x: -30,
    ease: "none",
    scrollTrigger: {
      trigger: "body",
      start: "top top",
      end: "bottom bottom",
      scrub: 1.35,
    },
  });

  gsap.to(".ambient-three", {
    y: -55,
    ease: "none",
    scrollTrigger: {
      trigger: "body",
      start: "top top",
      end: "bottom bottom",
      scrub: 1.6,
    },
  });

  gsap.to(".portrait-wrap", {
    yPercent: -6,
    rotate: 1.5,
    ease: "none",
    scrollTrigger: {
      trigger: ".hero",
      start: "top top",
      end: "bottom top",
      scrub: 1.15,
    },
  });

  gsap.utils.toArray(".section-beam").forEach((beam, index) => {
    gsap.to(beam, {
      x: index % 2 === 0 ? 34 : -34,
      y: index % 2 === 0 ? 42 : -42,
      ease: "none",
      scrollTrigger: {
        trigger: beam.parentElement,
        start: "top bottom",
        end: "bottom top",
        scrub: 1.5,
      },
    });
  });

  gsap.utils.toArray(".section-heading .split-target").forEach((target) => {
    const words = target.querySelectorAll(".split-word");

    gsap.from(words, {
      yPercent: 120,
      autoAlpha: 0,
      stagger: 0.02,
      duration: 0.9,
      ease: "power4.out",
      scrollTrigger: {
        trigger: target,
        start: "top 84%",
      },
    });
  });

  gsap.utils.toArray(".reveal-up").forEach((node) => {
    gsap.to(node, {
      autoAlpha: 1,
      y: 0,
      duration: 1,
      ease: "power3.out",
      scrollTrigger: {
        trigger: node,
        start: "top 84%",
      },
    });
  });

  gsap.utils.toArray(".reveal-left").forEach((node) => {
    gsap.to(node, {
      autoAlpha: 1,
      x: 0,
      duration: 1,
      ease: "power3.out",
      scrollTrigger: {
        trigger: node,
        start: "top 84%",
      },
    });
  });

  gsap.utils.toArray(".reveal-right").forEach((node) => {
    gsap.to(node, {
      autoAlpha: 1,
      x: 0,
      duration: 1,
      ease: "power3.out",
      scrollTrigger: {
        trigger: node,
        start: "top 84%",
      },
    });
  });

  gsap.utils.toArray(".stagger-list").forEach((list) => {
    const items = list.children;
    gsap.from(items, {
      x: 22,
      autoAlpha: 0,
      stagger: 0.08,
      duration: 0.75,
      ease: "power3.out",
      scrollTrigger: {
        trigger: list,
        start: "top 86%",
      },
    });
  });

  gsap.utils.toArray(".skill-panel, .project-card, .credential-card, .metric-card, .tools-cloud span").forEach((node) => {
    gsap.from(node, {
      y: 34,
      autoAlpha: 0,
      duration: 0.95,
      ease: "power3.out",
      scrollTrigger: {
        trigger: node,
        start: "top 88%",
      },
    });
  });

  gsap.utils.toArray(".journey-card").forEach((node, index) => {
    gsap.from(node, {
      y: 44,
      autoAlpha: 0,
      rotateX: index % 2 === 0 ? 8 : -8,
      duration: 1,
      ease: "power3.out",
      scrollTrigger: {
        trigger: node,
        start: "top 86%",
      },
    });
  });

  gsap.utils.toArray(".journey-step").forEach((node, index) => {
    gsap.from(node, {
      x: index % 2 === 0 ? -24 : 24,
      autoAlpha: 0,
      duration: 0.8,
      delay: index * 0.04,
      ease: "power3.out",
      scrollTrigger: {
        trigger: node,
        start: "top 92%",
      },
    });
  });

  gsap.from(".review-marquee", {
    y: 24,
    autoAlpha: 0,
    duration: 0.9,
    ease: "power3.out",
    scrollTrigger: {
      trigger: ".review-marquee",
      start: "top 90%",
    },
  });

  gsap.from(".stage-card__chips span", {
    y: 18,
    autoAlpha: 0,
    stagger: 0.05,
    duration: 0.6,
    ease: "power3.out",
    scrollTrigger: {
      trigger: ".stage-section",
      start: "top 76%",
    },
  });

  gsap.to(".profile-ribbon", {
    yPercent: -12,
    ease: "none",
    scrollTrigger: {
      trigger: ".hero",
      start: "top top",
      end: "bottom top",
      scrub: 1,
    },
  });

  gsap.to(".project-card", {
    y: -18,
    stagger: 0.08,
    ease: "none",
    scrollTrigger: {
      trigger: ".achievements-section",
      start: "top 72%",
      end: "bottom 35%",
      scrub: 1.15,
    },
  });

  gsap.from(".profile-ribbon__item", {
    y: 26,
    autoAlpha: 0,
    stagger: 0.08,
    duration: 0.75,
    ease: "power3.out",
    scrollTrigger: {
      trigger: ".profile-ribbon",
      start: "top 86%",
    },
  });

  gsap.to(".experience-card", {
    y: -14,
    stagger: 0.1,
    ease: "none",
    scrollTrigger: {
      trigger: ".experience-section",
      start: "top 72%",
      end: "bottom 32%",
      scrub: 1.1,
    },
  });

  gsap.from(".ai-story", {
    x: -48,
    autoAlpha: 0,
    duration: 1,
    ease: "power3.out",
    scrollTrigger: {
      trigger: "#ai",
      start: "top 76%",
    },
  });

  gsap.from(".ai-visual", {
    x: 56,
    autoAlpha: 0,
    scale: 0.94,
    duration: 1.1,
    ease: "power3.out",
    scrollTrigger: {
      trigger: "#ai",
      start: "top 76%",
    },
  });

  gsap.from(".ai-tags span", {
    y: 20,
    autoAlpha: 0,
    duration: 0.7,
    stagger: 0.06,
    ease: "power3.out",
    scrollTrigger: {
      trigger: ".ai-tags",
      start: "top 88%",
    },
  });

  gsap.to(".ai-core", {
    rotate: 10,
    y: -18,
    ease: "none",
    scrollTrigger: {
      trigger: "#ai",
      start: "top bottom",
      end: "bottom top",
      scrub: 1.3,
    },
  });

  gsap.to(".ai-terminal", {
    y: -12,
    ease: "none",
    scrollTrigger: {
      trigger: "#ai",
      start: "top 80%",
      end: "bottom top",
      scrub: 1,
    },
  });

  gsap.to(".ai-bars", {
    y: -22,
    ease: "none",
    scrollTrigger: {
      trigger: "#ai",
      start: "top 80%",
      end: "bottom top",
      scrub: 1.1,
    },
  });

  ScrollTrigger.create({
    trigger: nav,
    start: "top top",
    end: 99999,
    toggleClass: {
      targets: nav,
      className: "nav-active",
    },
  });
}
