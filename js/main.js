(() => {
  "use strict";

  /* CONFIG: shared timing and collision values. */
  const CONFIG = Object.freeze({
    clickMovementThreshold: 4,
    axisLockComponentRatio: 0.045,
    axisLockNudgeRatio: 0.16,
    axisLockFrames: 14,
    collisionIterations: 4,
    collisionOverlapAllowance: 2,
    collisionRestitution: 0.42,
    collisionSeparationSpeedScale: 0.025,
    floatAngularDamping: 4.1,
    floatMaximumAngularVelocity: 52,
    floatRotationLimit: 24,
    floatRotationReturnStrength: 20,
    gravityAcceleration: 1700,
    gravityAngularDamping: 3.1,
    gravityCollisionRestitution: 0.16,
    gravityContactSettleSpeed: 115,
    gravityDropAngularVelocity: 0.0016,
    gravityEdgeReboundFrames: 3,
    gravityFloorFriction: 14,
    gravityFloorRestitution: 0,
    gravityImpactBounceThreshold: 0.18,
    gravityImpactRestitution: 0.16,
    gravityBridgeSupportFraction: 0.12,
    gravityOrderClearance: 0.1,
    gravityStackSlidingDamping: 30,
    gravitySurfaceSlidingDamping: 22,
    gravityLogoSupportFraction: 0.18,
    gravityPerchMinimumFallSpeed: 0.22,
    gravityPerchCheckFrames: 18,
    gravityPerchCooldownFrames: 72,
    gravityPerchRotationNudge: 0.008,
    gravityPerchVelocityThreshold: 0.12,
    gravityRotationLimit: 45,
    gravityStableFloorAngle: 12,
    gravitySupportTolerance: 2.5,
    gravitySettleSpeed: 38,
    gravitySpinMinimumImpulse: 85,
    gravitySupportNormal: 0.94,
    gravitySurfaceFriction: 0.72,
    gravityUnsupportedFallSpeed: 16,
    gravityWallFriction: 4.5,
    gravityWallRestitution: 0,
    gestureVelocityWindow: 120,
    initialPlacementAttempts: 24,
    lineScrollDistance: 16,
    lineScrollMode: 1,
    maximumFrameDelta: 0.05,
    matterMaximumSpeedScale: 3,
    matterGravityStrength: 2.15,
    matterMinimumSpeedScale: 0.72,
    matterRestitution: 1,
    matterStepMilliseconds: 1000 / 120,
    matterWallEscapeDistance: 4,
    matterWallMinimumNormal: 0.3,
    matterWallThickness: 120,
    minimumAngle: Math.PI / 6,
    minimumSpeedScale: 0.5,
    minimumTravelDistance: 100,
    mobileThrowMaximumSpeed: 1100,
    mobileThrowRecoveryDuration: 3400,
    mobileThrowSpeedScale: 1.15,
    navigationTiltRange: 24,
    navigationTiltSmoothing: 0.18,
    navigationPreviewDuration: 320,
    pageScrollMode: 2,
    alexSpeed: 190,
    cornerHoldProgress: 0.78,
    cornerReleaseProgress: 0.93,
    cornerReleaseRadius: 0.25,
    cornerSettleProgress: 0.985,
    cornerSettleRadius: 0.04,
    glassExpansionDuration: 800,
    glassExpansionEasing: "cubic-bezier(0.45, 0, 0.25, 1)",
    impactMomentumRatio: 0.45,
    impactRecoveryDuration: 1500,
    impactSpeedScale: 0.5,
    minimumMomentumSpeed: 40,
    momentumDamping: 0.75,
    floatingMomentumDamping: 0.52,
    floatingDragImpactMinimumSpeed: 12,
    floatingDragImpactSpeedScale: 0.22,
    floatingRestSpeed: 6,
    floatingWallRestitution: 0.78,
    dragImpactAngleScale: 0.055,
    dragRotationScale: 0.12,
    minimumThrowSpinScale: 0.018,
    schenkSpeed: 160,
    startupThrowSpeed: 820,
    rotationImpactScale: 0.42,
    logoCollisionSpinScale: 0.62,
    minimumImpactSpinScale: 0.08,
    rotationThrowScale: 0.16,
    wallRotationMinimumSpin: 7,
    wallRotationImpactScale: 0.2,
    fullSpeedTravelDistance: 400,
    throwMaximumSpeed: 1050,
    throwRecoveryDuration: 2800,
    throwSpeedScale: 1.25,
    transformPrecision: 2,
  });

  /* constants for selectors, class names, and CSS custom properties. */
  const SELECTORS = {
    glassBack: ".glass-back",
    header: ".site-header",
    image: "img",
    glassExpansion: ".glass-expansion",
    logo: ".bouncing-logo",
    menuControl: ".menu-control",
    navigation: ".site-navigation",
    navigationButton: ".site-navigation .navigation-button",
    contentSection: "[data-content-section]",
    caseStudy: "[data-case-study]",
    caseStudyBack: ".reader-back",
    caseStudyCard: "[data-idea-card]",
    caseStudyNext: ".reader-next",
    caseStudyReader: ".case-study-reader",
    contactForm: ".contact-form",
    readerTransition: ".reader-transition",
    siteMenu: ".site-menu",
    workPage: ".work-page",
    workProject: ".work-project",
    workStudy: ".work-study",
  };
  const CLASSES = {
    active: "is-active",
    dragging: "is-dragging",
    moving: "is-moving",
    preview: "is-preview",
    expanded: "is-expanded",
    closing: "is-closing",
    resizeReset: "is-resize-reset",
    visible: "is-visible",
  };
  const ZOOM_SHORTCUT_KEYS = Object.freeze(["+", "=", "-", "_", "0"]);
  const TOKENS = {
    expansionShadowEnd: "--glass-expansion-shadow-end",
    expansionShadowStart: "--glass-expansion-shadow-start",
    inset: "--window-inset",
  };
  const root = document.documentElement;
  const logoElements = Array.from(document.querySelectorAll(SELECTORS.logo));
  const siteHeader = document.querySelector(SELECTORS.header);
  const menuControl = document.querySelector(SELECTORS.menuControl);
  const siteMenu = document.querySelector(SELECTORS.siteMenu);
  const homepageMain = document.querySelector("main");
  const contentSections = Array.from(document.querySelectorAll(SELECTORS.contentSection));
  const page = {
    sections: ["", ...contentSections.map((section) => section.id)],
    stops: [],
    boundary: 0,
    playgroundHeight: 0,
    move: null,
    touch: null,
    wheel: null,
    y: 0, velocity: 0, height: 0, stage: null, track: null, suppressClickUntil: 0,
  };
  const siteMenuLinks = Array.from(siteMenu?.querySelectorAll("[data-section-link]") ?? []);
  const caseStudyReader = document.querySelector(SELECTORS.caseStudyReader);
  const caseStudies = Array.from(document.querySelectorAll(SELECTORS.caseStudy));
  const caseStudyCards = Array.from(document.querySelectorAll(SELECTORS.caseStudyCard));
  const caseStudyBack = document.querySelector(SELECTORS.caseStudyBack);
  const caseStudyNext = document.querySelector(SELECTORS.caseStudyNext);
  const readerTransition = document.querySelector(SELECTORS.readerTransition);
  const contactForm = document.querySelector(SELECTORS.contactForm);
  const navigationButtons = Array.from(document.querySelectorAll(SELECTORS.navigationButton));
  const siteNavigation = document.querySelector(SELECTORS.navigation);
  const glassExpansion = document.querySelector(SELECTORS.glassExpansion);
  const glassBack = document.querySelector(SELECTORS.glassBack);
  const workPage = document.querySelector(SELECTORS.workPage);
  const workProjectButtons = Array.from(document.querySelectorAll(SELECTORS.workProject));
  const workStudies = Array.from(document.querySelectorAll(SELECTORS.workStudy));
  const reducedMotionQuery = window.matchMedia
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : { matches: false };
  const state = {
    activePage: "",
    activeContentSection: "",
    readerPositions: {},
    readerBusy: false,
    readerPending: null,
    readerHistoryDepth: 0,
    readerIdea: "",
    readerReturnIndex: 0,
    readerReturnFocus: null,
    readerOriginRect: null,
    dragHasMoved: false,
    dragAngle: 0,
    dragGrabOffsetX: 0,
    dragGrabOffsetY: 0,
    dragMovementX: 0,
    dragMovementY: 0,
    dragOffsetX: 0,
    dragOffsetY: 0,
    dragPointerId: null,
    dragPointerType: "",
    dragSamples: [],
    dragStartX: 0,
    dragStartY: 0,
    dragVelocityX: 0,
    dragVelocityY: 0,
    draggedLogo: null,
    expansionAnimation: null,
    expandedButton: null,
    frame: null,
    gravityEnabled: false,
    headerObstacles: [],
    ideasFloor: 0,
    initialized: false,
    isGlassOpening: false,
    lastTimestamp: 0,
    logosSettledBehindGlass: false,
    matterAccumulator: 0,
    matterBodies: new Map(),
    matterDragConstraint: null,
    matterEngine: null,
    matterWalls: [],
    navigationTiltButton: null,
    navigationTiltOriginX: null,
    navigationTiltOriginY: null,
    navigationTiltX: 0,
    navigationTiltY: 0,
    navigationOrientationPermission: "unknown",
    navigationExpandedButton: null,
    navigationPreviewCloseTimer: null,
    navigationCompactLayout: null,
    needsMeasure: true,
    previewButton: null,
    portalRetiredForContainment: false,
    scrollContainmentDirty: true,
    scrollContainmentProgress: 0,
    startupThrowPrepared: false,
    startupThrowSource: "",
  };
  const logos = logoElements.map((element) => ({
    angle: 0,
    angularVelocity: 0,
    baseHeight: 0,
    baseWidth: 0,
    axisLockHorizontalFrames: 0,
    axisLockVerticalFrames: 0,
    axisNudgeSign: element.dataset.logo === "alex" ? 1 : -1,
    collisionGrid: null,
    collisionMask: null,
    collisionRegions: null,
    overhang: null,
    element,
    edgeCache: null,
    gravityEdgeReboundFrames: 0,
    gravityPerchCheckFrames: 0,
    gravityPerchCooldownFrames: 0,
    gravityPerchResolved: false,
    gravitySupported: false,
    gravityThrowActive: false,
    height: 0,
    headingX: 1,
    headingY: 0,
    maximumX: 0,
    maximumY: 0,
    physicsCenterOffsetX: 0,
    physicsCenterOffsetY: 0,
    portalElement: null,
    scale: 1,
    lastStablePose: null,
    speed: 0,
    throwDuration: 0,
    throwRecoveryDuration: 0,
    throwSpeed: 0,
    velocityX: 0,
    velocityY: 0,
    width: 0,
    x: 0,
    y: 0,
  }));

  // Returns whether the visitor has asked for reduced motion.
  function prefersReducedMotion() {
    return reducedMotionQuery.matches;
  }

  // A plain reload always begins on the landing canvas; fragment links retain their destination.
  function restoreLandingScrollPosition() {
    if (window.location.hash) {
      return;
    }
    window.scrollTo(0, 0);
  }

  // Prevents focus created by a touch tap from acting like a persistent hover state.
  function supportsNavigationHover() {
    return Boolean(window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches);
  }

  // Fits every label inside its button after layout or font metrics change.
  function fitNavigationLabels() {
    let fittedFontSize = Number.POSITIVE_INFINITY;
    const labelWeightOverrides = navigationButtons.map((button) => {
      const label = button.querySelector(".navigation-button-label");

      if (!label) {
        return null;
      }
      label.style.setProperty("font-weight", "800");
      return label;
    });
    const measurements = navigationButtons.map((button) => {
      const label = button.querySelector(".navigation-button-label");

      if (!label) {
        return null;
      }
      button.style.removeProperty("--navigation-fitted-font-size");
      const styles = getComputedStyle(button);
      const labelStyles = getComputedStyle(label);
      const padding = Number.parseFloat(styles.paddingLeft) + Number.parseFloat(styles.paddingRight);
      const outline = Number.parseFloat(
        styles.getPropertyValue("--nav-button-outline-width"),
      ) || 0;
      const availableWidth = button.clientWidth - padding - (outline * 2) - 8;
      const labelWidth = label.scrollWidth;
      const fontSize = Number.parseFloat(labelStyles.fontSize);

      if (availableWidth > 0 && Number.isFinite(fontSize)) {
        fittedFontSize = Math.min(
          fittedFontSize,
          fontSize,
          fontSize * (availableWidth / labelWidth),
        );
      }
      return { button, fontSize };
    });

    labelWeightOverrides.forEach((label) => label?.style.removeProperty("font-weight"));

    if (!Number.isFinite(fittedFontSize)) {
      return;
    }
    measurements.forEach((measurement) => {
      if (measurement && Number.isFinite(measurement.fontSize)) {
        measurement.button.style.setProperty(
          "--navigation-fitted-font-size",
          fittedFontSize + "px",
        );
      }
    });
  }

  // Reads the edge inset from the shared stylesheet.
  function getInset() {
    const inset = Number.parseFloat(getComputedStyle(root).getPropertyValue(TOKENS.inset));
    return Number.isFinite(inset) ? inset : 0;
  }

  // Reads one computed glass-shadow token from the shared stylesheet.
  function getGlassShadow(token) {
    return getComputedStyle(root).getPropertyValue(token).trim();
  }

  // Returns the fixed-position viewport dimensions.
  function getViewport() {
    const visualViewport = window.visualViewport;

    return {
      height: visualViewport ? visualViewport.height : document.documentElement.clientHeight,
      width: visualViewport ? visualViewport.width : document.documentElement.clientWidth,
    };
  }

  // A document-length track owns scroll position; the visible pages share a
  // clipped viewport. Content geometry never feeds back into scroll destinations.
  function buildPageStack() {
    page.stage = document.createElement("div");
    page.stage.className = "page-stack";
    page.track = document.createElement("div");
    page.track.className = "page-track";
    page.track.setAttribute("aria-hidden", "true");
    homepageMain.append(page.stage, page.track);
    contentSections.forEach((section, i) => {
      section.style.zIndex = String(i + 1);
      page.stage.append(section);
    });
    const arena = document.createElement("div");
    arena.className = "social-arena";
    arena.append(document.querySelector(".contact-socials"), document.querySelector(".site-footer"));
    document.getElementById("contact").append(arena);
    document.documentElement.classList.add("has-page-stack");
  }

  function measurePage() {
    if (!page.stage) return;
    const oldStops = page.stops;
    const oldIndex = nearestStop();
    const aligned = !oldStops.length || Math.abs(page.y - oldStops[oldIndex]) < 1;
    const oldLow = Math.max(0, oldStops.findLastIndex(stop => stop <= page.y));
    const fraction = oldStops.length ? (page.y - oldStops[oldLow]) /
      Math.max(1, (oldStops[oldLow + 1] ?? oldStops[oldLow]) - oldStops[oldLow]) : 0;
    page.boundary = Number.parseFloat(getComputedStyle(root).scrollPaddingTop);
    page.playgroundHeight = Math.max(1, page.boundary - siteHeader.getBoundingClientRect().height);
    const hero = document.querySelector(".homepage-canvas").getBoundingClientRect().height;
    page.height = Math.max(120, root.clientHeight - page.boundary);
    const first = Math.max(1, Math.ceil(hero - page.boundary));
    const stride = Math.round(clamp(page.height, 320, 600));
    page.stops = [0, ...contentSections.map((_, i) => first + i * stride)];
    page.stage.style.top = page.boundary + "px";
    page.stage.style.height = page.height + "px";
    page.track.style.height = Math.max(0, page.stops.at(-1) + root.clientHeight - hero) + "px";
    if (aligned && !page.move && !page.touch) {
      page.y = page.stops[oldIndex];
    } else if (oldStops.length && oldStops.some((v, i) => v !== page.stops[i])) {
      page.y = page.stops[oldLow] + fraction * ((page.stops[oldLow + 1] ?? page.stops[oldLow]) - page.stops[oldLow]);
      // Rebase a held gesture, never replay its pre-resize pointer displacement.
      if (page.touch?.dragging) { page.touch.from = page.y; page.touch.x = page.touch.lastX; page.touch.y = page.touch.lastY; }
      if (page.wheel) { page.wheel.from = page.y; page.wheel.total = 0; }
      if (page.gestureBounds) page.gestureBounds = page.gestureBounds.map(value => page.stops[Math.max(0, oldStops.indexOf(value))]);
      if (page.move?.tracking) page.move.target = page.y;
    }
    window.scrollTo(0, clamp(page.y, 0, page.stops.at(-1)));
    state.scrollContainmentDirty = true;
    paintPageStack();
    syncActiveContentSection();
  }

  function nearestStop(y = page.y) {
    return page.stops.reduce((best, stop, i) =>
      Math.abs(stop - y) < Math.abs(page.stops[best] - y) ? i : best, 0);
  }

  function paintPageStack() {
    if (!page.stage) return;
    const y = page.gestureBounds ? clamp(page.y, ...page.gestureBounds) : page.y;
    const extra = page.y - y;
    const active = nearestStop();
    const low = Math.max(0, page.stops.findLastIndex(stop => stop <= y + 0.01));
    contentSections.forEach((section, i) => {
      const index = i + 1;
      const start = page.stops[index - 1];
      const end = page.stops[index];
      const progress = clamp((y - start) / (end - start), 0, 1);
      const horizontal = index === 2 || index === 3;
      let remaining = index === 1 ? Math.max(0, end - y)
        : (1 - progress) * (horizontal ? root.clientWidth : page.height);
      const lift = prefersReducedMotion() ? 0 : Math.max(Math.sin(progress * Math.PI), Math.min(0.3, Math.abs(extra) / 75));
      const visible = index >= Math.max(1, low) && (index === 1 ? y > 0 : progress > 0);
      section.style.visibility = visible ? "visible" : "hidden";
      const tilt = index >= 4 ? ` perspective(1800px) rotateX(${-0.75 * lift}deg)` : '';
      section.style.transform = `translate3d(${horizontal ? remaining : 0}px, ${horizontal ? 0 : remaining}px, 0)${tilt}`;
      section.style.setProperty("--page-lift", lift.toFixed(4));
      const heldOrigin = page.touch?.dragging && page.touch.index === index;
      section.inert = index !== active && !heldOrigin;
      section.setAttribute("aria-hidden", String(index !== active));
    });
    // Only a fresh outward gesture at an endpoint may pull the entire stack.
    const elastic = y > page.stops.at(-1) ? -(y - page.stops.at(-1)) : 0;
    page.stage.style.transform = `translate3d(0, ${elastic}px, 0)`;
    const activeName = page.sections[active] || "home";
    if (page.stage.dataset.active !== activeName) page.stage.dataset.active = activeName;
  }

  function paintPageMove(now) {
    const move = page.move;
    const dt = Math.min(0.04, Math.max(0, (now - move.last) / 1000));
    move.last = now;
    const target = move.tracking ? move.target : page.stops[move.index];
    // Analytic critically damped spring: preserves velocity on interruption and
    // remains stable across different frame rates. One writer controls all motion.
    const omega = move.tracking ? 24 : 13;
    const difference = page.y - target;
    const c = page.velocity + omega * difference;
    const decay = Math.exp(-omega * dt);
    page.y = target + (difference + c * dt) * decay;
    page.velocity = (page.velocity - omega * c * dt) * decay;
    if (!move.tracking && Math.abs(page.y - target) < 0.08 && Math.abs(page.velocity) < 0.8) {
      page.y = target;
      page.velocity = 0;
      page.move = null;
      page.gestureBounds = null;
    }
    window.scrollTo(0, clamp(page.y, 0, page.stops.at(-1)));
    state.scrollContainmentDirty = true;
    paintPageStack();
    syncActiveContentSection();
  }

  function resetPageGesture() {
    clearTimeout(page.wheel?.timer);
    page.wheel = null;
    page.touch = null;
  }

  function goToSection(index, instant = false) {
    if (!Number.isFinite(page.stops[index])) return;
    resetPageGesture();
    page.gestureBounds = null;
    setActiveContentSection(page.sections[index]);
    if (instant || prefersReducedMotion()) {
      page.move = null;
      page.velocity = 0;
      page.y = page.stops[index];
      window.scrollTo(0, page.y);
      state.scrollContainmentDirty = true;
      paintPageStack();
      return;
    }
    page.move = { index, last: performance.now(), tracking: false };
    start();
  }

  function stepPage(direction) {
    const index = page.move && !page.move.tracking ? page.move.index : nearestStop();
    goToSection(clamp(index + direction, 0, page.stops.length - 1));
  }

  function handleSiteMenuClick(event) {
    const id = event.currentTarget.dataset.sectionLink;
    event.preventDefault();
    closeMobileMenu();
    if (window.location.hash !== "#" + id) history.pushState(null, "", "#" + id);
    goToSection(page.sections.indexOf(id));
  }

  function atPageEdge(direction) {
    return (!page.move || !page.move.tracking) && Math.abs(page.velocity) < 20
      && (direction < 0 ? page.y <= 1 : page.y >= page.stops.at(-1) - 1);
  }

  function allowNativeScroll(target, touch = false) {
    if (state.readerIdea) return true;
    const field = target.closest?.("textarea, input, select, [contenteditable]");
    return field && ((touch && field === document.activeElement) || field.scrollHeight > field.clientHeight);
  }

  function trackGesture(gesture, displacement) {
    const index = gesture.index;
    const first = gesture.horizontal ? 1 : 0;
    const last = gesture.horizontal ? 3 : page.stops.length - 1;
    const lowerIndex = Math.max(first, index - 1);
    const upperIndex = Math.min(last, index + 1);
    const lower = page.stops[lowerIndex];
    const upper = page.stops[upperIndex];
    page.gestureBounds = [lower, upper];
    const desired = gesture.from + displacement;
    const bounded = clamp(desired, lower, upper);
    // A small, asymptotic elastic allowance; it can never reveal a second page.
    const excess = desired - bounded;
    const endpoint = (excess > 0 && upper === page.stops.at(-1)) || (excess < 0 && lower === 0);
    gesture.target = bounded + (endpoint ? 0 : Math.sign(excess) * 22 * (1 - Math.exp(-Math.abs(excess) / 160)));
    gesture.destination = clamp(nearestStop(bounded), lowerIndex, upperIndex);
    page.move = { tracking: true, target: gesture.target, index: gesture.destination, last: page.move?.last ?? performance.now() };
    if (prefersReducedMotion()) {
      page.y = bounded;
      window.scrollTo(0, page.y);
      paintPageStack();
    } else start();
  }

  function settleGesture(gesture) {
    if (!gesture) return;
    page.move = { index: gesture.destination ?? nearestStop(), tracking: false, last: page.move?.last ?? performance.now() };
    if (prefersReducedMotion()) goToSection(page.move.index, true);
    else start();
    paintPageStack();
  }

  // WheelEvent has no cross-browser gesture ID. Separate a fresh push from
  // momentum using its pause, direction, axis and rise after a decaying tail.
  // A sequence keeps its bounds; an animation never owns or locks input.
  function handleHomepageWheel(event) {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || allowNativeScroll(event.target)
      || page.touch?.dragging) return;
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? page.height : 1;
    const x = event.deltaX * unit, y = event.deltaY * unit;
    const horizontal = Math.abs(x) > Math.abs(y);
    const delta = horizontal ? x : y;
    const amount = Math.abs(delta);
    if (amount < 0.01) return;
    const time = performance.now();
    let wheel = page.wheel;
    const gap = wheel ? time - wheel.time : Infinity;
    const direction = Math.sign(delta);
    const axisChanged = wheel && horizontal !== wheel.horizontal
      && amount > 6 && Math.min(Math.abs(x), Math.abs(y)) < amount * 0.5;
    let reversed = false;
    if (wheel && !axisChanged && direction !== wheel.direction && gap < 180) {
      wheel.reverse += amount;
      reversed = wheel.reverse >= 4;
      if (!reversed) { event.preventDefault(); return; }
    }
    // A large, isolated wheel notch is a fresh instruction. A decreasing
    // trackpad tail is not, even if frame delivery briefly slows down.
    const notch = wheel && gap >= 85 && amount >= 48 && amount >= wheel.amount * 0.9;
    const quiet = !wheel || gap >= 180 || (wheel.ended && amount >= Math.max(2, wheel.amount * 0.9));
    const rise = wheel && wheel.falling >= 2 && amount >= Math.max(8, wheel.peak * 0.12)
      && amount >= wheel.low * 1.8 && amount - wheel.low >= 3;
    const fresh = quiet || axisChanged || reversed || notch || rise;
    if (fresh) {
      clearTimeout(wheel?.timer);
      const previous = wheel;
      // Carry the visible page position, not latent elastic pressure, into a
      // new gesture. The lift/shadow provides the rebound without hiding travel.
      if (page.gestureBounds) page.y = clamp(page.y, ...page.gestureBounds);
      // Honor an already committed destination when another intentional push
      // arrives during its settling animation. No animation-completion wait.
      const pending = page.move
        ? (page.move.tracking ? previous?.destination : page.move.index)
        : undefined;
      const index = Number.isInteger(pending) ? pending : nearestStop();
      if (horizontal && !(index >= 1 && index <= 3)) return;
      const continuing = Number.isInteger(pending)
        && Math.sign(page.stops[index] - page.y) === direction
        && (!previous || direction === previous.direction);
      wheel = {
        index, from: continuing ? page.stops[index] : page.y, total: 0, direction, horizontal,
        peak: amount, low: amount, falling: 0, reverse: 0, ended: false,
        edgeNative: !horizontal && atPageEdge(direction),
      };
      page.wheel = wheel;
    }
    if (!wheel) return;
    // Lock the axis within a diagonal gesture, rather than changing the signed
    // displacement every time its smaller component momentarily gets larger.
    const movement = wheel.horizontal ? x : y;
    if (Math.sign(movement) !== wheel.direction || Math.abs(movement) < 0.01) {
      event.preventDefault();
      return;
    }
    if (amount < wheel.amount * 0.92) wheel.falling++;
    else if (amount > wheel.amount * 1.15) wheel.falling = 0;
    wheel.peak = Math.max(wheel.peak, amount);
    wheel.low = wheel.falling ? Math.min(wheel.low, amount) : amount;
    wheel.amount = amount;
    wheel.time = time;
    wheel.reverse = 0;
    wheel.ended = false;
    if (wheel.edgeNative) { page.move = null; page.velocity = 0; return; }
    event.preventDefault();
    wheel.total += movement * 3;
    trackGesture(wheel, wheel.total);
    // Discard pressure beyond the elastic allowance. A reversal must never
    // have to unwind thousands of invisible pixels from an earlier swipe.
    const [lower, upper] = page.gestureBounds;
    wheel.total = clamp(wheel.total, lower - wheel.from - 80, upper - wheel.from + 80);
    clearTimeout(wheel.timer);
    wheel.timer = setTimeout(() => {
      if (page.wheel !== wheel) return;
      wheel.ended = true;
      settleGesture(wheel);
    }, 110);
  }

  function handleHomepageTouchStart(event) {
    if (event.touches.length !== 1 || allowNativeScroll(event.target, true)
      || event.target.closest?.(".bouncing-logo, .contact-socials, button, input, textarea")) {
      cancelPageTouch();
      return;
    }
    const finger = event.touches[0];
    const resumeIndex = page.move?.index ?? null;
    const allowTopPull = atPageEdge(-1), allowBottomPull = atPageEdge(1);
    resetPageGesture();
    // Touching a moving page grabs its current position. A tap/cancellation
    // resumes settling, so clearing a wheel timer cannot strand tracking mode.
    page.move = null;
    page.velocity = 0;
    if (page.gestureBounds) page.y = clamp(page.y, ...page.gestureBounds);
    page.touch = { x: finger.clientX, y: finger.clientY, lastX: finger.clientX, lastY: finger.clientY,
      id: finger.identifier, index: nearestStop(), from: page.y, dragging: false,
      resumeIndex, allowTopPull, allowBottomPull };
    paintPageStack();
  }

  function handleHomepageTouchMove(event) {
    const touch = page.touch;
    const finger = event.touches[0];
    if (!touch || !finger || finger.identifier !== touch.id) return;
    if (event.touches.length !== 1) { cancelPageTouch(); return; }
    const dy = touch.y - finger.clientY;
    const dx = touch.x - finger.clientX;
    touch.lastX = finger.clientX; touch.lastY = finger.clientY;
    if (!touch.dragging) {
      if (Math.hypot(dx, dy) < 6) return;
      touch.horizontal = Math.abs(dx) > Math.abs(dy) * 1.2;
      if (touch.horizontal && !(touch.index >= 1 && touch.index <= 3)) { page.touch = null; return; }
      if (!touch.horizontal && (dy < 0 ? touch.allowTopPull : touch.allowBottomPull)) {
        page.touch = null; page.move = null; page.velocity = 0; return;
      }
      touch.dragging = true;
      page.suppressClickUntil = performance.now() + 800;
    }
    if (event.cancelable) event.preventDefault();
    const distance = touch.horizontal ? dx * clamp(page.height, 320, 600) / root.clientWidth : dy;
    trackGesture(touch, distance);
  }

  function handleHomepageTouchEnd(event) {
    const touch = page.touch;
    if (!touch || !Array.from(event.changedTouches).some(f => f.identifier === touch.id)) return;
    page.touch = null;
    if (!touch.dragging) {
      if (touch.resumeIndex !== null) goToSection(touch.resumeIndex);
      return;
    }
    page.suppressClickUntil = performance.now() + 350;
    settleGesture(touch);
  }

  function cancelPageTouch() {
    const touch = page.touch;
    page.touch = null;
    if (touch?.dragging) settleGesture(touch);
    else if (touch?.resumeIndex != null) goToSection(touch.resumeIndex);
  }

  function releasePageInput() {
    const gesture = page.touch?.dragging ? page.touch : page.wheel;
    const resumeIndex = page.touch?.resumeIndex;
    resetPageGesture();
    if (page.move?.tracking) settleGesture(gesture || { destination: nearestStop() });
    else if (resumeIndex != null && !page.move) goToSection(resumeIndex);
    paintPageStack();
  }

  function setActiveContentSection(sectionId = "") {
    sectionId = document.getElementById(sectionId)?.dataset.menuSection || sectionId;
    if (state.activeContentSection === sectionId) {
      return;
    }
    state.activeContentSection = sectionId;
    siteMenuLinks.forEach((link) => {
      const isCurrent = link.dataset.sectionLink === sectionId;

      link.classList.toggle("is-current", isCurrent);
      if (isCurrent) {
        link.setAttribute("aria-current", "location");
      } else {
        link.removeAttribute("aria-current");
      }
    });
    // A weight change alters the exact live glyph geometry used by logo collisions. Refresh once
    // at the state boundary, never as part of the logo animation loop.
    refreshHeaderObstacles();
  }

  // The page with the larger revealed area owns the menu highlight.
  function syncActiveContentSection() {
    if (state.readerIdea || (page.move && !page.move.tracking)) return;
    setActiveContentSection(page.sections[nearestStop()]);
  }

  function getReaderIdeaFromHash() {
    const prefix = "#case-study=";

    if (!window.location.hash.startsWith(prefix)) {
      return "";
    }
    const ideaId = decodeURIComponent(window.location.hash.slice(prefix.length));

    return caseStudies.some((study) => study.dataset.caseStudy === ideaId) ? ideaId : "";
  }

  function setReaderIdea(ideaId) {
    const selectedStudy = caseStudies.find((study) => study.dataset.caseStudy === ideaId);

    if (!selectedStudy) {
      return false;
    }
    caseStudies.forEach((study) => {
      const isSelected = study === selectedStudy;

      study.hidden = !isSelected;
      study.setAttribute("aria-hidden", String(!isSelected));
    });
    state.readerIdea = ideaId;
    const index = caseStudies.indexOf(selectedStudy);
    caseStudyBack?.setAttribute("aria-label", index === 0 ? "Back to portfolio" : "Previous idea");
    caseStudyNext?.setAttribute("aria-label", index === caseStudies.length - 1 ? "Continue to About" : "Next idea");
    return true;
  }

  function setReaderTransitionRect(rect) {
    if (!readerTransition || !rect) {
      return;
    }
    readerTransition.style.left = rect.left + "px";
    readerTransition.style.top = rect.top + "px";
    readerTransition.style.width = rect.width + "px";
    readerTransition.style.height = rect.height + "px";
  }

  function readerSnapshot(study, scroll) {
    const sheet = document.createElement("div");
    sheet.className = "reader-sheet";
    sheet.setAttribute("aria-hidden", "true");
    sheet.inert = true;
    const copy = study.cloneNode(true);
    copy.hidden = false;
    copy.removeAttribute("id");
    copy.querySelectorAll("[id]").forEach(el => el.removeAttribute("id"));
    copy.style.transform = `translateY(${-scroll}px)`;
    sheet.append(copy);
    caseStudyReader.append(sheet);
    return sheet;
  }

  function rememberReaderHistory(ideaId, pushHistory, fromHistory) {
    if (pushHistory) {
      history.pushState({ caseStudy: ideaId }, "", "#case-study=" + encodeURIComponent(ideaId));
      state.readerHistoryDepth++;
    } else if (fromHistory) state.readerHistoryDepth = Math.max(0, state.readerHistoryDepth - 1);
  }

  async function switchReaderStudy(ideaId) {
    const previous = caseStudies.find(study => study.dataset.caseStudy === state.readerIdea);
    const selected = caseStudies.find(study => study.dataset.caseStudy === ideaId);
    if (!previous || !selected || previous === selected || state.readerBusy) return false;
    state.readerBusy = true;
    state.readerPositions[state.readerIdea] = caseStudyReader.scrollTop;
    const nextScroll = state.readerPositions[ideaId] || 0;
    const forward = caseStudies.indexOf(selected) > caseStudies.indexOf(previous);
    if (!prefersReducedMotion()) {
      const under = readerSnapshot(forward ? previous : selected, forward ? caseStudyReader.scrollTop : nextScroll);
      const over = readerSnapshot(forward ? selected : previous, forward ? nextScroll : caseStudyReader.scrollTop);
      const animation = over.animate([
        { transform: forward ? 'translateX(100%)' : 'translateX(0)', boxShadow: '-10px 0 28px #00000000' },
        { boxShadow: '-14px 0 35px #00000020', offset: .45 },
        { transform: forward ? 'translateX(0)' : 'translateX(100%)', boxShadow: '-10px 0 28px #00000000' }
      ], { duration: 620, easing: 'cubic-bezier(.22,.75,.18,1)', fill: 'forwards' });
      await animation.finished.catch(() => {});
      setReaderIdea(ideaId);
      caseStudyReader.scrollTop = nextScroll;
      under.remove(); over.remove();
    } else { setReaderIdea(ideaId); caseStudyReader.scrollTop = nextScroll; }
    state.readerBusy = false;
    return true;
  }

  function readerClip(rect) {
    return `inset(${Math.max(0, rect.top)}px ${Math.max(0, innerWidth - rect.right)}px ${Math.max(0, innerHeight - rect.bottom)}px ${Math.max(0, rect.left)}px round 18px)`;
  }

  function flushReaderRequest() {
    const pending = state.readerPending;
    state.readerPending = null;
    pending?.();
  }

  async function showCaseStudy(ideaId, { pushHistory = false, fromHistory = false, origin = null } = {}) {
    if (!caseStudies.some(s => s.dataset.caseStudy === ideaId)) return;
    if (state.readerBusy) {
      state.readerPending = () => showCaseStudy(ideaId, { pushHistory, fromHistory, origin });
      return;
    }
    if (!caseStudyReader.hidden) {
      if (await switchReaderStudy(ideaId)) rememberReaderHistory(ideaId, pushHistory, fromHistory);
      flushReaderRequest();
      return;
    }
    state.readerBusy = true;
    state.readerReturnIndex = nearestStop();
    state.readerReturnFocus = document.activeElement;
    resetPageGesture();
    page.move = null;
    page.velocity = 0;
    setReaderIdea(ideaId);
    caseStudyReader.hidden = false;
    caseStudyReader.setAttribute("aria-hidden", "false");
    caseStudyReader.scrollTop = state.readerPositions[ideaId] || 0;
    caseStudyReader.focus({ preventScroll: true });
    setElementInert(homepageMain, true);
    setElementInert(siteHeader, true);
    closeMobileMenu();
    stop();
    state.readerOriginRect = origin;
    document.body.classList.add("is-reader-transitioning");
    caseStudyReader.classList.add("is-visible");
    rememberReaderHistory(ideaId, pushHistory, fromHistory);
    if (origin && !prefersReducedMotion()) {
      const animation = caseStudyReader.animate([
        { clipPath: readerClip(origin), opacity: 0 },
        { opacity: 1, offset: .4 },
        { clipPath: 'inset(0px 0px 0px 0px round 0px)', opacity: 1 }
      ], { duration: 720, easing: 'cubic-bezier(.22,.75,.18,1)' });
      setReaderTransitionRect(origin);
      readerTransition.style.background = 'transparent';
      readerTransition.style.opacity = '1';
      readerTransition.style.borderColor = '#00000035';
      readerTransition.style.borderRadius = '18px';
      readerTransition.classList.add('is-active');
      readerTransition.getBoundingClientRect();
      setReaderTransitionRect({ left: 0, top: 0, width: innerWidth, height: innerHeight });
      readerTransition.style.borderRadius = '0px';
      readerTransition.style.borderColor = 'transparent';
      await animation.finished.catch(() => {});
      readerTransition.classList.remove('is-active');
    }
    // Finish any interrupted portfolio motion while it is fully obscured.
    goToSection(state.readerReturnIndex, true);
    updateScrollContainment();
    renderLogos();
    state.readerBusy = false;
    flushReaderRequest();
  }

  async function hideCaseStudy({ restoreScroll = true } = {}) {
    if (caseStudyReader.hidden) return;
    if (state.readerBusy) {
      state.readerPending = () => hideCaseStudy({ restoreScroll });
      return;
    }
    state.readerBusy = true;
    state.readerPositions[state.readerIdea] = caseStudyReader.scrollTop;
    const card = contentSections[state.readerReturnIndex - 1]?.querySelector('[data-idea-card]');
    const origin = card?.getBoundingClientRect();
    document.body.classList.remove("is-reader-transitioning");
    if (!restoreScroll) goToSection(page.sections.indexOf('about'), true);
    if (!prefersReducedMotion()) {
      const animation = caseStudyReader.animate([
        { clipPath: 'inset(0px 0px 0px 0px round 0px)', opacity: 1, transform: 'translateY(0)' },
        { clipPath: restoreScroll && origin ? readerClip(origin) : 'inset(0px 0px 0px 0px round 0px)', opacity: 0,
          transform: restoreScroll ? 'translateY(0)' : 'translateY(30px)' }
      ], { duration: 580, easing: 'cubic-bezier(.22,.75,.18,1)', fill: 'forwards' });
      await animation.finished.catch(() => {});
      caseStudyReader.hidden = true;
      animation.cancel();
    } else caseStudyReader.hidden = true;
    caseStudyReader.setAttribute("aria-hidden", "true");
    caseStudyReader.classList.remove("is-visible");
    setElementInert(homepageMain, false);
    setElementInert(siteHeader, false);
    state.readerIdea = "";
    state.readerHistoryDepth = 0;
    state.readerOriginRect = null;
    if (restoreScroll) {
      goToSection(state.readerReturnIndex, true);
      state.readerReturnFocus?.focus({ preventScroll: true });
    }
    state.readerReturnFocus = null;
    state.readerBusy = false;
    paintPageStack();
    start();
    flushReaderRequest();
  }

  function openCaseStudyFromCard(event) {
    const ideaId = event.currentTarget.dataset.ideaCard;

    if (!ideaId) {
      return;
    }
    event.preventDefault();
    if (performance.now() < page.suppressClickUntil) return;
    showCaseStudy(ideaId, { pushHistory: true, origin: event.currentTarget.getBoundingClientRect() });
  }

  function showNextCaseStudy() {
    if (state.readerBusy) return;
    const currentIndex = caseStudies.findIndex((study) => study.dataset.caseStudy === state.readerIdea);
    if (currentIndex === caseStudies.length - 1) {
      history.pushState(null, "", "#about");
      hideCaseStudy({ restoreScroll: false });
      return;
    }
    const nextStudy = caseStudies[Math.max(currentIndex, 0) + 1];

    if (nextStudy) {
      showCaseStudy(nextStudy.dataset.caseStudy, { pushHistory: true });
    }
  }

  function returnFromCaseStudy() {
    if (state.readerBusy) return;
    const currentIndex = caseStudies.findIndex((study) => study.dataset.caseStudy === state.readerIdea);
    if (currentIndex > 0) {
      const previous = caseStudies[currentIndex - 1].dataset.caseStudy;
      history.replaceState({ caseStudy: previous }, "", "#case-study=" + previous);
      showCaseStudy(previous);
      return;
    }
    history.replaceState(null, "", window.location.pathname + window.location.search);
    hideCaseStudy();
  }

  // A static site has no mail server. Build the mail draft explicitly so the message field works
  // consistently for local-file previews as well as the deployed site.
  function handleContactFormSubmit(event) {
    const form = event.currentTarget;
    const message = form.querySelector("textarea")?.value.trim() ?? "";

    if (!message) {
      return;
    }
    event.preventDefault();
    window.location.href = "mailto:c.alex.schenk@gmail.com?subject="
      + encodeURIComponent("Portfolio inquiry") + "&body=" + encodeURIComponent(message);
  }

  function handleReaderHistory() {
    const ideaId = getReaderIdeaFromHash();

    if (ideaId) {
      showCaseStudy(ideaId, { fromHistory: true });
      return;
    }
    state.readerHistoryDepth = 0;
    if (state.readerIdea) {
      hideCaseStudy();
    } else {
      const id = window.location.hash.slice(1);
      goToSection(id === "home" ? 0 : page.sections.indexOf(id));
    }
  }

  // Retires wrapping only when every mark is fully represented by its primary element.
  function retirePortalForContainment() {
    if (logos.some((logo) => getPortalRenderOffset(logo) !== null)) {
      return false;
    }
    // A primary mark can still straddle an edge with no copy visible.
    // Start the wall at that edge of the artwork and bring it in with the scroll.
    const inset = getInset();
    const { width } = getViewport();
    const remaining = 1 - state.scrollContainmentProgress;
    logos.forEach((logo) => {
      const edges = getOpaqueLogoEdges(logo);

      logo.overhang = remaining > 0 ? {
        left: Math.max(0, inset - edges.minimumX),
        right: Math.max(0, edges.maximumX - width + inset),
        remaining,
      } : null;
    });
    state.portalRetiredForContainment = true;
    return true;
  }

  // Measures a contained mark by its visible alpha edge, never by layout coordinates that move
  // with the mark itself. This makes phase remapping independent of left/right portal history.
  function getContainedTravelPhase(logo, inset) {
    const edges = getOpaqueLogoEdges(logo);
    const region = getAnimationRegion(logo);
    const minimumX = region.left + inset;
    const maximumX = region.right - inset;
    const minimumY = region.top + inset;
    const maximumY = region.bottom - inset;
    const rangeX = Math.max(0, maximumX - minimumX - (edges.maximumX - edges.minimumX));
    const rangeY = Math.max(0, maximumY - minimumY - (edges.maximumY - edges.minimumY));

    return {
      x: rangeX > 0.001 ? clamp((edges.minimumX - minimumX) / rangeX, 0, 1) : 0.5,
      y: rangeY > 0.001 ? clamp((edges.minimumY - minimumY) / rangeY, 0, 1) : 0.5,
    };
  }

  function placeContainedLogoAtPhase(logo, phase, inset) {
    const edges = getOpaqueLogoEdges(logo);
    const region = getAnimationRegion(logo);
    const minimumX = region.left + inset;
    const maximumX = region.right - inset;
    const minimumY = region.top + inset;
    const maximumY = region.bottom - inset;
    const rangeX = Math.max(0, maximumX - minimumX - (edges.maximumX - edges.minimumX));
    const rangeY = Math.max(0, maximumY - minimumY - (edges.maximumY - edges.minimumY));

    if (state.portalRetiredForContainment) {
      logo.x += (minimumX + (rangeX * phase.x)) - edges.minimumX;
    }
    logo.y += (minimumY + (rangeY * phase.y)) - edges.minimumY;
  }

  // Continuously scales each mark around its rendered center and carries that center into the
  // progressively smaller playground. No position is reinitialized during the scroll.
  function updateScrollContainment() {
    if (!state.initialized) {
      return;
    }
    if (!state.scrollContainmentDirty) {
      // A visible portal copy may have finished crossing since the last scroll.
      if (state.scrollContainmentProgress > 0.08 && !state.portalRetiredForContainment) {
        retirePortalForContainment();
      }
      return;
    }
    state.scrollContainmentDirty = false;
    const distance = Math.max(1, page.stops[1]);
    const y = clamp(page.gestureBounds ? clamp(page.y, ...page.gestureBounds) : page.y, 0, distance);
    const progress = y / distance;
    const inset = getInset();
    const viewport = getViewport();
    const held = state.draggedLogo;
    const grab = held && { x: held.x, y: held.y, scale: held.scale };
    // Capture each mark in the old bounds before changing either the floor or
    // the scale. The page has already eased, so a second easing here would let
    // the lettering trail behind the content and keep moving after arrival.
    if (progress > 0 && !state.portalRetiredForContainment
      && progress >= state.scrollContainmentProgress) {
      retirePortalForContainment();
    } else if (progress < state.scrollContainmentProgress && progress <= 0.08) {
      state.portalRetiredForContainment = false;
    }
    const phases = logos.map((logo) => getContainedTravelPhase(logo, inset));
    state.scrollContainmentProgress = progress;
    state.ideasFloor = page.boundary + distance - y;

    const playgroundHeight = page.playgroundHeight;
    const narrowViewportProgress = clamp((1000 - viewport.width) / 500, 0, 1);
    const finalScaleCeiling = 0.72 + (0.16 * narrowViewportProgress);
    const widthAllowance = 0.5 + (0.18 * narrowViewportProgress);
    const heightAllowance = 0.52 + (0.14 * narrowViewportProgress);
    const finalSharedScale = logos.reduce((smallestScale, logo) => {
      if (!logo.baseHeight) {
        return smallestScale;
      }
      const availableScale = Math.min(
        (viewport.width * widthAllowance) / Math.max(logo.baseWidth, 1),
        (playgroundHeight * heightAllowance) / logo.baseHeight,
      );

      return Math.min(smallestScale, availableScale);
    }, finalScaleCeiling);
    const targetScale = 1 - ((1 - clamp(finalSharedScale, 0.28, finalScaleCeiling)) * progress);

    logos.forEach((logo) => {
      if (!logo.baseHeight) {
        return;
      }

      if (Math.abs(targetScale - logo.scale) < 0.0002) {
        return;
      }
      const centerX = logo.x + (logo.width / 2);
      const centerY = logo.y + (logo.height / 2);

      logo.scale = targetScale;
      if (logo.element.style.height) {
        logo.element.style.removeProperty("height");
      }
      if (logo.portalElement?.style.height) {
        logo.portalElement.style.removeProperty("height");
      }
      logo.width = logo.baseWidth * targetScale;
      logo.height = logo.baseHeight * targetScale;
      logo.maximumX = Math.max(inset, viewport.width - logo.width - inset);
      logo.maximumY = Math.max(inset, viewport.height - logo.height - inset);
      logo.x = centerX - (logo.width / 2);
      logo.y = centerY - (logo.height / 2);
    });
    // Keep velocity in screen pixels per second. Scaling it by the available
    // travel distance can produce huge impulses when a logo barely fits.
    logos.forEach((logo, index) => placeContainedLogoAtPhase(logo, phases[index], inset));
    if (held) {
      // Rebase the grab with the shrinking playground. Releasing the pointer
      // must never apply a backlog of skipped scroll positions.
      state.dragOffsetX += grab.x - held.x;
      state.dragOffsetY += grab.y - held.y;
      state.dragGrabOffsetX *= held.scale / grab.scale;
      state.dragGrabOffsetY *= held.scale / grab.scale;
    }
  }

  // The viewport edge is the only continuous wall; header controls are discrete colliders.
  function getAnimationRegion(logo) {
    const viewport = getViewport();
    const gutter = viewport.width <= 600
      ? 0
      : clamp(Math.min(viewport.width, viewport.height) * 0.02, 8, 24);
    const top = 0;
    const naturalBottom = viewport.height - gutter;
    const bottom = Math.min(naturalBottom, state.ideasFloor || viewport.height);
    const overhang = state.portalRetiredForContainment && logo?.overhang;
    if (overhang && state.scrollContainmentProgress < 1) {
      const fraction = Math.min(1, (1 - state.scrollContainmentProgress) / overhang.remaining);

      return {
        bottom, top,
        left: -overhang.left * fraction,
        right: viewport.width + overhang.right * fraction,
      };
    }

    return { bottom, left: 0, right: viewport.width, top };
  }

  function usesMobilePlayground() {
    return getViewport().width <= 600;
  }

  function closeMobileMenu() {
    siteHeader?.classList.remove("is-menu-open");
    menuControl?.setAttribute("aria-expanded", "false");
    menuControl?.setAttribute("aria-label", "Open menu");
    refreshHeaderObstacles();
  }

  function toggleMobileMenu() {
    if (!siteHeader || !menuControl) {
      return;
    }
    const isOpen = siteHeader.classList.toggle("is-menu-open");

    menuControl.setAttribute("aria-expanded", String(isOpen));
    menuControl.setAttribute("aria-label", isOpen ? "Close menu" : "Open menu");
    refreshHeaderObstacles();
  }

  // Builds per-character hit regions from the live header DOM. Unlike a header-height wall,
  // these leave the gaps between letters open and follow responsive type and menu placement.
  function refreshHeaderObstacles() {
    if (!siteHeader) {
      state.headerObstacles = [];
      return;
    }
    const obstacles = [];
    const scrollX = window.scrollX || window.pageXOffset || 0;
    const scrollY = 0;
    const isMobileMenuOpen = siteHeader.classList.contains("is-menu-open");
    const isMobile = getViewport().width <= 600;
    const addRect = (rect) => {
      if (rect.width <= 0 || rect.height <= 0) {
        return;
      }
      obstacles.push({
        bottom: rect.bottom + scrollY + 1,
        left: rect.left + scrollX - 1,
        right: rect.right + scrollX + 1,
        top: rect.top + scrollY - 1,
      });
    };
    const addTextRects = (element) => {
      const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      let textNode = walker.nextNode();

      while (textNode) {
        for (let index = 0; index < textNode.textContent.length; index += 1) {
          if (/\s/.test(textNode.textContent[index])) {
            continue;
          }
          const range = document.createRange();

          range.setStart(textNode, index);
          range.setEnd(textNode, index + 1);
          Array.from(range.getClientRects()).forEach(addRect);
        }
        textNode = walker.nextNode();
      }
    };
    const isVisible = (element) => {
      const styles = getComputedStyle(element);

      return styles.display !== "none"
        && styles.visibility !== "hidden"
        && Number.parseFloat(styles.opacity || "1") > 0.01;
    };

    [
      siteHeader.querySelector(".site-wordmark"),
      ...siteHeader.querySelectorAll(".site-menu a"),
    ].forEach((element) => {
      if (!element || !isVisible(element)
        || (isMobile && element.closest(".site-menu") && !isMobileMenuOpen)) {
        return;
      }
      addTextRects(element);
    });
    siteHeader.querySelectorAll(".menu-control span").forEach((bar) => {
      if (isVisible(bar)) {
        addRect(bar.getBoundingClientRect());
      }
    });
    state.headerObstacles = obstacles;
  }

  function usesHorizontalPortal() {
    if (state.portalRetiredForContainment) {
      return false;
    }
    const viewport = getViewport();

    if (viewport.width <= 1000) {
      return true;
    }
    const schenk = logos.find((logo) => logo.element.dataset.logo === "schenk");

    if (!schenk || schenk.width <= 0) {
      return false;
    }
    const region = getAnimationRegion();
    const edges = getOpaqueLogoEdges(schenk);
    const artworkWidth = Math.max(0, edges.maximumX - edges.minimumX);
    const horizontalTravel = (region.right - region.left) - artworkWidth - (getInset() * 2);

    return horizontalTravel < 100;
  }

  // Defines one full horizontal portal cycle from a complete exit to its linked re-entry.
  function getHorizontalPortalMetrics(logo) {
    const viewport = getViewport();
    const edges = getOpaqueLogoEdges(logo);
    const relativeMinimumX = edges.minimumX - logo.x;
    const relativeMaximumX = edges.maximumX - logo.x;
    const artworkWidth = Math.max(1, relativeMaximumX - relativeMinimumX);
    const nominalPeriod = viewport.width + (artworkWidth * 0.6);
    let period = nominalPeriod;

    // Schenk's two portal pieces may never leave a gap wide enough for Alex to pass through.
    if (logo.element?.dataset.logo === "schenk") {
      const alex = logos.find((candidate) => candidate.element.dataset.logo === "alex");
      const alexEdges = alex ? getOpaqueLogoEdges(alex) : null;
      const alexWidth = alexEdges
        ? Math.max(1, alexEdges.maximumX - alexEdges.minimumX)
        : 0;

      period = Math.min(nominalPeriod, artworkWidth + Math.max(0, alexWidth - 1));
    }

    return {
      leftExit: -relativeMaximumX,
      leftTrigger: viewport.width - relativeMinimumX - period,
      period,
      rightExit: viewport.width - relativeMinimumX,
      rightTrigger: period - relativeMaximumX,
    };
  }

  // Returns whether a key event requests browser zoom.
  function isZoomShortcut(event) {
    return (event.ctrlKey || event.metaKey)
      && !event.altKey
      && ZOOM_SHORTCUT_KEYS.includes(event.key);
  }

  // Maps a progress point between a button and viewport onto a rounded clip path.
  function getGlassClipPath(button, progress, radiusScale) {
    const bounds = button.getBoundingClientRect();
    const viewport = getViewport();
    const remaining = 1 - progress;
    const right = (viewport.width - bounds.right) * remaining;
    const bottom = (viewport.height - bounds.bottom) * remaining;
    const radius = Number.parseFloat(getComputedStyle(button).borderTopLeftRadius) * radiusScale;

    return "inset(" + formatCoordinate(bounds.top * remaining) + "px "
      + formatCoordinate(right) + "px " + formatCoordinate(bottom) + "px "
      + formatCoordinate(bounds.left * remaining) + "px round "
      + formatCoordinate(radius) + "px)";
  }

  // Enables or removes interaction blocking for a complete page region.
  function setElementInert(element, isInert) {
    if (!element) {
      return;
    }
    if ("inert" in element) {
      element.inert = isInert;
      return;
    }
    if (isInert) {
      element.setAttribute("inert", "");
      return;
    }
    element.removeAttribute("inert");
  }

  // Prepares page-specific content before an expansion starts.
  function preparePageContent(page) {
    state.activePage = page;
    if (page === "work") {
      hideWorkPageContent();
    }
  }

  // Starts the Work reader's liquid-glass text entrance.
  function showActivePageContent() {
    if (state.activePage !== "work" || !workPage) {
      return;
    }
    glassExpansion?.classList.add(CLASSES.expanded);
    setElementInert(workPage, false);
    workPage.setAttribute("aria-hidden", "false");
    workPage.classList.add(CLASSES.visible);
  }

  // Hides the Work reader and removes it from keyboard navigation.
  function hideWorkPageContent() {
    if (!workPage) {
      return;
    }
    workPage.classList.remove(CLASSES.visible);
    workPage.setAttribute("aria-hidden", "true");
    setElementInert(workPage, true);
  }

  // Closes any active page-specific content before the glass contracts.
  function hideActivePageContent() {
    hideWorkPageContent();
    state.activePage = "";
  }

  // Expands one study directly below its project row, or collapses the active row.
  function selectWorkStudy(event) {
    const button = event.currentTarget;
    const studyId = button.dataset.study;
    const selectedStudy = studyId ? document.getElementById(studyId) : null;

    if (!selectedStudy) {
      return;
    }
    const shouldExpand = selectedStudy.hidden;
    workProjectButtons.forEach((projectButton) => {
      const isSelected = shouldExpand && projectButton === button;

      projectButton.classList.toggle(CLASSES.active, isSelected);
      projectButton.setAttribute("aria-expanded", String(isSelected));
    });
    workStudies.forEach((study) => {
      const isSelected = shouldExpand && study === selectedStudy;

      study.classList.toggle(CLASSES.active, isSelected);
      study.hidden = !isSelected;
    });
  }

  // The glass supplies its own visual occlusion; logo elements themselves are never hidden.
  function settleLogosBehindGlass() {
    showActivePageContent();
    state.logosSettledBehindGlass = true;
  }

  // Restarts motion as the glass closes without changing logo visibility.
  function restoreLogoMotion() {
    state.logosSettledBehindGlass = false;
    state.needsMeasure = true;
    start();
  }

  // Returns the current eased progress of the active glass expansion.
  function getGlassExpansionProgress() {
    const timing = state.expansionAnimation?.effect?.getComputedTiming?.();
    const progress = timing?.progress;

    return Number.isFinite(progress) ? progress : null;
  }

  // Returns whether an element's complete visual bounds are inside the expanding glass.
  function isCoveredByGlass(element, button, progress) {
    const buttonBounds = button.getBoundingClientRect();
    const logoBounds = element.getBoundingClientRect();
    const viewport = getViewport();
    const remaining = 1 - progress;
    const left = buttonBounds.left * remaining;
    const top = buttonBounds.top * remaining;
    const right = viewport.width - ((viewport.width - buttonBounds.right) * remaining);
    const bottom = viewport.height - ((viewport.height - buttonBounds.bottom) * remaining);

    return logoBounds.left >= left && logoBounds.top >= top
      && logoBounds.right <= right && logoBounds.bottom <= bottom;
  }

  // Settles the transition only after the expanding surface fully covers both moving logos.
  function settleCoveredLogosBehindGlass() {
    const progress = getGlassExpansionProgress();

    if (!state.isGlassOpening || state.logosSettledBehindGlass || progress === null || !state.expandedButton) {
      return;
    }
    if (logos.every((logo) => isCoveredByGlass(logo.element, state.expandedButton, progress))) {
      settleLogosBehindGlass();
    }
  }

  // Completes a glass animation and restores the steady visual state.
  function finishGlassAnimation(animation, isOpening) {
    animation.finished.catch(() => undefined).then(() => {
      if (state.expansionAnimation !== animation) {
        return;
      }
      state.expansionAnimation = null;
      state.isGlassOpening = false;
      glassExpansion.style.willChange = "";
      if (isOpening) {
        glassExpansion.classList.add(CLASSES.expanded);
        if (!state.logosSettledBehindGlass) {
          settleLogosBehindGlass();
        }
        glassBack?.removeAttribute("tabindex");
        stop();
        glassBack?.focus();
      }
      if (!isOpening) {
        glassExpansion.classList.remove(CLASSES.visible);
        glassExpansion.setAttribute("aria-hidden", "true");
        glassBack?.setAttribute("tabindex", "-1");
        state.expandedButton?.focus();
        state.expandedButton = null;
      }
      animation.cancel();
    });
  }

  // Expands or contracts the liquid glass using the active button's bounds.
  function animateGlass(button, isOpening) {
    if (!glassExpansion || state.expansionAnimation || !("animate" in glassExpansion)) {
      return;
    }
    const compactClipPath = getGlassClipPath(button, 0, 1);
    const heldCornerClipPath = getGlassClipPath(button, CONFIG.cornerHoldProgress, 1);
    const releasingCornerClipPath = getGlassClipPath(
      button,
      CONFIG.cornerReleaseProgress,
      CONFIG.cornerReleaseRadius,
    );
    const settlingCornerClipPath = getGlassClipPath(
      button,
      CONFIG.cornerSettleProgress,
      CONFIG.cornerSettleRadius,
    );
    const fullClipPath = "inset(0px 0px 0px 0px round 0px)";
    const startingShadow = getGlassShadow(TOKENS.expansionShadowStart);
    const endingShadow = getGlassShadow(TOKENS.expansionShadowEnd);
    const frames = isOpening
      ? [
        { clipPath: compactClipPath, filter: startingShadow, offset: 0, opacity: 1 },
        { clipPath: heldCornerClipPath, filter: startingShadow, offset: CONFIG.cornerHoldProgress, opacity: 1 },
        { clipPath: releasingCornerClipPath, filter: endingShadow, offset: CONFIG.cornerReleaseProgress, opacity: 1 },
        { clipPath: settlingCornerClipPath, filter: endingShadow, offset: CONFIG.cornerSettleProgress, opacity: 1 },
        { clipPath: fullClipPath, filter: endingShadow, offset: 1, opacity: 1 },
      ]
      : [
        { clipPath: fullClipPath, filter: endingShadow, offset: 0, opacity: 1 },
        { clipPath: settlingCornerClipPath, filter: endingShadow, offset: 1 - CONFIG.cornerSettleProgress, opacity: 1 },
        { clipPath: releasingCornerClipPath, filter: endingShadow, offset: 1 - CONFIG.cornerReleaseProgress, opacity: 1 },
        { clipPath: heldCornerClipPath, filter: startingShadow, offset: 1 - CONFIG.cornerHoldProgress, opacity: 1 },
        { clipPath: compactClipPath, filter: startingShadow, offset: 1, opacity: 1 },
      ];

    if (isOpening) {
      state.expandedButton = button;
      state.logosSettledBehindGlass = false;
      glassExpansion.classList.add(CLASSES.visible);
      glassExpansion.setAttribute("aria-hidden", "false");
    }
    glassExpansion.style.willChange = "clip-path, filter";
    const animation = glassExpansion.animate(frames, {
      duration: CONFIG.glassExpansionDuration,
      easing: CONFIG.glassExpansionEasing,
      fill: "both",
    });

    state.isGlassOpening = isOpening;
    state.expansionAnimation = animation;
    finishGlassAnimation(animation, isOpening);
  }

  // Opens the glass or leaves it static for visitors who reduce motion.
  function openGlass(button) {
    if (!glassExpansion || state.expandedButton || state.expansionAnimation) {
      return;
    }
    preparePageContent(button.dataset.page || "");
    if (prefersReducedMotion() || !("animate" in glassExpansion)) {
      state.expandedButton = button;
      glassExpansion.classList.add(CLASSES.visible);
      glassExpansion.classList.add(CLASSES.expanded);
      glassExpansion.setAttribute("aria-hidden", "false");
      glassBack?.removeAttribute("tabindex");
      settleLogosBehindGlass();
      stop();
      glassBack?.focus();
      return;
    }
    animateGlass(button, true);
  }

  // Closes the active expansion or removes it immediately with reduced motion.
  function closeGlass() {
    if (!glassExpansion || !state.expandedButton || state.expansionAnimation) {
      return;
    }
    hideActivePageContent();
    if (prefersReducedMotion() || !("animate" in glassExpansion)) {
      glassExpansion.classList.remove(CLASSES.visible);
      glassExpansion.classList.remove(CLASSES.expanded);
      glassExpansion.setAttribute("aria-hidden", "true");
      glassBack?.setAttribute("tabindex", "-1");
      restoreLogoMotion();
      state.expandedButton.focus();
      state.expandedButton = null;
      return;
    }
    glassExpansion.classList.remove(CLASSES.expanded);
    restoreLogoMotion();
    animateGlass(state.expandedButton, false);
  }

  // Returns the unique four-corner character assigned to each navigation button.
  function getNavigationPolygonProfile(button) {
    const profiles = {
      work: {
        points: [[0.3, 5.4], [99.5, 0.2], [98.4, 95.9], [1.4, 101.4]],
        dynamicOffsets: [[-0.5, 1.2], [0.4, -1.5], [-0.9, -1.8], [1.1, 1]],
        fallbackPoints: [[-2.8, 7.6], [101.6, -2.4], [99.8, 94.2], [0.6, 103.4]],
      },
      about: {
        points: [[1.8, 0.4], [100.5, 6.4], [97.6, 98.2], [-0.8, 101.4]],
        dynamicOffsets: [[1, -1.4], [1.4, 1.3], [-1.2, -0.8], [-1.4, 1.6]],
        fallbackPoints: [[2.6, -2.8], [103.2, 8.2], [96.4, 99.6], [-2, 104.2]],
      },
      contact: {
        points: [[-0.4, 4.8], [98.8, -1.5], [101.5, 101.2], [2.4, 96.5]],
        dynamicOffsets: [[-1.3, 0.7], [-0.8, -1.7], [1.6, 1.4], [1.1, -1.1]],
        fallbackPoints: [[-3.6, 6.2], [100.6, -3.4], [103.2, 103.6], [0.8, 94.4]],
      },
    };

    return profiles[button.dataset.page] || profiles.work;
  }

  // Maps the full button plane onto its live four-point polygon.
  function updateNavigationLabelTransform(button, points, bounds) {
    const [topLeft, topRight, bottomRight, bottomLeft] = points.map((point) => [
      (point[0] / 100) * bounds.width,
      (point[1] / 100) * bounds.height,
    ]);
    const [x0, y0] = topLeft;
    const [x1, y1] = topRight;
    const [x2, y2] = bottomRight;
    const [x3, y3] = bottomLeft;
    const firstX = x1 - x2;
    const secondX = x3 - x2;
    const thirdX = x2 - x1 - x3 + x0;
    const firstY = y1 - y2;
    const secondY = y3 - y2;
    const thirdY = y2 - y1 - y3 + y0;
    const determinant = (firstX * secondY) - (secondX * firstY);

    if (Math.abs(determinant) < Number.EPSILON) {
      button.style.removeProperty("--navigation-label-transform");
      return;
    }
    const perspectiveX = ((thirdX * secondY) - (secondX * thirdY)) / determinant;
    const perspectiveY = ((firstX * thirdY) - (thirdX * firstY)) / determinant;
    const scaleX = (x1 * (perspectiveX + 1)) - x0;
    const skewX = (x3 * (perspectiveY + 1)) - x0;
    const skewY = (y1 * (perspectiveX + 1)) - y0;
    const scaleY = (y3 * (perspectiveY + 1)) - y0;
    const values = [
      scaleX / bounds.width,
      skewY / bounds.width,
      0,
      perspectiveX / bounds.width,
      skewX / bounds.height,
      scaleY / bounds.height,
      0,
      perspectiveY / bounds.height,
      0,
      0,
      1,
      0,
      x0,
      y0,
      0,
      1,
    ];

    button.style.setProperty(
      "--navigation-label-transform",
      "matrix3d(" + values.map((value) => value.toFixed(8)).join(", ") + ")",
    );
  }

  // Maps one normalized direction to the four-sided live button shape.
  function updateNavigationPolygonFromPosition(button, x, y) {
    const polygon = button.querySelector(".navigation-button-preview");
    const bounds = button.getBoundingClientRect();
    const profile = getNavigationPolygonProfile(button);

    if (!polygon || bounds.width === 0 || bounds.height === 0) {
      return;
    }
    const normalizedX = clamp(x, -1, 1);
    const normalizedY = clamp(y, -1, 1);
    const responseX = -normalizedX;
    const responseY = -normalizedY;
    const distance = Math.min(Math.hypot(normalizedX, normalizedY), 1);
    const depth = 2 + ((1 - distance) * 1.5);
    const shiftX = responseX * 1.1;
    const shiftY = responseY * 1.2;
    const topWidthSkew = responseY * 0.85;
    const bottomWidthSkew = -responseY * 0.4;
    const leftHeightSkew = responseX * 2.8;
    const rightHeightSkew = -responseX * 1.25;
    const points = [
      [
        depth + shiftX + topWidthSkew + profile.dynamicOffsets[0][0],
        depth + shiftY + leftHeightSkew + profile.dynamicOffsets[0][1],
      ],
      [
        100 - depth + shiftX - topWidthSkew + profile.dynamicOffsets[1][0],
        depth + shiftY + rightHeightSkew + profile.dynamicOffsets[1][1],
      ],
      [
        100 - depth + shiftX - bottomWidthSkew + profile.dynamicOffsets[2][0],
        100 - depth + shiftY - rightHeightSkew + profile.dynamicOffsets[2][1],
      ],
      [
        depth + shiftX + bottomWidthSkew + profile.dynamicOffsets[3][0],
        100 - depth + shiftY - leftHeightSkew + profile.dynamicOffsets[3][1],
      ],
    ];

    polygon.setAttribute(
      "points",
      points.map((point) => point.map(formatCoordinate).join(",")).join(" "),
    );
    updateNavigationLabelTransform(button, points, bounds);
  }

  // Tilts the four-sided preview away from the pointer without leaving its bounds.
  function updateNavigationPolygon(button, pointer) {
    const bounds = button.getBoundingClientRect();

    if (bounds.width === 0 || bounds.height === 0
      || !Number.isFinite(pointer?.clientX) || !Number.isFinite(pointer?.clientY)) {
      return;
    }
    updateNavigationPolygonFromPosition(
      button,
      ((pointer.clientX - bounds.left) / bounds.width * 2) - 1,
      ((pointer.clientY - bounds.top) / bounds.height * 2) - 1,
    );
  }

  // Uses a stable, roomier four-sided shape when orientation input is unavailable.
  function updateNavigationFallbackPolygon(button) {
    const polygon = button.querySelector(".navigation-button-preview");
    const bounds = button.getBoundingClientRect();
    const points = getNavigationPolygonProfile(button).fallbackPoints;

    if (!polygon || bounds.width === 0 || bounds.height === 0) {
      return;
    }
    polygon.setAttribute(
      "points",
      points.map((point) => point.map(formatCoordinate).join(",")).join(" "),
    );
    updateNavigationLabelTransform(button, points, bounds);
  }

  // Converts the device's current physical tilt into page-relative axes.
  function getNavigationTilt(event) {
    if (!Number.isFinite(event.beta) || !Number.isFinite(event.gamma)) {
      return null;
    }
    const isLandscape = window.matchMedia("(orientation: landscape)").matches;

    return isLandscape
      ? { x: -event.beta, y: event.gamma }
      : { x: event.gamma, y: event.beta };
  }

  // Stops reading orientation once the touch-preview has been released.
  function stopNavigationTilt() {
    window.removeEventListener("deviceorientation", handleNavigationOrientation);
    state.navigationTiltButton = null;
    state.navigationTiltOriginX = null;
    state.navigationTiltOriginY = null;
    state.navigationTiltX = 0;
    state.navigationTiltY = 0;
  }

  // Smoothly maps changes in the held-device angle onto the button's lean.
  function handleNavigationOrientation(event) {
    const button = state.navigationTiltButton;
    const tilt = getNavigationTilt(event);

    if (!button || state.previewButton !== button || !tilt) {
      return;
    }
    if (state.navigationTiltOriginX === null || state.navigationTiltOriginY === null) {
      state.navigationTiltOriginX = tilt.x;
      state.navigationTiltOriginY = tilt.y;
    }
    const targetX = clamp(
      (tilt.x - state.navigationTiltOriginX) / CONFIG.navigationTiltRange,
      -1,
      1,
    );
    const targetY = clamp(
      (tilt.y - state.navigationTiltOriginY) / CONFIG.navigationTiltRange,
      -1,
      1,
    );

    state.navigationTiltX += (targetX - state.navigationTiltX) * CONFIG.navigationTiltSmoothing;
    state.navigationTiltY += (targetY - state.navigationTiltY) * CONFIG.navigationTiltSmoothing;
    updateNavigationPolygonFromPosition(button, state.navigationTiltX, state.navigationTiltY);
  }

  // Starts orientation control from a touch gesture, or retains the shaped fallback.
  async function enableNavigationTilt(button) {
    const OrientationEvent = window.DeviceOrientationEvent;

    updateNavigationFallbackPolygon(button);
    if (!OrientationEvent || state.navigationOrientationPermission === "denied") {
      return;
    }
    if (typeof OrientationEvent.requestPermission === "function"
      && state.navigationOrientationPermission !== "granted") {
      try {
        const permission = await OrientationEvent.requestPermission();

        state.navigationOrientationPermission = permission;
      } catch {
        state.navigationOrientationPermission = "denied";
      }
    } else {
      state.navigationOrientationPermission = "granted";
    }
    if (state.previewButton !== button || state.navigationOrientationPermission !== "granted") {
      return;
    }
    stopNavigationTilt();
    state.navigationTiltButton = button;
    window.addEventListener("deviceorientation", handleNavigationOrientation, { passive: true });
  }

  // Applies one stable asymmetric four-sided face without cursor-driven leaning.
  function resetNavigationPolygon(button) {
    const polygon = button.querySelector(".navigation-button-preview");

    const points = getNavigationPolygonProfile(button).points;

    polygon?.setAttribute(
      "points",
      points.map((point) => point.map(formatCoordinate).join(",")).join(" "),
    );
    button.style.removeProperty("--navigation-label-transform");
  }

  // Finds the directional preview bounds that cover the original button formation.
  function getNavigationPreviewLayout(button) {
    const buttonBounds = button.getBoundingClientRect();
    const navigationBounds = siteNavigation?.getBoundingClientRect();
    const orderedByY = [...navigationButtons].sort(
      (first, second) => first.getBoundingClientRect().top - second.getBoundingClientRect().top,
    );
    const isVertical = orderedByY.length > 1
      && Math.abs(orderedByY[1].getBoundingClientRect().top - orderedByY[0].getBoundingClientRect().top) > 1;
    const targetLeft = navigationBounds?.left ?? buttonBounds.left;
    const targetRight = navigationBounds?.right ?? buttonBounds.right;
    const formationTop = navigationBounds?.top ?? buttonBounds.top;
    const formationBottom = navigationBounds?.bottom ?? buttonBounds.bottom;
    const targetTop = isVertical
      ? formationTop
      : formationTop - (buttonBounds.height / 2);
    const targetBottom = isVertical
      ? formationBottom
      : formationBottom + (buttonBounds.height / 2);
    const compact = {
      left: 0,
      top: 0,
      width: buttonBounds.width,
      height: buttonBounds.height,
    };
    const expanded = {
      left: targetLeft - buttonBounds.left,
      top: targetTop - buttonBounds.top,
      width: targetRight - targetLeft,
      height: targetBottom - targetTop,
    };

    return {
      buttonBounds,
      compact,
      expanded,
    };
  }

  // Assigns the selected button's local footprint while preserving its glass surface.
  function setNavigationPreviewPlane(button, layout, titleTop) {
    button.style.setProperty("--navigation-preview-left", layout.left + "px");
    button.style.setProperty("--navigation-preview-top", layout.top + "px");
    button.style.setProperty("--navigation-preview-width", layout.width + "px");
    button.style.setProperty("--navigation-preview-height", layout.height + "px");
    button.style.setProperty("--navigation-preview-title-top", titleTop);
  }

  // Reveals one navigation button without interrupting the moving marks.
  function setNavigationPreview(button) {
    if (!button || (state.navigationExpandedButton && state.navigationExpandedButton !== button)) {
      return;
    }
    resetNavigationPolygon(button);
    state.previewButton = button;
    navigationButtons.forEach((navigationButton) => {
      navigationButton.classList.toggle(CLASSES.preview, navigationButton === button);
    });
    window.requestAnimationFrame(fitNavigationLabels);
  }

  // Opens a preview by growing the static hover polygon toward the original button formation.
  function expandNavigationPreview(button) {
    if (!button || state.navigationExpandedButton || button.classList.contains(CLASSES.closing)) {
      return;
    }
    setNavigationPreview(button);
    const layout = getNavigationPreviewLayout(button);

    setNavigationPreviewPlane(button, layout.compact, (layout.buttonBounds.height / 2) + "px");
    button.classList.add(CLASSES.expanded);
    state.navigationExpandedButton = button;
    state.navigationCompactLayout = layout.compact;

    window.requestAnimationFrame(() => {
      if (state.navigationExpandedButton !== button || !button.classList.contains(CLASSES.expanded)) {
        return;
      }
      setNavigationPreviewPlane(
        button,
        layout.expanded,
        (layout.buttonBounds.height / 2) + "px",
      );
    });
  }

  // Contracts the preview through the same footprint it used while opening.
  function closeNavigationPreview(button) {
    if (state.navigationExpandedButton !== button) {
      return;
    }
    window.clearTimeout(state.navigationPreviewCloseTimer);
    const compactLayout = state.navigationCompactLayout;

    button.classList.add(CLASSES.closing);
    button.classList.remove(CLASSES.expanded, CLASSES.preview);
    button.blur();
    window.requestAnimationFrame(() => {
      if (state.navigationExpandedButton === button
        && button.classList.contains(CLASSES.closing) && compactLayout) {
        setNavigationPreviewPlane(button, compactLayout, (compactLayout.height / 2) + "px");
      }
    });
    state.navigationPreviewCloseTimer = window.setTimeout(() => {
      button.classList.remove(CLASSES.closing, CLASSES.preview);
      button.style.removeProperty("--navigation-preview-left");
      button.style.removeProperty("--navigation-preview-top");
      button.style.removeProperty("--navigation-preview-width");
      button.style.removeProperty("--navigation-preview-height");
      button.style.removeProperty("--navigation-preview-title-top");
      state.navigationExpandedButton = null;
      state.previewButton = null;
      state.navigationCompactLayout = null;
      resetNavigationPolygon(button);
    }, CONFIG.navigationPreviewDuration + 34);
  }

  // Clears an open preview synchronously when a new viewport layout is about to be measured.
  function resetNavigationPreviewImmediately() {
    const button = state.navigationExpandedButton;

    if (!button) {
      return;
    }
    window.clearTimeout(state.navigationPreviewCloseTimer);
    button.classList.add(CLASSES.resizeReset);
    button.classList.remove(CLASSES.closing, CLASSES.expanded, CLASSES.preview);
    button.style.removeProperty("--navigation-preview-left");
    button.style.removeProperty("--navigation-preview-top");
    button.style.removeProperty("--navigation-preview-width");
    button.style.removeProperty("--navigation-preview-height");
    button.style.removeProperty("--navigation-preview-title-top");
    button.blur();
    state.navigationExpandedButton = null;
    state.previewButton = null;
    state.navigationCompactLayout = null;
    state.navigationPreviewCloseTimer = null;
    resetNavigationPolygon(button);
    clearNavigationPreview();
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => button.classList.remove(CLASSES.resizeReset));
    });
  }

  // Restores the quiet navigation state after a pointer or focus leaves it.
  function clearNavigationPreview() {
    if (state.navigationExpandedButton) {
      return;
    }
    stopNavigationTilt();
    state.previewButton = null;
    navigationButtons.forEach((navigationButton) => {
      navigationButton.classList.remove(CLASSES.preview);
      resetNavigationPolygon(navigationButton);
    });
    window.requestAnimationFrame(fitNavigationLabels);
  }

  // Previews a button for mouse, pen, and keyboard visitors.
  function handleNavigationPointerEnter(event) {
    if (event.pointerType !== "touch") {
      setNavigationPreview(event.currentTarget);
    }
  }

  // Clears a mouse or pen preview after leaving the navigation control.
  function handleNavigationPointerLeave(event) {
    if (event.pointerType !== "touch") {
      clearNavigationPreview();
    }
  }

  // Opens a preview on the button face and contracts it from its dedicated arrow.
  function handleNavigationClick(event) {
    const button = event.currentTarget;
    const target = event.target instanceof Element ? event.target : null;

    if (target?.closest(".navigation-button-back")) {
      event.preventDefault();
      closeNavigationPreview(button);
      return;
    }
    expandNavigationPreview(button);
  }

  // Keeps the preview available while navigating the controls by keyboard.
  function handleNavigationFocusIn(event) {
    if (supportsNavigationHover()) {
      setNavigationPreview(event.currentTarget);
    }
  }

  // Removes a keyboard preview only after focus has left the entire navigation.
  function handleNavigationFocusOut(event) {
    if (supportsNavigationHover() && !siteNavigation?.contains(event.relatedTarget)) {
      clearNavigationPreview();
    }
  }

  // Treats a tap away from the controls as leaving a touch-hover state.
  function handleDocumentPointerDown(event) {
    const target = event.target;

    if (target instanceof Element && target.closest(".site-navigation, .site-header")) {
      return;
    }
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    clearNavigationPreview();
    closeMobileMenu();
  }

  // Closes the glass when its full-screen surface is clicked.
  function handleGlassClick(event) {
    if (event.target === glassExpansion) {
      closeGlass();
    }
  }

  // Returns from a full-screen glass view through its dedicated control.
  function handleGlassBackClick() {
    closeGlass();
  }

  // A held navigation key moves once. Keep editing and button activation native.
  function handleKeydown(event) {
    if (state.readerIdea && !event.altKey && !event.ctrlKey && !event.metaKey
      && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')
      && !event.target.closest?.('input, textarea, [contenteditable]')) {
      event.preventDefault();
      if (!event.repeat) (event.key === 'ArrowRight' ? showNextCaseStudy : returnFromCaseStudy)();
      return;
    }
    if (event.key === "Escape" && state.readerIdea) {
      event.preventDefault();
      history.replaceState(null, "", window.location.pathname + window.location.search);
      hideCaseStudy();
      return;
    }
    if (isZoomShortcut(event)) {
      event.preventDefault();
      return;
    }
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey
      || state.readerIdea || event.target.closest?.("textarea, input, select, [contenteditable]")
      || (event.key === " " && event.target.closest?.("button"))) {
      return;
    }
    const forward = event.key === "ArrowDown" || event.key === "PageDown";
    const backward = event.key === "ArrowUp" || event.key === "PageUp";
    if (!forward && !backward && event.key !== " ") {
      return;
    }
    event.preventDefault();
    if (!event.repeat) {
      stepPage(backward || (event.shiftKey && event.key === " ") ? -1 : 1);
    }
  }

  // Prevents Safari's pinch gesture from scaling the page.
  function preventZoomGesture(event) {
    event.preventDefault();
  }

  // Formats transform values without long floating-point strings.
  function formatCoordinate(value) {
    return value.toFixed(CONFIG.transformPrecision);
  }

  // Paints one logo at its current coordinates.
  function renderLogo(logo) {
    const baseWidth = logo.baseWidth || logo.width;
    const baseHeight = logo.baseHeight || logo.height;
    const originOffsetX = (logo.width - baseWidth) / 2;
    const originOffsetY = (logo.height - baseHeight) / 2;

    logo.element.style.transform = "translate3d(" + formatCoordinate(logo.x + originOffsetX) + "px, "
      + formatCoordinate(logo.y + originOffsetY) + "px, 0) rotate("
      + formatCoordinate(logo.angle) + "deg) scale(" + formatCoordinate(logo.scale) + ")";
    const portalOffset = getPortalRenderOffset(logo);
    const portalElement = logo.portalElement;

    if (!portalElement) {
      return;
    }
    const renderOffset = portalOffset ?? getOffscreenPortalOffset(logo);

    portalElement.dataset.portalOffsetX = String(renderOffset);
    portalElement.style.transform = "translate3d("
      + formatCoordinate(logo.x + renderOffset + originOffsetX) + "px, "
      + formatCoordinate(logo.y + originOffsetY) + "px, 0) rotate("
      + formatCoordinate(logo.angle) + "deg) scale(" + formatCoordinate(logo.scale) + ")";
  }

  // Shows the corresponding opposite-edge piece while one continuous logo crosses a portal seam.
  function getPortalRenderOffset(logo) {
    if (!usesHorizontalPortal()) {
      return null;
    }
    const portal = getHorizontalPortalMetrics(logo);

    if (logo.x >= portal.rightTrigger) {
      return -portal.period;
    }
    if (logo.x <= portal.leftTrigger) {
      return portal.period;
    }
    return null;
  }

  // Keeps an inactive portal companion fully beyond the edge it will enter from. The clone is
  // never display-toggled, so changing portal state or starting a drag cannot pop artwork in.
  function getOffscreenPortalOffset(logo) {
    const edges = getOpaqueLogoEdges(logo);
    const relativeMinimumX = edges.minimumX - logo.x;
    const relativeMaximumX = edges.maximumX - logo.x;
    const viewport = getViewport();
    const offscreenX = logo.velocityX >= 0
      ? -relativeMaximumX - 1
      : viewport.width - relativeMinimumX + 1;

    return offscreenX - logo.x;
  }

  // Creates a display-only companion for the opposite side of a horizontal portal.
  function createPortalCopies() {
    logos.forEach((logo) => {
      const copy = logo.element.cloneNode(true);
      const image = copy.querySelector(SELECTORS.image);

      copy.classList.add("portal-copy");
      copy.setAttribute("aria-hidden", "true");
      copy.dataset.portalOffsetX = "0";
      copy.style.transform = "translate3d(-200vw, -200vh, 0)";
      image?.setAttribute("alt", "");
      document.body.append(copy);
      logo.portalElement = copy;
    });
  }

  // Paints every logo at its current coordinates.
  function renderLogos() {
    logos.forEach(renderLogo);
  }

  // Keeps a value inside the supplied range.
  function clamp(value, minimum, maximum) {
    return Math.min(Math.max(value, minimum), maximum);
  }

  // Returns one randomized velocity with the shared movement speed.
  function getRandomVelocity(speed) {
    const angleRange = (Math.PI / 2) - (CONFIG.minimumAngle * 2);
    const angle = CONFIG.minimumAngle + (Math.random() * angleRange);
    const horizontalSign = Math.random() < 0.5 ? -1 : 1;
    const verticalSign = Math.random() < 0.5 ? -1 : 1;

    return {
      velocityX: Math.cos(angle) * speed * horizontalSign,
      velocityY: Math.sin(angle) * speed * verticalSign,
    };
  }

  // Returns the full-size desktop speed configured for one logo mark.
  function getBaseLogoSpeed(logo) {
    return logo.element.dataset.logo === "alex" ? CONFIG.alexSpeed : CONFIG.schenkSpeed;
  }

  // Returns a logo's current responsive default speed.
  function getLogoSpeed(logo) {
    return logo.speed || getBaseLogoSpeed(logo);
  }

  // Scales a logo's base speed to its available horizontal travel distance.
  function getResponsiveLogoSpeed(logo, inset) {
    const travel = Math.max(0, logo.maximumX - inset);
    const progress = clamp(
      (travel - CONFIG.minimumTravelDistance)
        / (CONFIG.fullSpeedTravelDistance - CONFIG.minimumTravelDistance),
      0,
      1,
    );
    const scale = CONFIG.minimumSpeedScale + ((1 - CONFIG.minimumSpeedScale) * progress);

    return getBaseLogoSpeed(logo) * scale;
  }

  // Updates one logo's normal-motion speed after its viewport travel range changes.
  function updateResponsiveLogoSpeed(logo, inset) {
    const speed = getResponsiveLogoSpeed(logo, inset);
    const currentSpeed = Math.hypot(logo.velocityX, logo.velocityY);

    logo.speed = speed;
    if (state.initialized && !state.gravityEnabled && logo.throwDuration === 0 && currentSpeed > 0) {
      logo.velocityX = (logo.velocityX / currentSpeed) * speed;
      logo.velocityY = (logo.velocityY / currentSpeed) * speed;
    }
  }

  // Traces the visible PNG alpha into a deliberately low-detail grid of opaque strips. These
  // strips become Matter compound parts: transparent image space is never a collision surface.
  function prepareLogoCollisionRegions(logo) {
    const image = logo.element.querySelector(SELECTORS.image);

    if (logo.collisionRegions || !image?.complete || !image.naturalWidth || !image.naturalHeight) {
      return;
    }
    const canvas = document.createElement("canvas");

    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const context = canvas.getContext("2d", { willReadFrequently: true });

    if (!context) {
      return;
    }
    try {
      context.drawImage(image, 0, 0);
      const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
      // This grid is used only for cached wall-edge points. Actual logo contact below reads
      // the full source alpha mask, so transparent source pixels never become solid tiles.
      const columns = 512;
      const rows = Math.max(8, Math.round((canvas.height / canvas.width) * columns));
      const cells = new Uint8Array(columns * rows);
      const alphaMask = new Uint8Array(canvas.width * canvas.height);

      for (let y = 0; y < canvas.height; y += 1) {
        const row = Math.min(rows - 1, Math.floor((y / canvas.height) * rows));

        for (let x = 0; x < canvas.width; x += 1) {
          const index = (y * canvas.width) + x;
          const alpha = pixels[(index * 4) + 3];

          alphaMask[index] = alpha;
          if (alpha <= 16) {
            continue;
          }
          const column = Math.min(columns - 1, Math.floor((x / canvas.width) * columns));

          cells[(row * columns) + column] = 1;
        }
      }
      const regions = [];
      let active = new Map();

      for (let row = 0; row < rows; row += 1) {
        const spans = [];
        let start = -1;

        for (let column = 0; column <= columns; column += 1) {
          const opaque = column < columns && cells[(row * columns) + column] === 1;

          if (opaque && start < 0) {
            start = column;
          } else if (!opaque && start >= 0) {
            spans.push({ end: column, start });
            start = -1;
          }
        }
        const next = new Map();

        spans.forEach((span) => {
          const key = span.start + ":" + span.end;
          const previous = active.get(key);
          const region = previous || { height: 1, start: span.start, top: row, width: span.end - span.start };

          if (previous) {
            region.height += 1;
          }
          next.set(key, region);
        });
        active.forEach((region, key) => {
          if (!next.has(key)) {
            regions.push(region);
          }
        });
        active = next;
      }
      active.forEach((region) => regions.push(region));
      const edgePoints = [];

      for (let row = 0; row < rows; row += 1) {
        for (let column = 0; column < columns; column += 1) {
          if (cells[(row * columns) + column] !== 1) {
            continue;
          }
          const above = row === 0 || cells[((row - 1) * columns) + column] === 0;
          const below = row === rows - 1 || cells[((row + 1) * columns) + column] === 0;
          const left = column === 0 || cells[(row * columns) + column - 1] === 0;
          const right = column === columns - 1 || cells[(row * columns) + column + 1] === 0;

          if (above || below || left || right) {
            edgePoints.push(
              { x: column / columns, y: row / rows },
              { x: (column + 1) / columns, y: row / rows },
              { x: (column + 1) / columns, y: (row + 1) / rows },
              { x: column / columns, y: (row + 1) / rows },
            );
          }
        }
      }
      logo.collisionMask = { alphaMask, height: canvas.height, width: canvas.width };
      logo.collisionGrid = { cells, columns, edgePoints, rows };
      logo.collisionRegions = regions.map((region) => ({
        height: region.height / rows,
        left: region.start / columns,
        top: region.top / rows,
        width: region.width / columns,
      }));
    } catch {
      // If a browser cannot read the image alpha, the regular rectangular fallback remains safe.
      logo.collisionGrid = null;
      logo.collisionMask = null;
      logo.collisionRegions = [];
    }
  }

  // Builds a single Matter compound body from the opaque strips while retaining one coherent logo.
  function createLogoPhysicsBody(Bodies, Body, logo, options) {
    const centerX = logo.x + (logo.width / 2);
    const centerY = logo.y + (logo.height / 2);
    const regions = logo.collisionRegions;

    if (!regions?.length) {
      logo.physicsCenterOffsetX = 0;
      logo.physicsCenterOffsetY = 0;
      return Bodies.rectangle(centerX, centerY, logo.width, logo.height, options);
    }
    const parts = regions.map((region) => Bodies.rectangle(
      logo.x + ((region.left + (region.width / 2)) * logo.width),
      logo.y + ((region.top + (region.height / 2)) * logo.height),
      Math.max(1, region.width * logo.width),
      Math.max(1, region.height * logo.height),
    ));
    const body = Body.create({ ...options, parts });

    logo.physicsCenterOffsetX = body.position.x - centerX;
    logo.physicsCenterOffsetY = body.position.y - centerY;
    logo.element.style.transformOrigin = (logo.width / 2 + logo.physicsCenterOffsetX) + "px "
      + (logo.height / 2 + logo.physicsCenterOffsetY) + "px";
    return body;
  }

  function syncLogoFromPhysicsBody(logo, body) {
    logo.x = body.position.x - (logo.width / 2) - logo.physicsCenterOffsetX;
    logo.y = body.position.y - (logo.height / 2) - logo.physicsCenterOffsetY;
    logo.angle = body.angle * (180 / Math.PI);
  }

  // Measures one logo's viewport travel bounds.
  function measureLogo(logo, viewport, inset) {
    const bounds = logo.element.getBoundingClientRect();

    // Offset dimensions stay stable while the element itself is visually rotated.
    logo.width = logo.element.offsetWidth || bounds.width;
    logo.height = logo.element.offsetHeight || bounds.height;
    logo.maximumX = Math.max(inset, viewport.width - logo.width - inset);
    logo.maximumY = Math.max(inset, viewport.height - logo.height - inset);
  }

  // Returns the four visible corners of a logo's rotated rectangular face.
  function getLogoCorners(logo) {
    const radians = logo.angle * (Math.PI / 180);
    const cosine = Math.cos(radians);
    const sine = Math.sin(radians);
    const centerX = logo.x + (logo.width / 2);
    const centerY = logo.y + (logo.height / 2);
    const halfWidth = logo.width / 2;
    const halfHeight = logo.height / 2;

    return [
      [-halfWidth, -halfHeight],
      [halfWidth, -halfHeight],
      [halfWidth, halfHeight],
      [-halfWidth, halfHeight],
    ].map(([offsetX, offsetY]) => ({
      x: centerX + (offsetX * cosine) - (offsetY * sine),
      y: centerY + (offsetX * sine) + (offsetY * cosine),
    }));
  }

  function projectCorners(corners, axisX, axisY) {
    const values = corners.map((corner) => (corner.x * axisX) + (corner.y * axisY));

    return { maximum: Math.max(...values), minimum: Math.min(...values) };
  }

  // Reads the exact source-image alpha at a transformed screen point. The grid is deliberately
  // not used here: it is only a cached wall-edge accelerator.
  function isOpaqueCollisionPoint(logo, pointX, pointY) {
    const mask = logo.collisionMask;

    if (!mask) {
      return true;
    }
    const radians = logo.angle * (Math.PI / 180);
    const cosine = Math.cos(radians);
    const sine = Math.sin(radians);
    const centerX = logo.x + (logo.width / 2);
    const centerY = logo.y + (logo.height / 2);
    const relativeX = pointX - centerX;
    const relativeY = pointY - centerY;
    const localX = (relativeX * cosine) + (relativeY * sine) + (logo.width / 2);
    const localY = (-relativeX * sine) + (relativeY * cosine) + (logo.height / 2);

    if (localX < 0 || localX >= logo.width || localY < 0 || localY >= logo.height) {
      return false;
    }
    const sourceX = Math.min(mask.width - 1, Math.floor((localX / logo.width) * mask.width));
    const sourceY = Math.min(mask.height - 1, Math.floor((localY / logo.height) * mask.height));

    return mask.alphaMask[(sourceY * mask.width) + sourceX] > 16;
  }

  function collisionGridsOverlap(first, second, firstCorners, secondCorners) {
    if (!first.collisionMask || !second.collisionMask) {
      return true;
    }
    const minimumX = Math.ceil(Math.max(
      Math.min(...firstCorners.map((corner) => corner.x)),
      Math.min(...secondCorners.map((corner) => corner.x)),
    ));
    const maximumX = Math.floor(Math.min(
      Math.max(...firstCorners.map((corner) => corner.x)),
      Math.max(...secondCorners.map((corner) => corner.x)),
    ));
    const minimumY = Math.ceil(Math.max(
      Math.min(...firstCorners.map((corner) => corner.y)),
      Math.min(...secondCorners.map((corner) => corner.y)),
    ));
    const maximumY = Math.floor(Math.min(
      Math.max(...firstCorners.map((corner) => corner.y)),
      Math.max(...secondCorners.map((corner) => corner.y)),
    ));

    for (let y = minimumY; y <= maximumY; y += 1) {
      for (let x = minimumX; x <= maximumX; x += 1) {
        if (isOpaqueCollisionPoint(first, x, y) && isOpaqueCollisionPoint(second, x, y)) {
          return true;
        }
      }
    }
    return false;
  }

  // Uses cached alpha-boundary points for wall contact. Rectangular layout bounds are never
  // used to stop movement.
  function getOpaqueLogoEdges(logo) {
    const points = logo.collisionGrid?.edgePoints;
    // The portal, header, wall and logo collision checks often query the same
    // pose several times in one frame. Recompute only when its inputs change.
    const cached = logo.edgeCache;
    if (cached && cached.points === points && cached.angle === logo.angle
      && cached.width === logo.width && cached.height === logo.height
      && cached.x === logo.x && cached.y === logo.y) {
      return cached.edges;
    }
    const radians = logo.angle * (Math.PI / 180);
    const cosine = Math.cos(radians);
    const sine = Math.sin(radians);
    const centerX = logo.x + (logo.width / 2);
    const centerY = logo.y + (logo.height / 2);

    if (!points?.length) {
      return {
        maximumX: logo.x + logo.width,
        maximumY: logo.y + logo.height,
        minimumX: logo.x,
        minimumY: logo.y,
      };
    }
    const edges = { maximumX: -Infinity, maximumY: -Infinity, minimumX: Infinity, minimumY: Infinity };
    for (const point of points) {
      const offsetX = (point.x - 0.5) * logo.width;
      const offsetY = (point.y - 0.5) * logo.height;
      const x = centerX + (offsetX * cosine) - (offsetY * sine);
      const y = centerY + (offsetX * sine) + (offsetY * cosine);

      edges.maximumX = Math.max(edges.maximumX, x);
      edges.maximumY = Math.max(edges.maximumY, y);
      edges.minimumX = Math.min(edges.minimumX, x);
      edges.minimumY = Math.min(edges.minimumY, y);
    }
    logo.edgeCache = {
      points, edges, angle: logo.angle, width: logo.width, height: logo.height, x: logo.x, y: logo.y,
    };
    return edges;
  }

  function getAlphaTravelBounds(logo, inset) {
    const edges = getOpaqueLogoEdges(logo);
    const region = getAnimationRegion(logo);
    const usesPortal = usesHorizontalPortal();
    const portal = usesPortal ? getHorizontalPortalMetrics(logo) : null;
    const horizontalBounds = usesPortal
      ? {
        minimumX: portal.leftExit,
        maximumX: portal.rightExit,
      }
      : {
        minimumX: region.left + inset - (edges.minimumX - logo.x),
        maximumX: Math.max(
          region.left + inset - (edges.minimumX - logo.x),
          region.right - inset - (edges.maximumX - logo.x),
        ),
      };

    if (usesMobilePlayground()) {
      const minimumY = region.top - (edges.minimumY - logo.y);
      const maximumY = region.bottom - (edges.maximumY - logo.y);

      return {
        ...horizontalBounds,
        maximumY: Math.max(minimumY, maximumY),
        minimumY,
      };
    }

    const minimumY = region.top + inset - (edges.minimumY - logo.y);
    const maximumY = region.bottom - inset - (edges.maximumY - logo.y);

    return {
      ...horizontalBounds,
      maximumY: Math.max(minimumY, maximumY),
      minimumY,
    };
  }

  // Finds the shallowest exit from a single rendered header glyph or menu bar.
  function getHeaderObstacleCollision(logo, horizontalOffset = 0) {
    const sourceEdges = getOpaqueLogoEdges(logo);
    const edges = {
      maximumX: sourceEdges.maximumX + horizontalOffset,
      maximumY: sourceEdges.maximumY,
      minimumX: sourceEdges.minimumX + horizontalOffset,
      minimumY: sourceEdges.minimumY,
    };
    let nearest = null;

    state.headerObstacles.forEach((obstacle) => {
      const top = obstacle.top;
      const bottom = obstacle.bottom;

      if (edges.maximumX <= obstacle.left || edges.minimumX >= obstacle.right
        || edges.maximumY <= top || edges.minimumY >= bottom) {
        return;
      }
      const candidates = [
        { normalX: -1, normalY: 0, overlap: edges.maximumX - obstacle.left },
        { normalX: 1, normalY: 0, overlap: obstacle.right - edges.minimumX },
        { normalX: 0, normalY: -1, overlap: edges.maximumY - top },
        { normalX: 0, normalY: 1, overlap: bottom - edges.minimumY },
      ];
      const exit = candidates.reduce((smallest, candidate) => (
        candidate.overlap < smallest.overlap ? candidate : smallest
      ));

      if (!nearest || exit.overlap < nearest.overlap) {
        nearest = {
          ...exit,
          contactX: clamp((edges.minimumX + edges.maximumX) / 2, obstacle.left, obstacle.right),
          contactY: clamp((edges.minimumY + edges.maximumY) / 2, top, bottom),
          horizontalOffset,
        };
      }
    });
    return nearest;
  }

  // Reflects a logo from live header glyphs, with a small separation and an off-centre spin.
  function resolveHeaderObstacleCollisions(logo) {
    for (let iteration = 0; iteration < 4; iteration += 1) {
      const portalOffset = getPortalRenderOffset(logo);
      const collisions = [getHeaderObstacleCollision(logo)];

      if (portalOffset !== null) {
        collisions.push(getHeaderObstacleCollision(logo, portalOffset));
      }
      const collision = collisions.filter(Boolean).reduce((nearest, candidate) => (
        !nearest || candidate.overlap < nearest.overlap ? candidate : nearest
      ), null);

      if (!collision) {
        return;
      }
      logo.x += collision.normalX * (collision.overlap + 0.25);
      logo.y += collision.normalY * (collision.overlap + 0.25);
      const incomingSpeed = (logo.velocityX * collision.normalX)
        + (logo.velocityY * collision.normalY);

      if (incomingSpeed >= 0) {
        continue;
      }
      const impact = -incomingSpeed;
      const rebound = impact * 1.78;

      logo.velocityX += collision.normalX * rebound;
      logo.velocityY += collision.normalY * rebound;
      applyAngularImpulse(
        logo,
        getImpactSpinContribution(
          logo,
          collision.contactX,
          collision.contactY,
          collision.normalX,
          collision.normalY,
          impact,
          collision.horizontalOffset,
        ),
      );
      preserveCollisionMomentum(logo);
    }
  }

  // Uses SAT so visible, rotated edges collide instead of the logos' unrotated layout boxes.
  function getDirectLogoCollision(first, second) {
    const firstCorners = getLogoCorners(first);
    const secondCorners = getLogoCorners(second);
    const axes = [];
    let smallestOverlap = Number.POSITIVE_INFINITY;
    let normalX = 0;
    let normalY = 0;

    [firstCorners, secondCorners].forEach((corners) => {
      corners.forEach((corner, index) => {
        const next = corners[(index + 1) % corners.length];
        const edgeX = next.x - corner.x;
        const edgeY = next.y - corner.y;
        const length = Math.hypot(edgeX, edgeY) || 1;

        axes.push({ x: -edgeY / length, y: edgeX / length });
      });
    });
    axes.forEach((axis) => {
      const firstProjection = projectCorners(firstCorners, axis.x, axis.y);
      const secondProjection = projectCorners(secondCorners, axis.x, axis.y);
      const overlap = Math.min(firstProjection.maximum, secondProjection.maximum)
        - Math.max(firstProjection.minimum, secondProjection.minimum);

      if (overlap <= 0) {
        smallestOverlap = -1;
        return;
      }
      if (overlap < smallestOverlap) {
        const firstCenterX = first.x + (first.width / 2);
        const firstCenterY = first.y + (first.height / 2);
        const secondCenterX = second.x + (second.width / 2);
        const secondCenterY = second.y + (second.height / 2);
        const direction = ((secondCenterX - firstCenterX) * axis.x)
          + ((secondCenterY - firstCenterY) * axis.y);

        smallestOverlap = overlap;
        normalX = direction >= 0 ? axis.x : -axis.x;
        normalY = direction >= 0 ? axis.y : -axis.y;
      }
    });
    if (smallestOverlap <= 0 || !Number.isFinite(smallestOverlap)) {
      return null;
    }
    if (!collisionGridsOverlap(first, second, firstCorners, secondCorners)) {
      return null;
    }
    const firstContact = firstCorners.reduce((furthest, corner) => (
      ((corner.x * normalX) + (corner.y * normalY))
        > ((furthest.x * normalX) + (furthest.y * normalY)) ? corner : furthest
    ));
    const secondContact = secondCorners.reduce((furthest, corner) => (
      ((corner.x * normalX) + (corner.y * normalY))
        < ((furthest.x * normalX) + (furthest.y * normalY)) ? corner : furthest
    ));

    return {
      contactX: (firstContact.x + secondContact.x) / 2,
      contactY: (firstContact.y + secondContact.y) / 2,
      normalX,
      normalY,
      overlap: smallestOverlap,
    };
  }

  // Includes a logo's currently visible portal companion in every collision query.
  function getLogoCollision(first, second) {
    const firstOffsets = [0];
    const secondOffsets = [0];
    const firstPortalOffset = getPortalRenderOffset(first);
    const secondPortalOffset = getPortalRenderOffset(second);

    if (firstPortalOffset !== null) {
      firstOffsets.push(firstPortalOffset);
    }
    if (secondPortalOffset !== null) {
      secondOffsets.push(secondPortalOffset);
    }
    const firstX = first.x;
    const secondX = second.x;

    for (const firstOffset of firstOffsets) {
      for (const secondOffset of secondOffsets) {
        first.x = firstX + firstOffset;
        second.x = secondX + secondOffset;
        const collision = getDirectLogoCollision(first, second);

        first.x = firstX;
        second.x = secondX;
        if (collision) {
          // Collision points belong to the rendered pieces. Preserve their portal offsets so
          // rotational leverage is always measured from the piece the user can actually see.
          return {
            ...collision,
            firstHorizontalOffset: firstOffset,
            secondHorizontalOffset: secondOffset,
          };
        }
      }
    }
    return null;
  }

  // Returns whether the two visible logo faces overlap.
  function overlaps(first, second) {
    return Boolean(getLogoCollision(first, second));
  }

  // Returns whether two logo boxes meet at the permitted overlap boundary.
  function touchesOrOverlaps(first, second) {
    const allowance = CONFIG.collisionOverlapAllowance;

    return first.x <= second.x + second.width - allowance
      && first.x + first.width >= second.x + allowance
      && first.y <= second.y + second.height - allowance
      && first.y + first.height >= second.y + allowance;
  }

  // Returns the first point where a dragged logo's path meets another logo.
  function getDragCollisionProgress(logo, other, nextX, nextY) {
    const distanceX = nextX - logo.x;
    const distanceY = nextY - logo.y;
    const centerX = (other.x + (other.width / 2)) - (logo.x + (logo.width / 2));
    const centerY = (other.y + (other.height / 2)) - (logo.y + (logo.height / 2));
    const minimumX = other.x - logo.width + CONFIG.collisionOverlapAllowance;
    const maximumX = other.x + other.width - CONFIG.collisionOverlapAllowance;
    const minimumY = other.y - logo.height + CONFIG.collisionOverlapAllowance;
    const maximumY = other.y + other.height - CONFIG.collisionOverlapAllowance;
    const xTimes = getSweepTimes(logo.x, distanceX, minimumX, maximumX);
    const yTimes = getSweepTimes(logo.y, distanceY, minimumY, maximumY);

    if (touchesOrOverlaps(logo, other) && ((distanceX * centerX) + (distanceY * centerY)) <= 0) {
      return null;
    }
    if (!xTimes || !yTimes) {
      return null;
    }
    const entry = Math.max(xTimes.entry, yTimes.entry);
    const exit = Math.min(xTimes.exit, yTimes.exit);

    if (entry > exit || exit < 0 || entry > 1) {
      return null;
    }
    return clamp(entry, 0, 1);
  }

  // Finds the first rotated-edge collision along a gravity-mode drag, preventing tunnelling.
  function getGravityDragCollisionProgress(logo, other, nextX, nextY) {
    const startX = logo.x;
    const startY = logo.y;
    const distanceX = nextX - startX;
    const distanceY = nextY - startY;
    const getCollisionAt = (progress) => {
      logo.x = startX + (distanceX * progress);
      logo.y = startY + (distanceY * progress);
      const collision = getLogoCollision(logo, other);

      logo.x = startX;
      logo.y = startY;
      return collision;
    };
    const initialCollision = getCollisionAt(0);

    if (initialCollision) {
      const movingAway = (distanceX * initialCollision.normalX)
        + (distanceY * initialCollision.normalY) < 0;

      return movingAway ? null : 0;
    }
    let previousProgress = 0;

    for (let step = 1; step <= 24; step += 1) {
      const progress = step / 24;

      if (!getCollisionAt(progress)) {
        previousProgress = progress;
        continue;
      }
      let minimum = previousProgress;
      let maximum = progress;

      for (let iteration = 0; iteration < 10; iteration += 1) {
        const middle = (minimum + maximum) / 2;

        if (getCollisionAt(middle)) {
          maximum = middle;
        } else {
          minimum = middle;
        }
      }
      return minimum;
    }
    return null;
  }

  function isOpaqueLogoInsideViewport(logo, inset) {
    const bounds = getAlphaTravelBounds(logo, inset);

    return logo.x >= bounds.minimumX && logo.x <= bounds.maximumX
      && logo.y >= bounds.minimumY && logo.y <= bounds.maximumY;
  }

  // Finds the final safe point along a direct pointer path before either alpha silhouette touches.
  function getStrictDragProgress(logo, other, nextX, nextY, inset) {
    const startX = logo.x;
    const startY = logo.y;
    const distanceX = nextX - startX;
    const distanceY = nextY - startY;
    const distance = Math.hypot(distanceX, distanceY);
    const blockedAt = (progress) => {
      logo.x = startX + (distanceX * progress);
      logo.y = startY + (distanceY * progress);
      const blocked = !isOpaqueLogoInsideViewport(logo, inset)
        || Boolean(other && getLogoCollision(logo, other));

      logo.x = startX;
      logo.y = startY;
      return blocked;
    };

    if (distance <= 0.0001 || blockedAt(0)) {
      return distance <= 0.0001 ? 1 : 0;
    }
    let safe = 0;
    const steps = Math.max(1, Math.ceil(distance));

    for (let step = 1; step <= steps; step += 1) {
      const progress = step / steps;

      if (!blockedAt(progress)) {
        safe = progress;
        continue;
      }
      let minimum = safe;
      let maximum = progress;

      for (let iteration = 0; iteration < 12; iteration += 1) {
        const middle = (minimum + maximum) / 2;

        if (blockedAt(middle)) {
          maximum = middle;
        } else {
          minimum = middle;
        }
      }
      return minimum;
    }
    return safe;
  }

  // The strict drag path deliberately stops just before silhouettes overlap. Preserve the
  // impending contact so a held logo can still receive a visible, physical-feeling deflection.
  function getRequestedDragCollision(logo, other, nextX, nextY) {
    if (!other) {
      return null;
    }
    const startX = logo.x;
    const startY = logo.y;

    logo.x = nextX;
    logo.y = nextY;
    const collision = getLogoCollision(logo, other);
    logo.x = startX;
    logo.y = startY;
    return collision;
  }

  // Returns entry and exit times for one axis of a swept collision path.
  function getSweepTimes(position, distance, minimum, maximum) {
    if (distance === 0) {
      return position >= minimum && position <= maximum
        ? { entry: -Infinity, exit: Infinity }
        : null;
    }
    const first = (minimum - position) / distance;
    const second = (maximum - position) / distance;

    return { entry: Math.min(first, second), exit: Math.max(first, second) };
  }

  // Returns how much of a translation a logo can make before it reaches an edge.
  function getTravelLimit(logo, distanceX, distanceY) {
    let limit = 1;

    if (distanceX > 0) {
      limit = Math.min(limit, (logo.maximumX - logo.x) / distanceX);
    } else if (distanceX < 0) {
      limit = Math.min(limit, (logo.x - getInset()) / -distanceX);
    }
    if (distanceY > 0) {
      limit = Math.min(limit, (logo.maximumY - logo.y) / distanceY);
    } else if (distanceY < 0) {
      limit = Math.min(limit, (logo.y - getInset()) / -distanceY);
    }
    return clamp(limit, 0, 1);
  }

  // Pushes a touching pair together without letting either mark cross a window edge.
  function pushLogoPair(logo, other, distanceX, distanceY) {
    const limit = Math.min(
      getTravelLimit(logo, distanceX, distanceY),
      getTravelLimit(other, distanceX, distanceY),
    );
    const movementX = distanceX * limit;
    const movementY = distanceY * limit;

    logo.x += movementX;
    logo.y += movementY;
    other.x += movementX;
    other.y += movementY;
  }

  // Picks a randomized starting point that avoids already placed logos when possible.
  function placeLogo(logo, placed, inset) {
    let attempt = 0;

    do {
      logo.x = inset + (Math.random() * (logo.maximumX - inset));
      logo.y = inset + (Math.random() * (logo.maximumY - inset));
      attempt += 1;
    } while (attempt < CONFIG.initialPlacementAttempts && placed.some((other) => overlaps(logo, other)));
  }

  // Returns a randomized coordinate inside the supplied range.
  function getRandomCoordinate(minimum, maximum) {
    return minimum + (Math.random() * Math.max(0, maximum - minimum));
  }

  // Reserves breathing room around the fixed navigation for the opening collision.
  function getOpeningNavigationExclusion() {
    if (!siteNavigation) {
      return null;
    }
    const bounds = siteNavigation.getBoundingClientRect();

    if (bounds.width <= 0 || bounds.height <= 0) {
      return null;
    }
    const viewport = getViewport();
    const clearance = clamp(Math.min(viewport.width, viewport.height) * 0.07, 28, 76);

    return {
      bottom: Math.min(viewport.height, bounds.bottom + clearance),
      left: Math.max(0, bounds.left - clearance),
      right: Math.min(viewport.width, bounds.right + clearance),
      top: Math.max(0, bounds.top - clearance),
    };
  }

  // Returns whether a proposed logo face would hide behind the opening navigation exclusion.
  function overlapsOpeningExclusion(logo, x, y, exclusion) {
    return Boolean(exclusion)
      && x < exclusion.right
      && x + logo.width > exclusion.left
      && y < exclusion.bottom
      && y + logo.height > exclusion.top;
  }

  // Places Alex above Schenk, preserving the top-to-bottom order in every viewport.
  function placeNamesByHeight(alex, schenk, inset) {
    const viewport = getViewport();
    const exclusion = getOpeningNavigationExclusion();
    const target = state.startupThrowSource === "schenk" ? alex : schenk;
    const alexMaximumY = Math.max(inset, Math.min(alex.maximumY, schenk.maximumY - alex.height));
    const minimumDistance = Math.max(
      90,
      Math.min(
        Math.hypot(viewport.width, viewport.height) * 0.38,
        Math.max(alex.width, schenk.width) * 1.35,
      ),
    );
    let bestPlacement = null;

    for (let attempt = 0; attempt < CONFIG.initialPlacementAttempts * 3; attempt += 1) {
      const alexX = getRandomCoordinate(inset, alex.maximumX);
      const alexY = getRandomCoordinate(inset, alexMaximumY);
      const schenkMinimumY = alexY + alex.height;

      if (schenkMinimumY > schenk.maximumY) {
        continue;
      }
      const schenkX = getRandomCoordinate(inset, schenk.maximumX);
      const schenkY = getRandomCoordinate(schenkMinimumY, schenk.maximumY);

      if (overlapsOpeningExclusion(alex, alexX, alexY, exclusion)
        || overlapsOpeningExclusion(schenk, schenkX, schenkY, exclusion)) {
        continue;
      }
      const distance = Math.hypot(
        (schenkX + (schenk.width / 2)) - (alexX + (alex.width / 2)),
        (schenkY + (schenk.height / 2)) - (alexY + (alex.height / 2)),
      );
      const collisionTime = distance / CONFIG.startupThrowSpeed;
      const targetX = target === alex ? alexX : schenkX;
      const targetY = target === alex ? alexY : schenkY;
      const impactX = clamp(
        targetX + (target.velocityX * collisionTime),
        inset,
        target.maximumX,
      );
      const impactY = clamp(
        targetY + (target.velocityY * collisionTime),
        inset,
        target.maximumY,
      );
      const placement = { alexX, alexY, schenkX, schenkY };

      if (overlapsOpeningExclusion(target, impactX, impactY, exclusion)) {
        continue;
      }
      if (distance >= minimumDistance) {
        Object.assign(alex, { x: alexX, y: alexY });
        Object.assign(schenk, { x: schenkX, y: schenkY });
        return;
      }
      if (!bestPlacement || distance > bestPlacement.distance) {
        bestPlacement = { ...placement, distance };
      }
    }
    if (bestPlacement) {
      Object.assign(alex, { x: bestPlacement.alexX, y: bestPlacement.alexY });
      Object.assign(schenk, { x: bestPlacement.schenkX, y: bestPlacement.schenkY });
      return;
    }

    alex.x = getRandomCoordinate(inset, alex.maximumX);
    alex.y = getRandomCoordinate(inset, alexMaximumY);
    schenk.x = getRandomCoordinate(inset, schenk.maximumX);
    const schenkMinimumY = alex.y + alex.height;
    schenk.y = schenkMinimumY <= schenk.maximumY
      ? getRandomCoordinate(schenkMinimumY, schenk.maximumY)
      : schenk.maximumY;
  }

  // Launches both marks toward one another through the same momentum path as released throws.
  function prepareStartupThrow(alex, schenk) {
    if (state.startupThrowPrepared || state.gravityEnabled) {
      return;
    }

    const directionX = (schenk.x + (schenk.width / 2)) - (alex.x + (alex.width / 2));
    const directionY = (schenk.y + (schenk.height / 2)) - (alex.y + (alex.height / 2));
    const distance = Math.hypot(directionX, directionY) || 1;
    const alexLaunchSpeed = CONFIG.startupThrowSpeed;
    const schenkLaunchSpeed = CONFIG.startupThrowSpeed * 0.82;

    alex.velocityX = (directionX / distance) * alexLaunchSpeed;
    alex.velocityY = (directionY / distance) * alexLaunchSpeed;
    schenk.velocityX = (-directionX / distance) * schenkLaunchSpeed;
    schenk.velocityY = (-directionY / distance) * schenkLaunchSpeed;
    [
      [alex, alexLaunchSpeed],
      [schenk, schenkLaunchSpeed],
    ].forEach(([logo, launchSpeed]) => {
      logo.throwDuration = CONFIG.throwRecoveryDuration;
      logo.throwRecoveryDuration = CONFIG.throwRecoveryDuration;
      logo.throwSpeed = launchSpeed;
    });
    state.startupThrowPrepared = true;
  }

  // Sets randomized, non-overlapping positions and shared-speed directions.
  function initializeLogos(inset) {
    const alex = logos.find((logo) => logo.element.dataset.logo === "alex");
    const schenk = logos.find((logo) => logo.element.dataset.logo === "schenk");
    const placed = [];

    logos.forEach((logo) => {
      const speed = getResponsiveLogoSpeed(logo, inset);
      const velocity = getRandomVelocity(speed);

      logo.speed = speed;
      logo.velocityX = velocity.velocityX;
      logo.velocityY = velocity.velocityY;
    });
    if (alex && schenk) {
      state.startupThrowSource = Math.random() < 0.5 ? "alex" : "schenk";
      placeNamesByHeight(alex, schenk, inset);
      prepareStartupThrow(alex, schenk);
    } else {
      logos.forEach((logo) => {
        placeLogo(logo, placed, inset);
        placed.push(logo);
      });
    }
    state.initialized = true;
  }

  // Refreshes size bounds after a layout change.
  function measure() {
    const inset = getInset();
    const viewport = getViewport();
    const settledRigidLogos = new Set();

    if (state.gravityEnabled && state.matterEngine) {
      logos.forEach((logo) => {
        if (isRigidBodyQuiescent(logo)) {
          settledRigidLogos.add(logo);
        }
      });
    }

    logos.forEach((logo) => {
      prepareLogoCollisionRegions(logo);
      measureLogo(logo, viewport, inset);
      logo.baseHeight = logo.height;
      logo.baseWidth = logo.width;
      logo.width = logo.baseWidth * logo.scale;
      logo.height = logo.baseHeight * logo.scale;
      logo.maximumX = Math.max(inset, viewport.width - logo.width - inset);
      logo.maximumY = Math.max(inset, viewport.height - logo.height - inset);
    });
    refreshHeaderObstacles();
    if (!state.initialized) {
      initializeLogos(inset);
    } else {
      logos.forEach((logo) => {
        updateResponsiveLogoSpeed(logo, inset);
        if (state.gravityEnabled) {
          return;
        }
        const bounds = getAlphaTravelBounds(logo, inset);

        logo.x = usesHorizontalPortal()
          ? wrapPortalPosition(logo.x, getHorizontalPortalMetrics(logo))
          : clamp(logo.x, bounds.minimumX, bounds.maximumX);
        const maximumY = bounds.maximumY;

        if (logo.y > maximumY) {
          logo.y = maximumY;
          logo.velocityY = -Math.abs(logo.velocityY);
        } else {
          logo.y = clamp(logo.y, bounds.minimumY, maximumY);
        }
      });
    }
    if (!state.gravityEnabled) {
      logos.forEach((logo) => constrainLogoToWindow(logo, inset));
      stabilizeFloatingLogos(inset);
    }
    if (state.gravityEnabled && state.matterEngine) {
      setupRigidBodyPhysics(inset, viewport);
      settledRigidLogos.forEach((logo) => {
        const body = state.matterBodies.get(logo);

        if (!body) {
          return;
        }
        // Rebuilding walls on resize must not re-kick a logo that was already at rest.
        window.Matter.Body.setVelocity(body, { x: 0, y: 0 });
        window.Matter.Body.setAngularVelocity(body, 0);
      });
    }
    state.needsMeasure = false;
    renderLogos();
  }

  // Uses a fixed-step rigid-body world for the autonomous name-mark motion.
  function setupMatterPhysics(inset, viewport) {
    const Matter = window.Matter;

    if (!Matter) {
      return;
    }
    const { Bodies, Body, Engine, Events, World } = Matter;
    const engine = Engine.create({
      enableSleeping: false,
      gravity: { x: 0, y: 0, scale: 0 },
      positionIterations: 8,
      velocityIterations: 6,
      constraintIterations: 2,
    });
    const thickness = CONFIG.matterWallThickness;
    const wallOptions = {
      friction: 0,
      frictionStatic: 0,
      isStatic: true,
      restitution: CONFIG.matterRestitution,
    };
    const walls = [
      Bodies.rectangle(viewport.width / 2, inset - (thickness / 2), viewport.width + (thickness * 2), thickness, wallOptions),
      Bodies.rectangle(viewport.width / 2, viewport.height - inset + (thickness / 2), viewport.width + (thickness * 2), thickness, wallOptions),
      Bodies.rectangle(inset - (thickness / 2), viewport.height / 2, thickness, viewport.height + (thickness * 2), wallOptions),
      Bodies.rectangle(viewport.width - inset + (thickness / 2), viewport.height / 2, thickness, viewport.height + (thickness * 2), wallOptions),
    ];

    state.matterBodies = new Map();
    logos.forEach((logo) => {
      const body = createLogoPhysicsBody(Bodies, Body, logo, {
          chamfer: { radius: Math.min(logo.width, logo.height) * 0.18 },
          friction: 0.02,
          frictionAir: 0,
          frictionStatic: 0,
          inertia: Infinity,
          restitution: CONFIG.matterRestitution,
          slop: 0.01,
        });
      Body.setMass(body, 1);
      Body.setVelocity(body, {
        x: logo.velocityX / 60,
        y: logo.velocityY / 60,
      });
      const initialSpeed = Math.hypot(logo.velocityX, logo.velocityY) || 1;

      logo.headingX = logo.velocityX / initialSpeed;
      logo.headingY = logo.velocityY / initialSpeed;
      state.matterBodies.set(logo, body);
    });
    World.add(engine.world, [...walls, ...state.matterBodies.values()]);
    state.matterAccumulator = 0;
    state.matterEngine = engine;
  }

  // Limits extreme throws and restores the minimum cruise speed before a logo can visibly stall.
  function stabilizeMatterVelocity(logo, body, elapsed) {
    const Matter = window.Matter;
    const currentSpeed = Math.hypot(body.velocity.x, body.velocity.y);
    const cruiseSpeed = logo.speed / 60;
    const minimumSpeed = cruiseSpeed * CONFIG.matterMinimumSpeedScale;
    const maximumSpeed = cruiseSpeed * CONFIG.matterMaximumSpeedScale;

    if (currentSpeed <= 0.0001) {
      Matter.Body.setVelocity(body, {
        x: logo.headingX * minimumSpeed,
        y: logo.headingY * minimumSpeed,
      });
      logo.velocityX = logo.headingX * minimumSpeed * 60;
      logo.velocityY = logo.headingY * minimumSpeed * 60;
      return;
    }

    logo.velocityX = body.velocity.x * 60;
    logo.velocityY = body.velocity.y * 60;
    logo.headingX = body.velocity.x / currentSpeed;
    logo.headingY = body.velocity.y / currentSpeed;
    if (logo.throwDuration > 0) {
      settleLogoMomentum(logo, elapsed);
    }
    let targetSpeed = currentSpeed;

    if (logo.throwDuration > 0) {
      targetSpeed = clamp(Math.hypot(logo.velocityX, logo.velocityY) / 60, minimumSpeed, maximumSpeed);
    } else if (currentSpeed > maximumSpeed) {
      targetSpeed = maximumSpeed;
    } else if (currentSpeed < minimumSpeed) {
      targetSpeed = minimumSpeed;
    } else {
      return;
    }

    Matter.Body.setVelocity(body, {
      x: (body.velocity.x / currentSpeed) * targetSpeed,
      y: (body.velocity.y / currentSpeed) * targetSpeed,
    });
  }

  // Applies a bounded release velocity to a Matter body while keeping its travel direction.
  function setMatterReleaseVelocity(logo, body) {
    const currentSpeed = Math.hypot(logo.velocityX, logo.velocityY);
    const cruiseSpeed = logo.speed / 60;
    const minimumSpeed = cruiseSpeed * CONFIG.matterMinimumSpeedScale;
    const maximumSpeed = cruiseSpeed * CONFIG.matterMaximumSpeedScale;
    const targetSpeed = clamp(currentSpeed / 60, minimumSpeed, maximumSpeed);

    if (currentSpeed <= 0.0001) {
      logo.velocityX = logo.headingX * minimumSpeed * 60;
      logo.velocityY = logo.headingY * minimumSpeed * 60;
      window.Matter.Body.setVelocity(body, {
        x: logo.headingX * minimumSpeed,
        y: logo.headingY * minimumSpeed,
      });
      return;
    }
    window.Matter.Body.setVelocity(body, {
      x: (logo.velocityX / currentSpeed) * targetSpeed,
      y: (logo.velocityY / currentSpeed) * targetSpeed,
    });
  }

  // Guarantees that a post-collision body leaves walls or another mark instead of remaining at rest.
  function ensureMatterMotion(logo, body, inset, viewport) {
    const minimumSpeed = (logo.speed / 60) * CONFIG.matterMinimumSpeedScale;
    const currentSpeed = Math.hypot(body.velocity.x, body.velocity.y);

    if (currentSpeed >= minimumSpeed) {
      logo.headingX = body.velocity.x / currentSpeed;
      logo.headingY = body.velocity.y / currentSpeed;
      return;
    }
    let headingX = logo.headingX;
    let headingY = logo.headingY;
    const wallEscapeDistance = CONFIG.matterWallEscapeDistance;
    const wallMinimumNormal = CONFIG.matterWallMinimumNormal;
    const otherLogo = logos.find((candidate) => {
      const otherBody = state.matterBodies.get(candidate);

      return candidate !== logo && otherBody
        && body.bounds.min.x < otherBody.bounds.max.x
        && body.bounds.max.x > otherBody.bounds.min.x
        && body.bounds.min.y < otherBody.bounds.max.y
        && body.bounds.max.y > otherBody.bounds.min.y;
    });
    const otherBody = otherLogo ? state.matterBodies.get(otherLogo) : null;

    if (otherBody) {
      const awayX = body.position.x - otherBody.position.x;
      const awayY = body.position.y - otherBody.position.y;
      const awayLength = Math.hypot(awayX, awayY);

      if (awayLength > 0.0001) {
        headingX = awayX / awayLength;
        headingY = awayY / awayLength;
      }
    }
    if (body.bounds.min.x <= inset + wallEscapeDistance) {
      headingX = Math.max(Math.abs(headingX), wallMinimumNormal);
    } else if (body.bounds.max.x >= viewport.width - inset - wallEscapeDistance) {
      headingX = -Math.max(Math.abs(headingX), wallMinimumNormal);
    }
    if (body.bounds.min.y <= inset + wallEscapeDistance) {
      headingY = Math.max(Math.abs(headingY), wallMinimumNormal);
    } else if (body.bounds.max.y >= viewport.height - inset - wallEscapeDistance) {
      headingY = -Math.max(Math.abs(headingY), wallMinimumNormal);
    }
    const headingLength = Math.hypot(headingX, headingY) || 1;

    headingX /= headingLength;
    headingY /= headingLength;
    logo.headingX = headingX;
    logo.headingY = headingY;
    window.Matter.Body.setPosition(body, {
      x: clamp(
        body.position.x,
        inset + (logo.width / 2) + wallEscapeDistance,
        viewport.width - inset - (logo.width / 2) - wallEscapeDistance,
      ),
      y: clamp(
        body.position.y,
        inset + (logo.height / 2) + wallEscapeDistance,
        viewport.height - inset - (logo.height / 2) - wallEscapeDistance,
      ),
    });
    window.Matter.Body.setVelocity(body, {
      x: headingX * minimumSpeed,
      y: headingY * minimumSpeed,
    });
  }

  // Steps the physics world at a stable rate and copies body motion back to the DOM marks.
  function advanceMatterPhysics(elapsed) {
    const Matter = window.Matter;

    if (!Matter || !state.matterEngine) {
      return false;
    }
    const inset = getInset();
    const viewport = getViewport();

    state.matterAccumulator += elapsed * 1000;
    while (state.matterAccumulator >= CONFIG.matterStepMilliseconds) {
      logos.forEach((logo) => {
        const body = state.matterBodies.get(logo);

        if (body && logo !== state.draggedLogo) {
          stabilizeMatterVelocity(logo, body, CONFIG.matterStepMilliseconds / 1000);
        }
      });
      Matter.Engine.update(state.matterEngine, CONFIG.matterStepMilliseconds);
      logos.forEach((logo) => {
        const body = state.matterBodies.get(logo);

        if (body && logo !== state.draggedLogo) {
          ensureMatterMotion(logo, body, inset, viewport);
        }
      });
      state.matterAccumulator -= CONFIG.matterStepMilliseconds;
    }
    logos.forEach((logo) => {
      const body = state.matterBodies.get(logo);

      if (!body || logo === state.draggedLogo) {
        return;
      }
      syncLogoFromPhysicsBody(logo, body);
      logo.velocityX = body.velocity.x * 60;
      logo.velocityY = body.velocity.y * 60;
    });
    return true;
  }

  // Builds the single rigid-body world used for both drifting and gravity interactions.
  function setupRigidBodyPhysics(inset, viewport) {
    const Matter = window.Matter;

    if (!Matter) {
      return false;
    }
    const { Bodies, Body, Engine, Events, World } = Matter;
    const engine = Engine.create({
      enableSleeping: true,
      gravity: { x: 0, y: CONFIG.matterGravityStrength, scale: 0.001 },
      positionIterations: 14,
      velocityIterations: 10,
      constraintIterations: 4,
    });
    const thickness = 120;
    const wallOptions = {
      friction: 0.85,
      frictionStatic: 1.2,
      isStatic: true,
      restitution: CONFIG.gravityImpactRestitution,
    };
    const walls = [
      Bodies.rectangle(viewport.width / 2, inset - (thickness / 2), viewport.width + (thickness * 2), thickness, wallOptions),
      Bodies.rectangle(viewport.width / 2, viewport.height - inset + (thickness / 2), viewport.width + (thickness * 2), thickness, wallOptions),
      Bodies.rectangle(inset - (thickness / 2), viewport.height / 2, thickness, viewport.height + (thickness * 2), wallOptions),
      Bodies.rectangle(viewport.width - inset + (thickness / 2), viewport.height / 2, thickness, viewport.height + (thickness * 2), wallOptions),
    ];

    state.matterBodies = new Map();
    logos.forEach((logo) => {
      const body = createLogoPhysicsBody(Bodies, Body, logo, {
          friction: 0.02,
          frictionAir: 0,
          frictionStatic: 0.02,
          restitution: CONFIG.gravityImpactRestitution,
          slop: 0.01,
        });

      Body.setAngle(body, logo.angle * (Math.PI / 180));
      Body.setVelocity(body, { x: logo.velocityX / 60, y: logo.velocityY / 60 });
      state.matterBodies.set(logo, body);
    });
    World.add(engine.world, [...walls, ...state.matterBodies.values()]);
    state.matterEngine = engine;
    state.matterWalls = walls;
    state.matterAccumulator = 0;
    Events.on(engine, "collisionStart", (event) => {
      event.pairs.forEach((pair) => {
        const logo = logos.find((candidate) => (
          state.matterBodies.get(candidate) === pair.bodyA
          || state.matterBodies.get(candidate) === pair.bodyB
        ));
        const other = logo && (state.matterBodies.get(logo) === pair.bodyA
          ? pair.bodyB
          : pair.bodyA);

        if (logo && logo.gravityThrowActive && state.matterWalls.includes(other)) {
          logo.gravityEdgeReboundFrames = CONFIG.gravityEdgeReboundFrames;
        }
      });
    });
    configureRigidBodyMode();
    return true;
  }

  // Switches the same world between playful floating and high-friction, sleeping gravity.
  function configureRigidBodyMode() {
    const Matter = window.Matter;

    if (!Matter || !state.matterEngine) {
      return;
    }
    const gravityOn = state.gravityEnabled;

    state.matterEngine.gravity.y = gravityOn ? CONFIG.matterGravityStrength : 0;
    state.matterEngine.gravity.scale = 0.001;
    state.matterWalls.forEach((wall, index) => {
      const isSideWall = index >= 2;

      wall.friction = gravityOn && !isSideWall ? 0.85 : 0;
      wall.frictionStatic = gravityOn && !isSideWall ? 1.2 : 0;
      wall.restitution = gravityOn ? CONFIG.gravityImpactRestitution : 0.78;
    });
    logos.forEach((logo) => {
      const body = state.matterBodies.get(logo);

      if (!body) {
        return;
      }
      body.friction = gravityOn ? 0.82 : 0.02;
      body.frictionStatic = gravityOn ? 1.25 : 0.02;
      body.frictionAir = gravityOn ? 0.003 : 0;
      body.restitution = gravityOn ? CONFIG.gravityImpactRestitution : 0.72;
      Matter.Sleeping.set(body, false);
      if (gravityOn) {
        Matter.Body.setVelocity(body, { x: body.velocity.x * 0.25, y: Math.max(0.5, body.velocity.y) });
        const rotationDirection = logo.element.dataset.logo === "alex" ? 1 : -1;

        Matter.Body.setAngularVelocity(
          body,
          body.angularVelocity + (rotationDirection * CONFIG.gravityDropAngularVelocity),
        );
      }
    });
  }

  // Enforces the portfolio-specific rule that Schenk always remains beneath Alex.
  function enforceRigidLogoOrder() {
    const Matter = window.Matter;
    const alex = logos.find((logo) => logo.element.dataset.logo === "alex");
    const schenk = logos.find((logo) => logo.element.dataset.logo === "schenk");
    const alexBody = alex && state.matterBodies.get(alex);
    const schenkBody = schenk && state.matterBodies.get(schenk);

    if (!Matter || !alexBody || !schenkBody) {
      return;
    }
    // Ordinary contact is resolved by Matter. Intervene only if Alex's center has genuinely
    // crossed beneath Schenk's; touching faces must never be treated as a crossing.
    if (alexBody.position.y < schenkBody.position.y) {
      return;
    }
    const alexLowerExtent = alexBody.bounds.max.y - alexBody.position.y;
    const schenkUpperExtent = schenkBody.position.y - schenkBody.bounds.min.y;
    const safeAlexY = schenkBody.position.y - schenkUpperExtent - alexLowerExtent
      - CONFIG.gravityOrderClearance;

    // Matter owns all collision velocity. This rare safety correction preserves ordering without
    // manufacturing lift, a bounce, or a second contact response.
    Matter.Body.setPosition(alexBody, {
      x: alexBody.position.x,
      y: safeAlexY,
    });
  }

  // The rigid-body walls keep collisions natural; this final pass guarantees the rotated visual face
  // itself can never render beyond the viewport, even during a high-speed physics step.
  function constrainRigidLogoToViewport(logo, inset) {
    const Matter = window.Matter;
    const body = state.matterBodies.get(logo);

    if (!Matter || !body) {
      return;
    }
    syncLogoFromPhysicsBody(logo, body);
    constrainGravityRotation(logo, inset);
    const bounds = getGravityBounds(logo, inset);
    const nextX = clamp(logo.x, bounds.minimumX, bounds.maximumX);
    const nextY = clamp(logo.y, bounds.minimumY, bounds.maximumY);
    const hitVerticalEdge = nextX !== logo.x;
    const hitHorizontalEdge = nextY !== logo.y;

    if (logo.angle !== body.angle * (180 / Math.PI)) {
      Matter.Body.setAngle(body, logo.angle * (Math.PI / 180));
    }
    if (hitVerticalEdge || hitHorizontalEdge) {
      const movingOutwardHorizontally = hitVerticalEdge
        && ((nextX > logo.x && body.velocity.x > 0) || (nextX < logo.x && body.velocity.x < 0));
      const movingOutwardVertically = hitHorizontalEdge
        && ((nextY > logo.y && body.velocity.y > 0) || (nextY < logo.y && body.velocity.y < 0));
      const preserveRebound = logo.gravityEdgeReboundFrames > 0;
      Matter.Body.setPosition(body, {
        x: nextX + (logo.width / 2),
        y: nextY + (logo.height / 2),
      });
      Matter.Body.setVelocity(body, {
        x: preserveRebound ? body.velocity.x : (movingOutwardHorizontally ? 0 : body.velocity.x),
        y: preserveRebound ? body.velocity.y : (movingOutwardVertically ? 0 : body.velocity.y),
      });
      if (!preserveRebound && (movingOutwardHorizontally || movingOutwardVertically)) {
        Matter.Body.setAngularVelocity(body, 0);
      }
    }
  }

  // Applies strong tangential resistance only after a rebound has ended, so marks grip instead of slide.
  function applyRigidContactFriction(inset, viewport, elapsed) {
    const alex = logos.find((logo) => logo.element.dataset.logo === "alex");
    const schenk = logos.find((logo) => logo.element.dataset.logo === "schenk");
    const Matter = window.Matter;

    if (!Matter || !alex || !schenk) {
      return;
    }
    const dampSurfaceMotion = (logo) => {
      const body = state.matterBodies.get(logo);
      const support = getRigidLogoSupport(logo, inset, viewport);

      if (!body || !support.floorContact || body.velocity.y < -CONFIG.gravityImpactBounceThreshold) {
        return;
      }
      Matter.Body.setVelocity(body, {
        x: body.velocity.x * Math.exp(-CONFIG.gravitySurfaceSlidingDamping * elapsed),
        y: body.velocity.y,
      });
    };
    dampSurfaceMotion(alex);
    dampSurfaceMotion(schenk);

    const stackSupport = hasRigidLogoSupport(alex, schenk)
      || hasRigidBridgeSupport(alex, schenk, inset, viewport);

    if (!stackSupport) {
      return;
    }
    const alexBody = state.matterBodies.get(alex);
    const schenkBody = state.matterBodies.get(schenk);

    if (!alexBody || !schenkBody || alexBody.velocity.y < -CONFIG.gravityImpactBounceThreshold) {
      return;
    }
    const sharedVelocityX = (alexBody.velocity.x + schenkBody.velocity.x) / 2;
    const blend = 1 - Math.exp(-CONFIG.gravityStackSlidingDamping * elapsed);

    Matter.Body.setVelocity(alexBody, {
      x: alexBody.velocity.x + ((sharedVelocityX - alexBody.velocity.x) * blend),
      y: alexBody.velocity.y,
    });
    Matter.Body.setVelocity(schenkBody, {
      x: schenkBody.velocity.x + ((sharedVelocityX - schenkBody.velocity.x) * blend),
      y: schenkBody.velocity.y,
    });
  }

  // A body may sleep only when its weight is genuinely carried by the floor, a wall-and-floor
  // corner, or the other logo. A single point touch is deliberately not considered a rest.
  function getRigidLogoSupport(logo, inset, viewport) {
    const body = state.matterBodies.get(logo);

    if (!body) {
      return { floor: false, leftWall: false, rightWall: false };
    }
    const pose = {
      angle: body.angle * (180 / Math.PI),
      height: logo.height,
      width: logo.width,
      x: body.position.x - (logo.width / 2) - logo.physicsCenterOffsetX,
      y: body.position.y - (logo.height / 2) - logo.physicsCenterOffsetY,
    };
    const corners = getLogoCorners(pose);
    const minimumX = Math.min(...corners.map((corner) => corner.x));
    const maximumX = Math.max(...corners.map((corner) => corner.x));
    const maximumY = Math.max(...corners.map((corner) => corner.y));
    const tolerance = CONFIG.gravitySupportTolerance;
    const leftWall = minimumX <= inset + tolerance;
    const rightWall = maximumX >= viewport.width - inset - tolerance;
    const touchingFloor = maximumY >= viewport.height - inset - tolerance;
    const isNearLevel = Math.abs(pose.angle) <= CONFIG.gravityStableFloorAngle;
    const floorCorners = corners.filter((corner) => maximumY - corner.y <= tolerance);
    const floorContactX = floorCorners.reduce((total, corner) => total + corner.x, 0)
      / Math.max(floorCorners.length, 1);

    return {
      floor: touchingFloor && (isNearLevel || leftWall || rightWall),
      floorContact: touchingFloor,
      floorContactX,
      leftWall,
      rightWall,
    };
  }

  // Returns the actual (or near) contact geometry between two rotated logo faces.
  function getRigidLogoContact(upper, lower) {
    const upperBody = state.matterBodies.get(upper);
    const lowerBody = state.matterBodies.get(lower);

    if (!upperBody || !lowerBody) {
      return null;
    }
    const upperPose = {
      angle: upperBody.angle * (180 / Math.PI),
      height: upper.height,
      width: upper.width,
      x: upperBody.position.x - (upper.width / 2),
      y: upperBody.position.y - (upper.height / 2),
    };
    const lowerPose = {
      angle: lowerBody.angle * (180 / Math.PI),
      height: lower.height,
      width: lower.width,
      x: lowerBody.position.x - (lower.width / 2),
      y: lowerBody.position.y - (lower.height / 2),
    };
    const upperCorners = getLogoCorners(upperPose);
    const lowerCorners = getLogoCorners(lowerPose);
    const upperBottom = Math.max(...upperCorners.map((corner) => corner.y));
    const lowerTop = Math.min(...lowerCorners.map((corner) => corner.y));
    const upperMinimumX = Math.min(...upperCorners.map((corner) => corner.x));
    const upperMaximumX = Math.max(...upperCorners.map((corner) => corner.x));
    const lowerMinimumX = Math.min(...lowerCorners.map((corner) => corner.x));
    const lowerMaximumX = Math.max(...lowerCorners.map((corner) => corner.x));
    const supportMinimumX = Math.max(upperMinimumX, lowerMinimumX);
    const supportMaximumX = Math.min(upperMaximumX, lowerMaximumX);
    const supportWidth = supportMaximumX - supportMinimumX;
    const collision = getLogoCollision(upperPose, lowerPose);
    const touching = Boolean(collision)
      || (Math.abs(lowerTop - upperBottom) <= CONFIG.gravitySupportTolerance && supportWidth >= 0);

    if (!touching) {
      return null;
    }
    return {
      contactX: collision
        ? collision.contactX
        : clamp(upperBody.position.x, supportMinimumX, supportMaximumX),
      supportWidth,
    };
  }

  // A logo can support another only through a broad, nearly level upper face beneath its center.
  function hasRigidLogoSupport(upper, lower) {
    const upperBody = state.matterBodies.get(upper);
    const lowerBody = state.matterBodies.get(lower);

    if (!upperBody || !lowerBody) {
      return false;
    }
    const upperPose = {
      angle: upperBody.angle * (180 / Math.PI),
      height: upper.height,
      width: upper.width,
      x: upperBody.position.x - (upper.width / 2),
      y: upperBody.position.y - (upper.height / 2),
    };
    const lowerPose = {
      angle: lowerBody.angle * (180 / Math.PI),
      height: lower.height,
      width: lower.width,
      x: lowerBody.position.x - (lower.width / 2),
      y: lowerBody.position.y - (lower.height / 2),
    };
    const upperCorners = getLogoCorners(upperPose);
    const lowerCorners = getLogoCorners(lowerPose);
    const upperBottom = Math.max(...upperCorners.map((corner) => corner.y));
    const lowerTop = Math.min(...lowerCorners.map((corner) => corner.y));
    const upperMinimumX = Math.min(...upperCorners.map((corner) => corner.x));
    const upperMaximumX = Math.max(...upperCorners.map((corner) => corner.x));
    const lowerMinimumX = Math.min(...lowerCorners.map((corner) => corner.x));
    const lowerMaximumX = Math.max(...lowerCorners.map((corner) => corner.x));
    const supportMinimumX = Math.max(upperMinimumX, lowerMinimumX);
    const supportMaximumX = Math.min(upperMaximumX, lowerMaximumX);
    const supportWidth = supportMaximumX - supportMinimumX;
    const upperCenterX = upperBody.position.x;
    const requiredWidth = Math.min(upper.width, lower.width) * CONFIG.gravityLogoSupportFraction;

    return Math.abs(lowerTop - upperBottom) <= CONFIG.gravitySupportTolerance
      && Math.abs(upperPose.angle) <= CONFIG.gravityStableFloorAngle
      && supportWidth >= requiredWidth
      && upperCenterX >= supportMinimumX
      && upperCenterX <= supportMaximumX;
  }

  // A tilted logo can rest if its two ends are supported by the floor and the other logo.
  function hasRigidBridgeSupport(upper, lower, inset, viewport) {
    const upperBody = state.matterBodies.get(upper);
    const floorSupport = getRigidLogoSupport(upper, inset, viewport);
    const logoContact = getRigidLogoContact(upper, lower);

    if (!upperBody || !floorSupport.floorContact || !logoContact) {
      return false;
    }
    const floorOffset = floorSupport.floorContactX - upperBody.position.x;
    const logoOffset = logoContact.contactX - upperBody.position.x;
    const minimumSpan = upper.width * CONFIG.gravityBridgeSupportFraction;

    return floorOffset * logoOffset < 0
      && Math.abs(floorSupport.floorContactX - logoContact.contactX) >= minimumSpan;
  }

  // Stops gravity-mode spin at ±45° without changing linear collision motion.
  function constrainRigidLogoRotation(logo) {
    const Matter = window.Matter;
    const body = state.matterBodies.get(logo);

    if (!Matter || !body) {
      return;
    }
    const limit = CONFIG.gravityRotationLimit * (Math.PI / 180);

    if (body.angle > limit) {
      Matter.Body.setAngle(body, limit);
      Matter.Body.setAngularVelocity(body, Math.min(0, body.angularVelocity));
    } else if (body.angle < -limit) {
      Matter.Body.setAngle(body, -limit);
      Matter.Body.setAngularVelocity(body, Math.max(0, body.angularVelocity));
    }
  }

  // Pushes a precarious body out of a false equilibrium instead of allowing Matter to sleep it.
  function destabilizeRigidPerch(logo) {
    const Matter = window.Matter;
    const body = state.matterBodies.get(logo);

    if (!Matter || !body || logo === state.draggedLogo) {
      return;
    }
    const pose = {
      angle: body.angle * (180 / Math.PI),
      height: logo.height,
      width: logo.width,
      x: body.position.x - (logo.width / 2) - logo.physicsCenterOffsetX,
      y: body.position.y - (logo.height / 2) - logo.physicsCenterOffsetY,
    };
    const lowestCorner = getLogoCorners(pose).reduce((lowest, corner) => (
      corner.y > lowest.y ? corner : lowest
    ));
    const tipDirection = Math.sign(body.position.x - lowestCorner.x)
      || Math.sign(body.angle)
      || 1;

    Matter.Sleeping.set(body, false);
    Matter.Body.setVelocity(body, {
      x: body.velocity.x,
      y: Math.max(body.velocity.y, CONFIG.gravityPerchMinimumFallSpeed),
    });
    Matter.Body.setAngularVelocity(
      body,
      body.angularVelocity + (tipDirection * CONFIG.gravityPerchRotationNudge),
    );
  }

  // Anti-perch corrections are allowed only after ordinary falling and bounce motion has ended.
  function isRigidBodyQuiescent(logo) {
    const body = state.matterBodies.get(logo);

    return Boolean(body)
      && Math.hypot(body.velocity.x, body.velocity.y) <= CONFIG.gravityPerchVelocityThreshold
      && Math.abs(body.angularVelocity) <= CONFIG.gravityPerchVelocityThreshold;
  }

  // Enforces a complete support chain: Schenk must be grounded, and Alex may rest on Schenk only
  // after Schenk is grounded. This removes all unsupported, balanced-looking settle states.
  function enforceRigidGravitySupport(inset, viewport) {
    const alex = logos.find((logo) => logo.element.dataset.logo === "alex");
    const schenk = logos.find((logo) => logo.element.dataset.logo === "schenk");

    if (!alex || !schenk) {
      return;
    }
    const schenkSupport = getRigidLogoSupport(schenk, inset, viewport);
    const schenkIsSupported = schenkSupport.floor;

    if (!schenkIsSupported && isRigidBodyQuiescent(schenk)) {
      destabilizeRigidPerch(schenk);
    }
    const alexSupport = getRigidLogoSupport(alex, inset, viewport);
    const alexIsSupported = alexSupport.floor
      || (schenkIsSupported && (hasRigidLogoSupport(alex, schenk)
        || hasRigidBridgeSupport(alex, schenk, inset, viewport)));

    if (!alexIsSupported && isRigidBodyQuiescent(alex)) {
      destabilizeRigidPerch(alex);
    }
  }

  // Checks support only after a body has been still for several solved physics frames, avoiding
  // the repeated corrective forces that caused the former anti-gravity loop.
  function stabilizeRigidRestingSupport(inset, viewport) {
    logos.forEach((logo) => {
      const body = state.matterBodies.get(logo);

      if (!body) {
        return;
      }
      logo.gravityPerchCooldownFrames = Math.max(0, logo.gravityPerchCooldownFrames - 1);
      const motion = Math.hypot(body.velocity.x, body.velocity.y);

      if (logo === state.draggedLogo || !isRigidBodyQuiescent(logo)) {
        if (motion > 0.6 || Math.abs(body.angularVelocity) > 0.2) {
          logo.gravityPerchResolved = false;
        }
        logo.gravityPerchCheckFrames = 0;
        return;
      }
      const other = logos.find((candidate) => candidate !== logo);
      const floorSupport = getRigidLogoSupport(logo, inset, viewport);
      const hasLogoSupport = other && (hasRigidLogoSupport(logo, other)
        || hasRigidBridgeSupport(logo, other, inset, viewport));

      if (floorSupport.floor || hasLogoSupport) {
        logo.gravityPerchResolved = false;
        logo.gravityPerchCheckFrames = 0;
        return;
      }
      if (logo.gravityPerchResolved) {
        return;
      }
      logo.gravityPerchCheckFrames += 1;
      if (logo.gravityPerchCheckFrames < CONFIG.gravityPerchCheckFrames
        || logo.gravityPerchCooldownFrames > 0) {
        return;
      }
      destabilizeRigidPerch(logo);
      logo.gravityPerchCheckFrames = 0;
      logo.gravityPerchCooldownFrames = CONFIG.gravityPerchCooldownFrames;
      logo.gravityPerchResolved = true;
    });
  }

  // Advances Matter at a fixed cadence and copies its solved positions back into the DOM layer.
  function advanceRigidBodyPhysics(elapsed) {
    const Matter = window.Matter;

    if (!Matter || !state.matterEngine) {
      return false;
    }
    state.matterAccumulator += elapsed * 1000;
    while (state.matterAccumulator >= CONFIG.matterStepMilliseconds) {
      Matter.Engine.update(state.matterEngine, CONFIG.matterStepMilliseconds);
      if (state.gravityEnabled) {
        logos.forEach(constrainRigidLogoRotation);
      }
      if (state.gravityEnabled) {
        const inset = getInset();

        applyRigidContactFriction(inset, getViewport(), CONFIG.matterStepMilliseconds / 1000);
        stabilizeRigidRestingSupport(inset, getViewport());
        logos.forEach((logo) => {
          logo.gravityEdgeReboundFrames = Math.max(0, logo.gravityEdgeReboundFrames - 1);
          const body = state.matterBodies.get(logo);

          if (logo.gravityThrowActive && body
            && Math.hypot(body.velocity.x, body.velocity.y) <= CONFIG.gravityPerchVelocityThreshold
            && Math.abs(body.angularVelocity) <= CONFIG.gravityPerchVelocityThreshold) {
            logo.gravityThrowActive = false;
          }
        });
      }
      if (!state.gravityEnabled) {
        logos.forEach((logo) => {
          const body = state.matterBodies.get(logo);
          const speed = Math.hypot(body.velocity.x, body.velocity.y);
          const targetSpeed = logo.speed / 60;

          if (speed < targetSpeed * 0.7) {
            const velocity = getRandomVelocity(logo.speed);

            Matter.Body.setVelocity(body, { x: velocity.velocityX / 60, y: velocity.velocityY / 60 });
          }
          const maximumAngle = CONFIG.floatRotationLimit * (Math.PI / 180);

          if (body.angle > maximumAngle || body.angle < -maximumAngle) {
            Matter.Body.setAngle(body, clamp(body.angle, -maximumAngle, maximumAngle));
            Matter.Body.setAngularVelocity(body, 0);
          }
        });
      }
      state.matterAccumulator -= CONFIG.matterStepMilliseconds;
    }
    logos.forEach((logo) => {
      const body = state.matterBodies.get(logo);

      if (!body) {
        return;
      }
      if (logo === state.draggedLogo) {
        Matter.Body.setAngle(body, state.dragAngle * (Math.PI / 180));
        Matter.Body.setAngularVelocity(body, 0);
      }
      syncLogoFromPhysicsBody(logo, body);
      logo.velocityX = body.velocity.x * 60;
      logo.velocityY = body.velocity.y * 60;
    });
    return true;
  }

  function startRigidDrag(logo, event) {
    const Matter = window.Matter;
    const body = state.matterBodies.get(logo);

    if (!Matter || !state.matterEngine || !body) {
      return;
    }
    logo.gravityThrowActive = false;
    logo.gravityEdgeReboundFrames = 0;
    const pointer = getPointerWorldPoint(event);

    state.matterDragConstraint = Matter.Constraint.create({
      bodyB: body,
      damping: 0.16,
      length: 0,
      pointA: { x: pointer.x, y: pointer.y },
      pointB: { x: pointer.x - body.position.x, y: pointer.y - body.position.y },
      stiffness: 0.35,
    });
    Matter.World.add(state.matterEngine.world, state.matterDragConstraint);
    Matter.Body.setAngle(body, state.dragAngle * (Math.PI / 180));
    Matter.Body.setAngularVelocity(body, 0);
    Matter.Sleeping.set(body, false);
  }

  function moveRigidDrag(event) {
    if (state.matterDragConstraint) {
      const pointer = getPointerWorldPoint(event);

      state.matterDragConstraint.pointA.x = pointer.x;
      state.matterDragConstraint.pointA.y = pointer.y;
    }
  }

  function finishRigidDrag(logo, isTouchThrow) {
    const Matter = window.Matter;
    const body = state.matterBodies.get(logo);

    if (!Matter || !body) {
      return;
    }
    if (state.matterDragConstraint) {
      Matter.World.remove(state.matterEngine.world, state.matterDragConstraint);
      state.matterDragConstraint = null;
    }
    const speed = Math.hypot(state.dragVelocityX, state.dragVelocityY);

    if (speed > 0) {
      const scale = isTouchThrow ? CONFIG.mobileThrowSpeedScale : CONFIG.throwSpeedScale;
      const maximum = isTouchThrow ? CONFIG.mobileThrowMaximumSpeed : CONFIG.throwMaximumSpeed;
      const releaseSpeed = clamp(speed * scale, CONFIG.minimumMomentumSpeed, maximum);

      Matter.Body.setVelocity(body, {
        x: (state.dragVelocityX / speed) * (releaseSpeed / 60),
        y: (state.dragVelocityY / speed) * (releaseSpeed / 60),
      });
      logo.gravityThrowActive = true;
      const rotationDirection = Math.sign(state.dragVelocityX)
        || (logo.element.dataset.logo === "alex" ? 1 : -1);

      Matter.Body.setAngularVelocity(
        body,
        body.angularVelocity + (rotationDirection * CONFIG.gravityDropAngularVelocity),
      );
    }
  }

  // Stops an interrupted rigid-body drag without converting it into a throw.
  function cancelRigidDrag(logo) {
    const Matter = window.Matter;
    const body = state.matterBodies.get(logo);

    if (!Matter || !body) {
      return;
    }
    if (state.matterDragConstraint) {
      Matter.World.remove(state.matterEngine.world, state.matterDragConstraint);
      state.matterDragConstraint = null;
    }
    Matter.Body.setVelocity(body, { x: 0, y: 0 });
    Matter.Body.setAngularVelocity(body, 0);
    logo.gravityThrowActive = false;
    logo.gravityEdgeReboundFrames = 0;
    Matter.Sleeping.set(body, false);
  }

  // Moves one coordinate and reflects it from its permitted edges.
  function advanceAxis(position, velocity, distance, minimum, maximum) {
    if (!Number.isFinite(position) || !Number.isFinite(velocity) || !Number.isFinite(distance)
      || !Number.isFinite(minimum) || !Number.isFinite(maximum) || minimum >= maximum) {
      return {
        collided: false,
        position: Number.isFinite(minimum) ? minimum : 0,
        velocity: Number.isFinite(velocity) ? velocity : 0,
      };
    }
    const range = maximum - minimum;
    const period = range * 2;
    const unboundedPosition = position + (velocity * distance);
    const phase = ((unboundedPosition - minimum) % period + period) % period;
    const nextPosition = phase <= range
      ? minimum + phase
      : maximum - (phase - range);
    const nextVelocity = phase <= range ? velocity : -velocity;

    return {
      collided: Math.abs(unboundedPosition - nextPosition) > 0.001,
      position: nextPosition,
      velocity: nextVelocity,
    };
  }

  // Finds the nearest equivalent portal coordinate within the current legal travel interval.
  function wrapPortalPosition(position, portal) {
    if (!Number.isFinite(position) || !Number.isFinite(portal.period) || portal.period <= 0) {
      return portal.leftExit;
    }
    const minimumShift = Math.ceil((portal.leftExit - position) / portal.period);
    const maximumShift = Math.floor((portal.rightExit - position) / portal.period);

    if (minimumShift <= maximumShift) {
      const nearestShift = clamp(0, minimumShift, maximumShift);

      return position + (nearestShift * portal.period);
    }
    return clamp(position, portal.leftExit, portal.rightExit);
  }

  // Lets the primary piece exit completely, then continues its linked counterpart from the far edge.
  function advancePortalAxis(logo, distance) {
    const portal = getHorizontalPortalMetrics(logo);
    const unboundedPosition = logo.x + (logo.velocityX * distance);

    return {
      collided: false,
      position: wrapPortalPosition(unboundedPosition, portal),
      velocity: logo.velocityX,
    };
  }

  // The sole floating-mode entry point for angular momentum. A held logo receives its impulse
  // directly as a small pose change because the pointer owns its position; released logos keep
  // the same impulse as angular velocity for the animation loop to carry forward.
  function applyAngularImpulse(logo, impulse) {
    if (!Number.isFinite(impulse) || impulse === 0) {
      return;
    }
    if (!state.gravityEnabled && logo === state.draggedLogo) {
      state.dragAngle = clamp(
        logo.angle + (impulse * CONFIG.dragImpactAngleScale),
        -CONFIG.floatRotationLimit,
        CONFIG.floatRotationLimit,
      );
      logo.angle = state.dragAngle;
      logo.angularVelocity = 0;
      return;
    }
    logo.angularVelocity = clamp(
      logo.angularVelocity + impulse,
      -CONFIG.floatMaximumAngularVelocity,
      CONFIG.floatMaximumAngularVelocity,
    );
  }

  // A glancing wall impact transfers some of the tangential travel into a short, visible turn.
  function applyWallSpin(logo, hitVerticalWall, hitHorizontalWall) {
    if (!hitVerticalWall && !hitHorizontalWall) {
      return;
    }
    let spin = 0;

    if (hitVerticalWall) {
      spin += logo.velocityY * CONFIG.wallRotationImpactScale;
      // A nearly level left/right bounce still needs a light visible turn. The reflected x
      // direction provides a stable sign without adding random rotation at the portal seam.
      spin += (Math.sign(logo.velocityX) || logo.axisNudgeSign) * CONFIG.wallRotationMinimumSpin;
    }
    if (hitHorizontalWall) {
      spin -= logo.velocityX * CONFIG.wallRotationImpactScale;
    }
    applyAngularImpulse(logo, spin * 0.65);
  }

  // Returns the additional visual height introduced by rotating a rectangular wordmark.
  function getRotationVerticalOverflow(logo) {
    const radians = Math.abs(logo.angle) * (Math.PI / 180);
    const rotatedHeight = (Math.abs(Math.sin(radians)) * logo.width)
      + (Math.abs(Math.cos(radians)) * logo.height);

    return Math.max(0, (rotatedHeight - logo.height) / 2);
  }

  function getRotationHorizontalOverflow(logo) {
    const radians = Math.abs(logo.angle) * (Math.PI / 180);
    const rotatedWidth = (Math.abs(Math.cos(radians)) * logo.width)
      + (Math.abs(Math.sin(radians)) * logo.height);

    return Math.max(0, (rotatedWidth - logo.width) / 2);
  }

  // Uses the rotated visual bounds, rather than the unrotated layout box, for every edge.
  function getGravityBounds(logo, inset) {
    const horizontalOverflow = getRotationHorizontalOverflow(logo);
    const verticalOverflow = getRotationVerticalOverflow(logo);
    const minimumX = inset + horizontalOverflow;
    const minimumY = inset + verticalOverflow;

    return {
      maximumX: Math.max(minimumX, logo.maximumX - horizontalOverflow),
      maximumY: Math.max(minimumY, logo.maximumY - verticalOverflow),
      minimumX,
      minimumY,
    };
  }

  // Rotating a very wide mark on a short screen can otherwise make containment impossible.
  function constrainGravityRotation(logo, inset) {
    const availableWidth = logo.maximumX + logo.width - inset;
    const availableHeight = logo.maximumY + logo.height - inset;
    const fitsAtAngle = (angle) => {
      const radians = Math.abs(angle) * (Math.PI / 180);
      const rotatedWidth = (Math.abs(Math.cos(radians)) * logo.width)
        + (Math.abs(Math.sin(radians)) * logo.height);
      const rotatedHeight = (Math.abs(Math.sin(radians)) * logo.width)
        + (Math.abs(Math.cos(radians)) * logo.height);

      return rotatedWidth <= availableWidth && rotatedHeight <= availableHeight;
    };

    if (fitsAtAngle(logo.angle)) {
      return;
    }
    const direction = Math.sign(logo.angle) || 1;
    let minimum = 0;
    let maximum = Math.abs(logo.angle);

    for (let iteration = 0; iteration < 16; iteration += 1) {
      const candidate = (minimum + maximum) / 2;

      if (fitsAtAngle(candidate)) {
        minimum = candidate;
      } else {
        maximum = candidate;
      }
    }
    logo.angle = direction * minimum;
    logo.angularVelocity = 0;
  }

  // Keeps the full rotated face inside the bottom window edge, not just its unrotated box.
  function getGravityFloorY(logo, inset) {
    return getGravityBounds(logo, inset).maximumY;
  }

  // Only a broad, near-level surface below a logo can count as a resting support.
  function getGravitySupport(first, second, normalY, contactX, contactY) {
    if (Math.abs(normalY) < CONFIG.gravitySupportNormal) {
      return null;
    }
    const upper = normalY > 0 ? first : second;
    const lower = upper === first ? second : first;
    const upperCenterX = upper.x + (upper.width / 2);
    const upperCenterY = upper.y + (upper.height / 2);
    const horizontalInset = upper.width * 0.18;

    if (contactY < upperCenterY + (upper.height * 0.08)
      || contactX < upper.x + horizontalInset
      || contactX > upper.x + upper.width - horizontalInset) {
      return null;
    }
    return { lower, upper };
  }

  function constrainGravityLogoToFloor(logo, inset) {
    constrainGravityRotation(logo, inset);
    const bounds = getGravityBounds(logo, inset);
    const wasOutsideHorizontalBounds = logo.x < bounds.minimumX || logo.x > bounds.maximumX;

    logo.x = clamp(logo.x, bounds.minimumX, bounds.maximumX);
    if (wasOutsideHorizontalBounds) {
      logo.velocityX = 0;
      logo.angularVelocity = 0;
    }
    if (logo.y >= bounds.maximumY) {
      logo.y = bounds.maximumY;
      logo.gravitySupported = true;
      if (logo.velocityY > 0) {
        logo.velocityY = 0;
      }
      logo.angularVelocity = 0;
    } else if (logo.y < bounds.minimumY) {
      logo.y = bounds.minimumY;
      if (logo.velocityY < 0) {
        logo.velocityY = 0;
      }
      logo.angularVelocity = 0;
    }
  }

  // Keeps a rotated logo's actual visible outline within every viewport edge in either mode.
  function constrainLogoToWindow(logo, inset) {
    // Gravity uses a rigid body that must always fit in its physical world. Floating marks use
    // alpha-derived travel bounds instead; applying the gravity limiter here was flattening
    // legitimate portal-mode turns immediately after an impact.
    if (state.gravityEnabled) {
      constrainGravityRotation(logo, inset);
    }
    const bounds = state.gravityEnabled
      ? getGravityBounds(logo, inset)
      : getAlphaTravelBounds(logo, inset);
    const previousX = logo.x;
    const previousY = logo.y;

    if (!state.gravityEnabled && usesHorizontalPortal()) {
      const portal = getHorizontalPortalMetrics(logo);

      logo.x = wrapPortalPosition(logo.x, portal);
    } else {
      logo.x = clamp(logo.x, bounds.minimumX, bounds.maximumX);
    }
    logo.y = clamp(logo.y, bounds.minimumY, bounds.maximumY);
    if (logo.x !== previousX && !(usesHorizontalPortal() && !state.gravityEnabled)) {
      logo.velocityX = state.gravityEnabled
        ? 0
        : (previousX < bounds.minimumX ? Math.abs(logo.velocityX) : -Math.abs(logo.velocityX));
      if (state.gravityEnabled) {
        logo.angularVelocity = 0;
      } else {
        applyWallSpin(logo, true, false);
      }
    }
    if (logo.y !== previousY) {
      logo.velocityY = state.gravityEnabled
        ? 0
        : (previousY < bounds.minimumY ? Math.abs(logo.velocityY) : -Math.abs(logo.velocityY));
      if (state.gravityEnabled) {
        logo.angularVelocity = 0;
      } else {
        applyWallSpin(logo, false, true);
      }
    }
  }

  function hasFiniteLogoState(logo) {
    return [
      logo.angle,
      logo.angularVelocity,
      logo.height,
      logo.velocityX,
      logo.velocityY,
      logo.width,
      logo.x,
      logo.y,
    ].every(Number.isFinite) && logo.width > 0 && logo.height > 0;
  }

  // Saves only states that are fully drawable and collision-free, giving recovery a local,
  // continuous fallback instead of a random re-placement.
  function rememberStableLogoPose(logo) {
    logo.lastStablePose = {
      angle: logo.angle,
      angularVelocity: logo.angularVelocity,
      velocityX: logo.velocityX,
      velocityY: logo.velocityY,
      x: logo.x,
      y: logo.y,
    };
  }

  // Restores one mark to its own most recent valid pose, then makes the smallest correction
  // required by the current viewport. This handles malformed touch input and resize edge cases.
  function restoreStableLogoPose(logo, inset) {
    const pose = logo.lastStablePose;

    if (pose) {
      logo.angle = pose.angle;
      logo.angularVelocity = pose.angularVelocity;
      logo.velocityX = pose.velocityX;
      logo.velocityY = pose.velocityY;
      logo.x = pose.x;
      logo.y = pose.y;
    } else {
      const bounds = getAlphaTravelBounds(logo, inset);

      logo.angle = 0;
      logo.angularVelocity = 0;
      logo.x = (bounds.minimumX + bounds.maximumX) / 2;
      logo.y = (bounds.minimumY + bounds.maximumY) / 2;
      logo.velocityX = 0;
      logo.velocityY = 0;
    }
    constrainLogoToWindow(logo, inset);
  }

  // Applies the continuity contract after any direct manipulation, autonomous motion, or resize:
  // a floating logo always has finite geometry, legal bounds, and a non-overlapping stable pose.
  function stabilizeFloatingLogos(inset) {
    if (!state.initialized || state.gravityEnabled) {
      return;
    }
    logos.forEach((logo) => {
      if (!hasFiniteLogoState(logo)) {
        restoreStableLogoPose(logo, inset);
      } else {
        constrainLogoToWindow(logo, inset);
      }
      resolveHeaderObstacleCollisions(logo);
    });

    for (let iteration = 0; iteration < CONFIG.collisionIterations * 2; iteration += 1) {
      const hasOverlap = logos.some((first, index) => logos.slice(index + 1).some(
        (second) => Boolean(getLogoCollision(first, second)),
      ));

      if (!hasOverlap) {
        logos.forEach(rememberStableLogoPose);
        return;
      }
      resolveCollisions(inset);
      logos.forEach((logo) => constrainLogoToWindow(logo, inset));
    }

    // A pathological drag can leave two marks with no valid incremental separation. Restore the
    // non-dragged mark first, retaining the user's active mark and avoiding a global reset.
    const first = logos[0];
    const second = logos[1];

    if (first && second && getLogoCollision(first, second)) {
      restoreStableLogoPose(state.draggedLogo === first ? second : first, inset);
      resolveCollisions(inset);
      logos.forEach((logo) => constrainLogoToWindow(logo, inset));
    }
    if (!logos.some((first, index) => logos.slice(index + 1).some(
      (second) => Boolean(getLogoCollision(first, second)),
    ))) {
      logos.forEach(rememberStableLogoPose);
    }
  }

  function getLogoVisualEdges(logo) {
    const corners = getLogoCorners(logo);

    return corners.reduce((edges, corner) => ({
      maximumY: Math.max(edges.maximumY, corner.y),
      minimumY: Math.min(edges.minimumY, corner.y),
    }), { maximumY: Number.NEGATIVE_INFINITY, minimumY: Number.POSITIVE_INFINITY });
  }

  // Alex permanently occupies the upper lane; Schenk can meet its lower edge but never cross it.
  function enforceLogoOrder(inset) {
    const alex = logos.find((logo) => logo.element.dataset.logo === "alex");
    const schenk = logos.find((logo) => logo.element.dataset.logo === "schenk");

    if (!alex || !schenk) {
      return;
    }
    for (let iteration = 0; iteration < 3; iteration += 1) {
      const alexEdges = getLogoVisualEdges(alex);
      const schenkEdges = getLogoVisualEdges(schenk);
      const overlap = alexEdges.maximumY - schenkEdges.minimumY;

      if (overlap <= 0) {
        return;
      }
      const correction = overlap + 0.1;

      if (state.draggedLogo === alex) {
        alex.y -= correction;
      } else if (state.draggedLogo === schenk) {
        schenk.y += correction;
      } else {
        alex.y -= correction / 2;
        schenk.y += correction / 2;
      }
      constrainLogoToWindow(alex, inset);
      constrainLogoToWindow(schenk, inset);
    }
  }

  // An unsupported mark always regains downward motion; it cannot remain perched in open space.
  function applyGravityWeight(logo, elapsed, inset) {
    if (logo === state.draggedLogo) {
      return;
    }
    const floorY = getGravityFloorY(logo, inset);
    const isOnFloor = logo.y >= floorY - 0.1;
    const hasCurrentLogoSupport = logos.some((other) => {
      if (other === logo) {
        return false;
      }
      const collision = getLogoCollision(logo, other);

      if (!collision) {
        return false;
      }
      return getGravitySupport(
        logo,
        other,
        collision.normalY,
        collision.contactX,
        collision.contactY,
      )?.upper === logo;
    });

    if (!isOnFloor && !hasCurrentLogoSupport) {
      logo.velocityY = Math.max(logo.velocityY, CONFIG.gravityUnsupportedFallSpeed);
      logo.angularVelocity += -logo.angle * Math.min(1, elapsed * 2.5);
    }
  }

  // Advances one logo within its measured window boundaries.
  function advanceLogo(logo, elapsed, inset) {
    settleLogoMomentum(logo, elapsed);
    const maximumTravel = Math.max(
      Math.abs(logo.velocityX * elapsed),
      Math.abs(logo.velocityY * elapsed),
    );
    const steps = clamp(Math.ceil(maximumTravel / 4), 1, 16);
    const stepDuration = elapsed / steps;

    for (let step = 0; step < steps; step += 1) {
      const bounds = getAlphaTravelBounds(logo, inset);
      const horizontal = usesHorizontalPortal()
        ? advancePortalAxis(logo, stepDuration)
        : advanceAxis(logo.x, logo.velocityX, stepDuration, bounds.minimumX, bounds.maximumX);
      const vertical = advanceAxis(logo.y, logo.velocityY, stepDuration, bounds.minimumY, bounds.maximumY);

      logo.x = horizontal.position;
      logo.y = vertical.position;
      logo.velocityX = horizontal.velocity;
      logo.velocityY = vertical.velocity;
      applyWallSpin(logo, horizontal.collided, vertical.collided);
      resolveHeaderObstacleCollisions(logo);
    }
  }

  // Lets gravity pull a released mark to the floor without any autonomous cruising force.
  function advanceGravityLogo(logo, elapsed, inset) {
    logo.velocityY += CONFIG.gravityAcceleration * elapsed;
    logo.velocityX *= Math.exp(-CONFIG.gravityFloorFriction * elapsed * 0.3);
    const previousVelocityX = logo.velocityX;
    const bounds = getGravityBounds(logo, inset);
    const horizontal = advanceAxis(
      logo.x,
      logo.velocityX,
      elapsed,
      bounds.minimumX,
      bounds.maximumX,
    );

    logo.x = horizontal.position;
    logo.velocityX = horizontal.velocity;
    if (Math.sign(horizontal.velocity) !== Math.sign(previousVelocityX)) {
      logo.velocityX *= CONFIG.gravityWallRestitution;
    }
    applyWallSpin(logo, horizontal.collided, false);
    if (horizontal.collided) {
      logo.velocityY *= Math.exp(-CONFIG.gravityWallFriction * elapsed);
    }
    logo.y += logo.velocityY * elapsed;
    if (logo.y < bounds.minimumY) {
      logo.y = bounds.minimumY;
      logo.velocityY = Math.abs(logo.velocityY) * CONFIG.gravityWallRestitution;
      applyWallSpin(logo, false, true);
    } else if (logo.y >= bounds.maximumY) {
      logo.y = bounds.maximumY;
      logo.gravitySupported = true;
      logo.velocityX *= Math.exp(-CONFIG.gravityFloorFriction * elapsed);
      logo.velocityY = -Math.abs(logo.velocityY) * CONFIG.gravityFloorRestitution;
      // The floor is a hard stop for rotation: a settled wordmark must never pinwheel.
      logo.angularVelocity = 0;
      if (Math.abs(logo.velocityY) < CONFIG.gravitySettleSpeed) {
        logo.velocityY = 0;
      }
      if (Math.abs(logo.velocityX) < CONFIG.gravitySettleSpeed * 0.12) {
        logo.velocityX = 0;
      }
    }
  }

  // Applies collision-driven spin, then either restores level drift or lets gravity settle the angle.
  function advanceLogoRotation(logo, elapsed) {
    if (state.gravityEnabled) {
      logo.angle += logo.angularVelocity * elapsed;
      logo.angularVelocity *= Math.exp(-CONFIG.gravityAngularDamping * elapsed);
      if (Math.abs(logo.angularVelocity) < 0.05) {
        logo.angularVelocity = 0;
      }
      return;
    }
    logo.angularVelocity += -logo.angle * CONFIG.floatRotationReturnStrength * elapsed;
    logo.angularVelocity *= Math.exp(-CONFIG.floatAngularDamping * elapsed);
    logo.angle += logo.angularVelocity * elapsed;
    if (logo.angle > CONFIG.floatRotationLimit) {
      logo.angle = CONFIG.floatRotationLimit;
      logo.angularVelocity = Math.min(0, logo.angularVelocity) * 0.25;
    } else if (logo.angle < -CONFIG.floatRotationLimit) {
      logo.angle = -CONFIG.floatRotationLimit;
      logo.angularVelocity = Math.max(0, logo.angularVelocity) * 0.25;
    }
    if (Math.abs(logo.angle) < 0.01 && Math.abs(logo.angularVelocity) < 0.05) {
      logo.angle = 0;
      logo.angularVelocity = 0;
    }
  }

  // Settles a thrown logo from its swipe speed back to its configured speed.
  function settleLogoMomentum(logo, elapsed) {
    if (logo.throwDuration <= 0) {
      return;
    }
    logo.throwDuration = Math.max(0, logo.throwDuration - (elapsed * 1000));
    const currentSpeed = Math.hypot(logo.velocityX, logo.velocityY);
    const elapsedProgress = 1 - (logo.throwDuration / logo.throwRecoveryDuration);
    const fullDecay = 1 - Math.exp(-CONFIG.momentumDamping);
    const decay = (1 - Math.exp(-CONFIG.momentumDamping * elapsedProgress)) / fullDecay;
    const targetSpeed = logo.throwSpeed + ((logo.speed - logo.throwSpeed) * decay);

    if (currentSpeed > 0) {
      logo.velocityX = (logo.velocityX / currentSpeed) * targetSpeed;
      logo.velocityY = (logo.velocityY / currentSpeed) * targetSpeed;
    }
  }

  // Transfers an active throw's momentum to the logo it strikes.
  function transferThrowMomentum(first, second) {
    const firstSpeed = Math.hypot(first.velocityX, first.velocityY);
    const secondSpeed = Math.hypot(second.velocityX, second.velocityY);
    const firstIsSource = first.throwDuration > 0
      && (second.throwDuration === 0 || firstSpeed >= secondSpeed);
    const secondIsSource = second.throwDuration > 0 && !firstIsSource;

    if (!firstIsSource && !secondIsSource) {
      return;
    }
    const source = firstIsSource ? first : second;
    const recipient = source === first ? second : first;
    const sourceSpeed = Math.hypot(source.velocityX, source.velocityY);
    const recipientSpeed = clamp(
      sourceSpeed * CONFIG.impactMomentumRatio,
      CONFIG.minimumMomentumSpeed,
      CONFIG.throwMaximumSpeed,
    );
    const currentSpeed = Math.hypot(recipient.velocityX, recipient.velocityY);

    if (currentSpeed > 0) {
      recipient.velocityX = (recipient.velocityX / currentSpeed) * recipientSpeed;
      recipient.velocityY = (recipient.velocityY / currentSpeed) * recipientSpeed;
    }
    recipient.throwDuration = CONFIG.impactRecoveryDuration;
    recipient.throwRecoveryDuration = CONFIG.impactRecoveryDuration;
    recipient.throwSpeed = recipientSpeed;
  }

  // Redirects a drag collision so the struck logo follows the drag direction.
  function redirectDragCollision(dragged, other) {
    const awayX = (other.x + (other.width / 2)) - (dragged.x + (dragged.width / 2));
    const awayY = (other.y + (other.height / 2)) - (dragged.y + (dragged.height / 2));
    let directionX = state.dragMovementX;
    let directionY = state.dragMovementY;

    if ((directionX * awayX) + (directionY * awayY) <= 0) {
      directionX = awayX;
      directionY = awayY;
    }
    const magnitude = Math.hypot(directionX, directionY) || 1;
    const impactScale = state.gravityEnabled
      ? CONFIG.impactSpeedScale
      : CONFIG.floatingDragImpactSpeedScale;
    const minimumImpactSpeed = state.gravityEnabled
      ? CONFIG.minimumMomentumSpeed
      : CONFIG.floatingDragImpactMinimumSpeed;
    const impactSpeed = clamp(
      Math.hypot(state.dragVelocityX, state.dragVelocityY) * impactScale,
      minimumImpactSpeed,
      CONFIG.throwMaximumSpeed,
    );

    other.velocityX = (directionX / magnitude) * impactSpeed;
    other.velocityY = (directionY / magnitude) * impactSpeed;
    if (!state.gravityEnabled) {
      other.throwDuration = CONFIG.impactRecoveryDuration;
      other.throwRecoveryDuration = CONFIG.impactRecoveryDuration;
      other.throwSpeed = impactSpeed;
    }
    dragged.velocityX = (-directionX / magnitude) * dragged.speed;
    dragged.velocityY = (-directionY / magnitude) * dragged.speed;
  }

  // Lets an impact's resulting velocity persist briefly before it returns to ordinary cruise speed.
  function preserveCollisionMomentum(logo) {
    const speed = Math.hypot(logo.velocityX, logo.velocityY);

    if (speed <= 0.0001) {
      return;
    }
    logo.throwDuration = CONFIG.impactRecoveryDuration;
    logo.throwRecoveryDuration = CONFIG.impactRecoveryDuration;
    logo.throwSpeed = clamp(speed, CONFIG.minimumMomentumSpeed, CONFIG.throwMaximumSpeed);
  }

  // Turns a rendered contact into a bounded, lightweight rotational response. A centered hit
  // still gets a subtle twist, which keeps portal-copy impacts from looking mechanically flat.
  function getImpactSpinContribution(
    logo,
    contactX,
    contactY,
    normalX,
    normalY,
    impulse,
    horizontalOffset = 0,
  ) {
    if (!Number.isFinite(impulse) || impulse <= 0) {
      return 0;
    }
    const offsetX = (contactX - (logo.x + horizontalOffset + (logo.width / 2)))
      / Math.max(logo.width, 1);
    const offsetY = (contactY - (logo.y + (logo.height / 2))) / Math.max(logo.height, 1);
    const lever = (offsetX * normalY) - (offsetY * normalX);
    const tangentialSpeed = (logo.velocityX * -normalY) + (logo.velocityY * normalX);
    const direction = Math.sign(lever)
      || Math.sign(tangentialSpeed)
      || (logo.element.dataset.logo === "alex" ? 1 : -1);
    const minimumSpin = clamp(impulse * CONFIG.minimumImpactSpinScale, 2, 12);

    return (lever * impulse * CONFIG.rotationImpactScale) + (direction * minimumSpin);
  }

  // Converts an impact into opposing angular motion around the visible centers of both logos.
  function applyCollisionSpin(
    first,
    second,
    contactX,
    contactY,
    normalX,
    normalY,
    impulse,
    firstHorizontalOffset = 0,
    secondHorizontalOffset = 0,
  ) {
    if (impulse <= 0) {
      return;
    }
    const spinImpulse = impulse * CONFIG.logoCollisionSpinScale;
    const firstSpin = getImpactSpinContribution(
      first,
      contactX,
      contactY,
      normalX,
      normalY,
      spinImpulse,
      firstHorizontalOffset,
    );
    const secondSpin = getImpactSpinContribution(
      second,
      contactX,
      contactY,
      normalX,
      normalY,
      spinImpulse,
      secondHorizontalOffset,
    );

    applyAngularImpulse(first, -firstSpin);
    applyAngularImpulse(second, secondSpin);
  }

  // Applies a collision correction in the same continuous horizontal space used by portal
  // rendering. A visible clone can therefore be separated without snapping its primary piece
  // through an unrelated edge of the world.
  function displaceLogoWithinBounds(logo, distanceX, distanceY, bounds) {
    const nextX = logo.x + distanceX;

    logo.x = !state.gravityEnabled && usesHorizontalPortal()
      ? wrapPortalPosition(nextX, getHorizontalPortalMetrics(logo))
      : clamp(nextX, bounds.minimumX, bounds.maximumX);
    logo.y = clamp(logo.y + distanceY, bounds.minimumY, bounds.maximumY);
  }

  // Separates two logos and applies an equal-mass elastic impulse along their contact side.
  function resolveCollision(first, second, inset) {
    const collision = getLogoCollision(first, second);

    if (!collision) {
      return;
    }
    const { contactX, contactY, normalX, normalY, overlap } = collision;
    const firstBounds = state.gravityEnabled
      ? getGravityBounds(first, inset)
      : getAlphaTravelBounds(first, inset);
    const secondBounds = state.gravityEnabled
      ? getGravityBounds(second, inset)
      : getAlphaTravelBounds(second, inset);

    if (state.draggedLogo === first || state.draggedLogo === second) {
      const dragged = state.draggedLogo;
      const other = dragged === first ? second : first;

      redirectDragCollision(dragged, other);
      const direction = dragged === first ? 1 : -1;
      const otherBounds = other === first ? firstBounds : secondBounds;
      const dragImpact = clamp(
        Math.hypot(state.dragVelocityX, state.dragVelocityY) * CONFIG.floatingDragImpactSpeedScale,
        CONFIG.floatingDragImpactMinimumSpeed,
        CONFIG.throwMaximumSpeed,
      );
      applyCollisionSpin(
        first,
        second,
        contactX,
        contactY,
        normalX,
        normalY,
        dragImpact,
        collision.firstHorizontalOffset,
        collision.secondHorizontalOffset,
      );
      displaceLogoWithinBounds(other, normalX * overlap * direction, normalY * overlap * direction, otherBounds);
      return;
    }

    const separation = (overlap / 2) + 0.05;

    displaceLogoWithinBounds(first, -normalX * separation, -normalY * separation, firstBounds);
    displaceLogoWithinBounds(second, normalX * separation, normalY * separation, secondBounds);

    const relativeX = first.velocityX - second.velocityX;
    const relativeY = first.velocityY - second.velocityY;
    const incomingSpeed = (relativeX * normalX) + (relativeY * normalY);
    let collisionImpulse = 0;

    if (incomingSpeed > 0) {
      const restitution = state.gravityEnabled
        ? CONFIG.gravityCollisionRestitution
        : CONFIG.collisionRestitution;

      collisionImpulse = ((1 + restitution) * incomingSpeed) / 2;

      first.velocityX -= collisionImpulse * normalX;
      first.velocityY -= collisionImpulse * normalY;
      second.velocityX += collisionImpulse * normalX;
      second.velocityY += collisionImpulse * normalY;
    }
    if (state.gravityEnabled) {
      const tangentX = -normalY;
      const tangentY = normalX;
      const tangentialSpeed = (relativeX * tangentX) + (relativeY * tangentY);
      const frictionLimit = Math.max(
        collisionImpulse * CONFIG.gravitySurfaceFriction,
        CONFIG.gravityUnsupportedFallSpeed * 0.5,
      );
      const frictionImpulse = clamp(
        tangentialSpeed / 2,
        -frictionLimit,
        frictionLimit,
      );

      first.velocityX -= frictionImpulse * tangentX;
      first.velocityY -= frictionImpulse * tangentY;
      second.velocityX += frictionImpulse * tangentX;
      second.velocityY += frictionImpulse * tangentY;
    }
    const outgoingSpeed = ((second.velocityX - first.velocityX) * normalX)
      + ((second.velocityY - first.velocityY) * normalY);
    const minimumOutgoingSpeed = Math.min(first.speed, second.speed)
      * CONFIG.collisionSeparationSpeedScale;

    if (!state.gravityEnabled && outgoingSpeed < minimumOutgoingSpeed) {
      const separationImpulse = (minimumOutgoingSpeed - outgoingSpeed) / 2;

      first.velocityX -= separationImpulse * normalX;
      first.velocityY -= separationImpulse * normalY;
      second.velocityX += separationImpulse * normalX;
      second.velocityY += separationImpulse * normalY;
      collisionImpulse += separationImpulse;
    }
    if (collisionImpulse > 0) {
      if (!state.gravityEnabled || collisionImpulse >= CONFIG.gravitySpinMinimumImpulse) {
        applyCollisionSpin(
          first,
          second,
          contactX,
          contactY,
          normalX,
          normalY,
          collisionImpulse,
          collision.firstHorizontalOffset,
          collision.secondHorizontalOffset,
        );
      }
    }
    const gravitySupport = state.gravityEnabled
      ? getGravitySupport(first, second, normalY, contactX, contactY)
      : null;

    if (gravitySupport && incomingSpeed >= 0
      && incomingSpeed <= CONFIG.gravityContactSettleSpeed) {
      const { upper, lower } = gravitySupport;

      upper.velocityY = Math.min(0, upper.velocityY);
      upper.velocityX *= 0.88;
      upper.angularVelocity = 0;
      upper.gravitySupported = true;
      if (lower.y >= getGravityFloorY(lower, inset) - 0.5) {
        lower.velocityY = 0;
        lower.angularVelocity = 0;
      }
    }
    if (collisionImpulse > 0 && !state.gravityEnabled) {
      preserveCollisionMomentum(first);
      preserveCollisionMomentum(second);
    }
  }

  // Resolves every unique pair of logo collisions.
  function resolveCollisions(inset) {
    for (let iteration = 0; iteration < CONFIG.collisionIterations; iteration += 1) {
      logos.forEach((first, index) => {
        logos.slice(index + 1).forEach((second) => resolveCollision(first, second, inset));
      });
    }
  }

  // Restores a logo's steady cruising speed after an ordinary collision.
  function maintainLogoCruise(logo) {
    const currentSpeed = Math.hypot(logo.velocityX, logo.velocityY);
    const minimumSpeed = logo.speed * CONFIG.minimumSpeedScale;

    if (currentSpeed <= 0.0001) {
      const velocity = getRandomVelocity(logo.speed);

      logo.velocityX = velocity.velocityX;
      logo.velocityY = velocity.velocityY;
      return;
    }
    if (currentSpeed < minimumSpeed) {
      logo.velocityX = (logo.velocityX / currentSpeed) * minimumSpeed;
      logo.velocityY = (logo.velocityY / currentSpeed) * minimumSpeed;
      return;
    }
    if (logo.throwDuration > 0) {
      return;
    }
    logo.velocityX = (logo.velocityX / currentSpeed) * logo.speed;
    logo.velocityY = (logo.velocityY / currentSpeed) * logo.speed;
  }

  // A perfectly axis-aligned wall bounce can otherwise repeat forever because reflection keeps
  // the missing velocity component at zero. After a short grace period, restore a tiny sideways
  // component while preserving the logo's current speed and primary direction.
  function preventAxisLockedCruise(logo) {
    if (logo === state.draggedLogo || state.gravityEnabled) {
      return;
    }

    const speed = Math.hypot(logo.velocityX, logo.velocityY);

    if (speed <= 0.0001) {
      logo.axisLockHorizontalFrames = 0;
      logo.axisLockVerticalFrames = 0;
      return;
    }

    const componentThreshold = speed * CONFIG.axisLockComponentRatio;
    const isHorizontalOnly = Math.abs(logo.velocityY) <= componentThreshold;
    const isVerticalOnly = Math.abs(logo.velocityX) <= componentThreshold;

    logo.axisLockHorizontalFrames = isHorizontalOnly
      ? logo.axisLockHorizontalFrames + 1
      : 0;
    logo.axisLockVerticalFrames = isVerticalOnly
      ? logo.axisLockVerticalFrames + 1
      : 0;

    if (logo.axisLockHorizontalFrames < CONFIG.axisLockFrames
      && logo.axisLockVerticalFrames < CONFIG.axisLockFrames) {
      return;
    }

    const nudge = speed * CONFIG.axisLockNudgeRatio;

    if (logo.axisLockHorizontalFrames >= CONFIG.axisLockFrames) {
      logo.velocityY = nudge * logo.axisNudgeSign;
    } else {
      logo.velocityX = nudge * logo.axisNudgeSign;
    }

    const adjustedSpeed = Math.hypot(logo.velocityX, logo.velocityY) || 1;
    logo.velocityX = (logo.velocityX / adjustedSpeed) * speed;
    logo.velocityY = (logo.velocityY / adjustedSpeed) * speed;
    logo.axisLockHorizontalFrames = 0;
    logo.axisLockVerticalFrames = 0;
    logo.axisNudgeSign *= -1;
  }

  // Records pointer positions for a native-style fling velocity estimate.
  function recordDragSample(event) {
    const previous = state.dragSamples[state.dragSamples.length - 1];

    if (previous && previous.x === event.clientX && previous.y === event.clientY) {
      return;
    }
    state.dragSamples.push({
      x: event.clientX,
      y: event.clientY,
      timestamp: event.timeStamp,
    });
  }

  // Estimates release velocity from a short, recency-weighted movement window.
  function updateDragGestureVelocity() {
    const latest = state.dragSamples[state.dragSamples.length - 1];

    if (!latest) {
      return;
    }
    const windowStart = latest.timestamp - CONFIG.gestureVelocityWindow;
    let boundaryIndex = -1;

    for (let index = state.dragSamples.length - 1; index >= 0; index -= 1) {
      if (state.dragSamples[index].timestamp <= windowStart) {
        boundaryIndex = index;
        break;
      }
    }
    const samples = state.dragSamples.filter((sample) => sample.timestamp >= windowStart);

    if (boundaryIndex >= 0 && state.dragSamples[boundaryIndex] !== samples[0]) {
      samples.unshift({
        ...state.dragSamples[boundaryIndex],
        timestamp: windowStart,
      });
    }
    if (samples.length < 2) {
      return;
    }
    const regression = samples.reduce((totals, sample) => {
      const time = (sample.timestamp - latest.timestamp) / 1000;
      const recency = 1 + (((sample.timestamp - windowStart)
        / CONFIG.gestureVelocityWindow) * 2);

      totals.weight += recency;
      totals.time += recency * time;
      totals.timeSquared += recency * time * time;
      totals.x += recency * sample.x;
      totals.y += recency * sample.y;
      totals.timeX += recency * time * sample.x;
      totals.timeY += recency * time * sample.y;
      return totals;
    }, {
      weight: 0,
      time: 0,
      timeSquared: 0,
      x: 0,
      y: 0,
      timeX: 0,
      timeY: 0,
    });
    const divisor = (regression.weight * regression.timeSquared)
      - (regression.time * regression.time);

    if (divisor > 0.00001) {
      state.dragVelocityX = ((regression.weight * regression.timeX)
        - (regression.time * regression.x)) / divisor;
      state.dragVelocityY = ((regression.weight * regression.timeY)
        - (regression.time * regression.y)) / divisor;
    }
  }

  // Releases direct pointer control and returns a logo to autonomous motion.
  function releaseLogoDrag(logo) {
    if (state.draggedLogo !== logo) {
      return;
    }
    const pointerId = state.dragPointerId;

    state.draggedLogo = null;
    state.dragPointerId = null;
    state.dragHasMoved = false;
    state.dragAngle = logo.angle;
    state.dragMovementX = 0;
    state.dragMovementY = 0;
    logo.element.classList.remove(CLASSES.dragging);
    logo.portalElement?.classList.remove(CLASSES.dragging);
    if (pointerId !== null && logo.element.hasPointerCapture?.(pointerId)) {
      logo.element.releasePointerCapture?.(pointerId);
    }
  }

  // A held mark rotates around the user's grab point rather than being artificially levelled on
  // every pointer event. The angle remains bounded and ownership stays with the active pointer.
  function updateHeldLogoRotation(logo, movementX, movementY) {
    const grabOffsetX = (state.dragGrabOffsetX - (logo.width / 2)) / Math.max(logo.width, 1);
    const grabOffsetY = (state.dragGrabOffsetY - (logo.height / 2)) / Math.max(logo.height, 1);
    const turn = ((grabOffsetX * movementY) - (grabOffsetY * movementX))
      * CONFIG.dragRotationScale;

    if (Number.isFinite(turn)) {
      state.dragAngle = clamp(
        state.dragAngle + turn,
        -CONFIG.floatRotationLimit,
        CONFIG.floatRotationLimit,
      );
    }
    logo.angle = state.dragAngle;
    logo.angularVelocity = 0;
  }

  function isPointerOutsideViewport(event) {
    return event.clientX < 0
      || event.clientY < 0
      || event.clientX > window.innerWidth
      || event.clientY > window.innerHeight;
  }

  // Physics positions are document-space values; pointer events are viewport-space values.
  // Convert at the boundary so scrolling cannot change a held logo's grab point.
  function getPointerWorldPoint(event) {
    return {
      x: event.clientX,
      y: event.clientY,
    };
  }

  // Leaving the viewport ends the grab cleanly rather than letting a captured pointer fling a logo.
  function releaseLogoOutsideViewport(logo) {
    if (state.gravityEnabled && state.matterEngine) {
      cancelRigidDrag(logo);
    } else {
      logo.velocityX = 0;
      logo.velocityY = 0;
      logo.angularVelocity = 0;
    }
    releaseLogoDrag(logo);
    state.dragSamples = [];
  }

  // Starts direct pointer control while preserving the pointer's grab offset.
  function handleLogoPointerDown(event, logo) {
    if (event.button !== 0 || state.draggedLogo) {
      return;
    }
    const pointerElement = event.currentTarget instanceof HTMLElement
      ? event.currentTarget
      : logo.element;
    const bounds = pointerElement.getBoundingClientRect();
    const portalOffsetX = Number(pointerElement.dataset.portalOffsetX) || 0;

    if (![bounds.left, bounds.top, event.clientX, event.clientY, portalOffsetX].every(Number.isFinite)) {
      return;
    }

    event.preventDefault();
    state.draggedLogo = logo;
    state.dragPointerId = event.pointerId;
    state.dragPointerType = event.pointerType;
    state.dragHasMoved = false;
    state.dragGrabOffsetX = event.clientX - bounds.left;
    state.dragGrabOffsetY = event.clientY - bounds.top;
    state.dragOffsetX = state.dragGrabOffsetX + portalOffsetX;
    state.dragOffsetY = state.dragGrabOffsetY;
    state.dragStartX = event.clientX;
    state.dragStartY = event.clientY;
    state.dragVelocityX = 0;
    state.dragVelocityY = 0;
    state.dragSamples = [];
    const body = state.gravityEnabled && state.matterEngine
      ? state.matterBodies.get(logo)
      : null;

    // Snapshot the rendered rigid-body angle at pickup: a grab never levels a tilted logo.
    state.dragAngle = body ? body.angle * (180 / Math.PI) : logo.angle;
    recordDragSample(event);
    logo.element.classList.add(CLASSES.dragging);
    logo.portalElement?.classList.add(CLASSES.dragging);
    logo.element.setPointerCapture?.(event.pointerId);
    if (state.gravityEnabled && state.matterEngine) {
      startRigidDrag(logo, event);
    }
  }

  // Moves the selected logo directly and applies any resulting collision response.
  function handleLogoPointerMove(event, logo) {
    if (state.draggedLogo !== logo || state.dragPointerId !== event.pointerId) {
      return;
    }
    if (isPointerOutsideViewport(event)) {
      releaseLogoOutsideViewport(logo);
      return;
    }
    if (state.gravityEnabled && state.matterEngine) {
      event.preventDefault();
      state.dragMovementX = event.clientX - state.dragStartX;
      state.dragMovementY = event.clientY - state.dragStartY;
      recordDragSample(event);
      updateDragGestureVelocity();
      if (Math.hypot(event.clientX - state.dragStartX, event.clientY - state.dragStartY)
        > CONFIG.clickMovementThreshold) {
        state.dragHasMoved = true;
      }
      moveRigidDrag(event);
      return;
    }
    if (!state.gravityEnabled) {
      const inset = getInset();
      const other = logos.find((candidate) => candidate !== logo);
      const pointer = getPointerWorldPoint(event);
      const requestedX = pointer.x - state.dragOffsetX;
      const requestedY = pointer.y - state.dragOffsetY;

      if (!Number.isFinite(requestedX) || !Number.isFinite(requestedY)) {
        releaseLogoOutsideViewport(logo);
        return;
      }
      const progress = getStrictDragProgress(logo, other, requestedX, requestedY, inset);
      const requestedCollision = progress < 0.999
        ? getRequestedDragCollision(logo, other, requestedX, requestedY)
        : null;
      const movementX = (requestedX - logo.x) * progress;
      const movementY = (requestedY - logo.y) * progress;

      event.preventDefault();
      state.dragMovementX = movementX;
      state.dragMovementY = movementY;
      recordDragSample(event);
      updateDragGestureVelocity();
      if (Math.hypot(event.clientX - state.dragStartX, event.clientY - state.dragStartY)
        > CONFIG.clickMovementThreshold) {
        state.dragHasMoved = true;
      }
      logo.x += movementX;
      logo.y += movementY;
      updateHeldLogoRotation(logo, movementX, movementY);
      if (requestedCollision) {
        // Keep the held face at the exact alpha-safe contact point and transfer the attempted
        // movement to the other mark. Moving both positions together here can overshoot that
        // boundary, forcing the later solver to pull them apart and creating visible jitter.
        redirectDragCollision(logo, other);
      }
      stabilizeFloatingLogos(inset);
      renderLogos();
      return;
    }
    const inset = getInset();
    const bounds = state.gravityEnabled
      ? getGravityBounds(logo, inset)
      : {
        maximumX: logo.maximumX,
        maximumY: logo.maximumY,
        minimumX: inset,
        minimumY: inset,
      };
    const pointer = getPointerWorldPoint(event);
    const nextX = clamp(pointer.x - state.dragOffsetX, bounds.minimumX, bounds.maximumX);
    const nextY = clamp(pointer.y - state.dragOffsetY, bounds.minimumY, bounds.maximumY);
    const other = logos.find((candidate) => candidate !== logo);
    const collisionProgress = other
      ? (state.gravityEnabled
        ? getGravityDragCollisionProgress(logo, other, nextX, nextY)
        : getDragCollisionProgress(logo, other, nextX, nextY))
      : null;
    const movementX = nextX - logo.x;
    const movementY = nextY - logo.y;

    event.preventDefault();
    state.dragMovementX = movementX;
    state.dragMovementY = movementY;
    recordDragSample(event);
    updateDragGestureVelocity();
    if (Math.hypot(event.clientX - state.dragStartX, event.clientY - state.dragStartY)
      > CONFIG.clickMovementThreshold) {
      state.dragHasMoved = true;
    }
    if (collisionProgress === null) {
      logo.x = nextX;
      logo.y = nextY;
    } else if (state.gravityEnabled) {
      logo.x += movementX * collisionProgress;
      logo.y += movementY * collisionProgress;
      redirectDragCollision(logo, other);
    } else {
      logo.x += movementX * collisionProgress;
      logo.y += movementY * collisionProgress;
      pushLogoPair(logo, other, movementX * (1 - collisionProgress), movementY * (1 - collisionProgress));
      redirectDragCollision(logo, other);
    }
    logo.angle = state.dragAngle;
    logo.angularVelocity = 0;
    resolveCollisions(inset);
    logos.forEach((candidate) => constrainLogoToWindow(candidate, inset));
    enforceLogoOrder(inset);
    renderLogos();
  }

  // Returns a dragged logo to its regular, speed-constrained motion.
  function handleLogoPointerUp(event, logo) {
    if (state.draggedLogo !== logo || state.dragPointerId !== event.pointerId) {
      return;
    }
    recordDragSample(event);
    updateDragGestureVelocity();
    if (Math.hypot(event.clientX - state.dragStartX, event.clientY - state.dragStartY)
      > CONFIG.clickMovementThreshold) {
      state.dragHasMoved = true;
    }
    const isClick = !state.dragHasMoved;
    const useRigidPhysics = state.gravityEnabled && state.matterEngine;
    const pointerType = state.dragPointerType;

    releaseLogoDrag(logo);
    if (useRigidPhysics) {
      finishRigidDrag(logo, pointerType === "touch");
      state.dragSamples = [];
      return;
    }
    if (!isClick) {
      throwLogo(logo, state.dragPointerType === "touch");
    }
    state.dragSamples = [];
  }

  // Applies a capped swipe velocity that gradually returns to the logo's base speed.
  function throwLogo(logo, isTouchThrow) {
    const swipeSpeed = Math.hypot(state.dragVelocityX, state.dragVelocityY);
    const speedScale = isTouchThrow
      ? CONFIG.mobileThrowSpeedScale
      : CONFIG.throwSpeedScale;
    const maximumSpeed = isTouchThrow
      ? CONFIG.mobileThrowMaximumSpeed
      : CONFIG.throwMaximumSpeed;
    const recoveryDuration = isTouchThrow
      ? CONFIG.mobileThrowRecoveryDuration
      : CONFIG.throwRecoveryDuration;

    if (!Number.isFinite(swipeSpeed) || swipeSpeed <= 0) {
      return;
    }
    const speed = clamp(
      swipeSpeed * speedScale,
      CONFIG.minimumMomentumSpeed,
      maximumSpeed,
    );

    logo.velocityX = (state.dragVelocityX / swipeSpeed) * speed;
    logo.velocityY = (state.dragVelocityY / swipeSpeed) * speed;
    const grabOffsetX = (state.dragGrabOffsetX - (logo.width / 2)) / Math.max(logo.width, 1);
    const grabOffsetY = (state.dragGrabOffsetY - (logo.height / 2)) / Math.max(logo.height, 1);
    const offCenterSpin = ((grabOffsetX * logo.velocityY) - (grabOffsetY * logo.velocityX))
      * CONFIG.rotationThrowScale;
    const flickDirection = Math.sign(offCenterSpin)
      || Math.sign(logo.velocityX - logo.velocityY)
      || (logo.element.dataset.logo === "alex" ? 1 : -1);
    const minimumThrowSpin = clamp(speed * CONFIG.minimumThrowSpinScale, 4, 16);

    // A centered grab still has a tangible flick direction; without this floor a large class of
    // portal throws was mathematically forced to remain perfectly level.
    applyAngularImpulse(logo, offCenterSpin + (flickDirection * minimumThrowSpin));
    if (!state.gravityEnabled) {
      logo.throwDuration = recoveryDuration;
      logo.throwRecoveryDuration = recoveryDuration;
      logo.throwSpeed = speed;
    }
  }

  // Ends an interrupted drag without treating it as a deliberate throw.
  function handleLogoPointerCancel(event, logo) {
    if (state.draggedLogo === logo && state.dragPointerId === event.pointerId) {
      if (state.gravityEnabled && state.matterEngine) {
        cancelRigidDrag(logo);
      } else {
        logo.velocityX = 0;
        logo.velocityY = 0;
        logo.angularVelocity = 0;
      }
      releaseLogoDrag(logo);
      state.dragSamples = [];
    }
  }

  // Advance the document before sizing the logo playground for the same paint.
  function animate(timestamp) {
    if (page.move) {
      paintPageMove(timestamp);
    }
    if (siteHeader?.classList.contains("is-menu-open")) {
      refreshHeaderObstacles();
    }
    const elapsed = state.lastTimestamp
      ? Math.min((timestamp - state.lastTimestamp) / 1000, CONFIG.maximumFrameDelta)
      : 0;
    if (state.needsMeasure) {
      measure();
    }
    updateScrollContainment();
    const inset = getInset();

    if (state.gravityEnabled && state.matterEngine) {
      advanceRigidBodyPhysics(elapsed);
      state.lastTimestamp = timestamp;
      renderLogos();
      state.frame = window.requestAnimationFrame(animate);
      return;
    }
    if (state.gravityEnabled) {
      logos.forEach((logo) => {
        logo.gravitySupported = false;
      });
    }
    logos.forEach((logo) => {
      if (logo !== state.draggedLogo) {
        if (state.gravityEnabled) {
          advanceGravityLogo(logo, elapsed, inset);
        } else {
          advanceLogo(logo, elapsed, inset);
        }
      }
    });
    resolveCollisions(inset);
    if (!state.gravityEnabled) {
      logos.forEach(resolveHeaderObstacleCollisions);
    }
    if (state.gravityEnabled) {
      logos.forEach((logo) => constrainGravityLogoToFloor(logo, inset));
      logos.forEach((logo) => applyGravityWeight(logo, elapsed, inset));
    }
    logos.forEach((logo) => {
      if (logo !== state.draggedLogo) {
        if (!state.gravityEnabled) {
          maintainLogoCruise(logo);
        }
        advanceLogoRotation(logo, elapsed);
      }
    });
    if (state.draggedLogo) {
      state.draggedLogo.angle = state.dragAngle;
      state.draggedLogo.angularVelocity = 0;
    }
    if (state.gravityEnabled) {
      logos.forEach((logo) => constrainGravityLogoToFloor(logo, inset));
    }
    logos.forEach((logo) => constrainLogoToWindow(logo, inset));
    if (!state.gravityEnabled) {
      stabilizeFloatingLogos(inset);
      logos.forEach((logo) => {
        if (logo !== state.draggedLogo) {
          maintainLogoCruise(logo);
          preventAxisLockedCruise(logo);
        }
      });
    }
    state.lastTimestamp = timestamp;
    renderLogos();
    state.frame = window.requestAnimationFrame(animate);
  }

  // Starts motion only when animation is supported and permitted.
  function start() {
    if (!logos.length || state.readerIdea || state.frame !== null || prefersReducedMotion()
      || !("requestAnimationFrame" in window)) {
      return;
    }
    if (state.needsMeasure) {
      measure();
    }
    logos.forEach((logo) => {
      logo.element.classList.add(CLASSES.moving);
      logo.portalElement?.classList.add(CLASSES.moving);
    });
    state.lastTimestamp = 0;
    state.frame = window.requestAnimationFrame(animate);
  }

  // Stops motion and removes the temporary compositor hint.
  function stop() {
    if (state.frame === null) {
      return;
    }
    window.cancelAnimationFrame(state.frame);
    state.frame = null;
    logos.forEach((logo) => {
      logo.element.classList.remove(CLASSES.moving);
      logo.portalElement?.classList.remove(CLASSES.moving);
    });
  }

  // Schedules fresh dimensions after the viewport or art size changes.
  function scheduleMeasure() {
    state.needsMeasure = true;
    fitNavigationLabels();
    if (state.frame === null) {
      measure();
    }
  }

  // Resets an open preview before a new viewport layout is measured.
  function handleViewportResize() {
    resetNavigationPreviewImmediately();
    measurePage();
    scheduleMeasure();
  }

  function handleScrollContainment() {
    if (!page.move && !page.touch?.dragging) { page.y = window.scrollY; paintPageStack(); }
    syncActiveContentSection();
    state.scrollContainmentDirty = true;
    if (prefersReducedMotion()) {
      updateScrollContainment();
      renderLogos();
      return;
    }
    start();
  }

  // Pauses background animation work when the page is hidden.
  function handleVisibilityChange() {
    if (document.hidden) {
      releasePageInput();
      stop();
      return;
    }
    start();
  }

  // Applies the current motion preference without leaving a running loop behind.
  function handleMotionPreferenceChange() {
    if (prefersReducedMotion()) {
      if (page.move) {
        goToSection(page.move.index, true);
      }
      stop();
      return;
    }
    start();
  }

  // Wires layout, image, visibility, and motion-preference events.
  function wireEvents() {
    window.addEventListener("blur", releasePageInput);
    window.addEventListener("resize", handleViewportResize, { passive: true });
    window.addEventListener("scroll", handleScrollContainment, { passive: true });
    window.addEventListener("wheel", handleHomepageWheel, { passive: false });
    window.addEventListener("touchstart", handleHomepageTouchStart, { passive: true });
    window.addEventListener("touchmove", handleHomepageTouchMove, { passive: false });
    window.addEventListener("touchend", handleHomepageTouchEnd, { passive: true });
    window.addEventListener("touchcancel", cancelPageTouch, { passive: true });
    window.addEventListener("popstate", handleReaderHistory);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    document.addEventListener("keydown", handleKeydown);
    document.addEventListener("pointerdown", handleDocumentPointerDown);
    document.addEventListener("gesturestart", preventZoomGesture, { passive: false });
    document.addEventListener("gesturechange", preventZoomGesture, { passive: false });
    menuControl?.addEventListener("click", toggleMobileMenu);
    siteHeader?.querySelector(".site-wordmark").addEventListener("click", (event) => {
      event.preventDefault();
      closeMobileMenu();
      history.replaceState(null, "", window.location.pathname + window.location.search);
      goToSection(0);
    });
    siteMenu?.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", handleSiteMenuClick);
    });
    caseStudyCards.forEach((card) => card.addEventListener("click", openCaseStudyFromCard));
    contactForm?.addEventListener("submit", handleContactFormSubmit);
    let readerTouch = null;
    caseStudyReader.addEventListener('touchstart', event => {
      if (event.touches.length !== 1 || state.readerBusy) { readerTouch = null; return; }
      const f = event.touches[0];
      readerTouch = { x: f.clientX, y: f.clientY, axis: null };
    }, { passive: true });
    caseStudyReader.addEventListener('touchmove', event => {
      if (!readerTouch || event.touches.length !== 1) return;
      const f = event.touches[0], dx = f.clientX - readerTouch.x, dy = f.clientY - readerTouch.y;
      if (!readerTouch.axis && Math.hypot(dx, dy) > 10) readerTouch.axis = Math.abs(dx) > Math.abs(dy) * 1.4 ? 'x' : 'y';
      if (readerTouch.axis === 'x' && event.cancelable) event.preventDefault();
    }, { passive: false });
    caseStudyReader.addEventListener('touchend', event => {
      const t = readerTouch; readerTouch = null;
      if (!t || t.axis !== 'x') return;
      const dx = event.changedTouches[0].clientX - t.x;
      if (Math.abs(dx) > 60) (dx < 0 ? showNextCaseStudy : returnFromCaseStudy)();
    }, { passive: true });
    caseStudyReader.addEventListener('touchcancel', () => { readerTouch = null; }, { passive: true });
    caseStudyBack?.addEventListener("click", returnFromCaseStudy);
    caseStudyNext?.addEventListener("click", showNextCaseStudy);
    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", handleViewportResize, { passive: true });
    }
    navigationButtons.forEach((button) => {
      button.addEventListener("pointerenter", handleNavigationPointerEnter);
      button.addEventListener("pointerleave", handleNavigationPointerLeave);
      button.addEventListener("click", handleNavigationClick);
      button.addEventListener("focusin", handleNavigationFocusIn);
      button.addEventListener("focusout", handleNavigationFocusOut);
    });
    logos.forEach((logo) => {
      const image = logo.element.querySelector(SELECTORS.image);

      image?.addEventListener("load", () => {
        prepareLogoCollisionRegions(logo);
        scheduleMeasure();
      }, { once: true });
      logo.element.addEventListener("pointerdown", (event) => handleLogoPointerDown(event, logo));
      logo.element.addEventListener("pointermove", (event) => handleLogoPointerMove(event, logo));
      logo.element.addEventListener("pointerup", (event) => handleLogoPointerUp(event, logo));
      logo.element.addEventListener("pointercancel", (event) => handleLogoPointerCancel(event, logo));
      logo.element.addEventListener("lostpointercapture", (event) => handleLogoPointerCancel(event, logo));
      logo.portalElement?.addEventListener("pointerdown", (event) => handleLogoPointerDown(event, logo));
      logo.portalElement?.addEventListener("pointermove", (event) => handleLogoPointerMove(event, logo));
      logo.portalElement?.addEventListener("pointerup", (event) => handleLogoPointerUp(event, logo));
      logo.portalElement?.addEventListener("pointercancel", (event) => handleLogoPointerCancel(event, logo));
      logo.portalElement?.addEventListener("lostpointercapture", (event) => handleLogoPointerCancel(event, logo));
    });
    if ("ResizeObserver" in window) {
      const observer = new ResizeObserver(scheduleMeasure);

      logos.forEach((logo) => observer.observe(logo.element));
      const pageObserver = new ResizeObserver(measurePage);
      pageObserver.observe(homepageMain);
    }
    if ("addEventListener" in reducedMotionQuery) {
      reducedMotionQuery.addEventListener("change", handleMotionPreferenceChange);
    } else if ("addListener" in reducedMotionQuery) {
      reducedMotionQuery.addListener(handleMotionPreferenceChange);
    }
  }

  // Initializes the paired responsive logo animation.
  function init() {
    if (!logos.length) {
      return;
    }
    restoreLandingScrollPosition();
    buildPageStack();
    createPortalCopies();
    wireEvents();
    fitNavigationLabels();
    document.fonts?.ready?.then(() => {
      fitNavigationLabels();
      refreshHeaderObstacles();
      measurePage();
    });
    logos.forEach(prepareLogoCollisionRegions);
    measurePage();
    measure();
    const initialReaderIdea = getReaderIdeaFromHash();

    if (initialReaderIdea) {
      showCaseStudy(initialReaderIdea);
    } else {
      goToSection(page.sections.indexOf(window.location.hash.slice(1)), true);
      start();
    }
  }

  init();
})();
