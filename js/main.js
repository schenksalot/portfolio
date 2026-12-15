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
    floatAngularDamping: 5.6,
    floatMaximumAngularVelocity: 38,
    floatRotationLimit: 16,
    floatRotationReturnStrength: 32,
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
    mobileNavigationMomentumDamping: 6.5,
    mobileNavigationMomentumMinimumSpeed: 30,
    mobileNavigationScrollSpeed: 0.65,
    mobileThrowMaximumSpeed: 1100,
    mobileThrowRecoveryDuration: 3400,
    mobileThrowSpeedScale: 1.15,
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
    schenkSpeed: 160,
    startupThrowSpeed: 820,
    rotationImpactScale: 0.28,
    rotationThrowScale: 0.16,
    wallRotationImpactScale: 0.12,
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
    introduction: ".site-introduction",
    glassExpansion: ".glass-expansion",
    logo: ".bouncing-logo",
    menuControl: ".menu-control",
    navigation: ".site-navigation",
    navigationButton: ".site-navigation .navigation-button",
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
    navigationEdgePadding: "--navigation-edge-padding",
    navigationScrollOffset: "--navigation-scroll-offset",
  };
  const root = document.documentElement;
  const logoElements = Array.from(document.querySelectorAll(SELECTORS.logo));
  const siteHeader = document.querySelector(SELECTORS.header);
  const siteIntroduction = document.querySelector(SELECTORS.introduction);
  const menuControl = document.querySelector(SELECTORS.menuControl);
  const siteMenu = document.querySelector(SELECTORS.siteMenu);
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
    dragAngle: 0,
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
    initialized: false,
    isGlassOpening: false,
    lastTimestamp: 0,
    logosSettledBehindGlass: false,
    matterAccumulator: 0,
    matterBodies: new Map(),
    matterDragConstraint: null,
    matterEngine: null,
    matterWalls: [],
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
    startupThrowPrepared: false,
    startupThrowSource: "",
  };
  const logos = logoElements.map((element) => ({
    angle: 0,
    angularVelocity: 0,
    axisLockHorizontalFrames: 0,
    axisLockVerticalFrames: 0,
    axisNudgeSign: element.dataset.logo === "alex" ? 1 : -1,
    collisionGrid: null,
    collisionMask: null,
    collisionRegions: null,
    element,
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

  // Leaves a clear editorial header and introduction around the animation stage.
  function getAnimationRegion() {
    const viewport = getViewport();
    const headerBounds = siteHeader?.getBoundingClientRect();
    const introductionBounds = siteIntroduction?.getBoundingClientRect();
    const gutter = viewport.width <= 600
      ? 0
      : clamp(Math.min(viewport.width, viewport.height) * 0.02, 8, 24);
    const top = clamp((headerBounds?.bottom ?? 0) + gutter, 0, viewport.height);
    const bottom = clamp((introductionBounds?.top ?? viewport.height) - gutter, top, viewport.height);

    return { bottom, left: 0, right: viewport.width, top };
  }

  function usesMobilePlayground() {
    return getViewport().width <= 600;
  }

  function closeMobileMenu() {
    siteHeader?.classList.remove("is-menu-open");
    menuControl?.setAttribute("aria-expanded", "false");
    menuControl?.setAttribute("aria-label", "Open menu");
  }

  function toggleMobileMenu() {
    if (!siteHeader || !menuControl) {
      return;
    }
    const isOpen = siteHeader.classList.toggle("is-menu-open");

    menuControl.setAttribute("aria-expanded", String(isOpen));
    menuControl.setAttribute("aria-label", isOpen ? "Close menu" : "Open menu");
  }

  function usesHorizontalPortal() {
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
      + formatCoordinate(logo.y) + "px, 0) rotate(" + formatCoordinate(logo.angle) + "deg)";
    const portalOffset = getPortalRenderOffset(logo);
    const portalElement = logo.portalElement;

    if (!portalElement) {
      return;
    }
    const renderOffset = portalOffset ?? getOffscreenPortalOffset(logo);

    portalElement.dataset.portalOffsetX = String(renderOffset);
    portalElement.style.transform = "translate3d(" + formatCoordinate(logo.x + renderOffset) + "px, "
      + formatCoordinate(logo.y) + "px, 0) rotate(" + formatCoordinate(logo.angle) + "deg)";
  }

  // Shows the corresponding opposite-edge piece while one continuous logo crosses a portal seam.
  function getPortalRenderOffset(logo) {
    if (!usesHorizontalPortal()) {
      return null;
    }
    const portal = getHorizontalPortalMetrics(logo);

    if (logo.velocityX >= 0 && logo.x >= portal.rightTrigger) {
      return -portal.period;
    }
    if (logo.velocityX < 0 && logo.x <= portal.leftTrigger) {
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
    return points.reduce((edges, point) => {
      const offsetX = (point.x - 0.5) * logo.width;
      const offsetY = (point.y - 0.5) * logo.height;
      const x = centerX + (offsetX * cosine) - (offsetY * sine);
      const y = centerY + (offsetX * sine) + (offsetY * cosine);

      return {
        maximumX: Math.max(edges.maximumX, x),
        maximumY: Math.max(edges.maximumY, y),
        minimumX: Math.min(edges.minimumX, x),
        minimumY: Math.min(edges.minimumY, y),
      };
    }, {
      maximumX: Number.NEGATIVE_INFINITY,
      maximumY: Number.NEGATIVE_INFINITY,
      minimumX: Number.POSITIVE_INFINITY,
      minimumY: Number.POSITIVE_INFINITY,
    });
  }

  function getAlphaTravelBounds(logo, inset) {
    const edges = getOpaqueLogoEdges(logo);
    const region = getAnimationRegion();
    const usesPortal = usesHorizontalPortal();
    const portal = usesPortal ? getHorizontalPortalMetrics(logo) : null;
    const horizontalBounds = usesPortal
      ? {
        minimumX: portal.leftExit,
        maximumX: portal.rightExit,
      }
      : {
        maximumX: region.right - inset - (edges.maximumX - logo.x),
        minimumX: region.left + inset - (edges.minimumX - logo.x),
      };

    if (usesMobilePlayground()) {
      return {
        ...horizontalBounds,
        maximumY: region.bottom - (edges.maximumY - logo.y),
        minimumY: region.top - (edges.minimumY - logo.y),
      };
    }

    return {
      ...horizontalBounds,
      maximumY: region.bottom - inset - (edges.maximumY - logo.y),
      minimumY: region.top + inset - (edges.minimumY - logo.y),
    };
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
          return collision;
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
    });
    if (!state.initialized) {
      initializeLogos(inset);
    } else {
      logos.forEach((logo) => {
        updateResponsiveLogoSpeed(logo, inset);
        if (state.gravityEnabled) {
          return;
        }
        const bounds = getAlphaTravelBounds(logo, inset);

        logo.x = clamp(logo.x, bounds.minimumX, bounds.maximumX);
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
    state.matterDragConstraint = Matter.Constraint.create({
      bodyB: body,
      damping: 0.16,
      length: 0,
      pointA: { x: event.clientX, y: event.clientY },
      pointB: { x: event.clientX - body.position.x, y: event.clientY - body.position.y },
      stiffness: 0.35,
    });
    Matter.World.add(state.matterEngine.world, state.matterDragConstraint);
    Matter.Body.setAngle(body, state.dragAngle * (Math.PI / 180));
    Matter.Body.setAngularVelocity(body, 0);
    Matter.Sleeping.set(body, false);
  }

  function moveRigidDrag(event) {
    if (state.matterDragConstraint) {
      state.matterDragConstraint.pointA.x = event.clientX;
      state.matterDragConstraint.pointA.y = event.clientY;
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
    if (minimum === maximum) {
      return { collided: false, position: minimum, velocity };
    }
    let nextPosition = position + (velocity * distance);
    let nextVelocity = velocity;
    let collided = false;

    if (nextPosition < minimum) {
      nextPosition = minimum + (minimum - nextPosition);
      nextVelocity = Math.abs(nextVelocity);
      collided = true;
    } else if (nextPosition > maximum) {
      nextPosition = maximum - (nextPosition - maximum);
      nextVelocity = -Math.abs(nextVelocity);
      collided = true;
    }
    return { collided, position: nextPosition, velocity: nextVelocity };
  }

  // Lets the primary piece exit completely, then continues its linked counterpart from the far edge.
  function advancePortalAxis(logo, distance) {
    const portal = getHorizontalPortalMetrics(logo);
    let position = logo.x + (logo.velocityX * distance);

    if (logo.velocityX >= 0 && position > portal.rightExit) {
      position -= portal.period;
    } else if (logo.velocityX < 0 && position < portal.leftExit) {
      position += portal.period;
    }
    return { collided: false, position, velocity: logo.velocityX };
  }

  // A glancing wall impact transfers some of the tangential travel into a short, visible turn.
  function applyWallSpin(logo, hitVerticalWall, hitHorizontalWall) {
    if (!hitVerticalWall && !hitHorizontalWall) {
      return;
    }
    if (hitVerticalWall) {
      logo.angularVelocity += logo.velocityY * CONFIG.wallRotationImpactScale;
    }
    if (hitHorizontalWall) {
      logo.angularVelocity -= logo.velocityX * CONFIG.wallRotationImpactScale;
    }
    logo.angularVelocity *= 0.65;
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
    constrainGravityRotation(logo, inset);
    const bounds = state.gravityEnabled
      ? getGravityBounds(logo, inset)
      : getAlphaTravelBounds(logo, inset);
    const previousX = logo.x;
    const previousY = logo.y;

    if (!state.gravityEnabled && usesHorizontalPortal()) {
      const portal = getHorizontalPortalMetrics(logo);

      while (logo.x > portal.rightExit) {
        logo.x -= portal.period;
      }
      while (logo.x < portal.leftExit) {
        logo.x += portal.period;
      }
    } else {
      logo.x = clamp(logo.x, bounds.minimumX, bounds.maximumX);
    }
    logo.y = clamp(logo.y, bounds.minimumY, bounds.maximumY);
    if (logo.x !== previousX && !(usesHorizontalPortal() && !state.gravityEnabled)) {
      logo.velocityX = state.gravityEnabled
        ? 0
        : (previousX < bounds.minimumX ? Math.abs(logo.velocityX) : -Math.abs(logo.velocityX));
      logo.angularVelocity = 0;
    }
    if (logo.y !== previousY) {
      logo.velocityY = state.gravityEnabled
        ? 0
        : (previousY < bounds.minimumY ? Math.abs(logo.velocityY) : -Math.abs(logo.velocityY));
      logo.angularVelocity = 0;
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
    const bounds = getAlphaTravelBounds(logo, inset);
    const horizontal = usesHorizontalPortal()
      ? advancePortalAxis(logo, elapsed)
      : advanceAxis(logo.x, logo.velocityX, elapsed, bounds.minimumX, bounds.maximumX);
    const vertical = advanceAxis(logo.y, logo.velocityY, elapsed, bounds.minimumY, bounds.maximumY);

    logo.x = horizontal.position;
    logo.y = vertical.position;
    logo.velocityX = horizontal.velocity;
    logo.velocityY = vertical.velocity;
    applyWallSpin(logo, horizontal.collided, vertical.collided);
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

  // Converts an off-center impact into opposing angular motion around each logo's center.
  function applyCollisionSpin(first, second, contactX, contactY, normalX, normalY, impulse) {
    if (impulse <= 0) {
      return;
    }
    const getLever = (logo) => {
      const offsetX = (contactX - (logo.x + (logo.width / 2))) / Math.max(logo.width, 1);
      const offsetY = (contactY - (logo.y + (logo.height / 2))) / Math.max(logo.height, 1);

      return (offsetX * normalY) - (offsetY * normalX);
    };
    const firstSpin = getLever(first) * impulse * CONFIG.rotationImpactScale;
    const secondSpin = getLever(second) * impulse * CONFIG.rotationImpactScale;

    first.angularVelocity = clamp(
      first.angularVelocity - firstSpin,
      -CONFIG.floatMaximumAngularVelocity,
      CONFIG.floatMaximumAngularVelocity,
    );
    second.angularVelocity = clamp(
      second.angularVelocity + secondSpin,
      -CONFIG.floatMaximumAngularVelocity,
      CONFIG.floatMaximumAngularVelocity,
    );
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

      other.x = clamp(
        other.x + (normalX * overlap * direction),
        otherBounds.minimumX,
        otherBounds.maximumX,
      );
      other.y = clamp(
        other.y + (normalY * overlap * direction),
        otherBounds.minimumY,
        otherBounds.maximumY,
      );
      return;
    }

    const separation = (overlap / 2) + 0.05;

    first.x = clamp(first.x - (normalX * separation), firstBounds.minimumX, firstBounds.maximumX);
    first.y = clamp(first.y - (normalY * separation), firstBounds.minimumY, firstBounds.maximumY);
    second.x = clamp(second.x + (normalX * separation), secondBounds.minimumX, secondBounds.maximumX);
    second.y = clamp(second.y + (normalY * separation), secondBounds.minimumY, secondBounds.maximumY);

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
    if (pointerId !== null && logo.element.hasPointerCapture?.(pointerId)) {
      logo.element.releasePointerCapture?.(pointerId);
    }
  }

  function isPointerOutsideViewport(event) {
    return event.clientX < 0
      || event.clientY < 0
      || event.clientX > window.innerWidth
      || event.clientY > window.innerHeight;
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

    event.preventDefault();
    state.draggedLogo = logo;
    state.dragPointerId = event.pointerId;
    state.dragPointerType = event.pointerType;
    state.dragHasMoved = false;
    state.dragOffsetX = event.clientX - bounds.left + portalOffsetX;
    state.dragOffsetY = event.clientY - bounds.top;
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
      const requestedX = event.clientX - state.dragOffsetX;
      const requestedY = event.clientY - state.dragOffsetY;
      const progress = getStrictDragProgress(logo, other, requestedX, requestedY, inset);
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
      logo.angle = state.dragAngle;
      logo.angularVelocity = 0;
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
    const nextX = clamp(event.clientX - state.dragOffsetX, bounds.minimumX, bounds.maximumX);
    const nextY = clamp(event.clientY - state.dragOffsetY, bounds.minimumY, bounds.maximumY);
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
    const grabOffsetX = (state.dragOffsetX - (logo.width / 2)) / Math.max(logo.width, 1);
    const grabOffsetY = (state.dragOffsetY - (logo.height / 2)) / Math.max(logo.height, 1);

    logo.angularVelocity += ((grabOffsetX * logo.velocityY) - (grabOffsetY * logo.velocityX))
      * CONFIG.rotationThrowScale;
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

  // Runs one transform-only animation frame for both logo pieces.
  function animate(timestamp) {
    if (state.needsMeasure) {
      measure();
    }
    const elapsed = state.lastTimestamp
      ? Math.min((timestamp - state.lastTimestamp) / 1000, CONFIG.maximumFrameDelta)
      : 0;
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
    menuControl?.addEventListener("click", toggleMobileMenu);
    siteMenu?.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", closeMobileMenu);
    });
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
    createPortalCopies();
    wireEvents();
    fitNavigationLabels();
    document.fonts?.ready?.then(fitNavigationLabels);
    logos.forEach(prepareLogoCollisionRegions);
    measure();
    start();
  }

  init();
})();
