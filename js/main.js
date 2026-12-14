(() => {
  "use strict";

  /* CONFIG: shared timing and collision values. */
  const CONFIG = Object.freeze({
    clickMovementThreshold: 4,
    collisionOverlapAllowance: 2,
    collisionRestitution: 0.9,
    collisionSeparationSpeedScale: 0.16,
    gestureVelocityWindow: 120,
    initialPlacementAttempts: 24,
    lineScrollDistance: 16,
    lineScrollMode: 1,
    maximumFrameDelta: 0.05,
    matterMaximumSpeedScale: 3,
    matterMinimumSpeedScale: 0.72,
    matterRestitution: 1,
    matterStepMilliseconds: 1000 / 60,
    matterWallEscapeDistance: 4,
    matterWallMinimumNormal: 0.3,
    matterWallThickness: 120,
    minimumAngle: Math.PI / 6,
    minimumSpeedScale: 0.5,
    minimumTravelDistance: 100,
    mobileNavigationMomentumDamping: 6.5,
    mobileNavigationMomentumMinimumSpeed: 30,
    mobileNavigationScrollSpeed: 0.65,
    mobileThrowMaximumSpeed: 700,
    mobileThrowRecoveryDuration: 3400,
    mobileThrowSpeedScale: 0.85,
    navigationOverscrollResistance: 0.25,
    navigationInitialFrameDuration: 1 / 60,
    navigationReleaseDelay: 140,
    navigationScrollSpeed: 0.2,
    navigationSettleDistance: 0.1,
    navigationSmoothing: 18,
    navigationTiltRange: 24,
    navigationTiltSmoothing: 0.18,
    navigationPreviewDuration: 320,
    pageScrollMode: 2,
    alexSpeed: 120,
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
    logoFadeMinimumDuration: 360,
    minimumMomentumSpeed: 40,
    momentumDamping: 0.75,
    schenkSpeed: 100,
    fullSpeedTravelDistance: 400,
    throwMaximumSpeed: 600,
    throwRecoveryDuration: 2200,
    throwSpeedScale: 0.6,
    transformPrecision: 2,
  });

  /* constants for selectors, class names, and CSS custom properties. */
  const SELECTORS = {
    glassBack: ".glass-back",
    image: "img",
    glassExpansion: ".glass-expansion",
    logo: ".bouncing-logo",
    navigation: ".site-navigation",
    navigationButton: ".site-navigation .navigation-button",
    workPage: ".work-page",
    workProject: ".work-project",
    workStudy: ".work-study",
  };
  const CLASSES = {
    active: "is-active",
    dragging: "is-dragging",
    faded: "is-faded",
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
    logoFadeDuration: "--logo-fade-duration",
    navigationEdgePadding: "--navigation-edge-padding",
    navigationScrollOffset: "--navigation-scroll-offset",
  };
  const root = document.documentElement;
  const logoElements = Array.from(document.querySelectorAll(SELECTORS.logo));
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
    dragHasMoved: false,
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
    initialized: false,
    isGlassOpening: false,
    lastTimestamp: 0,
    logoFadeStarted: false,
    matterAccumulator: 0,
    matterBodies: new Map(),
    matterEngine: null,
    navigationFrame: null,
    navigationMovement: 0,
    navigationMomentumFrame: null,
    navigationMomentumTimestamp: 0,
    navigationMomentumVelocityY: 0,
    navigationLastTimestamp: 0,
    navigationOffsetY: 0,
    navigationRenderedOffsetY: 0,
    navigationReleaseTimer: null,
    navigationTouchIsScrolling: false,
    navigationTouchTimestamp: 0,
    navigationTouchVelocityY: 0,
    navigationTouchY: null,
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
  };
  const logos = logoElements.map((element) => ({
    element,
    height: 0,
    headingX: 1,
    headingY: 0,
    maximumX: 0,
    maximumY: 0,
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

  // Reads the vertical navigation inset from the shared stylesheet.
  function getNavigationEdgePadding() {
    const padding = Number.parseFloat(
      getComputedStyle(root).getPropertyValue(TOKENS.navigationEdgePadding),
    );
    return Number.isFinite(padding) ? padding : 0;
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

  // Returns whether a full-screen glass view is currently active.
  function isGlassExpanded() {
    return Boolean(state.expandedButton || glassExpansion?.classList.contains(CLASSES.expanded));
  }

  // Returns whether a key event requests browser zoom.
  function isZoomShortcut(event) {
    return (event.ctrlKey || event.metaKey)
      && !event.altKey
      && ZOOM_SHORTCUT_KEYS.includes(event.key);
  }

  // Applies one elastic vertical movement to the navigation buttons.
  function moveNavigation(timestamp) {
    state.navigationFrame = null;
    if (!siteNavigation || isGlassExpanded()) {
      state.navigationMovement = 0;
      state.navigationLastTimestamp = 0;
      return;
    }
    const bounds = siteNavigation.getBoundingClientRect();
    const viewport = getViewport();
    const padding = getNavigationEdgePadding();
    const top = ((viewport.height - bounds.height) / 2) + state.navigationOffsetY;
    const bottom = top + bounds.height;
    const topRestingMovement = padding - top;
    const bottomRestingMovement = (viewport.height - padding) - bottom;
    let movement = state.navigationMovement;

    if (movement < topRestingMovement) {
      movement = topRestingMovement
        + ((movement - topRestingMovement) * CONFIG.navigationOverscrollResistance);
    } else if (movement > bottomRestingMovement) {
      movement = bottomRestingMovement
        + ((movement - bottomRestingMovement) * CONFIG.navigationOverscrollResistance);
    }
    movement = clamp(movement, -top, viewport.height - bottom);

    state.navigationMovement = 0;
    state.navigationOffsetY += movement;
    const elapsed = state.navigationLastTimestamp
      ? Math.min((timestamp - state.navigationLastTimestamp) / 1000, CONFIG.maximumFrameDelta)
      : CONFIG.navigationInitialFrameDuration;
    const difference = state.navigationOffsetY - state.navigationRenderedOffsetY;

    state.navigationLastTimestamp = timestamp;
    if (Math.abs(difference) <= CONFIG.navigationSettleDistance) {
      state.navigationRenderedOffsetY = state.navigationOffsetY;
      state.navigationLastTimestamp = 0;
    } else {
      const progress = 1 - Math.exp(-CONFIG.navigationSmoothing * elapsed);

      state.navigationRenderedOffsetY += difference * progress;
      state.navigationFrame = window.requestAnimationFrame(moveNavigation);
    }
    root.style.setProperty(
      TOKENS.navigationScrollOffset,
      formatCoordinate(state.navigationRenderedOffsetY) + "px",
    );
  }

  // Queues navigation movement for the next paint.
  function scheduleNavigationMovement(movement) {
    if (!siteNavigation || !("requestAnimationFrame" in window)) {
      return;
    }
    state.navigationMovement += movement;
    if (state.navigationFrame === null) {
      state.navigationFrame = window.requestAnimationFrame(moveNavigation);
    }
  }

  // Stops a currently gliding navigation movement.
  function stopNavigationMomentum() {
    if (state.navigationMomentumFrame !== null) {
      window.cancelAnimationFrame(state.navigationMomentumFrame);
      state.navigationMomentumFrame = null;
    }
    state.navigationMomentumVelocityY = 0;
  }

  // Continues a released touch swipe with decaying navigation momentum.
  function animateNavigationMomentum(timestamp) {
    const elapsed = state.navigationMomentumTimestamp
      ? (timestamp - state.navigationMomentumTimestamp) / 1000
      : 0;

    state.navigationMomentumTimestamp = timestamp;
    scheduleNavigationMovement(state.navigationMomentumVelocityY * elapsed);
    state.navigationMomentumVelocityY *= Math.exp(
      -CONFIG.mobileNavigationMomentumDamping * elapsed,
    );
    if (Math.abs(state.navigationMomentumVelocityY)
      < CONFIG.mobileNavigationMomentumMinimumSpeed) {
      state.navigationMomentumFrame = null;
      scheduleNavigationRebound();
      return;
    }
    state.navigationMomentumFrame = window.requestAnimationFrame(animateNavigationMomentum);
  }

  // Starts navigation momentum from the last measured touch velocity.
  function startNavigationMomentum() {
    if (Math.abs(state.navigationTouchVelocityY)
      < CONFIG.mobileNavigationMomentumMinimumSpeed) {
      scheduleNavigationRebound();
      return;
    }
    state.navigationMomentumVelocityY = state.navigationTouchVelocityY;
    state.navigationMomentumTimestamp = 0;
    state.navigationMomentumFrame = window.requestAnimationFrame(animateNavigationMomentum);
  }

  // Returns elastic navigation to its resting edge inset after scrolling ends.
  function reboundNavigation() {
    state.navigationReleaseTimer = null;
    if (!siteNavigation || isGlassExpanded()) {
      return;
    }
    const bounds = siteNavigation.getBoundingClientRect();
    const viewport = getViewport();
    const padding = getNavigationEdgePadding();
    const top = ((viewport.height - bounds.height) / 2) + state.navigationOffsetY;
    const bottom = top + bounds.height;
    const movement = clamp(
      0,
      padding - top,
      (viewport.height - padding) - bottom,
    );

    if (movement === 0) {
      return;
    }
    state.navigationOffsetY += movement;
    scheduleNavigationMovement(0);
  }

  // Schedules the elastic navigation rebound after input has settled.
  function scheduleNavigationRebound() {
    if (state.navigationReleaseTimer !== null) {
      window.clearTimeout(state.navigationReleaseTimer);
    }
    state.navigationReleaseTimer = window.setTimeout(
      reboundNavigation,
      CONFIG.navigationReleaseDelay,
    );
  }

  // Moves navigation with wheel or trackpad scrolling.
  function handleWheel(event) {
    if (event.ctrlKey) {
      event.preventDefault();
      return;
    }
    if (isGlassExpanded()) {
      return;
    }
    let distance = event.deltaY;

    if (event.deltaMode === CONFIG.lineScrollMode) {
      distance *= CONFIG.lineScrollDistance;
    } else if (event.deltaMode === CONFIG.pageScrollMode) {
      distance *= getViewport().height;
    }
    event.preventDefault();
    stopNavigationMomentum();
    scheduleNavigationMovement(-distance * CONFIG.navigationScrollSpeed);
    scheduleNavigationRebound();
  }

  // Begins a touch gesture outside a logo or navigation control.
  function handleTouchStart(event) {
    const target = event.target;

    if (isGlassExpanded()) {
      return;
    }
    stopNavigationMomentum();
    if (event.touches.length !== 1
      || (target instanceof Element && target.closest(".bouncing-logo, .site-navigation"))) {
      return;
    }
    if (state.navigationReleaseTimer !== null) {
      window.clearTimeout(state.navigationReleaseTimer);
      state.navigationReleaseTimer = null;
    }
    state.navigationTouchY = event.touches[0].clientY;
    state.navigationTouchIsScrolling = false;
    state.navigationTouchTimestamp = event.timeStamp;
    state.navigationTouchVelocityY = 0;
  }

  // Moves navigation with a background single-finger swipe.
  function handleTouchMove(event) {
    if (state.navigationTouchY === null || event.touches.length !== 1) {
      return;
    }
    const touchY = event.touches[0].clientY;
    const distance = touchY - state.navigationTouchY;
    const elapsed = (event.timeStamp - state.navigationTouchTimestamp) / 1000;

    if (!state.navigationTouchIsScrolling) {
      state.navigationTouchIsScrolling = true;
    }

    event.preventDefault();
    if (elapsed > 0) {
      state.navigationTouchVelocityY = (distance / elapsed) * CONFIG.mobileNavigationScrollSpeed;
      state.navigationTouchTimestamp = event.timeStamp;
    }
    scheduleNavigationMovement(
      distance * CONFIG.mobileNavigationScrollSpeed,
    );
    state.navigationTouchY = touchY;
  }

  // Clears the active touch-scroll position.
  function handleTouchEnd() {
    const shouldGlide = state.navigationTouchIsScrolling;

    state.navigationTouchY = null;
    state.navigationTouchIsScrolling = false;
    if (shouldGlide) {
      startNavigationMomentum();
    } else {
      scheduleNavigationRebound();
    }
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

  // Sets a per-transition fade duration that ends with the glass animation.
  function setLogoFadeDuration(duration) {
    logos.forEach((logo) => {
      logo.element.style.setProperty(TOKENS.logoFadeDuration, Math.max(0, duration) + "ms");
    });
  }

  // Restores the shared stylesheet duration for the returning logo fade.
  function resetLogoFadeDuration() {
    logos.forEach((logo) => logo.element.style.removeProperty(TOKENS.logoFadeDuration));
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

  // Starts the artwork fade once the glass fully contains both logo marks.
  function hideLogos(duration) {
    if (Number.isFinite(duration)) {
      setLogoFadeDuration(duration);
    }
    logos.forEach((logo) => logo.element.classList.add(CLASSES.faded));
    showActivePageContent();
    state.logoFadeStarted = true;
  }

  // Restores the artwork and restarts motion behind a closing glass view.
  function showLogos() {
    resetLogoFadeDuration();
    logos.forEach((logo) => logo.element.classList.remove(CLASSES.faded));
    state.logoFadeStarted = false;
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

  // Fades only after the expanding surface has fully covered both moving logos.
  function fadeCoveredLogos() {
    const progress = getGlassExpansionProgress();

    if (!state.isGlassOpening || state.logoFadeStarted || progress === null || !state.expandedButton) {
      return;
    }
    if (logos.every((logo) => isCoveredByGlass(logo.element, state.expandedButton, progress))) {
      hideLogos(Math.max(
        CONFIG.logoFadeMinimumDuration,
        CONFIG.glassExpansionDuration - Number(state.expansionAnimation.currentTime),
      ));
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
        if (!state.logoFadeStarted) {
          hideLogos(CONFIG.logoFadeMinimumDuration);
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
      state.logoFadeStarted = false;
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
      hideLogos(0);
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
      showLogos();
      state.expandedButton.focus();
      state.expandedButton = null;
      return;
    }
    glassExpansion.classList.remove(CLASSES.expanded);
    showLogos();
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
    const orderedButtons = isVertical ? orderedByY : [...navigationButtons].sort(
      (first, second) => first.getBoundingClientRect().left - second.getBoundingClientRect().left,
    );
    const buttonIndex = orderedButtons.indexOf(button);
    const coverOverlap = isVertical ? 16 : 40;
    const topCoverOverlap = isVertical
      ? (buttonIndex > 0 ? coverOverlap : 0)
      : coverOverlap / 2;
    const bottomCoverOverlap = isVertical ? coverOverlap : coverOverlap / 2;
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
      left: (targetLeft - buttonBounds.left)
        - (isVertical || buttonIndex > 0 ? coverOverlap : 0),
      top: (targetTop - buttonBounds.top) - topCoverOverlap,
      width: (targetRight - targetLeft)
        + (isVertical ? coverOverlap * 2 : (buttonIndex > 0 ? coverOverlap : 0))
        + (!isVertical && buttonIndex < navigationButtons.length - 1 ? coverOverlap : 0),
      height: (targetBottom - targetTop) + topCoverOverlap + bottomCoverOverlap,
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

    if (target instanceof Element && target.closest(".site-navigation")) {
      return;
    }
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    clearNavigationPreview();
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

  // Closes the glass with the conventional keyboard escape route.
  function handleKeydown(event) {
    if (isZoomShortcut(event)) {
      event.preventDefault();
      return;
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
    logo.element.style.transform = "translate3d(" + formatCoordinate(logo.x) + "px, "
      + formatCoordinate(logo.y) + "px, 0)";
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
    if (state.initialized && logo.throwDuration === 0 && currentSpeed > 0) {
      logo.velocityX = (logo.velocityX / currentSpeed) * speed;
      logo.velocityY = (logo.velocityY / currentSpeed) * speed;
    }
  }

  // Measures one logo's viewport travel bounds.
  function measureLogo(logo, viewport, inset) {
    const bounds = logo.element.getBoundingClientRect();

    logo.width = bounds.width;
    logo.height = bounds.height;
    logo.maximumX = Math.max(inset, viewport.width - logo.width - inset);
    logo.maximumY = Math.max(inset, viewport.height - logo.height - inset);
  }

  // Returns whether two logo boxes exceed the allowed visual overlap.
  function overlaps(first, second) {
    const allowance = CONFIG.collisionOverlapAllowance;

    return first.x < second.x + second.width - allowance
      && first.x + first.width > second.x + allowance
      && first.y < second.y + second.height - allowance
      && first.y + first.height > second.y + allowance;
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

  // Places Alex above Schenk, preserving the top-to-bottom order in every viewport.
  function placeNamesByHeight(alex, schenk, inset) {
    const alexMaximumY = Math.max(
      inset,
      Math.min(alex.maximumY, schenk.maximumY - alex.height),
    );

    alex.x = getRandomCoordinate(inset, alex.maximumX);
    alex.y = getRandomCoordinate(inset, alexMaximumY);
    schenk.x = getRandomCoordinate(inset, schenk.maximumX);
    const schenkMinimumY = alex.y + alex.height;

    schenk.y = schenkMinimumY <= schenk.maximumY
      ? getRandomCoordinate(schenkMinimumY, schenk.maximumY)
      : schenk.maximumY;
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
      placeNamesByHeight(alex, schenk, inset);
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

    logos.forEach((logo) => measureLogo(logo, viewport, inset));
    if (!state.initialized) {
      initializeLogos(inset);
    } else {
      logos.forEach((logo) => {
        updateResponsiveLogoSpeed(logo, inset);
        logo.x = clamp(logo.x, inset, logo.maximumX);
        if (logo.y > logo.maximumY) {
          logo.y = logo.maximumY;
          logo.velocityY = -Math.abs(logo.velocityY);
        } else {
          logo.y = clamp(logo.y, inset, logo.maximumY);
        }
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
    const { Bodies, Body, Engine, World } = Matter;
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
      const body = Bodies.rectangle(
        logo.x + (logo.width / 2),
        logo.y + (logo.height / 2),
        logo.width,
        logo.height,
        {
          chamfer: { radius: Math.min(logo.width, logo.height) * 0.18 },
          friction: 0.02,
          frictionAir: 0,
          frictionStatic: 0,
          inertia: Infinity,
          restitution: CONFIG.matterRestitution,
          slop: 0.01,
        },
      );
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
      logo.x = body.position.x - (logo.width / 2);
      logo.y = body.position.y - (logo.height / 2);
      logo.velocityX = body.velocity.x * 60;
      logo.velocityY = body.velocity.y * 60;
    });
    return true;
  }

  // Moves one coordinate and reflects it from its permitted edges.
  function advanceAxis(position, velocity, distance, minimum, maximum) {
    if (minimum === maximum) {
      return { position: minimum, velocity };
    }
    let nextPosition = position + (velocity * distance);
    let nextVelocity = velocity;

    if (nextPosition < minimum) {
      nextPosition = minimum + (minimum - nextPosition);
      nextVelocity = Math.abs(nextVelocity);
    } else if (nextPosition > maximum) {
      nextPosition = maximum - (nextPosition - maximum);
      nextVelocity = -Math.abs(nextVelocity);
    }
    return { position: nextPosition, velocity: nextVelocity };
  }

  // Advances one logo within its measured window boundaries.
  function advanceLogo(logo, elapsed, inset) {
    settleLogoMomentum(logo, elapsed);
    const horizontal = advanceAxis(logo.x, logo.velocityX, elapsed, inset, logo.maximumX);
    const vertical = advanceAxis(logo.y, logo.velocityY, elapsed, inset, logo.maximumY);

    logo.x = horizontal.position;
    logo.y = vertical.position;
    logo.velocityX = horizontal.velocity;
    logo.velocityY = vertical.velocity;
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
    const impactSpeed = clamp(
      Math.hypot(state.dragVelocityX, state.dragVelocityY) * CONFIG.impactSpeedScale,
      CONFIG.minimumMomentumSpeed,
      CONFIG.throwMaximumSpeed,
    );

    other.velocityX = (directionX / magnitude) * impactSpeed;
    other.velocityY = (directionY / magnitude) * impactSpeed;
    other.throwDuration = CONFIG.impactRecoveryDuration;
    other.throwRecoveryDuration = CONFIG.impactRecoveryDuration;
    other.throwSpeed = impactSpeed;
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

  // Separates two logos and applies an equal-mass elastic impulse along their contact side.
  function resolveCollision(first, second, inset) {
    if (!overlaps(first, second)) {
      return;
    }
    const overlapX = Math.min(first.x + first.width, second.x + second.width)
      - Math.max(first.x, second.x);
    const overlapY = Math.min(first.y + first.height, second.y + second.height)
      - Math.max(first.y, second.y);
    const firstCenterX = first.x + (first.width / 2);
    const secondCenterX = second.x + (second.width / 2);
    const firstCenterY = first.y + (first.height / 2);
    const secondCenterY = second.y + (second.height / 2);

    if (state.draggedLogo === first || state.draggedLogo === second) {
      const dragged = state.draggedLogo;
      const other = dragged === first ? second : first;

      redirectDragCollision(dragged, other);

      if (overlapX < overlapY) {
        other.x = clamp(
          dragged.x + (other.x < dragged.x ? -other.width : dragged.width),
          inset,
          other.maximumX,
        );
      } else {
        other.y = clamp(
          dragged.y + (other.y < dragged.y ? -other.height : dragged.height),
          inset,
          other.maximumY,
        );
      }
      return;
    }

    const horizontalContact = overlapX < overlapY;
    const normalX = horizontalContact
      ? (firstCenterX <= secondCenterX ? 1 : -1)
      : 0;
    const normalY = horizontalContact
      ? 0
      : (firstCenterY <= secondCenterY ? 1 : -1);
    const separation = ((horizontalContact ? overlapX : overlapY) / 2) + 0.1;

    first.x = clamp(first.x - (normalX * separation), inset, first.maximumX);
    first.y = clamp(first.y - (normalY * separation), inset, first.maximumY);
    second.x = clamp(second.x + (normalX * separation), inset, second.maximumX);
    second.y = clamp(second.y + (normalY * separation), inset, second.maximumY);

    const relativeX = first.velocityX - second.velocityX;
    const relativeY = first.velocityY - second.velocityY;
    const incomingSpeed = (relativeX * normalX) + (relativeY * normalY);
    let collisionImpulse = 0;

    if (incomingSpeed > 0) {
      collisionImpulse = ((1 + CONFIG.collisionRestitution) * incomingSpeed) / 2;

      first.velocityX -= collisionImpulse * normalX;
      first.velocityY -= collisionImpulse * normalY;
      second.velocityX += collisionImpulse * normalX;
      second.velocityY += collisionImpulse * normalY;
    }
    const outgoingSpeed = ((second.velocityX - first.velocityX) * normalX)
      + ((second.velocityY - first.velocityY) * normalY);
    const minimumOutgoingSpeed = Math.min(first.speed, second.speed)
      * CONFIG.collisionSeparationSpeedScale;

    if (outgoingSpeed < minimumOutgoingSpeed) {
      const separationImpulse = (minimumOutgoingSpeed - outgoingSpeed) / 2;

      first.velocityX -= separationImpulse * normalX;
      first.velocityY -= separationImpulse * normalY;
      second.velocityX += separationImpulse * normalX;
      second.velocityY += separationImpulse * normalY;
      collisionImpulse += separationImpulse;
    }
    if (collisionImpulse > 0) {
      preserveCollisionMomentum(first);
      preserveCollisionMomentum(second);
    }
  }

  // Resolves every unique pair of logo collisions.
  function resolveCollisions(inset) {
    logos.forEach((first, index) => {
      logos.slice(index + 1).forEach((second) => resolveCollision(first, second, inset));
    });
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
    state.dragMovementX = 0;
    state.dragMovementY = 0;
    logo.element.classList.remove(CLASSES.dragging);
    if (pointerId !== null && logo.element.hasPointerCapture?.(pointerId)) {
      logo.element.releasePointerCapture?.(pointerId);
    }
  }

  // Starts direct pointer control while preserving the pointer's grab offset.
  function handleLogoPointerDown(event, logo) {
    if (event.button !== 0 || state.draggedLogo) {
      return;
    }
    const bounds = logo.element.getBoundingClientRect();

    event.preventDefault();
    state.draggedLogo = logo;
    state.dragPointerId = event.pointerId;
    state.dragPointerType = event.pointerType;
    state.dragHasMoved = false;
    state.dragOffsetX = event.clientX - bounds.left;
    state.dragOffsetY = event.clientY - bounds.top;
    state.dragStartX = event.clientX;
    state.dragStartY = event.clientY;
    state.dragVelocityX = 0;
    state.dragVelocityY = 0;
    state.dragSamples = [];
    recordDragSample(event);
    logo.element.classList.add(CLASSES.dragging);
    logo.element.setPointerCapture?.(event.pointerId);
  }

  // Moves the selected logo directly and applies any resulting collision response.
  function handleLogoPointerMove(event, logo) {
    if (state.draggedLogo !== logo || state.dragPointerId !== event.pointerId) {
      return;
    }
    const inset = getInset();
    const nextX = clamp(event.clientX - state.dragOffsetX, inset, logo.maximumX);
    const nextY = clamp(event.clientY - state.dragOffsetY, inset, logo.maximumY);
    const other = logos.find((candidate) => candidate !== logo);
    const collisionProgress = other
      ? getDragCollisionProgress(logo, other, nextX, nextY)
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
    } else {
      logo.x += movementX * collisionProgress;
      logo.y += movementY * collisionProgress;
      pushLogoPair(logo, other, movementX * (1 - collisionProgress), movementY * (1 - collisionProgress));
      redirectDragCollision(logo, other);
    }
    resolveCollisions(inset);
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

    releaseLogoDrag(logo);
    if (isClick) {
      const velocity = getRandomVelocity(getLogoSpeed(logo));

      logo.velocityX = velocity.velocityX;
      logo.velocityY = velocity.velocityY;
      logo.throwDuration = 0;
      logo.throwRecoveryDuration = 0;
    } else {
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

    if (swipeSpeed === 0) {
      return;
    }
    const speed = clamp(
      swipeSpeed * speedScale,
      CONFIG.minimumMomentumSpeed,
      maximumSpeed,
    );

    logo.velocityX = (state.dragVelocityX / swipeSpeed) * speed;
    logo.velocityY = (state.dragVelocityY / swipeSpeed) * speed;
    logo.throwDuration = recoveryDuration;
    logo.throwRecoveryDuration = recoveryDuration;
    logo.throwSpeed = speed;
  }

  // Ends an interrupted drag without treating it as a deliberate throw.
  function handleLogoPointerCancel(event, logo) {
    if (state.draggedLogo === logo && state.dragPointerId === event.pointerId) {
      releaseLogoDrag(logo);
      state.dragSamples = [];
    }
  }

  // Runs one transform-only animation frame for both logo pieces.
  function animate(timestamp) {
    if (state.needsMeasure) {
      measure();
    }
    const elapsed = state.lastTimestamp
      ? Math.min((timestamp - state.lastTimestamp) / 1000, CONFIG.maximumFrameDelta)
      : 0;
    const inset = getInset();

    logos.forEach((logo) => {
      if (logo !== state.draggedLogo) {
        advanceLogo(logo, elapsed, inset);
      }
    });
    resolveCollisions(inset);
    logos.forEach((logo) => {
      if (logo !== state.draggedLogo) {
        maintainLogoCruise(logo);
      }
    });
    state.lastTimestamp = timestamp;
    renderLogos();
    state.frame = window.requestAnimationFrame(animate);
  }

  // Starts motion only when animation is supported and permitted.
  function start() {
    if (!logos.length || state.frame !== null || prefersReducedMotion()
      || !("requestAnimationFrame" in window)) {
      return;
    }
    if (state.needsMeasure) {
      measure();
    }
    logos.forEach((logo) => logo.element.classList.add(CLASSES.moving));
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
    logos.forEach((logo) => logo.element.classList.remove(CLASSES.moving));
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
    scheduleMeasure();
  }

  // Pauses background animation work when the page is hidden.
  function handleVisibilityChange() {
    if (document.hidden) {
      stop();
      return;
    }
    start();
  }

  // Applies the current motion preference without leaving a running loop behind.
  function handleMotionPreferenceChange() {
    if (prefersReducedMotion()) {
      stop();
      return;
    }
    start();
  }

  // Wires layout, image, visibility, and motion-preference events.
  function wireEvents() {
    window.addEventListener("resize", handleViewportResize, { passive: true });
    document.addEventListener("visibilitychange", handleVisibilityChange);
    document.addEventListener("keydown", handleKeydown);
    document.addEventListener("pointerdown", handleDocumentPointerDown);
    document.addEventListener("gesturestart", preventZoomGesture, { passive: false });
    document.addEventListener("gesturechange", preventZoomGesture, { passive: false });
    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", handleViewportResize, { passive: true });
      window.visualViewport.addEventListener("scroll", scheduleMeasure, { passive: true });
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

      image?.addEventListener("load", scheduleMeasure, { once: true });
      logo.element.addEventListener("pointerdown", (event) => handleLogoPointerDown(event, logo));
      logo.element.addEventListener("pointermove", (event) => handleLogoPointerMove(event, logo));
      logo.element.addEventListener("pointerup", (event) => handleLogoPointerUp(event, logo));
      logo.element.addEventListener("pointercancel", (event) => handleLogoPointerCancel(event, logo));
      logo.element.addEventListener("lostpointercapture", (event) => handleLogoPointerCancel(event, logo));
    });
    if ("ResizeObserver" in window) {
      const observer = new ResizeObserver(scheduleMeasure);

      logos.forEach((logo) => observer.observe(logo.element));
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
    wireEvents();
    fitNavigationLabels();
    document.fonts?.ready?.then(fitNavigationLabels);
    measure();
    start();
  }

  init();
})();
